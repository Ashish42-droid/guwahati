import React from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Where do the creator numbers come from?",
    a: "We use 199,000 real TikTok posts from 1,607 creators in a public dataset (lingbow/tiktok-video-engagement-200k). Each post uses real views from the first 7 days and follower counts from before the post went up.",
  },
  {
    q: "Are the creator prices real quotes?",
    a: "No. Views, likes, comments, shares, followers, dates, and topics are real. Creator prices in INR and budgets are estimated from follower size, not real quotes, and we mark them as estimated everywhere.",
  },
  {
    q: "How do you test without cheating?",
    a: "We taught the tool using 141,573 posts before Oct 1, 2024, then tested it on 57,427 newer posts it had never seen. Each guess only looks at older posts and follower counts from the day before.",
  },
  {
    q: "What if a creator is in a hot topic but looks risky?",
    a: "If a creator posts in a rising topic but has odd likes, views that swing a lot from post to post, or posts lots of ads, we lower their trust score and leave them out. We show you why, and you can still add them back if you want.",
  },
  {
    q: "How do I ask for changes?",
    a: "Type what you want in plain words, like 'Cut to ₹6,00,000', 'Focus on tutorials', 'Remove Dev Nair', or 'Why not Sia Luthra?'. Each change saves a new version (v1, v2, and so on).",
  },
  {
    q: "Do I need a database installed to run this on my computer?",
    a: "No. If MongoDB is not running, the app saves your plans in a local file (data/campaigns_db.json) automatically.",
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
              Test on past posts, ₹10,00,000 budget
            </span>
            <h2 className="font-display text-[clamp(44px,6.2vw,92px)] leading-[0.96] text-white">
              Biggest follower count does not mean most views.
            </h2>
            <p className="text-[17px] leading-[1.6] text-indigo-100/90 max-w-[44ch]">
              We tested a ₹10 lakh budget on 57,427 real Oct to Nov posts. Picking the 2 biggest
              accounts spent ₹10 lakh for 370,514 combined average views. Spreading that same budget
              across 9 checked creators brought <strong>1,503,714 combined average views in the first 7 days</strong>.
              That is <strong>305.8% more average views</strong>.
            </p>
          </div>

          <div className="lg:col-span-5" data-reveal style={{ "--d": 1 }}>
            <div className="bg-white text-[#1d2130] rounded-[18px] p-6 shadow-[var(--shadow-float)] space-y-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#e3e1d9] pb-4">
                <div>
                  <div className="text-xs text-[#565b69]">Real Oct to Nov posts test</div>
                  <div className="font-display text-3xl text-[#0c1229]">₹10,00,000</div>
                </div>
                <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-full bg-[#e4f1e8] text-[#1f7548]">
                  +305.8% more avg views
                </span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#0c1229]">
                      Your creator list (9 creators)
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
                    786,849 combined typical views, ₹9,99,000 est. spend
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#565b69]">
                      Picking the biggest accounts (2 creators)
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
                    21,846 combined typical views, ₹10,00,000 est. spend
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#e3e1d9] flex items-center justify-between text-xs">
                <span className="text-[#565b69]">In our tests, 80.1% of single posts landed in their range</span>
                <button
                  type="button"
                  onClick={onOpenValidation}
                  className="font-medium text-[#2446c7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  How accurate is this? <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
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
              Honest numbers. No guessing games.
            </h2>

            <div className="space-y-4 text-[15px] leading-relaxed text-[#565b69]">
              <p>
                <strong className="text-[#0c1229]">For view estimates:</strong> We study each
                creator&apos;s past posts and 28 details known before a post goes live, then give
                you a low, typical, and high estimate for the first 7 days.
              </p>
              <p>
                <strong className="text-[#0c1229]">For picks and warnings:</strong> Clear rules
                decide who passes Creator check and who gets left out. Chat replies never make up
                view numbers.
              </p>
              <p>
                <strong className="text-[#0c1229]">On your screen:</strong> Estimated prices in
                INR are clearly labeled as not real quotes, right next to real past views and
                honest warnings.
              </p>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-sm font-medium">
              <button
                type="button"
                onClick={onOpenValidation}
                className="text-[#2446c7] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                How accurate is this?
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
              aria-label="How Spend It Right works in four steps: your brief, our rules and checks, three scoring tools, and 199,000 real TikTok posts"
            >
              {/* Layer 4 (Bottom): 199k Real Day-7 Posts */}
              <g transform="translate(50, 356)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill="#ffffff"
                  stroke="#c8c5b9"
                  strokeWidth="1.5"
                />
                <text x="270" y="49" textAnchor="middle" fill="#1d2130" fontSize="14.5" fontWeight="600">
                  199,000 real TikTok posts
                </text>
                <text x="270" y="67" textAnchor="middle" fill="#565b69" fontSize="11.5">
                  Views in the first 7 days, using only older info
                </text>
              </g>

              {/* Layer 3: 3 Specialist ML Models */}
              <g transform="translate(50, 244)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill="#f7f6f1"
                  stroke="#c8c5b9"
                  strokeWidth="1.5"
                />
                <text x="270" y="49" textAnchor="middle" fill="#1d2130" fontSize="14.5" fontWeight="600">
                  3 scoring checks
                </text>
                <text x="270" y="67" textAnchor="middle" fill="#565b69" fontSize="11.5">
                  Trending topics, View range, Creator check
                </text>
              </g>

              {/* Layer 2 (Highlighted Accent): Coordinator & Conflict Settlement */}
              <g transform="translate(50, 132)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill="#e9edfb"
                  stroke="#2446c7"
                  strokeWidth="2.2"
                />
                <text x="270" y="49" textAnchor="middle" fill="#2446c7" fontSize="14.5" fontWeight="700">
                  Rules and budget splitter
                </text>
                <text x="270" y="67" textAnchor="middle" fill="#1b379f" fontSize="11.5">
                  Trust score checks and your changes
                </text>
              </g>

              {/* Layer 1 (Top): Plain-Language Manager UI */}
              <g transform="translate(50, 20)">
                <polygon
                  points="270,0 540,54 270,108 0,54"
                  fill="#0c1229"
                  stroke="#0c1229"
                  strokeWidth="1.5"
                />
                <text x="270" y="49" textAnchor="middle" fill="#ffffff" fontSize="14.5" fontWeight="600">
                  Your planning screen
                </text>
                <text x="270" y="67" textAnchor="middle" fill="#cbd5e1" fontSize="11.5">
                  Brief, likely ranges, CSV download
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
              Real numbers. No personal details.
            </h2>
            <p className="text-[16px] leading-[1.6] text-[#565b69] max-w-[38ch]">
              We remove real usernames, video links, and captions before the tool sees them. You
              only see past view patterns and made-up display names.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-8" data-reveal style={{ "--d": 1 }}>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-4 items-center">
              <div className="rounded-[18px] bg-[#f7f6f1] border border-[#e3e1d9] p-5 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b707c]">
                  Public post data
                </div>
                <div className="text-sm text-[#1d2130] leading-relaxed">
                  First-7-day views and earlier follower counts. Real names{" "}
                  <span className="px-1.5 py-0.5 rounded bg-[#f7ecda] text-[#94570a] font-mono-code text-xs">
                    removed
                  </span>
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <span className="w-3 h-3 border-r-2 border-b-2 border-[#8a8e99] rotate-45 md:-rotate-45" />
              </div>

              <div className="rounded-[18px] bg-[#0c1229] text-white p-5 space-y-2 shadow-[var(--shadow-card)]">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Our checks
                </div>
                <div className="text-sm text-slate-200 leading-relaxed">
                  Scores{" "}
                  <span className="px-1.5 py-0.5 rounded bg-[#6684ff]/25 text-[#c9d4ff] font-mono-code text-xs">
                    1,607 unnamed creator profiles
                  </span>{" "}
                  using only past posts.
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <span className="w-3 h-3 border-r-2 border-b-2 border-[#8a8e99] rotate-45 md:-rotate-45" />
              </div>

              <div className="rounded-[18px] bg-[#f7f6f1] border border-[#e3e1d9] p-5 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b707c]">
                  Your screen
                </div>
                <div className="text-sm text-[#1d2130] leading-relaxed">
                  Your creator list and estimated prices (not real quotes), saved locally.
                </div>
              </div>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-[#565b69]">
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#1f7548] shrink-0" aria-hidden="true" />
                <span>Real account names hidden for all 1,607 creators</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#1f7548] shrink-0" aria-hidden="true" />
                <span>Every INR price is labeled as estimated, not a real quote</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2.5 w-4 h-0.5 bg-[#1f7548] shrink-0" aria-hidden="true" />
                <span>Works on your computer without a separate database</span>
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
              Common questions
            </h2>
            <p className="text-[16px] text-[#565b69]">
              Where the numbers come from, how we test them, and how your plans are saved.
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs font-mono-code">
              <span className="px-2.5 py-1 rounded-full bg-white border border-[#e3e1d9] text-[#1d2130]">
                Tested on 57,427 posts
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white border border-[#e3e1d9] text-[#1f7548]">
                80.1% single posts in range
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white border border-[#e3e1d9] text-[#2446c7]">
                +305.8% more avg views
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
            Check your creator plan before you spend.
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="btn-light px-7 h-[56px] rounded-[14px] text-[16px] font-medium cursor-pointer"
            >
              Create my plan
            </button>
            <button
              type="button"
              onClick={onOpenValidation}
              className="px-5 h-[56px] rounded-[14px] text-[15px] font-medium text-slate-200 hover:text-white border border-white/15 hover:border-white/30 transition-colors cursor-pointer"
            >
              How accurate is this?
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-[#f7f6f1] border-t border-[#e3e1d9] px-5 md:px-10 lg:px-16 py-7">
        <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-4 text-xs text-[#565b69]">
          <span>Spend It Right, ENCODE (UDGAM 27) × Live2.ai</span>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#story" className="hover:text-[#0c1229]">
              How it works
            </a>
            <a href="#features" className="hover:text-[#0c1229]">
              What it checks
            </a>
            <a href="#architecture" className="hover:text-[#0c1229]">
              How it stays honest
            </a>
            <button
              type="button"
              onClick={onOpenValidation}
              className="hover:text-[#0c1229] cursor-pointer"
            >
              How accurate is this?
            </button>
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="font-medium text-[#2446c7] hover:underline cursor-pointer"
            >
              Create a plan
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
