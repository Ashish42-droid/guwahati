import React from "react";
import {
  AlertTriangle,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import ConfidenceBar from "./ConfidenceBar";
import {
  ALLOC_PALETTE,
  fmtFollowers,
  fmtFormat,
  fmtInr,
  fmtSubtopic,
  fmtTier,
  fmtTopic,
  getBriefTemplate,
  getCostPer1kViews,
  getCreatorDisplayName,
  getInitials,
  getReliabilityInfo,
  getValueRating,
  sanitizePlainText,
  splitCreatorSubtopics,
} from "../utils/format";

export default function CreatorCard({
  creator,
  index,
  budgetInr,
  maxScale,
  medianCpm,
  targetSubtopics = [],
  isExpanded,
  isHighlighted,
  updating,
  onToggleExpand,
  onSwap,
  onAskAbout,
  onHover,
}) {
  const displayName = getCreatorDisplayName(creator);
  const initials = getInitials(displayName);
  const palette = ALLOC_PALETTE[index % ALLOC_PALETTE.length];
  const sharePct = budgetInr
    ? Math.round((creator.simulated_price_inr / Math.max(1, budgetInr)) * 100)
    : 0;
  const positiveTrend = (creator.trend_growth_pct || 0) >= 0;
  const reliability = getReliabilityInfo(creator.trust_score, creator.audit_status);
  const cpmEst = creator.cpm_est_inr || getCostPer1kViews(creator.simulated_price_inr, creator.pred_median);
  const valueBadge = getValueRating(cpmEst, medianCpm);
  const { matched: relTags, other: otherTags } = splitCreatorSubtopics(creator, targetSubtopics);
  const cleanFlags = (creator.audit_flags || []).map((f) => sanitizePlainText(f)).filter(Boolean);

  return (
    <article
      id={`creator-card-${creator.creator_id}`}
      onMouseEnter={() => onHover(creator.creator_id)}
      onMouseLeave={() => onHover(null)}
      style={{ "--stagger": Math.min(index + 3, 10) }}
      className={`anim-plan-in rounded-[16px] border p-4 sm:p-5 space-y-3.5 transition-all ${
        isHighlighted
          ? "bg-white border-[#2446c7] ring-2 ring-[#2446c7]/15 shadow-[var(--shadow-card)]"
          : "bg-white border-[#e3e1d9] hover:border-[#c8c5b9] shadow-[var(--shadow-pop)]"
      }`}
    >
      {/* Top Row: Avatar + Name + Badges | Cost + Actions */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Privacy-safe monogram avatar matched to budget palette */}
          <div
            className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-xs font-semibold border border-black/5 ${palette.softBg} ${palette.softText}`}
            aria-hidden="true"
          >
            {initials}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[#0c1229] text-[14.5px] leading-tight">
                {displayName}
              </span>
              {reliability.tone === "ok" ? (
                <BadgeCheck
                  className="w-4 h-4 text-[#2446c7] shrink-0"
                  title={reliability.desc}
                  aria-label="Reliable creator"
                />
              ) : (
                <span
                  className={`inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                    reliability.tone === "bad"
                      ? "bg-[#f8e3e5] text-[#ae3443]"
                      : "bg-[#f7ecda] text-[#94570a]"
                  }`}
                  title={reliability.desc}
                >
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  <span>{reliability.short}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#565b69] tabular-nums">
              <span>
                {fmtTier(creator.tier, { short: true })} · {fmtFollowers(creator.followers)} followers
              </span>
              <span className="text-[#c8c5b9]" aria-hidden="true">•</span>
              <span className="px-2 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] text-[11px] font-medium">
                {fmtTopic(creator.topic)}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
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
                {Number(creator.trend_growth_pct || 0).toFixed(1)}% / wk
              </span>
            </div>
          </div>
        </div>

        {/* Right: Cost & Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 ml-auto text-xs">
          <div className="text-right tabular-nums pr-0.5">
            <div className="text-[14px] font-semibold text-[#0c1229]">
              ~{fmtInr(creator.simulated_price_inr)}
              <span className="text-[11px] font-normal text-[#6b707c] ml-1">({sharePct}%)</span>
            </div>
            {cpmEst && (
              <div className="text-[11px] text-[#565b69]">
                ~{fmtInr(cpmEst)} / 1k views
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={updating}
            aria-busy={updating}
            aria-label={`Swap ${displayName} for someone else`}
            onClick={() => onSwap(displayName)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] border border-[#e3e1d9] bg-white hover:bg-[#f8e3e5] hover:border-[#ae3443]/30 hover:text-[#ae3443] text-[12px] font-medium text-[#1d2130] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Replace</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleExpand(creator.creator_id)}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? "Hide" : "Show"} details for ${displayName}`}
            className="p-1.5 rounded-[10px] border border-transparent hover:border-[#e3e1d9] text-[#565b69] hover:text-[#0c1229] hover:bg-[#f7f6f1] transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Middle Row: Clean Range Bar matching reference aesthetic */}
      <ConfidenceBar
        low={creator.pred_low}
        median={creator.pred_median}
        high={creator.pred_high}
        maxScale={maxScale}
        cpmEst={cpmEst}
      />

      {/* Inline watch-out strip when a picked creator still has a caveat */}
      {!isExpanded && cleanFlags.length > 0 && (
        <div className="flex items-center gap-2 text-[11px] text-[#94570a] bg-[#f7ecda]/65 border border-[#94570a]/20 rounded-xl px-3 py-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{cleanFlags[0]}</span>
        </div>
      )}

      {/* Expanded Business-Owner Details */}
      {isExpanded && (
        <div className="pt-3.5 border-t border-[#e3e1d9] space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#f7f6f1] p-3 space-y-1">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6b707c]">
                Why we picked them
              </div>
              <p className="text-[#1d2130] leading-relaxed">
                {sanitizePlainText(creator.reason)}
              </p>
            </div>

            <div className="rounded-xl bg-[#f7f6f1] p-3 space-y-1">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6b707c]">
                Video idea to request
              </div>
              <p className="text-[#1d2130] leading-relaxed">
                <strong className="font-semibold text-[#0c1229]">{fmtFormat(creator.format)}:</strong>{" "}
                {getBriefTemplate(creator)}
              </p>
            </div>

            <div
              className={`rounded-xl p-3 space-y-1 ${
                cleanFlags.length > 0 ? "bg-[#f7ecda]/70 border border-[#94570a]/20" : "bg-[#e4f1e8]/65 border border-[#1f7548]/15"
              }`}
            >
              <div
                className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                  cleanFlags.length > 0 ? "text-[#94570a]" : "text-[#1f7548]"
                }`}
              >
                {cleanFlags.length > 0 ? "Watch-outs" : "Reliability check"}
              </div>
              <p className="text-[#1d2130] leading-relaxed">
                {cleanFlags.length > 0 ? cleanFlags.join(" ") : reliability.desc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[#565b69]">
            <div className="flex flex-wrap items-center gap-1.5">
              {relTags.length > 0 && (
                <>
                  <span className="text-[#6b707c]">Matches your brief:</span>
                  {relTags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7] font-medium"
                    >
                      {fmtSubtopic(t)}
                    </span>
                  ))}
                </>
              )}
              {otherTags.length > 0 && (
                <span className="text-[#6b707c] ml-1">
                  Also posts: {otherTags.map((t) => fmtSubtopic(t)).join(", ")}
                </span>
              )}
              <span
                className={`ml-1 px-2 py-0.5 rounded-full font-medium ${
                  valueBadge.tone === "ok"
                    ? "bg-[#e4f1e8] text-[#1f7548]"
                    : valueBadge.tone === "warn"
                    ? "bg-[#f7ecda] text-[#94570a]"
                    : "bg-[#ecedf1] text-[#565b69]"
                }`}
              >
                {valueBadge.label}
              </span>
            </div>

            {onAskAbout && (
              <button
                type="button"
                disabled={updating}
                onClick={() => onAskAbout(displayName)}
                className="inline-flex items-center gap-1 text-[#2446c7] hover:underline font-medium cursor-pointer disabled:opacity-50"
              >
                <MessageSquare className="w-3 h-3" aria-hidden="true" />
                <span>Ask helper about {displayName}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
