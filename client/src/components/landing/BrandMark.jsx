import React from "react";
import { useTheme } from "../../context/ThemeContext";

export default function BrandMark({ subtitle = null }) {
  const { isLight } = useTheme();

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="28"
          height="28"
          rx="8"
          fill={isLight ? "#0c1229" : "#0c1420"}
          stroke={isLight ? "none" : "rgba(56, 189, 248, 0.42)"}
          strokeWidth={isLight ? "0" : "1.2"}
        />
        <path
          d="M7.5 19.5C10.5 19.5 11.5 14 14 14C16.5 14 17.2 9.5 20.5 8.5"
          stroke={isLight ? "#6684ff" : "#22d3ee"}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="20.5" cy="8.5" r="2.2" fill={isLight ? "#3dba7a" : "#f5b041"} />
        <path
          d="M7.5 19.5H20.5"
          stroke={isLight ? "rgba(255,255,255,0.22)" : "rgba(148, 198, 228, 0.28)"}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col text-left">
        <span className="font-display text-[17px] font-semibold tracking-[-0.02em] leading-none text-[#f1f6fc]">
          Spend It Right
        </span>
        {subtitle && (
          <span className="text-[10.5px] text-[#8fa3ba] mt-0.5 leading-none">{subtitle}</span>
        )}
      </span>
    </span>
  );
}
