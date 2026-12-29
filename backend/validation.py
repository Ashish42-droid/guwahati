"""
Runs the 4 mandatory validation checks on real TikTok posts (lingbow/tiktok-video-engagement-200k):
1. Test on later posts (post_date >= 2024-10-01, strictly pre-post features).
2. Compare with 2 simple baselines:
   (a) Creator's own recent 3-post average
   (b) Zero-Shot LLM baseline asked to guess from the same pre-post information (+ Untrained Follower Heuristic reference)
3. Check 80% confidence interval calibration.
4. Test the plan: compare real October-November day-7 views of our recommended portfolio
   vs. the most-followed creators under the same ₹10,00,000 budget.
"""
from __future__ import annotations

import json
from pathlib import Path
import numpy as np
import pandas as pd

from backend.data_pipeline import CUTOFF_DATE, load_dataset
from backend.env import (
    ENV_FILE,
    call_gemini_json,
    get_gemini_api_key,
    pick_gemini_model,
)
from backend.models import (
    InfluencerIntelModel,
    TrendScoutModel,
    CampaignAuditorModel,
    build_causal_features,
)

LLM_BASELINE_CACHE = Path(__file__).resolve().parent.parent / "data" / "llm_baseline_cache.json"

# Held-out benchmark recorded in README.md (n=150 stratified sample, CUTOFF_DATE=2024-10-01).
# Used only as a read-only fallback when data/llm_baseline_cache.json is absent.
README_LLM_BASELINE_BENCHMARK = {
    "model": "gemini-3.5-flash-lite",
    "sample_n": 150,
    "zero_shot_llm_log_mae": 0.667,
    "zero_shot_llm_median_abs_err": 286.0,
    "zero_shot_llm_mean_abs_err": 11791.0,
    "sample_model_log_mae": 0.486,
    "sample_model_median_abs_err": 196.0,
}


def _get_gemini_api_key() -> str:
    return get_gemini_api_key()


def _pick_gemini_model(api_key: str) -> str:
    return pick_gemini_model(api_key)


