import React from "react";
import { AlertTriangle, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { fmtCampaignTitle, fmtFollowers, fmtInr, fmtTier, getCreatorDisplayName, sanitizePlainText } from "../utils/format";

export default function ConflictsPanel({
  skipped = [],
  risks = [],
  showRisks,
  onToggleRisks,
  onAskWhyNot,
  onViewAll,
  updating,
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
          <span className="text-[13px] font-semibold text-[#0c1229]">
            Creators we left out, and why
          </span>
          {skipped.length > 0 && (
            <span className="tabular-nums text-[11px] px-2 py-0.5 rounded-full bg-[#f7f6f1] border border-[#e3e1d9] text-[#565b69] font-medium">
              {skipped.length}
            </span>
          )}
        </div>

        {!expandedView && (
          <button
            type="button"
            onClick={onToggleRisks}
            aria-expanded={showRisks}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#94570a] hover:text-[#1d2130] transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showRisks ? "Hide warnings" : "What could go wrong?"}</span>
            {showRisks ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {(showRisks || expandedView) && risks.length > 0 && (
        <div className="rounded-xl bg-[#f7ecda]/70 border border-[#94570a]/20 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#94570a]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Keep in mind before spending</span>
          </div>
          <ul className="text-xs text-[#704207] list-disc pl-5 space-y-1">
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
                disabled={updating}
                aria-busy={updating}
                onClick={() => onAskWhyNot(displayName)}
                className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer disabled:opacity-50 space-y-1.5 ${
                  isFlagged
                    ? "bg-[#f8e3e5]/45 border-[#ae3443]/25 hover:bg-[#f8e3e5]/70 text-[#1d2130]"
                    : "bg-[#f7f6f1] border-[#e3e1d9] hover:border-[#c8c5b9] text-[#1d2130]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0c1229]">
                    {isFlagged && (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#ae3443] shrink-0" aria-hidden="true" />
                    )}
                    <span>Why not {displayName}?</span>
                  </span>
                  <span
                    className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                      isFlagged
                        ? "bg-[#f8e3e5] text-[#ae3443]"
                        : "bg-[#ecedf1] text-[#575e6e]"
                    }`}
                  >
                    {isFlagged ? "Flagged for safety" : "Cost or fit"}
                  </span>
                </div>

                {expandedView && (
                  <div className="text-[11px] text-[#6b707c] tabular-nums">
                    {fmtTier(c.tier, { short: true })} · {fmtFollowers(c.followers)} followers · ~
                    {fmtInr(c.simulated_price_inr)} est.
                  </div>
                )}

                {reasonText && (
                  <p className={`text-[11.5px] text-[#565b69] leading-relaxed ${expandedView ? "" : "line-clamp-2"}`}>
                    {reasonText}
                  </p>
                )}

                <div className="text-[11px] font-medium text-[#2446c7]">
                  Click to ask helper for details →
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-[#6b707c]">
          We did not leave out any matching creators in this version.
        </p>
      )}

      {hasMore && onViewAll && (
        <div className="pt-0.5 flex justify-end">
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-[#2446c7] hover:underline cursor-pointer"
          >
            See all {skipped.length} skipped creators →
          </button>
        </div>
      )}
    </section>
  );
}
