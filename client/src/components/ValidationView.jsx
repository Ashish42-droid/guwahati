import React, { useState } from "react";
import {
  AlertCircle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { fmtInr, fmtViews, sanitizePlainText } from "../utils/format";

function ValidationSkeleton() {
  return (
    <div
      className="max-w-4xl mx-auto space-y-5 animate-pulse"
      aria-busy="true"
      aria-label="Loading accuracy checks"
    >
      <div className="flex items-center justify-between">
        <div className="h-9 w-64 rounded-lg bg-white/10" />
        <div className="h-7 w-40 rounded-full bg-white/10" />
      </div>
      <div className="paper-card p-6 h-28 bg-white/6" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="paper-card p-5 h-56 bg-white/6" />
        <div className="paper-card p-5 h-56 bg-white/6" />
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
  const [showTechDetails, setShowTechDetails] = useState(false);

  if (loading) return <ValidationSkeleton />;

  if (!validation) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="paper-card p-6 space-y-4 text-center">
          <div className="w-11 h-11 rounded-full bg-[#fb7185]/16 text-[#fb7185] flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display font-semibold text-2xl text-[#f1f6fc]">
              Test results are not available right now
            </h1>
            <p className="text-sm text-[#93a7be]">
              {error || "We could not load our past accuracy results. Please try again in a moment."}
            </p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Try again</span>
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

  const avgMultiple = (
    c4.our_plan_actual_views / Math.max(1, c4.most_followed_actual_views)
  ).toFixed(1);
  const medMultiple =
    typeof c4.our_plan_actual_median_views === "number" &&
    typeof c4.most_followed_actual_median_views === "number" &&
    c4.most_followed_actual_median_views > 0
      ? Math.round(c4.our_plan_actual_median_views / c4.most_followed_actual_median_views)
      : null;

  const improvementVsRecent = Math.round(
    ((c2.recent_avg_log_mae - c1.model_log_mae) / Math.max(0.01, c2.recent_avg_log_mae)) * 100
  );
  const improvementVsFollowers = Math.round(
    ((c2.llm_heuristic_log_mae - c1.model_log_mae) / Math.max(0.01, c2.llm_heuristic_log_mae)) * 100
  );
  const improvementVsAi =
    hasZeroShotLlm && typeof c2.zero_shot_llm_sample_model_log_mae === "number"
      ? Math.round(
          ((c2.zero_shot_llm_log_mae - c2.zero_shot_llm_sample_model_log_mae) /
            Math.max(0.01, c2.zero_shot_llm_log_mae)) *
            100
        )
      : null;

  const maxLogMae = Math.max(
    c1.model_log_mae,
    c2.recent_avg_log_mae,
    hasZeroShotLlm ? c2.zero_shot_llm_log_mae : 0,
    c2.llm_heuristic_log_mae,
    0.01
  );
  const maxBacktestViews = Math.max(
    c4.our_plan_actual_views,
    c4.most_followed_actual_views,
    1
  );
  const inRangeCount = Math.round((c3.actual_coverage_pct / 100) * 10);

  return (
    <div className="max-w-4xl mx-auto space-y-5 py-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display font-semibold text-3xl text-[#f1f6fc]">
            Why trust this planner?
          </h1>
          <p className="text-sm text-[#93a7be] mt-1">
            We tested our picks on{" "}
            <strong className="text-[#f1f6fc] tabular-nums">
              {validation.test_posts.toLocaleString("en-IN")} real posts
            </strong>{" "}
            it had never seen before.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34d399] bg-[#34d399]/14 border border-[#34d399]/28 px-3 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tested on unseen newer posts</span>
        </span>
      </div>

      {/* Verdict Banner */}
      <section
        data-original-verdict="true"
        className="hud-corners rounded-[20px] bg-gradient-to-br from-[#082233] via-[#0c1a2a] to-[#08111c] border border-[#38bdf8]/35 text-white p-5 sm:p-6 shadow-[var(--shadow-float)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="font-mono-code text-[10.5px] font-medium uppercase tracking-widest text-[#7dd3fc]">
            // The bottom line
          </div>
          <p className="font-display font-medium text-xl sm:text-2xl leading-snug text-[#f1f6fc]">
            For the same {fmtInr(c4.budget_inr)}, our creator mix brought about{" "}
            <span className="text-[#34d399] font-semibold">{avgMultiple}× more average views</span> than hiring the
            2 biggest accounts
            {medMultiple ? ` (and ~${medMultiple}× steadier typical views).` : "."}
          </p>
        </div>
        <div className="shrink-0 rounded-2xl bg-[#38bdf8]/10 border border-[#38bdf8]/30 px-4 py-3 text-center">
          <div className="text-2xl font-bold text-[#22d3ee] tabular-nums">{inRangeCount} in 10</div>
          <div className="text-[11px] text-[#b6cce0]">posts hit our range</div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1 */}
        <section className="md:col-span-2 paper-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f6fc]">
              <TrendingUp className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
              <span>Our mix vs. hiring the biggest names ({fmtInr(c4.budget_inr)} test)</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#34d399]/14 border border-[#34d399]/28 text-[#34d399] tabular-nums">
              ~{avgMultiple}× higher average reach
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-[#38bdf8]/10 border border-[#38bdf8]/30 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#7dd3fc]">
                <span className="font-semibold">
                  Our planner ({c4.our_plan_creators} checked creators)
                </span>
                <span className="tabular-nums text-[11px] font-medium">
                  {fmtInr(c4.our_plan_spent_inr)}
                </span>
              </div>
              <div className="text-2xl font-bold text-[#f1f6fc] tabular-nums">
                {fmtViews(c4.our_plan_actual_views)}{" "}
                <span className="text-xs font-normal text-[#93a7be]">avg views</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0ea5e9] to-[#22d3ee]"
                  style={{
                    width: `${Math.round((c4.our_plan_actual_views / maxBacktestViews) * 100)}%`,
                  }}
                />
              </div>
              {typeof c4.our_plan_actual_median_views === "number" && (
                <div className="text-[11.5px] text-[#dce6f2] tabular-nums">
                  Typical post total: <strong>{fmtViews(c4.our_plan_actual_median_views)} views</strong>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#070d15]/85 border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#93a7be]">
                <span className="font-medium">
                  Biggest accounts only ({c4.most_followed_creators} creators)
                </span>
                <span className="tabular-nums text-[11px]">
                  {fmtInr(c4.most_followed_spent_inr)}
                </span>
              </div>
              <div className="text-2xl font-bold text-[#93a7be] tabular-nums">
                {fmtViews(c4.most_followed_actual_views)}{" "}
                <span className="text-xs font-normal text-[#6e839b]">avg views</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#6e839b]"
                  style={{
                    width: `${Math.max(
                      6,
                      Math.round((c4.most_followed_actual_views / maxBacktestViews) * 100)
                    )}%`,
                  }}
                />
              </div>
              {typeof c4.most_followed_actual_median_views === "number" && (
                <div className="text-[11.5px] text-[#6e839b] tabular-nums">
                  Typical post total: {fmtViews(c4.most_followed_actual_median_views)} views
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-[#93a7be] leading-relaxed">
            Spreading your budget across several checked creators reduces the risk of one quiet post eating your whole campaign.
          </p>
        </section>

        {/* Card 2 */}
        <section className="paper-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f6fc]">
              <Target className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
              <span>How reliable are our view ranges?</span>
            </div>
            <p className="text-xs text-[#93a7be] leading-relaxed">
              Instead of promising one magic number, every creator shows a low-to-high range. In
              real follow-up posts,{" "}
              <strong className="text-[#f1f6fc]">
                {c3.actual_coverage_pct}% landed inside their predicted range
              </strong>{" "}
              (our goal was {c3.target_coverage_pct}%).
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5" role="img" aria-label={`${inRangeCount} out of 10 posts landed inside the predicted range`}>
              {Array.from({ length: 10 }).map((_, i) => (
                <span
                  key={i}
                  className={`flex-1 h-7 rounded-lg transition-colors ${
                    i < inRangeCount
                      ? "bg-gradient-to-t from-[#059669] to-[#34d399] shadow-[0_0_12px_-4px_rgba(52,211,153,0.65)]"
                      : "bg-white/10"
                  }`}
                />
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-[#93a7be]">
              <span className="text-[#34d399] font-semibold">
                {inRangeCount} landed inside range
              </span>
              <span>{10 - inRangeCount} went above or below</span>
            </div>
          </div>
        </section>

        {/* Card 3 */}
        <section className="paper-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f6fc]">
              <BarChart3 className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
              <span>Smaller misses than common guesses</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#38bdf8]/14 border border-[#38bdf8]/25 text-[#7dd3fc] tabular-nums">
              {improvementVsRecent}% closer
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {[
              {
                label: "Our planner",
                val: c1.model_log_mae,
                note: `Lowest error · ${c1.model_log_mae} Log-MAE`,
                barClass: "bg-gradient-to-r from-[#0ea5e9] to-[#22d3ee]",
                main: true,
              },
              {
                label: "Looking at the last 3 posts only",
                val: c2.recent_avg_log_mae,
                note: `Our planner is ${improvementVsRecent}% closer`,
                barClass: "bg-[#6e839b]/60",
                main: false,
              },
              ...(hasZeroShotLlm
                ? [
                    {
                      label: `Zero-Shot LLM Baseline (${c2.zero_shot_llm_model || "gemini-3.5-flash-lite"})`,
                      val: c2.zero_shot_llm_log_mae,
                      note:
                        improvementVsAi && improvementVsAi > 0
                          ? `Our planner is ${improvementVsAi}% closer (n=${c2.zero_shot_llm_sample_n || 150})`
                          : `${c2.zero_shot_llm_log_mae} Log-MAE (n=${c2.zero_shot_llm_sample_n || 150})`,
                      subnote:
                        typeof c2.zero_shot_llm_sample_model_log_mae === "number"
                          ? `Same ${c2.zero_shot_llm_sample_n || 150}-post sample: ${c2.zero_shot_llm_log_mae} vs ${c2.zero_shot_llm_sample_model_log_mae} Log-MAE` +
                            (typeof c2.zero_shot_llm_median_abs_err === "number" &&
                            typeof c2.zero_shot_llm_sample_model_mdae === "number"
                              ? ` · ${c2.zero_shot_llm_median_abs_err.toLocaleString("en-IN")} vs ${c2.zero_shot_llm_sample_model_mdae.toLocaleString("en-IN")} Median AE`
                              : "")
                          : null,
                      barClass: "bg-[#f5b041]/80",
                      main: false,
                    },
                  ]
                : []),
              {
                label: "Guessing from follower count only",
                val: c2.llm_heuristic_log_mae,
                note: `Our planner is ${improvementVsFollowers}% closer`,
                barClass: "bg-[#6e839b]/60",
                main: false,
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <span className={row.main ? "text-[#38bdf8] font-semibold" : "text-[#a8bdd4]"}>
                    {row.label}
                  </span>
                  <span className="text-[11px] text-[#8fa3ba] tabular-nums">{row.note}</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.barClass}`}
                    style={{ width: `${Math.round((row.val / maxLogMae) * 100)}%` }}
                  />
                </div>
                {row.subnote && (
                  <div className="text-[10.5px] text-[#6e839b] tabular-nums">{row.subnote}</div>
                )}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#6e839b]">
            Shorter bars mean closer estimates to real video views.
          </p>
        </section>
      </div>

      {/* Honest Limits */}
      <div className="rounded-2xl bg-[#f5b041]/10 border border-[#f5b041]/25 p-4 text-xs text-[#fde68a]/90 leading-relaxed space-y-1">
        <div className="font-semibold text-[#fcd34d]">Honest limits to know</div>
        <p>{sanitizePlainText(c1.honest_limit_note || "A few viral posts pull averages up, so typical views give a fairer picture of everyday reach.")}</p>
        <p>
          Prices shown in this app are estimates based on follower count — real creator quotes vary by niche and negotiation. View estimates measure reach, not guaranteed checkout sales.
        </p>
      </div>

      {/* Collapsed Technical / Analyst Drawer */}
      <section className="paper-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechDetails((v) => !v)}
          aria-expanded={showTechDetails}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-2 text-xs font-medium text-[#93a7be] hover:text-[#f1f6fc] hover:bg-white/4 transition-colors cursor-pointer"
        >
          <span>For analysts & reviewers: view raw test metrics and methodology</span>
          {showTechDetails ? (
            <ChevronUp className="w-4 h-4 shrink-0 text-[#38bdf8]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0 text-[#38bdf8]" aria-hidden="true" />
          )}
        </button>

        {showTechDetails && (
          <div className="px-5 pb-5 pt-3 border-t border-white/10 space-y-4 text-xs text-[#93a7be]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
              <div className="rounded-xl bg-[#070d15]/85 border border-white/10 p-3">
                <div className="text-[10.5px] text-[#6e839b]">Model Log-MAE</div>
                <div className="font-mono-code font-semibold text-[#38bdf8] mt-0.5">{c1.model_log_mae}</div>
              </div>
              <div className="rounded-xl bg-[#070d15]/85 border border-white/10 p-3">
                <div className="text-[10.5px] text-[#6e839b]">Model RMSLE</div>
                <div className="font-mono-code font-semibold text-[#f1f6fc] mt-0.5">{c1.model_rmsle}</div>
              </div>
              <div className="rounded-xl bg-[#070d15]/85 border border-white/10 p-3">
                <div className="text-[10.5px] text-[#6e839b]">Median Abs. Error</div>
                <div className="font-mono-code font-semibold text-[#f1f6fc] mt-0.5">
                  {c1.model_median_abs_err.toLocaleString("en-IN")} views
                </div>
              </div>
              <div className="rounded-xl bg-[#070d15]/85 border border-white/10 p-3">
                <div className="text-[10.5px] text-[#6e839b]">CQR Log Margin</div>
                <div className="font-mono-code font-semibold text-[#34d399] mt-0.5">
                  {typeof c3.cqr_log_margin === "number"
                    ? `${c3.cqr_log_margin > 0 ? "+" : ""}${c3.cqr_log_margin}`
                    : "—"}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11.5px] tabular-nums">
                <thead>
                  <tr className="border-b border-white/10 text-[#6e839b]">
                    <th className="py-2 pr-3 font-semibold">Method</th>
                    <th className="py-2 px-3 font-semibold">Log-MAE</th>
                    <th className="py-2 px-3 font-semibold">Median AE</th>
                    <th className="py-2 pl-3 font-semibold">Mean AE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 font-mono-code text-[#dce6f2]">
                  <tr>
                    <td className="py-2 pr-3 font-sans font-semibold text-[#38bdf8]">Influencer Intel (Quantile HGBR + CQR)</td>
                    <td className="py-2 px-3">{c1.model_log_mae}</td>
                    <td className="py-2 px-3">{c1.model_median_abs_err.toLocaleString("en-IN")}</td>
                    <td className="py-2 pl-3">{c1.model_mean_abs_err.toLocaleString("en-IN")}</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-sans">Recent 3-post average</td>
                    <td className="py-2 px-3">{c2.recent_avg_log_mae}</td>
                    <td className="py-2 px-3">{c2.recent_avg_median_abs_err.toLocaleString("en-IN")}</td>
                    <td className="py-2 pl-3">{c2.recent_avg_mean_abs_err.toLocaleString("en-IN")}</td>
                  </tr>
                  {hasZeroShotLlm && (
                    <tr>
                      <td className="py-2 pr-3 font-sans">
                        Zero-shot LLM ({c2.zero_shot_llm_model || "LLM"}, n={c2.zero_shot_llm_sample_n})
                      </td>
                      <td className="py-2 px-3">{c2.zero_shot_llm_log_mae}</td>
                      <td className="py-2 px-3">{c2.zero_shot_llm_median_abs_err.toLocaleString("en-IN")}</td>
                      <td className="py-2 pl-3">
                        {typeof c2.zero_shot_llm_mean_abs_err === "number"
                          ? c2.zero_shot_llm_mean_abs_err.toLocaleString("en-IN")
                          : "—"}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="py-2 pr-3 font-sans">Follower-count heuristic</td>
                    <td className="py-2 px-3">{c2.llm_heuristic_log_mae}</td>
                    <td className="py-2 px-3">{c2.llm_heuristic_median_abs_err.toLocaleString("en-IN")}</td>
                    <td className="py-2 pl-3">{c2.llm_heuristic_mean_abs_err.toLocaleString("en-IN")}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-1 text-[11px] text-[#8fa3ba] leading-relaxed">
              <p>
                <strong className="text-[#dce6f2]">Dataset:</strong> {validation.dataset} · Split cutoff:{" "}
                <span className="font-mono-code text-[#7dd3fc]">{validation.cutoff_date}</span> · Training:{" "}
                {validation.train_posts.toLocaleString("en-IN")} posts · Held-out test:{" "}
                {validation.test_posts.toLocaleString("en-IN")} posts.
              </p>
              <p>
                <strong className="text-[#dce6f2]">Leakage note:</strong> {validation.note_on_leakage}
              </p>
              <p>
                <strong className="text-[#dce6f2]">Backtest lifts:</strong> Mean views +{c4.views_lift_pct}% · Median views +
                {typeof c4.median_views_lift_pct === "number"
                  ? c4.median_views_lift_pct.toLocaleString("en-IN")
                  : "—"}
                %.
              </p>
            </div>

            <div className="rounded-xl bg-[#070d15]/85 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-[#dce6f2]">
                <Sparkles className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
                <span>
                  {hasZeroShotLlm
                    ? c2.zero_shot_llm_source === "readme_benchmark"
                      ? `Zero-shot AI baseline benchmark loaded (${c2.zero_shot_llm_model || "gemini-3.5-flash-lite"}, n=${c2.zero_shot_llm_sample_n || 150}).`
                      : "Zero-shot AI baseline comparison cached."
                    : "Run optional zero-shot AI baseline test (150 held-out posts)."}
                </span>
              </div>
              {geminiConfigured ? (
                <button
                  type="button"
                  disabled={runningLlm}
                  onClick={onRunLlmBaseline}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-medium cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${runningLlm ? "animate-spin" : ""}`} aria-hidden="true" />
                  <span>{runningLlm ? "Running..." : hasZeroShotLlm ? "Run again" : "Run baseline"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRefreshHealth}
                  className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Check connection</span>
                </button>
              )}
              {llmError && (
                <p className="w-full text-[11px] text-[#fda4af] bg-[#fb7185]/14 px-2.5 py-1.5 rounded-lg">
                  {llmError}
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
