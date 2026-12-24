import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export interface CelestialMarker {
  id: string;
  name: string;
  zhName?: string;
  raHours: number;
  decDeg: number;
  magnitude?: number;
  constellation?: string;
  meta?: string;
}

export interface CelestialGlobeProps {
  markers?: CelestialMarker[];
  selectedId?: string;
  onSelectMarker?: (marker: CelestialMarker) => void;
  showConstellations?: boolean;
  showEcliptic?: boolean;
  autoRotate?: boolean;
  size?: number;
  showHeader?: boolean;
  className?: string;
}

const DEFAULT_MARKERS: CelestialMarker[] = [
  { id: "vega", name: "Vega", zhName: "织女星", raHours: 18.62, decDeg: 38.78, magnitude: 0.03, constellation: "天琴座" },
  { id: "sirius", name: "Sirius", zhName: "天狼星", raHours: 6.75, decDeg: -16.72, magnitude: -1.46, constellation: "大犬座" },
  { id: "betelgeuse", name: "Betelgeuse", zhName: "参宿四", raHours: 5.92, decDeg: 7.41, magnitude: 0.42, constellation: "猎户座" },
  { id: "rigel", name: "Rigel", zhName: "参宿七", raHours: 5.24, decDeg: -8.2, magnitude: 0.13, constellation: "猎户座" },
  { id: "polaris", name: "Polaris", zhName: "北极星", raHours: 2.53, decDeg: 89.26, magnitude: 1.98, constellation: "小熊座" },
  { id: "deneb", name: "Deneb", zhName: "天津四", raHours: 20.69, decDeg: 45.28, magnitude: 1.25, constellation: "天鹅座" },
  { id: "altair", name: "Altair", zhName: "牛郎星", raHours: 19.85, decDeg: 8.87, magnitude: 0.76, constellation: "天鹰座" },
  { id: "antares", name: "Antares", zhName: "心宿二", raHours: 16.49, decDeg: -26.43, magnitude: 0.96, constellation: "天蝎座" },
];

// 6 real-coordinate classic constellations [raHours, decDeg] polylines
const CONSTELLATIONS: Array<{ name: string; lines: Array<Array<[number, number]>> }> = [
  {
    name: "Orion",
    lines: [
      [[5.92, 7.41], [5.42, 6.35], [5.24, -8.2], [5.8, -9.67], [5.92, 7.41]],
      [[5.6, -1.2], [5.53, -1.94], [5.45, -2.6]],
    ],
  },
  {
    name: "Ursa Major",
    lines: [
      [[11.06, 61.75], [11.03, 56.38], [11.9, 53.69], [12.26, 57.03], [12.9, 55.96], [13.4, 54.93], [13.79, 49.31]],
      [[11.06, 61.75], [12.26, 57.03]],
    ],
  },
  {
    name: "Cassiopeia",
    lines: [[[0.15, 59.15], [0.68, 56.54], [0.95, 60.72], [1.43, 60.24], [1.91, 63.67]]],
  },
  {
    name: "Cygnus",
    lines: [
      [[20.69, 45.28], [20.37, 40.26], [19.51, 27.96]],
      [[19.75, 45.13], [20.37, 40.26], [20.77, 33.97]],
    ],
  },
  {
    name: "Lyra",
    lines: [[[18.62, 38.78], [18.91, 32.69], [18.98, 33.36], [18.74, 37.6], [18.62, 38.78]]],
  },
  {
    name: "Scorpius",
    lines: [
      [[16.01, -22.62], [16.09, -19.8], [16.49, -26.43], [16.84, -34.29], [16.9, -38.05], [17.56, -37.1]],
    ],
  },
];

interface GlobePalette {
  domeInner: string;
  domeOuter: string;
  rim: string;
  gridFront: string;
  gridBack: string;
  ecliptic: string;
  constellation: string;
  star: string;
  accent: string;
}

