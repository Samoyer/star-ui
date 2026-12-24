import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export interface SaturnRingSegment {
  id: string;
  label: string;
  value: number;
  max?: number;
  unit?: string;
  color?: string;
}

export interface SaturnRingGaugeProps {
  segments?: SaturnRingSegment[];
  title?: string;
  subtitle?: string;
  tilt?: number;
  showShadow?: boolean;
  animated?: boolean;
  size?: number;
  showHeader?: boolean;
  className?: string;
}

const DEFAULT_SEGMENTS: SaturnRingSegment[] = [
  { id: "compute", label: "算力核心", value: 78, max: 100, unit: "%" },
  { id: "storage", label: "深空存储", value: 62, max: 100, unit: "%" },
  { id: "bandwidth", label: "射电带宽", value: 86, max: 100, unit: "%" },
  { id: "cache", label: "星历缓存", value: 44, max: 100, unit: "%" },
];

interface SaturnPalette {
  planetTop: string;
  planetMid: string;
  planetBottom: string;
  planetBand: string;
  rimGlow: string;
  track: string;
  ringColors: string[];
  dust: string;
}

// High-contrast, unmistakably distinguishable harmonic hues for adjacent ring bands
const SATURN_PALETTES: Record<StarTheme, SaturnPalette> = {
  "deep-space": {
    planetTop: "#dbe7ff",
    planetMid: "#4d67ab",
    planetBottom: "#141d3c",
    planetBand: "rgba(219, 231, 255, 0.16)",
    rimGlow: "rgba(124, 156, 255, 0.34)",
    track: "rgba(148, 169, 255, 0.14)",
    ringColors: ["#7c9cff", "#34d399", "#c084fc", "#fbbf24"],
    dust: "rgba(226, 235, 255, 0.72)",
  },
  observatory: {
    planetTop: "#fff0cb",
    planetMid: "#b58b4e",
    planetBottom: "#302110",
    planetBand: "rgba(255, 236, 189, 0.2)",
    rimGlow: "rgba(230, 192, 123, 0.32)",
    track: "rgba(230, 192, 123, 0.13)",
    ringColors: ["#e6c07b", "#7dd3fc", "#f59e0b", "#6ee7b7"],
    dust: "rgba(255, 242, 207, 0.75)",
  },
  nebula: {
    planetTop: "#fae8ff",
    planetMid: "#7042b5",
    planetBottom: "#1f0e3b",
    planetBand: "rgba(240, 171, 252, 0.18)",
    rimGlow: "rgba(192, 132, 252, 0.38)",
    track: "rgba(192, 132, 252, 0.14)",
    ringColors: ["#c084fc", "#22d3ee", "#f472b6", "#fde047"],
    dust: "rgba(245, 208, 254, 0.76)",
  },
  orbital: {
    planetTop: "#e0f2fe",
    planetMid: "#246e94",
    planetBottom: "#081c2c",
    planetBand: "rgba(186, 230, 253, 0.18)",
    rimGlow: "rgba(56, 189, 248, 0.34)",
    track: "rgba(56, 189, 248, 0.13)",
    ringColors: ["#38bdf8", "#34d399", "#fbbf24", "#e0f2fe"],
    dust: "rgba(186, 230, 253, 0.75)",
  },
};

interface IceParticle {
  angle: number;
  ringNorm: number;
  speed: number;
  size: number;
  alpha: number;
}

function createIceParticles(count: number): IceParticle[] {
  const arr: IceParticle[] = [];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 19283.3123;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    arr.push({
      angle: r1 * Math.PI * 2,
      ringNorm: 0.06 + r2 * 0.9,
      speed: 0.08 + (1 - r2) * 0.14,
      size: 0.65 + (i % 3) * 0.4,
      alpha: 0.3 + (i % 5) * 0.11,
    });
  }
  return arr;
}

const ROLL_RAD = -0.2;

