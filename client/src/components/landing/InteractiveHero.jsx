import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CloudRain, Moon, MousePointer2, Sun, Sunrise } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import {
  LIGHT_MOOD_PALETTES,
  MOOD_PALETTES,
  createAtmosphereState,
  drawAtmosphere,
  getMoodPalette,
} from "./heroAtmosphere";

const FRAMES_CONFIG = {
  darkBasePath: "/hero-frames",
  darkPoster: "/hero-frames/poster.webp",
  lightBasePath: "/hero-frames/light",
  lightPoster: "/hero-frames/light/poster.webp",
  count: 60,
  pad: 2,
  ext: "webp",
};

const TIME_OPTIONS = [
  { id: "morning", label: "Morning", icon: Sunrise },
  { id: "afternoon", label: "Afternoon", icon: Sun },
  { id: "night", label: "Night", icon: Moon },
];

const WEATHER_OPTIONS = [
  { id: "rain", label: "Rain", icon: CloudRain },
  { id: "clear", label: "Clear", icon: Sun },
];

export default function InteractiveHero({ onOpenWorkspace }) {
  const { isLight } = useTheme();
  const sectionRef = useRef(null);
  const cameraCanvasRef = useRef(null);
  const atmosphereCanvasRef = useRef(null);
  const popoverRef = useRef(null);

  const [timeOfDay, setTimeOfDay] = useState(isLight ? "morning" : "night");
  const [weather, setWeather] = useState("rain");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [framesReady, setFramesReady] = useState({ dark: false, light: false });
  const [hasInteracted, setHasInteracted] = useState(false);

  const moodRef = useRef({ timeOfDay: isLight ? "morning" : "night", weather: "rain", isLight });
  const prevThemeRef = useRef(isLight);

  // Sync camera studio mood automatically whenever global Light / Dark toggle changes
  useEffect(() => {
    if (prevThemeRef.current !== isLight) {
      prevThemeRef.current = isLight;
      setTimeOfDay(isLight ? "morning" : "night");
    }
  }, [isLight]);
  const orbitRef = useRef({
    currentFrame: 0,
    targetFrame: 0,
    pointerInside: false,
    touchActive: false,
    lastTouchX: 0,
    idleSpeed: 3.4, // gentle 360° auto-orbit (~17.6s per full rotation) when untouched
  });
  const inViewRef = useRef(true);
  const tabVisibleRef = useRef(true);
  const framesRef = useRef({
    dark: { poster: null, images: [], ready: false, loading: false },
    light: { poster: null, images: [], ready: false, loading: false },
  });

  useEffect(() => {
    moodRef.current = { timeOfDay, weather, isLight };
  }, [timeOfDay, weather, isLight]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [pickerOpen]);

  // Preload active theme's poster + 60 WebP frames immediately (and lazy-load the other theme when toggled)
  useEffect(() => {
    let cancelled = false;
    const key = isLight ? "light" : "dark";
    const bucket = framesRef.current[key];
    if (bucket.ready || bucket.loading) return;
    bucket.loading = true;

    const basePath = isLight ? FRAMES_CONFIG.lightBasePath : FRAMES_CONFIG.darkBasePath;
    const posterSrc = isLight ? FRAMES_CONFIG.lightPoster : FRAMES_CONFIG.darkPoster;

    const posterImg = new Image();
    posterImg.decoding = "async";
    posterImg.onload = () => {
      if (!cancelled) bucket.poster = posterImg;
    };
    posterImg.src = posterSrc;

    const loaders = Array.from({ length: FRAMES_CONFIG.count }, (_, idx) => {
      const padded = String(idx).padStart(FRAMES_CONFIG.pad, "0");
      const src = `${basePath}/cam_${padded}.${FRAMES_CONFIG.ext}`;
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    });

    Promise.allSettled(loaders).then((results) => {
      if (cancelled) {
        bucket.loading = false;
        return;
      }
      const imgs = results.map((r) => (r.status === "fulfilled" ? r.value : null));
      if (imgs.filter(Boolean).length >= 10) {
        bucket.images = imgs;
        bucket.ready = true;
        setFramesReady((prev) => ({ ...prev, [key]: true }));
      }
      bucket.loading = false;
    });

    return () => {
      cancelled = true;
    };
  }, [isLight]);

  // Main Canvas animation loop (360° cursor scrub + gentle auto-orbit + atmosphere + IntersectionObserver pause)
  useEffect(() => {
    const section = sectionRef.current;
    const cCanvas = cameraCanvasRef.current;
    const aCanvas = atmosphereCanvasRef.current;
    if (!section || !cCanvas || !aCanvas) return;

    const cCtx = cCanvas.getContext("2d");
    const aCtx = aCanvas.getContext("2d");
    if (!cCtx || !aCtx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let rafId = null;
    let lastTs = performance.now();
    let elapsed = 0;
    let rainBlend = moodRef.current.weather === "rain" ? 1 : 0;
    let atmosphere = createAtmosphereState(1280, 720);

    const drawFrameCover = (img, tod, lightTheme) => {
      if (!width || !height) return;
      if (lightTheme) {
        const pal = getMoodPalette(tod, true);
        const bgGrad = cCtx.createRadialGradient(
          width * 0.5,
          height * 0.42,
          width * 0.04,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        bgGrad.addColorStop(0, pal.studioInner || "#f3f6fa");
        bgGrad.addColorStop(0.55, pal.studioMid || "#dde6f0");
        bgGrad.addColorStop(1, pal.studioOuter || "#c4d2e0");
        cCtx.fillStyle = bgGrad;
        cCtx.fillRect(0, 0, width, height);

        // Soft diffused grounding shadow beneath the floating camera cutout
        cCtx.save();
        cCtx.translate(width * 0.5, height * 0.81);
        cCtx.scale(width * 0.22, Math.max(18, height * 0.048));
        const shGrad = cCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
        const sa = pal.shadowAlpha ?? 0.16;
        shGrad.addColorStop(0, `rgba(12, 18, 41, ${sa})`);
        shGrad.addColorStop(0.55, `rgba(12, 18, 41, ${(sa * 0.35).toFixed(3)})`);
        shGrad.addColorStop(1, "rgba(12, 18, 41, 0)");
        cCtx.fillStyle = shGrad;
        cCtx.beginPath();
        cCtx.arc(0, 0, 1, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.restore();
      } else {
        cCtx.fillStyle = "#090d0e";
        cCtx.fillRect(0, 0, width, height);
      }

      if (!img) return;
      const iw = img.naturalWidth || img.width || 1024;
      const ih = img.naturalHeight || img.height || 576;
      // Cover smoothly while keeping the camera centered cleanly across desktop & mobile
      const scale = Math.max(width / iw, height / ih) * 1.02;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (width - dw) * 0.5;
      const dy = (height - dh) * 0.5;
      cCtx.drawImage(img, dx, dy, dw, dh);
    };

    const getActiveFrame = (frameIdx, lightTheme) => {
      const primary = lightTheme ? framesRef.current.light : framesRef.current.dark;
      const fallback = lightTheme ? framesRef.current.dark : framesRef.current.light;
      // In Light Mode wait for RGBA cutouts (or poster) rather than flashing dark un-cutout rectangle!
      if (lightTheme) {
        return (primary.ready && primary.images[frameIdx]) || primary.poster || null;
      }
      return (
        (primary.ready && primary.images[frameIdx]) ||
        primary.poster ||
        (fallback.ready && fallback.images[frameIdx]) ||
        fallback.poster
      );
    };

    const drawStatic = () => {
      const { timeOfDay: tod, isLight: lightTheme } = moodRef.current;
      const img = getActiveFrame(0, lightTheme);
      drawFrameCover(img, tod, lightTheme);
      aCtx.clearRect(0, 0, width, height);
    };

    const resize = () => {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      for (const c of [cCanvas, aCanvas]) {
        c.width = Math.max(1, Math.floor(width * dpr));
        c.height = Math.max(1, Math.floor(height * dpr));
      }
      cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      atmosphere = createAtmosphereState(width, height);
      if (prefersReduced) drawStatic();
    };

    const count = FRAMES_CONFIG.count;

    const tick = (now) => {
      if (!inViewRef.current || !tabVisibleRef.current || prefersReduced) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const orb = orbitRef.current;
      // Gentle continuous 360° orbit when cursor is away (showcases holographic analytics HUD!)
      if (!orb.pointerInside && !orb.touchActive) {
        orb.targetFrame = (orb.targetFrame + orb.idleSpeed * dt) % count;
      }

      // Shortest circular angular lerp = 0.08 (never snaps backward across 59 -> 0 seam)
      let delta = orb.targetFrame - orb.currentFrame;
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
      orb.currentFrame = (orb.currentFrame + delta * 0.08 + count) % count;

      const frameIdx = Math.round(orb.currentFrame) % count;
      const { timeOfDay: tod, weather: wthr, isLight: lightTheme } = moodRef.current;
      const activeImg = getActiveFrame(frameIdx, lightTheme);
      drawFrameCover(activeImg, tod, lightTheme);

      const targetRain = wthr === "rain" ? 1 : 0;
      rainBlend += (targetRain - rainBlend) * Math.min(1, dt / 0.16);
      if (Math.abs(targetRain - rainBlend) < 0.004) rainBlend = targetRain;

      drawAtmosphere(aCtx, atmosphere, width, height, dt, rainBlend, tod, elapsed, lightTheme);

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReduced || rafId !== null || !inViewRef.current || !tabVisibleRef.current) return;
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        inViewRef.current = visible;
        if (visible) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 }
    );

    const onVisibility = () => {
      tabVisibleRef.current = document.visibilityState !== "hidden";
      if (tabVisibleRef.current) startLoop();
      else stopLoop();
    };

    // Map cursor X cleanly across full 360° camera rotation:
    // center (0.5) -> frame 0 (lens facing you),
    // left edge (0.0) -> frame ~18 (holographic analytics panel!),
    // right edge (1.0) -> frame ~42 (opposite 3/4 view).
    const onPointerMove = (e) => {
      if (prefersReduced) return;
      if (e.pointerType === "touch") {
        if (!orbitRef.current.touchActive) return;
        const dx = e.clientX - orbitRef.current.lastTouchX;
        orbitRef.current.lastTouchX = e.clientX;
        orbitRef.current.targetFrame =
          (orbitRef.current.targetFrame - dx * 0.14 + count) % count;
        return;
      }
      const rect = section.getBoundingClientRect();
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      orbitRef.current.pointerInside = true;
      // Centered offset: 0.5 -> 0, moving left reveals analytics display (frames 0..22), right shows 40..59
      const raw = (0.5 - nx) * count * 0.92;
      orbitRef.current.targetFrame = ((raw % count) + count) % count;
      setHasInteracted(true);
    };

    const onPointerDown = (e) => {
      if (e.pointerType === "touch") {
        orbitRef.current.touchActive = true;
        orbitRef.current.lastTouchX = e.clientX;
        setHasInteracted(true);
      }
    };

    const onPointerEnd = () => {
      orbitRef.current.touchActive = false;
    };

    const onPointerLeave = () => {
      orbitRef.current.pointerInside = false;
    };

    resize();
    observer.observe(section);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", resize);
    section.addEventListener("pointermove", onPointerMove);
    section.addEventListener("pointerdown", onPointerDown);
    section.addEventListener("pointerup", onPointerEnd);
    section.addEventListener("pointercancel", onPointerEnd);
    section.addEventListener("pointerleave", onPointerLeave);

    if (prefersReduced) {
      drawStatic();
      const poll = setInterval(() => {
        const b = moodRef.current.isLight ? framesRef.current.light : framesRef.current.dark;
        if (b.poster || b.ready) {
          drawStatic();
          clearInterval(poll);
        }
      }, 120);
      return () => {
        clearInterval(poll);
        observer.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("resize", resize);
      };
    }

    startLoop();

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerdown", onPointerDown);
      section.removeEventListener("pointerup", onPointerEnd);
      section.removeEventListener("pointercancel", onPointerEnd);
      section.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const activeTable = isLight ? LIGHT_MOOD_PALETTES : MOOD_PALETTES;
  const activeMood = getMoodPalette(timeOfDay, isLight);
  const activeFramesLoaded = isLight ? framesReady.light : framesReady.dark;
  const activePoster = isLight ? FRAMES_CONFIG.lightPoster : FRAMES_CONFIG.darkPoster;
  const ActiveTimeIcon = TIME_OPTIONS.find((t) => t.id === timeOfDay)?.icon || Moon;
  const ActiveWeatherIcon = WEATHER_OPTIONS.find((w) => w.id === weather)?.icon || CloudRain;

  return (
    <section
      aria-label="Spend It Right interactive 360 camera hero"
      className="px-3 sm:px-5 md:px-6 pt-3 pb-8 bg-[#070b0f] transition-colors duration-300"
    >
      <div
        ref={sectionRef}
        data-hero-fixed-dark={activeMood.isDark ? "true" : undefined}
        className="relative mx-auto max-w-[1440px] w-full aspect-[4/5] min-h-[540px] sm:aspect-[16/10] lg:aspect-[16/9] max-h-[800px] rounded-[24px] overflow-hidden border select-none shadow-[var(--shadow-float)] transition-[border-color,background-color] duration-[600ms]"
        style={{
          backgroundColor: activeMood.baseBg,
          borderColor: activeMood.frameBorder,
        }}
      >
        {/* Instant still poster before frames decode */}
        {!activeFramesLoaded && (
          <img
            src={activePoster}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-[1.02] pointer-events-none z-0 transition-[filter] duration-[600ms]"
            style={{ filter: activeMood.cameraFilter }}
          />
        )}

        {/* Layer 1: 360° Cinema Camera Canvas */}
        <canvas
          ref={cameraCanvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-[5] pointer-events-none transition-[filter] duration-[600ms]"
          style={{ filter: activeMood.cameraFilter }}
        />

        {/* Layer 2: Cross-fading Mood Lighting & Atmospheric Haze (600 ms) */}
        {Object.entries(activeTable).map(([key, pal]) => (
          <div
            key={key}
            aria-hidden="true"
            className="absolute inset-0 z-[8] pointer-events-none transition-opacity duration-[600ms] ease-out"
            style={{
              background: pal.overlayBg,
              opacity: timeOfDay === key ? 1 : 0,
            }}
          />
        ))}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1/2 z-[9] pointer-events-none transition-all duration-[600ms]"
          style={{ background: activeMood.topMist }}
        />

        {/* Layer 3: Subtle bottom vignette matched to mood */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-32 z-[10] pointer-events-none transition-opacity duration-[600ms]"
          style={{
            background: activeMood.isDark
              ? "linear-gradient(to top, rgba(6, 10, 16, 0.56) 0%, transparent 100%)"
              : "linear-gradient(to top, rgba(188, 204, 222, 0.55) 0%, transparent 100%)",
          }}
        />

        {/* Huge thin widely-spaced uppercase title across the top-middle band (clear of the holographic screen!) */}
        <div
          className="absolute inset-x-0 top-[18%] sm:top-[9%] lg:top-[10%] z-[15] flex justify-center px-4 pointer-events-none"
          aria-hidden="true"
        >
          <span
            className="text-center font-extralight uppercase tracking-[0.20em] sm:tracking-[0.28em] text-[clamp(2rem,6.8vw,6.1rem)] leading-none whitespace-nowrap transition-[color,text-shadow] duration-[600ms]"
            style={{
              color: activeMood.titleColor,
              textShadow: activeMood.titleShadow,
              opacity: 0.94,
            }}
          >
            SPEND RIGHT
          </span>
        </div>
        <h1 className="sr-only">
          Spend Right — Pick creators worth paying before you spend a rupee
        </h1>

        {/* Layer 4: Faint Rain Streaks, Glass Droplets & Clear Dust Motes */}
        <canvas
          ref={atmosphereCanvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-[20] pointer-events-none"
        />

        {/* Left: exact 4-line uppercase tagline */}
        <p
          className="absolute left-5 bottom-[4.6rem] sm:left-8 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 lg:left-11 z-30 text-[10px] sm:text-[11px] lg:text-[11.5px] font-medium uppercase tracking-[0.18em] leading-[1.7] whitespace-nowrap transition-colors duration-[600ms] pointer-events-none"
          style={{
            color: activeMood.textPrimary,
            textShadow: activeMood.isDark
              ? "0 2px 14px rgba(0, 0, 0, 0.55)"
              : "0 1px 10px rgba(255, 255, 255, 0.85)",
          }}
        >
          Pick creators
          <br />
          worth paying
          <br />
          before you
          <br />
          spend a rupee
        </p>

        {/* Bottom Left: Glass Time & Weather Selector Pill + subtle orbit hint */}
        <div
          ref={popoverRef}
          className="absolute left-4 bottom-4 sm:left-7 sm:bottom-6 lg:left-10 lg:bottom-8 z-40 flex items-center gap-2.5"
        >
          <div>
            {pickerOpen && (
              <div
                role="dialog"
                aria-label="Choose lighting and weather"
                className={`mb-2.5 w-60 rounded-2xl p-3.5 backdrop-blur-xl shadow-[var(--shadow-float)] space-y-3 border ${
                  activeMood.isDark ? "bg-[#0b111c]/88 text-slate-100" : "bg-white/90 text-[#0c1229]"
                }`}
                style={{ borderColor: activeMood.glassBorder }}
              >
                <div className="space-y-1.5">
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-widest ${
                      activeMood.isDark ? "text-slate-300" : "text-[#565b69]"
                    }`}
                  >
                    Time of day
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {TIME_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = timeOfDay === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTimeOfDay(opt.id)}
                          aria-pressed={active}
                          className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-[10.5px] font-medium transition-colors cursor-pointer ${
                            active
                              ? isLight
                                ? "bg-[#2446c7] text-white font-semibold"
                                : "bg-[#0ea5e9] text-[#03131d] font-semibold"
                              : activeMood.isDark
                              ? "hover:bg-white/10 text-slate-200"
                              : "hover:bg-[#0c1229]/8 text-[#1d2130]"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-widest ${
                      activeMood.isDark ? "text-slate-300" : "text-[#565b69]"
                    }`}
                  >
                    Weather
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WEATHER_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = weather === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setWeather(opt.id)}
                          aria-pressed={active}
                          className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? isLight
                                ? "bg-[#2446c7] text-white font-semibold"
                                : "bg-[#0ea5e9] text-[#03131d] font-semibold"
                              : activeMood.isDark
                              ? "hover:bg-white/10 text-slate-200"
                              : "hover:bg-[#0c1229]/8 text-[#1d2130]"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              aria-expanded={pickerOpen}
              aria-haspopup="dialog"
              className="inline-flex items-center gap-2 px-3.5 h-10 rounded-full text-[12px] font-medium backdrop-blur-md border shadow-[var(--shadow-pop)] transition-all duration-[600ms] cursor-pointer hover:scale-[1.02]"
              style={{
                backgroundColor: activeMood.glassBg,
                borderColor: activeMood.glassBorder,
                color: activeMood.glassText,
              }}
            >
              <ActiveTimeIcon className="w-3.5 h-3.5 opacity-90" aria-hidden="true" />
              <span>{activeMood.label}</span>
              <span className="opacity-45" aria-hidden="true">·</span>
              <ActiveWeatherIcon className="w-3.5 h-3.5 opacity-90" aria-hidden="true" />
              <span>{weather === "rain" ? "Rain" : "Clear"}</span>
            </button>
          </div>

          {!hasInteracted && !pickerOpen && (
            <span
              className={`hidden md:inline-flex items-center gap-1.5 text-[11px] pointer-events-none ${
                activeMood.isDark ? "text-slate-300/80" : "text-[#475569]"
              }`}
              aria-hidden="true"
            >
              <MousePointer2 className="w-3 h-3" />
              <span>Move cursor to spin 360°</span>
            </span>
          )}
        </div>

        {/* Bottom Right: CTA Pill with circular accent arrow icon */}
        <button
          type="button"
          onClick={onOpenWorkspace}
          className={`group absolute right-4 bottom-4 sm:right-7 sm:bottom-6 lg:right-10 lg:bottom-8 z-40 inline-flex items-center gap-2.5 pl-4 pr-1.5 h-11 rounded-full text-[12px] sm:text-[12.5px] font-semibold uppercase tracking-[0.08em] border shadow-[var(--shadow-card)] transition-all duration-300 cursor-pointer hover:scale-[1.02] ${
            activeMood.isDark
              ? "bg-white/95 hover:bg-white text-[#0c1229] border-[#0c1229]/15"
              : "bg-[#0c1229] hover:bg-[#141e3c] text-white border-[#0c1229]/20"
          }`}
        >
          <span>Start a plan</span>
          <span
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 ${
              isLight
                ? "bg-[#2446c7] text-white"
                : "bg-gradient-to-br from-[#0284c7] to-[#22d3ee] text-[#03131d]"
            }`}
            aria-hidden="true"
          >
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </div>
    </section>
  );
}
