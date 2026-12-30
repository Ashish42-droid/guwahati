import React from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const FAQS = [
  {
    q: "Will this guarantee sales or orders?",
    a: "No tool can guarantee checkout sales. This planner estimates video reach and flags risky creators so you spend smarter. Product price, landing page clarity, and a trackable coupon code determine actual orders.",
  },
  {
    q: "Are the creator prices real quotes?",
    a: "No. Views, likes, comments, shares, followers, dates, and topics come from real short-form video history. Creator prices in INR are rough estimates based on follower size — always confirm actual quotes before booking.",
  },
  {
    q: "Why spread budget across smaller creators instead of one big name?",
    a: "In our real past-posts test with ₹10 lakh, spreading spend across 9 checked creators delivered ~4.1× more average views (and far steadier typical reach) than hiring the 2 biggest accounts.",
  },
  {
    q: "What if a creator is in a hot topic but looks risky?",
    a: "If a creator posts in a rising topic but has unusual likes, hit-or-miss views, or heavy paid-ad saturation, we hold them back and explain why. You can still ask about them or swap them back in.",
  },
  {
    q: "How do I change a plan once it is built?",
    a: "Type plain instructions like 'Cut to ₹6,00,000', 'Tutorials only', 'Smaller creators', or 'Why not Sia Luthra?'. Every change saves a new version (v1, v2, and so on) so you can compare anytime.",
  },
  {
    q: "How do I track results after booking?",
    a: "Download your spreadsheet or copy the outreach checklist. Confirm real rates and last-5-post screenshots, give each creator a unique discount code or link, and start with 1 test video first.",
  },
];

