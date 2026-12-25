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
  planetPole: string;
  planetLight: string;
  planetMid: string;
  planetDark: string;
  planetBands: string[];
  rimGlow: string;
  rimHighlight: string;
  trackEmpty: string;
  trackGuide: string;
  rulerText: string;
  ringColors: string[];
  dust: string;
}

// High-clarity, distinct, harmonious observatory palettes per theme
const SATURN_PALETTES: Record<StarTheme, SaturnPalette> = {
  "deep-space": {
    planetPole: "#242f52",
    planetLight: "#c4d4f2",
    planetMid: "#4d6191",
    planetDark: "#0b0f20",
    planetBands: [
      "rgba(196, 212, 242, 0.2)",
      "rgba(104, 155, 255, 0.14)",
      "rgba(220, 232, 255, 0.16)",
      "rgba(28, 38, 68, 0.26)",
      "rgba(183, 139, 250, 0.12)",
    ],
    rimGlow: "rgba(104, 155, 255, 0.22)",
    rimHighlight: "rgba(219, 231, 255, 0.65)",
    trackEmpty: "rgba(148, 169, 218, 0.08)",
    trackGuide: "rgba(189, 214, 255, 0.2)",
    rulerText: "rgba(219, 231, 255, 0.56)",
    ringColors: ["#689bff", "#2fd4a8", "#b78bfa", "#f0b85b"],
    dust: "rgba(226, 236, 255, 0.78)",
  },
  observatory: {
    planetPole: "#42301e",
    planetLight: "#f4e1b8",
    planetMid: "#ab834b",
    planetDark: "#191109",
    planetBands: [
      "rgba(244, 225, 184, 0.26)",
      "rgba(196, 152, 86, 0.18)",
      "rgba(255, 238, 202, 0.2)",
      "rgba(96, 66, 34, 0.26)",
      "rgba(230, 194, 128, 0.14)",
    ],
    rimGlow: "rgba(230, 194, 128, 0.22)",
    rimHighlight: "rgba(255, 243, 212, 0.7)",
    trackEmpty: "rgba(230, 194, 128, 0.08)",
    trackGuide: "rgba(245, 226, 186, 0.2)",
    rulerText: "rgba(255, 240, 204, 0.58)",
    ringColors: ["#e6c280", "#5ec2e8", "#e08a58", "#6ee7b7"],
    dust: "rgba(255, 244, 214, 0.8)",
  },
  nebula: {
    planetPole: "#2e194d",
    planetLight: "#eedcff",
    planetMid: "#6f48a8",
    planetDark: "#120821",
    planetBands: [
      "rgba(238, 220, 255, 0.22)",
      "rgba(199, 146, 255, 0.16)",
      "rgba(34, 211, 238, 0.12)",
      "rgba(54, 24, 88, 0.26)",
      "rgba(244, 114, 182, 0.14)",
    ],
    rimGlow: "rgba(199, 146, 255, 0.26)",
    rimHighlight: "rgba(245, 222, 255, 0.68)",
    trackEmpty: "rgba(199, 146, 255, 0.08)",
    trackGuide: "rgba(233, 213, 255, 0.2)",
    rulerText: "rgba(245, 222, 255, 0.58)",
    ringColors: ["#c792ff", "#22d3ee", "#f472b6", "#facc15"],
    dust: "rgba(246, 222, 255, 0.8)",
  },
  orbital: {
    planetPole: "#0d2b3e",
    planetLight: "#d4eeff",
    planetMid: "#2c6d92",
    planetDark: "#05121d",
    planetBands: [
      "rgba(212, 238, 255, 0.22)",
      "rgba(56, 189, 248, 0.16)",
      "rgba(52, 211, 153, 0.12)",
      "rgba(12, 46, 70, 0.26)",
      "rgba(167, 139, 250, 0.14)",
    ],
    rimGlow: "rgba(56, 189, 248, 0.22)",
    rimHighlight: "rgba(218, 242, 255, 0.68)",
    trackEmpty: "rgba(186, 230, 253, 0.08)",
    trackGuide: "rgba(205, 234, 255, 0.2)",
    rulerText: "rgba(210, 240, 255, 0.58)",
    ringColors: ["#38bdf8", "#34d399", "#a78bfa", "#fbbf24"],
    dust: "rgba(210, 240, 255, 0.8)",
  },
};

