/**
 * Shared color, plain-language formatting, legacy-copy cleanup,
 * and business-friendly CSV/brief export helpers for Spend It Right.
 */

export const ALLOC_PALETTE = [
  { bg: "bg-[#22d3ee]", hex: "#22d3ee", text: "text-[#67e8f9]", softBg: "bg-[#22d3ee]/16", softText: "text-[#67e8f9]" },
  { bg: "bg-[#34d399]", hex: "#34d399", text: "text-[#6ee7b7]", softBg: "bg-[#34d399]/16", softText: "text-[#6ee7b7]" },
  { bg: "bg-[#38bdf8]", hex: "#38bdf8", text: "text-[#7dd3fc]", softBg: "bg-[#38bdf8]/16", softText: "text-[#7dd3fc]" },
  { bg: "bg-[#f5b041]", hex: "#f5b041", text: "text-[#fcd34d]", softBg: "bg-[#f5b041]/16", softText: "text-[#fcd34d]" },
  { bg: "bg-[#a78bfa]", hex: "#a78bfa", text: "text-[#c4b5fd]", softBg: "bg-[#a78bfa]/16", softText: "text-[#c4b5fd]" },
  { bg: "bg-[#fb7185]", hex: "#fb7185", text: "text-[#fda4af]", softBg: "bg-[#fb7185]/16", softText: "text-[#fda4af]" },
  { bg: "bg-[#2dd4bf]", hex: "#2dd4bf", text: "text-[#5eead4]", softBg: "bg-[#2dd4bf]/16", softText: "text-[#5eead4]" },
  { bg: "bg-[#94a3b8]", hex: "#94a3b8", text: "text-[#cbd5e1]", softBg: "bg-[#94a3b8]/16", softText: "text-[#cbd5e1]" },
];

const TOPIC_LABELS = {
  Beauty_Fashion: "Beauty & Fashion",
  Shopping_Products: "Shopping & Finds",
  Life_hacks_Personal_growth: "Everyday Tips",
  Lifestyle: "Lifestyle",
  Sports_Fitness: "Fitness & Sports",
  Cooking_Food: "Food & Recipes",
  Dance_Music: "Music & Dance",
  Movies_TV_Books: "Movies & Books",
  Others: "General",
};

const SUBTOPIC_LABELS = {
  sunscreen: "Sunscreen",
  skincare: "Skincare",
  makeup: "Makeup",
  beauty: "Beauty",
  college: "College life",
  budget: "Budget picks",
  tutorial: "Tutorials",
  review: "Product reviews",
  grwm: "Get Ready With Me",
  fitness: "Fitness",
  cooking: "Cooking",
  tech: "Tech & gadgets",
  general: "Everyday content",
};

const FORMAT_LABELS = {
  tutorial: "Step-by-step tutorial",
  review: "Honest product review",
  grwm: "Get-ready-with-me clip",
  general: "Everyday short video",
};

const TIER_LABELS = {
  nano: "Starter creator",
  micro: "Small creator",
  mid: "Growing creator",
  macro: "Big creator",
};

const TIER_SHORT_LABELS = {
  nano: "Starter",
  micro: "Small",
  mid: "Growing",
  macro: "Big",
};

const TIER_HINTS = {
  nano: "under 10k followers",
  micro: "10k–50k followers",
  mid: "50k–250k followers",
  macro: "250k+ followers",
};

export function fmtTopic(topic) {
  if (!topic) return "General";
  if (TOPIC_LABELS[topic]) return TOPIC_LABELS[topic];
  return String(topic).replace(/_/g, " ").replace(/\s+/g, " ").trim();
}

export function fmtSubtopic(tag) {
  if (!tag) return "General";
  const key = String(tag).trim().toLowerCase();
  return SUBTOPIC_LABELS[key] || key.replace(/_/g, " ");
}

export function fmtFormat(fmt) {
  if (!fmt) return FORMAT_LABELS.general;
  const key = String(fmt).trim().toLowerCase();
  return FORMAT_LABELS[key] || key;
}

export function fmtTier(tier, { short = false } = {}) {
  const key = String(tier || "").toLowerCase();
  if (short) return TIER_SHORT_LABELS[key] || "Creator";
  return TIER_LABELS[key] || "Creator";
}

