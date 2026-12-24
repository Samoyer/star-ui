import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";
import { StarTooltip } from "./star-tooltip";

export type EclipseAvatarSize = "sm" | "md" | "lg" | "xl";
export type EclipseAvatarStatus = "totality" | "partial" | "corona";

export interface EclipseAvatarProps {
  size?: EclipseAvatarSize;
  flareAngle?: number;
  status?: EclipseAvatarStatus;
  src?: string;
  alt?: string;
  initials?: string;
  label?: string;
  className?: string;
}

const SIZE_PX: Record<EclipseAvatarSize, number> = {
  sm: 52,
  md: 72,
  lg: 96,
  xl: 120,
};

const ECLIPSE_PALETTES: Record<
  StarTheme,
  { corona: string; warm: string; spark: string; chromosphere: string }
> = {
  "deep-space": {
    corona: "#7c9cff",
    warm: "#a78bfa",
    spark: "#eef2ff",
    chromosphere: "#f472b6",
  },
  observatory: {
    corona: "#e6c07b",
    warm: "#f59e0b",
    spark: "#fff9e6",
    chromosphere: "#fb7185",
  },
  nebula: {
    corona: "#c084fc",
    warm: "#22d3ee",
    spark: "#fdf4ff",
    chromosphere: "#f472b6",
  },
  orbital: {
    corona: "#38bdf8",
    warm: "#7dd3fc",
    spark: "#f0f9ff",
    chromosphere: "#fb7185",
  },
};

export function EclipseAvatar({
  size = "md",
  flareAngle = -42,
  status = "totality",
  src,
  alt = "",
  initials = "SV",
  label,
  className,
}: EclipseAvatarProps) {
  const uid = useId();
  const { theme } = useStarTheme();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const palette = ECLIPSE_PALETTES[theme];
  const dim = SIZE_PX[size];
  const pad = Math.round(dim * 0.28);
  const total = dim + pad * 2;
  const cx = total / 2;
  const cy = total / 2;
  const r = dim / 2;
  const rad = (flareAngle * Math.PI) / 180;
  const fx = cx + Math.cos(rad) * r;
  const fy = cy + Math.sin(rad) * r;
  const coronaGradId = `ec-corona-${uid}`;
  const flareGradId = `ec-flare-${uid}`;

  return (
    <div className={cn("inline-flex flex-col items-center gap-1.5", className)}>
      <div className="relative inline-flex items-center justify-center" style={{ width: total, height: total }}>
        <svg
          width={total}
          height={total}
          viewBox={`0 0 ${total} ${total}`}
          className="pointer-events-none absolute inset-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={coronaGradId} cx="50%" cy="50%" r="50%">
              <stop offset="56%" stopColor={palette.spark} stopOpacity="0.92" />
              <stop offset="70%" stopColor={palette.corona} stopOpacity="0.48" />
              <stop offset="88%" stopColor={palette.warm} stopOpacity="0.14" />
              <stop offset="100%" stopColor={palette.warm} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={flareGradId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="28%" stopColor={palette.spark} stopOpacity="0.88" />
              <stop offset="65%" stopColor={palette.corona} stopOpacity="0.28" />
              <stop offset="100%" stopColor={palette.corona} stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx={cx} cy={cy} r={r + pad * 0.92} fill={`url(#${coronaGradId})`} />

          <g className={status === "corona" || status === "totality" ? "star-corona-spin" : undefined} opacity="0.72">
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              const len = i % 2 === 0 ? pad * 0.88 : pad * 0.54;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(a) * (r * 0.98)}
                  y1={cy + Math.sin(a) * (r * 0.98)}
                  x2={cx + Math.cos(a) * (r + len)}
                  y2={cy + Math.sin(a) * (r + len)}
                  stroke={palette.spark}
                  strokeWidth={i % 2 === 0 ? 1.5 : 0.9}
                  strokeLinecap="round"
                  opacity={i % 2 === 0 ? 0.55 : 0.32}
                />
              );
            })}
          </g>

          <circle
            cx={cx}
            cy={cy}
            r={r + 1}
            fill="none"
            stroke={palette.spark}
            strokeWidth={status === "partial" ? 2.2 : 1.4}
            opacity="0.88"
          />

          {status === "totality" ? (
            <g className="star-diamond-pulse">
              <circle cx={fx} cy={fy} r={pad * 0.72} fill={`url(#${flareGradId})`} />
              <path
                d={`M ${fx} ${fy - pad * 0.68} L ${fx + 1.6} ${fy - 1.6} L ${fx + pad * 0.68} ${fy} L ${fx + 1.6} ${fy + 1.6} L ${fx} ${fy + pad * 0.68} L ${fx - 1.6} ${fy + 1.6} L ${fx - pad * 0.68} ${fy} L ${fx - 1.6} ${fy - 1.6} Z`}
                fill="#ffffff"
              />
            </g>
          ) : null}

          {status === "partial" ? (
            <circle cx={fx} cy={fy} r={3.6} fill="#ffffff" opacity="0.95" />
          ) : null}
        </svg>

        <div
          className="relative z-10 flex items-center justify-center overflow-hidden rounded-full border border-[rgba(255,255,255,0.2)] bg-[#04060e] text-[var(--star-text)]"
          style={{ width: dim - 4, height: dim - 4 }}
        >
          {src && !imgError ? (
            <img
              src={src}
              alt={alt || label || initials}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span
              className="font-star-display font-medium tracking-wider"
              style={{ fontSize: Math.round(dim * 0.3) }}
            >
              {initials}
            </span>
          )}
        </div>
      </div>

      {label ? <span className="text-[13px] text-[var(--star-text-muted)]">{label}</span> : null}
    </div>
  );
}

