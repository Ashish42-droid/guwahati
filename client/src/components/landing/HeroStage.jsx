import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, RefreshCw, ShieldAlert, TrendingUp } from "lucide-react";
import RibbonCanvas from "./RibbonCanvas";

const STAGE_STEPS = ["Brief", "Checks", "List"];

export default function HeroStage({
  goalInput,
  onChangeGoal,
  examples,
  creating,
  onLaunchGoal,
  onOpenWorkspace,
}) {
  const [activeBeat, setActiveBeat] = useState(0);
  const storyRef = useRef(null);
  const beatRefs = useRef([]);

  useEffect(() => {
    const els = beatRefs.current.filter(Boolean);
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-beat"));
            if (!Number.isNaN(idx)) setActiveBeat(idx);
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleHeroKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && goalInput.trim() && !creating) {
      e.preventDefault();
      onLaunchGoal(goalInput);
    }
  };

  return (
    <section
      ref={storyRef}
      id="story"
      className="scroll-mt-24 relative arch-grid border-y border-[#38bdf8]/12 px-5 md:px-10 lg:px-16 pt-12 pb-20 lg:pb-28"
    >
      <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* LEFT COLUMN: 3 Scroll Beats */}
        <div className="lg:col-span-5 space-y-14 lg:space-y-0">
          {/* Beat 1 */}
          <div
            ref={(el) => (beatRefs.current[0] = el)}
            data-beat={0}
            className="lg:min-h-[calc(100svh-140px)] flex flex-col justify-center py-6 lg:py-10 space-y-6"
          >
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#38bdf8]/10 border border-[#38bdf8]/25 text-xs font-medium text-[#7dd3fc]">
              <span className="w-2 h-2 rounded-full bg-[#34d399] anim-pulse" aria-hidden="true" />
              <span>Real creator data · Anonymized</span>
            </div>

            <h2 className="font-display font-semibold text-[clamp(38px,4.8vw,66px)] leading-[1.02] text-[#f1f6fc] max-w-[12ch]">
              See where your creator budget goes before you pay.
            </h2>

            <p className="text-[16px] md:text-[17px] leading-[1.6] text-[#93a7be] max-w-[40ch]">
              Tell us what you are launching and how much you want to spend. We check past post
              views in the first 7 days, show a likely range for each post, and flag risky creators
              before you spend a rupee.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="btn-primary inline-flex items-center gap-2 px-6 h-[50px] rounded-[14px] text-[15px] cursor-pointer"
              >
                <span>Create my plan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href="#features"
                className="btn-secondary inline-flex items-center gap-2 px-5 h-[50px] rounded-[14px] text-[15px] font-medium"
              >
                See what we check
              </a>
            </div>

            <p className="text-[13px] text-[#6e839b]">
              199,000 real short-form video posts. Names hidden for privacy. Prices in INR are estimates until confirmed.
            </p>
          </div>

          {/* Beat 2 */}
          <div
            ref={(el) => (beatRefs.current[1] = el)}
            data-beat={1}
            className="lg:min-h-[82svh] flex flex-col justify-center py-6 space-y-4"
          >
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
              02 // Three checks on every creator
            </span>
            <h2 className="font-display font-semibold text-[clamp(32px,3.6vw,50px)] leading-[1.04] text-[#f1f6fc] max-w-[14ch]">
              See who passed, and who we left out.
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#93a7be] max-w-[40ch]">
              Trending topics shows what people are watching more. Our view checker estimates
              typical views and a likely range for each post. Creator check flags unusual
              engagement patterns or views that swing a lot from post to post for review before booking. When signals disagree, we show you why.
            </p>
          </div>

          {/* Beat 3 */}
          <div
            ref={(el) => (beatRefs.current[2] = el)}
            data-beat={2}
            className="lg:min-h-[78svh] flex flex-col justify-center py-6 space-y-4"
          >
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#f5b041]">
              03 // Ask for changes
            </span>
            <h2 className="font-display font-semibold text-[clamp(32px,3.6vw,50px)] leading-[1.04] text-[#f1f6fc] max-w-[14ch]">
              Question any pick. Change it in plain words.
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#93a7be] max-w-[40ch]">
              Type <em>“Cut to ₹6,00,000”</em>, <em>“Why not Dev Nair?”</em>, or remove a creator
              in one click. Each change saves a new version (<span className="font-mono-code text-sm text-[#7dd3fc]">v1</span>,{" "}
              <span className="font-mono-code text-sm text-[#7dd3fc]">v2</span>) and updates your costs and likely
              views right away. Download your list as a spreadsheet anytime.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Obsidian Stage + Holographic Preview Window */}
        <div className="lg:col-span-7 lg:sticky lg:top-[92px]">
          <div className="relative min-h-[480px] py-8 lg:py-0 lg:h-[min(680px,calc(100svh-120px))] flex items-center justify-center lg:justify-start">
            {/* Deep Obsidian Optical Stage (original #0c1229 navy in Light Mode!) */}
            <div
              data-original-navy="true"
              className="absolute inset-0 lg:left-[10%] rounded-[22px] lg:rounded-r-none lg:rounded-l-[24px] bg-[#060b12] border border-[#38bdf8]/20 overflow-hidden shadow-[var(--shadow-float)]"
              aria-hidden="true"
            >
              <RibbonCanvas containerRef={storyRef} />
            </div>

            {/* Floating Holographic Glass Preview Window */}
            <div className="relative z-10 w-[92%] sm:w-[86%] lg:w-[min(520px,84%)] hud-corners rounded-[18px] bg-[#0b131f]/90 backdrop-blur-xl border border-[#38bdf8]/28 shadow-[var(--shadow-float)] overflow-hidden">
              {/* Top Mini Header */}
              <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-[#080f18]/70">
                <span className="text-[12.5px] font-medium text-[#93a7be]">
                  {activeBeat === 0
                    ? "Your brief"
                    : activeBeat === 1
                    ? "Checks and views"
                    : "Updated plan (v2)"}
                </span>

                <div
                  className="flex items-center gap-1 text-[11.5px]"
                  role="tablist"
                  aria-label="Preview steps"
                >
                  {STAGE_STEPS.map((label, i) => (
                    <React.Fragment key={label}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeBeat === i}
                        onClick={() => setActiveBeat(i)}
                        className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                          activeBeat === i
                            ? "font-semibold text-[#04121d] bg-[#38bdf8]"
                            : "text-[#8fa3ba] hover:text-[#f1f6fc]"
                        }`}
                      >
                        {label}
                      </button>
                      {i < STAGE_STEPS.length - 1 && (
                        <span className="text-[#4a607a]" aria-hidden="true">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Dynamic Card Body */}
              <div className="p-5 min-h-[340px] flex flex-col justify-between">
                {activeBeat === 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#8fa3ba]">
                      <span>Quick brief</span>
                      <span className="font-mono-code text-[11px] px-2.5 py-0.5 rounded-full bg-[#38bdf8]/12 border border-[#38bdf8]/25 text-[#7dd3fc]">
                        Plain words
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#070d15]/90 border border-white/10 p-3.5 space-y-2.5 focus-within:border-[#38bdf8]/50 transition-colors">
                      <label htmlFor="hero-goal-input" className="sr-only">
                        Describe your product and budget
                      </label>
                      <textarea
                        id="hero-goal-input"
                        rows={3}
                        value={goalInput}
                        onChange={(e) => onChangeGoal(e.target.value)}
                        onKeyDown={handleHeroKeyDown}
                        placeholder="Launching a sunscreen for college students with ₹10 lakh"
                        className="w-full bg-transparent text-[14px] leading-relaxed text-[#f1f6fc] placeholder:text-[#6e839b] resize-none focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#34d399]/14 text-[#6ee7b7] font-medium">
                          sunscreen · +4.8% / wk
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#38bdf8]/14 text-[#7dd3fc] font-medium">
                          college audience
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#f5b041]/14 text-[#fcd34d] font-mono-code font-medium">
                          ₹10,00,000 budget
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {examples.map((ex) => (
                        <button
                          key={ex.label}
                          type="button"
                          onClick={() => onChangeGoal(ex.goal)}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#38bdf8]/14 border border-white/10 hover:border-[#38bdf8]/35 text-[#a8bdd4] hover:text-[#f1f6fc] transition-colors cursor-pointer"
                        >
                          {ex.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        disabled={creating || !goalInput.trim()}
                        onClick={() => onLaunchGoal(goalInput)}
                        className="btn-primary inline-flex items-center gap-2 px-4 h-10 rounded-[11px] text-[13px] cursor-pointer disabled:opacity-50"
                      >
                        {creating ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            <span>Creating your plan...</span>
                          </>
                        ) : (
                          <>
                            <span>Create my plan</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </>
                        )}
                      </button>

                      <span className="text-[12px] text-[#8fa3ba]">
                        Checks 1,607 creators instantly
                      </span>
                    </div>
                  </div>
                )}

                {activeBeat === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-[#34d399]/12 border border-[#34d399]/25 p-2.5">
                        <div className="text-[10.5px] text-[#6ee7b7] font-medium">Passed</div>
                        <div className="font-mono-code text-base font-semibold text-[#34d399] tabular-nums">
                          9 picks
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#f5b041]/12 border border-[#f5b041]/25 p-2.5">
                        <div className="text-[10.5px] text-[#fcd34d] font-medium">Likely range</div>
                        <div className="font-mono-code text-sm font-semibold text-[#f5b041] mt-0.5 tabular-nums">
                          620k–2.1M
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#fb7185]/12 border border-[#fb7185]/25 p-2.5">
                        <div className="text-[10.5px] text-[#fda4af] font-medium">Flagged</div>
                        <div className="font-mono-code text-base font-semibold text-[#fb7185] tabular-nums">
                          3 skipped
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#070d15]/80 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#f1f6fc]">
                          Ezra Kapoor · Small · 38k
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#34d399] bg-[#34d399]/14 px-2 py-0.5 rounded-full">
                          <TrendingUp className="w-3 h-3" aria-hidden="true" /> +4.8% / wk
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between font-mono-code text-[11px] text-[#93a7be] tabular-nums">
                          <span>Low 42k</span>
                          <span className="text-[#38bdf8] font-semibold">Typical 118k</span>
                          <span>High 290k</span>
                        </div>
                        <div className="relative h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="absolute inset-y-0 rounded-full bg-[#38bdf8]/40"
                            style={{ left: "22%", width: "54%" }}
                          />
                          <div
                            className="absolute inset-y-0 w-2 rounded-full bg-[#22d3ee]"
                            style={{ left: "48%" }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#fb7185]/28 bg-[#fb7185]/10 p-3 flex items-start gap-2.5 text-xs">
                      <ShieldAlert className="w-4 h-4 text-[#fb7185] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-semibold text-[#fda4af]">Skipped for safety:</span>{" "}
                        <span className="text-[#dce6f2]">
                          Sia Luthra posts in rising skincare (+5.1% a week), but has unusually high
                          likes with very few comments. Left out so you can check first.
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activeBeat === 2 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-code px-2.5 py-0.5 rounded-full bg-[#38bdf8]/14 text-[#7dd3fc] font-medium">
                        v1 → v2 · Cut to ₹6,00,000
                      </span>
                      <span className="text-[#34d399] font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Updated
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-[#93a7be] tabular-nums">
                        <span>Estimated spend ₹5,94,000 of ₹6,00,000</span>
                        <span className="font-mono-code text-[#f1f6fc]">6 creators</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white/10 flex gap-0.5 overflow-hidden p-0.5">
                        <span className="h-full bg-[#22d3ee] rounded-full" style={{ width: "24%" }} />
                        <span className="h-full bg-[#34d399] rounded-full" style={{ width: "19%" }} />
                        <span className="h-full bg-[#38bdf8] rounded-full" style={{ width: "17%" }} />
                        <span className="h-full bg-[#f5b041] rounded-full" style={{ width: "15%" }} />
                        <span className="h-full bg-[#a78bfa] rounded-full" style={{ width: "13%" }} />
                        <span className="h-full bg-[#64748b] rounded-full" style={{ width: "11%" }} />
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#05080d] border border-[#38bdf8]/20 text-white p-3.5 space-y-2 text-xs">
                      <div className="flex justify-end">
                        <span className="bg-[#0ea5e9] text-[#03131d] font-medium px-2.5 py-1.5 rounded-lg text-[11px]">
                          Cut to ₹6,00,000 and focus on tutorials
                        </span>
                      </div>
                      <div className="bg-white/6 border border-white/10 px-3 py-2 rounded-lg text-[#dce6f2] leading-relaxed">
                        Updated your plan for ₹6,00,000. You get 6 tutorial creators with about
                        894,200 typical views in the first 7 days.
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={onOpenWorkspace}
                        className="btn-primary px-4 h-9 rounded-[10px] text-xs cursor-pointer"
                      >
                        Try this in the planner
                      </button>
                      <span className="text-[11px] font-mono-code text-[#8fa3ba]">
                        CSV or approve
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
