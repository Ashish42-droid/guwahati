/**
 * Shared color, formatting, and CSV export helpers for Spend It Right.
 */

export const ALLOC_PALETTE = [
  { bg: "bg-[#2446c7]", text: "text-[#2446c7]" },
  { bg: "bg-[#1f7548]", text: "text-[#1f7548]" },
  { bg: "bg-[#0e7490]", text: "text-[#0e7490]" },
  { bg: "bg-[#b45309]", text: "text-[#b45309]" },
  { bg: "bg-[#6d28d9]", text: "text-[#6d28d9]" },
  { bg: "bg-[#be185d]", text: "text-[#be185d]" },
  { bg: "bg-[#0f766e]", text: "text-[#0f766e]" },
  { bg: "bg-[#334155]", text: "text-[#334155]" },
];

export function fmtViews(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${Math.round(n)}`;
}

export function fmtViewsCompact(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${Math.round(n)}`;
}

export function fmtInr(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "₹0";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function fmtFollowers(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${n}`;
}

export function exportPlanCsv(plan, title = "campaign-plan") {
  if (!plan?.recommendations?.length) return;
  const headers = [
    "creator_name",
    "creator_id",
    "tier",
    "topic",
    "format",
    "simulated_price_inr",
    "pred_low",
    "pred_median",
    "pred_high",
    "trust_score",
  ];
  const rows = plan.recommendations.map((r) =>
    [
      `"${String(r.creator_name || r.creator_id).replace(/"/g, '""')}"`,
      r.creator_id,
      r.tier,
      r.topic,
      r.format || "general",
      r.simulated_price_inr,
      r.pred_low,
      r.pred_median,
      r.pred_high,
      r.trust_score,
    ].join(",")
  );
  const slug = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug || "campaign-plan"}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
