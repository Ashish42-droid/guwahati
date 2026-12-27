import React from "react";

/**
 * Visualizes an 80% Conformalized Quantile Regression interval [low, median, high]
 * on a log10 scale so managers immediately see both expected reach and uncertainty spread.
 */
export default function ConfidenceBar({ low, median, high, maxScale = 5_000_000 }) {
  const toPct = (v) => {
    const lv = Math.log10(Math.max(10, v));
    const lmax = Math.log10(Math.max(100, maxScale));
    const lmin = Math.log10(100);
    return Math.min(98, Math.max(2, ((lv - lmin) / (lmax - lmin)) * 100));
  };

  const leftPct = toPct(low);
  const medPct = toPct(median);
  const rightPct = Math.max(leftPct + 2, toPct(high));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
        <span>Low: {low.toLocaleString("en-IN")}</span>
        <span className="text-indigo-300 font-semibold">
          Median: {median.toLocaleString("en-IN")} views
        </span>
        <span>High: {high.toLocaleString("en-IN")}</span>
      </div>
      <div className="relative h-2 w-full rounded-full bg-zinc-800/90 overflow-hidden">
        <div
          className="absolute top-0 bottom-0 rounded-full bg-indigo-500/35 border border-indigo-400/50"
          style={{ left: `${leftPct}%`, width: `${Math.max(2, rightPct - leftPct)}%` }}
        />
        <div
          className="absolute top-0 bottom-0 w-1.5 -ml-0.75 rounded-full bg-indigo-300 shadow-[0_0_8px_rgba(165,180,252,0.9)]"
          style={{ left: `${medPct}%` }}
        />
      </div>
    </div>
  );
}
