import React from "react";
import { AlertTriangle, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { fmtFollowers, fmtInr, fmtTier, getCreatorDisplayName, sanitizePlainText } from "../utils/format";

export default function ConflictsPanel({
  skipped = [],
  risks = [],
  showRisks,
  onToggleRisks,
  onAskWhyNot,
  onViewAll,
  updating,
  locked = false,
  expandedView = false,
}) {
  const visibleSkipped = expandedView ? skipped : skipped.slice(0, 4);
  const hasMore = !expandedView && skipped.length > visibleSkipped.length;

  return (
    <section
      aria-label="Creators we left out and things to watch"
      className="paper-card p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[#f1f6fc]">
            Creators we left out, and why
          </span>
          {skipped.length > 0 && (
            <span className="tabular-nums text-[11px] px-2 py-0.5 rounded-full bg-white/8 border border-white/12 text-[#a8bdd4] font-medium">
              {skipped.length}
            </span>
          )}
        </div>

        {!expandedView && (
          <button
            type="button"
            onClick={onToggleRisks}
            aria-expanded={showRisks}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#fbbf24] hover:text-[#fde68a] transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showRisks ? "Hide risks" : "What could prove this plan wrong?"}</span>
            {showRisks ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {(showRisks || expandedView) && risks.length > 0 && (
        <div className="rounded-xl bg-[#f5b041]/10 border border-[#f5b041]/25 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#fcd34d]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>What could prove this plan wrong</span>
          </div>
          <ul className="text-xs text-[#fde68a]/90 list-disc pl-5 space-y-1">
            {risks.map((r, i) => (
              <li key={i}>{sanitizePlainText(r)}</li>
            ))}
          </ul>
        </div>
      )}

      {visibleSkipped.length > 0 ? (
        <div className={`grid grid-cols-1 ${expandedView ? "gap-3" : "sm:grid-cols-2 gap-2.5"}`}>
          {visibleSkipped.map((c) => {
            const isFlagged = c.audit_status === "flagged";
            const displayName = getCreatorDisplayName(c);
            const reasonText = sanitizePlainText(c.skip_reason || c.conflict_note || "");
            return (
              <button
                key={c.creator_id}
                type="button"
                disabled={updating || locked}
                aria-busy={updating}
                title={locked ? "Plan Approved & Locked" : undefined}
                onClick={() => onAskWhyNot(displayName)}
                className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed space-y-1.5 ${
                  isFlagged
                    ? "bg-[#fb7185]/8 border-[#fb7185]/28 hover:bg-[#fb7185]/14 text-[#dce6f2]"
                    : "bg-white/4 border-white/10 hover:border-[#38bdf8]/35 text-[#dce6f2]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#f1f6fc]">
                    {isFlagged && (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#fb7185] shrink-0" aria-hidden="true" />
                    )}
                    <span>Why not {displayName}?</span>
                  </span>
                  <span
                    className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                      isFlagged
                        ? "bg-[#fb7185]/18 text-[#fda4af]"
                        : "bg-white/10 text-[#a8bdd4]"
                    }`}
                  >
                    {isFlagged ? "Flagged for safety" : "Cost or fit"}
                  </span>
                </div>

                {expandedView && (
                  <div className="text-[11px] text-[#8fa3ba] tabular-nums">
                    {fmtTier(c.tier, { short: true })} · {fmtFollowers(c.followers)} followers · ~
                    {fmtInr(c.simulated_price_inr)} est.
                  </div>
                )}

                {reasonText && (
                  <p className={`text-[11.5px] text-[#a8bdd4] leading-relaxed ${expandedView ? "" : "line-clamp-2"}`}>
                    {reasonText}
                  </p>
                )}

                <div className="text-[11px] font-medium text-[#38bdf8]">
                  {locked ? "Plan locked (read-only)" : "Click to ask helper for details →"}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-[#6e839b]">
          We did not leave out any matching creators in this version.
        </p>
      )}

      {hasMore && onViewAll && (
        <div className="pt-0.5 flex justify-end">
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-[#38bdf8] hover:text-[#7dd3fc] hover:underline cursor-pointer"
          >
            See all {skipped.length} skipped creators →
          </button>
        </div>
      )}
    </section>
  );
}
