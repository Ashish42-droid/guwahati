import React from "react";

export default function ConfidenceBar({ low, median, high, maxScale = 5_000_000 }) {
  const fmt = (n) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
    return `${n}`;
  };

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
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] tabular-nums">
        <span className="text-zinc-500">{fmt(low)}</span>
        <span className="text-indigo-300 font-medium">{fmt(median)} views</span>
        <span className="text-zinc-500">{fmt(high)}</span>
      </div>
      <div className="relative h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
        <div
          className="absolute top-0 bottom-0 rounded-full bg-indigo-500/40"
          style={{ left: `${leftPct}%`, width: `${Math.max(2, rightPct - leftPct)}%` }}
        />
        <div
          className="absolute top-0 bottom-0 w-1.5 -ml-0.75 rounded-full bg-indigo-300"
          style={{ left: `${medPct}%` }}
        />
      </div>
    </div>
  );
}
