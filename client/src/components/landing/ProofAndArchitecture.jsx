import React from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Where does the creator and post data come from?",
    a: "Spend It Right is backed by 199,000 real TikTok posts across 1,607 creators from the public lingbow/tiktok-video-engagement-200k dataset, joined at day-7 engagement snapshots and pre-post creator follower snapshots.",
  },
  {
    q: "Are creator prices real or simulated?",
    a: "Views, likes, comments, shares, followers, dates, and topics are 100% real data. Only creator INR rate cards (computed from pre-cutoff follower tiers) and campaign budgets are simulated—and clearly labeled everywhere in the UI and API.",
  },
  {
    q: "How does it prevent data leakage in predictions?",
    a: "A strict temporal cutoff (2024-10-01) splits 141,573 training posts from 57,427 held-out test posts. Every rolling creator history feature is shifted by 1 post, and follower counts come from day-before creator snapshots.",
  },
  {
    q: "What happens when Trend Scout and Campaign Auditor disagree?",
    a: "If a creator is riding a rising topic trend (+%/wk) while exhibiting engagement skew, extreme viral volatility, or high ad saturation, the Coordinator down-weights trust, skips flagged picks, and surfaces 'Why not Creator_XXXX?' so you can inspect or override.",
  },
  {
    q: "How does conversational pushback work?",
    a: "You can type adjustments like 'Cut to ₹6,00,000', 'Focus on tutorials', 'Remove Creator_0042', or 'Why not Creator_0105?'. Each revision is stored as v1, v2, etc. in MongoDB (or local JSON fallback).",
  },
  {
    q: "Can I run the full stack locally without MongoDB installed?",
    a: "Yes. If local MongoDB is unreachable, the Express gateway automatically falls back to a local JSON store (data/campaigns_db.json) while still serving the full React UI and proxying Python ML inference.",
  },
];

