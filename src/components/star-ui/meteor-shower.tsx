import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  speed: number;
  alpha: number;
  life: number;
  maxLife: number;
  width: number;
  isBolide: boolean;
  flarePos: number; // peak brightness normalized position (0.45..0.72)
  sparkTimer: number;
  trail: Array<{ x: number; y: number }>;
}

interface AblationSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Afterglow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  life: number;
  maxLife: number;
}

const METEOR_PALETTES: Record<
  StarTheme,
  { core: string; glow: string; ion: string; spark: string }
> = {
  "deep-space": {
    core: "#ffffff",
    glow: "rgba(186, 214, 255, 0.9)",
    ion: "rgba(110, 152, 255, 0.42)",
    spark: "#ffdca8",
  },
  observatory: {
    core: "#fffaf0",
    glow: "rgba(255, 224, 160, 0.92)",
    ion: "rgba(230, 192, 123, 0.42)",
    spark: "#ffe0a3",
  },
  nebula: {
    core: "#ffffff",
    glow: "rgba(232, 180, 255, 0.92)",
    ion: "rgba(56, 214, 240, 0.44)",
    spark: "#f5d0fe",
  },
  orbital: {
    core: "#f8fdff",
    glow: "rgba(148, 222, 255, 0.92)",
    ion: "rgba(56, 189, 248, 0.44)",
    spark: "#bae6fd",
  },
};

export interface MeteorShowerProps {
  className?: string;
  frequency?: "low" | "normal" | "high";
  angle?: number;
  speed?: number;
  bolideChance?: number;
  themeOverride?: StarTheme;
}

