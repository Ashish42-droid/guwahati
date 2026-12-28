import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, RefreshCw, ShieldAlert, TrendingUp } from "lucide-react";
import RibbonCanvas from "./RibbonCanvas";

const STAGE_STEPS = ["Goal", "Agents", "Plan"];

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
      className="relative bg-white border-b border-[#e3e1d9] px-5 md:px-10 lg:px-16 pt-8 pb-16 lg:pb-24"
    >
      <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* LEFT COLUMN: 3 Scroll Beats */}
        <div className="lg:col-span-5 space-y-14 lg:space-y-0">
          {/* Beat 1: Hero */}
          <div
            ref={(el) => (beatRefs.current[0] = el)}
            data-beat={0}
            className="lg:min-h-[calc(100svh-120px)] flex flex-col justify-center py-6 lg:py-10 space-y-6"
          >
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#f7f6f1] border border-[#e3e1d9] text-xs font-medium text-[#565b69]">
              <span className="w-2 h-2 rounded-full bg-[#1f7548]" aria-hidden="true" />
              <span>ENCODE (UDGAM 27) × Live2.ai</span>
            </div>

            <h1 className="font-display text-[clamp(44px,5.3vw,78px)] leading-[0.98] text-[#0c1229] max-w-[11ch]">
              Know which creators actually earn the spend.
            </h1>

            <p className="text-[16px] md:text-[17px] leading-[1.6] text-[#565b69] max-w-[38ch]">
              Describe your launch and INR budget in plain English. Trained quantile ML predicts
              day-7 views with honest 80% uncertainty bounds—and resolves agent conflicts before you
              commit.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="btn-primary inline-flex items-center gap-2 px-6 h-[52px] rounded-[14px] text-[15px] font-medium cursor-pointer"
              >
                <span>Open Campaign Co-Pilot</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href="#features"
                className="btn-secondary inline-flex items-center gap-2 px-5 h-[52px] rounded-[14px] text-[15px] font-medium"
              >
                See how the checks work
              </a>
            </div>

            <p className="text-[13px] text-[#6b707c]">
              199,000 real TikTok posts · Creator IDs anonymized · INR rate cards simulated.
            </p>
          </div>

          {/* Beat 2: Three Specialist Agents */}
          <div
            ref={(el) => (beatRefs.current[1] = el)}
            data-beat={1}
            className="lg:min-h-[82svh] flex flex-col justify-center py-6 space-y-4"
          >
            <span className="text-xs font-semibold uppercase tracking-widest text-[#2446c7]">
              02 · Multi-Agent Scoring
            </span>
            <h2 className="font-display text-[clamp(34px,3.8vw,54px)] leading-[1.03] text-[#0c1229] max-w-[13ch]">
              See what’s verified, and what’s flagged.
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#565b69] max-w-[38ch]">
              Trend Scout tracks rising subtopics, Influencer Intel predicts calibrated{" "}
              <span className="font-mono-code text-sm text-[#1d2130]">p10–p50–p90</span> ranges,
              and Campaign Auditor flags skewed engagement or viral-only spikes—settling
              disagreements in the open.
            </p>
          </div>

          {/* Beat 3: Conversational Pushback */}
          <div
            ref={(el) => (beatRefs.current[2] = el)}
            data-beat={2}
            className="lg:min-h-[78svh] flex flex-col justify-center py-6 space-y-4"
          >
            <span className="text-xs font-semibold uppercase tracking-widest text-[#2446c7]">
              03 · Conversational Pushback
            </span>
            <h2 className="font-display text-[clamp(34px,3.8vw,54px)] leading-[1.03] text-[#0c1229] max-w-[13ch]">
              Challenge any pick. Lock with proof.
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#565b69] max-w-[38ch]">
              Ask <em>“Cut to ₹6,00,000”</em>, <em>“Why not Creator_0042?”</em>, or swap creators
              in one click. Every revision (<span className="font-mono-code text-sm">v1</span>,{" "}
              <span className="font-mono-code text-sm">v2</span>…) recalculates ROI and confidence
              live, ready for CSV export or sign-off.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Dark Navy Stage + Floating White Card */}
        <div className="lg:col-span-7 lg:sticky lg:top-[92px]">
          <div className="relative min-h-[480px] py-8 lg:py-0 lg:h-[min(680px,calc(100svh-120px))] flex items-center justify-center lg:justify-start">
            {/* Deep Navy Rounded Stage */}
            <div
              className="absolute inset-0 lg:left-[12%] rounded-[20px] lg:rounded-r-none lg:rounded-l-[22px] bg-[#0c1229] overflow-hidden shadow-[var(--shadow-card)]"
              aria-hidden="true"
            >
              <RibbonCanvas containerRef={storyRef} />
            </div>

            {/* Floating Interactive White Preview Window */}
            <div className="relative z-10 w-[92%] sm:w-[86%] lg:w-[min(520px,84%)] bg-white rounded-[18px] border border-[#e3e1d9] shadow-[var(--shadow-float)] overflow-hidden">
              {/* Top Mini Header */}
              <div className="px-5 py-3.5 border-b border-[#e3e1d9] flex items-center justify-between gap-2 bg-white">
                <span className="text-[13px] font-medium text-[#565b69]">
                  {activeBeat === 0
                    ? "New campaign brief"
                    : activeBeat === 1
                    ? "Agent conflict & CQR audit"
                    : "Plan revision v2"}
                </span>

                <div
                  className="flex items-center gap-1.5 text-[12px]"
                  role="tablist"
                  aria-label="Preview stage steps"
                >
                  {STAGE_STEPS.map((label, i) => (
                    <React.Fragment key={label}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeBeat === i}
                        onClick={() => setActiveBeat(i)}
                        className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                          activeBeat === i
                            ? "font-semibold text-[#0c1229] bg-[#f7f6f1]"
                            : "text-[#6b707c] hover:text-[#1d2130]"
                        }`}
                      >
                        {label}
                      </button>
                      {i < STAGE_STEPS.length - 1 && (
                        <span className="text-[#c8c5b9]" aria-hidden="true">
                          →
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Dynamic Card Body across Beats */}
              <div className="p-5 min-h-[340px] flex flex-col justify-between bg-white">
                {activeBeat === 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#6b707c]">
                      <span>Brand manager brief</span>
                      <span className="font-mono-code text-[11px] px-2 py-0.5 rounded-full bg-[#e9edfb] text-[#2446c7]">
                        No search forms
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#f7f6f1] border border-[#e3e1d9] p-3.5 space-y-2.5">
                      <label htmlFor="hero-goal-input" className="sr-only">
                        Describe your campaign goal and budget
                      </label>
                      <textarea
                        id="hero-goal-input"
                        rows={3}
                        value={goalInput}
                        onChange={(e) => onChangeGoal(e.target.value)}
                        onKeyDown={handleHeroKeyDown}
                        placeholder="Launching a sunscreen for college students with ₹10 lakh..."
                        className="w-full bg-transparent text-[14px] leading-relaxed text-[#1d2130] placeholder:text-[#6b707c] resize-none focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#e3e1d9]">
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#e4f1e8] text-[#1f7548] font-medium">
                          sunscreen · +4.8%/wk
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#e9edfb] text-[#2446c7] font-medium">
                          college audience
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#f7ecda] text-[#94570a] font-mono-code font-medium">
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
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-[#f7f6f1] hover:bg-[#eeede6] border border-[#e3e1d9] text-[#565b69] hover:text-[#1d2130] transition-colors cursor-pointer"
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
                        className="btn-primary inline-flex items-center gap-2 px-4 h-10 rounded-[11px] text-[13px] font-medium cursor-pointer disabled:opacity-50"
                      >
                        {creating ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            <span>Running ML Engine...</span>
                          </>
                        ) : (
                          <>
                            <span>Analyse brief</span>
                            <kbd className="hidden sm:inline-block font-mono-code text-[11px] px-1.5 py-0.5 rounded bg-white/20 text-white">
                              Ctrl ↵
                            </kbd>
                          </>
                        )}
                      </button>

                      <span className="text-[12px] text-[#6b707c]">
                        1,607 creators scored in &lt;100ms
                      </span>
                    </div>
                  </div>
                )}

                {activeBeat === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-[#e4f1e8] p-2.5">
                        <div className="text-[11px] text-[#1f7548] font-medium">Verified</div>
                        <div className="font-mono-code text-lg font-semibold text-[#1f7548] tabular-nums">
                          9 picks
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#f7ecda] p-2.5">
                        <div className="text-[11px] text-[#94570a] font-medium">80% Range</div>
                        <div className="font-mono-code text-sm font-semibold text-[#94570a] mt-1 tabular-nums">
                          620k–2.1M
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#f8e3e5] p-2.5">
                        <div className="text-[11px] text-[#ae3443] font-medium">Flagged</div>
                        <div className="font-mono-code text-lg font-semibold text-[#ae3443] tabular-nums">
                          3 skipped
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#e3e1d9] bg-[#f7f6f1] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-code font-semibold text-[#0c1229]">
                          Creator_0418 · micro · 38k
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1f7548] bg-[#e4f1e8] px-2 py-0.5 rounded-full">
                          <TrendingUp className="w-3 h-3" aria-hidden="true" /> +4.8%/wk
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between font-mono-code text-[11px] text-[#565b69] tabular-nums">
                          <span>p10 42k</span>
                          <span className="text-[#2446c7] font-semibold">p50 118k views</span>
                          <span>p90 290k</span>
                        </div>
                        <div className="relative h-2 rounded-full bg-[#e5e4dc] overflow-hidden">
                          <div
                            className="absolute inset-y-0 rounded-full bg-[#2446c7]/35"
                            style={{ left: "22%", width: "54%" }}
                          />
                          <div
                            className="absolute inset-y-0 w-1.5 rounded-full bg-[#2446c7]"
                            style={{ left: "48%" }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#f8e3e5] bg-[#f8e3e5]/45 p-3 flex items-start gap-2.5 text-xs">
                      <ShieldAlert className="w-4 h-4 text-[#ae3443] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-semibold text-[#ae3443]">Agent Disagreement:</span>{" "}
                        <span className="text-[#1d2130]">
                          Creator_0105 rides trending skincare (+5.1%/wk) but Campaign Auditor
                          flagged skewed engagement. Coordinator skipped automatically.
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activeBeat === 2 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-code px-2 py-0.5 rounded bg-[#e9edfb] text-[#2446c7] font-medium">
                        v1 → v2 · Cut to ₹6,00,000
                      </span>
                      <span className="text-[#1f7548] font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Re-optimized
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-[#565b69] tabular-nums">
                        <span>Allocated ₹5,94,000 / ₹6,00,000</span>
                        <span className="font-mono-code text-[#0c1229]">6 creators</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eeede6] flex gap-0.5 overflow-hidden p-0.5">
                        <span className="h-full bg-[#2446c7] rounded-xs" style={{ width: "24%" }} />
                        <span className="h-full bg-[#1f7548] rounded-xs" style={{ width: "19%" }} />
                        <span className="h-full bg-[#0e7490] rounded-xs" style={{ width: "17%" }} />
                        <span className="h-full bg-[#b45309] rounded-xs" style={{ width: "15%" }} />
                        <span className="h-full bg-[#6d28d9] rounded-xs" style={{ width: "13%" }} />
                        <span className="h-full bg-[#334155] rounded-xs" style={{ width: "11%" }} />
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#0c1229] text-white p-3.5 space-y-2 text-xs">
                      <div className="flex justify-end">
                        <span className="bg-[#2446c7] px-2.5 py-1.5 rounded-lg text-[11px]">
                          Cut to ₹6,00,000 and prefer tutorials
                        </span>
                      </div>
                      <div className="bg-white/10 border border-white/10 px-3 py-2 rounded-lg text-slate-200 leading-relaxed">
                        Updated plan for ₹6,00,000: backing 6 tutorial-focused creators for
                        894,200 expected median day-7 views.
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={onOpenWorkspace}
                        className="btn-primary px-4 h-9 rounded-[10px] text-xs font-medium cursor-pointer"
                      >
                        Try live in Co-Pilot
                      </button>
                      <span className="text-[11px] font-mono-code text-[#565b69]">
                        CSV export · Lock &amp; Approve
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
