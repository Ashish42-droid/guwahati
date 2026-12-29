import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  GitBranch,
  History,
  MessageSquare,
  Scale,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const TABS = [
  { id: "all", label: "All checks", targetIndex: 0 },
  { id: "ml", label: "Predictions", targetIndex: 0 },
  { id: "audit", label: "Creator check", targetIndex: 2 },
  { id: "copilot", label: "Changes", targetIndex: 4 },
  { id: "export", label: "Download", targetIndex: 7 },
];

// Exact original rich gradient palettes from commit 512c91f (kept intact in Light Mode!)
const ORIGINAL_CARD_TONES = {
  cqr: { dark: "#052e20", mid: "#0a583c", light: "#159462", glow: "#2bd18f" },
  trend: { dark: "#382003", mid: "#6d4309", light: "#aa6c12", glow: "#e69a28" },
  auditor: { dark: "#3d0e1c", mid: "#6e1c35", light: "#a63253", glow: "#e0567c" },
  conflicts: { dark: "#071e3a", mid: "#0f3f72", light: "#1d6ab2", glow: "#4696e3" },
  pushback: { dark: "#072d2c", mid: "#0d5956", light: "#188c86", glow: "#38bdb5" },
  causal: { dark: "#171e31", mid: "#273556", light: "#3e5587", glow: "#6d89cc" },
  keyboard: { dark: "#251538", mid: "#432668", light: "#6a3fa1", glow: "#9c6fe3" },
  export: { dark: "#e7e2d5", mid: "#f3f0e8", light: "#ffffff", glow: "#2446c7", paperish: true },
};

// Sleek obsidian sci-fi card palettes for Dark Mode
const DARK_CARD_TONES = {
  cqr: { dark: "#051921", mid: "#083344", light: "#0e5a70", glow: "#22d3ee" },
  trend: { dark: "#1d1407", mid: "#3b2609", light: "#69430e", glow: "#f5b041" },
  auditor: { dark: "#210b12", mid: "#3f1421", light: "#6e1d36", glow: "#fb7185" },
  conflicts: { dark: "#071525", mid: "#0c2848", light: "#124273", glow: "#38bdf8" },
  pushback: { dark: "#041c18", mid: "#083a31", light: "#0d5e4f", glow: "#34d399" },
  causal: { dark: "#0a111f", mid: "#14223d", light: "#1e3a68", glow: "#60a5fa" },
  keyboard: { dark: "#140e24", mid: "#271b47", light: "#412d73", glow: "#a78bfa" },
  export: { dark: "#0b1420", mid: "#122133", light: "#183047", glow: "#f5b041", paperish: false },
};

