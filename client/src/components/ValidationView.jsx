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
        <div className="h-9 w-64 rounded-lg bg-[#e5e4dc]" />
        <div className="h-7 w-40 rounded-full bg-[#e5e4dc]" />
      </div>
      <div className="paper-card p-6 h-28 bg-[#eeede6]/60" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="paper-card p-5 h-56 bg-[#eeede6]/60" />
        <div className="paper-card p-5 h-56 bg-[#eeede6]/60" />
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
            <h1 className="font-display text-2xl text-[#0c1229]">
              Test results are not available right now
            </h1>
            <p className="text-sm text-[#565b69]">
              {error || "We could not load our past accuracy results. Please try again in a moment."}
            </p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-xs font-medium cursor-pointer"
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
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-[#0c1229]">Why trust this planner?</h1>
          <p className="text-sm text-[#565b69] mt-1">
            We tested our picks on{" "}
            <strong className="text-[#0c1229] tabular-nums">
              {validation.test_posts.toLocaleString("en-IN")} real posts
            </strong>{" "}
            it had never seen before.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1f7548] bg-[#e4f1e8] px-3 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tested on unseen newer posts</span>
        </span>
      </div>

      {/* Plain-English Verdict Banner */}
      <section className="rounded-[20px] bg-[#0c1229] text-white p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9db1ff]">
            The bottom line
          </div>
          <p className="font-display text-xl sm:text-2xl leading-snug text-white">
            For the same {fmtInr(c4.budget_inr)}, our creator mix brought about{" "}
            <span className="text-[#6de0a1]">{avgMultiple}× more average views</span> than hiring the
            2 biggest accounts
            {medMultiple ? ` (and ~${medMultiple}× steadier typical views).` : "."}
          </p>
        </div>
        <div className="shrink-0 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-center">
          <div className="text-2xl font-bold text-white tabular-nums">{inRangeCount} in 10</div>
          <div className="text-[11px] text-slate-300">posts hit our range</div>
        </div>
      </section>

      {/* Main Business-Owner Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Real strategy comparison */}
        <section className="md:col-span-2 paper-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0c1229]">
              <TrendingUp className="w-4 h-4 text-[#1f7548]" aria-hidden="true" />
              <span>Our mix vs. hiring the biggest names ({fmtInr(c4.budget_inr)} test)</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e4f1e8] text-[#1f7548] tabular-nums">
              ~{avgMultiple}× higher average reach
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-[#e9edfb]/65 border border-[#2446c7]/25 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#2446c7]">
                <span className="font-semibold">
                  Our planner ({c4.our_plan_creators} checked creators)
                </span>
                <span className="tabular-nums text-[11px] font-medium">
                  {fmtInr(c4.our_plan_spent_inr)}
                </span>
              </div>
              <div className="text-2xl font-bold text-[#0c1229] tabular-nums">
                {fmtViews(c4.our_plan_actual_views)}{" "}
                <span className="text-xs font-normal text-[#565b69]">avg views</span>
              </div>
              <div className="h-2.5 rounded-full bg-white overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2446c7]"
                  style={{
                    width: `${Math.round((c4.our_plan_actual_views / maxBacktestViews) * 100)}%`,
                  }}
                />
              </div>
              {typeof c4.our_plan_actual_median_views === "number" && (
                <div className="text-[11.5px] text-[#1d2130] tabular-nums">
                  Typical post total: <strong>{fmtViews(c4.our_plan_actual_median_views)} views</strong>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#565b69]">
                <span className="font-medium">
                  Biggest accounts only ({c4.most_followed_creators} creators)
                </span>
                <span className="tabular-nums text-[11px]">
                  {fmtInr(c4.most_followed_spent_inr)}
                </span>
              </div>
              <div className="text-2xl font-bold text-[#565b69] tabular-nums">
                {fmtViews(c4.most_followed_actual_views)}{" "}
                <span className="text-xs font-normal">avg views</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#e5e4dc] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#6b707c]"
                  style={{
                    width: `${Math.max(
                      6,
                      Math.round((c4.most_followed_actual_views / maxBacktestViews) * 100)
                    )}%`,
                  }}
                />
              </div>
              {typeof c4.most_followed_actual_median_views === "number" && (
                <div className="text-[11.5px] text-[#6b707c] tabular-nums">
                  Typical post total: {fmtViews(c4.most_followed_actual_median_views)} views
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-[#565b69] leading-relaxed">
            Spreading your budget across several checked creators reduces the risk of one quiet post eating your whole campaign.
          </p>
        </section>

        {/* Card 2: How often our range holds */}
        <section className="paper-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0c1229]">
              <Target className="w-4 h-4 text-[#1f7548]" aria-hidden="true" />
              <span>How reliable are our view ranges?</span>
            </div>
            <p className="text-xs text-[#565b69] leading-relaxed">
              Instead of promising one magic number, every creator shows a low-to-high range. In
              real follow-up posts,{" "}
              <strong className="text-[#0c1229]">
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
                    i < inRangeCount ? "bg-[#1f7548]" : "bg-[#e5e4dc]"
                  }`}
                />
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-[#565b69]">
              <span className="text-[#1f7548] font-semibold">
                {inRangeCount} landed inside range
              </span>
              <span>{10 - inRangeCount} went above or below</span>
            </div>
          </div>
        </section>

        {/* Card 3: Plain comparison vs common guessing methods */}
        <section className="paper-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0c1229]">
              <BarChart3 className="w-4 h-4 text-[#2446c7]" aria-hidden="true" />
              <span>Smaller misses than common guesses</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] tabular-nums">
              {improvementVsRecent}% closer
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {[
              {
                label: "Our planner",
                val: c1.model_log_mae,
                note: "Lowest error",
                main: true,
              },
              {
                label: "Looking at the last 3 posts only",
                val: c2.recent_avg_log_mae,
                note: `Our planner is ${improvementVsRecent}% closer`,
                main: false,
              },
              ...(hasZeroShotLlm
                ? [
                    {
                      label: "Asking a general AI to guess",
                      val: c2.zero_shot_llm_log_mae,
                      note:
                        improvementVsAi && improvementVsAi > 0
                          ? `Our planner is ${improvementVsAi}% closer`
                          : "Tested on 150 posts",
                      main: false,
                    },
                  ]
                : []),
              {
                label: "Guessing from follower count only",
                val: c2.llm_heuristic_log_mae,
                note: `Our planner is ${improvementVsFollowers}% closer`,
                main: false,
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between gap-2">
                  <span className={row.main ? "text-[#2446c7] font-semibold" : "text-[#565b69]"}>
                    {row.label}
                  </span>
                  <span className="text-[11px] text-[#6b707c] tabular-nums">{row.note}</span>
                </div>
                <div className="h-2 rounded-full bg-[#eeede6] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.main ? "bg-[#2446c7]" : "bg-[#94a3b8]"}`}
                    style={{ width: `${Math.round((row.val / maxLogMae) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#6b707c]">
            Shorter bars mean closer estimates to real video views.
          </p>
        </section>
      </div>

      {/* Honest Limitations in plain language */}
      <div className="rounded-2xl bg-[#f7ecda]/65 border border-[#94570a]/20 p-4 text-xs text-[#704207] leading-relaxed space-y-1">
        <div className="font-semibold text-[#94570a]">Honest limits to know</div>
        <p>{sanitizePlainText(c1.honest_limit_note || "A few viral posts pull averages up, so typical views give a fairer picture of everyday reach.")}</p>
        <p>
          Prices shown in this app are estimates based on follower count — real creator quotes vary by niche and negotiation. View estimates measure reach, not guaranteed checkout sales.
        </p>
      </div>

      {/* Progressive Disclosure: Collapsed Technical / Analyst Drawer */}
      <section className="paper-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechDetails((v) => !v)}
          aria-expanded={showTechDetails}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-2 text-xs font-medium text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1]/60 transition-colors cursor-pointer"
        >
          <span>For analysts & reviewers: view raw test metrics and methodology</span>
          {showTechDetails ? (
            <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showTechDetails && (
          <div className="px-5 pb-5 pt-2 border-t border-[#e3e1d9] space-y-4 text-xs text-[#565b69]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
              <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-3">
                <div className="text-[10.5px] text-[#6b707c]">Model Log-MAE</div>
                <div className="font-mono-code font-semibold text-[#0c1229] mt-0.5">{c1.model_log_mae}</div>
              </div>
              <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-3">
                <div className="text-[10.5px] text-[#6b707c]">Model RMSLE</div>
                <div className="font-mono-code font-semibold text-[#0c1229] mt-0.5">{c1.model_rmsle}</div>
              </div>
              <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-3">
                <div className="text-[10.5px] text-[#6b707c]">Median Abs. Error</div>
                <div className="font-mono-code font-semibold text-[#0c1229] mt-0.5">
                  {c1.model_median_abs_err.toLocaleString("en-IN")} views
                </div>
              </div>
              <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-3">
                <div className="text-[10.5px] text-[#6b707c]">CQR Log Margin</div>
                <div className="font-mono-code font-semibold text-[#0c1229] mt-0.5">
                  {typeof c3.cqr_log_margin === "number"
                    ? `${c3.cqr_log_margin > 0 ? "+" : ""}${c3.cqr_log_margin}`
                    : "—"}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11.5px] tabular-nums">
                <thead>
                  <tr className="border-b border-[#e3e1d9] text-[#6b707c]">
                    <th className="py-2 pr-3 font-semibold">Method</th>
                    <th className="py-2 px-3 font-semibold">Log-MAE</th>
                    <th className="py-2 px-3 font-semibold">Median AE</th>
                    <th className="py-2 pl-3 font-semibold">Mean AE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0eee6] font-mono-code text-[#1d2130]">
                  <tr>
                    <td className="py-2 pr-3 font-sans font-semibold text-[#2446c7]">Influencer Intel (Quantile HGBR + CQR)</td>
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

            <div className="space-y-1 text-[11px] text-[#6b707c] leading-relaxed">
              <p>
                <strong>Dataset:</strong> {validation.dataset} · Split cutoff:{" "}
                <span className="font-mono-code">{validation.cutoff_date}</span> · Training:{" "}
                {validation.train_posts.toLocaleString("en-IN")} posts · Held-out test:{" "}
                {validation.test_posts.toLocaleString("en-IN")} posts.
              </p>
              <p>
                <strong>Leakage note:</strong> {validation.note_on_leakage}
              </p>
              <p>
                <strong>Backtest lifts:</strong> Mean views +{c4.views_lift_pct}% · Median views +
                {typeof c4.median_views_lift_pct === "number"
                  ? c4.median_views_lift_pct.toLocaleString("en-IN")
                  : "—"}
                %.
              </p>
            </div>

            {/* Optional Zero-Shot LLM Baseline Runner */}
            <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-[#0c1229]">
                <Sparkles className="w-3.5 h-3.5 text-[#2446c7]" aria-hidden="true" />
                <span>
                  {hasZeroShotLlm
                    ? "Zero-shot AI baseline comparison cached."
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
                <p className="w-full text-[11px] text-[#ae3443] bg-[#f8e3e5] px-2.5 py-1.5 rounded-lg">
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
