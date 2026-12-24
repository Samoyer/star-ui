import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

interface StarParticle {
  x: number;
  y: number;
  z: number; // 0.3 (far) .. 1.0 (near)
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
  hueIndex: number;
  constellation: boolean;
}

const THEME_PALETTES: Record<StarTheme, { stars: string[]; lineColor: string; gridColor: string }> = {
  "deep-space": {
    stars: ["#eef2ff", "#bfd1ff", "#c4b5fd", "#ffffff"],
    lineColor: "rgba(148, 169, 255, 0.14)",
    gridColor: "rgba(148, 169, 255, 0.06)",
  },
  observatory: {
    stars: ["#fff6df", "#e6c07b", "#cddcf5", "#f7ecd2"],
    lineColor: "rgba(230, 192, 123, 0.22)",
    gridColor: "rgba(230, 192, 123, 0.09)",
  },
  nebula: {
    stars: ["#f5e8ff", "#d8b4fe", "#67e8f9", "#f9a8d4"],
    lineColor: "rgba(192, 132, 252, 0.16)",
    gridColor: "rgba(34, 211, 238, 0.08)",
  },
  orbital: {
    stars: ["#e6f4ff", "#7dd3fc", "#bae6fd", "#ffffff"],
    lineColor: "rgba(56, 189, 248, 0.16)",
    gridColor: "rgba(56, 189, 248, 0.11)",
  },
};

export interface StarfieldProps {
  className?: string;
  density?: number;
  parallaxStrength?: number;
  interactive?: boolean;
  themeOverride?: StarTheme;
}

export function Starfield({
  className,
  density = 1,
  parallaxStrength = 18,
  interactive = true,
  themeOverride,
}: StarfieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, x: 0, y: 0 });
  const starsRef = useRef<StarParticle[]>([]);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const { theme: contextTheme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const activeTheme = themeOverride ?? contextTheme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = THEME_PALETTES[activeTheme];
    const isReduced = motionLevel === "reduced";
    const isVivid = motionLevel === "vivid";
    const countMultiplier = density * (isVivid ? 1.25 : 1);

    const buildStars = (w: number, h: number) => {
      const area = w * h;
      const count = Math.max(40, Math.min(260, Math.round((area / 9500) * countMultiplier)));
      const next: StarParticle[] = [];
      for (let i = 0; i < count; i += 1) {
        const z = 0.28 + Math.random() * 0.72;
        const isBright = Math.random() > 0.84;
        next.push({
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          radius: isBright ? 1.25 + z * 1.15 : 0.45 + z * 0.85,
          alpha: isBright ? 0.65 + Math.random() * 0.35 : 0.22 + Math.random() * 0.48,
          phase: Math.random() * Math.PI * 2,
          // Keep twinkle frequency well under 1Hz (safe below 3Hz threshold)
          speed: 0.35 + Math.random() * 0.9,
          hueIndex: Math.floor(Math.random() * palette.stars.length),
          constellation: isBright && i % 2 === 0,
        });
      }
      starsRef.current = next;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars(width, height);
    };

    const drawOrbitalGrid = (w: number, h: number, ox: number, oy: number) => {
      ctx.save();
      ctx.strokeStyle = palette.gridColor;
      ctx.lineWidth = 1;
      const cx = w * 0.5 + ox * 0.25;
      const cy = h * 0.48 + oy * 0.25;
      const maxR = Math.hypot(w, h) * 0.55;
      for (let i = 1; i <= 3; i += 1) {
        const r = (maxR * i) / 3.4;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Meridian cross lines
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.stroke();

      // Subtle crosshair ticks
      const tickStep = 96;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      for (let x = tickStep; x < w; x += tickStep) {
        for (let y = tickStep; y < h; y += tickStep) {
          if ((x + y) % (tickStep * 2) !== 0) continue;
          ctx.beginPath();
          ctx.moveTo(x - 3, y);
          ctx.lineTo(x + 3, y);
          ctx.moveTo(x, y - 3);
          ctx.lineTo(x, y + 3);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    const render = (timeMs: number) => {
      const { width: w, height: h } = sizeRef.current;
      const t = timeMs * 0.001;
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * (isReduced ? 1 : 0.06);
      p.y += (p.targetY - p.y) * (isReduced ? 1 : 0.06);

      ctx.clearRect(0, 0, w, h);

      if (activeTheme === "orbital") {
        drawOrbitalGrid(w, h, p.x, p.y);
      }

      const stars = starsRef.current;
      const constNodes: Array<{ x: number; y: number }> = [];

      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        const px = (s.x + p.x * s.z + w) % w;
        const py = (s.y + p.y * s.z + h) % h;
        const twinkle = isReduced ? 1 : 0.72 + Math.sin(t * s.speed + s.phase) * 0.28;
        const alpha = Math.min(1, s.alpha * twinkle * (isVivid ? 1.15 : 1));
        const color = palette.stars[s.hueIndex % palette.stars.length];

        if (activeTheme === "nebula" && s.radius > 1.25) {
          ctx.save();
          ctx.globalAlpha = alpha * 0.26;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, s.radius * 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, s.radius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 4-point sparkle flare on brightest stars
        if (s.radius > 1.95 && (activeTheme === "observatory" || activeTheme === "nebula" || isVivid)) {
          const flare = s.radius * (isVivid ? 3.8 : 2.8);
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.75;
          ctx.globalAlpha = alpha * 0.65;
          ctx.beginPath();
          ctx.moveTo(px - flare, py);
          ctx.lineTo(px + flare, py);
          ctx.moveTo(px, py - flare);
          ctx.lineTo(px, py + flare);
          ctx.stroke();
        }
        ctx.restore();

        if (activeTheme === "observatory" && s.constellation) {
          constNodes.push({ x: px, y: py });
        }
      }

      // Draw gentle golden constellation lines in Observatory theme
      if (activeTheme === "observatory" && constNodes.length > 1) {
        const maxDist = Math.min(170, Math.max(115, w * 0.13));
        const maxDistSq = maxDist * maxDist;
        ctx.save();
        ctx.strokeStyle = palette.lineColor;
        ctx.lineWidth = 0.85;
        for (let i = 0; i < constNodes.length; i += 1) {
          let links = 0;
          for (let j = i + 1; j < constNodes.length && links < 2; j += 1) {
            const dx = constNodes[i].x - constNodes[j].x;
            const dy = constNodes[i].y - constNodes[j].y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 900 && dSq < maxDistSq) {
              ctx.globalAlpha = (1 - Math.sqrt(dSq) / maxDist) * 0.75;
              ctx.beginPath();
              ctx.moveTo(constNodes[i].x, constNodes[i].y);
              ctx.lineTo(constNodes[j].x, constNodes[j].y);
              ctx.stroke();
              links += 1;
            }
          }
        }
        ctx.restore();
      }
    };

    resize();
    render(performance.now());

    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || isReduced) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerRef.current.targetX = -nx * parallaxStrength;
      pointerRef.current.targetY = -ny * parallaxStrength;
    };

    if (interactive && !isReduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    let rafId = 0;
    const loop = (now: number) => {
      render(now);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (isReduced || document.hidden || rafId) return;
      rafId = window.requestAnimationFrame(loop);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    document.addEventListener("visibilitychange", onVisibility);
    startLoop();

    return () => {
      stopLoop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [activeTheme, density, interactive, motionLevel, parallaxStrength]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none block h-full w-full", className)}
    />
  );
}
