import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

interface Meteor {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  life: number;
  maxLife: number;
  width: number;
}

const METEOR_COLORS: Record<StarTheme, { head: string; tail: string }> = {
  "deep-space": { head: "rgba(235, 242, 255, 1)", tail: "rgba(124, 156, 255, 0)" },
  observatory: { head: "rgba(255, 242, 207, 1)", tail: "rgba(230, 192, 123, 0)" },
  nebula: { head: "rgba(245, 208, 254, 1)", tail: "rgba(34, 211, 238, 0)" },
  orbital: { head: "rgba(226, 241, 255, 1)", tail: "rgba(56, 189, 248, 0)" },
};

export interface MeteorShowerProps {
  className?: string;
  frequency?: "low" | "normal" | "high";
  angle?: number;
  speed?: number;
  themeOverride?: StarTheme;
}

export function MeteorShower({
  className,
  frequency = "normal",
  angle = 32,
  speed = 1,
  themeOverride,
}: MeteorShowerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme: contextTheme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const activeTheme = themeOverride ?? contextTheme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = METEOR_COLORS[activeTheme];
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    if (motionLevel === "reduced") {
      ctx.clearRect(0, 0, width, height);
      return;
    }

    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);

    const rad = (angle * Math.PI) / 180;
    const vx = Math.cos(rad);
    const vy = Math.sin(rad);

    const baseInterval =
      frequency === "high" ? 900 : frequency === "low" ? 3200 : 1900;
    const spawnInterval = motionLevel === "vivid" ? baseInterval * 0.52 : baseInterval;

    const meteors: Meteor[] = [];
    let lastTime = performance.now();
    let spawnTimer = spawnInterval * 0.35;
    let rafId = 0;

    const spawn = () => {
      const startX = Math.random() * width * 0.9 - width * 0.08;
      const startY = Math.random() * height * 0.38 - 30;
      meteors.push({
        x: startX,
        y: startY,
        len: 70 + Math.random() * 110,
        speed: (320 + Math.random() * 240) * speed,
        alpha: 0.55 + Math.random() * 0.4,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.65,
        width: 1.1 + Math.random() * 0.85,
      });
    };

    // Seed one subtle meteor soon after mount
    spawn();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      spawnTimer -= dt * 1000;
      if (spawnTimer <= 0 && meteors.length < (motionLevel === "vivid" ? 7 : 4)) {
        spawn();
        spawnTimer = spawnInterval * (0.65 + Math.random() * 0.75);
      }

      for (let i = meteors.length - 1; i >= 0; i -= 1) {
        const m = meteors[i];
        m.life += dt;
        m.x += vx * m.speed * dt;
        m.y += vy * m.speed * dt;

        const progress = m.life / m.maxLife;
        if (progress >= 1 || m.x - m.len > width || m.y - m.len > height) {
          meteors.splice(i, 1);
          continue;
        }

        const fade = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
        const alpha = m.alpha * fade;
        const tx = m.x - vx * m.len;
        const ty = m.y - vy * m.len;

        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, palette.head);
        grad.addColorStop(1, palette.tail);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = palette.head;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    const start = () => {
      if (document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(loop);
    };

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeTheme, angle, frequency, motionLevel, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none block h-full w-full", className)}
    />
  );
}