const CARDS = [
  {
    id: "cqr",
    group: "ml",
    icon: Activity,
    title: "Likely views for one post",
    caption:
      "Every creator shows a low-to-high range for views in the first 7 days. About 8 in 10 real posts landed inside their range.",
    demo: (isLight) =>
      isLight ? (
        <div className="rounded-2xl bg-white text-[#1d2130] p-4 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] space-y-2.5">
          <div className="text-[10.5px] font-medium text-[#6b707c]">One post forecast</div>
          <div className="text-sm font-semibold text-[#0c1229]">
            118,000 typical views in the first 7 days
          </div>
          <div className="rounded-xl bg-[#f5f3ed] border border-[#e9e5da] px-3 py-2.5 space-y-1.5">
            <div className="text-[13px] leading-snug text-[#1d2130]">
              “Likely range: 42,000 to 290,000 views”
            </div>
            <div className="h-2 rounded-full bg-[#e5e1d6] overflow-hidden">
              <div className="fx anim-fill h-full rounded-full bg-gradient-to-r from-[#159462] to-[#2bd18f]" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1f7548] pt-0.5">
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>80.1% landed inside their range (80.0% target)</span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#07111a]/88 border border-[#38bdf8]/25 text-[#dce6f2] p-4 space-y-2.5">
          <div className="text-[10.5px] font-mono-code uppercase tracking-wider text-[#7dd3fc]">
            7-day forecast
          </div>
          <div className="text-sm font-semibold text-[#f1f6fc]">118,000 typical views</div>
          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 space-y-1.5">
            <div className="text-[12.5px] leading-snug text-[#e0f2fe]">
              “Likely range: 42k to 290k views”
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="fx anim-fill h-full rounded-full bg-gradient-to-r from-[#0ea5e9] to-[#22d3ee]" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#34d399] pt-0.5">
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>80.1% landed inside range</span>
          </div>
        </div>
      ),
  },
  {
    id: "trend",
    group: "ml",
    icon: TrendingUp,
    title: "Trending topics",
    caption:
      "Tracks which topics are gaining views each week so more of your budget follows rising buyer interest.",
    demo: (isLight) =>
      isLight ? (
        <div className="space-y-3">
          <div className="font-display text-[22px] leading-none text-center text-white/95 tracking-tight">
            “sunscreen”
          </div>
          <div className="space-y-2">
            {[
              { tag: "sunscreen, +4.8% a week", dots: 4 },
              { tag: "skincare, +3.2% a week", dots: 3 },
              { tag: "tutorial, +2.4% a week", dots: 3 },
            ].map((row) => (
              <div
                key={row.tag}
                className="rounded-xl bg-white text-[#1d2130] px-3.5 py-2 shadow-[0_10px_22px_-12px_rgba(0,0,0,0.45)] flex items-center justify-between gap-2"
              >
                <span className="text-[12px] font-medium truncate">{row.tag}</span>
                <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                  {[1, 2, 3, 4].map((d) => (
                    <span
                      key={d}
                      className={`w-1.5 h-1.5 rounded-full ${
                        d <= row.dots ? "bg-[#9c5a08]" : "bg-[#e3ded3]"
                      }`}
                    />
                  ))}
                </span>
              </div>
            ))}
          </div>
          <div className="text-center text-[11px] text-amber-100/85">
            Based on earlier weekly post views
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="font-display text-[22px] leading-none text-center text-[#fde68a] tracking-tight">
            “sunscreen”
          </div>
          <div className="space-y-2">
            {[
              { tag: "sunscreen · +4.8% / wk", dots: 4 },
              { tag: "skincare · +3.2% / wk", dots: 3 },
              { tag: "tutorial · +2.4% / wk", dots: 3 },
            ].map((row) => (
              <div
                key={row.tag}
                className="rounded-xl bg-[#0e0b05]/70 border border-[#f5b041]/25 text-[#f8fafc] px-3.5 py-2 flex items-center justify-between gap-2"
              >
                <span className="text-[12px] font-medium truncate">{row.tag}</span>
                <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                  {[1, 2, 3, 4].map((d) => (
                    <span
                      key={d}
                      className={`w-1.5 h-1.5 rounded-full ${
                        d <= row.dots ? "bg-[#f5b041]" : "bg-white/15"
                      }`}
                    />
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
  },
  {
    id: "auditor",
    group: "audit",
    icon: ShieldAlert,
    title: "Creator safety check",
    caption:
      "We review every creator's past posts before suggesting them. Unusual likes or risky spikes get flagged automatically.",
    demo: (isLight) => (
      <div className="space-y-1.5">
        {[
          { label: "Ezra Kapoor", status: "Passed", tone: "ok" },
          { label: "Likes vs. comments", status: "Normal", tone: "ok" },
          { label: "Ad frequency", status: "Medium", tone: "warn" },
          { label: "Sia Luthra", status: "Flagged", tone: "bad" },
          { label: "Unusual reactions", status: "Skipped", tone: "bad" },
        ].map((item) => (
          <div
            key={item.label}
            className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[12px] ${
              isLight
                ? "bg-white text-[#1d2130] shadow-[0_8px_18px_-10px_rgba(0,0,0,0.42)]"
                : "bg-[#0b060a]/70 border border-white/10 text-[#e2ecf7]"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {item.tone === "ok" && (
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                    isLight ? "bg-[#1f7548] text-white" : "bg-[#34d399]/20 text-[#34d399]"
                  }`}
                >
                  <Check className="w-2.5 h-2.5" aria-hidden="true" />
                </span>
              )}
              {item.tone === "warn" && (
                <span
                  className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 ${
                    isLight ? "border-[#b45309]" : "border-[#f5b041]"
                  }`}
                  aria-hidden="true"
                />
              )}
              {item.tone === "bad" && (
                <span
                  className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
                    isLight
                      ? "border-[#ae3443] bg-[#f8e3e5]"
                      : "bg-[#fb7185]/25 border-[#fb7185]"
                  }`}
                  aria-hidden="true"
                />
              )}
              <span className="font-medium truncate">{item.label}</span>
            </div>
            <span
              className={`text-[11px] font-semibold shrink-0 ${
                item.tone === "ok"
                  ? isLight ? "text-[#1f7548]" : "text-[#34d399]"
                  : item.tone === "warn"
                  ? isLight ? "text-[#94570a]" : "text-[#fbbf24]"
                  : isLight ? "text-[#ae3443]" : "text-[#fb7185]"
              }`}
            >
              {item.status}
            </span>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "conflicts",
    group: "audit",
    icon: Scale,
    title: "Clear trade-offs",
    caption:
      "When a creator is in a hot topic but fails our check, we leave them out and explain why in plain words.",
    demo: () => (
      <div className="space-y-2.5 overflow-hidden select-none">
        {[
          { text: "Liam Nair", tag: "rising +3.8%", opacity: "opacity-40" },
          { text: "few comments for likes", tag: "flagged", opacity: "opacity-60" },
          { text: "Sanya Thakur", tag: "needs review", opacity: "opacity-80" },
          { text: "Why not Sanya?", tag: "ask helper", opacity: "opacity-95" },
          { text: "Move ₹1,14,000", tag: "rebalanced", opacity: "opacity-100" },
        ].map((line) => (
          <div
            key={line.text}
            className={`flex items-baseline justify-between gap-2 border-b border-white/15 pb-1.5 ${line.opacity}`}
          >
            <span className="font-display text-[16px] leading-tight text-white truncate">
              {line.text}
            </span>
            <span className="font-mono-code text-[10px] text-sky-200/90 shrink-0">
              {line.tag}
            </span>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "pushback",
    group: "copilot",
    icon: MessageSquare,
    title: "Ask for changes",
    caption:
      "Adjust your budget, request tutorials, or swap a creator using everyday sentences. No filter spreadsheets.",
    demo: (isLight) =>
      isLight ? (
        <div className="rounded-2xl bg-white text-[#1d2130] p-3.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] space-y-2.5 text-[11.5px]">
          <div className="flex justify-end">
            <span className="px-3 py-1.5 rounded-xl bg-[#0d5956] text-white font-medium">
              Cut to ₹6,00,000, tutorials only
            </span>
          </div>
          <div className="rounded-xl bg-[#f5f3ed] border border-[#e9e5da] px-3 py-2 text-[#1d2130] leading-relaxed">
            Updated to 6 checked tutorial creators (~894k typical views in 7 days).
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0d5956]">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Saved as version 2</span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#071412]/80 border border-[#34d399]/25 p-3.5 space-y-2.5 text-[11.5px]">
          <div className="flex justify-end">
            <span className="px-3 py-1.5 rounded-xl bg-[#0ea5e9] text-[#03131d] font-semibold">
              Cut to ₹6L, tutorials only
            </span>
          </div>
          <div className="rounded-xl bg-white/6 border border-white/10 px-3 py-2 text-[#dce6f2] leading-relaxed">
            Updated to 6 checked tutorial creators (~894k typical views in 7 days).
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#34d399]">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Saved as version 2</span>
          </div>
        </div>
      ),
  },
  {
    id: "causal",
    group: "ml",
    icon: GitBranch,
    title: "Tested on unseen posts",
    caption:
      "Every estimate uses only earlier history, then gets checked on 57,427 newer posts it had never seen.",
    demo: (isLight) => (
      <div
        className={`rounded-2xl p-3.5 space-y-2 ${
          isLight
            ? "bg-white text-[#1d2130] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)]"
            : "bg-[#060c16]/85 border border-[#60a5fa]/25"
        }`}
      >
        <div
          className={`text-[10.5px] font-mono-code uppercase tracking-wider ${
            isLight ? "text-[#6b707c]" : "text-[#93c5fd]"
          }`}
        >
          Past data only
        </div>
        <div
          className={`h-[108px] overflow-hidden relative font-mono-code text-[11px] rounded-xl px-3 py-2.5 ${
            isLight
              ? "bg-[#f5f3ed] border border-[#e9e5da]"
              : "bg-white/4 border border-white/10"
          }`}
        >
          <div
            className={`fx anim-marquee space-y-2.5 leading-snug ${
              isLight ? "text-[#1d2130]" : "text-[#dce6f2]"
            }`}
          >
            <div>Earlier creator views</div>
            <div>Day-before follower count</div>
            <div>Prior 3-week topic trend</div>
            <div>Verified on 57,427 posts</div>
            <div>Earlier creator views</div>
            <div>Day-before follower count</div>
            <div>Prior 3-week topic trend</div>
            <div>Verified on 57,427 posts</div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "keyboard",
    group: "copilot",
    icon: History,
    title: "Compare versions",
    caption:
      "Switch between v1 and v2 anytime to compare spend, creators, and likely reach side by side.",
    demo: (isLight) =>
      isLight ? (
        <div className="space-y-2.5">
          <div className="rounded-2xl bg-white text-[#1d2130] p-3.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] flex items-center justify-between gap-2 text-xs">
            <div className="flex gap-1.5 font-mono-code">
              <span className="px-2.5 py-1 rounded-lg bg-[#f1efe9] text-[#565b69]">v1</span>
              <span className="px-2.5 py-1 rounded-lg bg-[#432668] text-white font-semibold">v2</span>
            </div>
            <span className="fx anim-key inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d2130] text-white font-mono-code text-[11px]">
              Instant switch
            </span>
          </div>
          <div className="rounded-xl bg-white/15 border border-white/20 px-3.5 py-2 text-[11px] text-purple-100 flex items-center justify-between">
            <span>Every revision saved</span>
            <span className="font-mono-code">Live history</span>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="rounded-2xl bg-[#090612]/80 border border-[#a78bfa]/25 p-3.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex gap-1.5 font-mono-code">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[#cbd5e1]">v1</span>
              <span className="px-2.5 py-1 rounded-lg bg-[#a78bfa] text-[#0b0618] font-semibold">v2</span>
            </div>
            <span className="fx anim-key inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[#f1f6fc] font-mono-code text-[11px]">
              Instant switch
            </span>
          </div>
          <div className="rounded-xl bg-white/6 border border-white/10 px-3.5 py-2 text-[11px] text-[#ddd6fe] flex items-center justify-between">
            <span>Every revision saved</span>
            <span className="font-mono-code text-[#c4b5fd]">Live history</span>
          </div>
        </div>
      ),
  },
  {
    id: "export",
    group: "export",
    icon: FileSpreadsheet,
    title: "Download your list",
    caption:
      "Approve your plan, copy your outreach checklist, or export a spreadsheet with blanks for real quotes.",
    demo: (isLight) =>
      isLight ? (
        <div className="rounded-2xl bg-white border border-[#e3e1d9] p-4 shadow-[0_14px_30px_-16px_rgba(12,18,41,0.2)] -rotate-1 text-[#1d2130] space-y-2 text-[11.5px] font-mono-code">
          <div className="flex justify-between text-[#565b69] border-b border-[#f0ede4] pb-1.5">
            <span>Creator</span>
            <span>Typical, est.</span>
          </div>
          <div className="flex justify-between font-medium">
            <span>Ezra Kapoor</span>
            <span className="text-[#1f7548]">118k · ₹48,500</span>
          </div>
          <div className="flex justify-between font-medium">
            <span>Caleb Dhingra</span>
            <span className="text-[#1f7548]">96k · ₹39,000</span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#080f18]/90 border border-[#f5b041]/30 p-4 text-[#e2ecf7] space-y-2 text-[11.5px] font-mono-code">
          <div className="flex justify-between text-[#93a7be] border-b border-white/10 pb-1.5">
            <span>Creator</span>
            <span>Typical, est.</span>
          </div>
          <div className="flex justify-between font-medium">
            <span>Ezra Kapoor</span>
            <span className="text-[#34d399]">118k · ₹48,500</span>
          </div>
          <div className="flex justify-between font-medium">
            <span>Caleb Dhingra</span>
            <span className="text-[#34d399]">96k · ₹39,000</span>
          </div>
        </div>
      ),
  },
];

export default function FeatureCarousel({ onOpenWorkspace }) {
  const { isLight } = useTheme();
  const [activeTab, setActiveTab] = useState("all");
  const trackRef = useRef(null);
  const cardRefs = useRef([]);

  useEffect(() => {
    const els = cardRefs.current.filter(Boolean);
    if (!els.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("play");
          else entry.target.classList.remove("play");
        });
      },
      { threshold: 0.2 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToIndex = (index) => {
    const track = trackRef.current;
    const card = cardRefs.current[index];
    if (!track || !card) return;
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: "smooth" });
  };

  const scrollStep = (dir) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * 344, behavior: "smooth" });
  };

  return (
    <section
      id="features"
      className="scroll-mt-24 bg-[#070b0f] text-[#dce6f2] py-20 lg:py-24 border-b border-[#38bdf8]/12 overflow-hidden"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-16 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6" data-reveal>
          <div className="space-y-3">
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
              // What we check for you
            </span>
            <h2 className="font-display font-semibold text-[clamp(32px,4vw,54px)] leading-[1.03] text-[#f1f6fc]">
              Every rupee checked before you spend it.
            </h2>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 p-1 rounded-full border self-start overflow-x-auto no-scrollbar max-w-full lg:shrink-0 lg:overflow-visible ${
              isLight ? "bg-white border-[#e3e1d9]" : "bg-[#0d1623] border-[#38bdf8]/20"
            }`}
            role="tablist"
            aria-label="Check categories"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => {
                  setActiveTab(t.id);
                  scrollToIndex(t.targetIndex);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? "bg-[#38bdf8] text-[#04121d] font-semibold"
                    : "text-[#93a7be] hover:text-[#f1f6fc]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Horizontal snap track */}
      <div
        ref={trackRef}
        className="mt-10 px-5 md:px-10 lg:px-16 flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-8 pt-2"
      >
        {CARDS.map((card, i) => {
          const Icon = card.icon;
          const tone = isLight ? ORIGINAL_CARD_TONES[card.id] : DARK_CARD_TONES[card.id];
          const isPaper = Boolean(tone.paperish);
          return (
            <article
              key={card.id}
              ref={(el) => (cardRefs.current[i] = el)}
              data-original-card={!isPaper && isLight ? "true" : undefined}
              style={{
                "--c-dark": tone.dark,
                "--c-mid": tone.mid,
                "--c-light": tone.light,
                "--c-glow": tone.glow,
              }}
              className={`fcard snap-start shrink-0 w-[82vw] sm:w-[324px] h-[448px] p-6 flex flex-col justify-between ${
                isPaper ? "paperish text-[#1d2130]" : "text-white"
              }`}
            >
              <div className="relative z-10 space-y-3.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        isPaper
                          ? "bg-white/85 border-[#d9d4c7] text-[#0c1229]"
                          : "bg-white/10 border-white/15 text-white backdrop-blur-xs"
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h3
                      className={`text-[16.5px] font-semibold tracking-[-0.015em] leading-snug truncate ${
                        isPaper ? "text-[#0c1229]" : "text-white"
                      }`}
                    >
                      {card.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    aria-label={`Open ${card.title} in the planner`}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors cursor-pointer ${
                      isPaper
                        ? "bg-white/85 hover:bg-white border-[#d9d4c7] text-[#0c1229]"
                        : "bg-white/10 hover:bg-white/20 border-white/15 text-white/90"
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <p
                  className={`text-[13px] leading-[1.52] ${
                    isPaper ? "text-[#565b69]" : "text-white/85"
                  }`}
                >
                  {card.caption}
                </p>
              </div>

              <div className="relative z-10 mt-auto pt-3">{card.demo(isLight)}</div>
            </article>
          );
        })}
      </div>

      {/* Carousel Footer */}
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-16 mt-2 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#38bdf8] hover:text-[#7dd3fc] transition-colors cursor-pointer"
        >
          <span>Try it with your own budget</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollStep(-1)}
            aria-label="Previous cards"
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isLight
                ? "bg-white hover:bg-[#f2f1eb] border-[#e3e1d9] text-[#0c1229]"
                : "bg-white/5 hover:bg-[#38bdf8]/15 border-[#38bdf8]/25 text-[#f1f6fc]"
            }`}
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollStep(1)}
            aria-label="Next cards"
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isLight
                ? "bg-white hover:bg-[#f2f1eb] border-[#e3e1d9] text-[#0c1229]"
                : "bg-white/5 hover:bg-[#38bdf8]/15 border-[#38bdf8]/25 text-[#f1f6fc]"
            }`}
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