interface IceParticle {
  angle: number;
  ringNorm: number;
  speed: number;
  size: number;
  alpha: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface EndpointCallout {
  id: string;
  label: string;
  pct: number;
  color: string;
  tipX: number;
  tipY: number;
  lx: number;
  ly: number;
  isHighlighted: boolean;
  isDimmed: boolean;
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
      ringNorm: 0.04 + r2 * 0.94,
      speed: 0.05 + (1 - r2) * 0.09,
      size: 0.5 + (i % 3) * 0.24,
      alpha: 0.2 + (i % 5) * 0.09,
    });
  }
  return arr;
}

function createBgStars(count: number): BgStar[] {
  const arr: BgStar[] = [];
  for (let i = 0; i < count; i++) {
    const sx = Math.sin(i * 31.73 + 1.4) * 43758.5453;
    const sy = Math.sin(i * 91.17 + 7.2) * 19283.3123;
    arr.push({
      x: sx - Math.floor(sx),
      y: sy - Math.floor(sy),
      r: 0.55 + (i % 3) * 0.26,
      alpha: 0.14 + (i % 4) * 0.09,
    });
  }
  return arr;
}

// Gentle tilt keeps unmistakable Saturn 3D look while opening the rear half for 50–100% reading
const ROLL_RAD = -0.15;
const BG_STARS = createBgStars(22);

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim();
  if (!clean.startsWith("#")) return clean;
  const full =
    clean.length === 4
      ? `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`
      : clean;
  const num = parseInt(full.slice(1, 7), 16);
  if (Number.isNaN(num)) return clean;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function clampRatio(seg: SaturnRingSegment): number {
  const max = seg.max ?? 100;
  if (max <= 0) return 0;
  return Math.max(0.02, Math.min(1, seg.value / max));
}

function rotatePoint(lx: number, ly: number, rad: number, cx: number, cy: number) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: cx + lx * c - ly * s,
    y: cy + lx * s + ly * c,
  };
}

