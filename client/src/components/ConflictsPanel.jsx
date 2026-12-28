import React from "react";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";

export default function ConflictsPanel({
  skipped = [],
  risks = [],
  showRisks,
  onToggleRisks,
  onAskWhyNot,
  updating,
}) {
  return (
    <section
      aria-label="Skipped creators and model risks"
      className="paper-card p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#0c1229]">
            Skipped Creators &amp; Agent Conflicts
          </span>
          {skipped.length > 0 && (
            <span className="font-mono-code tabular-nums text-[11px] px-2 py-0.5 rounded-full bg-[#f7f6f1] border border-[#e3e1d9] text-[#565b69]">
              {skipped.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleRisks}
          aria-expanded={showRisks}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#94570a] hover:text-[#1d2130] transition-colors cursor-pointer"
        >
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showRisks ? "Hide risks" : "What could prove this wrong?"}</span>
          {showRisks ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {showRisks && risks.length > 0 && (
        <ul className="text-xs text-[#94570a] bg-[#f7ecda]/70 border border-[#94570a]/20 rounded-xl p-3.5 list-disc pl-6 space-y-1.5">
          {risks.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      )}

      {skipped.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {skipped.slice(0, 4).map((c) => {
            const isFlagged = c.audit_status === "flagged";
            const displayName = c.creator_name || c.creator_id;
            return (
              <button
                key={c.creator_id}
                type="button"
                disabled={updating}
                aria-busy={updating}
                onClick={() => onAskWhyNot(displayName)}
                className={`text-left rounded-xl p-3 border transition-colors cursor-pointer disabled:opacity-50 ${
                  isFlagged
                    ? "bg-[#f8e3e5]/45 border-[#ae3443]/25 hover:bg-[#f8e3e5]/70 text-[#1d2130]"
                    : "bg-[#f7f6f1] border-[#e3e1d9] hover:border-[#c8c5b9] text-[#1d2130]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0c1229]">
                    Why not {displayName}?
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      isFlagged
                        ? "bg-[#f8e3e5] text-[#ae3443]"
                        : "bg-[#ecedf1] text-[#575e6e]"
                    }`}
                  >
                    {isFlagged ? "Audit Flagged" : "Budget / ROI"}
                  </span>
                </div>
                {c.skip_reason && (
                  <p className="text-[11px] text-[#565b69] line-clamp-1 mt-1">
                    {c.skip_reason}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-[#6b707c]">No skipped trade-off conflicts in this revision.</p>
      )}
    </section>
  );
}