const GLOBE_PALETTES: Record<StarTheme, GlobePalette> = {
  "deep-space": {
    domeInner: "#121b3d",
    domeOuter: "#05091a",
    rim: "rgba(124, 156, 255, 0.52)",
    gridFront: "rgba(148, 169, 255, 0.22)",
    gridBack: "rgba(148, 169, 255, 0.06)",
    ecliptic: "rgba(250, 204, 21, 0.52)",
    constellation: "rgba(167, 139, 250, 0.65)",
    star: "#eef2ff",
    accent: "#7c9cff",
  },
  observatory: {
    domeInner: "#181e2d",
    domeOuter: "#070a12",
    rim: "rgba(230, 192, 123, 0.5)",
    gridFront: "rgba(230, 192, 123, 0.2)",
    gridBack: "rgba(230, 192, 123, 0.06)",
    ecliptic: "rgba(230, 192, 123, 0.62)",
    constellation: "rgba(159, 180, 217, 0.68)",
    star: "#fff2cf",
    accent: "#e6c07b",
  },
  nebula: {
    domeInner: "#1d1038",
    domeOuter: "#070314",
    rim: "rgba(192, 132, 252, 0.56)",
    gridFront: "rgba(192, 132, 252, 0.2)",
    gridBack: "rgba(192, 132, 252, 0.06)",
    ecliptic: "rgba(34, 211, 238, 0.56)",
    constellation: "rgba(244, 114, 182, 0.65)",
    star: "#f5f0ff",
    accent: "#22d3ee",
  },
  orbital: {
    domeInner: "#0b2238",
    domeOuter: "#030a14",
    rim: "rgba(56, 189, 248, 0.56)",
    gridFront: "rgba(56, 189, 248, 0.22)",
    gridBack: "rgba(56, 189, 248, 0.06)",
    ecliptic: "rgba(186, 230, 253, 0.56)",
    constellation: "rgba(56, 189, 248, 0.72)",
    star: "#e0f2fe",
    accent: "#38bdf8",
  },
};

function raDecToVec(raHours: number, decDeg: number): [number, number, number] {
  const ra = (raHours / 24) * Math.PI * 2;
  const dec = (decDeg * Math.PI) / 180;
  const cd = Math.cos(dec);
  return [cd * Math.sin(ra), Math.sin(dec), cd * Math.cos(ra)];
}

function projectPoint(
  vec: [number, number, number],
  yaw: number,
  pitch: number,
  radius: number,
  cx: number,
  cy: number,
) {
  const [x, y, z] = vec;
  // Rotate around Y (yaw)
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const x1 = x * cyaw + z * syaw;
  const z1 = -x * syaw + z * cyaw;
  // Rotate around X (pitch)
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp;
  return { x: cx + x1 * radius, y: cy - y2 * radius, z: z2 };
}

function formatRa(raHours: number) {
  const h = Math.floor(((raHours % 24) + 24) % 24);
  const m = Math.round((raHours - Math.floor(raHours)) * 60);
  return `${String(h).padStart(2, "0")}h ${String(m % 60).padStart(2, "0")}m`;
}