export function fmtTierHint(tier) {
  const key = String(tier || "").toLowerCase();
  return TIER_HINTS[key] || "";
}

export function fmtViews(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "0";
  if (n >= 10_000_000) return `${(n / 10_000_000).toFixed(2)} Cr`;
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

export function fmtInrShort(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "₹0";
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(n % 10_000_000 === 0 ? 0 : 1)}Cr`;
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(n % 100_000 === 0 ? 0 : 1)}L`;
  if (n >= 1_000) return `₹${Math.round(n / 1_000)}k`;
  return `₹${Math.round(n)}`;
}

export function fmtFollowers(n) {
  if (typeof n !== "number" || Number.isNaN(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${n}`;
}

export function fmtRelativeTime(iso) {
  if (!iso) return null;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return null;
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function getCostPer1kViews(priceInr, medianViews) {
  if (!priceInr || !medianViews || medianViews <= 0) return null;
  return Math.round((priceInr / medianViews) * 1000);
}

export function getValueRating(costPer1k, medianCpm) {
  if (!costPer1k || !Number.isFinite(costPer1k)) return { label: "Estimate pending", tone: "neutral" };
  const ref = medianCpm && medianCpm > 0 ? medianCpm : 1800;
  if (costPer1k <= ref * 0.85) return { label: "Strong value", tone: "ok" };
  if (costPer1k <= ref * 1.35) return { label: "Fair value", tone: "neutral" };
  return { label: "Pricey", tone: "warn" };
}

export function getReliabilityInfo(trustScore, auditStatus) {
  if (auditStatus === "flagged" || (typeof trustScore === "number" && trustScore < 0.7)) {
    return {
      label: "Needs review",
      short: "Flagged",
      tone: "bad",
      desc: "Past numbers look unusual or risky, so we left this creator out unless you decide to include them.",
    };
  }
  if (typeof trustScore === "number" && trustScore < 0.9) {
    return {
      label: "Check first",
      short: "Check first",
      tone: "warn",
      desc: "Mostly fine, though past posts show a small watch-out worth glancing at before booking.",
    };
  }
  return {
    label: "Reliable",
    short: "Reliable",
    tone: "ok",
    desc: "Past views and audience reactions look steady and natural.",
  };
}

export function getConsistencyInfo(low, median, high) {
  const ratio = (high || 0) / Math.max(1, low || 1);
  if (ratio <= 6) {
    return { label: "Steady views", tone: "ok", tip: "Past posts stayed fairly close to the typical number." };
  }
  if (ratio <= 15) {
    return { label: "Moderate swing", tone: "neutral", tip: "Normal posts vary moderately depending on the topic." };
  }
  return { label: "Hit-or-miss", tone: "warn", tip: "Some posts stay quiet while a few jump much higher — pair with steadier creators." };
}

/**
 * Splits creator subtopics into tags relevant to the campaign vs other interests,
 * preventing e.g. "tech, cooking" from appearing ahead of "beauty" on a sunscreen brief.
 */
export function splitCreatorSubtopics(creator, targetSubtopics = []) {
  const raw = String(creator?.matched_subtopics || "");
  if (!raw || raw === "general") return { matched: [], other: [] };
  const all = raw
    .split("|")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const targets = new Set((targetSubtopics || []).map((s) => String(s).trim().toLowerCase()));
  if (!targets.size) return { matched: all.slice(0, 3), other: all.slice(3) };
  const matched = [];
  const other = [];
  for (const tag of all) {
    if (targets.has(tag)) matched.push(tag);
    else other.push(tag);
  }
  return { matched, other };
}

export function fmtCampaignTitle(title, budgetInr) {
  const s = String(title || "").trim();
  if (!s) return "Untitled plan";
  let out = s.charAt(0).toUpperCase() + s.slice(1);
  if (typeof budgetInr === "number" && budgetInr >= 0) {
    const badge = fmtInrShort(budgetInr);
    if (/\(₹[\d.,]+\s*(?:L|k|Cr)?\)\s*$/i.test(out)) {
      out = out.replace(/\(₹[\d.,]+\s*(?:L|k|Cr)?\)\s*$/i, `(${badge})`);
    }
  } else {
    // Fallback when budgetInr isn't passed: convert rounded sub-lakh "(₹0.xL)" to thousands and >=₹1Cr to crores.
    out = out.replace(/\(₹([\d.]+)L\)/i, (_, val) => {
      const rupees = Math.round(parseFloat(val) * 100_000);
      return `(${fmtInrShort(rupees)})`;
    });
  }
  return out;
}

/**
 * Largest-remainder rounding so budget split percentages always add cleanly to 100%.
 */
export function computeRoundedShares(values = []) {
  const total = values.reduce((acc, v) => acc + Math.max(0, Number(v) || 0), 0);
  if (total <= 0) return values.map(() => 0);
  const raw = values.map((v) => (Math.max(0, Number(v) || 0) / total) * 100);
  const floors = raw.map((x) => Math.floor(x));
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((x, idx) => ({ idx, frac: x - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < order.length && remainder > 0; i++) {
    floors[order[i].idx] += 1;
    remainder -= 1;
  }
  return floors;
}

/**
 * Converts any legacy technical strings saved in older campaigns_db.json / MongoDB docs
 * into clean, business-owner-friendly sentences with proper punctuation.
 */
export function sanitizePlainText(text) {
  if (!text) return "";
  let s = String(text);
  // Replace raw internal topic IDs wherever they appear
  Object.entries(TOPIC_LABELS).forEach(([rawKey, label]) => {
    s = s.replace(new RegExp(`\\b${rawKey}\\b`, "g"), label);
  });
  s = s
    .replace(
      /Agent Disagreement:\s*Trend Scout favors ([^,(]+)\s*\(([^)]+)\),\s*but Campaign Auditor flagged\s*/gi,
      "Rising topic ($1, $2), held back: "
    )
    .replace(
      /Creator check flagged this creator even though ([^)]+?)\s*\(([^)]+)\)\.\s*Issues found:\s*/gi,
      "Rising topic ($1, $2), held back: "
    )
    .replace(
      /Lots of likes but very few comments\s*\([^)]*\)\.\s*Check this creator before paying\.?/gi,
      "Unusually high likes with very few comments. Check recent comments for real buyers before paying."
    )
    .replace(
      /Skewed engagement\s*\([^)]*\)/gi,
      "Unusually high likes with very few comments. Check recent comments for real buyers before paying."
    )
    .replace(
      /Highly volatile reach\s*\(log-view std=[\d.]+;\s*relies on rare viral spikes\)/gi,
      "Hit-or-miss views: some posts stay quiet while a few spike high."
    )
    .replace(
      /Views swing a lot from post to post\.\s*Relies on rare viral hits\s*\(spread score [\d.]+\)\.?/gi,
      "Hit-or-miss views: some posts stay quiet while a few spike high."
    )
    .replace(
      /\.\s*Coordinator down-weighted trust to\s*[\d.]+\.?/gi,
      ""
    )
    .replace(
      /\s*Trust score lowered to\s*[\d.]+\s*\(how reliable their past numbers look\)\.?/gi,
      ""
    )
    .replace(/\s*Trust score lowered to\s*[\d.]+\.?/gi, "")
    .replace(/\s*Trust score \(how reliable past numbers look\):\s*[\d.]+\.?/gi, "")
    .replace(/eng rate/gi, "reaction rate")
    .replace(/comment\/like ratio/gi, "comments per like")
    .replace(/\(spread score [\d.]+\)/gi, "")
    .replace(/day-7 views/gi, "views in the first 7 days")
    .replace(
      /Wide 80% range\s*\(([^)]+)\)\s*due to past post variance\.?/gi,
      "Range is wide ($1) because past posts jumped up and down."
    )
    .replace(
      /A trending topic like sunscreen or skincare could cool off faster than past weeks suggest\.?/gi,
      "Trending product topics can cool down faster than past weeks suggest."
    )
    .replace(/quantile median predictions/gi, "typical-view estimates")
    .replace(/pre-cutoff trend slope/gi, "past weekly trends")
    .replace(
      /Skipped due to budget ceiling or lower trust-adjusted views\/₹ than selected picks\.?/gi,
      "Did not fit your remaining budget or offered fewer views per rupee than other picks."
    )
    .replace(
      /Views jump up and down across past posts\s*\([^)]*\)\.\s*Pair with steadier creators\.?/gi,
      "Views jump up and down across past posts — pair with steadier creators."
    )
    .replace(
      /on tech \(/gi,
      "on Tech & gadgets ("
    )
    .replace(
      /Matches:\s*([^.]+)\./gi,
      (_, list) => `Matches: ${list.split(",").map((x) => fmtSubtopic(x.trim())).join(", ")}.`
    )
    .replace(
      /\(not a real quote\)/gi,
      ""
    )
    .replace(/\.(\s*\.)+/g, ".")
    .replace(/;\s*/g, ". ")
    .replace(/\s+\./g, ".")
    .replace(/\s{2,}/g, " ")
    .trim();
  return s;
}

export function getSmartQuickPushbacks(budgetInr = 0) {
  const b = Number(budgetInr) || 0;
  let cutLabel = "Lower budget by 30%";
  if (b >= 900_000) {
    cutLabel = `Cut to ₹6 lakh`;
  } else if (b >= 250_000) {
    const target = Math.max(50_000, Math.round((b * 0.65) / 50_000) * 50_000);
    cutLabel = `Cut to ${fmtInrShort(target)}`;
  } else if (b >= 40_000) {
    const target = Math.max(20_000, Math.round((b * 0.65) / 10_000) * 10_000);
    cutLabel = `Cut to ${fmtInr(target)}`;
  } else if (b > 0) {
    const target = Math.max(25_000, Math.round((b * 1.5) / 5_000) * 5_000);
    cutLabel = `Raise to ${fmtInr(target)}`;
  }
  return [
    cutLabel,
    "Tutorials only",
    "Smaller creators",
    "Safer, steadier picks",
  ];
}

export function getBriefTemplate(creator) {
  const fmt = String(creator?.format || "general").toLowerCase();
  if (fmt === "tutorial") {
    return "Ask for a 30–45 sec step-by-step video showing how a customer uses your product, plus a pin/link in bio.";
  }
  if (fmt === "review") {
    return "Ask for an honest first-impression review covering who it fits best, price value, and one real-life demo.";
  }
  if (fmt === "grwm") {
    return "Ask for a casual get-ready-with-me clip naturally featuring your product during their normal routine.";
  }
  return "Ask for a short problem-to-solution video showing your product in real use with a clear offer code.";
}

const FIRST_NAMES = [
  "Aarav", "Ananya", "Rohan", "Priya", "Kabir", "Meera", "Vikram", "Neha",
  "Ishaan", "Sanya", "Arjun", "Diya", "Vivaan", "Kavya", "Aditya", "Riya",
  "Siddharth", "Nisha", "Dev", "Tanvi", "Karan", "Pooja", "Nikhil", "Shreya",
  "Pranav", "Aditi", "Rahul", "Sneha", "Yash", "Tanya", "Manav", "Zoya",
  "Kunal", "Aisha", "Varun", "Simran", "Harsh", "Mansi", "Rishi", "Nandini",
  "Maya", "Liam", "Chloe", "Noah", "Elena", "Ethan", "Zara", "Lucas",
  "Hana", "Mila", "Owen", "Aria", "Caleb", "Nora", "Jude", "Kira",
  "Leo", "Tara", "Ezra", "Sora", "Kai", "Luna", "Axel", "Sia",
];

const LAST_NAMES = [
  "Sharma", "Mehta", "Kapoor", "Verma", "Nair", "Patel", "Iyer", "Rao",
  "Kulkarni", "Joshi", "Malhotra", "Gupta", "Singh", "Desai", "Menon", "Bhatia",
  "Chopra", "Khanna", "Bansal", "Reddy", "Pillai", "Bose", "Sen", "Dutta",
  "Agarwal", "Chauhan", "Tiwari", "Mishra", "Saxena", "Kaur", "Gill", "Sethi",
  "Sood", "Arora", "Tandon", "Vohra", "Gokhale", "Kamat", "Hegde", "Shetty",
  "Chawla", "Bhatt", "Shukla", "Dubey", "Pandey", "Rastogi", "Bajaj", "Mittal",
  "Goel", "Mahajan", "Kohli", "Sarin", "Luthra", "Oberoi", "Nanda", "Thakur",
  "Solanki", "Parekh", "Dalal", "Kothari", "Dhingra", "Bakshi", "Ahluwalia", "Talwar",
];

export function getCreatorDisplayName(creator) {
  if (!creator) return "";
  if (creator.creator_name) return creator.creator_name;
  const cid = String(creator.creator_id || creator || "");
  const m = cid.match(/(\d+)/);
  if (!m) return cid;
  const total = FIRST_NAMES.length * LAST_NAMES.length;
  const idx = (parseInt(m[1], 10) - 1) % total;
  const r = idx % FIRST_NAMES.length;
  const q = Math.floor(idx / FIRST_NAMES.length);
  const fIdx = (r * 19 + 7) % FIRST_NAMES.length;
  const lIdx = (q + r * 17 + 11) % LAST_NAMES.length;
  return `${FIRST_NAMES[fIdx]} ${LAST_NAMES[lIdx]}`;
}

export function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getTrustReason(creator) {
  const flags = creator?.audit_flags || [];
  if (flags.length > 0) return sanitizePlainText(flags[0]);
  return getReliabilityInfo(creator?.trust_score, creator?.audit_status).desc;
}

export function buildPlanSummaryText(plan, title = "Creator Campaign Plan") {
  const s = plan?.summary;
  const recs = plan?.recommendations || [];
  if (!s || !recs.length) return `${title}\nNo creators matched this budget yet.`;
  const lines = [
    `${title}`,
    `Estimated spend: ${fmtInr(s.allocated_inr)} of ${fmtInr(s.budget_inr)} (${recs.length} creators)`,
    `Expected reach (first 7 days): ~${fmtViews(s.expected_views_median)} typical views (range: ${fmtViews(s.expected_views_low)} to ${fmtViews(s.expected_views_high)})`,
    "",
    "Recommended Creators:",
    ...recs.map((r, i) => {
      const cpm = getCostPer1kViews(r.simulated_price_inr, r.pred_median);
      const rel = getReliabilityInfo(r.trust_score, r.audit_status).label;
      return `${i + 1}. ${getCreatorDisplayName(r)} (${fmtTier(r.tier)}, ${fmtFollowers(r.followers)} followers) — Est. ${fmtInr(r.simulated_price_inr)} | Typical ${fmtViews(r.pred_median)} views${cpm ? ` | ~${fmtInr(cpm)}/1k views` : ""} | ${rel} | Suggested: ${fmtFormat(r.format)}`;
    }),
    "",
    "Before You Pay Checklist:",
    "- Confirm real rate card, deliverables, and usage rights",
    "- Ask for screenshots of their last 5 posts (views + audience country/age)",
    "- Share a unique discount code or trackable link to measure real orders",
    "- Consider starting with 1 test video before locking a bigger package",
    "",
    "Note: Prices are rough estimates based on follower count. Confirm real quotes before booking.",
  ];
  return lines.join("\n");
}

export function exportPlanCsv(plan, title = "creator-plan") {
  if (!plan?.recommendations?.length) return;
  const headers = [
    "Creator name (example)",
    "Reference code",
    "Creator size",
    "Main category",
    "Suggested video style",
    "Est. price (INR)",
    "Typical views (7 days)",
    "Low views (7 days)",
    "High views (7 days)",
    "Est. cost per 1k views (INR)",
    "Reliability",
    "Watch-outs",
    "Actual quote (fill in)",
    "Contact handle (fill in)",
  ];
  const rows = plan.recommendations.map((r) => {
    const cpm = getCostPer1kViews(r.simulated_price_inr, r.pred_median) ?? "";
    const rel = getReliabilityInfo(r.trust_score, r.audit_status).label;
    const watchout = (r.audit_flags || []).map((f) => sanitizePlainText(f)).join("; ");
    return [
      `"${String(getCreatorDisplayName(r)).replace(/"/g, '""')}"`,
      r.creator_id,
      `"${fmtTier(r.tier)}"`,
      `"${fmtTopic(r.topic)}"`,
      `"${fmtFormat(r.format)}"`,
      r.simulated_price_inr,
      r.pred_median,
      r.pred_low,
      r.pred_high,
      cpm,
      `"${rel}"`,
      `"${watchout.replace(/"/g, '""')}"`,
      "",
      "",
    ].join(",");
  });
  const slug = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug || "creator-plan"}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
