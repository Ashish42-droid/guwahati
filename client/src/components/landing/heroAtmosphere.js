/**
 * Pure Canvas 2D atmosphere renderer for the 360° camera InteractiveHero.
 * NEVER inverts the camera video — the cinema camera stays crisp, solid, and opaque
 * inside its native obsidian studio frame in BOTH Light and Dark modes.
 */

export const MOOD_PALETTES = {
  morning: {
    label: "Morning",
    baseBg: "#0d1520",
    canvasFill: "#090d0e",
    overlayBg:
      "radial-gradient(ellipse 90% 80% at 50% 10%, rgba(164, 190, 218, 0.30) 0%, rgba(72, 98, 130, 0.14) 52%, rgba(9, 13, 18, 0.18) 100%)",
    topMist: "linear-gradient(to bottom, rgba(196, 214, 232, 0.24) 0%, transparent 56%)",
    cameraFilter: "brightness(1.08) contrast(1.02) saturate(1.04)",
    isDark: true,
    textPrimary: "#edf3fb",
    titleColor: "#ffffff",
    titleShadow: "0 6px 34px rgba(10, 20, 36, 0.55), 0 1px 3px rgba(0, 0, 0, 0.3)",
    glassBg: "rgba(255, 255, 255, 0.14)",
    glassBorder: "rgba(255, 255, 255, 0.28)",
    glassText: "#f8fafc",
    frameBorder: "rgba(196, 214, 232, 0.30)",
    rainRgb: [198, 218, 240],
    rainAlphaScale: 0.45,
    moteRgb: [255, 248, 228],
    moteAlphaScale: 0.72,
    dropletTint: "rgba(226, 238, 252, 0.52)",
  },
  afternoon: {
    label: "Afternoon",
    baseBg: "#0b1424",
    canvasFill: "#090d0e",
    overlayBg:
      "radial-gradient(ellipse 85% 75% at 50% 24%, rgba(46, 85, 230, 0.28) 0%, rgba(27, 55, 159, 0.14) 55%, rgba(8, 13, 24, 0.20) 100%)",
    topMist: "linear-gradient(to bottom, rgba(96, 142, 242, 0.20) 0%, transparent 55%)",
    cameraFilter: "brightness(1.06) contrast(1.04) saturate(1.08)",
    isDark: true,
    textPrimary: "#eef3fc",
    titleColor: "#ffffff",
    titleShadow: "0 6px 36px rgba(8, 18, 48, 0.62), 0 0 28px rgba(78, 134, 255, 0.26)",
    glassBg: "rgba(255, 255, 255, 0.12)",
    glassBorder: "rgba(180, 206, 255, 0.26)",
    glassText: "#f8fafc",
    frameBorder: "rgba(56, 189, 248, 0.28)",
    rainRgb: [168, 200, 250],
    rainAlphaScale: 0.44,
    moteRgb: [215, 232, 255],
    moteAlphaScale: 0.65,
    dropletTint: "rgba(196, 220, 255, 0.46)",
  },
  night: {
    label: "Night",
    baseBg: "#090d0e",
    canvasFill: "#090d0e",
    overlayBg:
      "radial-gradient(ellipse 75% 65% at 50% 42%, rgba(34, 178, 214, 0.12) 0%, rgba(16, 28, 56, 0.10) 50%, rgba(6, 9, 14, 0.22) 100%)",
    topMist: "linear-gradient(to bottom, rgba(18, 32, 56, 0.22) 0%, transparent 50%)",
    cameraFilter: "brightness(1.02) contrast(1.06) saturate(1.06)",
    isDark: true,
    textPrimary: "#eef2fb",
    titleColor: "#ffffff",
    titleShadow: "0 8px 42px rgba(0, 0, 0, 0.68), 0 0 26px rgba(56, 189, 248, 0.22)",
    glassBg: "rgba(255, 255, 255, 0.10)",
    glassBorder: "rgba(255, 255, 255, 0.20)",
    glassText: "#f8fafc",
    frameBorder: "rgba(56, 189, 248, 0.18)",
    rainRgb: [152, 212, 236],
    rainAlphaScale: 0.38,
    moteRgb: [168, 224, 244],
    moteAlphaScale: 0.56,
    dropletTint: "rgba(176, 224, 242, 0.42)",
  },
};

