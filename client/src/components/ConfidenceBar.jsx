import React from "react";
import { fmtViewsCompact } from "../utils/format";

export default function ConfidenceBar({ low, median, high, maxScale = 5_000_000 }) {
  const toPct = (v) => {
    const lv = Math.log10(Math.max(10, v));
    const lmax = Math.log10(Math.max(100, maxScale));
    const lmin = Math.log10(100);
    return Math.min(97, Math.max(3, ((lv - lmin) / (lmax - lmin)) * 100));
  };

  const leftPct = toPct(low);
  const medPct = toPct(median);
  const rightPct = Math.max(leftPct + 3, toPct(high));

  return (
    <div
      className="space-y-1.5"
      role="img"
      aria-label={`80% day-7 views interval from ${fmtViewsCompact(low)} to ${fmtViewsCompact(high)}, median ${fmtViewsCompact(median)} views`}
    >
      <div className="flex items-center justify-between text-[11px] tabular-nums">
        <span className="text-[#6b707c]">
          p10 <span className="font-mono-code text-[#1d2130]">{fmtViewsCompact(low)}</span>
        </span>
        <span className="text-[#2446c7] font-semibold">
          p50 <span className="font-mono-code">{fmtViewsCompact(median)}</span> views
        </span>
        <span className="text-[#6b707c]">
          p90 <span className="font-mono-code text-[#1d2130]">{fmtViewsCompact(high)}</span>
        </span>
      </div>

      <div className="relative h-2.5 w-full rounded-full bg-[#eeede6] border border-[#e3e1d9] overflow-hidden">
        {/* Reference log ticks */}
        <span className="absolute inset-y-0 left-1/4 w-px bg-[#d6d3c8]" aria-hidden="true" />
        <span className="absolute inset-y-0 left-1/2 w-px bg-[#d6d3c8]" aria-hidden="true" />
        <span className="absolute inset-y-0 left-3/4 w-px bg-[#d6d3c8]" aria-hidden="true" />

        {/* 80% CQR interval band */}
        <div
          className="absolute top-0.5 bottom-0.5 rounded-full bg-[#2446c7]/30 border-x border-[#2446c7]/70 transition-all duration-300"
          style={{ left: `${leftPct}%`, width: `${Math.max(3, rightPct - leftPct)}%` }}
        />

        {/* p50 median marker */}
        <div
          className="absolute top-0 bottom-0 w-1.5 -ml-0.75 rounded-full bg-[#2446c7] shadow-xs transition-all duration-300"
          style={{ left: `${medPct}%` }}
        />
      </div>
    </div>
  );
}
