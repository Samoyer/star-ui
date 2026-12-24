import { useEffect, useRef } from "react";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const CURSOR_COLORS: Record<StarTheme, string[]> = {
  "deep-space": ["#eef2ff", "#7c9cff", "#a78bfa"],
  observatory: ["#fff2cf", "#e6c07b", "#9fb4d9"],
  nebula: ["#f0abfc", "#c084fc", "#22d3ee"],
  orbital: ["#e2f1ff", "#38bdf8", "#7dd3fc"],
};

export interface StarCursorProps {
  forceEnabled?: boolean;
}

export function StarCursor({ forceEnabled = false }: StarCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { motionLevel } = useStarMotion();
  const { theme } = useStarTheme();

  const enabled = motionLevel !== "reduced" && (motionLevel === "vivid" || forceEnabled);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = CURSOR_COLORS[theme];
    const particles: TrailParticle[] = [];
    let width = 0;
    let height = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    let lastX = -999;
    let lastY = -999;

    const spawn = (x: number, y: number, count: number, speedScale: number) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (18 + Math.random() * 54) * speedScale;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          size: 1.4 + Math.random() * 2.2,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.4,
          color: palette[Math.floor(Math.random() * palette.length)],
        });
      }
      if (particles.length > 180) {
        particles.splice(0, particles.length - 180);
      }
    };

    const onMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (dist > 8) {
        spawn(e.clientX, e.clientY, 2, 0.35);
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };

    const onDown = (e: PointerEvent) => {
      spawn(e.clientX, e.clientY, 10, 1.3);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    let lastTime = performance.now();
    let rafId = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        const t = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = t * 0.85;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [enabled, theme]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
