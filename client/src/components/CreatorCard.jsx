import React from "react";
import { ChevronDown, ChevronUp, ShieldCheck, TrendingUp, TrendingDown } from "lucide-react";
import ConfidenceBar from "./ConfidenceBar";
import { ALLOC_PALETTE, fmtFollowers, fmtInr } from "../utils/format";

export default function CreatorCard({
  creator,
  index,
  budgetInr,
  maxScale,
  isExpanded,
  isHighlighted,
  updating,
  onToggleExpand,
  onSwap,
  onHover,
}) {
  const displayName = creator.creator_name || creator.creator_id;
  const palette = ALLOC_PALETTE[index % ALLOC_PALETTE.length];
  const sharePct = budgetInr
    ? Math.round((creator.simulated_price_inr / Math.max(1, budgetInr)) * 100)
    : 0;
  const positiveTrend = creator.trend_growth_pct >= 0;

  return (
    <article
      onMouseEnter={() => onHover(creator.creator_id)}
      onMouseLeave={() => onHover(null)}
      style={{ "--stagger": Math.min(index + 3, 10) }}
      className={`anim-plan-in rounded-[16px] border p-4 space-y-3 transition-all ${
        isHighlighted
          ? "bg-white border-[#2446c7] ring-2 ring-[#2446c7]/15 shadow-[var(--shadow-card)]"
          : "bg-white border-[#e3e1d9] hover:border-[#c8c5b9] shadow-[var(--shadow-pop)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`w-2.5 h-2.5 rounded-full ${palette.bg}`} aria-hidden="true" />
          <span className="font-semibold text-[#0c1229] text-sm">
            {displayName}
          </span>
          {creator.creator_name && (
            <span className="font-mono-code text-[11px] text-[#6b707c]">
              {creator.creator_id}
            </span>
          )}
          <span className="text-[#565b69] tabular-nums">
            {creator.tier} · {fmtFollowers(creator.followers)}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] text-[11px] font-medium">
            {creator.topic.replace(/_/g, " ")}
          </span>
          {creator.format && creator.format !== "general" && (
            <span className="px-2 py-0.5 rounded-full bg-[#f7f6f1] border border-[#e3e1d9] text-[#565b69] text-[11px]">
              {creator.format}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full tabular-nums ${
              positiveTrend
                ? "bg-[#e4f1e8] text-[#1f7548]"
                : "bg-[#f7ecda] text-[#94570a]"
            }`}
          >
            {positiveTrend ? (
              <TrendingUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-3 h-3" aria-hidden="true" />
            )}
            {positiveTrend ? "+" : ""}
            {creator.trend_growth_pct}%/wk
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          {typeof creator.trust_score === "number" && (
            <span
              className="hidden sm:inline-flex items-center gap-1 text-[11px] bg-[#e4f1e8] text-[#1f7548] font-medium px-2 py-0.5 rounded-full tabular-nums"
              title="Campaign Auditor trust score"
            >
              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
              <span className="sr-only">Trust score </span>
              {creator.trust_score.toFixed(2)}
            </span>
          )}

          <div className="text-right tabular-nums">
            <span className="font-mono-code font-semibold text-[#0c1229]">
              {fmtInr(creator.simulated_price_inr)}
            </span>
            <span className="text-[11px] text-[#6b707c] ml-1">({sharePct}%)</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleExpand(creator.creator_id)}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? "Hide" : "Show"} reasoning for ${creator.creator_id}`}
            className="p-1.5 rounded-lg text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1] transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={updating}
            aria-busy={updating}
            onClick={() => onSwap(displayName)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#565b69] hover:text-[#ae3443] hover:bg-[#f8e3e5] disabled:opacity-40 transition-colors cursor-pointer"
          >
            Swap
          </button>
        </div>
      </div>

      <ConfidenceBar
        low={creator.pred_low}
        median={creator.pred_median}
        high={creator.pred_high}
        maxScale={maxScale}
      />

      {isExpanded && (
        <div className="pt-3 border-t border-[#e3e1d9] space-y-2 text-xs">
          <p className="text-[#1d2130] leading-relaxed">{creator.reason}</p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#565b69]">
            {creator.matched_subtopics && creator.matched_subtopics !== "general" && (
              <span>
                Subtopics:{" "}
                <span className="text-[#0c1229] font-medium">
                  {creator.matched_subtopics.replace(/\|/g, ", ")}
                </span>
              </span>
            )}
            {typeof creator.roi_score === "number" && (
              <span className="font-mono-code tabular-nums text-[#2446c7] font-medium">
                ROI score: {creator.roi_score.toFixed(2)} views/₹
              </span>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
