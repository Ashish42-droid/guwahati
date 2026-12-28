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

const TABS = [
  { id: "all", label: "All checks", targetIndex: 0 },
  { id: "ml", label: "ML Engine", targetIndex: 0 },
  { id: "audit", label: "Audit & Conflicts", targetIndex: 2 },
  { id: "copilot", label: "Co-Pilot", targetIndex: 4 },
  { id: "export", label: "Export", targetIndex: 7 },
];

const CARDS = [
  {
    id: "cqr",
    group: "ml",
    icon: Activity,
    dark: "#052e20",
    mid: "#0a583c",
    light: "#159462",
    glow: "#2bd18f",
    title: "80% CQR intervals",
    caption:
      "Every creator forecast carries conformalized low-to-high day-7 bounds calibrated on 57,427 held-out posts.",
    demo: () => (
      <div className="rounded-2xl bg-white text-[#1d2130] p-4 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] space-y-2.5">
        <div className="text-[10.5px] font-medium text-[#6b707c]">Calibrated forecast</div>
        <div className="text-sm font-semibold text-[#0c1229]">
          118,000 median day-7 views
        </div>
        <div className="rounded-xl bg-[#f5f3ed] border border-[#e9e5da] px-3 py-2.5 space-y-1.5">
          <div className="font-display text-[13.5px] leading-snug text-[#1d2130]">
            “p10: 42,000 — p90: 290,000 views”
          </div>
          <div className="h-2 rounded-full bg-[#e5e1d6] overflow-hidden">
            <div className="fx anim-fill h-full rounded-full bg-gradient-to-r from-[#159462] to-[#2bd18f]" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1f7548] pt-0.5">
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>80.1% real coverage (target 80.0%)</span>
        </div>
      </div>
    ),
  },
  {
    id: "trend",
    group: "ml",
    icon: TrendingUp,
    dark: "#382003",
    mid: "#6d4309",
    light: "#aa6c12",
    glow: "#e69a28",
    title: "Trend Scout",
    caption:
      "Weekly momentum across 9 macro topics and 12 niche subtopics shifts budget toward rising demand.",
    demo: () => (
      <div className="space-y-3">
        <div className="font-display text-[22px] leading-none text-center text-white/95 tracking-tight">
          “sunscreen”
        </div>
        <div className="space-y-2">
          {[
            { tag: "sunscreen · +4.8%/wk", dots: 4 },
            { tag: "skincare · +3.2%/wk", dots: 3 },
            { tag: "tutorial · +2.4%/wk", dots: 3 },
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
          Measured on pre-cutoff weekly slopes
        </div>
      </div>
    ),
  },
  {
    id: "auditor",
    group: "audit",
    icon: ShieldAlert,
    dark: "#3d0e1c",
    mid: "#6e1c35",
    light: "#a63253",
    glow: "#e0567c",
    title: "Campaign Auditor",
    caption:
      "Every candidate passes 5 trust checks before spending a rupee. Suspicious spikes get flagged cleanly.",
    demo: () => (
      <div className="space-y-1.5">
        {[
          { label: "Creator_0418", status: "Verified", tone: "ok" },
          { label: "Comment / Like", status: "Healthy", tone: "ok" },
          { label: "Ad Saturation", status: "Moderate", tone: "warn" },
          { label: "Creator_0105", status: "Flagged", tone: "bad" },
          { label: "Trust Score 0.45", status: "Excluded", tone: "bad" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl bg-white text-[#1d2130] px-3 py-2 shadow-[0_8px_18px_-10px_rgba(0,0,0,0.42)] flex items-center justify-between gap-2 text-[12px]"
          >
            <div className="flex items-center gap-2 min-w-0">
              {item.tone === "ok" && (
                <span className="w-4 h-4 rounded-full bg-[#1f7548] text-white flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5" aria-hidden="true" />
                </span>
              )}
              {item.tone === "warn" && (
                <span
                  className="w-4 h-4 rounded-full border-2 border-[#b45309] shrink-0"
                  style={{ background: "linear-gradient(90deg, #b45309 50%, transparent 50%)" }}
                  aria-hidden="true"
                />
              )}
              {item.tone === "bad" && (
                <span
                  className="w-4 h-4 rounded-full border border-dashed border-[#ae3443] bg-[#f8e3e5] flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ae3443]" />
                </span>
              )}
              <span className="font-medium truncate">{item.label}</span>
            </div>
            <span
              className={`text-[11px] font-semibold shrink-0 ${
                item.tone === "ok"
                  ? "text-[#1f7548]"
                  : item.tone === "warn"
                  ? "text-[#94570a]"
                  : "text-[#ae3443]"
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
    dark: "#071e3a",
    mid: "#0f3f72",
    light: "#1d6ab2",
    glow: "#4696e3",
    title: "Conflict resolution",
    caption:
      "When Trend Scout and Auditor disagree, the Coordinator surfaces every trade-off for one-tap review.",
    demo: () => (
      <div className="space-y-2.5 overflow-hidden select-none">
        {[
          { text: "Creator_0215", tag: "trend +3.8%", opacity: "opacity-35" },
          { text: "skewed 0.3% comments", tag: "flagged", opacity: "opacity-55" },
          { text: "Creator_1463", tag: "trust 0.60", opacity: "opacity-80" },
          { text: "Why not Creator_1463?", tag: "inspect", opacity: "opacity-95" },
          { text: "Re-allocate ₹1,14,000", tag: "verified", opacity: "opacity-95" },
        ].map((line) => (
          <div
            key={line.text}
            className={`flex items-baseline justify-between gap-2 border-b border-white/10 pb-1.5 ${line.opacity}`}
          >
            <span className="font-display text-[17px] leading-tight text-white truncate">
              {line.text}
            </span>
            <span className="font-mono-code text-[10.5px] text-sky-200/80 shrink-0">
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
    dark: "#072d2c",
    mid: "#0d5956",
    light: "#188c86",
    glow: "#38bdb5",
    title: "Live pushback",
    caption:
      "Adjust budgets, lock formats, or exclude creators in plain English—never touch a filter table.",
    demo: () => (
      <div className="rounded-2xl bg-white text-[#1d2130] p-3.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] space-y-2.5 text-[11.5px]">
        <div className="flex justify-end">
          <span className="px-3 py-1.5 rounded-xl bg-[#0d5956] text-white font-medium">
            Cut to ₹6,00,000 · Tutorials only
          </span>
        </div>
        <div className="rounded-xl bg-[#f5f3ed] border border-[#e9e5da] px-3 py-2 text-[#1d2130] leading-relaxed">
          Re-allocated to 6 verified tutorial creators (894k expected median views).
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0d5956]">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Saved automatically as v2</span>
        </div>
      </div>
    ),
  },
  {
    id: "causal",
    group: "ml",
    icon: GitBranch,
    dark: "#171e31",
    mid: "#273556",
    light: "#3e5587",
    glow: "#6d89cc",
    title: "Zero future leakage",
    caption:
      "Every feature is shifted pre-post before 2024-10-01 and tested strictly on 57,427 later posts.",
    demo: () => (
      <div className="rounded-2xl bg-white text-[#1d2130] p-3.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] space-y-2">
        <div className="text-[10.5px] font-medium text-[#6b707c]">
          Strictly pre-post features
        </div>
        <div className="h-[92px] overflow-hidden relative font-mono-code text-[11px] rounded-xl bg-[#f5f3ed] border border-[#e9e5da] px-3 py-2">
          <div className="fx anim-marquee space-y-2 text-[#1d2130]">
            <div>hist_recent3_log_views.shift(1)</div>
            <div>prior_followers (day - 1)</div>
            <div>topic_momentum (rolling 3w)</div>
            <div>cutoff &lt; 2024-10-01</div>
            <div>hist_recent3_log_views.shift(1)</div>
            <div>prior_followers (day - 1)</div>
            <div>topic_momentum (rolling 3w)</div>
            <div>cutoff &lt; 2024-10-01</div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "keyboard",
    group: "copilot",
    icon: History,
    dark: "#251538",
    mid: "#432668",
    light: "#6a3fa1",
    glow: "#9c6fe3",
    title: "Revisions & shortcuts",
    caption:
      "Compare v1 vs. v2 revisions side by side or launch briefs instantly with Ctrl+Enter.",
    demo: () => (
      <div className="space-y-2.5">
        <div className="rounded-2xl bg-white text-[#1d2130] p-3.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)] flex items-center justify-between gap-2 text-xs">
          <div className="flex gap-1.5 font-mono-code">
            <span className="px-2.5 py-1 rounded-lg bg-[#f1efe9] text-[#565b69]">v1</span>
            <span className="px-2.5 py-1 rounded-lg bg-[#432668] text-white font-semibold">
              v2
            </span>
          </div>
          <span className="fx anim-key inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d2130] text-white font-mono-code text-[11px]">
            Ctrl ↵
          </span>
        </div>
        <div className="rounded-xl bg-white/15 border border-white/20 px-3.5 py-2 text-[11px] text-purple-100 flex items-center justify-between">
          <span>Full audit trail preserved</span>
          <span className="font-mono-code">MongoDB / JSON</span>
        </div>
      </div>
    ),
  },
  {
    id: "export",
    group: "export",
    icon: FileSpreadsheet,
    paperish: true,
    dark: "#e7e2d5",
    mid: "#f3f0e8",
    light: "#ffffff",
    glow: "#2446c7",
    title: "Ready-to-share CSV",
    caption:
      "Approve and lock the final portfolio, then export creator IDs, intervals, and INR splits.",
    demo: () => (
      <div className="rounded-2xl bg-white border border-[#e3e1d9] p-4 shadow-[0_14px_30px_-16px_rgba(12,18,41,0.2)] -rotate-1 text-[#1d2130] space-y-2 text-[11.5px] font-mono-code">
        <div className="flex justify-between text-[#565b69] border-b border-[#f0ede4] pb-1.5">
          <span>creator_id</span>
          <span>p50 · INR</span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Creator_0418</span>
          <span className="text-[#1f7548]">118k · ₹48,500</span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Creator_0192</span>
          <span className="text-[#1f7548]">96k · ₹39,000</span>
        </div>
      </div>
    ),
  },
];

export default function FeatureCarousel({ onOpenWorkspace }) {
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
    track.scrollTo({
      left: card.offsetLeft - track.offsetLeft,
      behavior: "smooth",
    });
  };

  const scrollStep = (dir) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * 344, behavior: "smooth" });
  };

  return (
    <section
      id="features"
      className="bg-white text-[#1d2130] py-20 lg:py-24 border-b border-[#e3e1d9] overflow-hidden"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-16 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6" data-reveal>
          <div className="space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#2446c7]">
              Built-in Intelligence
            </span>
            <h2 className="font-display text-[clamp(34px,4.2vw,56px)] leading-[1.02] text-[#0c1229]">
              Every rupee backed by a check.
            </h2>
          </div>

          <div
            className="inline-flex items-center gap-1.5 p-1 rounded-full bg-[#f4f3ee] border border-[#e3e1d9] self-start overflow-x-auto no-scrollbar max-w-full"
            role="tablist"
            aria-label="Capability categories"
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
                    ? "bg-[#0c1229] text-white shadow-xs"
                    : "text-[#565b69] hover:text-[#0c1229]"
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
          return (
            <article
              key={card.id}
              ref={(el) => (cardRefs.current[i] = el)}
              style={{
                "--c-dark": card.dark,
                "--c-mid": card.mid,
                "--c-light": card.light,
                "--c-glow": card.glow,
              }}
              className={`fcard snap-start shrink-0 w-[82vw] sm:w-[324px] h-[440px] p-6 flex flex-col justify-between ${
                card.paperish ? "paperish" : "text-white"
              }`}
            >
              {/* Fine ambient grain */}
              <svg
                aria-hidden="true"
                className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none mix-blend-overlay"
              >
                <filter id={`noise-${card.id}`}>
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.85"
                    numOctaves="2"
                    stitchTiles="stitch"
                  />
                </filter>
                <rect width="100%" height="100%" filter={`url(#noise-${card.id})`} />
              </svg>

              {/* Top bar + caption */}
              <div className="relative z-10 space-y-3.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        card.paperish
                          ? "bg-white/80 border-[#d9d4c7] text-[#0c1229]"
                          : "bg-white/10 border-white/15 text-white backdrop-blur-xs"
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h3
                      className={`text-[17px] font-semibold tracking-[-0.015em] leading-snug truncate ${
                        card.paperish ? "text-[#0c1229]" : "text-white"
                      }`}
                    >
                      {card.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    aria-label={`Try ${card.title} in Co-Pilot`}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors cursor-pointer ${
                      card.paperish
                        ? "bg-white/80 hover:bg-white border-[#d9d4c7] text-[#0c1229]"
                        : "bg-white/10 hover:bg-white/20 border-white/15 text-white/90"
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <p
                  className={`text-[13px] leading-[1.52] ${
                    card.paperish ? "text-[#565b69]" : "text-white/85"
                  }`}
                >
                  {card.caption}
                </p>
              </div>

              {/* Lower showcase stage */}
              <div className="relative z-10 mt-auto pt-3">{card.demo()}</div>
            </article>
          );
        })}
      </div>

      {/* Carousel Footer */}
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-16 mt-2 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#2446c7] hover:text-[#1b379f] transition-colors cursor-pointer"
        >
          <span>Try it on a live campaign brief</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollStep(-1)}
            aria-label="Previous capability cards"
            className="w-10 h-10 rounded-full bg-white hover:bg-[#f7f6f1] border border-[#e3e1d9] shadow-xs flex items-center justify-center text-[#0c1229] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollStep(1)}
            aria-label="Next capability cards"
            className="w-10 h-10 rounded-full bg-white hover:bg-[#f7f6f1] border border-[#e3e1d9] shadow-xs flex items-center justify-center text-[#0c1229] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
