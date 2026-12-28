import React from "react";
import { ArrowRight, RefreshCw, ShieldCheck, Activity, Sparkles } from "lucide-react";

export default function GoalComposer({ goalInput, onChangeGoal, examples, creating, onCreate }) {
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && goalInput.trim() && !creating) {
      e.preventDefault();
      onCreate();
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-14 space-y-7">
      <div className="space-y-3.5">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#e9edfb] text-[#2446c7]">
            <Sparkles className="w-3 h-3" aria-hidden="true" /> Causal ML Co-Pilot
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#e4f1e8] text-[#1f7548]">
            <ShieldCheck className="w-3 h-3" aria-hidden="true" /> 80% Calibrated CQR
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-[#e3e1d9] text-[#565b69]">
            <Activity className="w-3 h-3 text-[#2446c7]" aria-hidden="true" /> 199k Day-7 Posts
          </span>
        </div>

        <h1 className="font-display text-[clamp(36px,4.5vw,52px)] leading-[1.02] text-[#0c1229]">
          Plan your creator campaign.
        </h1>
        <p className="text-[15px] text-[#565b69] leading-relaxed">
          Describe your product, audience, and INR budget in plain English. Your co-pilot scores
          1,607 creators and surfaces verified picks with calibrated 80% reach intervals.
        </p>
      </div>

      <div className="bg-white rounded-[18px] border border-[#e3e1d9] p-5 space-y-4 shadow-[var(--shadow-float)]">
        <div className="space-y-2">
          <label
            htmlFor="campaign-goal-input"
            className="block text-xs font-semibold uppercase tracking-wider text-[#6b707c]"
          >
            Campaign brief &amp; budget
          </label>
          <textarea
            id="campaign-goal-input"
            rows={3}
            value={goalInput}
            onChange={(e) => onChangeGoal(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g., Launching a sunscreen for college students with ₹10 lakh..."
            className="w-full bg-[#f7f6f1] border border-[#e3e1d9] rounded-xl p-3.5 text-sm text-[#1d2130] placeholder:text-[#6b707c] focus:border-[#2446c7] resize-none transition-colors"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#6b707c] mr-1">Try:</span>
            {examples.map((ex) => (
              <button
                key={ex.label}
                type="button"
                disabled={creating}
                onClick={() => {
                  onChangeGoal(ex.goal);
                  onCreate(ex.goal);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[#f7f6f1] hover:bg-[#eeede6] border border-[#e3e1d9] text-[#1d2130] disabled:opacity-50 transition-colors cursor-pointer"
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
            className="btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] text-xs font-medium cursor-pointer shrink-0 disabled:opacity-50"
          >
            {creating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Planning...</span>
              </>
            ) : (
              <>
                <span>Build Plan</span>
                <kbd className="hidden sm:inline-block font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-white/20">
                  Ctrl ↵
                </kbd>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