export function MeteorShower({
  className,
  frequency = "normal",
  angle = 32,
  speed = 1,
  bolideChance = 0.22,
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

    const palette = METEOR_PALETTES[activeTheme];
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

    const baseInterval = frequency === "high" ? 780 : frequency === "low" ? 3100 : 1750;
    const spawnInterval = motionLevel === "vivid" ? baseInterval * 0.54 : baseInterval;

    const meteors: Meteor[] = [];
    const sparks: AblationSpark[] = [];
    const afterglows: Afterglow[] = [];

    let lastTime = performance.now();
    let spawnTimer = 320;
    let rafId = 0;

    const spawnMeteor = (forceBolide = false) => {
      // Natural radiant perspective divergence (±6 deg)
      const jitterDeg = (Math.random() - 0.5) * 12;
      const rad = ((angle + jitterDeg) * Math.PI) / 180;
      const vx = Math.cos(rad);
      const vy = Math.sin(rad);
      const isBolide = forceBolide || Math.random() < bolideChance;

      const startX = Math.random() * width * 0.85 - width * 0.06;
      const startY = Math.random() * height * 0.34 - 24;
      const mSpeed = (isBolide ? 920 + Math.random() * 440 : 760 + Math.random() * 520) * speed;

      meteors.push({
        x: startX,
        y: startY,
        vx,
        vy,
        len: isBolide ? 150 + Math.random() * 120 : 72 + Math.random() * 88,
        speed: mSpeed,
        alpha: isBolide ? 0.96 : 0.45 + Math.random() * 0.36,
        life: 0,
        maxLife: isBolide ? 0.56 + Math.random() * 0.28 : 0.36 + Math.random() * 0.3,
        width: isBolide ? 2.4 + Math.random() * 1.1 : 1.0 + Math.random() * 0.7,
        isBolide,
        flarePos: 0.46 + Math.random() * 0.26,
        sparkTimer: 0,
        trail: [{ x: startX, y: startY }],
      });
    };

    // Seed one dramatic opening meteor soon after mount
    spawnMeteor(true);

    const drawTaperedPlume = (m: Meteor, alpha: number) => {
      const tx = m.x - m.vx * m.len;
      const ty = m.y - m.vy * m.len;
      // Normal perpendicular to flight vector
      const nx = -m.vy;
      const ny = m.vx;

      // 1. Soft wide ionization wake
      const ionGrad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      ionGrad.addColorStop(0, palette.ion);
      ionGrad.addColorStop(0.5, palette.ion.replace(/[\d.]+\)$/, "0.14)"));
      ionGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = alpha * (m.isBolide ? 0.95 : 0.65);
      ctx.fillStyle = ionGrad;
      const wakeW = m.width * (m.isBolide ? 2.8 : 2.1);
      ctx.beginPath();
      ctx.moveTo(m.x + nx * wakeW, m.y + ny * wakeW);
      ctx.lineTo(tx, ty);
      ctx.lineTo(m.x - nx * wakeW, m.y - ny * wakeW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Razor-sharp white-hot tapered wedge core
      const coreGrad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      coreGrad.addColorStop(0, palette.core);
      coreGrad.addColorStop(0.18, palette.glow);
      coreGrad.addColorStop(0.65, palette.ion);
      coreGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = coreGrad;
      const coreW = m.width * 0.95;
      ctx.beginPath();
      ctx.moveTo(m.x + nx * coreW, m.y + ny * coreW);
      ctx.lineTo(tx, ty);
      ctx.lineTo(m.x - nx * coreW, m.y - ny * coreW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3. Incandescent coma head halo
      const headR = m.width * (m.isBolide ? 6.2 : 3.8);
      const headGrad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, headR);
      headGrad.addColorStop(0, palette.core);
      headGrad.addColorStop(0.22, palette.glow);
      headGrad.addColorStop(0.55, palette.ion);
      headGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawBolideFlare = (x: number, y: number, radius: number, alpha: number) => {
      const g = ctx.createLinearGradient(x - radius, y, x + radius, y);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, palette.core);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.save();
      ctx.globalAlpha = alpha * 0.78;
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - radius, y);
      ctx.lineTo(x + radius, y);
      ctx.stroke();

      const gv = ctx.createLinearGradient(x, y - radius * 0.8, x, y + radius * 0.8);
      gv.addColorStop(0, "rgba(255,255,255,0)");
      gv.addColorStop(0.5, palette.core);
      gv.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = gv;
      ctx.beginPath();
      ctx.moveTo(x, y - radius * 0.8);
      ctx.lineTo(x, y + radius * 0.8);
      ctx.stroke();
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      spawnTimer -= dt * 1000;
      const cap = motionLevel === "vivid" ? 7 : 4;
      if (spawnTimer <= 0 && meteors.length < cap) {
        spawnMeteor(false);
        spawnTimer = spawnInterval * (0.55 + Math.random() * 0.9);
      }

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Lingering ionized afterglow trains
      for (let i = afterglows.length - 1; i >= 0; i -= 1) {
        const a = afterglows[i];
        a.life += dt;
        if (a.life >= a.maxLife) {
          afterglows.splice(i, 1);
          continue;
        }
        const t = 1 - a.life / a.maxLife;
        const g = ctx.createLinearGradient(a.x2, a.y2, a.x1, a.y1);
        g.addColorStop(0, palette.ion);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.globalAlpha = t * t * 0.34;
        ctx.strokeStyle = g;
        ctx.lineWidth = a.width * (0.6 + t * 1.4);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x1, a.y1);
        ctx.lineTo(a.x2, a.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Active meteors
      for (let i = meteors.length - 1; i >= 0; i -= 1) {
        const m = meteors[i];
        m.life += dt;
        m.x += m.vx * m.speed * dt;
        m.y += m.vy * m.speed * dt;

        const progress = m.life / m.maxLife;
        if (progress >= 1 || m.x - m.len > width + 60 || m.y - m.len > height + 60) {
          if (m.isBolide) {
            afterglows.push({
              x1: m.x - m.vx * m.len * 1.15,
              y1: m.y - m.vy * m.len * 1.15,
              x2: m.x,
              y2: m.y,
              width: m.width * 1.5,
              life: 0,
              maxLife: 0.55,
            });
          }
          meteors.splice(i, 1);
          continue;
        }

        // Physical atmospheric ablation brightness curve + mid-flight bolide flare
        const envelope =
          progress < 0.14 ? progress / 0.14 : Math.pow(1 - (progress - 0.14) / 0.86, 1.35);
        const flareDist = Math.abs(progress - m.flarePos);
        const flare = m.isBolide ? Math.exp(-flareDist * flareDist * 55) * 0.55 : 0;
        const alpha = Math.min(1, m.alpha * (envelope + flare));

        drawTaperedPlume(m, alpha);

        if (m.isBolide && flare > 0.16) {
          drawBolideFlare(m.x, m.y, m.width * 12 * flare, alpha);
        }

        // Shed fine incandescent ablation sparks behind bright meteors
        if (m.isBolide || m.alpha > 0.68) {
          m.sparkTimer += dt;
          const emitInterval = m.isBolide ? 0.028 : 0.058;
          if (m.sparkTimer >= emitInterval && sparks.length < 90) {
            m.sparkTimer = 0;
            const spread = (Math.random() - 0.5) * 58;
            const driftBack = 35 + Math.random() * 90;
            sparks.push({
              x: m.x - m.vx * (4 + Math.random() * 14),
              y: m.y - m.vy * (4 + Math.random() * 14),
              vx: -m.vx * driftBack - m.vy * spread,
              vy: -m.vy * driftBack + m.vx * spread + 16,
              size: m.isBolide ? 1.0 + Math.random() * 1.2 : 0.7 + Math.random() * 0.7,
              life: 0,
              maxLife: 0.25 + Math.random() * 0.35,
              color: palette.spark,
            });
          }
        }
      }

      // Render ablation sparks with drag
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.92;
        s.vy *= 0.92;
        const t = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = t * 0.85;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * t, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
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
  }, [activeTheme, angle, bolideChance, frequency, motionLevel, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none block h-full w-full", className)}
    />
  );
}