// Light mode uses pixel-accurate RGBA camera cutouts on silky pale misty studio backdrops!
// The camera itself stays 100% solid, opaque obsidian — NEVER inverted!
export const LIGHT_MOOD_PALETTES = {
  morning: {
    label: "Morning",
    baseBg: "#dce5ef",
    canvasFill: "#dce5ef",
    studioInner: "#f3f6fa",
    studioMid: "#dde6f0",
    studioOuter: "#c4d2e0",
    shadowAlpha: 0.15,
    overlayBg:
      "radial-gradient(ellipse 88% 72% at 50% 10%, rgba(255, 252, 244, 0.42) 0%, rgba(206, 222, 240, 0.14) 55%, rgba(154, 174, 198, 0.22) 100%)",
    topMist: "linear-gradient(to bottom, rgba(244, 247, 251, 0.45) 0%, transparent 52%)",
    cameraFilter: "brightness(1.04) contrast(1.04) saturate(1.06)",
    isDark: false,
    textPrimary: "#334155",
    titleColor: "rgba(12, 18, 41, 0.86)",
    titleShadow: "0 2px 24px rgba(255, 255, 255, 0.65)",
    glassBg: "rgba(255, 255, 255, 0.72)",
    glassBorder: "rgba(12, 18, 41, 0.12)",
    glassText: "#0c1229",
    frameBorder: "rgba(12, 18, 41, 0.10)",
    rainRgb: [56, 82, 114],
    rainAlphaScale: 0.34,
    moteRgb: [204, 148, 54],
    moteAlphaScale: 0.50,
    dropletTint: "rgba(255, 255, 255, 0.72)",
  },
  afternoon: {
    label: "Afternoon",
    baseBg: "#d4e0f2",
    canvasFill: "#d4e0f2",
    studioInner: "#eff4fc",
    studioMid: "#d2dff3",
    studioOuter: "#b4c7e4",
    shadowAlpha: 0.17,
    overlayBg:
      "radial-gradient(ellipse 84% 72% at 50% 18%, rgba(255, 255, 255, 0.35) 0%, rgba(36, 70, 199, 0.10) 56%, rgba(112, 138, 184, 0.22) 100%)",
    topMist: "linear-gradient(to bottom, rgba(235, 243, 255, 0.40) 0%, transparent 52%)",
    cameraFilter: "brightness(1.05) contrast(1.06) saturate(1.10)",
    isDark: false,
    textPrimary: "#1e293b",
    titleColor: "rgba(12, 18, 41, 0.88)",
    titleShadow: "0 2px 24px rgba(255, 255, 255, 0.58)",
    glassBg: "rgba(255, 255, 255, 0.74)",
    glassBorder: "rgba(36, 70, 199, 0.18)",
    glassText: "#0c1229",
    frameBorder: "rgba(36, 70, 199, 0.16)",
    rainRgb: [36, 70, 199],
    rainAlphaScale: 0.28,
    moteRgb: [36, 70, 199],
    moteAlphaScale: 0.42,
    dropletTint: "rgba(235, 242, 255, 0.76)",
  },
  night: {
    label: "Night",
    baseBg: "#7b8fa6",
    canvasFill: "#7b8fa6",
    studioInner: "#b8c7d8",
    studioMid: "#879bb2",
    studioOuter: "#586b82",
    shadowAlpha: 0.24,
    overlayBg:
      "radial-gradient(ellipse 80% 70% at 50% 28%, rgba(206, 224, 244, 0.22) 0%, rgba(44, 62, 88, 0.18) 56%, rgba(20, 30, 48, 0.30) 100%)",
    topMist: "linear-gradient(to bottom, rgba(44, 60, 84, 0.28) 0%, transparent 50%)",
    cameraFilter: "brightness(1.02) contrast(1.06) saturate(1.06)",
    isDark: true,
    textPrimary: "#f1f5f9",
    titleColor: "#ffffff",
    titleShadow: "0 6px 34px rgba(12, 18, 41, 0.45), 0 1px 2px rgba(0, 0, 0, 0.2)",
    glassBg: "rgba(12, 18, 41, 0.36)",
    glassBorder: "rgba(255, 255, 255, 0.26)",
    glassText: "#f8fafc",
    frameBorder: "rgba(12, 18, 41, 0.18)",
    rainRgb: [226, 236, 248],
    rainAlphaScale: 0.42,
    moteRgb: [232, 242, 255],
    moteAlphaScale: 0.60,
    dropletTint: "rgba(226, 238, 252, 0.56)",
  },
};

export function getMoodPalette(timeOfDay, isLightTheme = false) {
  const table = isLightTheme ? LIGHT_MOOD_PALETTES : MOOD_PALETTES;
  return table[timeOfDay] || table.morning;
}

