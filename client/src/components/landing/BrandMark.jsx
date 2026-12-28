import React from "react";

export default function BrandMark({ light = false, subtitle = null }) {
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
          fill={light ? "#ffffff" : "#0c1229"}
        />
        <path
          d="M7.5 19.5C10.5 19.5 11.5 14 14 14C16.5 14 17.2 9.5 20.5 8.5"
          stroke={light ? "#2446c7" : "#6684ff"}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="20.5" cy="8.5" r="2.2" fill={light ? "#1f7548" : "#3dba7a"} />
        <path
          d="M7.5 19.5H20.5"
          stroke={light ? "#cbd5e1" : "rgba(255,255,255,0.22)"}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col text-left">
        <span
          className={`font-display text-lg font-medium leading-none ${
            light ? "text-white" : "text-[#0c1229]"
          }`}
        >
          Spend It Right
        </span>
        {subtitle && (
          <span className="text-[11px] text-[#565b69] mt-0.5 leading-none">{subtitle}</span>
        )}
      </span>
    </span>
  );
}
