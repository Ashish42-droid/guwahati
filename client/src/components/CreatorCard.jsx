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
  locked = false,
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
      className={`anim-plan-in rounded-[16px] border p-4 sm:p-5 space-y-3.5 transition-all backdrop-blur-md ${
        isHighlighted
          ? "bg-[#101c2c]/95 border-[#38bdf8]/65 ring-1 ring-[#38bdf8]/35 shadow-[0_12px_32px_-16px_rgba(34,211,238,0.28)]"
          : "bg-[#0c141f]/86 border-white/10 hover:border-[#38bdf8]/32 shadow-[var(--shadow-pop)]"
      }`}
    >
      {/* Top Row */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-xs font-semibold border border-white/10 ${palette.softBg} ${palette.softText}`}
            aria-hidden="true"
          >
            {initials}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[#f1f6fc] text-[14.5px] leading-tight">
                {displayName}
              </span>
              {reliability.tone === "ok" ? (
                <BadgeCheck
                  className="w-4 h-4 text-[#22d3ee] shrink-0"
                  title={reliability.desc}
                  aria-label="Reliable creator"
                />
              ) : (
                <span
                  className={`inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                    reliability.tone === "bad"
                      ? "bg-[#fb7185]/16 text-[#fda4af]"
                      : "bg-[#f5b041]/15 text-[#fcd34d]"
                  }`}
                  title={reliability.desc}
                >
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  <span>{reliability.short}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#93a7be] tabular-nums">
              <span>
                {fmtTier(creator.tier, { short: true })} · {fmtFollowers(creator.followers)} followers
              </span>
              <span className="text-[#4a607a]" aria-hidden="true">•</span>
              <span className="px-2 py-0.5 rounded-full bg-[#38bdf8]/12 border border-[#38bdf8]/22 text-[#7dd3fc] text-[11px] font-medium">
                {fmtTopic(creator.topic)}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                  positiveTrend
                    ? "bg-[#34d399]/14 text-[#6ee7b7]"
                    : "bg-[#f5b041]/14 text-[#fcd34d]"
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

        <div className="flex items-center gap-2 sm:gap-2.5 ml-auto text-xs">
          <div className="text-right tabular-nums pr-0.5">
            <div className="text-[14px] font-semibold text-[#f1f6fc]">
              ~{fmtInr(creator.simulated_price_inr)}
              <span className="text-[11px] font-normal text-[#6e839b] ml-1">({sharePct}%)</span>
            </div>
            {cpmEst && (
              <div className="text-[11px] text-[#8fa3ba]">
                ~{fmtInr(cpmEst)} / 1k views
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={updating || locked}
            aria-busy={updating}
            title={locked ? "Plan Approved & Locked" : `Replace ${displayName}`}
            aria-label={`Swap ${displayName} for someone else`}
            onClick={() => onSwap(displayName)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] border border-white/12 bg-white/4 hover:bg-[#fb7185]/16 hover:border-[#fb7185]/40 hover:text-[#fda4af] text-[12px] font-medium text-[#dce6f2] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white/4 disabled:hover:border-white/12 disabled:hover:text-[#dce6f2] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Replace</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleExpand(creator.creator_id)}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? "Hide" : "Show"} details for ${displayName}`}
            className="p-1.5 rounded-[10px] border border-transparent hover:border-white/15 text-[#93a7be] hover:text-[#f1f6fc] hover:bg-white/6 transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <ConfidenceBar
        low={creator.pred_low}
        median={creator.pred_median}
        high={creator.pred_high}
        maxScale={maxScale}
        cpmEst={cpmEst}
      />

      {!isExpanded && cleanFlags.length > 0 && (
        <div className="flex items-center gap-2 text-[11px] text-[#fcd34d] bg-[#f5b041]/10 border border-[#f5b041]/25 rounded-xl px-3 py-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{cleanFlags[0]}</span>
        </div>
      )}

      {isExpanded && (
        <div className="pt-3.5 border-t border-white/10 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#070d15]/85 border border-white/8 p-3 space-y-1">
              <div className="font-mono-code text-[10px] font-medium uppercase tracking-wider text-[#6e839b]">
                Why we picked them
              </div>
              <p className="text-[#dce6f2] leading-relaxed">
                {sanitizePlainText(creator.reason)}
              </p>
            </div>

            <div className="rounded-xl bg-[#070d15]/85 border border-white/8 p-3 space-y-1">
              <div className="font-mono-code text-[10px] font-medium uppercase tracking-wider text-[#6e839b]">
                Video idea to request
              </div>
              <p className="text-[#dce6f2] leading-relaxed">
                <strong className="font-semibold text-[#f1f6fc]">{fmtFormat(creator.format)}:</strong>{" "}
                {getBriefTemplate(creator)}
              </p>
            </div>

            <div
              className={`rounded-xl p-3 space-y-1 border ${
                cleanFlags.length > 0
                  ? "bg-[#f5b041]/10 border-[#f5b041]/25"
                  : "bg-[#34d399]/10 border-[#34d399]/22"
              }`}
            >
              <div
                className={`font-mono-code text-[10px] font-medium uppercase tracking-wider ${
                  cleanFlags.length > 0 ? "text-[#fcd34d]" : "text-[#6ee7b7]"
                }`}
              >
                {cleanFlags.length > 0 ? "Watch-outs" : "Reliability check"}
              </div>
              <p className="text-[#dce6f2] leading-relaxed">
                {cleanFlags.length > 0 ? cleanFlags.join(" ") : reliability.desc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[#8fa3ba]">
            <div className="flex flex-wrap items-center gap-1.5">
              {relTags.length > 0 && (
                <>
                  <span className="text-[#6e839b]">Matches your brief:</span>
                  {relTags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-full bg-[#38bdf8]/12 border border-[#38bdf8]/22 text-[#7dd3fc] font-medium"
                    >
                      {fmtSubtopic(t)}
                    </span>
                  ))}
                </>
              )}
              {otherTags.length > 0 && (
                <span className="text-[#6e839b] ml-1">
                  Also posts: {otherTags.map((t) => fmtSubtopic(t)).join(", ")}
                </span>
              )}
              <span
                className={`ml-1 px-2 py-0.5 rounded-full font-medium ${
                  valueBadge.tone === "ok"
                    ? "bg-[#34d399]/14 text-[#6ee7b7]"
                    : valueBadge.tone === "warn"
                    ? "bg-[#f5b041]/14 text-[#fcd34d]"
                    : "bg-white/8 text-[#a8bdd4]"
                }`}
              >
                {valueBadge.label}
              </span>
            </div>

            {onAskAbout && (
              <button
                type="button"
                disabled={updating || locked}
                title={locked ? "Plan Approved & Locked" : undefined}
                onClick={() => onAskAbout(displayName)}
                className="inline-flex items-center gap-1 text-[#38bdf8] hover:text-[#7dd3fc] hover:underline font-medium cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:no-underline"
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
