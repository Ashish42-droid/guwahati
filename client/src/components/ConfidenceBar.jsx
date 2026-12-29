import React, { useState } from "react";
import { fmtInr, fmtViewsCompact, getConsistencyInfo } from "../utils/format";

export default function ConfidenceBar({
  low,
  median,
  high,
  maxScale = 5_000_000,
  cpmEst = null,
}) {
  const [hovered, setHovered] = useState(false);

  const toPct = (v) => {
    const lv = Math.log10(Math.max(10, v));
    const lmax = Math.log10(Math.max(100, maxScale));
    const lmin = Math.log10(100);
    return Math.min(96, Math.max(4, ((lv - lmin) / (lmax - lmin)) * 100));
  };

  const leftPct = toPct(low);
  const medPct = toPct(median);
  const rightPct = Math.max(leftPct + 4, toPct(high));
  const consistency = getConsistencyInfo(low, median, high);

  return (
    <div
      className="space-y-2"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="img"
      aria-label={`Likely views in the first 7 days: ${fmtViewsCompact(low)} to ${fmtViewsCompact(high)}, typical ${fmtViewsCompact(median)}. ${consistency.label}.`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
        <span className="text-[#6b707c]">
          Low <span className="font-semibold text-[#1d2130]">{fmtViewsCompact(low)}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#2446c7] font-semibold">
          <span>Typical: {fmtViewsCompact(median)} views</span>
          <span
            className={`hidden sm:inline-block text-[10px] font-medium px-2 py-0.5 rounded-full ${
              consistency.tone === "ok"
                ? "bg-[#e4f1e8] text-[#1f7548]"
                : consistency.tone === "warn"
                ? "bg-[#f7ecda] text-[#94570a]"
                : "bg-[#f7f6f1] text-[#565b69]"
            }`}
            title={consistency.tip}
          >
            {consistency.label}
          </span>
        </span>
        <span className="text-[#6b707c]">
          High <span className="font-semibold text-[#1d2130]">{fmtViewsCompact(high)}</span>
        </span>
      </div>

      <div className="relative h-5 flex items-center">
        {/* Hover tooltip anchored above typical marker dot */}
        {hovered && (
          <div
            className="hidden sm:flex pointer-events-none absolute -top-9 z-20 -translate-x-1/2 items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c1229] text-white text-[10.5px] font-medium whitespace-nowrap shadow-[var(--shadow-card)] tabular-nums"
            style={{ left: `${Math.min(82, Math.max(18, medPct))}%` }}
          >
            <span>Typical {fmtViewsCompact(median)}</span>
            {cpmEst && <span className="text-slate-300">· ~{fmtInr(cpmEst)} / 1k views</span>}
          </div>
        )}

        {/* Thin neutral background track */}
        <div className="relative w-full h-1.5 rounded-full bg-[#e5e4dc]">
          {/* Active range span */}
          <div
            className="absolute inset-y-0 rounded-full bg-[#2446c7]/35 transition-all duration-300"
            style={{ left: `${leftPct}%`, width: `${Math.max(4, rightPct - leftPct)}%` }}
          />
          {/* Low endpoint dot */}
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#2446c7]/70"
            style={{ left: `${leftPct}%` }}
            aria-hidden="true"
          />
          {/* High endpoint dot */}
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#2446c7]/70"
            style={{ left: `${rightPct}%` }}
            aria-hidden="true"
          />
          {/* Prominent center typical marker dot */}
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#2446c7] border-2 border-white shadow-sm transition-all duration-300"
            style={{ left: `${medPct}%` }}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