export function SaturnRingGauge({
  segments = DEFAULT_SEGMENTS,
  title = "土星光环多维配额仪",
  subtitle = "悬停光环或图例点亮对应配额轨",
  tilt = 0.36,
  showShadow = true,
  animated = true,
  size = 260,
  showHeader = true,
  className,
}: SaturnRingGaugeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const tiltRef = useRef(tilt);
  const showShadowRef = useRef(showShadow);
  const animatedRef = useRef(animated);
  const redrawRef = useRef<(() => void) | null>(null);
  const particlesRef = useRef<IceParticle[]>(createIceParticles(68));
  const geomRef = useRef<{
    cx: number;
    cy: number;
    planetR: number;
    ringStart: number;
    ringEnd: number;
    cassiniGap: number;
    cassiniIdx: number;
    bandGap: number;
    bandThickness: number;
    sinTilt: number;
    dpr: number;
  } | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";

  const activeId = hoveredId ?? selectedId;

  const summaryText = useMemo(
    () =>
      segments
        .map((s) => `${s.label} ${Math.round((s.value / (s.max ?? 100)) * 100)}%`)
        .join("，"),
    [segments],
  );

  const activeIdx = useMemo(
    () => segments.findIndex((s) => s.id === activeId),
    [activeId, segments],
  );
  const activeSegment = activeIdx >= 0 ? segments[activeIdx] : null;

  useEffect(() => {
    activeIdRef.current = activeId;
    tiltRef.current = tilt;
    showShadowRef.current = showShadow;
    animatedRef.current = animated;
    redrawRef.current?.();
  }, [activeId, tilt, showShadow, animated]);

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

    const palette = SATURN_PALETTES[theme];
    let time = 0;
    let visible = true;
    let rafId = 0;
    let lastNow = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    const drawRingHalf = (
      isFront: boolean,
      ringStart: number,
      ringEnd: number,
      cassiniGap: number,
      cassiniIdx: number,
      bandGap: number,
      bandThickness: number,
      sinTilt: number,
      dpr: number,
    ) => {
      if (!ctx) return;
      const count = Math.max(1, segments.length);
      const startAngle = isFront ? 0 : Math.PI;
      const endAngle = isFront ? Math.PI : Math.PI * 2;
      const curActive = activeIdRef.current;

      // Subtle 0%, 25%, 50%, 75% radial calibration ticks along outer perimeter
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
      ctx.lineWidth = 1 * dpr;
      const tickAngles = [Math.PI, Math.PI * 0.5, 0, Math.PI * 1.5];
      for (const ta of tickAngles) {
        const onThisHalf = isFront ? ta >= 0 && ta <= Math.PI : ta >= Math.PI && ta <= Math.PI * 2;
        if (!onThisHalf) continue;
        const r0 = ringEnd + 2 * dpr;
        const r1 = ringEnd + 7 * dpr;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * r0, Math.sin(ta) * r0 * sinTilt);
        ctx.lineTo(Math.cos(ta) * r1, Math.sin(ta) * r1 * sinTilt);
        ctx.stroke();
      }
      ctx.restore();

      for (let i = 0; i < count; i++) {
        const seg = segments[i];
        const ratio = Math.max(0.04, Math.min(1, seg.value / (seg.max ?? 100)));
        const extraGap = i >= cassiniIdx ? cassiniGap : 0;
        const rInner = ringStart + extraGap + i * (bandThickness + bandGap);
        const isHighlighted = curActive === seg.id;
        const isDimmed = curActive !== null && !isHighlighted;
        const rMid = rInner + bandThickness * 0.5 + (isHighlighted ? 2 * dpr : 0);
        const rx = rMid;
        const ry = Math.max(2 * dpr, rMid * sinTilt);
        const color = seg.color ?? palette.ringColors[i % palette.ringColors.length];

        // Track ring with crisp dark inner separation border
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, startAngle, endAngle, false);
        ctx.strokeStyle = palette.track;
        ctx.lineWidth = bandThickness;
        ctx.globalAlpha = isDimmed ? 0.3 : 0.85;
        ctx.stroke();

        // Start at left equator (PI) sweeping counterclockwise across the front (PI -> 0) then rear (2PI -> PI)
        // Wait: in canvas ellipse coords, PI = left, PI/2 = front bottom, 0 = right, 3PI/2 = rear top.
        // Decreasing angle from PI -> PI - arcSpan goes smoothly across the FRONT first!
        const arcSpan = ratio * Math.PI * 2;
        const segStart = Math.PI; // left equator
        const segEnd = segStart - arcSpan; // sweeps across front (y > 0) for 0..50%, then rear for 50..100%

        const clampDrawCCW = (aStart: number, aEnd: number) => {
          // Draw segment from aEnd..aStart (increasing order) intersecting [startAngle, endAngle]
          const s = Math.max(aEnd, startAngle);
          const e = Math.min(aStart, endAngle);
          if (e <= s || !ctx) return;

          // Active value band
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, s, e, false);
          ctx.strokeStyle = color;
          ctx.lineWidth = bandThickness * (isHighlighted ? 1.08 : 0.9);
          ctx.lineCap = "butt";
          ctx.globalAlpha = isDimmed ? 0.22 : isFront ? 0.95 : 0.78;
          if (isHighlighted) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 12 * dpr;
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Thin crisp bright specular edge along outer rim of active arc for high readability
          const rimOffset = bandThickness * 0.42;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx + rimOffset, Math.max(2 * dpr, (rx + rimOffset) * sinTilt), 0, s, e, false);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
          ctx.lineWidth = 0.85 * dpr;
          ctx.globalAlpha = isDimmed ? 0.12 : isFront ? 0.72 : 0.42;
          ctx.stroke();
        };

        clampDrawCCW(segStart, segEnd);
        clampDrawCCW(segStart + Math.PI * 2, segEnd + Math.PI * 2);

        // Glowing orbital endpoint beacon dot at the exact leading tip of this ring's value arc
        const normTip = ((segEnd % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const tipOnFront = normTip >= 0 && normTip <= Math.PI;
        if (tipOnFront === isFront) {
          const tx = Math.cos(normTip) * rx;
          const ty = Math.sin(normTip) * ry;
          ctx.globalAlpha = isDimmed ? 0.28 : 1;
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = color;
          ctx.shadowBlur = (isHighlighted ? 10 : 6) * dpr;
          ctx.beginPath();
          ctx.arc(tx, ty, (isHighlighted ? 3.2 : 2.2) * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Cassini Division crisp dark gap
      if (count >= 2) {
        const divR = ringStart + cassiniIdx * (bandThickness + bandGap) + cassiniGap * 0.44 - bandGap * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, divR, Math.max(2 * dpr, divR * sinTilt), 0, startAngle, endAngle, false);
        ctx.strokeStyle = "rgba(2, 4, 12, 0.84)";
        ctx.lineWidth = Math.max(2.4 * dpr, cassiniGap * 0.52);
        ctx.stroke();
        ctx.restore();
      }

      // Sparkling ice micro-particles
      const particles = particlesRef.current;
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const normAng = (((p.angle + time * p.speed) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const onFront = normAng >= 0 && normAng <= Math.PI;
        if (onFront !== isFront) continue;
        const rr = ringStart + p.ringNorm * (ringEnd - ringStart);
        ctx.fillStyle = palette.dust;
        ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(time * 2.5 + i));
        ctx.beginPath();
        ctx.arc(Math.cos(normAng) * rr, Math.sin(normAng) * rr * sinTilt, p.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const draw = () => {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.max(1, w / Math.max(1, canvas.getBoundingClientRect().width || size));
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const sinTilt = Math.max(0.16, Math.min(0.6, tiltRef.current));
      const planetR = Math.min(w, h) * 0.2;
      const ringStart = planetR * 1.3;
      const ringEnd = Math.min(w * 0.45, h * 0.45 / Math.max(0.42, sinTilt * 1.36));
      const count = Math.max(1, segments.length);
      const cassiniGap = planetR * 0.2;
      const cassiniIdx = Math.max(1, Math.floor(count / 2));
      const bandGap = planetR * 0.085;
      const usableSpan = ringEnd - ringStart - cassiniGap;
      const bandThickness = Math.max(4.5 * dpr, (usableSpan - bandGap * (count - 1)) / count);

      geomRef.current = { cx, cy, planetR, ringStart, ringEnd, cassiniGap, cassiniIdx, bandGap, bandThickness, sinTilt, dpr };

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ROLL_RAD);

      // Soft atmospheric aura
      const aura = ctx.createRadialGradient(0, 0, planetR * 0.45, 0, 0, planetR * 2.05);
      aura.addColorStop(0, palette.rimGlow);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, planetR * 2.05, 0, Math.PI * 2);
      ctx.fill();

      // PASS 1: Back half of rings
      drawRingHalf(false, ringStart, ringEnd, cassiniGap, cassiniIdx, bandGap, bandThickness, sinTilt, dpr);

      // PASS 2: Feathered oblique planet umbra shadow cast strictly onto back-right ring plane
      if (showShadowRef.current) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-ringEnd * 1.2, -ringEnd * 1.2, ringEnd * 2.4, ringEnd * 1.2 + 2 * dpr);
        ctx.clip();

        ctx.beginPath();
        ctx.ellipse(0, 0, ringEnd + 3 * dpr, (ringEnd + 3 * dpr) * sinTilt, 0, Math.PI, Math.PI * 2, false);
        ctx.ellipse(0, 0, ringStart - 2 * dpr, (ringStart - 2 * dpr) * sinTilt, 0, Math.PI * 2, Math.PI, true);
        ctx.clip();

        const shadowGrad = ctx.createLinearGradient(planetR * 0.15, -planetR * 0.08, ringEnd * 0.88, -ringEnd * sinTilt * 0.72);
        shadowGrad.addColorStop(0, "rgba(2, 4, 14, 0.62)");
        shadowGrad.addColorStop(0.55, "rgba(2, 4, 14, 0.36)");
        shadowGrad.addColorStop(1, "rgba(2, 4, 14, 0)");
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.moveTo(planetR * 0.08, 3 * dpr);
        ctx.lineTo(planetR * 0.65, -ringEnd * 0.9);
        ctx.lineTo(ringEnd * 1.02, -ringEnd * 0.38);
        ctx.lineTo(planetR * 0.92, 3 * dpr);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // PASS 3: Gas giant sphere with zonal bands & limb darkening
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, planetR, 0, Math.PI * 2);
      ctx.clip();

      const bodyGrad = ctx.createRadialGradient(-planetR * 0.36, -planetR * 0.34, planetR * 0.12, 0, 0, planetR * 1.12);
      bodyGrad.addColorStop(0, palette.planetTop);
      bodyGrad.addColorStop(0.45, palette.planetMid);
      bodyGrad.addColorStop(1, palette.planetBottom);
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(-planetR, -planetR, planetR * 2, planetR * 2);

      ctx.fillStyle = palette.planetBand;
      const bandYs = [-0.52, -0.24, 0.05, 0.32, 0.56];
      const bandHs = [0.14, 0.18, 0.12, 0.16, 0.1];
      for (let i = 0; i < bandYs.length; i++) {
        ctx.fillRect(-planetR, planetR * bandYs[i], planetR * 2, planetR * bandHs[i]);
      }

      const shadeGrad = ctx.createRadialGradient(-planetR * 0.28, -planetR * 0.35, planetR * 0.4, planetR * 0.38, planetR * 0.35, planetR * 1.15);
      shadeGrad.addColorStop(0, "rgba(0,0,0,0)");
      shadeGrad.addColorStop(0.7, "rgba(2,4,14,0.18)");
      shadeGrad.addColorStop(1, "rgba(2,4,14,0.78)");
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(-planetR, -planetR, planetR * 2, planetR * 2);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, planetR, Math.PI * 0.9, Math.PI * 1.72);
      ctx.strokeStyle = palette.dust;
      ctx.lineWidth = 1.2 * dpr;
      ctx.globalAlpha = 0.55;
      ctx.stroke();
      ctx.restore();

      // PASS 4: Front half of rings sweeping over the planet equator
      drawRingHalf(true, ringStart, ringEnd, cassiniGap, cassiniIdx, bandGap, bandThickness, sinTilt, dpr);

      ctx.restore();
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
      if (animatedRef.current && !isReduced) {
        time += dt;
        draw();
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (isReduced || !animatedRef.current || document.hidden || !visible || rafId) return;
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
  }, [theme, isReduced, segments, size, animated]);

  const hitTestRing = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    const g = geomRef.current;
    if (!canvas || !g) return null;
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * g.dpr - g.cx;
    const y = (clientY - rect.top) * g.dpr - g.cy;
    // Un-rotate into local elliptical ring coordinates
    const c = Math.cos(-ROLL_RAD);
    const s = Math.sin(-ROLL_RAD);
    const lx = x * c - y * s;
    const ly = x * s + y * c;
    const rEll = Math.hypot(lx, ly / Math.max(0.12, g.sinTilt));
    for (let i = 0; i < segments.length; i++) {
      const extraGap = i >= g.cassiniIdx ? g.cassiniGap : 0;
      const rInner = g.ringStart + extraGap + i * (g.bandThickness + g.bandGap);
      const rOuter = rInner + g.bandThickness;
      if (rEll >= rInner - 2 * g.dpr && rEll <= rOuter + 2 * g.dpr) {
        return segments[i].id;
      }
    }
    return null;
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = hitTestRing(e.clientX, e.clientY);
    setHoveredId(hit);
    e.currentTarget.style.cursor = hit ? "pointer" : "default";
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = hitTestRing(e.clientX, e.clientY);
    if (hit) setSelectedId((prev) => (prev === hit ? null : hit));
  };

  const palette = SATURN_PALETTES[theme];

  return (
    <div ref={containerRef} className={cn("flex w-full flex-col gap-4", className)}>
      {showHeader ? (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-star-display text-lg font-medium text-[var(--star-text)]">{title}</h3>
            <p className="text-[13px] text-[var(--star-text-muted)]">{subtitle}</p>
          </div>
          <div className="font-star-mono text-right text-[13px]">
            {activeSegment ? (
              <span className="text-[var(--star-accent)]">
                {activeSegment.label} · {activeSegment.value}
                {activeSegment.unit ?? "%"} · 环轨 #{activeIdx + 1}
              </span>
            ) : (
              <span className="text-[var(--star-text-muted)]">卡西尼环缝 · {segments.length} 轨</span>
            )}
          </div>
        </div>
      ) : (
        <div className="flex justify-end font-star-mono text-[12px]">
          {activeSegment ? (
            <span className="text-[var(--star-accent)]">
              {activeSegment.label} · {activeSegment.value}
              {activeSegment.unit ?? "%"} · 环轨 #{activeIdx + 1}
            </span>
          ) : (
            <span className="text-[var(--star-text-muted)]">卡西尼环缝 · {segments.length} 轨</span>
          )}
        </div>
      )}

      <div className="relative mx-auto w-full" style={{ maxWidth: size * 1.48, height: size * 0.72 }}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${title}：${summaryText}`}
          onPointerMove={handleCanvasMove}
          onPointerLeave={() => setHoveredId(null)}
          onClick={handleCanvasClick}
          className="h-full w-full"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {segments.map((seg, i) => {
          const pct = Math.round((seg.value / (seg.max ?? 100)) * 100);
          const color = seg.color ?? palette.ringColors[i % palette.ringColors.length];
          const pressed = selectedId === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => setSelectedId((prev) => (prev === seg.id ? null : seg.id))}
              onMouseEnter={() => setHoveredId(seg.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(seg.id)}
              onBlur={() => setHoveredId(null)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[13px] transition-[border-color,background-color] duration-150",
                pressed || hoveredId === seg.id
                  ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_14%,var(--star-surface-elevated))] text-[var(--star-text)]"
                  : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="font-star-mono text-[var(--star-text)]">{pct}%</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
