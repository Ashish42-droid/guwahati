import React, { useEffect, useRef } from "react";
import { useTheme } from "../../context/ThemeContext";

/**
 * Renders sculptural, overlapping 3D-shaded ribbon bands inside the #story stage.
 * - Light mode: preserves the EXACT original deep-navy/graphite/silver/cobalt/pearl-white ribbons.
 * - Dark mode: shifts subtly to obsidian/cyan/titanium to complement the cinema camera.
 */
export default function RibbonCanvas({ containerRef }) {
  const { isLight } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = null;
    let width = 0;
    let height = 0;
    let targetP = 0;
    let currentP = 0;

    const computeScrollProgress = () => {
      const container = containerRef?.current;
      if (!container) return 0;
      const rect = container.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight * 0.72);
      const raw = -rect.top / scrollable;
      return Math.min(1, Math.max(0, raw));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const cubicPoint = (p0, p1, p2, p3, t) => {
      const u = 1 - t;
      const tt = t * t;
      const uu = u * u;
      return {
        x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
        y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y,
      };
    };

    const drawRibbon = ({
      p0, p1, p2, p3,
      widthStart, widthMid, widthEnd,
      gradStart, gradEnd, stops,
      edgeHighlight, shadowBlur = 28,
    }) => {
      const steps = 84;
      const topPts = [];
      const botPts = [];

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const pt = cubicPoint(p0, p1, p2, p3, t);
        const dt = 0.004;
        const ptA = cubicPoint(p0, p1, p2, p3, Math.max(0, t - dt));
        const ptB = cubicPoint(p0, p1, p2, p3, Math.min(1, t + dt));
        const dx = ptB.x - ptA.x;
        const dy = ptB.y - ptA.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const u = 1 - t;
        const halfW = (u * u * widthStart + 2 * u * t * widthMid + t * t * widthEnd) * 0.5;
        topPts.push({ x: pt.x + nx * halfW, y: pt.y + ny * halfW });
        botPts.push({ x: pt.x - nx * halfW, y: pt.y - ny * halfW });
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
      for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y);
      ctx.closePath();

      ctx.shadowColor = "rgba(3, 6, 20, 0.72)";
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetX = -6;
      ctx.shadowOffsetY = 14;

      const grad = ctx.createLinearGradient(gradStart.x, gradStart.y, gradEnd.x, gradEnd.y);
      stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
      ctx.fillStyle = grad;
      ctx.fill();

      if (edgeHighlight) {
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(topPts[0].x, topPts[0].y);
        for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
        ctx.strokeStyle = edgeHighlight;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      ctx.restore();
    };

    const draw = (p) => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);

      // Atmospheric depth glow: original royal cobalt in Light Mode, optical cyan in Dark Mode
      const glowX = width * (0.68 - p * 0.14);
      const glowY = height * (0.28 + p * 0.36);
      const bgGlow = ctx.createRadialGradient(glowX, glowY, 12, glowX, glowY, width * 0.85);
      if (isLight) {
        bgGlow.addColorStop(0, "rgba(46, 85, 230, 0.24)");
        bgGlow.addColorStop(0.5, "rgba(27, 55, 159, 0.08)");
        bgGlow.addColorStop(1, "rgba(12, 18, 41, 0)");
      } else {
        bgGlow.addColorStop(0, "rgba(14, 165, 233, 0.24)");
        bgGlow.addColorStop(0.45, "rgba(34, 211, 238, 0.08)");
        bgGlow.addColorStop(1, "rgba(7, 11, 15, 0)");
      }
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      const s = Math.min(width, height);
      const ribbonScale = Math.max(0.7, s / 620);

      // 1. Deepest back ribbon: original graphite-slate
      drawRibbon({
        p0: { x: width * (0.28 - p * 0.16), y: height * (1.12 - p * 0.24) },
        p1: { x: width * (0.48 - p * 0.08), y: height * (0.62 - p * 0.12) },
        p2: { x: width * (0.76 + p * 0.08), y: height * (0.45 - p * 0.18) },
        p3: { x: width * (1.16 + p * 0.04), y: height * (0.14 - p * 0.12) },
        widthStart: 92 * ribbonScale,
        widthMid: 58 * ribbonScale,
        widthEnd: 74 * ribbonScale,
        gradStart: { x: width * 0.3, y: height },
        gradEnd: { x: width, y: 0 },
        stops: [
          [0, "#1d243b"],
          [0.45, "#3a435d"],
          [0.78, "#606a85"],
          [1, "#2a324a"],
        ],
        edgeHighlight: "rgba(255, 255, 255, 0.1)",
        shadowBlur: 18,
      });

      // 2. Mid metallic silver band
      drawRibbon({
        p0: { x: width * (1.14 - p * 0.18), y: height * (0.98 - p * 0.22) },
        p1: { x: width * (0.86 - p * 0.14), y: height * (0.58 - p * 0.16) },
        p2: { x: width * (0.66 - p * 0.1), y: height * (0.36 - p * 0.06) },
        p3: { x: width * (0.54 + p * 0.22), y: height * (-0.12 + p * 0.08) },
        widthStart: 64 * ribbonScale,
        widthMid: 82 * ribbonScale,
        widthEnd: 46 * ribbonScale,
        gradStart: { x: width, y: height * 0.9 },
        gradEnd: { x: width * 0.45, y: 0 },
        stops: [
          [0, "#3b4254"],
          [0.35, "#747c8e"],
          [0.7, "#aeb5c4"],
          [1, "#4a5266"],
        ],
        edgeHighlight: "rgba(255, 255, 255, 0.22)",
        shadowBlur: 24,
      });

      // 3. Accent ribbon: original royal cobalt in Light Mode, optical cyan in Dark Mode
      drawRibbon({
        p0: { x: width * (0.04 + p * 0.22), y: height * (1.14 - p * 0.18) },
        p1: { x: width * (0.42 + p * 0.12), y: height * (0.86 - p * 0.26) },
        p2: { x: width * (0.84 - p * 0.14), y: height * (0.52 - p * 0.2) },
        p3: { x: width * (1.14 - p * 0.05), y: height * (0.08 + p * 0.16) },
        widthStart: 42 * ribbonScale,
        widthMid: 62 * ribbonScale,
        widthEnd: 34 * ribbonScale,
        gradStart: { x: width * 0.1, y: height },
        gradEnd: { x: width, y: height * 0.1 },
        stops: isLight
          ? [
              [0, "#1c2b5c"],
              [0.45, "#4663c7"],
              [0.8, "#8fa4eb"],
              [1, "#2a3e87"],
            ]
          : [
              [0, "#0b1a2a"],
              [0.45, "#0e4d68"],
              [0.8, "#22d3ee"],
              [1, "#0f3a52"],
            ],
        edgeHighlight: isLight ? "rgba(180, 198, 255, 0.35)" : "rgba(125, 211, 252, 0.45)",
        shadowBlur: 22,
      });

      // 4. Foreground hero ribbon: original pearl-white/silver in Light Mode, titanium-cyan in Dark Mode
      drawRibbon({
        p0: { x: width * (0.88 - p * 0.24), y: height * (-0.12 + p * 0.1) },
        p1: { x: width * (0.64 - p * 0.08), y: height * (0.28 + p * 0.18) },
        p2: { x: width * (0.68 + p * 0.14), y: height * (0.68 + p * 0.08) },
        p3: { x: width * (0.42 + p * 0.34), y: height * (1.16 - p * 0.04) },
        widthStart: 56 * ribbonScale,
        widthMid: 96 * ribbonScale,
        widthEnd: 62 * ribbonScale,
        gradStart: { x: width * 0.72, y: 0 },
        gradEnd: { x: width * 0.45, y: height },
        stops: isLight
          ? [
              [0, "#ffffff"],
              [0.32, "#f4f6fa"],
              [0.65, "#cbd2df"],
              [1, "#6c758a"],
            ]
          : [
              [0, "#e0f2fe"],
              [0.32, "#7dd3fc"],
              [0.65, "#1d4c66"],
              [1, "#0b1622"],
            ],
        edgeHighlight: isLight ? "rgba(255, 255, 255, 0.75)" : "rgba(224, 242, 254, 0.72)",
        shadowBlur: 32,
      });
    };

    const scheduleFrame = () => {
      if (rafId !== null) return;
      const tick = () => {
        const diff = targetP - currentP;
        if (prefersReduced || Math.abs(diff) < 0.0006) {
          currentP = targetP;
          draw(currentP);
          rafId = null;
          return;
        }
        currentP += diff * 0.14;
        draw(currentP);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      targetP = computeScrollProgress();
      if (prefersReduced) {
        currentP = targetP;
        draw(currentP);
      } else {
        scheduleFrame();
      }
    };

    const onResize = () => {
      resize();
      targetP = computeScrollProgress();
      currentP = targetP;
      draw(currentP);
    };

    resize();
    targetP = computeScrollProgress();
    currentP = targetP;
    draw(currentP);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [containerRef, isLight]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
