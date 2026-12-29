import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

/**
 * Compact dual-mode toggle pill matching the sci-fi glass aesthetic.
 */
export default function ThemeToggle({ compact = false, className = "" }) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"}
      title={isLight ? "Switch to dark mode" : "Switch to light mode"}
      className={`inline-flex items-center gap-1.5 rounded-full border transition-all duration-200 cursor-pointer shrink-0 ${
        compact ? "px-2.5 h-8 text-[11px]" : "px-3 h-9 text-[12px]"
      } ${
        isLight
          ? "bg-white hover:bg-[#f7f6f1] border-[#e3e1d9] text-[#0c1229] shadow-[0_1px_2px_rgba(12,18,41,0.06)]"
          : "bg-white/6 hover:bg-[#38bdf8]/14 border-white/15 hover:border-[#38bdf8]/40 text-[#dce6f2]"
      } ${className}`}
    >
      {isLight ? (
        <Moon className="w-3.5 h-3.5 text-[#2446c7]" aria-hidden="true" />
      ) : (
        <Sun className="w-3.5 h-3.5 text-[#f5b041]" aria-hidden="true" />
      )}
      {!compact && <span className="font-medium">{isLight ? "Dark" : "Light"}</span>}
    </button>
  );
}