export default function ProofAndArchitecture({ onOpenWorkspace, onOpenValidation }) {
  return (
    <>
      {/* SECTION 3: Royal Blue Statement Callout */}
      <section className="bg-[#2446c7] text-white py-20 lg:py-28 px-5 md:px-10 lg:px-16">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5" data-reveal>
            <span className="text-xs font-semibold uppercase tracking-widest text-indigo-200">
              Held-Out Backtest · ₹10,00,000 Budget
            </span>
            <h2 className="font-display text-[clamp(44px,6.2vw,92px)] leading-[0.96] text-white">
              “Most-followed” isn’t high ROI.
            </h2>
            <p className="text-[17px] leading-[1.6] text-indigo-100/90 max-w-[44ch]">
              On 57,427 real held-out Oct–Nov posts, picking the 2 largest creators burned ₹10 lakh
              for 370,514 mean views. Our co-pilot spread the same budget across 9 audited creators
              for <strong>1,503,714 real mean day-7 views</strong>—a{" "}
              <strong>+305.8% lift</strong>.
            </p>
          </div>

          <div className="lg:col-span-5" data-reveal style={{ "--d": 1 }}>
            <div className="bg-white text-[#1d2130] rounded-[18px] p-6 shadow-[var(--shadow-float)] space-y-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#e3e1d9] pb-4">
                <div>
                  <div className="text-xs text-[#565b69]">Real Oct–Nov Backtest</div>
                  <div className="font-display text-3xl text-[#0c1229]">₹10,00,000</div>
                </div>
                <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-full bg-[#e4f1e8] text-[#1f7548]">
                  +305.8% lift
                </span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#0c1229]">
                      Spend It Right Co-Pilot (9 creators)
                    </span>
                    <span className="font-mono-code font-semibold text-[#2446c7] tabular-nums">
                      1,503,714 views
                    </span>
                  </div>
                  <div className="flex gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((d) => (
                      <span key={d} className="h-2 flex-1 rounded-full bg-[#2446c7]" />
                    ))}
                  </div>
                  <div className="text-xs text-[#565b69] tabular-nums">
                    786,849 median views · ₹9,99,000 sim spend
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#565b69]">
                      Most-Followed Baseline (2 mega creators)
                    </span>
                    <span className="font-mono-code font-medium text-[#565b69] tabular-nums">
                      370,514 views
                    </span>
                  </div>
                  <div className="flex gap-1.5" aria-hidden="true">
                    <span className="h-2 flex-1 rounded-full bg-[#94a3b8]" />
                    <span className="h-2 flex-1 rounded-full bg-[#e5e4dc]" />
                    <span className="h-2 flex-1 rounded-full bg-[#e5e4dc]" />
                    <span className="h-2 flex-1 rounded-full bg-[#e5e4dc]" />
                  </div>
                  <div className="text-xs text-[#6b707c] tabular-nums">
                    21,846 median views · ₹10,00,000 sim spend
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#e3e1d9] flex items-center justify-between text-xs">
                <span className="text-[#565b69]">80% CQR interval coverage: 80.1%</span>
                <button
                  type="button"
                  onClick={onOpenValidation}
                  className="font-medium text-[#2446c7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Inspect all 4 checks <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Architecture & Honesty (Warm Paper + 88px Grid) */}
      <section id="architecture" className="arch-grid py-20 lg:py-28 px-5 md:px-10 lg:px-16 border-b border-[#e3e1d9]">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6" data-reveal>
            <h2 className="font-display text-[clamp(38px,4.5vw,62px)] leading-[1.02] text-[#0c1229]">
              Predict honestly. Never invent numbers.
            </h2>

            <div className="space-y-4 text-[15px] leading-relaxed text-[#565b69]">
              <p>
                <strong className="text-[#0c1229]">In Python ML:</strong> Three trained{" "}
                <span className="font-mono-code text-xs text-[#1d2130]">
                  HistGradientBoostingRegressor
                </span>{" "}
                quantile models predict log-views across 28 strictly pre-post features, calibrated
                via Conformalized Quantile Regression.
              </p>
              <p>
                <strong className="text-[#0c1229]">In the Coordinator:</strong> Deterministic rules
                settle agent disagreements between Trend Scout and Campaign Auditor—never an LLM
                hallucinating view counts.
              </p>
              <p>
                <strong className="text-[#0c1229]">In the UI:</strong> Simulated INR rate cards are
                explicitly marked alongside real day-7 engagement outcomes and model risk notes.
              </p>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-sm font-medium">
              <button
                type="button"
                onClick={onOpenValidation}
                className="text-[#2446c7] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                See validation metrics (0.599 Log-MAE)
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 4-Layer Isometric Stack Diagram */}
          <div className="lg:col-span-7 flex justify-center" data-reveal style={{ "--d": 1 }}>
            <svg
              viewBox="0 0 640 480"
              className="w-full max-w-[600px] h-auto"
              role="img"
              aria-label="Four-layer Spend It Right architecture: User Goal Brief, Coordinator and Rules, Three Specialist ML Models, and 199k Real TikTok Posts"
            >
              {/* Layer 4 (Bottom): 199k Real Day-7 Posts */}
              <g transform="translate(80, 356)">
                <polygon
                  points="240,0 480,52 240,104 0,52"
                  fill="#ffffff"
                  stroke="#c8c5b9"
                  strokeWidth="1.5"
                />
                <text x="240" y="47" textAnchor="middle" fill="#1d2130" fontSize="15" fontWeight="600">
                  199,000 Real TikTok Posts
                </text>
                <text x="240" y="66" textAnchor="middle" fill="#565b69" fontSize="11.5">
                  lingbow/tiktok-video-engagement-200k (Pre-Cutoff Causal Split)
                </text>
              </g>

              {/* Layer 3: 3 Specialist ML Models */}
              <g transform="translate(80, 244)">
                <polygon
                  points="240,0 480,52 240,104 0,52"
                  fill="#f7f6f1"
                  stroke="#c8c5b9"
                  strokeWidth="1.5"
                />
                <text x="240" y="47" textAnchor="middle" fill="#1d2130" fontSize="15" fontWeight="600">
                  3 Specialist ML Models
                </text>
                <text x="240" y="66" textAnchor="middle" fill="#565b69" fontSize="11.5">
                  Trend Scout · Influencer Intel (80% CQR) · Campaign Auditor
                </text>
              </g>

              {/* Layer 2 (Highlighted Accent): Coordinator & Conflict Settlement */}
              <g transform="translate(80, 132)">
                <polygon
                  points="240,0 480,52 240,104 0,52"
                  fill="#e9edfb"
                  stroke="#2446c7"
                  strokeWidth="2.2"
                />
                <text x="240" y="47" textAnchor="middle" fill="#2446c7" fontSize="15" fontWeight="700">
                  Coordinator &amp; Budget Optimizer
                </text>
                <text x="240" y="66" textAnchor="middle" fill="#1b379f" fontSize="11.5">
                  Deterministic Trust Weighting · Pushback &amp; Revision History
                </text>
              </g>

              {/* Layer 1 (Top): Plain-Language Manager UI */}
              <g transform="translate(80, 20)">
                <polygon
                  points="240,0 480,52 240,104 0,52"
                  fill="#0c1229"
                  stroke="#0c1229"
                  strokeWidth="1.5"
                />
                <text x="240" y="47" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="600">
                  Campaign Co-Pilot UI
                </text>
                <text x="240" y="66" textAnchor="middle" fill="#cbd5e1" fontSize="11.5">
                  Plain-Language Goal → CQR Bars → Live Pushback &amp; CSV Export
                </text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* SECTION 5: Privacy & Simulation Flow (White Band) */}
      <section id="privacy" className="bg-white py-20 lg:py-28 px-5 md:px-10 lg:px-16 border-b border-[#e3e1d9]">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-4" data-reveal>
            <h2 className="font-display text-[clamp(38px,4.5vw,62px)] leading-[1.02] text-[#0c1229]">
              Real creator signals. Zero PII.
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#565b69] max-w-[38ch]">
              Raw author identifiers, video IDs, and caption text are stripped before training so
              only behavioral trajectories and anonymized handles reach your screen.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-8" data-reveal style={{ "--d": 1 }}>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-4 items-center">
              <div className="rounded-[18px] bg-[#f7f6f1] border border-[#e3e1d9] p-5 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b707c]">
                  Public Dataset
                </div>
                <div className="text-sm text-[#1d2130] leading-relaxed">
                  Day-7 engagement &amp; pre-post follower counts; raw handles{" "}
                  <span className="px-1.5 py-0.5 rounded bg-[#f7ecda] text-[#94570a] font-mono-code text-xs">
                    stripped
                  </span>
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <span className="w-3 h-3 border-r-2 border-b-2 border-[#8a8e99] rotate-45 md:-rotate-45" />
              </div>

              <div className="rounded-[18px] bg-[#0c1229] text-white p-5 space-y-2 shadow-[var(--shadow-card)]">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Causal ML Engine
                </div>
                <div className="text-sm text-slate-200 leading-relaxed">
                  Scores{" "}
                  <span className="px-1.5 py-0.5 rounded bg-[#6684ff]/25 text-[#c9d4ff] font-mono-code text-xs">
                    [Creator_0001..1607]
                  </span>{" "}
                  strictly before cutoff
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <span className="w-3 h-3 border-r-2 border-b-2 border-[#8a8e99] rotate-45 md:-rotate-45" />
              </div>

              <div className="rounded-[18px] bg-[#f7f6f1] border border-[#e3e1d9] p-5 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b707c]">
                  Your Workspace
                </div>
                <div className="text-sm text-[#1d2130] leading-relaxed">
                  Verified plan + simulated INR tiers stored in MongoDB / JSON
                </div>
              </div>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-[#565b69]">
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#1f7548] shrink-0" aria-hidden="true" />
                <span>Deterministic anonymization across all 1,607 creators</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#1f7548] shrink-0" aria-hidden="true" />
                <span>Explicit simulation labels on INR rate cards</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#1f7548] shrink-0" aria-hidden="true" />
                <span>Works offline with automatic local JSON fallback</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 6: FAQ Accordion (Gridded Warm Paper) */}
      <section id="faq" className="arch-grid py-20 lg:py-28 px-5 md:px-10 lg:px-16">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4" data-reveal>
            <h2 className="font-display text-[clamp(38px,4.5vw,62px)] leading-[1.02] text-[#0c1229]">
              Questions, answered.
            </h2>
            <p className="text-[16px] text-[#565b69]">
              Everything behind the ML pipeline, calibration checks, and workspace storage.
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs font-mono-code">
              <span className="px-2.5 py-1 rounded-full bg-white border border-[#e3e1d9] text-[#1d2130]">
                0.599 Log-MAE
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white border border-[#e3e1d9] text-[#1f7548]">
                80.1% CQR Coverage
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white border border-[#e3e1d9] text-[#2446c7]">
                +305.8% Lift
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3" data-reveal style={{ "--d": 1 }}>
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group bg-white rounded-[18px] border border-[#e3e1d9] shadow-[var(--shadow-pop)] overflow-hidden"
              >
                <summary className="list-none flex items-center justify-between gap-4 px-6 py-4 min-h-[60px] cursor-pointer text-[15px] font-medium text-[#0c1229] select-none">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="faq-chevron w-4 h-4 text-[#565b69] shrink-0 transition-transform duration-200"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-[#565b69] border-t border-[#f7f6f1]">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: Bottom Deep Navy CTA + Footer */}
      <section className="relative bg-[#0c1229] text-white py-24 lg:py-32 px-5 md:px-10 lg:px-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(600px circle at 25% 30%, rgba(46, 85, 230, 0.35), transparent 65%), radial-gradient(500px circle at 80% 75%, rgba(46, 85, 230, 0.2), transparent 60%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-[1440px] text-center space-y-7" data-reveal>
          <h2 className="font-display text-[clamp(42px,5.8vw,88px)] leading-[0.98] text-white max-w-[14ch] mx-auto">
            Your next creator budget deserves proof.
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="btn-light px-7 h-[56px] rounded-[14px] text-[16px] font-medium cursor-pointer"
            >
              Open Campaign Co-Pilot
            </button>
            <button
              type="button"
              onClick={onOpenValidation}
              className="px-5 h-[56px] rounded-[14px] text-[15px] font-medium text-slate-200 hover:text-white border border-white/15 hover:border-white/30 transition-colors cursor-pointer"
            >
              View Validation Report →
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-[#f7f6f1] border-t border-[#e3e1d9] px-5 md:px-10 lg:px-16 py-7">
        <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-4 text-xs text-[#565b69]">
          <span>Spend It Right · ENCODE (UDGAM 27) × Live2.ai</span>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#story" className="hover:text-[#0c1229]">
              How it works
            </a>
            <a href="#features" className="hover:text-[#0c1229]">
              Capabilities
            </a>
            <a href="#architecture" className="hover:text-[#0c1229]">
              Architecture
            </a>
            <button
              type="button"
              onClick={onOpenValidation}
              className="hover:text-[#0c1229] cursor-pointer"
            >
              Validation
            </button>
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="font-medium text-[#2446c7] hover:underline cursor-pointer"
            >
              Open Co-Pilot
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
