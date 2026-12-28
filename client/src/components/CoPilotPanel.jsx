import React, { useEffect, useRef } from "react";
import { Send, RefreshCw, MessageSquare } from "lucide-react";

export default function CoPilotPanel({
  messages = [],
  quickPushbacks = [],
  pushbackInput,
  onChangePushback,
  onSendPushback,
  updating,
  status,
  geminiConfigured = false,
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
      aria-label="Co-Pilot pushback conversation"
      className="xl:col-span-4 xl:sticky xl:top-6 rounded-[18px] bg-[#0c1229] text-white border border-[#1c264a] shadow-[var(--shadow-float)] flex flex-col h-[520px] xl:h-[calc(100vh-3rem)] xl:max-h-[740px]"
    >
      <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <MessageSquare className="w-3.5 h-3.5 text-[#6684ff]" aria-hidden="true" />
          <span>Co-Pilot Thread</span>
          <span
            className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
              geminiConfigured
                ? "bg-[#2446c7]/40 text-[#c9d6ff] border border-[#6684ff]/30"
                : "bg-white/10 text-slate-300"
            }`}
          >
            {geminiConfigured ? "Gemini + ML" : "ML Rules"}
          </span>
        </div>
        <span className="text-[11px] text-slate-300">
          {status === "approved" ? "Pushback opens new draft" : "Ask or adjust live"}
        </span>
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation history"
        className="flex-1 overflow-y-auto p-4 space-y-2.5"
      >
        {messages.map((m, idx) => (
          <div
            key={`${m.role}-${idx}`}
            className={`flex ${m.role === "manager" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.role === "manager"
                  ? "bg-[#2446c7] text-white shadow-sm"
                  : "bg-white/10 border border-white/10 text-slate-100"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {updating && (
          <div className="text-xs text-slate-300 flex items-center gap-1.5">
            <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
            <span>Re-optimizing plan...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3.5 border-t border-white/10 space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {quickPushbacks.map((q) => (
            <button
              key={q}
              type="button"
              disabled={updating}
              onClick={() => onSendPushback(q)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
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
          className="flex gap-2"
        >
          <label htmlFor="copilot-pushback-input" className="sr-only">
            Push back or ask about a creator
          </label>
          <input
            id="copilot-pushback-input"
            type="text"
            value={pushbackInput}
            onChange={(e) => onChangePushback(e.target.value)}
            placeholder="Cut to ₹6L or Why not Maya Kapoor?"
            className="flex-1 bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-[#6684ff] transition-colors"
          />
          <button
            type="submit"
            disabled={updating || !pushbackInput.trim()}
            aria-busy={updating}
            aria-label="Send pushback message"
            className="btn-primary p-2.5 rounded-xl disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </aside>
  );
}