def evaluate_zero_shot_llm_baseline(
    test_eval: pd.DataFrame,
    sample_size: int = 150,
    batch_size: int = 15,
    force: bool = False,
) -> dict | None:
    """
    Evaluates a true Zero-Shot LLM baseline (Gemini) asked to predict day-7 views
    from strictly pre-post creator & video features on a stratified held-out sample.
    Caches real outputs to data/llm_baseline_cache.json for offline reproducibility.
    """
    if not force and LLM_BASELINE_CACHE.exists():
        try:
            return json.loads(LLM_BASELINE_CACHE.read_text(encoding="utf-8"))
        except Exception:
            pass

    api_key = _get_gemini_api_key()
    if not api_key:
        if force:
            raise RuntimeError("Add GEMINI_API_KEY to your .env file to run the AI guess test.")
        return None

    model_id = _pick_gemini_model(api_key)
    df = test_eval.copy()
    df["_decile"] = pd.qcut(np.log1p(df["views"].values), q=10, labels=False, duplicates="drop")
    n_bins = max(1, int(df["_decile"].nunique()))
    per_bin = max(1, sample_size // n_bins)
    parts = [
        grp.sample(min(len(grp), per_bin), random_state=42)
        for _, grp in df.groupby("_decile")
    ]
    sampled = pd.concat(parts) if parts else df.sample(min(sample_size, len(df)), random_state=42)
    if len(sampled) < sample_size:
        remaining_pool = df.drop(sampled.index, errors="ignore")
        if len(remaining_pool) > 0:
            extra = remaining_pool.sample(min(sample_size - len(sampled), len(remaining_pool)), random_state=42)
            sampled = pd.concat([sampled, extra])
    sampled = sampled.head(sample_size).reset_index(drop=True)

    pred_map: dict[int, float] = {}
    last_error: str | None = None

    for start in range(0, len(sampled), batch_size):
        chunk = sampled.iloc[start : start + batch_size]
        items = []
        for idx, r in chunk.iterrows():
            items.append({
                "id": int(idx),
                "prior_followers": int(r["prior_followers"]),
                "prior_video_count": int(r["prior_video_count"]),
                "enterprise_verified": int(r["enterprise_verified"]),
                "hist_post_count": int(r["hist_post_count"]),
                "hist_avg_views": round(float(r["hist_avg_views"]), 1),
                "hist_recent3_views": round(float(r["hist_recent3_views"]), 1),
                "hist_eng_rate": round(float(r["hist_eng_rate"]), 4),
                "days_since_last_post": round(float(r["days_since_last_post"]), 1),
                "topic": str(r["topic"]),
                "format_tag": str(r["format_tag"]),
                "duration_sec": round(float(r["duration"]), 1),
                "is_english": int(r["is_english"]),
                "is_ads": int(r["is_ads"]),
                "hashtag_count": int(r["hashtag_count"]),
            })

        prompt = (
            "You are predicting TikTok day-7 video views (play_count) zero-shot using ONLY the "
            "pre-post creator and video features below. Guess the integer day-7 views for each item. "
            'Return ONLY a JSON array of objects [{"id": <int>, "pred_views": <int>}].\n\n'
            + json.dumps(items)
        )

        parsed, err, _ = call_gemini_json(
            prompt,
            temperature=0.0,
            timeout=45.0,
            retries=2,
            api_key=api_key,
            model_id=model_id,
        )
        if err:
            last_error = err
            if force:
                raise RuntimeError(err)
            return None

        rows = (
            parsed
            if isinstance(parsed, list)
            else (parsed.get("predictions") or parsed.get("items") or [])
            if isinstance(parsed, dict)
            else []
        )
        for row in rows:
            if isinstance(row, dict) and "id" in row and "pred_views" in row:
                pred_map[int(row["id"])] = max(0.0, float(row["pred_views"]))

    valid_idx = sorted(pred_map.keys())
    if not valid_idx:
        if force:
            raise RuntimeError(last_error or "The AI guess test did not return usable numbers. Please try again.")
        return None

    sub = sampled.iloc[valid_idx]
    y_true_s = sub["views"].values.astype(float)
    y_llm_s = np.array([pred_map[i] for i in valid_idx], dtype=float)
    y_mod_s = sub["pred_median"].values.astype(float)
    y_rec_s = sub["hist_recent3_views"].values.astype(float)

    def _lmae(y, yhat):
        return round(float(np.mean(np.abs(np.log1p(y) - np.log1p(np.maximum(0.0, yhat))))), 3)

    def _mdae(y, yhat):
        return round(float(np.median(np.abs(y - yhat))), 0)

    def _mae(y, yhat):
        return round(float(np.mean(np.abs(y - yhat))), 0)

    result = {
        "model": model_id,
        "sample_n": int(len(valid_idx)),
        "zero_shot_llm_log_mae": _lmae(y_true_s, y_llm_s),
        "zero_shot_llm_median_abs_err": _mdae(y_true_s, y_llm_s),
        "zero_shot_llm_mean_abs_err": _mae(y_true_s, y_llm_s),
        "sample_model_log_mae": _lmae(y_true_s, y_mod_s),
        "sample_model_median_abs_err": _mdae(y_true_s, y_mod_s),
        "sample_recent_avg_log_mae": _lmae(y_true_s, y_rec_s),
    }
    LLM_BASELINE_CACHE.parent.mkdir(parents=True, exist_ok=True)
    LLM_BASELINE_CACHE.write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


def merge_llm_baseline_into_validation(val_obj: dict, llm_eval: dict | None) -> dict:
    """Updates Check 2 baseline fields in a cached validation dict in-place."""
    if not llm_eval:
        return val_obj
    c2 = val_obj.setdefault("check_2_baselines", {})
    c2.update({
        "zero_shot_llm_log_mae": llm_eval.get("zero_shot_llm_log_mae"),
        "zero_shot_llm_median_abs_err": llm_eval.get("zero_shot_llm_median_abs_err"),
        "zero_shot_llm_mean_abs_err": llm_eval.get("zero_shot_llm_mean_abs_err"),
        "zero_shot_llm_model": llm_eval.get("model"),
        "zero_shot_llm_sample_n": llm_eval.get("sample_n"),
        "zero_shot_llm_sample_model_log_mae": llm_eval.get("sample_model_log_mae"),
        "zero_shot_llm_sample_model_mdae": llm_eval.get("sample_model_median_abs_err"),
    })
    return val_obj


def refresh_llm_baseline(engine_obj, val_obj: dict, *, force: bool = True) -> dict:
    """Computes/loads the Gemini Zero-Shot baseline using engine_obj's test split and merges it."""
    feat_df = getattr(engine_obj, "feat_df", None)
    if feat_df is None:
        creators_df, posts_df = load_dataset()
        feat_df = build_causal_features(posts_df, creators_df)
    test_eval = feat_df[feat_df["post_date"] >= CUTOFF_DATE].copy()
    preds = engine_obj.intel.predict_interval(test_eval)
    test_eval["pred_low"] = preds["pred_low"]
    test_eval["pred_median"] = preds["pred_median"]
    test_eval["pred_high"] = preds["pred_high"]
    llm_eval = evaluate_zero_shot_llm_baseline(test_eval, force=force)
    return merge_llm_baseline_into_validation(val_obj, llm_eval)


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

    # Baseline 2: Zero-Shot LLM (real Gemini API evaluation on stratified held-out sample, cached)
    try:
        llm_eval = evaluate_zero_shot_llm_baseline(test_eval)
    except Exception:
        llm_eval = None

    # Extra reference: Untrained follower heuristic (follower-to-view ratio learned globally from train median)
    train_ratio = float(np.median(train_df["views"] / np.maximum(1.0, train_df["prior_followers"])))
    y_heuristic_guess = np.maximum(50.0, test_eval["prior_followers"].values * train_ratio)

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
        "dataset": "lingbow/tiktok-video-engagement-200k (views in the first 7 days)",
        "total_creators": int(len(creators_df)),
        "cutoff_date": CUTOFF_DATE,
        "train_posts": int(len(train_df)),
        "test_posts": int(len(test_df)),
        "note_on_leakage": (
            f"Every estimate uses only older post history and follower counts from the day before posting "
            f"({fallback_pct}% of first-day posts used same-day counts). "
            f"Creator prices in INR are rough estimates from follower size; views, likes, comments, and followers are real."
        ),
        "check_1_temporal_split": {
            "model_log_mae": round(log_mae(y_true, y_med), 3),
            "model_rmsle": round(rmsle(y_true, y_med), 3),
            "model_median_abs_err": round(mdae(y_true, y_med), 0),
            "model_mean_abs_err": round(mae(y_true, y_med), 0),
            "honest_limit_note": "A few viral posts over 1 million views pull the average up, so typical views give a fairer picture of everyday creator performance.",
        },
        "check_2_baselines": {
            "recent_avg_log_mae": round(log_mae(y_true, y_recent_avg), 3),
            "recent_avg_median_abs_err": round(mdae(y_true, y_recent_avg), 0),
            "recent_avg_mean_abs_err": round(mae(y_true, y_recent_avg), 0),
            "zero_shot_llm_log_mae": llm_eval["zero_shot_llm_log_mae"] if llm_eval else None,
            "zero_shot_llm_median_abs_err": llm_eval["zero_shot_llm_median_abs_err"] if llm_eval else None,
            "zero_shot_llm_mean_abs_err": llm_eval["zero_shot_llm_mean_abs_err"] if llm_eval else None,
            "zero_shot_llm_model": llm_eval["model"] if llm_eval else None,
            "zero_shot_llm_sample_n": llm_eval["sample_n"] if llm_eval else None,
            "zero_shot_llm_sample_model_log_mae": llm_eval["sample_model_log_mae"] if llm_eval else None,
            "zero_shot_llm_sample_model_mdae": llm_eval["sample_model_median_abs_err"] if llm_eval else None,
            "llm_heuristic_log_mae": round(log_mae(y_true, y_heuristic_guess), 3),
            "llm_heuristic_median_abs_err": round(mdae(y_true, y_heuristic_guess), 0),
            "llm_heuristic_mean_abs_err": round(mae(y_true, y_heuristic_guess), 0),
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
