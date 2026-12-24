import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export interface CometScrollTrackProps {
  mode?: "fixed" | "contained";
  position?: "top" | "bottom";
  progress?: number;
  tailScale?: number;
  showDustTail?: boolean;
  className?: string;
}

const COMET_PALETTES: Record<
  StarTheme,
  { ion: string; ionRgb: string; dust: string; dustRgb: string; coma: string }
> = {
  "deep-space": {
    ion: "#7dd3fc",
    ionRgb: "125, 211, 252",
    dust: "#fcd34d",
    dustRgb: "252, 211, 77",
    coma: "#eef2ff",
  },
  observatory: {
    ion: "#9fb4d9",
    ionRgb: "159, 180, 217",
    dust: "#e6c07b",
    dustRgb: "230, 192, 123",
    coma: "#fff7e0",
  },
  nebula: {
    ion: "#22d3ee",
    ionRgb: "34, 211, 238",
    dust: "#f472b6",
    dustRgb: "244, 114, 182",
    coma: "#fdf4ff",
  },
  orbital: {
    ion: "#38bdf8",
    ionRgb: "56, 189, 248",
    dust: "#fde68a",
    dustRgb: "253, 230, 138",
    coma: "#f0f9ff",
  },
};

function hashSeed(n: number) {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453;
  return s - Math.floor(s);
}

const STAGE_STARS = Array.from({ length: 28 }, (_, i) => ({
  x: hashSeed(i * 3.3),
  y: hashSeed(i * 7.9 + 5),
  r: 0.45 + Math.pow(hashSeed(i * 11.7), 2.5) * 1.15,
  a: 0.18 + hashSeed(i * 17.3) * 0.48,
}));

const DUST_MOTES = Array.from({ length: 24 }, (_, i) => ({
  t: 0.08 + hashSeed(i * 5.7) * 0.9,
  spread: (hashSeed(i * 9.3 + 2) - 0.15) * 1.15,
  r: 0.65 + hashSeed(i * 13.1) * 1.1,
  phase: hashSeed(i * 19.7) * Math.PI * 2,
}));