export function createAtmosphereState(width = 1280, height = 720) {
  const streaks = Array.from({ length: 72 }, (_, i) => {
    const depth = i % 3;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      len: depth === 0 ? 16 + Math.random() * 14 : depth === 1 ? 26 + Math.random() * 20 : 40 + Math.random() * 24,
      speed: depth === 0 ? 240 + Math.random() * 90 : depth === 1 ? 390 + Math.random() * 130 : 580 + Math.random() * 160,
      alpha: depth === 0 ? 0.12 + Math.random() * 0.08 : depth === 1 ? 0.22 + Math.random() * 0.12 : 0.30 + Math.random() * 0.15,
      width: depth === 0 ? 0.6 : depth === 1 ? 0.9 : 1.15,
    };
  });

  const droplets = Array.from({ length: 16 }, (_, i) => {
    const onLeft = i % 2 === 0;
    const edgeOffset = Math.random() * 0.22 + 0.02;
    return {
      nx: onLeft ? edgeOffset : 1 - edgeOffset,
      ny: 0.08 + Math.random() * 0.84,
      r: 1.8 + Math.random() * 3.4,
      slideSpeed: Math.random() < 0.35 ? 6 + Math.random() * 14 : 0,
      wobble: Math.random() * Math.PI * 2,
    };
  });

  const motes = Array.from({ length: 34 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1.0 + Math.random() * 2.3,
    vx: (Math.random() - 0.5) * 14,
    vy: -6 - Math.random() * 13,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.25 + Math.random() * 0.45,
  }));

  return { streaks, droplets, motes };
}

export function drawAtmosphere(ctx, state, width, height, dt, rainBlend, timeOfDay, elapsed, isLightTheme = false) {
  ctx.clearRect(0, 0, width, height);
  if (!width || !height) return;

  const palette = getMoodPalette(timeOfDay, isLightTheme);

  if (rainBlend > 0.01) {
    const [rr, rg, rb] = palette.rainRgb;
    const slant = 0.22;

    ctx.save();
    ctx.lineCap = "round";

    for (let i = 0; i < state.streaks.length; i++) {
      const s = state.streaks[i];
      s.y += s.speed * dt;
      s.x += s.speed * slant * dt;
      if (s.y - s.len > height || s.x - s.len > width) {
        s.y = -Math.random() * 80 - s.len;
        s.x = Math.random() * (width + 180) - 120;
      }

      ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${(s.alpha * palette.rainAlphaScale * rainBlend).toFixed(3)})`;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.len * slant, s.y - s.len);
      ctx.stroke();
    }

    for (let i = 0; i < state.droplets.length; i++) {
      const d = state.droplets[i];
      if (d.slideSpeed > 0) {
        d.ny += (d.slideSpeed * dt) / Math.max(1, height);
        if (d.ny > 1.04) d.ny = -0.04;
      }
      const x = d.nx * width + Math.sin(elapsed * 0.7 + d.wobble) * (d.slideSpeed > 0 ? 1.4 : 0);
      const y = d.ny * height;
      const alpha = rainBlend * 0.44;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(x + 0.6, y + d.r * 0.35, d.r * 0.85, d.r * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();

      const dg = ctx.createRadialGradient(
        x - d.r * 0.28,
        y - d.r * 0.32,
        d.r * 0.1,
        x,
        y,
        d.r * 1.15
      );
      dg.addColorStop(0, "rgba(255, 255, 255, 0.92)");
      dg.addColorStop(0.55, palette.dropletTint);
      dg.addColorStop(1, "rgba(255, 255, 255, 0.04)");
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.ellipse(x, y, d.r * 0.88, d.r * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  const clearBlend = 1 - rainBlend;
  if (clearBlend > 0.01) {
    const [mr, mg, mb] = palette.moteRgb;
    ctx.save();
    for (let i = 0; i < state.motes.length; i++) {
      const m = state.motes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -12) {
        m.y = height + 12;
        m.x = Math.random() * width;
      }
      if (m.x < -12) m.x = width + 12;
      if (m.x > width + 12) m.x = -12;

      const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 1.3 + m.phase);
      const a = m.alpha * twinkle * palette.moteAlphaScale * clearBlend;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.4);
      g.addColorStop(0, `rgba(${mr}, ${mg}, ${mb}, ${a.toFixed(3)})`);
      g.addColorStop(1, `rgba(${mr}, ${mg}, ${mb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
