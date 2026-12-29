import React, { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import BrandMark from "./BrandMark";

export default function Navbar({ onOpenWorkspace, onOpenValidation }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const navLinks = [
    { href: "#story", label: "How it works" },
    { href: "#features", label: "Checks" },
    { href: "#architecture", label: "Honesty" },
    { href: "#privacy", label: "Privacy" },
    { href: "#faq", label: "FAQ" },
  ];

  return (
    <header className="sticky top-2 z-40 mt-2 px-3 md:top-3 md:mt-3 md:px-6">
      <nav
        aria-label="Main navigation"
        className={`mx-auto max-w-[1440px] rounded-full px-4 md:px-6 h-[56px] md:h-[60px] flex items-center justify-between gap-4 transition-[background-color,box-shadow,border-color] duration-300 ease-out border ${
          scrolled
            ? "bg-white/88 backdrop-blur-md border-[#e3e1d9] shadow-[var(--shadow-glass)]"
            : "bg-transparent border-transparent"
        }`}
      >
        <div className="flex items-center shrink-0">
          <a href="#story" className="rounded-lg py-1 whitespace-nowrap">
            <BrandMark />
          </a>
        </div>

        <div className="hidden lg:flex items-center gap-6 text-[14px] font-medium text-[#565b69] whitespace-nowrap">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#0c1229] transition-colors py-1"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenValidation}
            aria-label="How accurate is this?"
            className="hidden sm:inline-flex items-center gap-1 text-[14px] font-medium text-[#565b69] hover:text-[#0c1229] px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>Accuracy</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenWorkspace}
            className="btn-primary px-4 h-9 rounded-[10px] text-[14px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Create plan
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="lg:hidden p-2 rounded-xl bg-white/90 border border-[#e3e1d9] text-[#1d2130] shrink-0 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="lg:hidden mt-2 mx-auto max-w-[1440px] rounded-2xl bg-white/95 backdrop-blur-md border border-[#e3e1d9] p-4 shadow-[var(--shadow-card)] space-y-2">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-[#1d2130] hover:bg-[#f7f6f1]"
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenValidation();
            }}
            className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-[#2446c7] hover:bg-[#e9edfb] cursor-pointer"
          >
            How accurate is this?
          </button>
        </div>
      )}
    </header>
  );
}
