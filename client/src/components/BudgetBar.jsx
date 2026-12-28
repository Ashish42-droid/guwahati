import React from "react";
import { ALLOC_PALETTE, fmtInr } from "../utils/format";

export default function BudgetBar({
  recommendations = [],
  budgetInr = 0,
  allocatedInr = 0,
  remainingInr = 0,
  highlightedCreatorId,
  onHighlightCreator,
}) {
  if (!recommendations.length || !budgetInr) return null;

  const utilizedPct = Math.min(100, Math.round((allocatedInr / Math.max(1, budgetInr)) * 100));
  const activeIdx = recommendations.findIndex((c) => c.creator_id === highlightedCreatorId);
  const activeCreator = activeIdx >= 0 ? recommendations[activeIdx] : null;
  const activePct = activeCreator
    ? ((activeCreator.simulated_price_inr / Math.max(1, budgetInr)) * 100).toFixed(1)
    : null;

  return (
    <section
      aria-label="Proportional budget allocation"
      className="paper-card p-4 space-y-3 anim-plan-in"
      style={{ "--stagger": 2 }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#0c1229]">Budget Allocation</span>
          <span className="font-mono-code tabular-nums text-[11px] px-2 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] font-medium">
            {utilizedPct}% used
          </span>
          {remainingInr > 0 && (
            <span className="text-[11px] text-[#565b69] tabular-nums">
              ({fmtInr(remainingInr)} unallocated)
            </span>
          )}
        </div>

        <div className="text-[11px] tabular-nums min-h-4">
          {activeCreator ? (
            <span className="text-[#2446c7] font-medium">
              {activeCreator.creator_name || activeCreator.creator_id} · {fmtInr(activeCreator.simulated_price_inr)} ({activePct}%)
            </span>
          ) : (
            <span className="text-[#6b707c]">Hover or focus a segment to inspect share</span>
          )}
        </div>
      </div>

      {/* Stacked proportional bar */}
      <div
        className="h-3 w-full rounded-full bg-[#eeede6] border border-[#e3e1d9] overflow-hidden flex gap-0.5 p-0.5"
        role="group"
        aria-label="Budget share per creator"
      >
        {recommendations.map((c, idx) => {
          const palette = ALLOC_PALETTE[idx % ALLOC_PALETTE.length];
          const pct = (c.simulated_price_inr / Math.max(1, budgetInr)) * 100;
          const isHighlighted = highlightedCreatorId === c.creator_id;
          return (
            <button
              key={c.creator_id}
              type="button"
              onMouseEnter={() => onHighlightCreator(c.creator_id)}
              onMouseLeave={() => onHighlightCreator(null)}
              onFocus={() => onHighlightCreator(c.creator_id)}
              onBlur={() => onHighlightCreator(null)}
              aria-label={`${c.creator_name || c.creator_id}: ${fmtInr(c.simulated_price_inr)}, ${pct.toFixed(1)}% of budget`}
              className={`${palette.bg} h-full min-w-[4px] rounded-xs transition-opacity cursor-pointer ${
                highlightedCreatorId && !isHighlighted ? "opacity-40" : "opacity-100"
              }`}
              style={{ width: `${pct}%` }}
            />
          );
        })}
      </div>

      {/* Non-color-only legend */}
      <div className="flex flex-wrap gap-1.5">
        {recommendations.map((c, idx) => {
          const palette = ALLOC_PALETTE[idx % ALLOC_PALETTE.length];
          const pct = Math.round((c.simulated_price_inr / Math.max(1, budgetInr)) * 100);
          const isHighlighted = highlightedCreatorId === c.creator_id;
          return (
            <button
              key={c.creator_id}
              type="button"
              onMouseEnter={() => onHighlightCreator(c.creator_id)}
              onMouseLeave={() => onHighlightCreator(null)}
              onFocus={() => onHighlightCreator(c.creator_id)}
              onBlur={() => onHighlightCreator(null)}
              className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-lg border transition-colors cursor-pointer tabular-nums ${
                isHighlighted
                  ? "bg-[#e9edfb] border-[#2446c7]/40 text-[#0c1229]"
                  : "bg-[#f7f6f1] border-[#e3e1d9] text-[#565b69] hover:text-[#0c1229]"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${palette.bg}`} aria-hidden="true" />
              <span className="font-medium">{c.creator_name || c.creator_id}</span>
              <span className="text-[#6b707c]">{pct}%</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
