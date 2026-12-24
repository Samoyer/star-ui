import { useEffect, useRef } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export type BinaryTransferStatus = "idle" | "transferring" | "paused" | "completed";

export interface BinaryTransferProps {
  sourceLabel?: string;
  targetLabel?: string;
  progress?: number;
  throughputMbps?: number;
  status?: BinaryTransferStatus;
  showRocheLobe?: boolean;
  onTogglePause?: () => void;
  className?: string;
}

interface StreamParticle {
  t: number;
  offset: number;
  speed: number;
  len: number;
  width: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface Granule {
  ang: number;
  rad: number;
  size: number;
  speed: number;
  bright: boolean;
}

interface BinaryPalette {
  donorCore: string;
  donorMid: string;
  donorEdge: string;
  donorGlow: string;
  granuleLight: string;
  granuleDark: string;
  accretorCore: string;
  accretorGlow: string;
  lobe: string;
  streamA: string;
  streamB: string;
}

const BINARY_PALETTES: Record<StarTheme, BinaryPalette> = {
  "deep-space": {
    donorCore: "#fff4dc",
    donorMid: "#f97316",
    donorEdge: "#7c1d12",
    donorGlow: "rgba(249, 115, 22, 0.36)",
    granuleLight: "rgba(255, 237, 179, 0.34)",
    granuleDark: "rgba(124, 29, 18, 0.38)",
    accretorCore: "#eff6ff",
    accretorGlow: "rgba(124, 156, 255, 0.58)",
    lobe: "rgba(148, 169, 255, 0.28)",
    streamA: "#fb923c",
    streamB: "#7c9cff",
  },
  observatory: {
    donorCore: "#fff8e1",
    donorMid: "#d97706",
    donorEdge: "#5c200b",
    donorGlow: "rgba(217, 119, 6, 0.35)",
    granuleLight: "rgba(255, 243, 196, 0.36)",
    granuleDark: "rgba(92, 32, 11, 0.42)",
    accretorCore: "#f0f9ff",
    accretorGlow: "rgba(159, 180, 217, 0.54)",
    lobe: "rgba(230, 192, 123, 0.28)",
    streamA: "#e6c07b",
    streamB: "#9fb4d9",
  },
  nebula: {
    donorCore: "#ffe4f0",
    donorMid: "#ec4899",
    donorEdge: "#581139",
    donorGlow: "rgba(236, 72, 153, 0.4)",
    granuleLight: "rgba(254, 205, 211, 0.34)",
    granuleDark: "rgba(88, 17, 57, 0.4)",
    accretorCore: "#ecfeff",
    accretorGlow: "rgba(34, 211, 238, 0.6)",
    lobe: "rgba(192, 132, 252, 0.3)",
    streamA: "#f472b6",
    streamB: "#22d3ee",
  },
  orbital: {
    donorCore: "#fff4dc",
    donorMid: "#f59e0b",
    donorEdge: "#71320b",
    donorGlow: "rgba(245, 158, 11, 0.34)",
    granuleLight: "rgba(254, 243, 199, 0.36)",
    granuleDark: "rgba(113, 50, 11, 0.38)",
    accretorCore: "#f0f9ff",
    accretorGlow: "rgba(56, 189, 248, 0.6)",
    lobe: "rgba(56, 189, 248, 0.28)",
    streamA: "#fbbf24",
    streamB: "#38bdf8",
  },
};

function hashSeed(n: number) {
  const s = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return s - Math.floor(s);
}

function createStreamParticles(count: number): StreamParticle[] {
  return Array.from({ length: count }, (_, i) => {
    const r = hashSeed(i);
    return {
      t: i / count,
      offset: (r - 0.5) * 2,
      speed: 0.72 + (i % 9) * 0.075,
      len: 4.5 + (i % 4) * 2.8,
      width: 0.8 + (i % 3) * 0.45,
    };
  });
}

function createBgStars(count: number): BgStar[] {
  return Array.from({ length: count }, (_, i) => ({
    x: hashSeed(i * 3.1),
    y: hashSeed(i * 7.7 + 11),
    r: 0.55 + Math.pow(hashSeed(i * 13.3), 2.8) * 1.4,
    alpha: 0.2 + hashSeed(i * 19.7) * 0.55,
  }));
}

function createGranules(count: number): Granule[] {
  return Array.from({ length: count }, (_, i) => ({
    ang: hashSeed(i * 5.2) * Math.PI * 2,
    rad: 0.14 + hashSeed(i * 11.4 + 4) * 0.68,
    size: 0.18 + hashSeed(i * 17.8) * 0.22,
    speed: (hashSeed(i * 23.1) - 0.5) * 0.35,
    bright: i % 2 === 0,
  }));
}

const BG_STARS = createBgStars(36);
const DONOR_GRANULES = createGranules(18);

const STATUS_LABELS: Record<BinaryTransferStatus, string> = {
  idle: "轨道待命",
  transferring: "L1 等离子传输中",
  paused: "已暂停吸积流",
  completed: "双星质量同步完成",
};

export function BinaryTransfer({
  sourceLabel = "红巨星 · Betelgeuse",
  targetLabel = "致密伴星 · Sirius B",
  progress = 68,
  throughputMbps = 420,
  status = "transferring",
  showRocheLobe = true,
  onTogglePause,
  className,
}: BinaryTransferProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<StreamParticle[]>(createStreamParticles(145));
  const propsRef = useRef({ progress, throughputMbps, status, showRocheLobe });
  const redrawRef = useRef<(() => void) | null>(null);

  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const massTransferred = ((clampedProgress / 100) * 0.42).toFixed(2);

  useEffect(() => {
    propsRef.current = { progress, throughputMbps, status, showRocheLobe };
    redrawRef.current?.();
  }, [progress, throughputMbps, status, showRocheLobe]);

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

    const palette = BINARY_PALETTES[theme];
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

    const drawRocheLobe = (
      x1: number,
      y1: number,
      r1: number,
      x2: number,
      y2: number,
      r2: number,
      l1x: number,
      l1y: number,
      dpr: number,
    ) => {
      if (!ctx) return;
      ctx.save();
      ctx.strokeStyle = palette.lobe;
      ctx.lineWidth = 1.05 * dpr;
      ctx.setLineDash([4 * dpr, 5 * dpr]);

      ctx.beginPath();
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const pinch = Math.pow(Math.max(0, Math.cos(a)), 3);
        const rx = r1 * (1.24 + pinch * ((l1x - x1) / r1 - 1.24));
        const ry = r1 * (1.14 - pinch * 0.56);
        const px = x1 + Math.cos(a) * rx;
        const py = y1 + Math.sin(a) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const pinch = Math.pow(Math.max(0, -Math.cos(a)), 3);
        const rx = r2 * (2.5 + pinch * ((x2 - l1x) / r2 - 2.5));
        const ry = r2 * (2.05 - pinch * 1.0);
        const px = x2 + Math.cos(a) * rx;
        const py = y2 + Math.sin(a) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = palette.accretorCore;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(l1x, l1y, 2 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.round(9.5 * dpr)}px "JetBrains Mono", monospace`;
      ctx.fillText("L1", l1x - 6 * dpr, l1y - 8 * dpr);
      ctx.restore();
    };

    const draw = (dt: number) => {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.max(1, w / Math.max(1, canvas.getBoundingClientRect().width || 480));
      const { progress: prog, throughputMbps: rate, status: st, showRocheLobe: showLobe } =
        propsRef.current;

      const massRatio = Math.max(0, Math.min(1, prog / 100));
      // Visible physical evolution: donor star shrinks as it sheds mass, accretor disk grows & intensifies
      const donorScale = 1.15 - massRatio * 0.28;
      const diskScale = 0.72 + massRatio * 0.52;

      ctx.clearRect(0, 0, w, h);

      // Subtle deep-space background stars
      ctx.save();
      for (let i = 0; i < BG_STARS.length; i++) {
        const s = BG_STARS[i];
        ctx.fillStyle = "#e6eeff";
        ctx.globalAlpha = s.alpha * (0.85 + 0.15 * Math.sin(time * 2.4 + i));
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const wobble = isReduced || st === "paused" ? 0 : Math.sin(time * 1.15) * 3.5 * dpr;
      const x1 = w * 0.24;
      const y1 = h * 0.5 + wobble;
      const x2 = w * 0.76;
      const y2 = h * 0.5 - wobble * 1.5;

      const baseDonorR = Math.min(w * 0.115, h * 0.31);
      const breathe = isReduced ? 1 : 1 + Math.sin(time * 2.1) * 0.024;
      const donorR = baseDonorR * donorScale * breathe;
      const accretorR = Math.max(8 * dpr, baseDonorR * (0.21 + massRatio * 0.065));

      // L1 Lagrangian point dynamically tracks shifting mass balance
      const l1x = x1 + (x2 - x1) * (0.48 - massRatio * 0.08);
      const l1y = (y1 + y2) * 0.5;

      if (showLobe) {
        drawRocheLobe(x1, y1, donorR, x2, y2, accretorR, l1x, l1y, dpr);
      }

      // Coriolis-curved bridge narrowing at L1 and wrapping tangentially onto outer accretion disk
      const p0x = x1 + donorR * 0.88;
      const p0y = y1;
      const cpX = l1x + (x2 - l1x) * 0.42;
      const cpY = l1y - h * 0.16;
      const endX = x2 - accretorR * 1.8 * diskScale;
      const endY = y2 - accretorR * 0.9 * diskScale;

      const isActive = st === "transferring";
      const speedNorm = Math.max(0.28, Math.min(2.5, rate / 320));
      const streamStrength =
        st === "transferring" ? 0.58 + Math.min(0.42, rate / 900) : st === "completed" ? 0.26 : 0.14;

      // 4 layered sinuous translucent plasma filaments (replaces stiff solid tube)
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let f = 0; f < 4; f++) {
        const fOffset = (f - 1.5) * (isActive ? 4.2 : 2.8) * dpr;
        const grad = ctx.createLinearGradient(p0x, p0y, endX, endY);
        grad.addColorStop(0, palette.streamA);
        grad.addColorStop(0.46, palette.accretorCore);
        grad.addColorStop(1, palette.streamB);

        ctx.beginPath();
        const segs = 28;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const inv = 1 - t;
          const bx = inv * inv * p0x + 2 * inv * t * cpX + t * t * endX;
          const by = inv * inv * p0y + 2 * inv * t * cpY + t * t * endY;
          // Pinch tightly right at the L1 nozzle around t ≈ 0.36
          const pinch = 0.28 + 0.72 * Math.abs(t - 0.36) * 1.55;
          const sway = Math.sin(t * 10 - time * (3.5 + f * 0.7) + f * 1.6) * 3.2 * dpr * pinch;
          const px = bx;
          const py = by + fOffset * pinch + sway;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = (f === 1 || f === 2 ? 4.8 : 2.2) * dpr;
        ctx.globalAlpha = streamStrength * (f === 1 || f === 2 ? 0.42 : 0.24);
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.restore();

      // 145 velocity-aligned elongated plasma streak particles
      const particles = particlesRef.current;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!isReduced && isActive) {
          // Gravity accelerates particles quadratically as they approach the compact star
          const accel = 0.65 + p.t * 1.25;
          p.t = (p.t + dt * 0.3 * speedNorm * p.speed * accel) % 1;
        }
        const t = p.t;
        const tPrev = Math.max(0, t - 0.025 * (0.6 + t * 1.3));
        const inv = 1 - t;
        const invP = 1 - tPrev;
        const spread = (0.3 + Math.abs(t - 0.36) * 1.4) * (5 + speedNorm * 3.5) * dpr;
        const wave = Math.sin(t * 12 - time * 5.2 + i) * spread * 0.22;

        const bx = inv * inv * p0x + 2 * inv * t * cpX + t * t * endX;
        const by = inv * inv * p0y + 2 * inv * t * cpY + t * t * endY + p.offset * spread + wave;
        const bx0 = invP * invP * p0x + 2 * invP * tPrev * cpX + tPrev * tPrev * endX;
        const by0 = invP * invP * p0y + 2 * invP * tPrev * cpY + tPrev * tPrev * endY + p.offset * spread + wave;

        ctx.strokeStyle = t < 0.42 ? palette.streamA : t < 0.7 ? palette.accretorCore : palette.streamB;
        ctx.globalAlpha = streamStrength * (0.32 + Math.sin(t * Math.PI) * 0.68);
        ctx.lineWidth = p.width * dpr;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
      ctx.restore();

      // Bipolar relativistic micro-jets on compact accretor during high throughput
      if (isActive && rate >= 250) {
        const jetStrength = Math.min(0.45, ((rate - 200) / 800) * 0.45) * (0.75 + massRatio * 0.45);
        ctx.save();
        ctx.translate(x2, y2);
        ctx.rotate(-0.28);
        ctx.globalCompositeOperation = "screen";
        const jetLen = accretorR * (3.6 + diskScale * 1.8);
        for (const dir of [-1, 1]) {
          const jg = ctx.createLinearGradient(0, 0, 0, dir * jetLen);
          jg.addColorStop(0, palette.accretorCore);
          jg.addColorStop(0.35, palette.streamB);
          jg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = jg;
          ctx.globalAlpha = jetStrength * (0.85 + 0.15 * Math.sin(time * 8 + dir));
          ctx.beginPath();
          ctx.moveTo(-2.2 * dpr, 0);
          ctx.lineTo(0, dir * jetLen);
          ctx.lineTo(2.2 * dpr, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Donor star corona + magnetic prominences
      const dGlow = ctx.createRadialGradient(x1, y1, donorR * 0.25, x1, y1, donorR * 1.85);
      dGlow.addColorStop(0, palette.donorGlow);
      dGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = dGlow;
      ctx.beginPath();
      ctx.arc(x1, y1, donorR * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // 3 arched magnetic prominences licking off the giant's limb
      ctx.save();
      ctx.strokeStyle = palette.streamA;
      ctx.lineWidth = 1.6 * dpr;
      ctx.globalAlpha = 0.55;
      const promAngles = [-1.9, 1.45, -0.75];
      for (let i = 0; i < promAngles.length; i++) {
        const a = promAngles[i] + Math.sin(time * 0.8 + i) * 0.08;
        const a1 = a - 0.18;
        const a2 = a + 0.18;
        const lift = donorR * (1.2 + 0.06 * Math.sin(time * 2.3 + i * 2));
        ctx.beginPath();
        ctx.moveTo(x1 + Math.cos(a1) * donorR * 0.96, y1 + Math.sin(a1) * donorR * 0.96);
        ctx.quadraticCurveTo(
          x1 + Math.cos(a) * lift,
          y1 + Math.sin(a) * lift,
          x1 + Math.cos(a2) * donorR * 0.96,
          y1 + Math.sin(a2) * donorR * 0.96,
        );
        ctx.stroke();
      }
      ctx.restore();

      // Donor red giant clipped to tidally stretched teardrop silhouette with convective granulation
      ctx.save();
      ctx.beginPath();
      const tSteps = 48;
      for (let i = 0; i <= tSteps; i++) {
        const a = (i / tSteps) * Math.PI * 2;
        const stretch = 1 + 0.14 * Math.pow(Math.max(0, Math.cos(a)), 3);
        const px = x1 + Math.cos(a) * donorR * stretch;
        const py = y1 + Math.sin(a) * donorR * (1 - 0.04 * Math.pow(Math.max(0, Math.cos(a)), 2));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.clip();

      const dCore = ctx.createRadialGradient(x1 + donorR * 0.12, y1 - donorR * 0.1, donorR * 0.05, x1, y1, donorR * 1.16);
      dCore.addColorStop(0, palette.donorCore);
      dCore.addColorStop(0.5, palette.donorMid);
      dCore.addColorStop(0.86, palette.donorEdge);
      dCore.addColorStop(1, "rgba(28, 6, 4, 0.98)");
      ctx.fillStyle = dCore;
      ctx.fillRect(x1 - donorR * 1.3, y1 - donorR * 1.3, donorR * 2.6, donorR * 2.6);

      // Animated convective granulation blotches
      for (let i = 0; i < DONOR_GRANULES.length; i++) {
        const g = DONOR_GRANULES[i];
        const a = g.ang + time * g.speed;
        const gx = x1 + Math.cos(a) * donorR * g.rad;
        const gy = y1 + Math.sin(a) * donorR * g.rad * 0.92;
        const gr = donorR * g.size;
        const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        gg.addColorStop(0, g.bright ? palette.granuleLight : palette.granuleDark);
        gg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Swirling tilted accretion disk around compact star (scales visibly with progress!)
      ctx.save();
      ctx.translate(x2, y2);
      ctx.rotate(-0.28);
      ctx.globalCompositeOperation = "screen";
      const diskOuterR = accretorR * 3.1 * diskScale;
      const diskGrad = ctx.createRadialGradient(0, 0, accretorR * 0.9, 0, 0, diskOuterR);
      diskGrad.addColorStop(0, "#ffffff");
      diskGrad.addColorStop(0.32, palette.accretorCore);
      diskGrad.addColorStop(0.68, palette.streamB);
      diskGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.scale(1, 0.34);
      ctx.globalAlpha = isActive ? 0.56 : 0.32;
      ctx.fillStyle = diskGrad;
      ctx.beginPath();
      ctx.arc(0, 0, diskOuterR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating spiral accretion arms
      for (let arm = 0; arm < 3; arm++) {
        const baseA = (arm / 3) * Math.PI * 2 + time * (2.6 + speedNorm * 0.8);
        ctx.beginPath();
        for (let s = 0; s <= 18; s++) {
          const u = s / 18;
          const rr = accretorR * (1.25 + u * 1.9 * diskScale);
          const ang = baseA + u * 2.8;
          const px = Math.cos(ang) * rr;
          const py = Math.sin(ang) * rr;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = arm === 0 ? "#ffffff" : palette.streamB;
        ctx.lineWidth = (2.2 + diskScale) * dpr;
        ctx.globalAlpha = isActive ? 0.65 : 0.35;
        ctx.stroke();
      }
      ctx.restore();

      // Impact shock hotspot where L1 stream slams into the accretion rim
      if (isActive || st === "completed") {
        const hsR = (10 + speedNorm * 4) * dpr;
        const hs = ctx.createRadialGradient(endX, endY, 0, endX, endY, hsR);
        hs.addColorStop(0, "#ffffff");
        hs.addColorStop(0.35, palette.streamB);
        hs.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = hs;
        ctx.globalAlpha = isActive ? 0.78 + Math.sin(time * 11) * 0.16 : 0.38;
        ctx.beginPath();
        ctx.arc(endX, endY, hsR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Compact white-blue accretor core
      const aGlow = ctx.createRadialGradient(x2, y2, accretorR * 0.15, x2, y2, accretorR * 3.8);
      aGlow.addColorStop(0, palette.accretorGlow);
      aGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aGlow;
      ctx.beginPath();
      ctx.arc(x2, y2, accretorR * 3.8, 0, Math.PI * 2);
      ctx.fill();

      const aCore = ctx.createRadialGradient(x2, y2, 0, x2, y2, accretorR);
      aCore.addColorStop(0, "#ffffff");
      aCore.addColorStop(0.55, palette.accretorCore);
      aCore.addColorStop(1, palette.streamB);
      ctx.fillStyle = aCore;
      ctx.beginPath();
      ctx.arc(x2, y2, accretorR, 0, Math.PI * 2);
      ctx.fill();
    };

    redrawRef.current = () => draw(0);
    resize();
    draw(0);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            draw(0);
          })
        : null;
    ro?.observe(canvas);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) * 0.001);
      lastNow = now;
      if (!isReduced) {
        time += dt;
        draw(dt);
      }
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
  }, [theme, isReduced]);

  return (
    <div ref={containerRef} className={cn("flex w-full flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span className="font-star-mono text-[var(--star-text)]">{sourceLabel}</span>
        <span className="text-[var(--star-text-muted)]" aria-live="polite">
          {STATUS_LABELS[status]} · ΔM {massTransferred} M☉
        </span>
        <span className="font-star-mono text-[var(--star-accent)]">{targetLabel}</span>
      </div>

      <div className="relative h-44 w-full overflow-hidden rounded-[calc(var(--star-radius)-2px)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_92%,black)]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`双星洛希瓣数据传输：${sourceLabel} 向 ${targetLabel} 同步，进度 ${Math.round(clampedProgress)}%，速率 ${throughputMbps} MB/s`}
          className="h-full w-full"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[var(--star-text-muted)]">传输进度</span>
            <span className="font-star-mono text-[var(--star-text)]">
              {Math.round(clampedProgress)}% · {status === "transferring" ? `${throughputMbps} MB/s` : "0 MB/s"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--star-border)_45%,var(--star-bg))]">
            <div
              className="h-full rounded-full bg-[var(--star-accent)] transition-[width] duration-150 ease-linear"
              style={{
                width: `${clampedProgress}%`,
                boxShadow: "0 0 12px var(--star-accent)",
              }}
            />
          </div>
        </div>

        {onTogglePause ? (
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-1.5 text-[13px] font-medium text-[var(--star-text)] transition-colors hover:border-[var(--star-accent)]"
          >
            {status === "paused" ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>继续传输</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>暂停流桥</span>
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
