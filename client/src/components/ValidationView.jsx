import React from "react";
import { ShieldCheck, TrendingUp, BarChart3, Target } from "lucide-react";

export default function ValidationView({ validation, loading }) {
  if (loading || !validation) {
    return <div className="p-8 text-sm text-zinc-400">Loading validation metrics...</div>;
  }

  const c1 = validation.check_1_temporal_split;
  const c2 = validation.check_2_baselines;
  const c3 = validation.check_3_confidence_calibration;
  const c4 = validation.check_4_plan_backtest;
  const maxLogMae = Math.max(c1.model_log_mae, c2.recent_avg_log_mae, c2.llm_heuristic_log_mae);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-white">Model Validation</h2>
        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" /> {validation.test_posts.toLocaleString()} held-out posts (≥ {validation.cutoff_date})
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Checks 1 & 2 */}
        <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-white">
            <BarChart3 className="w-4 h-4 text-indigo-400" /> Accuracy vs. Baselines (Log-MAE)
          </div>
          <div className="space-y-3">
            {[
              { label: "Influencer Intel (ML)", val: c1.model_log_mae, mdae: c1.model_median_abs_err, main: true },
              { label: "Recent 3-Post Avg", val: c2.recent_avg_log_mae, mdae: c2.recent_avg_median_abs_err, main: false },
              { label: "Follower Heuristic", val: c2.llm_heuristic_log_mae, mdae: c2.llm_heuristic_median_abs_err, main: false },
            ].map((r) => (
              <div key={r.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className={r.main ? "text-indigo-300 font-medium" : "text-zinc-400"}>{r.label}</span>
                  <span className="text-zinc-300 tabular-nums">{r.val} · {r.mdae} MdAE</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${r.main ? "bg-indigo-500" : "bg-zinc-600"}`}
                    style={{ width: `${Math.round((r.val / maxLogMae) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Check 3 */}
        <div className="rounded-2xl bg-[#111116] border border-zinc-800/90 p-5 flex items-center gap-5">
          <div className="w-24 h-24 shrink-0 rounded-full border-4 border-emerald-500/30 flex flex-col items-center justify-center bg-emerald-500/5">
            <span className="text-xl font-bold text-emerald-400 tabular-nums">{c3.actual_coverage_pct}%</span>
            <span className="text-[10px] text-zinc-400">of 80% CI</span>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-1.5 text-sm font-medium text-white">
              <Target className="w-4 h-4 text-emerald-400" /> Interval Calibration
            </div>
            <p className="text-zinc-400">Conformal Quantile Regression calibrated to {c3.target_coverage_pct}%.</p>
          </div>
        </div>

        {/* Check 4 */}
        <div className="md:col-span-2 rounded-2xl bg-[#111116] border border-zinc-800/90 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> ₹10L Portfolio Backtest
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300">
              +{c4.views_lift_pct}% views lift
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 p-3.5">
              <div className="text-[11px] text-indigo-300">Our Plan ({c4.our_plan_creators} creators)</div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">
                {c4.our_plan_actual_views.toLocaleString("en-IN")} views
              </div>
            </div>
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3.5">
              <div className="text-[11px] text-zinc-400">Most-Followed ({c4.most_followed_creators} creators)</div>
              <div className="text-xl font-bold text-zinc-300 mt-0.5 tabular-nums">
                {c4.most_followed_actual_views.toLocaleString("en-IN")} views
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-zinc-500">{validation.note_on_leakage}</p>
    </div>
  );
}