function CometContainedCanvas({
  progress,
  tailScale,
  showDustTail,
  className,
}: {
  progress: number;
  tailScale: number;
  showDustTail: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef(Math.max(0, Math.min(1, progress)));
  const propsRef = useRef({ tailScale, showDustTail });
  const redrawRef = useRef<(() => void) | null>(null);

  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";

  useEffect(() => {
    targetRef.current = Math.max(0, Math.min(1, progress));
    propsRef.current = { tailScale, showDustTail };
    redrawRef.current?.();
  }, [progress, tailScale, showDustTail]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const palette = COMET_PALETTES[theme];
    let displayProg = targetRef.current;
    let trailProg = targetRef.current;
    let smoothVel = 0;
    let time = 0;
    let rafId = 0;
    let lastNow = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    const draw = (dt: number) => {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.max(1, w / Math.max(1, canvas.getBoundingClientRect().width || 480));
      const padX = 28 * dpr;
      const usableW = Math.max(1, w - padX * 2);
      const trackY = h * 0.56;

      // Single unified spring: nucleus follows target tightly, trail lags naturally behind nucleus
      const target = targetRef.current;
      const prev = displayProg;
      if (isReduced) {
        displayProg = target;
        trailProg = target;
        smoothVel = 0;
      } else {
        const kHead = Math.min(1, dt * 13);
        const kTrail = Math.min(1, dt * 5.2);
        displayProg += (target - displayProg) * kHead;
        trailProg += (displayProg - trailProg) * kTrail;
        const instVel = (displayProg - prev) / Math.max(0.008, dt);
        smoothVel += (instVel - smoothVel) * Math.min(1, dt * 9);
      }

      const headX = padX + displayProg * usableW;
      const trailX = padX + trailProg * usableW;
      const velAbs = Math.min(2.6, Math.abs(smoothVel) * 1.45);
      const lagPx = Math.abs(headX - trailX);
      const { tailScale: tScale, showDustTail: dustOn } = propsRef.current;
      const ionLen = (isReduced ? 56 : 74 + velAbs * 52 + lagPx * 0.85) * Math.max(0.5, Math.min(1.8, tScale)) * dpr;
      const dustLen = ionLen * 0.84;

      ctx.clearRect(0, 0, w, h);

      // Subtle deep-space backdrop pinpoints
      for (let i = 0; i < STAGE_STARS.length; i++) {
        const st = STAGE_STARS[i];
        ctx.fillStyle = "#e8eeff";
        ctx.globalAlpha = st.a * (0.88 + 0.12 * Math.sin(time * 2.5 + i));
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Baseline faint orbit rail
      ctx.strokeStyle = "rgba(148, 169, 255, 0.2)";
      ctx.lineWidth = 2 * dpr;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(padX, trackY);
      ctx.lineTo(w - padX, trackY);
      ctx.stroke();

      // Slower lagging glowing rail trace behind the comet nucleus
      const trailGrad = ctx.createLinearGradient(padX, trackY, Math.max(padX + 1, headX), trackY);
      trailGrad.addColorStop(0, `rgba(${palette.ionRgb}, 0.04)`);
      trailGrad.addColorStop(0.62, `rgba(${palette.ionRgb}, 0.34)`);
      trailGrad.addColorStop(1, palette.coma);
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 2.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(padX, trackY);
      ctx.lineTo(Math.max(padX, Math.min(headX, trailX + (headX - trailX) * 0.92)), trackY);
      ctx.stroke();

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // Type II Dust Tail: broad, softly feathered curved golden plume diverging upward/back
      if (dustOn) {
        const curveLift = (14 + velAbs * 6) * dpr;
        const dustGrad = ctx.createLinearGradient(headX, trackY, headX - dustLen, trackY - curveLift * 1.45);
        dustGrad.addColorStop(0, `rgba(${palette.dustRgb}, 0.72)`);
        dustGrad.addColorStop(0.32, `rgba(${palette.dustRgb}, 0.34)`);
        dustGrad.addColorStop(1, `rgba(${palette.dustRgb}, 0)`);

        ctx.fillStyle = dustGrad;
        ctx.beginPath();
        ctx.moveTo(headX, trackY - 1.5 * dpr);
        ctx.quadraticCurveTo(
          headX - dustLen * 0.45,
          trackY - curveLift * 0.95,
          headX - dustLen,
          trackY - curveLift * 1.75,
        );
        ctx.quadraticCurveTo(
          headX - dustLen * 0.52,
          trackY - curveLift * 0.1,
          headX,
          trackY + 2.8 * dpr,
        );
        ctx.closePath();
        ctx.fill();

        // Trailing golden dust motes embedded in the curved fan
        for (let i = 0; i < DUST_MOTES.length; i++) {
          const m = DUST_MOTES[i];
          const mt = (m.t + (isReduced ? 0 : time * 0.22)) % 1;
          const mx = headX - mt * dustLen * 0.92;
          const my =
            trackY -
            Math.pow(mt, 1.35) * curveLift * 1.15 -
            m.spread * mt * 10 * dpr +
            Math.sin(time * 2 + m.phase) * 1.2 * dpr;
          ctx.fillStyle = `rgba(${palette.dustRgb}, ${((1 - mt) * 0.65).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.r * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Type I Ion Tail: 6 distinct longitudinal plasma rays streaming straight back with subtle solar-wind ripple
      const rayCount = 6;
      for (let i = 0; i < rayCount; i++) {
        const frac = (i / (rayCount - 1)) * 2 - 1; // -1 .. +1
        const len = ionLen * (1 - Math.abs(frac) * 0.24);
        const spreadY = frac * (4.2 + velAbs * 2.2) * dpr;
        const ripple = Math.sin(time * 7 + i * 1.4) * 1.4 * dpr * Math.abs(frac);
        const rGrad = ctx.createLinearGradient(headX, trackY, headX - len, trackY + spreadY);
        rGrad.addColorStop(0, `rgba(255, 255, 255, ${(i === 2 || i === 3 ? 0.82 : 0.42).toFixed(3)})`);
        rGrad.addColorStop(0.28, `rgba(${palette.ionRgb}, ${(0.48 - Math.abs(frac) * 0.22).toFixed(3)})`);
        rGrad.addColorStop(1, `rgba(${palette.ionRgb}, 0)`);
        ctx.strokeStyle = rGrad;
        ctx.lineWidth = (i === 2 || i === 3 ? 2.4 : 1.1) * dpr;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(headX, trackY);
        ctx.quadraticCurveTo(headX - len * 0.48, trackY + spreadY * 0.42 + ripple, headX - len, trackY + spreadY);
        ctx.stroke();
      }

      // Multi-layer gas coma (outer teal CN/C2 halo -> inner pearly coma -> blazing nucleus)
      const comaR = (18 + velAbs * 5) * dpr;
      const comaGrad = ctx.createRadialGradient(headX, trackY, 0, headX, trackY, comaR);
      comaGrad.addColorStop(0, "#ffffff");
      comaGrad.addColorStop(0.18, palette.coma);
      comaGrad.addColorStop(0.42, `rgba(${palette.ionRgb}, 0.42)`);
      comaGrad.addColorStop(1, `rgba(${palette.ionRgb}, 0)`);
      ctx.fillStyle = comaGrad;
      ctx.beginPath();
      ctx.arc(headX, trackY, comaR, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 4-point optical star glint at comet nucleus
      const spike = (8 + velAbs * 3.5) * dpr;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(headX, trackY - spike);
      ctx.lineTo(headX + 1.3 * dpr, trackY - 1.3 * dpr);
      ctx.lineTo(headX + spike, trackY);
      ctx.lineTo(headX + 1.3 * dpr, trackY + 1.3 * dpr);
      ctx.lineTo(headX, trackY + spike);
      ctx.lineTo(headX - 1.3 * dpr, trackY + 1.3 * dpr);
      ctx.lineTo(headX - spike, trackY);
      ctx.lineTo(headX - 1.3 * dpr, trackY - 1.3 * dpr);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    redrawRef.current = () => {
      if (isReduced) draw(0.016);
    };
    resize();
    draw(0.016);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            draw(0.016);
          })
        : null;
    ro?.observe(canvas);

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) * 0.001));
      lastNow = now;
      if (!isReduced) {
        time += dt;
        draw(dt);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    if (!isReduced) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      redrawRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [theme, isReduced]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-24 w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_94%,black)]",
        className,
      )}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}

export function CometScrollTrack({
  mode = "fixed",
  position = "top",
  progress = 0.62,
  tailScale = 1,
  showDustTail = true,
  className,
}: CometScrollTrackProps) {
  const fillRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  const uid = useId();
  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";
  const palette = COMET_PALETTES[theme];

  useEffect(() => {
    if (mode !== "fixed" || typeof window === "undefined") return;
    const supportsScrollTimeline =
      typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline", "scroll()");

    let lastY = window.scrollY;
    let lastT = performance.now();
    let smoothRatio = 0;
    let targetRatio = 0;
    let velBoost = 0;
    let rafId = 0;

    const applyHead = () => {
      if (!headRef.current) return;
      const xPx = smoothRatio * window.innerWidth;
      const scaleX = (1 + velBoost * 0.42) * Math.max(0.5, Math.min(1.8, tailScale));
      headRef.current.style.opacity = smoothRatio > 0.008 ? "1" : "0";
      headRef.current.style.transform = `translate3d(${xPx.toFixed(1)}px, -50%, 0) scaleX(${scaleX.toFixed(3)})`;
    };

    const tick = () => {
      rafId = 0;
      if (document.hidden || isReduced) return;
      // Smoothly couple comet head transform directly via DOM (zero React re-render lag)
      smoothRatio += (targetRatio - smoothRatio) * 0.24;
      velBoost *= 0.9;
      if (Math.abs(targetRatio - smoothRatio) < 0.0005 && velBoost < 0.01) {
        smoothRatio = targetRatio;
        velBoost = 0;
        applyHead();
        return;
      }
      applyHead();
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleFrame = () => {
      if (isReduced || rafId !== 0 || document.hidden) return;
      rafId = window.requestAnimationFrame(tick);
    };

    const readScroll = () => {
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      targetRatio = Math.max(0, Math.min(1, y / scrollable));
      const now = performance.now();
      const dt = Math.max(16, now - lastT);
      if (!isReduced) {
        velBoost = Math.min(1.5, (Math.abs(y - lastY) / dt) * 1.15);
      }
      lastY = y;
      lastT = now;

      if (!supportsScrollTimeline && fillRef.current) {
        fillRef.current.style.transform = `scaleX(${targetRatio})`;
      }

      if (isReduced) {
        smoothRatio = targetRatio;
        velBoost = 0;
        applyHead();
      } else {
        scheduleFrame();
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        readScroll();
      }
    };

    // Initial sync directly to DOM without starting an idle 60fps rAF loop
    const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetRatio = Math.max(0, Math.min(1, window.scrollY / scrollable));
    smoothRatio = targetRatio;
    velBoost = 0;
    if (!supportsScrollTimeline && fillRef.current) {
      fillRef.current.style.transform = `scaleX(${targetRatio})`;
    }
    applyHead();

    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", readScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", readScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [mode, isReduced, tailScale]);

  if (mode === "contained") {
    return (
      <CometContainedCanvas
        progress={progress}
        tailScale={tailScale}
        showDustTail={showDustTail}
        className={className}
      />
    );
  }

  const ionId = `comet-fix-ion-${uid}`;
  const dustId = `comet-fix-dust-${uid}`;
  const comaId = `comet-fix-coma-${uid}`;
  const blurId = `comet-fix-blur-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-x-0 z-[55] h-[3px]",
        position === "top" ? "top-0" : "bottom-0",
        className,
      )}
    >
      <div
        ref={fillRef}
        data-scroll-driven="true"
        className="star-comet-scroll-fill h-full w-full"
        style={{
          background: `linear-gradient(to right, rgba(${palette.ionRgb}, 0.14) 0%, ${palette.ion} 76%, ${palette.coma} 100%)`,
          boxShadow: `0 0 8px ${palette.ion}`,
          transform: "scaleX(0)",
        }}
      />
      <div
        ref={headRef}
        className="pointer-events-none absolute top-1/2 left-0 origin-right opacity-0 will-change-transform"
        style={{ width: "120px", height: "32px", marginLeft: "-106px" }}
      >
        <svg viewBox="0 0 120 32" width={120} height={32} className="overflow-visible">
          <defs>
            <filter id={blurId} x="-30%" y="-60%" width="160%" height="220%">
              <feGaussianBlur stdDeviation="1.4" />
            </filter>
            <linearGradient id={ionId} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor={palette.ion} stopOpacity="0" />
              <stop offset="65%" stopColor={palette.ion} stopOpacity="0.52" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id={dustId} x1="0%" y1="15%" x2="100%" y2="60%">
              <stop offset="0%" stopColor={palette.dust} stopOpacity="0" />
              <stop offset="65%" stopColor={palette.dust} stopOpacity="0.45" />
              <stop offset="100%" stopColor={palette.coma} stopOpacity="0.82" />
            </linearGradient>
            <radialGradient id={comaId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="28%" stopColor={palette.coma} stopOpacity="0.72" />
              <stop offset="72%" stopColor={palette.ion} stopOpacity="0.22" />
              <stop offset="100%" stopColor={palette.ion} stopOpacity="0" />
            </radialGradient>
          </defs>

          {showDustTail ? (
            <path
              d="M 106 16 Q 60 11 10 3 Q 50 16 106 18 Z"
              fill={`url(#${dustId})`}
              filter={`url(#${blurId})`}
            />
          ) : null}
          <path d="M 106 14.2 L 4 16 L 106 17.8 Z" fill={`url(#${ionId})`} />
          <path d="M 106 12.6 Q 58 14 22 15.6" stroke={`url(#${ionId})`} strokeWidth="0.9" fill="none" opacity="0.55" />
          <path d="M 106 19.2 Q 58 18 28 16.6" stroke={`url(#${ionId})`} strokeWidth="0.9" fill="none" opacity="0.45" />
          <circle cx={106} cy={16} r={9} fill={`url(#${comaId})`} />
          <path
            d="M 106 9 L 107.2 14.8 L 113 16 L 107.2 17.2 L 106 23 L 104.8 17.2 L 99 16 L 104.8 14.8 Z"
            fill="#ffffff"
          />
        </svg>
      </div>
    </div>
  );
}