export function SaturnRingGauge({
  segments = DEFAULT_SEGMENTS,
  title = "土星光环多维配额仪",
  subtitle = "悬停光环或图例点亮对应配额轨",
  tilt = 0.44,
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
  const segmentsRef = useRef(segments);
  const displayedRatiosRef = useRef<number[]>(segments.map(clampRatio));
  const targetRatiosRef = useRef<number[]>(segments.map(clampRatio));
  const ensureLoopRef = useRef<(() => void) | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);
  const particlesRef = useRef<IceParticle[]>(createIceParticles(72));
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
    segmentsRef.current = segments;
    const nextTargets = segments.map(clampRatio);
    targetRatiosRef.current = nextTargets;
    if (displayedRatiosRef.current.length !== nextTargets.length || isReduced) {
      displayedRatiosRef.current = [...nextTargets];
    }
    redrawRef.current?.();
    ensureLoopRef.current?.();
  }, [segments, isReduced]);

  useEffect(() => {
    activeIdRef.current = activeId;
    tiltRef.current = tilt;
    showShadowRef.current = showShadow;
    animatedRef.current = animated;
    redrawRef.current?.();
    ensureLoopRef.current?.();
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
      segs: SaturnRingSegment[],
      ratios: number[],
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
      const count = Math.max(1, segs.length);
      const startAngle = isFront ? 0 : Math.PI;
      const endAngle = isFront ? Math.PI : Math.PI * 2;
      const curActive = activeIdRef.current;

      // Subtle angular tick marks on outer perimeter
      ctx.save();
      const tickAngles = isFront ? [Math.PI, Math.PI * 0.5, 0] : [Math.PI * 1.5];
      for (const ta of tickAngles) {
        const isOrigin = ta === Math.PI;
        ctx.strokeStyle = isOrigin ? palette.rimHighlight : "rgba(255, 255, 255, 0.28)";
        ctx.lineWidth = (isOrigin ? 1.2 : 0.9) * dpr;
        const r0 = isOrigin ? ringStart - 4 * dpr : ringEnd + 3 * dpr;
        const r1 = ringEnd + 9 * dpr;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * r0, Math.sin(ta) * r0 * sinTilt);
        ctx.lineTo(Math.cos(ta) * r1, Math.sin(ta) * r1 * sinTilt);
        ctx.stroke();
      }
      ctx.restore();

      for (let i = 0; i < count; i++) {
        const seg = segs[i];
        const ratio = ratios[i] ?? clampRatio(seg);
        const extraGap = i >= cassiniIdx ? cassiniGap : 0;
        const rInner = ringStart + extraGap + i * (bandThickness + bandGap);
        const isHighlighted = curActive === seg.id;
        const isDimmed = curActive !== null && !isHighlighted;
        const rMid = rInner + bandThickness * 0.5;
        const rx = rMid;
        const ry = Math.max(2 * dpr, rMid * sinTilt);
        const color = seg.color ?? palette.ringColors[i % palette.ringColors.length];

        ctx.save();
        // 1. Quiet dark unfilled groove + faint dashed guide (high figure-ground separation)
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, startAngle, endAngle, false);
        ctx.strokeStyle = palette.trackEmpty;
        ctx.lineWidth = bandThickness;
        ctx.globalAlpha = isDimmed ? 0.35 : 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.setLineDash([2 * dpr, 4 * dpr]);
        ctx.ellipse(0, 0, rx, ry, 0, startAngle, endAngle, false);
        ctx.strokeStyle = palette.trackGuide;
        ctx.lineWidth = 0.7 * dpr;
        ctx.globalAlpha = isDimmed ? 0.16 : 0.65;
        ctx.stroke();
        ctx.setLineDash([]);

        // Sweep clockwise from left equator (PI -> PI/2 front -> 0 right -> 3PI/2 rear -> PI)
        const arcSpan = ratio * Math.PI * 2;
        const segStart = Math.PI;
        const segEnd = segStart - arcSpan;

        const drawArcSlice = (aStart: number, aEnd: number) => {
          const s = Math.max(aEnd, startAngle);
          const e = Math.min(aStart, endAngle);
          if (e <= s || !ctx) return;

          // Keep rear active arcs clearly readable (0.84 vs 1.0 front)
          const depthAlpha = isDimmed ? 0.2 : isHighlighted ? 1 : isFront ? 1 : 0.84;

          // 2. Translucent rich body fill
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, s, e, false);
          ctx.strokeStyle = hexToRgba(color, isHighlighted ? 0.44 : 0.34);
          ctx.lineWidth = bandThickness * (isHighlighted ? 1.08 : 0.96);
          ctx.lineCap = "butt";
          ctx.globalAlpha = depthAlpha;
          if (isHighlighted) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 14 * dpr;
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          // 3. Crisp luminous Cassini micro-ringlets inside the filled arc
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, s, e, false);
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.4 * dpr, bandThickness * 0.44);
          ctx.globalAlpha = depthAlpha * 0.94;
          ctx.stroke();

          // Specular white-tinted outer hairline for instant boundary sharpness
          const rimR = rMid + bandThickness * 0.34;
          ctx.beginPath();
          ctx.ellipse(0, 0, rimR, Math.max(2 * dpr, rimR * sinTilt), 0, s, e, false);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = Math.max(0.75 * dpr, 0.85 * dpr);
          ctx.globalAlpha = depthAlpha * (isFront ? 0.62 : 0.42);
          ctx.stroke();
        };

        drawArcSlice(segStart, segEnd);
        drawArcSlice(segStart + Math.PI * 2, segEnd + Math.PI * 2);

        // 4. Radiant comet-head tip dot on this ring half
        const normTip = ((segEnd % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const tipOnFront = normTip >= 0 && normTip <= Math.PI;
        if (tipOnFront === isFront) {
          const tx = Math.cos(normTip) * rx;
          const ty = Math.sin(normTip) * ry;
          const haloR = (isHighlighted ? 9.5 : 6.5) * dpr;
          const tipGlow = ctx.createRadialGradient(tx, ty, 0, tx, ty, haloR);
          tipGlow.addColorStop(0, "rgba(255, 255, 255, 1)");
          tipGlow.addColorStop(0.38, hexToRgba(color, 0.72));
          tipGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.globalAlpha = isDimmed ? 0.25 : 1;
          ctx.fillStyle = tipGlow;
          ctx.beginPath();
          ctx.arc(tx, ty, haloR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(tx, ty, (isHighlighted ? 2.8 : 2.1) * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Prominent Cassini Division dark void gap between inner 2 & outer 2 bands
      if (count >= 2) {
        const divR =
          ringStart + cassiniIdx * (bandThickness + bandGap) + cassiniGap * 0.46 - bandGap * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, divR, Math.max(2 * dpr, divR * sinTilt), 0, startAngle, endAngle, false);
        ctx.strokeStyle = "rgba(3, 5, 14, 0.92)";
        ctx.lineWidth = Math.max(3 * dpr, cassiniGap * 0.62);
        ctx.stroke();

        const innerEdge = divR - cassiniGap * 0.36;
        const outerEdge = divR + cassiniGap * 0.36;
        ctx.strokeStyle = palette.dust;
        ctx.lineWidth = 0.6 * dpr;
        ctx.globalAlpha = isFront ? 0.26 : 0.16;
        ctx.beginPath();
        ctx.ellipse(0, 0, innerEdge, Math.max(2 * dpr, innerEdge * sinTilt), 0, startAngle, endAngle, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, outerEdge, Math.max(2 * dpr, outerEdge * sinTilt), 0, startAngle, endAngle, false);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle orbiting ice micro-particles
      const particles = particlesRef.current;
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const normAng = (((p.angle + time * p.speed) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const onFront = normAng >= 0 && normAng <= Math.PI;
        if (onFront !== isFront) continue;
        const rr = ringStart + p.ringNorm * (ringEnd - ringStart);
        ctx.fillStyle = palette.dust;
        ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(time * 2.1 + i * 1.1));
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
      const segs = segmentsRef.current;
      const ratios = displayedRatiosRef.current;
      const curActive = activeIdRef.current;

      ctx.clearRect(0, 0, w, h);

      // Subtle distant starfield
      ctx.save();
      for (let i = 0; i < BG_STARS.length; i++) {
        const st = BG_STARS[i];
        ctx.fillStyle = palette.dust;
        ctx.globalAlpha = st.alpha * (0.78 + 0.22 * Math.sin(time * 1.4 + i));
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const cx = w * 0.5;
      const cy = h * 0.52;
      const sinTilt = Math.max(0.24, Math.min(0.62, tiltRef.current));
      const planetR = Math.min(w, h) * 0.165;
      const ringStart = planetR * 1.32;
      const ringEnd = Math.min(w * 0.37, h * 0.39 / Math.max(0.46, sinTilt * 1.24));
      const count = Math.max(1, segs.length);
      const cassiniGap = planetR * 0.24;
      const cassiniIdx = Math.max(1, Math.floor(count / 2));
      const bandGap = planetR * 0.11;
      const usableSpan = ringEnd - ringStart - cassiniGap;
      const bandThickness = Math.max(5 * dpr, (usableSpan - bandGap * (count - 1)) / count);

      geomRef.current = {
        cx,
        cy,
        planetR,
        ringStart,
        ringEnd,
        cassiniGap,
        cassiniIdx,
        bandGap,
        bandThickness,
        sinTilt,
        dpr,
      };

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ROLL_RAD);

      // Soft celestial aura behind planet
      const aura = ctx.createRadialGradient(0, 0, planetR * 0.5, 0, 0, planetR * 2.15);
      aura.addColorStop(0, palette.rimGlow);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, planetR * 2.15, 0, Math.PI * 2);
      ctx.fill();

      // PASS 1: Rear half of rings
      drawRingHalf(false, segs, ratios, ringStart, ringEnd, cassiniGap, cassiniIdx, bandGap, bandThickness, sinTilt, dpr);

      // PASS 2: Lightened planet umbra shadow (keeps rear 60–90% arcs crystal clear)
      if (showShadowRef.current) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, ringEnd + 4 * dpr, (ringEnd + 4 * dpr) * sinTilt, 0, Math.PI, Math.PI * 2, false);
        ctx.ellipse(0, 0, ringStart - 2 * dpr, (ringStart - 2 * dpr) * sinTilt, 0, Math.PI * 2, Math.PI, true);
        ctx.clip();

        ctx.rotate(0.42);
        const umbraGrad = ctx.createLinearGradient(-planetR * 0.15, 0, planetR * 1.1, 0);
        umbraGrad.addColorStop(0, "rgba(2, 4, 14, 0)");
        umbraGrad.addColorStop(0.32, "rgba(2, 4, 14, 0.2)");
        umbraGrad.addColorStop(0.62, "rgba(2, 4, 14, 0.34)");
        umbraGrad.addColorStop(0.9, "rgba(2, 4, 14, 0.18)");
        umbraGrad.addColorStop(1, "rgba(2, 4, 14, 0)");
        ctx.fillStyle = umbraGrad;
        ctx.fillRect(-planetR * 0.1, -ringEnd * 1.25, planetR * 1.4, ringEnd * 1.3);
        ctx.restore();
      }

      // PASS 3: Gas giant sphere with curved atmospheric bands
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, planetR, 0, Math.PI * 2);
      ctx.clip();

      const bodyGrad = ctx.createRadialGradient(
        -planetR * 0.35,
        -planetR * 0.38,
        planetR * 0.08,
        0,
        0,
        planetR * 1.12,
      );
      bodyGrad.addColorStop(0, palette.planetLight);
      bodyGrad.addColorStop(0.42, palette.planetMid);
      bodyGrad.addColorStop(0.84, palette.planetPole);
      bodyGrad.addColorStop(1, palette.planetDark);
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(-planetR, -planetR, planetR * 2, planetR * 2);

      const latitudes = [-0.62, -0.34, -0.06, 0.22, 0.5];
      const thicknesses = [planetR * 0.16, planetR * 0.2, planetR * 0.15, planetR * 0.18, planetR * 0.14];
      for (let i = 0; i < latitudes.length; i++) {
        ctx.save();
        ctx.beginPath();
        const ly = latitudes[i] * planetR;
        const chordHalf = Math.sqrt(Math.max(0, planetR * planetR - ly * ly)) * 1.06;
        ctx.ellipse(0, ly, chordHalf, Math.max(2 * dpr, chordHalf * sinTilt * 0.36), 0, 0, Math.PI * 2);
        ctx.strokeStyle = palette.planetBands[i % palette.planetBands.length];
        ctx.lineWidth = thicknesses[i];
        ctx.stroke();
        ctx.restore();
      }

      if (showShadowRef.current) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, planetR * 0.12, planetR * 1.08, planetR * sinTilt * 0.85, 0, 0, Math.PI, false);
        ctx.strokeStyle = "rgba(2, 4, 14, 0.3)";
        ctx.lineWidth = planetR * 0.16;
        ctx.stroke();
        ctx.restore();
      }

      const shadeGrad = ctx.createRadialGradient(
        -planetR * 0.3,
        -planetR * 0.35,
        planetR * 0.36,
        planetR * 0.36,
        planetR * 0.38,
        planetR * 1.2,
      );
      shadeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      shadeGrad.addColorStop(0.64, "rgba(2, 4, 14, 0.18)");
      shadeGrad.addColorStop(1, "rgba(2, 4, 14, 0.8)");
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(-planetR, -planetR, planetR * 2, planetR * 2);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, planetR - 0.5 * dpr, Math.PI * 0.92, Math.PI * 1.66);
      ctx.strokeStyle = palette.rimHighlight;
      ctx.lineWidth = 1.15 * dpr;
      ctx.globalAlpha = 0.62;
      ctx.stroke();
      ctx.restore();

      // PASS 4: Front half of rings
      drawRingHalf(true, segs, ratios, ringStart, ringEnd, cassiniGap, cassiniIdx, bandGap, bandThickness, sinTilt, dpr);

      ctx.restore();

      // PASS 5 (Unrotated screen space): Crisp perimeter angular scale + non-overlapping tip callouts
      ctx.save();
      ctx.font = `500 ${9.5 * dpr}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const scaleDefs = [
        { ang: Math.PI, text: "0%", dist: ringEnd + 20 * dpr },
        { ang: Math.PI * 0.5, text: "25%", dist: ringEnd + 18 * dpr },
        { ang: 0, text: "50%", dist: ringEnd + 22 * dpr },
        { ang: Math.PI * 1.5, text: "75%", dist: ringEnd + 18 * dpr },
      ];
      ctx.fillStyle = palette.rulerText;
      for (const sd of scaleDefs) {
        const pt = rotatePoint(
          Math.cos(sd.ang) * sd.dist,
          Math.sin(sd.ang) * sd.dist * sinTilt,
          ROLL_RAD,
          cx,
          cy,
        );
        const px = Math.max(16 * dpr, Math.min(w - 16 * dpr, pt.x));
        const py = Math.max(10 * dpr, Math.min(h - 10 * dpr, pt.y));
        if (typeof ctx.fillText === "function") {
          ctx.fillText(sd.text, px, py);
        }
      }

      // Compute endpoint callout positions for every ring
      const callouts: EndpointCallout[] = [];
      for (let i = 0; i < count; i++) {
        const seg = segs[i];
        const ratio = ratios[i] ?? clampRatio(seg);
        const extraGap = i >= cassiniIdx ? cassiniGap : 0;
        const rInner = ringStart + extraGap + i * (bandThickness + bandGap);
        const rMid = rInner + bandThickness * 0.5;
        const segEnd = Math.PI - ratio * Math.PI * 2;
        const normTip = ((segEnd % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const cosA = Math.cos(normTip);
        const sinA = Math.sin(normTip);
        const tip = rotatePoint(cosA * rMid, sinA * rMid * sinTilt, ROLL_RAD, cx, cy);
        const outDist = ringEnd + (i >= cassiniIdx ? 20 : 31) * dpr;
        const rawLabel = rotatePoint(
          cosA * outDist,
          sinA * outDist * sinTilt,
          ROLL_RAD,
          cx,
          cy,
        );
        const color = seg.color ?? palette.ringColors[i % palette.ringColors.length];
        const isHighlighted = curActive === seg.id;
        const isDimmed = curActive !== null && !isHighlighted;
        callouts.push({
          id: seg.id,
          label: seg.label,
          pct: Math.round(ratio * 100),
          color,
          tipX: tip.x,
          tipY: tip.y,
          lx: Math.max(24 * dpr, Math.min(w - 24 * dpr, rawLabel.x)),
          ly: Math.max(13 * dpr, Math.min(h - 13 * dpr, rawLabel.y)),
          isHighlighted,
          isDimmed,
        });
      }

      // Lightweight collision-guard passes so nearby tip percentages never overlap
      const minDistX = 36 * dpr;
      const minDistY = 18 * dpr;
      for (let iter = 0; iter < 5; iter++) {
        for (let i = 0; i < callouts.length; i++) {
          for (let j = i + 1; j < callouts.length; j++) {
            const a = callouts[i];
            const b = callouts[j];
            const dx = b.lx - a.lx;
            const dy = b.ly - a.ly;
            if (Math.abs(dx) < minDistX && Math.abs(dy) < minDistY) {
              const pushY = (minDistY - Math.abs(dy)) * 0.55 * (dy >= 0 ? 1 : -1);
              a.ly = Math.max(13 * dpr, Math.min(h - 13 * dpr, a.ly - pushY));
              b.ly = Math.max(13 * dpr, Math.min(h - 13 * dpr, b.ly + pushY));
            }
          }
        }
      }

      // Render leader ticks + compact crisp percentage pills
      for (const co of callouts) {
        ctx.save();
        ctx.globalAlpha = co.isDimmed ? 0.24 : 1;

        ctx.beginPath();
        ctx.setLineDash([1.5 * dpr, 2.5 * dpr]);
        ctx.moveTo(co.tipX, co.tipY);
        ctx.lineTo(co.lx, co.ly);
        ctx.strokeStyle = hexToRgba(co.color, co.isHighlighted ? 0.9 : 0.55);
        ctx.lineWidth = (co.isHighlighted ? 1.15 : 0.85) * dpr;
        ctx.stroke();
        ctx.setLineDash([]);

        const text = `${co.pct}%`;
        ctx.font = `${co.isHighlighted ? "600" : "500"} ${(co.isHighlighted ? 10.5 : 9.5) * dpr}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
        const tw =
          typeof ctx.measureText === "function"
            ? ctx.measureText(text).width
            : text.length * 6 * dpr;
        const padX = 5 * dpr;
        const ph = 15 * dpr;
        const pw = tw + padX * 2;
        const rx = co.lx - pw * 0.5;
        const ry = co.ly - ph * 0.5;
        const rad = 4 * dpr;

        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(rx, ry, pw, ph, rad);
        } else {
          ctx.rect(rx, ry, pw, ph);
        }
        ctx.fillStyle = co.isHighlighted
          ? "rgba(8, 12, 26, 0.96)"
          : "rgba(6, 9, 20, 0.86)";
        ctx.fill();
        ctx.strokeStyle = hexToRgba(co.color, co.isHighlighted ? 0.95 : 0.55);
        ctx.lineWidth = (co.isHighlighted ? 1.2 : 0.85) * dpr;
        ctx.stroke();

        ctx.fillStyle = co.isHighlighted ? "#ffffff" : co.color;
        if (typeof ctx.fillText === "function") {
          ctx.fillText(text, co.lx, co.ly + 0.4 * dpr);
        }
        ctx.restore();
      }
      ctx.restore();
    };

    const isSettling = () => {
      const disp = displayedRatiosRef.current;
      const targ = targetRatiosRef.current;
      for (let i = 0; i < targ.length; i++) {
        if (Math.abs((targ[i] ?? 0) - (disp[i] ?? 0)) > 0.001) return true;
      }
      return false;
    };

    const loop = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;

      let moved = false;
      const disp = displayedRatiosRef.current;
      const targ = targetRatiosRef.current;
      const factor = isReduced ? 1 : 1 - Math.exp(-8 * dt);
      for (let i = 0; i < targ.length; i++) {
        const diff = targ[i] - (disp[i] ?? targ[i]);
        if (Math.abs(diff) > 0.001) {
          disp[i] = (disp[i] ?? targ[i]) + diff * factor;
          moved = true;
        } else if (disp[i] !== targ[i]) {
          disp[i] = targ[i];
          moved = true;
        }
      }

      if (animatedRef.current && !isReduced) {
        time += dt;
        draw();
      } else if (moved) {
        draw();
      }

      if (visible && !document.hidden && ((animatedRef.current && !isReduced) || isSettling())) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const ensureLoop = () => {
      if (document.hidden || !visible || rafId) return;
      if ((animatedRef.current && !isReduced) || isSettling()) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };
    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    redrawRef.current = draw;
    ensureLoopRef.current = ensureLoop;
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

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
              if (visible) ensureLoop();
              else stopLoop();
            },
            { threshold: 0.05 },
          )
        : null;
    io?.observe(container);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else ensureLoop();
    };

    document.addEventListener("visibilitychange", onVisibility);
    ensureLoop();

    return () => {
      redrawRef.current = null;
      ensureLoopRef.current = null;
      stopLoop();
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [theme, isReduced, size, animated]);

  const hitTestRing = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    const g = geomRef.current;
    if (!canvas || !g) return null;
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * g.dpr - g.cx;
    const y = (clientY - rect.top) * g.dpr - g.cy;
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
    <div ref={containerRef} className={cn("flex w-full flex-col gap-3.5", className)}>
      {showHeader ? (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-star-display text-lg font-medium text-[var(--star-text)]">{title}</h3>
            <p className="text-[13px] text-[var(--star-text-muted)]">{subtitle}</p>
          </div>
          <div className="font-star-mono text-right text-[12px] tabular-nums">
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
        <div className="flex flex-wrap items-center justify-between gap-2 font-star-mono text-[11px]">
          <span className="tracking-[0.14em] text-[var(--star-text-faint)] uppercase">
            Saturn Cassini Rings
          </span>
          {activeSegment ? (
            <span className="tabular-nums text-[var(--star-accent)]">
              {activeSegment.label} · {activeSegment.value}
              {activeSegment.unit ?? "%"} · 环轨 #{activeIdx + 1}
            </span>
          ) : (
            <span className="text-[var(--star-text-muted)]">卡西尼环缝 · {segments.length} 轨</span>
          )}
        </div>
      )}

      <div className="relative mx-auto w-full" style={{ maxWidth: size * 1.62, height: size * 0.84 }}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${title}：${summaryText}`}
          onPointerMove={handleCanvasMove}
          onPointerLeave={() => setHoveredId(null)}
          onClick={handleCanvasClick}
          className="block h-full w-full"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {segments.map((seg, i) => {
          const pct = Math.max(0, Math.min(100, Math.round((seg.value / (seg.max ?? 100)) * 100)));
          const color = seg.color ?? palette.ringColors[i % palette.ringColors.length];
          const pressed = selectedId === seg.id;
          const isActive = pressed || hoveredId === seg.id;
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
                "relative flex cursor-pointer flex-col gap-2 overflow-hidden rounded-[var(--star-radius-md)] border px-3 py-2 text-left text-[12px] outline-none",
                "transition-[border-color,background-color,box-shadow] duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                isActive
                  ? "border-[color-mix(in_oklab,var(--star-accent)_65%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,var(--star-bg-elevated))] text-[var(--star-text)]"
                  : "border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_68%,transparent)] text-[var(--star-text-muted)] hover:border-[var(--star-hairline-strong)] hover:text-[var(--star-text)]",
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 0 8px ${hexToRgba(color, 0.78)}, 0 0 0 2px ${hexToRgba(color, 0.2)}`,
                    }}
                  />
                  <span className="font-star-mono text-[10px] text-[var(--star-text-faint)]">
                    #{i + 1}
                  </span>
                  <span className="truncate font-medium">{seg.label}</span>
                </span>
                <span
                  className="font-star-mono text-[12px] font-medium tabular-nums"
                  style={{ color: isActive ? "#ffffff" : color }}
                >
                  {pct}%
                </span>
              </span>
              <span
                aria-hidden="true"
                className="relative h-[3px] w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--star-hairline-strong)_72%,transparent)]"
              >
                <span
                  className="block h-full rounded-full transition-[width,opacity] duration-500 ease-[var(--star-ease)]"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: color,
                    opacity: isActive ? 1 : 0.88,
                    boxShadow: isActive ? `0 0 10px ${hexToRgba(color, 0.85)}` : undefined,
                  }}
                />
                {/* Faint 50% midpoint comparison tick */}
                <span
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px bg-[var(--star-bg)] opacity-75"
                />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
