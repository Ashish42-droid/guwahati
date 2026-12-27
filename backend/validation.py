"""
Runs the 4 mandatory validation checks on real TikTok posts (lingbow/tiktok-video-engagement-200k):
1. Test on later posts (post_date >= 2024-10-01, strictly pre-post features).
2. Compare with 2 simple baselines:
   (a) Creator's own recent 3-post average
   (b) Follower-tier / heuristic guess (simulating an untrained LLM guessing from profile stats)
3. Check 80% confidence interval calibration.
4. Test the plan: compare real October-November day-7 views of our recommended portfolio
   vs. the most-followed creators under the same ₹10,00,000 budget.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from backend.data_pipeline import CUTOFF_DATE, load_dataset
from backend.models import (
    InfluencerIntelModel,
    TrendScoutModel,
    CampaignAuditorModel,
    build_causal_features,
)


def run_validation_suite(
    creators_df: pd.DataFrame | None = None,
    posts_df: pd.DataFrame | None = None,
    feat_df: pd.DataFrame | None = None,
    intel: InfluencerIntelModel | None = None,
    trend: TrendScoutModel | None = None,
    auditor: CampaignAuditorModel | None = None,
) -> dict:
    if creators_df is None or posts_df is None:
        creators_df, posts_df = load_dataset()
    if feat_df is None:
        feat_df = build_causal_features(posts_df, creators_df)

    train_df = feat_df[feat_df["post_date"] < CUTOFF_DATE].copy()
    test_df = feat_df[feat_df["post_date"] >= CUTOFF_DATE].copy()

    if intel is None:
        intel = InfluencerIntelModel()
        intel.fit(train_df)

    if trend is None:
        trend = TrendScoutModel()
        trend.fit(train_df)

    if auditor is None:
        auditor = CampaignAuditorModel()
        auditor.fit(train_df)

    preds = intel.predict_interval(test_df)
    test_eval = test_df.copy()
    test_eval["pred_low"] = preds["pred_low"]
    test_eval["pred_median"] = preds["pred_median"]
    test_eval["pred_high"] = preds["pred_high"]

    y_true = test_eval["views"].values.astype(float)
    y_med = test_eval["pred_median"].values.astype(float)
    y_recent_avg = test_eval["hist_recent3_views"].values.astype(float)

    # Baseline 2: Untrained heuristic (follower-to-view ratio learned globally from train median)
    train_ratio = float(np.median(train_df["views"] / np.maximum(1.0, train_df["prior_followers"])))
    y_llm_guess = np.maximum(50.0, test_eval["prior_followers"].values * train_ratio)

    def log_mae(y, yhat):
        return float(np.mean(np.abs(np.log1p(y) - np.log1p(np.maximum(0.0, yhat)))))

    def rmsle(y, yhat):
        return float(np.sqrt(np.mean((np.log1p(y) - np.log1p(np.maximum(0.0, yhat))) ** 2)))

    def mdae(y, yhat):
        return float(np.median(np.abs(y - yhat)))

    def mae(y, yhat):
        return float(np.mean(np.abs(y - yhat)))

    # Check 3: 80% confidence interval coverage
    inside_80 = (y_true >= test_eval["pred_low"].values) & (y_true <= test_eval["pred_high"].values)
    coverage_80 = float(np.mean(inside_80) * 100.0)

    # Check 4: Plan backtest on later posts (₹10,00,000 budget)
    budget = 1_000_000
    actual_post_cutoff = (
        test_eval.groupby("creator_id")
        .agg(
            actual_avg_views_after=("views", "mean"),
            actual_med_views_after=("views", "median"),
            actual_posts_after=("views", "size"),
        )
        .reset_index()
    )

    # Pre-cutoff predictions per creator averaged across their last 5 pre-cutoff posts (strictly NO test info)
    recent_pre = train_df.sort_values("post_date").groupby("creator_id").tail(5).copy()
    recent_preds = intel.predict_interval(recent_pre)
    recent_pre["pred_next_median"] = recent_preds["pred_median"].values
    pre_creator_preds = recent_pre.groupby("creator_id")["pred_next_median"].mean().reset_index()

    pool = creators_df.merge(actual_post_cutoff, on="creator_id", how="inner").merge(
        pre_creator_preds, on="creator_id", how="inner"
    )
    pool["trust_score"] = pool["creator_id"].map(lambda c: auditor.audit_creator(c)["trust_score"])
    pool["audit_status"] = pool["creator_id"].map(lambda c: auditor.audit_creator(c)["status"])
    pool["trend_growth"] = pool["primary_topic"].map(lambda t: trend.get_topic_forecast(t)["weekly_growth_pct"])
    pool["trend_mult"] = 1.0 + np.clip(pool["trend_growth"] / 15.0, -0.15, 0.25)
    pool["pred_roi_per_inr"] = (
        pool["pred_next_median"] * pool["trust_score"] * pool["trend_mult"]
    ) / np.maximum(1, pool["simulated_price_inr"])

    # Our plan: verified creators ranked by trust & trend-adjusted predicted ROI
    our_picks = []
    spent_ours = 0
    verified_pool = pool[pool["audit_status"] == "verified"].sort_values("pred_roi_per_inr", ascending=False)
    for _, row in verified_pool.iterrows():
        if spent_ours + int(row["simulated_price_inr"]) <= budget:
            our_picks.append(row)
            spent_ours += int(row["simulated_price_inr"])

    # Baseline plan: greedy by most-followed creators
    fol_picks = []
    spent_fol = 0
    for _, row in pool.sort_values("followers_recorded_at_cutoff", ascending=False).iterrows():
        if spent_fol + int(row["simulated_price_inr"]) <= budget:
            fol_picks.append(row)
            spent_fol += int(row["simulated_price_inr"])

    our_actual_avg_views = int(sum(r["actual_avg_views_after"] for r in our_picks))
    our_actual_med_views = int(sum(r["actual_med_views_after"] for r in our_picks))
    fol_actual_avg_views = int(sum(r["actual_avg_views_after"] for r in fol_picks))
    fol_actual_med_views = int(sum(r["actual_med_views_after"] for r in fol_picks))
    lift_avg_pct = round(((our_actual_avg_views - fol_actual_avg_views) / max(1, fol_actual_avg_views)) * 100.0, 1)
    lift_med_pct = round(((our_actual_med_views - fol_actual_med_views) / max(1, fol_actual_med_views)) * 100.0, 1)

    fallback_pct = round(float(feat_df["used_same_day_fallback"].mean() * 100.0), 1)

    return {
        "dataset": "lingbow/tiktok-video-engagement-200k (day-7 snapshots)",
        "total_creators": int(len(creators_df)),
        "cutoff_date": CUTOFF_DATE,
        "train_posts": int(len(train_df)),
        "test_posts": int(len(test_df)),
        "note_on_leakage": (
            f"All model features use strictly prior post history and day-before creator_daily snapshots "
            f"({fallback_pct}% first-day posts used same-day creator_daily fallback). "
            f"Creator prices are simulated in INR; all engagement metrics (views/likes/comments/followers) are real."
        ),
        "check_1_temporal_split": {
            "model_log_mae": round(log_mae(y_true, y_med), 3),
            "model_rmsle": round(rmsle(y_true, y_med), 3),
            "model_median_abs_err": round(mdae(y_true, y_med), 0),
            "model_mean_abs_err": round(mae(y_true, y_med), 0),
            "honest_limit_note": "Mean AE is dominated by rare >1M viral outliers; Log-MAE and Median AE better capture typical creator accuracy.",
        },
        "check_2_baselines": {
            "recent_avg_log_mae": round(log_mae(y_true, y_recent_avg), 3),
            "recent_avg_median_abs_err": round(mdae(y_true, y_recent_avg), 0),
            "recent_avg_mean_abs_err": round(mae(y_true, y_recent_avg), 0),
            "llm_heuristic_log_mae": round(log_mae(y_true, y_llm_guess), 3),
            "llm_heuristic_median_abs_err": round(mdae(y_true, y_llm_guess), 0),
            "llm_heuristic_mean_abs_err": round(mae(y_true, y_llm_guess), 0),
        },
        "check_3_confidence_calibration": {
            "target_coverage_pct": 80.0,
            "actual_coverage_pct": round(coverage_80, 1),
            "cqr_log_margin": round(intel.cqr_q, 3),
        },
        "check_4_plan_backtest": {
            "budget_inr": budget,
            "our_plan_creators": len(our_picks),
            "our_plan_spent_inr": spent_ours,
            "our_plan_actual_views": our_actual_avg_views,
            "our_plan_actual_median_views": our_actual_med_views,
            "most_followed_creators": len(fol_picks),
            "most_followed_spent_inr": spent_fol,
            "most_followed_actual_views": fol_actual_avg_views,
            "most_followed_actual_median_views": fol_actual_med_views,
            "views_lift_pct": lift_avg_pct,
            "median_views_lift_pct": lift_med_pct,
        },
    }


if __name__ == "__main__":
    import json
    print(json.dumps(run_validation_suite(), indent=2))
