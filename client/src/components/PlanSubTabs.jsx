import React, { useState } from "react";
import { Check, CheckCircle2, ClipboardCheck, Copy, Lightbulb } from "lucide-react";
import {
  ALLOC_PALETTE,
  buildPlanSummaryText,
  fmtFollowers,
  fmtFormat,
  fmtInr,
  fmtTier,
  fmtTierHint,
  fmtViews,
  getCostPer1kViews,
  getCreatorDisplayName,
  getInitials,
  getReliabilityInfo,
} from "../utils/format";

export function BudgetBreakdownView({ recommendations = [], summary }) {
  const budgetInr = summary?.budget_inr || 0;
  const allocatedInr = summary?.allocated_inr || 0;
  const remainingInr = summary?.remaining_inr || 0;

  if (!recommendations.length) {
    return (
      <div className="paper-card p-6 text-xs text-[#93a7be]">
        Add a budget that fits at least one creator to see your cost breakdown.
      </div>
    );
  }

  const sizeOrder = ["nano", "micro", "mid", "macro"];
  const bySize = sizeOrder
    .map((tier) => {
      const items = recommendations.filter((r) => r.tier === tier);
      if (!items.length) return null;
      const spend = items.reduce((acc, r) => acc + r.simulated_price_inr, 0);
      const views = items.reduce((acc, r) => acc + r.pred_median, 0);
      return {
        tier,
        count: items.length,
        spend,
        views,
        pct: Math.round((spend / Math.max(1, allocatedInr)) * 100),
      };
    })
    .filter(Boolean);

  const maxSpend = Math.max(...recommendations.map((r) => r.simulated_price_inr), 1);

  return (
    <div className="space-y-4 anim-plan-in">
      <section className="paper-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#f1f6fc]">Spend mix by creator size</h2>
          <span className="text-xs text-[#93a7be] tabular-nums">
            {fmtInr(allocatedInr)} planned · {fmtInr(remainingInr)} left over
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {bySize.map((g) => (
            <div key={g.tier} className="rounded-xl bg-[#070d15]/85 border border-white/10 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#f1f6fc]">{fmtTier(g.tier)}</span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#38bdf8]/14 border border-[#38bdf8]/25 text-[#7dd3fc] tabular-nums">
                  {g.pct}%
                </span>
              </div>
              <div className="text-[11px] text-[#6e839b]">{fmtTierHint(g.tier)}</div>
              <div className="text-base font-semibold text-[#f1f6fc] tabular-nums pt-0.5">
                ~{fmtInr(g.spend)}
              </div>
              <div className="text-[11px] text-[#93a7be] tabular-nums">
                {g.count} {g.count === 1 ? "creator" : "creators"} · ~{fmtViews(g.views)} views
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="paper-card p-5 space-y-3.5 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#f1f6fc]">Cost per creator and value comparison</h2>
          <span className="text-[11px] text-[#6e839b]">Lower cost per 1k views = more reach per rupee</span>
        </div>

        <table className="w-full text-xs text-left min-w-[560px]">
          <thead>
            <tr className="border-b border-white/10 text-[10.5px] font-mono-code text-[#6e839b] uppercase tracking-wider">
              <th className="py-2.5 pr-3 font-medium">Creator</th>
              <th className="py-2.5 px-3 font-medium">Size</th>
              <th className="py-2.5 px-3 font-medium">Est. price</th>
              <th className="py-2.5 px-3 font-medium">Typical views</th>
              <th className="py-2.5 px-3 font-medium">Est. / 1k views</th>
              <th className="py-2.5 pl-3 font-medium">Suggested video</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6">
            {recommendations.map((c, idx) => {
              const palette = ALLOC_PALETTE[idx % ALLOC_PALETTE.length];
              const name = getCreatorDisplayName(c);
              const pct = Math.round((c.simulated_price_inr / Math.max(1, budgetInr)) * 100);
              const cpm = c.cpm_est_inr || getCostPer1kViews(c.simulated_price_inr, c.pred_median);
              const rel = getReliabilityInfo(c.trust_score, c.audit_status);
              return (
                <tr key={c.creator_id} className="hover:bg-white/4 transition-colors">
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-semibold border border-white/10 ${palette.softBg} ${palette.softText}`}
                        aria-hidden="true"
                      >
                        {getInitials(name)}
                      </span>
                      <div>
                        <div className="font-semibold text-[#f1f6fc]">{name}</div>
                        <div className="text-[11px] text-[#8fa3ba]">
                          {rel.tone === "ok" ? "Passed safety check" : rel.label}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-[#93a7be] tabular-nums">
                    {fmtTier(c.tier, { short: true })} · {fmtFollowers(c.followers)}
                  </td>
                  <td className="py-3 px-3 tabular-nums">
                    <div className="font-semibold text-[#f1f6fc]">~{fmtInr(c.simulated_price_inr)}</div>
                    <div className="mt-1 h-1.5 w-24 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${palette.bg}`}
                        style={{ width: `${Math.round((c.simulated_price_inr / maxSpend) * 100)}%` }}
                      />
                    </div>
                    <div className="text-[10.5px] text-[#6e839b] mt-0.5">{pct}% of budget</div>
                  </td>
                  <td className="py-3 px-3 font-medium text-[#38bdf8] tabular-nums">
                    {fmtViews(c.pred_median)}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#dce6f2] tabular-nums">
                    {cpm ? `~${fmtInr(cpm)}` : "—"}
                  </td>
                  <td className="py-3 pl-3 text-[#93a7be]">{fmtFormat(c.format)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export function OutreachChecklistCard({ plan, title }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildPlanSummaryText(plan, title));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <section className="paper-card p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-[#22d3ee]" aria-hidden="true" />
          <h2 className="text-[13px] font-semibold text-[#f1f6fc]">Before you pay any creator</h2>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-medium cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
              <span className="text-[#34d399]">Summary copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy plan & checklist</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#dce6f2]">
        {[
          "Confirm their real price quote, deliverables, and whether you can reuse the video as an ad.",
          "Ask for screenshots of their last 5 posts (views + audience location and age).",
          "Give each creator a unique coupon code or trackable link so you can measure real sales.",
          "Start with 1 test video before committing to a multi-post package.",
        ].map((item) => (
          <div key={item} className="flex items-start gap-2 rounded-xl bg-[#070d15]/85 border border-white/10 p-3">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399] shrink-0 mt-0.5" aria-hidden="true" />
            <span className="leading-relaxed">{item}</span>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-2 text-[11px] text-[#93a7be] pt-0.5">
        <Lightbulb className="w-3.5 h-3.5 text-[#f5b041] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          This planner estimates <strong className="text-[#f1f6fc]">reach and attention</strong>, not guaranteed checkout sales. Product price, page speed, and offer strength determine final orders.
        </span>
      </div>
    </section>
  );
}