export interface EclipseTransitionProps {
  active: boolean;
  mode?: "fullscreen" | "contained";
  durationMs?: number;
  targetLabel?: string;
  onTotality?: () => void;
  onComplete?: () => void;
  className?: string;
}

interface TotalityStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  warmth: number;
}

function createTotalityStars(count: number): TotalityStar[] {
  const arr: TotalityStar[] = [];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 31.3) * 19283.3123;
    const s3 = Math.sin(i * 419.2 + 7.9) * 31415.9265;
    arr.push({
      x: s1 - Math.floor(s1),
      y: s2 - Math.floor(s2),
      size: 0.65 + Math.pow(s3 - Math.floor(s3), 2.4) * 1.9,
      phase: i * 1.73,
      warmth: s3 - Math.floor(s3),
    });
  }
  return arr;
}

const TOTALITY_STARS = createTotalityStars(48);

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace("#", "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(255, 255, 255, ${alpha})`;
}

function drawDiamondRing(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  r: number,
  flash: number,
  palette: { corona: string; spark: string },
  dpr: number,
) {
  if (flash < 0.03) return;
  ctx.save();
  ctx.globalCompositeOperation = "screen";

  // Intense white-hot core bloom
  const halo = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 1.85);
  halo.addColorStop(0, "rgba(255,255,255,1)");
  halo.addColorStop(0.14, palette.spark);
  halo.addColorStop(0.38, palette.corona);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = Math.min(1, flash * 1.08);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(fx, fy, r * 1.85, 0, Math.PI * 2);
  ctx.fill();

  // Concentric delicate lens-flare chromatic ring
  ctx.globalAlpha = flash * 0.24;
  ctx.strokeStyle = palette.corona;
  ctx.lineWidth = 1.6 * dpr;
  ctx.beginPath();
  ctx.arc(fx, fy, r * (0.95 + (1 - flash) * 0.55), 0, Math.PI * 2);
  ctx.stroke();

  // 6-point optical diffraction spikes
  const spikeLen = r * (1.25 + flash * 1.35);
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI) / 3 + 0.18;
    const len = i === 0 ? spikeLen : spikeLen * 0.72;
    const grad = ctx.createLinearGradient(
      fx - Math.cos(ang) * len,
      fy - Math.sin(ang) * len,
      fx + Math.cos(ang) * len,
      fy + Math.sin(ang) * len,
    );
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.45, palette.spark);
    grad.addColorStop(0.5, "#ffffff");
    grad.addColorStop(0.55, palette.spark);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = flash * (i === 0 ? 0.92 : 0.65);
    ctx.strokeStyle = grad;
    ctx.lineWidth = (i === 0 ? 2.2 : 1.4) * dpr;
    ctx.beginPath();
    ctx.moveTo(fx - Math.cos(ang) * len, fy - Math.sin(ang) * len);
    ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Tiny Baily's Beads flanking the grazing limb
  const beads = [
    { a: -0.14, s: 0.048 },
    { a: 0.13, s: 0.036 },
    { a: 0.25, s: 0.025 },
  ];
  for (const bead of beads) {
    const bx = fx + Math.sin(bead.a) * r * 0.34;
    const by = fy + Math.cos(bead.a) * r * 0.34;
    ctx.globalAlpha = flash * 0.85;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1.2 * dpr, r * bead.s), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function EclipseTransition({
  active,
  mode = "fullscreen",
  durationMs = 1450,
  targetLabel,
  onTotality,
  onComplete,
  className,
}: EclipseTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onTotalityRef = useRef(onTotality);
  const onCompleteRef = useRef(onComplete);
  const themeRef = useRef<StarTheme>("deep-space");

  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    onTotalityRef.current = onTotality;
    onCompleteRef.current = onComplete;
  }, [onTotality, onComplete]);

  useEffect(() => {
    if (!active) return;

    let totalityFired = false;
    let completeFired = false;

    const fireTotality = () => {
      if (totalityFired) return;
      totalityFired = true;
      onTotalityRef.current?.();
    };
    const fireComplete = () => {
      if (completeFired) return;
      completeFired = true;
      onCompleteRef.current?.();
    };

    if (isReduced) {
      const t1 = window.setTimeout(fireTotality, 120);
      const t2 = window.setTimeout(fireComplete, 260);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    const canvas = canvasRef.current;
    let ctx: CanvasRenderingContext2D | null = null;
    if (canvas) {
      try {
        ctx = canvas.getContext("2d");
      } catch {
        ctx = null;
      }
    }

    const start = performance.now();
    let rafId = 0;

    const renderFrame = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / Math.max(500, durationMs)));
      if (t >= 0.5) fireTotality();

      if (canvas && ctx) {
        const palette = ECLIPSE_PALETTES[themeRef.current];
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.clearRect(0, 0, w, h);

        // Smooth plateau darkness envelope peaking cleanly across totality [0.36, 0.64]
        const rise = Math.min(1, t / 0.34);
        const fall = Math.min(1, (1 - t) / 0.34);
        const env = Math.sin(Math.min(rise, fall) * (Math.PI / 2));
        const skyDarkness = env * env * (3 - 2 * env);

        // Twilight-to-obsidian radial sky gradient
        const cx = w * 0.5;
        const cy = h * 0.5;
        const r = Math.min(w, h) * (mode === "fullscreen" ? 0.145 : 0.22);

        const skyGrad = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, Math.hypot(w, h) * 0.68);
        skyGrad.addColorStop(0, `rgba(10, 14, 30, ${(skyDarkness * 0.94).toFixed(3)})`);
        skyGrad.addColorStop(0.55, `rgba(3, 5, 14, ${(skyDarkness * 0.96).toFixed(3)})`);
        skyGrad.addColorStop(1, `rgba(1, 2, 8, ${(skyDarkness * 0.98).toFixed(3)})`);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // Pinpoint totality stars emerging around the eclipsed sun
        if (skyDarkness > 0.25) {
          const starAlpha = Math.max(0, (skyDarkness - 0.25) / 0.75);
          for (let i = 0; i < TOTALITY_STARS.length; i++) {
            const st = TOTALITY_STARS[i];
            const sx = st.x * w;
            const sy = st.y * h;
            if (Math.hypot(sx - cx, sy - cy) < r * 2.2) continue;
            const tw = 0.78 + 0.22 * Math.sin(t * 14 + st.phase);
            ctx.fillStyle = st.warmth > 0.75 ? "#ffe7c2" : st.warmth < 0.25 ? "#cde2ff" : "#ffffff";
            ctx.globalAlpha = starAlpha * tw * 0.78;
            ctx.beginPath();
            ctx.arc(sx, sy, st.size * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Wide pearly-white + theme outer coronal haze
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const haze = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 3.6);
        haze.addColorStop(0, palette.spark);
        haze.addColorStop(0.16, palette.corona);
        haze.addColorStop(0.45, hexToRgba(palette.corona, 0.28));
        haze.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = Math.pow(skyDarkness, 0.75) * 0.85;
        ctx.fillStyle = haze;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 3.6, 0, Math.PI * 2);
        ctx.fill();

        // 36 asymmetrical equatorial helmet streamers + polar magnetic brush plumes
        const streamerCount = 36;
        for (let i = 0; i < streamerCount; i++) {
          const a = (i / streamerCount) * Math.PI * 2 + (t - 0.5) * 0.08;
          const eqFactor = Math.pow(Math.cos(a + 0.22), 2); // elongated along tilted solar equator
          const harmonic =
            0.5 +
            0.35 * Math.sin(a * 5 + 0.9) +
            0.25 * Math.cos(a * 9 - 0.4) +
            0.2 * Math.sin(i * 3.1);
          const len = r * (1.28 + eqFactor * 1.15 + harmonic * 0.55);
          const spread = (0.045 + eqFactor * 0.04) * Math.PI;
          const grad = ctx.createLinearGradient(
            cx + Math.cos(a) * r * 0.96,
            cy + Math.sin(a) * r * 0.96,
            cx + Math.cos(a) * len,
            cy + Math.sin(a) * len,
          );
          grad.addColorStop(0, palette.spark);
          grad.addColorStop(0.28, palette.corona);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.globalAlpha = skyDarkness * (0.14 + eqFactor * 0.2);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a - spread) * r * 0.98, cy + Math.sin(a - spread) * r * 0.98);
          ctx.quadraticCurveTo(
            cx + Math.cos(a + 0.04) * (len * 0.58),
            cy + Math.sin(a + 0.04) * (len * 0.58),
            cx + Math.cos(a) * len,
            cy + Math.sin(a) * len,
          );
          ctx.quadraticCurveTo(
            cx + Math.cos(a - 0.04) * (len * 0.58),
            cy + Math.sin(a - 0.04) * (len * 0.58),
            cx + Math.cos(a + spread) * r * 0.98,
            cy + Math.sin(a + spread) * r * 0.98,
          );
          ctx.closePath();
          ctx.fill();
        }

        // Delicate crimson-rose chromosphere rim & tiny prominences right near totality
        const chromoAlpha = Math.exp(-Math.pow((t - 0.5) * 6.5, 2)) * 0.72;
        if (chromoAlpha > 0.05) {
          ctx.globalAlpha = chromoAlpha;
          ctx.strokeStyle = palette.chromosphere;
          ctx.lineWidth = 2.6 * dpr;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 1.015, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = palette.chromosphere;
          const promAngles = [-0.6, 1.1, 2.35, -2.05];
          for (const pa of promAngles) {
            ctx.beginPath();
            ctx.arc(cx + Math.cos(pa) * r * 1.03, cy + Math.sin(pa) * r * 1.03, r * 0.045, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Crisp photosphere inner ring
        ctx.globalAlpha = skyDarkness * 0.96;
        ctx.fillStyle = palette.spark;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.01, 0, Math.PI * 2);
        ctx.fill();

        // Cubic-eased lunar transit (slows gracefully through totality around t=0.5)
        const u = (t - 0.5) * 2; // -1 .. +1
        const easedU = Math.sign(u) * (0.28 * Math.abs(u) + 0.72 * Math.pow(Math.abs(u), 2.4));
        const moonX = cx - easedU * r * 2.55;

        // Deep obsidian lunar disc with subtle cool earthshine
        const moonGrad = ctx.createRadialGradient(
          moonX - r * 0.2,
          cy - r * 0.2,
          r * 0.1,
          moonX,
          cy,
          r,
        );
        moonGrad.addColorStop(0, "#0b1122");
        moonGrad.addColorStop(0.75, "#03050c");
        moonGrad.addColorStop(1, "#010206");
        ctx.globalAlpha = 1;
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(moonX, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Ingress (Second Contact t≈0.36) and Egress (Third Contact t≈0.64) Diamond Ring starbursts
        const ingressFlash = Math.exp(-Math.pow((t - 0.36) * 14, 2));
        const egressFlash = Math.exp(-Math.pow((t - 0.64) * 14, 2));
        drawDiamondRing(ctx, cx + r * 0.88, cy - r * 0.44, r, ingressFlash, palette, dpr);
        drawDiamondRing(ctx, cx - r * 0.88, cy + r * 0.44, r, egressFlash, palette, dpr);
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        fireComplete();
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    const safetyTimer = window.setTimeout(() => {
      fireTotality();
      fireComplete();
    }, durationMs + 350);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
    };
  }, [active, durationMs, isReduced, mode]);

  if (!active) return null;

  const overlay = (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-none flex items-center justify-center overflow-hidden",
        mode === "fullscreen" ? "fixed inset-0 z-[90]" : "absolute inset-0 z-30 rounded-[var(--star-radius)]",
        className,
      )}
      style={
        isReduced
          ? {
              background: "rgba(3, 6, 18, 0.72)",
            }
          : undefined
      }
    >
      {!isReduced ? <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" /> : null}
      {targetLabel ? (
        <span className="font-star-display absolute bottom-[16%] rounded-full border border-[var(--star-border-strong)] bg-[rgba(3,6,18,0.78)] px-4 py-1.5 text-sm text-[var(--star-text)] backdrop-blur-md">
          {targetLabel}
        </span>
      ) : null}
    </div>
  );

  if (mode === "fullscreen" && typeof document !== "undefined") {
    return createPortal(overlay, document.body);
  }
  return overlay;
}

