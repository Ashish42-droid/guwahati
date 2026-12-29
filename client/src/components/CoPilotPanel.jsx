import React, { useEffect, useRef } from "react";
import { Lock, Send, RefreshCw, MessageSquare } from "lucide-react";
import { sanitizePlainText } from "../utils/format";

function HelperMark() {
  return (
    <span
      className="w-6 h-6 rounded-full shrink-0 bg-[#0d1926] border border-[#38bdf8]/40 flex items-center justify-center mt-0.5"
      aria-hidden="true"
    >
      <svg width="13" height="13" viewBox="0 0 28 28" fill="none">
        <path
          d="M5.5 20.5C9.5 20.5 11 14 14 14C17 14 18 8.5 22.5 7.5"
          stroke="#22d3ee"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="22.5" cy="7.5" r="3" fill="#f5b041" />
      </svg>
    </span>
  );
}

export default function CoPilotPanel({
  messages = [],
  quickPushbacks = [],
  pushbackInput,
  onChangePushback,
  onSendPushback,
  updating,
  status,
  activeBudgetLabel = "₹6 lakh",
}) {
  const isLocked = status === "approved";
  const bottomRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    bottomRef.current?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }, [messages.length, updating]);

  return (
    <aside
      data-original-navy="true"
      aria-label="Ask for changes conversation"
      className="xl:sticky xl:top-6 hud-corners rounded-[20px] bg-[#060c14]/94 backdrop-blur-xl text-white border border-[#38bdf8]/24 shadow-[var(--shadow-float)] flex flex-col h-[520px] xl:h-[calc(100vh-3rem)] xl:max-h-[760px]"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-[#09121e]/75 rounded-t-[20px]">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-[#f1f6fc]">
          <MessageSquare className="w-4 h-4 text-[#22d3ee]" aria-hidden="true" />
          <span>Ask for changes</span>
        </div>
        <span className="font-mono-code text-[10.5px] text-[#7dd3fc]/85 inline-flex items-center gap-1">
          {isLocked ? (
            <>
              <Lock className="w-3 h-3 text-[#34d399]" aria-hidden="true" />
              <span className="text-[#34d399]">locked</span>
            </>
          ) : (
            "plain words"
          )}
        </span>
      </div>

      {/* Messages */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation history"
        className="flex-1 overflow-y-auto p-4 space-y-3"
      >
        {messages.map((m, idx) => {
          const isManager = m.role === "manager";
          const displayText = isManager ? m.text : sanitizePlainText(m.text);
          return (
            <div
              key={`${m.role}-${idx}`}
              className={`flex gap-2 ${isManager ? "justify-end" : "justify-start items-start"}`}
            >
              {!isManager && <HelperMark />}
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                  isManager
                    ? "bg-gradient-to-br from-[#0284c7] to-[#0ea5e9] text-white font-medium rounded-br-md shadow-[0_6px_18px_-8px_rgba(14,165,233,0.6)]"
                    : "bg-white/6 border border-white/10 text-[#dce6f2] rounded-bl-md"
                }`}
              >
                {displayText}
              </div>
            </div>
          );
        })}

        {updating && (
          <div className="flex items-center gap-2 text-xs text-[#7dd3fc] pl-8">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            <span>Updating your plan...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Chips + Input */}
      <div className="p-3.5 border-t border-white/10 space-y-2.5 bg-[#09121e]/55 rounded-b-[20px]">
        {isLocked && (
          <div className="flex items-center gap-2 rounded-xl bg-[#34d399]/10 border border-[#34d399]/24 px-3 py-2 text-[11px] text-[#6ee7b7]">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Plan Approved &amp; Locked — duplicate as a new draft to edit.</span>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {quickPushbacks.map((q) => (
            <button
              key={q}
              type="button"
              disabled={updating || isLocked}
              title={isLocked ? "Plan Approved & Locked" : undefined}
              onClick={() => onSendPushback(q)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-white/6 hover:bg-[#38bdf8]/16 border border-white/12 hover:border-[#38bdf8]/40 text-[#cfe3f2] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white/6 disabled:hover:border-white/12 disabled:hover:text-[#cfe3f2] transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isLocked || updating || !pushbackInput.trim()) return;
            onSendPushback();
          }}
          className={`flex items-center gap-2 bg-[#04080e] border border-white/14 rounded-2xl pl-3.5 pr-1.5 py-1.5 transition-colors ${
            isLocked ? "opacity-60 cursor-not-allowed" : "focus-within:border-[#38bdf8]/65"
          }`}
        >
          <label htmlFor="copilot-pushback-input" className="sr-only">
            Ask for changes or ask about a creator
          </label>
          <input
            id="copilot-pushback-input"
            type="text"
            value={pushbackInput}
            disabled={updating || isLocked}
            onChange={(e) => onChangePushback(e.target.value)}
            placeholder={
              isLocked
                ? "Plan approved & locked"
                : `e.g. "${activeBudgetLabel}, tutorials only"`
            }
            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#f1f6fc] placeholder:text-[#6e839b] focus:outline-none disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={updating || isLocked || !pushbackInput.trim()}
            title={isLocked ? "Plan Approved & Locked" : "Send request"}
            aria-busy={updating}
            aria-label="Send request"
            className="btn-primary p-2 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </aside>
  );
}
