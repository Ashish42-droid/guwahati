import React from "react";
import { ShieldCheck, TrendingUp, BarChart3, Target, Sparkles, RefreshCw, AlertCircle } from "lucide-react";
import { fmtInr, fmtViews } from "../utils/format";

function ValidationSkeleton() {
  return (
    <div
      className="max-w-4xl mx-auto space-y-5 animate-pulse"
      aria-busy="true"
      aria-label="Loading validation metrics"
    >
      <div className="flex items-center justify-between">
        <div className="h-8 w-52 rounded-lg bg-[#e5e4dc]" />
        <div className="h-7 w-44 rounded-full bg-[#e5e4dc]" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="paper-card p-5 space-y-4">
          <div className="h-4 w-40 rounded bg-[#e5e4dc]" />
          <div className="h-2.5 w-full rounded-full bg-[#eeede6]" />
          <div className="h-2.5 w-4/5 rounded-full bg-[#eeede6]" />
          <div className="h-2.5 w-5/6 rounded-full bg-[#eeede6]" />
        </div>
        <div className="paper-card p-5 flex items-center gap-4">
          <div className="w-24 h-24 rounded-full bg-[#eeede6] shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-36 rounded bg-[#e5e4dc]" />
            <div className="h-3 w-full rounded bg-[#eeede6]" />
            <div className="h-3 w-2/3 rounded bg-[#eeede6]" />
          </div>
        </div>
        <div className="md:col-span-2 paper-card p-5 space-y-3">
          <div className="h-4 w-56 rounded bg-[#e5e4dc]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="h-24 rounded-xl bg-[#eeede6]" />
            <div className="h-24 rounded-xl bg-[#eeede6]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ValidationView({
  validation,
  loading,
  error = "",
  onRetry,
  geminiConfigured = false,
  runningLlm = false,
  llmError = "",
  onRunLlmBaseline,
  onRefreshHealth,
}) {
  if (loading) {
    return <ValidationSkeleton />;
  }

  if (!validation) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="paper-card p-6 space-y-4 text-center">
          <div className="w-11 h-11 rounded-full bg-[#f8e3e5] text-[#ae3443] flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl text-[#0c1229]">Validation metrics unavailable</h1>
            <p className="text-sm text-[#565b69]">
              {error || "Start the Express gateway (:5000) and Python ML service (:8000) to inspect live held-out checks."}
            </p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-xs font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry Validation</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const c1 = validation.check_1_temporal_split;
  const c2 = validation.check_2_baselines;
  const c3 = validation.check_3_confidence_calibration;
  const c4 = validation.check_4_plan_backtest;

  const hasZeroShotLlm =
    typeof c2.zero_shot_llm_log_mae === "number" && c2.zero_shot_llm_log_mae !== null;

  const maxLogMae = Math.max(
    c1.model_log_mae,
    c2.recent_avg_log_mae,
    hasZeroShotLlm ? c2.zero_shot_llm_log_mae : 0,
    c2.llm_heuristic_log_mae,
    0.01
  );
  const improvementVsRecent = Math.round(
    ((c2.recent_avg_log_mae - c1.model_log_mae) / Math.max(0.01, c2.recent_avg_log_mae)) * 100
  );
  const maxBacktestViews = Math.max(
    c4.our_plan_actual_views,
    c4.most_followed_actual_views,
    1
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-[#0c1229]">Model Validation</h1>
          <p className="text-xs text-[#565b69] mt-1 tabular-nums">
            Trained on {validation.train_posts.toLocaleString("en-IN")} pre-cutoff posts · Evaluated
            strictly on {validation.test_posts.toLocaleString("en-IN")} held-out posts
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1f7548] bg-[#e4f1e8] px-3 py-1 rounded-full tabular-nums">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Cutoff ≥ {validation.cutoff_date}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Checks 1 & 2 */}
        <section className="paper-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0c1229]">
              <BarChart3 className="w-4 h-4 text-[#2446c7]" aria-hidden="true" />
              <span>Accuracy vs. Baselines</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] tabular-nums">
              {improvementVsRecent}% lower Log-MAE
            </span>
          </div>

          <div className="text-[11px] text-[#6b707c]">
            Log-MAE &amp; Median Absolute Error (lower is better)
          </div>

          <div className="space-y-3">
            {[
              {
                label: "Influencer Intel (ML)",
                val: c1.model_log_mae,
                mdae: c1.model_median_abs_err,
                main: true,
              },
              {
                label: "Recent 3-Post Avg",
                val: c2.recent_avg_log_mae,
                mdae: c2.recent_avg_median_abs_err,
                main: false,
              },
              ...(hasZeroShotLlm
                ? [
                    {
                      label: `Zero-Shot LLM (${c2.zero_shot_llm_model || "LLM"}, n=${c2.zero_shot_llm_sample_n})`,
                      val: c2.zero_shot_llm_log_mae,
                      mdae: c2.zero_shot_llm_median_abs_err,
                      sub:
                        typeof c2.zero_shot_llm_sample_model_log_mae === "number"
                          ? `Same n=${c2.zero_shot_llm_sample_n} sample ML: ${c2.zero_shot_llm_sample_model_log_mae} Log-MAE · ${c2.zero_shot_llm_sample_model_mdae} MdAE`
                          : null,
                      main: false,
                    },
                  ]
                : []),
              {
                label: "Follower Heuristic (Ref)",
                val: c2.llm_heuristic_log_mae,
                mdae: c2.llm_heuristic_median_abs_err,
                main: false,
              },
            ].map((r) => (
              <div key={r.label} className="space-y-1.5">
                <div className="flex justify-between text-xs gap-2">
                  <span className={r.main ? "text-[#2446c7] font-semibold" : "text-[#565b69]"}>
                    {r.label}
                  </span>
                  <span className="font-mono-code text-[#1d2130] tabular-nums">
                    {r.val} · {r.mdae} MdAE
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#eeede6] border border-[#e3e1d9] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${r.main ? "bg-[#2446c7]" : "bg-[#94a3b8]"}`}
                    style={{ width: `${Math.round((r.val / maxLogMae) * 100)}%` }}
                  />
                </div>
                {r.sub && (
                  <div className="text-[10px] text-[#6b707c] tabular-nums">{r.sub}</div>
                )}
              </div>
            ))}
          </div>

          {!hasZeroShotLlm ? (
            <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#0c1229]">
                  <Sparkles className="w-3.5 h-3.5 text-[#2446c7]" aria-hidden="true" />
                  <span>Zero-Shot Gemini Baseline</span>
                </div>
                {geminiConfigured ? (
                  <button
                    type="button"
                    disabled={runningLlm}
                    onClick={onRunLlmBaseline}
                    className="btn-primary inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer disabled:opacity-50"
                  >
                    {runningLlm && <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />}
                    <span>{runningLlm ? "Running Gemini..." : "Run Gemini (n=150)"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onRefreshHealth}
                    className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    <span>Check .env</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#565b69] leading-relaxed">
                {geminiConfigured
                  ? "GEMINI_API_KEY detected in .env. Run the live Gemini benchmark on held-out posts to compare it against Influencer Intel."
                  : "Add GEMINI_API_KEY in .env, then click Check .env to run the live Gemini Zero-Shot LLM baseline."}
              </p>
              {llmError && (
                <p className="text-[11px] text-[#ae3443] bg-[#f8e3e5] px-2.5 py-1.5 rounded-lg">
                  {llmError}
                </p>
              )}
            </div>
          ) : (
            geminiConfigured && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#565b69]">
                <span>Gemini Zero-Shot benchmark cached in data/llm_baseline_cache.json</span>
                <button
                  type="button"
                  disabled={runningLlm}
                  onClick={onRunLlmBaseline}
                  className="inline-flex items-center gap-1 text-[#2446c7] hover:underline font-medium cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${runningLlm ? "animate-spin" : ""}`} aria-hidden="true" />
                  <span>{runningLlm ? "Refreshing..." : "Re-run Gemini"}</span>
                </button>
              </div>
            )
          )}

          <div className="pt-2.5 border-t border-[#e3e1d9] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#565b69] tabular-nums">
            <span>RMSLE: {c1.model_rmsle}</span>
            <span>Mean AE: {c1.model_mean_abs_err.toLocaleString("en-IN")} views</span>
          </div>
        </section>

        {/* Check 3 */}
        <section className="paper-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="w-24 h-24 shrink-0 rounded-full border-4 border-[#1f7548]/30 flex flex-col items-center justify-center bg-[#e4f1e8]">
              <span className="font-mono-code text-xl font-bold text-[#1f7548] tabular-nums">
                {c3.actual_coverage_pct}%
              </span>
              <span className="text-[11px] text-[#1f7548]">of {c3.target_coverage_pct}% CI</span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0c1229]">
                <Target className="w-4 h-4 text-[#1f7548]" aria-hidden="true" />
                <span>Interval Calibration</span>
              </div>
              <p className="text-[#565b69] leading-relaxed">
                Conformal Quantile Regression calibrated to {c3.target_coverage_pct}% target
                coverage on held-out posts.
              </p>
            </div>
          </div>

          <div className="space-y-1.5 pt-2.5 border-t border-[#e3e1d9]">
            <div className="flex justify-between text-[11px] text-[#565b69] tabular-nums">
              <span>Coverage calibration</span>
              <span className="font-mono-code text-[#1f7548] font-medium">
                {c3.actual_coverage_pct}% / {c3.target_coverage_pct}% target
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-[#eeede6] border border-[#e3e1d9] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1f7548]"
                style={{ width: `${Math.min(100, c3.actual_coverage_pct)}%` }}
              />
              <span
                className="absolute inset-y-0 w-0.5 bg-[#0c1229]"
                style={{ left: `${c3.target_coverage_pct}%` }}
                title={`Target ${c3.target_coverage_pct}%`}
              />
            </div>
            {typeof c3.cqr_log_margin === "number" && (
              <div className="text-[11px] text-[#6b707c] font-mono-code tabular-nums">
                CQR conformal margin: ±{c3.cqr_log_margin} log units
              </div>
            )}
          </div>
        </section>

        {/* Check 4 */}
        <section className="md:col-span-2 paper-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0c1229]">
              <TrendingUp className="w-4 h-4 text-[#1f7548]" aria-hidden="true" />
              <span>{fmtInr(c4.budget_inr)} Portfolio Backtest (Held-Out Oct–Nov Posts)</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e4f1e8] text-[#1f7548] tabular-nums">
                +{c4.views_lift_pct}% mean views lift
              </span>
              {typeof c4.median_views_lift_pct === "number" && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e9edfb] text-[#2446c7] tabular-nums">
                  +{c4.median_views_lift_pct.toLocaleString("en-IN")}% median lift
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-[#e9edfb]/60 border border-[#2446c7]/25 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#2446c7]">
                <span className="font-semibold">Our Co-Pilot Plan ({c4.our_plan_creators} creators)</span>
                <span className="font-mono-code tabular-nums text-[11px]">
                  {fmtInr(c4.our_plan_spent_inr)}
                </span>
              </div>
              <div className="font-mono-code text-xl font-bold text-[#0c1229] tabular-nums">
                {c4.our_plan_actual_views.toLocaleString("en-IN")} views
              </div>
              <div className="h-2 rounded-full bg-white overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2446c7]"
                  style={{
                    width: `${Math.round((c4.our_plan_actual_views / maxBacktestViews) * 100)}%`,
                  }}
                />
              </div>
              {typeof c4.our_plan_actual_median_views === "number" && (
                <div className="text-[11px] text-[#1d2130] tabular-nums">
                  Median portfolio sum: {fmtViews(c4.our_plan_actual_median_views)}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#565b69]">
                <span className="font-medium">
                  Most-Followed Baseline ({c4.most_followed_creators} creators)
                </span>
                <span className="font-mono-code tabular-nums text-[11px]">
                  {fmtInr(c4.most_followed_spent_inr)}
                </span>
              </div>
              <div className="font-mono-code text-xl font-bold text-[#565b69] tabular-nums">
                {c4.most_followed_actual_views.toLocaleString("en-IN")} views
              </div>
              <div className="h-2 rounded-full bg-[#e5e4dc] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#6b707c]"
                  style={{
                    width: `${Math.max(
                      4,
                      Math.round((c4.most_followed_actual_views / maxBacktestViews) * 100)
                    )}%`,
                  }}
                />
              </div>
              {typeof c4.most_followed_actual_median_views === "number" && (
                <div className="text-[11px] text-[#6b707c] tabular-nums">
                  Median portfolio sum: {fmtViews(c4.most_followed_actual_median_views)}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="text-xs text-[#565b69] space-y-1">
        {c1.honest_limit_note && <p>{c1.honest_limit_note}</p>}
        <p>{validation.note_on_leakage}</p>
      </div>
    </div>
  );
}
