"""
Specialist ML models for Spend It Right:
1. Influencer Intel: Quantile Gradient Boosting (10th, 50th, 90th percentiles -> 80% CI)
   trained strictly on pre-post features.
2. Trend Scout: Rolling topic momentum & short-term growth forecasting.
3. Campaign Auditor: Anomaly detection (engagement/spike patterns) + brand-fit scoring.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline

from backend.data_pipeline import CUTOFF_DATE, TOPICS, FORMATS


def build_causal_features(posts_df: pd.DataFrame, creators_df: pd.DataFrame) -> pd.DataFrame:
    """
    Build strictly pre-post features for every post:
    - Creator's rolling historical avg views & std (prior posts only)
    - Creator's rolling engagement rate (prior posts only)
    - Creator's post count so far
    - Topic's rolling 4-week momentum prior to post_date
    - Post format, days_since_last_post, creator tier
    """
    df = posts_df.sort_values(["creator_id", "post_date"]).copy()
    creator_meta = creators_df.set_index("creator_id")[["tier", "followers_recorded_at_cutoff", "simulated_price_inr"]]
    df = df.join(creator_meta, on="creator_id")

    # Strictly causal creator rolling stats (shifted by 1)
    df["hist_avg_views"] = (
        df.groupby("creator_id")["views"]
        .transform(lambda s: s.shift(1).expanding().mean())
    )
    df["hist_recent3_views"] = (
        df.groupby("creator_id")["views"]
        .transform(lambda s: s.shift(1).rolling(3, min_periods=1).mean())
    )
    df["hist_eng_rate"] = (
        df.groupby("creator_id")["engagement_rate"]
        .transform(lambda s: s.shift(1).expanding().mean())
    )
    df["hist_post_count"] = df.groupby("creator_id").cumcount()

    # Fill first-post NaNs with tier median from training set
    tier_medians = df[df["post_date"] < CUTOFF_DATE].groupby("tier")["views"].median().to_dict()
    df["hist_avg_views"] = df["hist_avg_views"].fillna(df["tier"].map(tier_medians)).fillna(15000.0)
    df["hist_recent3_views"] = df["hist_recent3_views"].fillna(df["hist_avg_views"])
    df["hist_eng_rate"] = df["hist_eng_rate"].fillna(0.05)

    # Topic momentum: average views of topic in prior 3 weeks vs overall prior avg
    df = df.sort_values(["topic", "week_idx", "post_date"]).reset_index(drop=True)
    topic_week = df.groupby(["topic", "week_idx"])["views"].mean().reset_index()
    topic_week["topic_roll_3w"] = (
        topic_week.groupby("topic")["views"]
        .transform(lambda s: s.shift(1).rolling(3, min_periods=1).mean())
    )
    topic_week["topic_overall_prior"] = (
        topic_week.groupby("topic")["views"]
        .transform(lambda s: s.shift(1).expanding().mean())
    )
    topic_week["topic_momentum"] = (
        topic_week["topic_roll_3w"] / topic_week["topic_overall_prior"]
    ).fillna(1.0)

    df = df.merge(
        topic_week[["topic", "week_idx", "topic_momentum"]],
        on=["topic", "week_idx"],
        how="left",
    )
    df["topic_momentum"] = df["topic_momentum"].fillna(1.0)
    return df.sort_values(["post_date", "creator_id"]).reset_index(drop=True)


class InfluencerIntelModel:
    """Trains 3 quantile GBR models (p10, p50, p90) for an 80% prediction interval."""

    NUM_FEATURES = [
        "hist_avg_views",
        "hist_recent3_views",
        "hist_eng_rate",
        "hist_post_count",
        "topic_momentum",
        "days_since_last_post",
    ]
    CAT_FEATURES = ["topic", "format", "tier"]

    def __init__(self, random_state: int = 42):
        self.random_state = random_state
        self.models: dict[str, Pipeline] = {}

    def _make_pipeline(self, alpha: float) -> Pipeline:
        pre = ColumnTransformer(
            transformers=[
                ("num", "passthrough", self.NUM_FEATURES),
                ("cat", OneHotEncoder(handle_unknown="ignore"), self.CAT_FEATURES),
            ]
        )
        gbr = GradientBoostingRegressor(
            loss="quantile",
            alpha=alpha,
            n_estimators=120,
            max_depth=3,
            learning_rate=0.06,
            random_state=self.random_state,
        )
        return Pipeline([("pre", pre), ("gbr", gbr)])

    def fit(self, train_df: pd.DataFrame) -> None:
        X = train_df[self.NUM_FEATURES + self.CAT_FEATURES]
        y = np.log1p(train_df["views"].values)
        for name, alpha in [("low", 0.10), ("median", 0.50), ("high", 0.90)]:
            pipe = self._make_pipeline(alpha)
            pipe.fit(X, y)
            self.models[name] = pipe

    def predict_interval(self, df: pd.DataFrame) -> pd.DataFrame:
        X = df[self.NUM_FEATURES + self.CAT_FEATURES]
        low = np.expm1(self.models["low"].predict(X))
        med = np.expm1(self.models["median"].predict(X))
        high = np.expm1(self.models["high"].predict(X))
        # Ensure monotonicity
        low = np.minimum(low, med)
        high = np.maximum(high, med)
        return pd.DataFrame({
            "pred_low": np.round(low).astype(int),
            "pred_median": np.round(med).astype(int),
            "pred_high": np.round(high).astype(int),
        }, index=df.index)


class TrendScoutModel:
    """Forecasts topic growth over the coming weeks using linear slope on recent weekly views."""

    def __init__(self):
        self.topic_scores: dict[str, dict] = {}

    def fit(self, train_df: pd.DataFrame) -> None:
        weekly = train_df.groupby(["topic", "week_idx"])["views"].mean().reset_index()
        for topic in TOPICS:
            sub = weekly[weekly["topic"] == topic].sort_values("week_idx")
            if len(sub) < 3:
                self.topic_scores[topic] = {"growth_pct": 0.0, "status": "stable"}
                continue
            x = sub["week_idx"].values.astype(float)
            y = sub["views"].values.astype(float)
            slope = float(np.polyfit(x, y, 1)[0])
            mean_y = float(np.mean(y)) or 1.0
            weekly_growth_pct = (slope / mean_y) * 100.0
            if weekly_growth_pct >= 2.5:
                status = "fast_growing"
            elif weekly_growth_pct >= 0.8:
                status = "growing"
            elif weekly_growth_pct <= -0.8:
                status = "declining"
            else:
                status = "stable"
            self.topic_scores[topic] = {
                "weekly_growth_pct": round(weekly_growth_pct, 2),
                "status": status,
            }

    def get_topic_forecast(self, topic: str) -> dict:
        return self.topic_scores.get(topic, {"weekly_growth_pct": 0.0, "status": "stable"})


class CampaignAuditorModel:
    """Detects unusual engagement/view patterns and scores brand/content fit."""

    def __init__(self):
        self.creator_audit: dict[str, dict] = {}

    def fit(self, train_df: pd.DataFrame) -> None:
        global_eng_mean = float(train_df["engagement_rate"].mean())
        global_eng_std = float(train_df["engagement_rate"].std()) or 0.02

        for cid, grp in train_df.groupby("creator_id"):
            mean_eng = float(grp["engagement_rate"].mean())
            eng_z = (mean_eng - global_eng_mean) / global_eng_std
            view_cv = float(grp["views"].std() / max(1.0, grp["views"].mean()))

            flags = []
            trust_score = 1.0
            if eng_z > 1.8:
                flags.append(f"Unusually high engagement rate ({mean_eng:.1%} vs {global_eng_mean:.1%} avg)")
                trust_score -= 0.40
            if view_cv > 0.65:
                flags.append(f"Erratic view spikes (CV={view_cv:.2f})")
                trust_score -= 0.25

            trust_score = max(0.2, round(trust_score, 2))
            self.creator_audit[cid] = {
                "trust_score": trust_score,
                "status": "flagged" if trust_score < 0.7 else "verified",
                "flags": flags,
                "mean_engagement_rate": round(mean_eng, 4),
            }

    def audit_creator(self, creator_id: str) -> dict:
        return self.creator_audit.get(
            creator_id,
            {"trust_score": 0.85, "status": "verified", "flags": [], "mean_engagement_rate": 0.05},
        )
