import React, { useState } from "react";
import {
  ALLOC_PALETTE,
  computeRoundedShares,
  fmtInr,
  fmtTier,
  fmtViews,
  getCostPer1kViews,
  getCreatorDisplayName,
  getInitials,
} from "../utils/format";

export default function BudgetBar({
  recommendations = [],
  budgetInr = 0,
  allocatedInr = 0,
  remainingInr = 0,
  highlightedCreatorId,
  onHighlightCreator,
  onSelectCreator,
}) {
  const [hoveredLeftover, setHoveredLeftover] = useState(false);

  if (!recommendations.length || !budgetInr) return null;

  const utilizedPct = Math.min(100, Math.round((allocatedInr / Math.max(1, budgetInr)) * 100));
  const leftoverPct = Math.max(0, (remainingInr / Math.max(1, budgetInr)) * 100);
  const shareValues = [
    ...recommendations.map((c) => c.simulated_price_inr),
    ...(remainingInr > 0 ? [remainingInr] : []),
  ];
  const roundedShares = computeRoundedShares(shareValues);
  const leftoverPctRound = remainingInr > 0 ? roundedShares[roundedShares.length - 1] : 0;

  const activeIdx = recommendations.findIndex((c) => c.creator_id === highlightedCreatorId);
  const activeCreator = activeIdx >= 0 ? recommendations[activeIdx] : null;
  const activePalette = activeIdx >= 0 ? ALLOC_PALETTE[activeIdx % ALLOC_PALETTE.length] : null;

  // Compute horizontal center of the highlighted segment for floating tooltip positioning
  let activeCenterPct = 50;
  if (activeIdx >= 0) {
    let cum = 0;
    for (let i = 0; i < activeIdx; i++) {
      cum += (recommendations[i].simulated_price_inr / Math.max(1, budgetInr)) * 100;
    }
    const segW = (recommendations[activeIdx].simulated_price_inr / Math.max(1, budgetInr)) * 100;
    activeCenterPct = Math.min(82, Math.max(18, cum + segW / 2));
  } else if (hoveredLeftover) {
    activeCenterPct = Math.min(86, Math.max(72, 100 - leftoverPct / 2));
  }

  const activeSharePct = activeIdx >= 0 ? roundedShares[activeIdx] : null;
  const activeCpm = activeCreator
    ? getCostPer1kViews(activeCreator.simulated_price_inr, activeCreator.pred_median)
    : null;

  return (
    <section
      aria-label="How your budget is split"
      className="paper-card p-4 sm:p-5 space-y-3.5 anim-plan-in"
      style={{ "--stagger": 2 }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-[#0c1229]">How your budget is split</span>
          <span className="tabular-nums text-[11px] px-2.5 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] font-semibold">
            {utilizedPct}% used
          </span>
          {remainingInr > 0 && (
            <span className="text-[11px] text-[#565b69] tabular-nums">
              {fmtInr(remainingInr)} left over
            </span>
          )}
        </div>

        <span className="text-[11px] text-[#6b707c]">
          Hover to compare · Click a creator to inspect
        </span>
      </div>

      {/* Segmented bar + floating popover tooltip BELOW bar (never overlaps header badges) */}
      <div className="relative">
        <div
          className="h-3.5 w-full rounded-full bg-[#eeede6] border border-[#e3e1d9] overflow-hidden flex gap-0.5 p-0.5"
          role="group"
          aria-label="Share of budget for each creator"
        >
          {recommendations.map((c, idx) => {
            const palette = ALLOC_PALETTE[idx % ALLOC_PALETTE.length];
            const pct = (c.simulated_price_inr / Math.max(1, budgetInr)) * 100;
            const isHighlighted = highlightedCreatorId === c.creator_id;
            const dimmed = (highlightedCreatorId && !isHighlighted) || hoveredLeftover;
            return (
              <button
                key={c.creator_id}
                type="button"
                onMouseEnter={() => {
                  setHoveredLeftover(false);
                  onHighlightCreator(c.creator_id);
                }}
                onMouseLeave={() => onHighlightCreator(null)}
                onFocus={() => {
                  setHoveredLeftover(false);
                  onHighlightCreator(c.creator_id);
                }}
                onBlur={() => onHighlightCreator(null)}
                onClick={() => onSelectCreator?.(c.creator_id)}
                aria-label={`${getCreatorDisplayName(c)}: ${fmtInr(c.simulated_price_inr)} estimated, ${pct.toFixed(1)}% of budget`}
                className={`${palette.bg} h-full min-w-[5px] rounded-full transition-opacity cursor-pointer ${
                  dimmed ? "opacity-35" : "opacity-100"
                }`}
                style={{ width: `${pct}%` }}
              />
            );
          })}

          {remainingInr > 0 && leftoverPct >= 0.5 && (
            <button
              type="button"
              onMouseEnter={() => {
                onHighlightCreator(null);
                setHoveredLeftover(true);
              }}
              onMouseLeave={() => setHoveredLeftover(false)}
              onFocus={() => {
                onHighlightCreator(null);
                setHoveredLeftover(true);
              }}
              onBlur={() => setHoveredLeftover(false)}
              aria-label={`Leftover budget: ${fmtInr(remainingInr)}, ${leftoverPctRound}% of budget`}
              className="h-full min-w-[4px] rounded-full bg-[#d6d3c8] hover:bg-[#c8c5b9] transition-colors cursor-default"
              style={{ width: `${leftoverPct}%` }}
            />
          )}
        </div>

        {(activeCreator || hoveredLeftover) && (
          <div
            role="tooltip"
            className="hidden sm:block pointer-events-none absolute top-[calc(100%+8px)] z-30 -translate-x-1/2 w-56 rounded-xl bg-white border border-[#e3e1d9] shadow-[var(--shadow-float)] px-3 py-2 text-[11px] transition-all duration-150"
            style={{ left: `${activeCenterPct}%` }}
          >
            {activeCreator ? (
              <div className="flex items-start gap-2">
                <span
                  className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[10px] font-semibold ${activePalette.softBg} ${activePalette.softText}`}
                  aria-hidden="true"
                >
                  {getInitials(getCreatorDisplayName(activeCreator))}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-[#0c1229] truncate">
                    {getCreatorDisplayName(activeCreator)} ({activeSharePct}%)
                  </div>
                  <div className="text-[#565b69] tabular-nums">
                    {fmtInr(activeCreator.simulated_price_inr)} est. · {fmtTier(activeCreator.tier, { short: true })}
                  </div>
                  {activeCpm && (
                    <div className="text-[#2446c7] font-medium tabular-nums">
                      ~{fmtInr(activeCpm)} / 1k views · {fmtViews(activeCreator.pred_median)} typ.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <div className="font-semibold text-[#0c1229]">Unspent buffer ({leftoverPctRound}%)</div>
                <div className="text-[#565b69] tabular-nums">
                  {fmtInr(remainingInr)} kept aside for negotiation or extra boosts.
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Clickable pill legend */}
      <div className="flex flex-wrap gap-1.5">
        {recommendations.map((c, idx) => {
          const palette = ALLOC_PALETTE[idx % ALLOC_PALETTE.length];
          const pct = roundedShares[idx];
          const isHighlighted = highlightedCreatorId === c.creator_id;
          return (
            <button
              key={c.creator_id}
              type="button"
              onMouseEnter={() => {
                setHoveredLeftover(false);
                onHighlightCreator(c.creator_id);
              }}
              onMouseLeave={() => onHighlightCreator(null)}
              onFocus={() => {
                setHoveredLeftover(false);
                onHighlightCreator(c.creator_id);
              }}
              onBlur={() => onHighlightCreator(null)}
              onClick={() => onSelectCreator?.(c.creator_id)}
              className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border transition-colors cursor-pointer tabular-nums ${
                isHighlighted
                  ? "bg-[#e9edfb] border-[#2446c7]/40 text-[#0c1229] font-medium"
                  : "bg-[#f7f6f1] border-[#e3e1d9] text-[#565b69] hover:text-[#0c1229] hover:border-[#c8c5b9]"
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${palette.bg}`} aria-hidden="true" />
              <span className="font-medium text-[#1d2130]">{getCreatorDisplayName(c)}</span>
              <span className="text-[#6b707c]">· {pct}%</span>
            </button>
          );
        })}

        {remainingInr > 0 && (
          <span
            onMouseEnter={() => {
              onHighlightCreator(null);
              setHoveredLeftover(true);
            }}
            onMouseLeave={() => setHoveredLeftover(false)}
            className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border border-dashed border-[#c8c5b9] bg-white text-[#6b707c] tabular-nums"
          >
            <span className="w-2 h-2 rounded-full bg-[#c8c5b9]" aria-hidden="true" />
            <span>Leftover · {leftoverPct < 1 && leftoverPct > 0 ? "<1" : leftoverPctRound}%</span>
          </span>
        )}
      </div>
    </section>
  );
}
