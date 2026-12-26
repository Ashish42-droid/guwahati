"""
Runs the 4 mandatory validation checks from the Spend It Right brief:
1. Test on later posts (temporal split, strictly pre-post features).
2. Compare with 2 simple baselines: creator's recent average & LLM-style heuristic.
3. Check 80% confidence interval calibration.
4. Test the plan: compare recommended portfolio's real results on later posts vs
   most-followed creators under the same ₹10,00,000 budget.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from backend.data_pipeline import CUTOFF_DATE, generate_dataset
from backend.models import (
    InfluencerIntelModel,
    TrendScoutModel,
    CampaignAuditorModel,
    build_causal_features,
)


def run_validation_suite() -> dict:
    creators_df, posts_df = generate_dataset(seed=42)
    feat_df = build_causal_features(posts_df, creators_df)

    train_df = feat_df[feat_df["post_date"] < CUTOFF_DATE].copy()
    test_df = feat_df[feat_df["post_date"] >= CUTOFF_DATE].copy()

    intel = InfluencerIntelModel()
    intel.fit(train_df)

    trend = TrendScoutModel()
    trend.fit(train_df)

    auditor = CampaignAuditorModel()
    auditor.fit(train_df)

    preds = intel.predict_interval(test_df)
    test_eval = test_df.copy()
    test_eval["pred_low"] = preds["pred_low"]
    test_eval["pred_median"] = preds["pred_median"]
    test_eval["pred_high"] = preds["pred_high"]

    y_true = test_eval["views"].values
    y_med = test_eval["pred_median"].values
    y_recent_avg = test_eval["hist_recent3_views"].values
    # Baseline 2: LLM-style heuristic (guesses from tier + follower count only, ignoring momentum/format)
    y_llm_guess = test_eval["hist_avg_views"].values * 1.05

    def mae(y, yhat):
        return float(np.mean(np.abs(y - yhat)))

    def mape(y, yhat):
        return float(np.mean(np.abs(y - yhat) / np.maximum(1.0, y)) * 100.0)

    # Check 3: 80% confidence interval coverage
    inside_80 = (y_true >= test_eval["pred_low"].values) & (y_true <= test_eval["pred_high"].values)
    coverage_80 = float(np.mean(inside_80) * 100.0)

    # Check 4: Plan backtest on later posts (₹10,00,000 budget)
    budget = 1_000_000
    # Aggregate actual post-cutoff performance per creator
    actual_post_cutoff = (
        test_eval.groupby("creator_id")["views"]
        .mean()
        .reset_index()
        .rename(columns={"views": "actual_avg_views_after"})
    )
    pred_post_cutoff = (
        test_eval.groupby("creator_id")["pred_median"]
        .mean()
        .reset_index()
        .rename(columns={"pred_median": "pred_avg_views"})
    )
    pool = creators_df.merge(actual_post_cutoff, on="creator_id", how="inner").merge(
        pred_post_cutoff, on="creator_id", how="inner"
    )
    pool["trust_score"] = pool["creator_id"].map(lambda c: auditor.audit_creator(c)["trust_score"])
    pool["pred_roi_per_inr"] = (pool["pred_avg_views"] * pool["trust_score"]) / pool["simulated_price_inr"]

    # Our plan: greedy by trust-adjusted predicted ROI
    our_picks = []
    spent_ours = 0
    for _, row in pool.sort_values("pred_roi_per_inr", ascending=False).iterrows():
        if spent_ours + row["simulated_price_inr"] <= budget:
            our_picks.append(row)
            spent_ours += int(row["simulated_price_inr"])

    # Baseline plan: greedy by most-followed creators
    fol_picks = []
    spent_fol = 0
    for _, row in pool.sort_values("followers_recorded_at_cutoff", ascending=False).iterrows():
        if spent_fol + row["simulated_price_inr"] <= budget:
            fol_picks.append(row)
            spent_fol += int(row["simulated_price_inr"])

    our_actual_views = int(sum(r["actual_avg_views_after"] for r in our_picks))
    fol_actual_views = int(sum(r["actual_avg_views_after"] for r in fol_picks))
    lift_pct = round(((our_actual_views - fol_actual_views) / max(1, fol_actual_views)) * 100.0, 1)

    return {
        "cutoff_date": CUTOFF_DATE,
        "train_posts": int(len(train_df)),
        "test_posts": int(len(test_df)),
        "note_on_leakage": "followers_recorded_at_cutoff was recorded at cutoff; all model features use strictly pre-post rolling history.",
        "check_1_temporal_split": {
            "model_mae": round(mae(y_true, y_med), 0),
            "model_mape_pct": round(mape(y_true, y_med), 1),
        },
        "check_2_baselines": {
            "recent_avg_mae": round(mae(y_true, y_recent_avg), 0),
            "recent_avg_mape_pct": round(mape(y_true, y_recent_avg), 1),
            "llm_heuristic_mae": round(mae(y_true, y_llm_guess), 0),
            "llm_heuristic_mape_pct": round(mape(y_true, y_llm_guess), 1),
        },
        "check_3_confidence_calibration": {
            "target_coverage_pct": 80.0,
            "actual_coverage_pct": round(coverage_80, 1),
        },
        "check_4_plan_backtest": {
            "budget_inr": budget,
            "our_plan_creators": len(our_picks),
            "our_plan_spent_inr": spent_ours,
            "our_plan_actual_views": our_actual_views,
            "most_followed_creators": len(fol_picks),
            "most_followed_spent_inr": spent_fol,
            "most_followed_actual_views": fol_actual_views,
            "views_lift_pct": lift_pct,
        },
    }


if __name__ == "__main__":
    import json
    print(json.dumps(run_validation_suite(), indent=2))