export interface EclipseAvatarGroupItem {
  id?: string;
  src?: string;
  alt?: string;
  initials: string;
  label?: string;
  status?: EclipseAvatarStatus;
}

export interface EclipseAvatarGroupProps {
  avatars: EclipseAvatarGroupItem[];
  max?: number;
  size?: EclipseAvatarSize;
  className?: string;
}

const GROUP_DIAMETER: Record<EclipseAvatarSize, number> = {
  sm: 36,
  md: 46,
  lg: 60,
  xl: 74,
};

function GroupOrbItem({
  avatar,
  dim,
  ringColor,
}: {
  avatar: EclipseAvatarGroupItem;
  dim: number;
  ringColor: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatar.src]);

  const tooltipLabel = avatar.label ?? avatar.alt;
  const ringBorderColor =
    avatar.status === "partial"
      ? "color-mix(in oklab, var(--star-warning) 75%, white 15%)"
      : ringColor;

  const orb = (
    <span
      tabIndex={tooltipLabel ? 0 : undefined}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        "border-2 bg-[var(--star-bg-elevated)] text-[var(--star-text)] ring-2 ring-[var(--star-bg)]",
        "transition-transform duration-150 ease-[var(--star-ease)] hover:z-10 hover:-translate-y-0.5 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
      )}
      style={{
        width: dim,
        height: dim,
        borderColor: ringBorderColor,
        boxShadow:
          avatar.status === "totality"
            ? `0 0 12px -4px ${ringColor}`
            : undefined,
      }}
    >
      {avatar.src && !imgError ? (
        <img
          src={avatar.src}
          alt={avatar.alt || avatar.label || avatar.initials}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          className="font-star-display font-medium tracking-wide"
          style={{ fontSize: Math.max(11, Math.round(dim * 0.34)) }}
        >
          {avatar.initials}
        </span>
      )}
    </span>
  );

  if (!tooltipLabel) return orb;

  return <StarTooltip content={tooltipLabel}>{orb}</StarTooltip>;
}

