import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RotateCcw, AlertTriangle, ShieldCheck, ArrowUpRight } from "lucide-react";
import { fmtInr, fmtViewsCompact, getCreatorDisplayName, getTrustReason } from "../utils/format";

function detectWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * 2D accessible fallback chart (x = simulated price, y = p50 with p10–p90 vertical bar)
 * shown automatically when WebGL is unavailable.
 */
function Portfolio2DFallback({ points, selectedId, onSelectCreator }) {
  const maxPrice = Math.max(...points.map((p) => p.simulated_price_inr), 100_000);
  const maxViews = Math.max(...points.map((p) => p.pred_high), 50_000);
  const minViews = Math.min(...points.map((p) => p.pred_low), 500);
  const lMin = Math.log10(Math.max(100, minViews));
  const lMax = Math.log10(Math.max(1_000, maxViews));

  const toX = (price) => 56 + ((price / maxPrice) * 560);
  const toY = (views) => {
    const lv = Math.log10(Math.max(100, views));
    const norm = (lv - lMin) / Math.max(0.1, lMax - lMin);
    return 300 - norm * 250;
  };

  return (
    <div className="surface-card p-4 space-y-3">
      <div className="text-xs text-[#475569]">
        Your browser cannot show the 3D view. Here is a flat chart of estimated price vs. likely views for one post.
      </div>
      <svg
        viewBox="0 0 660 340"
        className="w-full h-auto bg-[#F4F6F9] rounded-lg border border-[#DCE2EA]"
        role="img"
        aria-label="Chart comparing estimated creator price (not a real quote) with likely views in the first 7 days for one post"
      >
        <line x1="56" y1="300" x2="630" y2="300" stroke="#94A3B8" strokeWidth="1" />
        <line x1="56" y1="35" x2="56" y2="300" stroke="#94A3B8" strokeWidth="1" />
        <text x="340" y="328" textAnchor="middle" fontSize="11" fill="#334155">
          Estimated price (₹, not a real quote)
        </text>
        <text x="18" y="170" textAnchor="middle" fontSize="11" fill="#334155" transform="rotate(-90 18 170)">
          Likely range of views
        </text>

        {points.map((p) => {
          const x = toX(p.simulated_price_inr);
          const yLow = toY(p.pred_low);
          const yMed = toY(p.pred_median);
          const yHigh = toY(p.pred_high);
          const color =
            p._group === "flagged"
              ? "#DC2626"
              : p._group === "backed"
              ? "#1E3A8A"
              : "#64748B";
          const isSel = selectedId === p.creator_id;
          return (
            <g
              key={p.creator_id}
              className="cursor-pointer"
              onClick={() => onSelectCreator(p)}
            >
              <line
                x1={x}
                y1={yHigh}
                x2={x}
                y2={yLow}
                stroke={color}
                strokeWidth={isSel ? 2.5 : 1.5}
                strokeOpacity={0.55}
              />
              <circle
                cx={x}
                cy={yMed}
                r={isSel ? 7 : 5}
                fill={color}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function Portfolio3DView({
  recommendations = [],
  skipped = [],
  onOpenCreator,
}) {
  const containerRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const [webglSupported] = useState(() => detectWebGL());
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const [axisLabels, setAxisLabels] = useState([]);

  const points = useMemo(() => {
    const map = new Map();
    recommendations.forEach((c) => {
      map.set(c.creator_id, { ...c, _group: "backed" });
    });
    skipped.forEach((c) => {
      if (!map.has(c.creator_id)) {
        map.set(c.creator_id, {
          ...c,
          _group: c.audit_status === "flagged" ? "flagged" : "skipped",
        });
      }
    });
    return Array.from(map.values());
  }, [recommendations, skipped]);

  const bounds = useMemo(() => {
    const maxPrice = Math.max(...points.map((p) => p.simulated_price_inr || 0), 100_000);
    const minPrice = Math.min(...points.map((p) => p.simulated_price_inr || 0), 5_000);
    const maxViews = Math.max(...points.map((p) => p.pred_high || 10_000), 10_000);
    const minViews = Math.min(...points.map((p) => p.pred_low || 500), 500);
    return {
      minPrice,
      maxPrice,
      minLogV: Math.log10(Math.max(100, minViews)),
      maxLogV: Math.log10(Math.max(1_000, maxViews)),
    };
  }, [points]);

  useEffect(() => {
    if (!webglSupported || !containerRef.current || points.length === 0) return;

    const mount = containerRef.current;
    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F4F6F9");

    const isNarrow = width < 520;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(
      isNarrow ? 15.5 : 11.5,
      isNarrow ? 10.2 : 8.2,
      isNarrow ? 16.0 : 12.2
    );
    cameraRef.current = camera;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "default" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false; // Never auto-rotate; calm scene + reduced motion safe
    controls.target.set(3.5, 3.0, 3.5);
    controls.update();
    controlsRef.current = controls;

    // Clean studio lighting matching light palette
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.75);
    dirLight.position.set(10, 14, 12);
    scene.add(dirLight);

    // Coordinate box axes (0..7 units per axis)
    const AXIS_LEN = 7;
    const grid = new THREE.GridHelper(AXIS_LEN, 7, 0xb8c4d4, 0xdce2ea);
    grid.position.set(AXIS_LEN / 2, 0, AXIS_LEN / 2);
    scene.add(grid);

    const makeAxisLine = (endVec, colorHex) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        endVec,
      ]);
      const mat = new THREE.LineBasicMaterial({ color: colorHex });
      return new THREE.Line(geo, mat);
    };
    scene.add(makeAxisLine(new THREE.Vector3(AXIS_LEN, 0, 0), 0x1e3a8a)); // X: Price
    scene.add(makeAxisLine(new THREE.Vector3(0, AXIS_LEN, 0), 0x0f172a)); // Y: Views
    scene.add(makeAxisLine(new THREE.Vector3(0, 0, AXIS_LEN), 0x475569)); // Z: Trust

    const scaleX = (price) =>
      ((price - bounds.minPrice) / Math.max(1, bounds.maxPrice - bounds.minPrice)) *
      (AXIS_LEN - 0.8) + 0.4;
    const scaleY = (views) => {
      const lv = Math.log10(Math.max(100, views));
      return (
        ((lv - bounds.minLogV) / Math.max(0.1, bounds.maxLogV - bounds.minLogV)) *
        (AXIS_LEN - 0.8) + 0.4
      );
    };
    const scaleZ = (trust) => Math.max(0, Math.min(1, trust ?? 0.8)) * (AXIS_LEN - 0.8) + 0.4;

    const interactives = [];
    const sphereGeo = new THREE.SphereGeometry(0.22, 20, 16);
    const boxGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const octGeo = new THREE.OctahedronGeometry(0.24, 0);

    const matBacked = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 });
    const matSkipped = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });
    const matFlagged = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });

    points.forEach((p) => {
      const x = scaleX(p.simulated_price_inr);
      const yLow = scaleY(p.pred_low);
      const yMed = scaleY(p.pred_median);
      const yHigh = scaleY(p.pred_high);
      const z = scaleZ(p.trust_score);

      const colorHex =
        p._group === "flagged" ? 0xdc2626 : p._group === "backed" ? 0x1e3a8a : 0x64748b;

      // Vertical p10-to-p90 uncertainty range line
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, yLow, z),
        new THREE.Vector3(x, yHigh, z),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.65,
      });
      scene.add(new THREE.Line(lineGeo, lineMat));

      // Small end caps at p10 and p90
      const capGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x - 0.1, yLow, z),
        new THREE.Vector3(x + 0.1, yLow, z),
        new THREE.Vector3(x - 0.1, yHigh, z),
        new THREE.Vector3(x + 0.1, yHigh, z),
      ]);
      scene.add(new THREE.LineSegments(capGeo, lineMat));

      // Creator marker (shape + color distinguish role cleanly)
      const geo =
        p._group === "flagged" ? octGeo : p._group === "backed" ? sphereGeo : boxGeo;
      const mat =
        p._group === "flagged" ? matFlagged : p._group === "backed" ? matBacked : matSkipped;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, yMed, z);
      mesh.userData = { creator: p };
      scene.add(mesh);
      interactives.push(mesh);
    });

    const axisAnchors = [
      {
        id: "x",
        text: isNarrow ? "X: Est. price (₹)" : `X: Estimated price, not a real quote (up to ${fmtInr(bounds.maxPrice)})`,
        pos: new THREE.Vector3(AXIS_LEN, 0.1, 0),
      },
      {
        id: "y",
        text: isNarrow ? "Y: Likely views" : "Y: Typical views and likely range",
        pos: new THREE.Vector3(0, AXIS_LEN + 0.25, 0),
      },
      {
        id: "z",
        text: isNarrow ? "Z: Trust" : "Z: Trust score (0.2 to 1.0)",
        pos: new THREE.Vector3(0, 0.1, AXIS_LEN),
      },
    ];

    const projectAnchors = () => {
      const w = mount.clientWidth || width;
      const h = mount.clientHeight || height;
      const padX = w < 520 ? 54 : 88;
      const projected = axisAnchors.map((a) => {
        const v = a.pos.clone().project(camera);
        const rawX = ((v.x + 1) / 2) * w;
        const rawY = ((-v.y + 1) / 2) * h;
        return {
          id: a.id,
          text: a.text,
          x: Math.min(w - padX, Math.max(padX, rawX)),
          y: Math.min(h - 20, Math.max(20, rawY)),
          visible: v.z < 1,
        };
      });
      setAxisLabels(projected);
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const pickAt = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactives, false);
      return hits.length > 0 ? hits[0].object.userData.creator : null;
    };

    const onPointerMove = (e) => {
      const hit = pickAt(e.clientX, e.clientY);
      setHovered(hit);
      renderer.domElement.style.cursor = hit ? "pointer" : "grab";
    };

    const onClick = (e) => {
      const hit = pickAt(e.clientX, e.clientY);
      if (hit) setSelected(hit);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);

    const renderScene = () => {
      projectAnchors();
      renderer.render(scene, camera);
    };

    const onResize = () => {
      const w = mount.clientWidth || width;
      const h = mount.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderScene();
    };
    window.addEventListener("resize", onResize);

    controls.enableDamping = false;
    controls.addEventListener("change", renderScene);
    renderScene();
    window.__sceneReady = true;

    return () => {
      window.__sceneReady = false;
      window.removeEventListener("resize", onResize);
      controls.removeEventListener("change", renderScene);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      controls.dispose();
      sphereGeo.dispose();
      boxGeo.dispose();
      octGeo.dispose();
      matBacked.dispose();
      matSkipped.dispose();
      matFlagged.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [webglSupported, points, bounds]);

  const handleResetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    const isNarrow = (containerRef.current?.clientWidth || 720) < 520;
    cameraRef.current.position.set(
      isNarrow ? 15.5 : 11.5,
      isNarrow ? 10.2 : 8.2,
      isNarrow ? 16.0 : 12.2
    );
    controlsRef.current.target.set(3.5, 3.0, 3.5);
    controlsRef.current.update();
  };

  if (!points.length) {
    return (
      <div className="max-w-4xl mx-auto surface-card p-6 text-xs text-[#475569]">
        Create or open a plan first to view your creator list in 3D.
      </div>
    );
  }

  const activeCreator = selected || hovered;

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A]">View your creator list in 3D</h1>
          <p className="text-xs text-[#475569] mt-0.5">
            Compare estimated price (not a real quote), typical views and likely range for one
            post, and trust score (how reliable past numbers look).
          </p>
        </div>

        {webglSupported && (
          <button
            type="button"
            onClick={handleResetCamera}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#EEF2F6] border border-[#DCE2EA] text-xs font-medium text-[#0F172A] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset view</span>
          </button>
        )}
      </div>

      {/* Non-color-only legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#334155]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1E3A8A]" aria-hidden="true" />
          <span>In your list ({recommendations.length}, circle)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#64748B]" aria-hidden="true" />
          <span>Left out for cost or fit (square)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rotate-45 bg-[#DC2626]" aria-hidden="true" />
          <span>Flagged in creator check (diamond)</span>
        </span>
      </div>

      {!webglSupported ? (
        <Portfolio2DFallback
          points={points}
          selectedId={selected?.creator_id}
          onSelectCreator={setSelected}
        />
      ) : (
        <div className="relative surface-card overflow-hidden h-[440px] sm:h-[500px]">
          <div ref={containerRef} className="w-full h-full" />

          {/* Readable projected axis labels */}
          {axisLabels.map(
            (lbl) =>
              lbl.visible && (
                <div
                  key={lbl.id}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-white/95 border border-[#DCE2EA] text-[11px] font-medium text-[#0F172A] whitespace-nowrap"
                  style={{ left: `${lbl.x}px`, top: `${lbl.y}px` }}
                >
                  {lbl.text}
                </div>
              )
          )}

          {/* Hover / selection pill */}
          {activeCreator && (
            <div className="absolute left-3 right-3 bottom-3 sm:left-auto sm:right-3 sm:w-80 rounded-xl bg-white border border-[#DCE2EA] p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#0F172A]" title={activeCreator.creator_id}>
                  {getCreatorDisplayName(activeCreator)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                    activeCreator._group === "flagged"
                      ? "bg-[#FEE2E2] text-[#991B1B]"
                      : activeCreator._group === "backed"
                      ? "bg-[#EFF4FF] text-[#1E3A8A]"
                      : "bg-[#EEF2F6] text-[#334155]"
                  }`}
                >
                  {activeCreator._group === "flagged" ? (
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>
                    {activeCreator._group === "flagged"
                      ? "Flagged"
                      : activeCreator._group === "backed"
                      ? "In your list"
                      : "Left out"}
                  </span>
                </span>
              </div>

              <div className="text-[#334155] tabular-nums">
                {fmtInr(activeCreator.simulated_price_inr)} estimated (not a real quote). Typical
                views <strong>{fmtViewsCompact(activeCreator.pred_median)}</strong>. Likely range{" "}
                {fmtViewsCompact(activeCreator.pred_low)} to{" "}
                {fmtViewsCompact(activeCreator.pred_high)} (one post).
              </div>

              <div className="text-[11px] text-[#475569]">
                Trust score {activeCreator.trust_score?.toFixed(2)} (how reliable past numbers
                look): {getTrustReason(activeCreator)}
              </div>

              {onOpenCreator && (
                <button
                  type="button"
                  onClick={() => onOpenCreator(activeCreator)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer pt-0.5"
                >
                  <span>Open in your creator list</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Keyboard-accessible creator selector strip (never requires mouse drag) */}
      <div className="surface-card p-3 space-y-2">
        <div className="text-xs font-medium text-[#334155]">
          Select a creator with your keyboard
        </div>
        <div className="flex flex-wrap gap-1.5">
          {points.map((p) => (
            <button
              key={p.creator_id}
              type="button"
              onClick={() => setSelected(p)}
              className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs border cursor-pointer tabular-nums ${
                selected?.creator_id === p.creator_id
                  ? "bg-[#EFF4FF] border-[#1E3A8A] text-[#1E3A8A] font-medium"
                  : "bg-[#F4F6F9] border-[#DCE2EA] text-[#334155] hover:border-[#B8C4D4]"
              }`}
            >
              {getCreatorDisplayName(p)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
