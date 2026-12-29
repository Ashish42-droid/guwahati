"""
Specialist ML models for Spend It Right trained on real TikTok posts:
1. Influencer Intel: HistGradientBoostingRegressor (quantile p10, p50, p90) +
   Conformalized Quantile Regression (CQR) calibration for an honest 80% interval.
2. Trend Scout: Weekly growth forecasting across real topics and niche subtopics.
3. Campaign Auditor: Anomaly detection (engagement skew, hit-dependency, ad saturation).
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor

from backend.data_pipeline import CUTOFF_DATE, TOPICS, SUBTOPICS


def build_causal_features(posts_df: pd.DataFrame, creators_df: pd.DataFrame) -> pd.DataFrame:
    """
    Builds strictly pre-post features for every real post (zero future leakage):
    - Prior creator views/engagement rolling stats (shifted by 1)
    - Prior-day creator follower & favorited counts from creator_daily
    - Pre-post content metadata (duration, emotions, word/hashtag counts)
    - Prior rolling topic momentum
    """
    df = posts_df.sort_values(["creator_id", "post_date"]).copy()
    df["log_views"] = np.log1p(df["views"].values)

    # Strictly causal creator rolling history (shifted by 1)
    grp_log = df.groupby("creator_id")["log_views"]
    df["hist_avg_log_views"] = grp_log.transform(lambda s: s.shift(1).expanding().mean())
    df["hist_recent3_log_views"] = grp_log.transform(lambda s: s.shift(1).rolling(3, min_periods=1).mean())
    df["hist_std_log_views"] = grp_log.transform(lambda s: s.shift(1).expanding().std()).fillna(0.8)
    df["hist_recent3_views"] = df.groupby("creator_id")["views"].transform(
        lambda s: s.shift(1).rolling(3, min_periods=1).mean()
    )
    df["hist_avg_views"] = df.groupby("creator_id")["views"].transform(
        lambda s: s.shift(1).expanding().mean()
    )
    df["hist_eng_rate"] = df.groupby("creator_id")["engagement_rate"].transform(
        lambda s: s.shift(1).expanding().mean()
    )
    df["hist_post_count"] = df.groupby("creator_id").cumcount()

    # Days since last post
    dt = pd.to_datetime(df["post_date"])
    df["days_since_last_post"] = dt.groupby(df["creator_id"]).diff().dt.days.fillna(3.0).clip(0, 60)

    # Fill first-post cold-start values using training-set global medians (computed pre-cutoff only)
    train_mask = df["post_date"] < CUTOFF_DATE
    global_med_log = float(df.loc[train_mask, "log_views"].median())
    global_med_views = float(df.loc[train_mask, "views"].median())
    global_med_eng = float(df.loc[train_mask, "engagement_rate"].median())

    df["hist_avg_log_views"] = df["hist_avg_log_views"].fillna(global_med_log)
    df["hist_recent3_log_views"] = df["hist_recent3_log_views"].fillna(df["hist_avg_log_views"])
    df["hist_avg_views"] = df["hist_avg_views"].fillna(global_med_views)
    df["hist_recent3_views"] = df["hist_recent3_views"].fillna(df["hist_avg_views"])
    df["hist_eng_rate"] = df["hist_eng_rate"].fillna(global_med_eng)

    # Prior-day account stats (from creator_daily shifted by 1 day)
    df["log_prior_followers"] = np.log1p(df["prior_followers"].clip(lower=0))
    df["log_prior_favorited"] = np.log1p(df["prior_total_favorited"].clip(lower=0))

    # Strictly causal topic momentum (median log-views of topic in prior 3 weeks vs overall prior)
    topic_week = (
        df.groupby(["topic", "week_idx"])["log_views"]
        .mean()
        .reset_index()
        .sort_values(["topic", "week_idx"])
    )
    topic_week["topic_roll_3w"] = topic_week.groupby("topic")["log_views"].transform(
        lambda s: s.shift(1).rolling(3, min_periods=1).mean()
    )
    topic_week["topic_overall_prior"] = topic_week.groupby("topic")["log_views"].transform(
        lambda s: s.shift(1).expanding().mean()
    )
    topic_week["topic_momentum"] = (
        topic_week["topic_roll_3w"] - topic_week["topic_overall_prior"]
    ).fillna(0.0)

    df = df.merge(
        topic_week[["topic", "week_idx", "topic_momentum"]],
        on=["topic", "week_idx"],
        how="left",
    )
    df["topic_momentum"] = df["topic_momentum"].fillna(0.0)

    df["topic"] = df["topic"].astype("category")
    df["format_tag"] = df["format_tag"].astype("category")
    return df.sort_values(["post_date", "creator_id"]).reset_index(drop=True)


class InfluencerIntelModel:
    """
    Trains 3 quantile HistGradientBoostingRegressor models (p10, p50, p90) on log1p(views)
    and calibrates the 80% prediction interval via Conformalized Quantile Regression (CQR).
    """

    FEATURES = [
        "hist_avg_log_views",
        "hist_recent3_log_views",
        "hist_std_log_views",
        "hist_eng_rate",
        "hist_post_count",
        "days_since_last_post",
        "log_prior_followers",
        "log_prior_favorited",
        "prior_video_count",
        "enterprise_verified",
        "topic_momentum",
        "duration",
        "is_english",
        "is_ads",
        "created_by_ai",
        "word_count",
        "emoji_count",
        "question_count",
        "hashtag_count",
        "speaking_rate",
        "joy",
        "anger",
        "surprise",
        "sadness",
        "disgust",
        "fear",
        "topic",
        "format_tag",
    ]
    CAT_COLS = ["topic", "format_tag"]

    def __init__(self, random_state: int = 42):
        self.random_state = random_state
        self.models: dict[str, HistGradientBoostingRegressor] = {}
        self.cqr_q: float = 0.0
        self.topic_categories = None
        self.format_categories = None

    def _prep_X(self, df: pd.DataFrame) -> pd.DataFrame:
        X = df[self.FEATURES].copy()
        if self.topic_categories is not None:
            X["topic"] = pd.Categorical(X["topic"], categories=self.topic_categories)
        if self.format_categories is not None:
            X["format_tag"] = pd.Categorical(X["format_tag"], categories=self.format_categories)
        return X

    def fit(self, train_df: pd.DataFrame, cal_split_date: str = "2024-09-17") -> None:
        self.topic_categories = train_df["topic"].cat.categories
        self.format_categories = train_df["format_tag"].cat.categories

        fit_sub = train_df[train_df["post_date"] < cal_split_date]
        cal_sub = train_df[train_df["post_date"] >= cal_split_date]
        if len(cal_sub) < 500:
            fit_sub = train_df
            cal_sub = train_df.tail(min(2000, len(train_df) // 5))

        X_fit = self._prep_X(fit_sub)
        y_fit = fit_sub["log_views"].values

        for name, q in [("low", 0.10), ("median", 0.50), ("high", 0.90)]:
            reg = HistGradientBoostingRegressor(
                loss="quantile",
                quantile=q,
                max_iter=200,
                max_depth=6,
                learning_rate=0.06,
                min_samples_leaf=40,
                categorical_features=self.CAT_COLS,
                random_state=self.random_state,
            )
            reg.fit(X_fit, y_fit)
            self.models[name] = reg

        # Conformal calibration on recent pre-cutoff window so ~80% of outcomes fall in [low, high]
        X_cal = self._prep_X(cal_sub)
        y_cal = cal_sub["log_views"].values
        q_lo = self.models["low"].predict(X_cal)
        q_hi = self.models["high"].predict(X_cal)
        scores = np.maximum(q_lo - y_cal, y_cal - q_hi)
        self.cqr_q = float(np.quantile(scores, 0.80))

    def predict_interval(self, df: pd.DataFrame) -> pd.DataFrame:
        X = self._prep_X(df)
        log_lo = self.models["low"].predict(X) - self.cqr_q
        log_med = self.models["median"].predict(X)
        log_hi = self.models["high"].predict(X) + self.cqr_q

        low = np.maximum(0.0, np.expm1(np.minimum(log_lo, log_med)))
        med = np.maximum(0.0, np.expm1(log_med))
        high = np.maximum(med, np.expm1(np.maximum(log_hi, log_med)))

        return pd.DataFrame({
            "pred_low": np.round(low).astype(int),
            "pred_median": np.round(med).astype(int),
            "pred_high": np.round(high).astype(int),
        }, index=df.index)


class TrendScoutModel:
    """Forecasts topic and subtopic growth over the coming weeks using pre-cutoff weekly trends."""

    def __init__(self):
        self.topic_scores: dict[str, dict] = {}
        self.subtopic_scores: dict[str, dict] = {}

    @staticmethod
    def _compute_slope(weekly_df: pd.DataFrame) -> dict:
        if len(weekly_df) < 4:
            return {"weekly_growth_pct": 0.0, "status": "stable", "weekly_posts": 0}
        x = weekly_df["week_idx"].values.astype(float)
        # Look at median views + post volume growth
        y = weekly_df["med_views"].values.astype(float)
        slope = float(np.polyfit(x, y, 1)[0])
        mean_y = float(np.mean(y)) or 1.0
        growth_pct = (slope / mean_y) * 100.0
        if growth_pct >= 2.0:
            status = "fast_growing"
        elif growth_pct >= 0.4:
            status = "growing"
        elif growth_pct <= -1.0:
            status = "declining"
        else:
            status = "stable"
        return {
            "weekly_growth_pct": round(growth_pct, 2),
            "status": status,
            "recent_weekly_posts": int(weekly_df["n_posts"].iloc[-1]),
        }

    def fit(self, train_df: pd.DataFrame) -> None:
        # Exclude partial boundary weeks if needed, compute weekly median views per macro topic
        weekly = (
            train_df.groupby(["topic", "week_idx"], observed=True)
            .agg(med_views=("views", "median"), n_posts=("views", "size"))
            .reset_index()
        )
        for topic in TOPICS:
            sub = weekly[weekly["topic"] == topic].sort_values("week_idx")
            self.topic_scores[topic] = self._compute_slope(sub)

        # Subtopics (sunscreen, skincare, college, tutorial, etc.)
        for st in SUBTOPICS:
            mask = train_df["subtopics"].str.contains(st, regex=False)
            sub_df = train_df[mask]
            w = (
                sub_df.groupby("week_idx")
                .agg(med_views=("views", "median"), n_posts=("views", "size"))
                .reset_index()
                .sort_values("week_idx")
            )
            self.subtopic_scores[st] = self._compute_slope(w)

    def get_topic_forecast(self, topic: str, subtopic: str | None = None) -> dict:
        if subtopic and subtopic in self.subtopic_scores and self.subtopic_scores[subtopic].get("recent_weekly_posts", 0) >= 3:
            return self.subtopic_scores[subtopic]
        return self.topic_scores.get(topic, {"weekly_growth_pct": 0.0, "status": "stable", "recent_weekly_posts": 0})


class CampaignAuditorModel:
    """
    Audits creator trustworthiness & brand safety from real pre-cutoff post patterns:
    - Unusual engagement rate inflation / abnormal like-to-comment ratios
    - High one-hit-wonder volatility (p90 / p50 or log-views std)
    - Heavy paid-ad saturation or AI-generated content share
    """

    def __init__(self):
        self.creator_audit: dict[str, dict] = {}

    def fit(self, train_df: pd.DataFrame) -> None:
        eng_mean = float(train_df["engagement_rate"].median())
        eng_p95 = float(train_df["engagement_rate"].quantile(0.95))

        for cid, grp in train_df.groupby("creator_id"):
            med_eng = float(grp["engagement_rate"].median())
            like_sum = float(grp["likes"].sum())
            comment_sum = float(grp["comments"].sum())
            comment_to_like = comment_sum / max(1.0, like_sum)

            log_std = float(grp["log_views"].std()) if len(grp) > 1 else 0.8
            ad_ratio = float(grp["is_ads"].mean())
            ai_ratio = float(grp["created_by_ai"].mean())

            flags = []
            trust_score = 1.0

            # Suspicious engagement pattern: very high engagement rate with abnormally low comments (possible bot likes)
            if med_eng > eng_p95 and comment_to_like < 0.012:
                flags.append(
                    f"Unusually high likes ({med_eng:.0%} reaction rate) with very few comments. Check recent comments for real buyers before paying."
                )
                trust_score -= 0.40
            elif med_eng > eng_p95 * 1.4:
                flags.append(
                    f"Reactions are far above normal ({med_eng:.0%} vs. {eng_mean:.0%} typical). Glance at recent posts before booking."
                )
                trust_score -= 0.25

            # Extreme reach volatility
            if log_std > 1.35:
                flags.append(
                    "Hit-or-miss views: some videos stay quiet while a few spike high. Best paired with steadier creators."
                )
                trust_score -= 0.25

            # Ad saturation / brand fit concern
            if ad_ratio > 0.30:
                flags.append(
                    f"Posts lots of paid ads (about {round(ad_ratio * 10)} in 10 videos are sponsored), so shoppers may scroll past."
                )
                trust_score -= 0.20

            if ai_ratio > 0.35:
                flags.append(
                    f"Uses lots of AI-made clips (about {round(ai_ratio * 10)} in 10 posts), which may feel less personal for buyers."
                )
                trust_score -= 0.15

            trust_score = max(0.20, round(trust_score, 2))
            self.creator_audit[cid] = {
                "trust_score": trust_score,
                "status": "flagged" if trust_score < 0.70 else "verified",
                "flags": flags,
                "median_engagement_rate": round(med_eng, 4),
                "ad_ratio": round(ad_ratio, 3),
                "log_view_std": round(log_std, 2),
            }

    def audit_creator(self, creator_id: str) -> dict:
        return self.creator_audit.get(
            creator_id,
            {"trust_score": 0.85, "status": "verified", "flags": [], "median_engagement_rate": 0.05, "ad_ratio": 0.0, "log_view_std": 0.8},
        )
