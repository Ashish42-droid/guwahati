import React from "react";
import { ArrowRight, RefreshCw, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";

const BUDGET_CHIPS = [
  { label: "₹1 lakh", text: "₹1 lakh" },
  { label: "₹3 lakh", text: "₹3 lakh" },
  { label: "₹6 lakh", text: "₹6 lakh" },
  { label: "₹10 lakh", text: "₹10 lakh" },
];

const PRODUCT_CHIPS = [
  { label: "Sunscreen", goal: "We are launching a sunscreen for college students and have " },
  { label: "Skincare", goal: "We sell an affordable skincare routine for young adults and have " },
  { label: "Fitness drink", goal: "We want to promote a fitness recovery drink with gym creators for " },
  { label: "Gadget / tech", goal: "We are launching a new tech gadget for students and creators with " },
  { label: "Food / snacks", goal: "We sell healthy ready-to-eat snacks for busy professionals with " },
];

export default function GoalComposer({ goalInput, onChangeGoal, examples, creating, onCreate }) {
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && goalInput.trim() && !creating) {
      e.preventDefault();
      onCreate();
    }
  };

  function applyBudgetChip(budgetText) {
    const cleaned = goalInput
      .replace(/₹\s*[\d,]+(?:\.\d+)?(?:\s*(?:crores?|crs?|lakh|lac|l|k))?/gi, budgetText)
      .replace(/\b\d+(?:\.\d+)?\s*(?:crores?|crs?|lakh|lac)\b/gi, budgetText);
    if (cleaned !== goalInput) {
      onChangeGoal(cleaned);
    } else {
      const trimmed = goalInput.trim().replace(/\.$/, "");
      onChangeGoal(trimmed ? `${trimmed} with a budget of ${budgetText}.` : `Promoting my product with a budget of ${budgetText}.`);
    }
  }

  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-14 space-y-7">
      <div className="space-y-3.5">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#38bdf8]/14 border border-[#38bdf8]/25 text-[#7dd3fc]">
            <Sparkles className="w-3 h-3" aria-hidden="true" /> Built for online sellers
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#34d399]/14 border border-[#34d399]/25 text-[#6ee7b7]">
            <ShieldCheck className="w-3 h-3" aria-hidden="true" /> Flags risky creators
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/6 border border-white/12 text-[#a8bdd4]">
            <TrendingUp className="w-3 h-3 text-[#f5b041]" aria-hidden="true" /> Compares cost vs. reach
          </span>
        </div>

        <h1 className="font-display font-semibold text-[clamp(34px,4.4vw,50px)] leading-[1.03] text-[#f1f6fc]">
          Find creators worth paying for your product.
        </h1>
        <p className="text-[15px] text-[#93a7be] leading-relaxed">
          Describe what you sell, who buys it, and how much you want to spend. We build a clear
          spending plan showing likely views, cost per 1,000 views, and which accounts to skip.
        </p>
      </div>

      <div className="paper-card hud-corners p-5 sm:p-6 space-y-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-code text-[10.5px] uppercase tracking-wider text-[#6e839b] mr-1">
              Quick start:
            </span>
            {PRODUCT_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => onChangeGoal(`${chip.goal}₹5 lakh.`)}
                className="text-xs px-2.5 py-1 rounded-full bg-white/5 hover:bg-[#38bdf8]/15 hover:text-[#7dd3fc] border border-white/12 hover:border-[#38bdf8]/35 text-[#dce6f2] transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-code text-[10.5px] uppercase tracking-wider text-[#6e839b] mr-1">
              Budget:
            </span>
            {BUDGET_CHIPS.map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => applyBudgetChip(b.text)}
                className="text-xs px-2.5 py-1 rounded-full bg-[#070d15] hover:bg-[#f5b041]/14 border border-white/12 hover:border-[#f5b041]/40 text-[#a8bdd4] hover:text-[#fde68a] transition-colors cursor-pointer tabular-nums"
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="campaign-goal-input"
            className="block font-mono-code text-[10.5px] font-medium uppercase tracking-wider text-[#8fa3ba]"
          >
            Your product and budget
          </label>
          <textarea
            id="campaign-goal-input"
            rows={3}
            value={goalInput}
            onChange={(e) => onChangeGoal(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Example: Launching a sunscreen for college students with ₹10 lakh"
            className="w-full bg-[#060b12] border border-white/12 rounded-xl p-3.5 text-sm text-[#f1f6fc] placeholder:text-[#6e839b] focus:border-[#38bdf8] resize-none transition-colors"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#6e839b] mr-1">Examples:</span>
            {examples.map((ex) => (
              <button
                key={ex.label}
                type="button"
                disabled={creating}
                onClick={() => {
                  onChangeGoal(ex.goal);
                  onCreate(ex.goal);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#dce6f2] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {ex.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={creating || !goalInput.trim()}
            aria-busy={creating}
            onClick={() => onCreate()}
            className="btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] text-xs cursor-pointer shrink-0 disabled:opacity-50"
          >
            {creating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Building your plan...</span>
              </>
            ) : (
              <>
                <span>Create my plan</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      <p className="text-center text-xs text-[#6e839b]">
        Powered by real short-form video creator data (anonymized). Prices shown are estimates until you confirm actual quotes.
      </p>
    </div>
  );
}