export function EclipseAvatarGroup({
  avatars,
  max = 4,
  size = "sm",
  className,
}: EclipseAvatarGroupProps) {
  const { theme } = useStarTheme();
  const palette = ECLIPSE_PALETTES[theme];
  const dim = GROUP_DIAMETER[size];
  const safeMax = Math.max(1, max);
  const visible = avatars.slice(0, safeMax);
  const hidden = avatars.slice(safeMax);
  const overflowCount = hidden.length;
  const hiddenNames = hidden
    .map((item) => item.label ?? item.alt ?? item.initials)
    .filter(Boolean)
    .join("、");

  const overflowNode =
    overflowCount > 0 ? (
      <span
        tabIndex={hiddenNames ? 0 : undefined}
        aria-label={`另有 ${overflowCount} 位成员`}
        className={cn(
          "font-star-mono relative inline-flex shrink-0 items-center justify-center rounded-full",
          "border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] font-medium text-[var(--star-text)] ring-2 ring-[var(--star-bg)] tabular-nums",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
        )}
        style={{
          width: dim,
          height: dim,
          fontSize: Math.max(11, Math.round(dim * 0.32)),
        }}
      >
        +{overflowCount}
      </span>
    ) : null;

  return (
    <div
      role="group"
      aria-label={`成员头像组，共 ${avatars.length} 人`}
      className={cn("inline-flex items-center -space-x-2.5", className)}
    >
      {visible.map((avatar, index) => (
        <GroupOrbItem
          key={avatar.id ?? `${avatar.initials}-${index}`}
          avatar={avatar}
          dim={dim}
          ringColor={palette.corona}
        />
      ))}
      {overflowNode ? (
        hiddenNames ? (
          <StarTooltip content={hiddenNames}>{overflowNode}</StarTooltip>
        ) : (
          overflowNode
        )
      ) : null}
    </div>
  );
}