export function CelestialGlobe({
  markers = DEFAULT_MARKERS,
  selectedId,
  onSelectMarker,
  showConstellations = true,
  showEcliptic = true,
  autoRotate = true,
  size = 280,
  showHeader = true,
  className,
}: CelestialGlobeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const yawRef = useRef(-1.25);
  const pitchRef = useRef(0.32);
  const velYawRef = useRef(0);
  const targetRef = useRef<{ yaw: number; pitch: number } | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const hoveredIdRef = useRef<string | null>(null);
  const propsRef = useRef({ showConstellations, showEcliptic, autoRotate });
  const redrawRef = useRef<(() => void) | null>(null);
  const projectedMarkersRef = useRef<Array<{ marker: CelestialMarker; x: number; y: number; z: number }>>([]);

  const [internalSelected, setInternalSelected] = useState<string>(selectedId ?? markers[0]?.id ?? "");
  const activeSelectedId = selectedId ?? internalSelected;

  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";

  const activeMarker = useMemo(
    () => markers.find((m) => m.id === activeSelectedId) ?? markers[0] ?? null,
    [markers, activeSelectedId],
  );

  useEffect(() => {
    propsRef.current = { showConstellations, showEcliptic, autoRotate };
    redrawRef.current?.();
  }, [showConstellations, showEcliptic, autoRotate]);

  const focusMarker = (marker: CelestialMarker) => {
    setInternalSelected(marker.id);
    const raRad = (marker.raHours / 24) * Math.PI * 2;
    targetRef.current = {
      yaw: -raRad,
      pitch: Math.max(-1.05, Math.min(1.05, (marker.decDeg * Math.PI) / 180)),
    };
    onSelectMarker?.(marker);
    if (isReduced) {
      yawRef.current = targetRef.current.yaw;
      pitchRef.current = targetRef.current.pitch;
      targetRef.current = null;
      redrawRef.current?.();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const palette = GLOBE_PALETTES[theme];
    let visible = true;
    let rafId = 0;
    let lastNow = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    const drawCurve = (vecs: Array<[number, number, number]>, yaw: number, pitch: number, radius: number, cx: number, cy: number, colorFront: string, colorBack: string, lw: number, dashed = false) => {
      if (!ctx) return;
      ctx.save();
      ctx.lineWidth = lw;
      if (dashed) ctx.setLineDash([4 * lw, 4 * lw]);
      for (let i = 1; i < vecs.length; i++) {
        const a = projectPoint(vecs[i - 1], yaw, pitch, radius, cx, cy);
        const b = projectPoint(vecs[i], yaw, pitch, radius, cx, cy);
        const front = (a.z + b.z) * 0.5 >= 0;
        ctx.strokeStyle = front ? colorFront : colorBack;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    };

    const draw = () => {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.max(1, w / Math.max(1, canvas.getBoundingClientRect().width || size));
      const cx = w * 0.5;
      const cy = h * 0.5;
      const radius = Math.min(w, h) * 0.44;
      const yaw = yawRef.current;
      const pitch = pitchRef.current;
      const { showConstellations: showConst, showEcliptic: showEcl } = propsRef.current;

      ctx.clearRect(0, 0, w, h);

      // Sphere atmospheric backdrop
      const dome = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius * 1.04);
      dome.addColorStop(0, palette.domeInner);
      dome.addColorStop(1, palette.domeOuter);
      ctx.fillStyle = dome;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Declination parallels (-60, -30, 0, +30, +60)
      const decs = [-60, -30, 0, 30, 60];
      for (const dec of decs) {
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i <= 48; i++) pts.push(raDecToVec((i / 48) * 24, dec));
        drawCurve(pts, yaw, pitch, radius, cx, cy, dec === 0 ? palette.rim : palette.gridFront, palette.gridBack, (dec === 0 ? 1.2 : 0.8) * dpr);
      }

      // RA meridians (every 2h)
      for (let ra = 0; ra < 24; ra += 2) {
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i <= 24; i++) pts.push(raDecToVec(ra, -90 + (i / 24) * 180));
        drawCurve(pts, yaw, pitch, radius, cx, cy, palette.gridFront, palette.gridBack, 0.8 * dpr);
      }

      // Tilted 23.4 deg Ecliptic circle
      if (showEcl) {
        const tilt = (23.44 * Math.PI) / 180;
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const x = Math.sin(a);
          const y0 = 0;
          const z0 = Math.cos(a);
          const y = y0 * Math.cos(tilt) + x * Math.sin(tilt);
          const x2 = x * Math.cos(tilt) - y0 * Math.sin(tilt);
          pts.push([x2, y, z0]);
        }
        drawCurve(pts, yaw, pitch, radius, cx, cy, palette.ecliptic, "rgba(255,255,255,0.06)", 1.15 * dpr, true);
      }

      // 6 classic constellations
      if (showConst) {
        for (const c of CONSTELLATIONS) {
          for (const poly of c.lines) {
            const vecs = poly.map(([ra, dec]) => raDecToVec(ra, dec));
            drawCurve(vecs, yaw, pitch, radius, cx, cy, palette.constellation, "rgba(255,255,255,0.05)", 1.25 * dpr);
          }
        }
      }

      // Project & depth-sort markers
      const projected = markers
        .map((marker) => {
          const p = projectPoint(raDecToVec(marker.raHours, marker.decDeg), yaw, pitch, radius, cx, cy);
          return { marker, ...p };
        })
        .sort((a, b) => a.z - b.z);
      projectedMarkersRef.current = projected;

      for (const item of projected) {
        const isFront = item.z >= -0.05;
        const isSel = item.marker.id === activeSelectedId;
        const isHov = item.marker.id === hoveredIdRef.current;
        const r = (isSel || isHov ? 4.4 : 3.2) * dpr;

        ctx.save();
        ctx.globalAlpha = isFront ? 1 : 0.25;
        if (isSel || isHov) {
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1.4 * dpr;
          ctx.beginPath();
          ctx.arc(item.x, item.y, r + 4.5 * dpr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isSel ? palette.accent : palette.star;
        ctx.shadowColor = palette.accent;
        ctx.shadowBlur = isFront ? 10 * dpr : 0;
        ctx.beginPath();
        ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (isFront && (isSel || isHov || (item.marker.magnitude ?? 2) < 0.8)) {
          ctx.shadowBlur = 0;
          ctx.font = `${Math.round(10.5 * dpr)}px "Plus Jakarta Sans", "PingFang SC", sans-serif`;
          ctx.fillStyle = palette.star;
          ctx.fillText(item.marker.zhName ?? item.marker.name, item.x + 8 * dpr, item.y + 3.5 * dpr);
        }
        ctx.restore();
      }

      // Outer celestial sphere brass/glow rim
      ctx.strokeStyle = palette.rim;
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    };

    redrawRef.current = draw;
    resize();
    draw();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            draw();
          })
        : null;
    ro?.observe(canvas);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) * 0.001);
      lastNow = now;
      if (!dragRef.current.active) {
        if (targetRef.current) {
          let dy = targetRef.current.yaw - yawRef.current;
          while (dy > Math.PI) dy -= Math.PI * 2;
          while (dy < -Math.PI) dy += Math.PI * 2;
          const dp = targetRef.current.pitch - pitchRef.current;
          yawRef.current += dy * Math.min(1, dt * 6);
          pitchRef.current += dp * Math.min(1, dt * 6);
          if (Math.abs(dy) < 0.01 && Math.abs(dp) < 0.01) targetRef.current = null;
        } else if (Math.abs(velYawRef.current) > 0.001) {
          yawRef.current += velYawRef.current * dt;
          velYawRef.current *= Math.pow(0.08, dt);
        } else if (propsRef.current.autoRotate && !isReduced) {
          yawRef.current += dt * 0.14;
        }
      }
      draw();
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (isReduced || document.hidden || !visible || rafId) return;
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(loop);
    };
    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
              if (visible) startLoop();
              else stopLoop();
            },
            { threshold: 0.05 },
          )
        : null;
    io?.observe(container);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    document.addEventListener("visibilitychange", onVisibility);
    startLoop();

    return () => {
      redrawRef.current = null;
      stopLoop();
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [theme, isReduced, markers, activeSelectedId, size]);

  const hitTestMarker = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const dpr = canvas.width / Math.max(1, rect.width);
    const x = (clientX - rect.left) * dpr;
    const y = (clientY - rect.top) * dpr;
    const hitR = 16 * dpr;
    let best: CelestialMarker | null = null;
    let bestDist = hitR;
    for (const item of projectedMarkersRef.current) {
      if (item.z < -0.05) continue;
      const d = Math.hypot(item.x - x, item.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = item.marker;
      }
    }
    return best;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    targetRef.current = null;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      yawRef.current += dx * 0.009;
      pitchRef.current = Math.max(-1.25, Math.min(1.25, pitchRef.current + dy * 0.008));
      velYawRef.current = dx * 0.25;
      if (isReduced) redrawRef.current?.();
      return;
    }
    const hit = hitTestMarker(e.clientX, e.clientY);
    hoveredIdRef.current = hit?.id ?? null;
    e.currentTarget.style.cursor = hit ? "pointer" : "grab";
    if (isReduced) redrawRef.current?.();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      const hit = hitTestMarker(e.clientX, e.clientY);
      if (hit && Math.abs(velYawRef.current) < 0.8) {
        focusMarker(hit);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const step = 0.14;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      yawRef.current -= step;
      targetRef.current = null;
      redrawRef.current?.();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      yawRef.current += step;
      targetRef.current = null;
      redrawRef.current?.();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      pitchRef.current = Math.min(1.25, pitchRef.current + step);
      targetRef.current = null;
      redrawRef.current?.();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      pitchRef.current = Math.max(-1.25, pitchRef.current - step);
      targetRef.current = null;
      redrawRef.current?.();
    }
  };

  return (
    <div ref={containerRef} className={cn("flex w-full flex-col gap-4", className)}>
      {showHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-star-display text-lg font-medium text-[var(--star-text)]">
              3D 交互天球仪
            </h3>
            <p className="text-[13px] text-[var(--star-text-muted)]">
              拖拽旋转天球，或点击亮星定位赤经/赤纬坐标
            </p>
          </div>
          {activeMarker ? (
            <div className="text-right font-star-mono text-[13px]">
              <p className="text-[var(--star-accent)]">{activeMarker.zhName ?? activeMarker.name}</p>
              <p className="text-[var(--star-text-muted)]">
                RA {formatRa(activeMarker.raHours)} · Dec {activeMarker.decDeg >= 0 ? "+" : ""}
                {activeMarker.decDeg.toFixed(1)}°
              </p>
            </div>
          ) : null}
        </div>
      ) : activeMarker ? (
        <div className="flex justify-end font-star-mono text-[12px]">
          <div className="text-right">
            <p className="text-[var(--star-accent)]">{activeMarker.zhName ?? activeMarker.name}</p>
            <p className="text-[var(--star-text-muted)]">
              RA {formatRa(activeMarker.raHours)} · Dec {activeMarker.decDeg >= 0 ? "+" : ""}
              {activeMarker.decDeg.toFixed(1)}°
            </p>
          </div>
        </div>
      ) : null}

      <div className="mx-auto w-full" style={{ maxWidth: size, height: size }}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="application"
          aria-label="3D 交互天球仪：使用方向键旋转星图，或在下方按钮选择目标亮星"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="h-full w-full touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-accent)]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {markers.slice(0, 6).map((m) => {
          const isSel = m.id === activeSelectedId;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={isSel}
              onClick={() => focusMarker(m)}
              className={cn(
                "cursor-pointer rounded-full border px-2.5 py-1 text-[13px] transition-[border-color,background-color,color] duration-150",
                isSel
                  ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_20%,var(--star-surface-elevated))] text-[var(--star-text)]"
                  : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
              )}
            >
              {m.zhName ?? m.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