export default function ProofAndArchitecture({ onOpenWorkspace, onOpenValidation }) {
  const { isLight } = useTheme();
  return (
    <>
      {/* SECTION 3: Statement Callout (original royal cobalt in Light Mode) */}
      <section
        data-original-blue-band="true"
        className="relative overflow-hidden bg-gradient-to-br from-[#062334] via-[#09384f] to-[#071828] border-b border-[#38bdf8]/20 text-white py-20 lg:py-28 px-5 md:px-10 lg:px-16"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isLight
              ? "radial-gradient(640px circle at 18% 20%, rgba(255, 255, 255, 0.14), transparent 60%), radial-gradient(500px circle at 88% 78%, rgba(12, 18, 41, 0.20), transparent 58%)"
              : "radial-gradient(640px circle at 18% 20%, rgba(34, 211, 238, 0.22), transparent 60%), radial-gradient(500px circle at 88% 78%, rgba(245, 176, 65, 0.14), transparent 58%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5" data-reveal>
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#7dd3fc]">
              // Tested on past posts · ₹10,00,000 budget
            </span>
            <h2 className="font-display font-semibold text-[clamp(38px,5.6vw,80px)] leading-[0.98] text-[#f1f6fc]">
              Biggest follower count does not mean most views.
            </h2>
            <p className="text-[17px] leading-[1.6] text-[#cfe3f2] max-w-[46ch]">
              We tested a ₹10 lakh budget on 57,427 real unseen posts. Picking the 2 biggest
              accounts spent ₹10 lakh for 3.7 lakh combined average views. Spreading that same budget
              across 9 checked creators brought <strong className="text-[#34d399]">15 lakh combined average views</strong> —
              about <strong className="text-[#7dd3fc]">4.1× more average views</strong>.
            </p>
          </div>

          <div className="lg:col-span-5" data-reveal style={{ "--d": 1 }}>
            <div className="hud-corners rounded-[20px] bg-[#070e16]/88 backdrop-blur-xl border border-[#38bdf8]/30 p-6 shadow-[var(--shadow-float)] space-y-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <div className="text-xs text-[#93a7be]">Real Oct–Nov posts test</div>
                  <div className="font-display font-semibold text-3xl text-[#f1f6fc] tabular-nums">
                    ₹10,00,000
                  </div>
                </div>
                <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-full bg-[#34d399]/16 text-[#34d399] border border-[#34d399]/30">
                  ~4.1× avg views
                </span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#f1f6fc]">
                      Your creator list (9 creators)
                    </span>
                    <span className="font-mono-code font-semibold text-[#38bdf8] tabular-nums">
                      1.50M views
                    </span>
                  </div>
                  <div className="flex gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((d) => (
                      <span key={d} className="h-2 flex-1 rounded-full bg-gradient-to-r from-[#0ea5e9] to-[#22d3ee]" />
                    ))}
                  </div>
                  <div className="text-xs text-[#93a7be] tabular-nums">
                    787k typical views total · ₹9,99,000 est. spend
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#93a7be]">
                      Biggest accounts only (2 creators)
                    </span>
                    <span className="font-mono-code font-medium text-[#93a7be] tabular-nums">
                      371k views
                    </span>
                  </div>
                  <div className="flex gap-1.5" aria-hidden="true">
                    <span className="h-2 flex-1 rounded-full bg-[#6e839b]" />
                    <span className="h-2 flex-1 rounded-full bg-white/10" />
                    <span className="h-2 flex-1 rounded-full bg-white/10" />
                    <span className="h-2 flex-1 rounded-full bg-white/10" />
                  </div>
                  <div className="text-xs text-[#6e839b] tabular-nums">
                    22k typical views total · ₹10,00,000 est. spend
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#93a7be]">80.1% of single posts landed in range</span>
                <button
                  type="button"
                  onClick={onOpenValidation}
                  className="font-medium text-[#38bdf8] hover:text-[#7dd3fc] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Why trust this? <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: How It Stays Honest (Optical Grid) */}
      <section id="architecture" className="scroll-mt-24 arch-grid py-20 lg:py-28 px-5 md:px-10 lg:px-16 border-b border-[#38bdf8]/12">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6" data-reveal>
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
              // Built for clarity
            </span>
            <h2 className="font-display font-semibold text-[clamp(34px,4.2vw,58px)] leading-[1.03] text-[#f1f6fc]">
              Honest numbers. No guessing games.
            </h2>

            <div className="space-y-4 text-[15px] leading-relaxed text-[#93a7be]">
              <p>
                <strong className="text-[#f1f6fc]">For view estimates:</strong> We study each
                creator&apos;s past posts using only information known before going live, then show
                a low, typical, and high estimate for the first 7 days.
              </p>
              <p>
                <strong className="text-[#f1f6fc]">For picks and warnings:</strong> Clear rules
                decide who passes our safety check and who gets skipped. Chat replies never make up
                view numbers.
              </p>
              <p>
                <strong className="text-[#f1f6fc]">On your screen:</strong> Estimated prices in
                INR stay clearly marked so you always confirm real quotes before paying anyone.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenValidation}
              className="text-sm font-medium text-[#38bdf8] hover:text-[#7dd3fc] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              See full accuracy checks
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Glowing Holographic 4-Layer Stack Diagram */}
          <div className="lg:col-span-7 flex justify-center" data-reveal style={{ "--d": 1 }}>
            <svg
              viewBox="0 0 640 480"
              className="w-full max-w-[600px] h-auto"
              role="img"
              aria-label="How Spend It Right works in four layers"
            >
              {/* Layer 4 */}
              <g transform="translate(50, 356)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill={isLight ? "#ffffff" : "rgba(16, 25, 38, 0.9)"}
                  stroke={isLight ? "#c8c5b9" : "rgba(148, 198, 228, 0.28)"}
                  strokeWidth="1.5"
                />
                <text x="270" y="49" textAnchor="middle" fill={isLight ? "#1d2130" : "#dce6f2"} fontSize="14.5" fontWeight="600">
                  199,000 real video posts
                </text>
                <text x="270" y="67" textAnchor="middle" fill={isLight ? "#565b69" : "#8fa3ba"} fontSize="11.5">
                  Views in the first 7 days, past history only
                </text>
              </g>
              {/* Layer 3 */}
              <g transform="translate(50, 244)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill={isLight ? "#f7f6f1" : "rgba(14, 34, 50, 0.88)"}
                  stroke={isLight ? "#c8c5b9" : "rgba(56, 189, 248, 0.36)"}
                  strokeWidth="1.5"
                />
                <text x="270" y="49" textAnchor="middle" fill={isLight ? "#1d2130" : "#e0f2fe"} fontSize="14.5" fontWeight="600">
                  3 scoring checks
                </text>
                <text x="270" y="67" textAnchor="middle" fill={isLight ? "#565b69" : "#93c5fd"} fontSize="11.5">
                  Trending topics · View range · Safety check
                </text>
              </g>
              {/* Layer 2 */}
              <g transform="translate(50, 132)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill={isLight ? "#e9edfb" : "rgba(14, 165, 233, 0.16)"}
                  stroke={isLight ? "#2446c7" : "#22d3ee"}
                  strokeWidth="2.2"
                />
                <text x="270" y="49" textAnchor="middle" fill={isLight ? "#2446c7" : "#7dd3fc"} fontSize="14.5" fontWeight="700">
                  Budget & trade-off splitter
                </text>
                <text x="270" y="67" textAnchor="middle" fill={isLight ? "#1b379f" : "#bae6fd"} fontSize="11.5">
                  Balances reach, consistency, and your pushbacks
                </text>
              </g>
              {/* Layer 1 */}
              <g transform="translate(50, 20)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill={isLight ? "#0c1229" : "rgba(245, 176, 65, 0.14)"}
                  stroke={isLight ? "#0c1229" : "#f5b041"}
                  strokeWidth="1.8"
                />
                <text x="270" y="49" textAnchor="middle" fill={isLight ? "#ffffff" : "#fef3c7"} fontSize="14.5" fontWeight="600">
                  Your 3-column command deck
                </text>
                <text x="270" y="67" textAnchor="middle" fill={isLight ? "#cbd5e1" : "#fde68a"} fontSize="11.5">
                  Plain-English plan, chat helper, CSV & checklist
                </text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* SECTION 5: Privacy Flow */}
      <section id="privacy" className="scroll-mt-24 bg-[#090f16] py-20 lg:py-28 px-5 md:px-10 lg:px-16 border-b border-[#38bdf8]/12">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-4" data-reveal>
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#34d399]">
              // Privacy first
            </span>
            <h2 className="font-display font-semibold text-[clamp(34px,4.2vw,58px)] leading-[1.03] text-[#f1f6fc]">
              Real numbers. No personal details.
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#93a7be] max-w-[40ch]">
              Real usernames, video links, and captions are removed before scoring. You only see
              past performance patterns and anonymized Creator_XXXX IDs.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-8" data-reveal style={{ "--d": 1 }}>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-4 items-center">
              <div className="paper-card p-5 space-y-2">
                <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-[#8fa3ba]">
                  01 · Post history
                </div>
                <div className="text-sm text-[#dce6f2] leading-relaxed">
                  First-7-day views & earlier followers. Real names{" "}
                  <span className="px-1.5 py-0.5 rounded bg-[#f5b041]/15 text-[#fcd34d] font-mono-code text-xs">
                    removed
                  </span>
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <span className="w-3 h-3 border-r-2 border-b-2 border-[#38bdf8]/60 rotate-45 md:-rotate-45" />
              </div>

              <div
                data-original-privacy-card="true"
                className="rounded-[18px] bg-gradient-to-br from-[#0c2334] to-[#0a1522] border border-[#38bdf8]/35 p-5 space-y-2 shadow-[var(--shadow-card)]"
              >
                <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-[#7dd3fc]">
                  02 · Our checks
                </div>
                <div className="text-sm text-[#e0f2fe] leading-relaxed">
                  Evaluates{" "}
                  <span className="px-1.5 py-0.5 rounded bg-[#38bdf8]/20 text-[#bae6fd] font-mono-code text-xs">
                    1,607 unnamed profiles
                  </span>{" "}
                  on past data.
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <span className="w-3 h-3 border-r-2 border-b-2 border-[#38bdf8]/60 rotate-45 md:-rotate-45" />
              </div>

              <div className="paper-card p-5 space-y-2">
                <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-[#8fa3ba]">
                  03 · Your screen
                </div>
                <div className="text-sm text-[#dce6f2] leading-relaxed">
                  Clear shortlist, cost per 1k views, and outreach checklist.
                </div>
              </div>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-[#93a7be]">
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#34d399] shrink-0" aria-hidden="true" />
                <span>Real handles hidden across all 1,607 profiles</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#f5b041] shrink-0" aria-hidden="true" />
                <span>INR pricing marked as estimated, not live quotes</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#38bdf8] shrink-0" aria-hidden="true" />
                <span>Zero hype or guaranteed-sales claims</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 6: FAQ Accordion */}
      <section id="faq" className="scroll-mt-24 arch-grid py-20 lg:py-28 px-5 md:px-10 lg:px-16">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4" data-reveal>
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#38bdf8]">
              // FAQ
            </span>
            <h2 className="font-display font-semibold text-[clamp(34px,4.2vw,58px)] leading-[1.03] text-[#f1f6fc]">
              Common questions
            </h2>
            <p className="text-[16px] text-[#93a7be]">
              What to expect for your budget, real quotes, and tracking actual sales.
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs font-mono-code">
              <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/12 text-[#dce6f2]">
                57,427 unseen tests
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#34d399]/12 border border-[#34d399]/25 text-[#34d399]">
                80.1% in range
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#38bdf8]/12 border border-[#38bdf8]/25 text-[#7dd3fc]">
                ~4.1× avg views
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3" data-reveal style={{ "--d": 1 }}>
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group paper-card overflow-hidden transition-colors hover:border-[#38bdf8]/35"
              >
                <summary className="list-none flex items-center justify-between gap-4 px-6 py-4 min-h-[60px] cursor-pointer text-[15px] font-medium text-[#f1f6fc] select-none">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="faq-chevron w-4 h-4 text-[#38bdf8] shrink-0 transition-transform duration-200"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-6 pb-5 pt-2 text-sm leading-relaxed text-[#93a7be] border-t border-white/8">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: Bottom Cinematic CTA + Footer */}
      <section
        data-original-footer-cta="true"
        className="relative bg-[#05080d] border-t border-[#38bdf8]/15 text-white py-24 lg:py-32 px-5 md:px-10 lg:px-16 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(620px circle at 25% 30%, rgba(14, 165, 233, 0.22), transparent 62%), radial-gradient(500px circle at 80% 75%, rgba(245, 176, 65, 0.12), transparent 60%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-[1440px] text-center space-y-7" data-reveal>
          <h2 className="font-display font-semibold text-[clamp(38px,5.4vw,78px)] leading-[1.0] text-[#f1f6fc] max-w-[15ch] mx-auto">
            Check your creator plan before you spend.
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="btn-primary px-7 h-[54px] rounded-[14px] text-[15.5px] cursor-pointer"
            >
              Create my plan
            </button>
            <button
              type="button"
              onClick={onOpenValidation}
              className="btn-secondary px-6 h-[54px] rounded-[14px] text-[15px] font-medium cursor-pointer"
            >
              Why trust this?
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-[#070b0f] border-t border-white/8 px-5 md:px-10 lg:px-16 py-7">
        <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-4 text-xs text-[#6e839b]">
          <span>Spend It Right · Built for online sellers</span>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#story" className="hover:text-[#38bdf8]">How it works</a>
            <a href="#features" className="hover:text-[#38bdf8]">Checks</a>
            <a href="#architecture" className="hover:text-[#38bdf8]">Honesty</a>
            <button type="button" onClick={onOpenValidation} className="hover:text-[#38bdf8] cursor-pointer">
              Why trust this?
            </button>
            <button type="button" onClick={onOpenWorkspace} className="font-medium text-[#38bdf8] hover:underline cursor-pointer">
              Create a plan
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
