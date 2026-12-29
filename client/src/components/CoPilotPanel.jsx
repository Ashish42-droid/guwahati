import React, { useEffect, useRef } from "react";
import { Send, RefreshCw, MessageSquare } from "lucide-react";
import { sanitizePlainText } from "../utils/format";

function HelperMark() {
  return (
    <span
      className="w-6 h-6 rounded-full shrink-0 bg-[#1a2448] border border-white/15 flex items-center justify-center mt-0.5"
      aria-hidden="true"
    >
      <svg width="13" height="13" viewBox="0 0 28 28" fill="none">
        <path
          d="M5.5 20.5C9.5 20.5 11 14 14 14C17 14 18 8.5 22.5 7.5"
          stroke="#7b96ff"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="22.5" cy="7.5" r="3" fill="#3dba7a" />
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
  const bottomRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    bottomRef.current?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }, [messages.length, updating]);

  return (
    <aside
      aria-label="Ask for changes conversation"
      className="xl:sticky xl:top-6 rounded-[20px] bg-[#0c1229] text-white border border-[#1c264a] shadow-[var(--shadow-float)] flex flex-col h-[520px] xl:h-[calc(100vh-3rem)] xl:max-h-[760px]"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
          <MessageSquare className="w-4 h-4 text-[#7b96ff]" aria-hidden="true" />
          <span>Ask for changes</span>
        </div>
        <span className="text-[11px] text-slate-300">
          {status === "approved" ? "Edits save new draft" : "Plain words"}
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
                    ? "bg-[#2446c7] text-white rounded-br-md shadow-sm"
                    : "bg-white/10 border border-white/10 text-slate-100 rounded-bl-md"
                }`}
              >
                {displayText}
              </div>
            </div>
          );
        })}

        {updating && (
          <div className="flex items-center gap-2 text-xs text-slate-300 pl-8">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#7b96ff]" aria-hidden="true" />
            <span>Updating your plan...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Chips + Input */}
      <div className="p-3.5 border-t border-white/10 space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {quickPushbacks.map((q) => (
            <button
              key={q}
              type="button"
              disabled={updating}
              onClick={() => onSendPushback(q)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/16 border border-white/12 text-slate-200 hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSendPushback();
          }}
          className="flex items-center gap-2 bg-white/8 border border-white/15 rounded-2xl pl-3.5 pr-1.5 py-1.5 focus-within:border-[#6684ff] transition-colors"
        >
          <label htmlFor="copilot-pushback-input" className="sr-only">
            Ask for changes or ask about a creator
          </label>
          <input
            id="copilot-pushback-input"
            type="text"
            value={pushbackInput}
            onChange={(e) => onChangePushback(e.target.value)}
            placeholder={`e.g. "${activeBudgetLabel}, tutorials only"`}
            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={updating || !pushbackInput.trim()}
            aria-busy={updating}
            aria-label="Send request"
            className="btn-primary p-2 rounded-xl disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </aside>
  );
}
