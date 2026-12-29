import React, { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import BrandMark from "./BrandMark";
import ThemeToggle from "../ThemeToggle";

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
            ? "bg-[#0a111a]/88 backdrop-blur-xl border-[#38bdf8]/22 shadow-[var(--shadow-glass)]"
            : "bg-[#070b0f]/45 backdrop-blur-md border-white/10"
        }`}
      >
        <div className="flex items-center shrink-0">
          <a href="#story" className="rounded-lg py-1 whitespace-nowrap">
            <BrandMark />
          </a>
        </div>

        <div className="hidden lg:flex items-center gap-6 text-[13.5px] font-medium text-[#93a7be] whitespace-nowrap">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#38bdf8] transition-colors py-1"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <ThemeToggle className="hidden sm:inline-flex" />

          <button
            type="button"
            onClick={onOpenValidation}
            aria-label="How accurate is this?"
            className="hidden sm:inline-flex items-center gap-1 text-[13.5px] font-medium text-[#a8bdd4] hover:text-[#38bdf8] px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>Accuracy</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenWorkspace}
            className="btn-primary px-4 h-9 rounded-[10px] text-[13.5px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Create plan
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="lg:hidden p-2 rounded-xl bg-white/5 border border-[#38bdf8]/25 text-[#f1f6fc] shrink-0 cursor-pointer"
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
        <div className="lg:hidden mt-2 mx-auto max-w-[1440px] rounded-2xl bg-[#0b121b]/95 backdrop-blur-xl border border-[#38bdf8]/25 p-4 shadow-[var(--shadow-float)] space-y-2">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-medium text-[#dce6f2] hover:bg-white/6 hover:text-[#38bdf8]"
            >
              {item.label}
            </a>
          ))}
          <div className="flex items-center justify-between px-3 pt-2 border-t border-white/10">
            <span className="text-xs text-[#93a7be]">Appearance</span>
            <ThemeToggle />
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenValidation();
            }}
            className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-[#38bdf8] hover:bg-[#38bdf8]/10 cursor-pointer"
          >
            How accurate is this?
          </button>
        </div>
      )}
    </header>
  );
}
