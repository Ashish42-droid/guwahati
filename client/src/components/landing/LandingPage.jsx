import React, { useEffect } from "react";
import Navbar from "./Navbar";
import InteractiveHero from "./InteractiveHero";
import HeroStage from "./HeroStage";
import FeatureCarousel from "./FeatureCarousel";
import ProofAndArchitecture from "./ProofAndArchitecture";

export default function LandingPage({
  goalInput,
  onChangeGoal,
  examples,
  creating,
  onLaunchGoal,
  onOpenWorkspace,
  onOpenValidation,
}) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!els.length) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }

    const revealVisibleOrPassed = () => {
      const vh = window.innerHeight || 800;
      els.forEach((el) => {
        if (el.classList.contains("in")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.96) {
          el.classList.add("in");
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -4% 0px", threshold: 0.02 }
    );

    els.forEach((el) => observer.observe(el));
    revealVisibleOrPassed();
    window.addEventListener("scroll", revealVisibleOrPassed, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", revealVisibleOrPassed);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#070b0f] text-[#dce6f2]">
      <Navbar
        onOpenWorkspace={onOpenWorkspace}
        onOpenValidation={onOpenValidation}
      />
      <main>
        <InteractiveHero onOpenWorkspace={onOpenWorkspace} />
        <HeroStage
          goalInput={goalInput}
          onChangeGoal={onChangeGoal}
          examples={examples}
          creating={creating}
          onLaunchGoal={onLaunchGoal}
          onOpenWorkspace={onOpenWorkspace}
        />
        <FeatureCarousel onOpenWorkspace={onOpenWorkspace} />
        <ProofAndArchitecture
          onOpenWorkspace={onOpenWorkspace}
          onOpenValidation={onOpenValidation}
        />
      </main>
    </div>
  );
}
