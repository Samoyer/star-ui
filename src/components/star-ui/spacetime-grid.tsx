import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export interface SpacetimeGridProps {
  variant?: "cartesian" | "polar";
  massStrength?: number;
  waveAmplitude?: number;
  autoPulse?: boolean;
  interactive?: boolean;
  className?: string;
  children?: React.ReactNode;
}

interface GravityWave {
  x: number;
  y: number;
  bornAt: number;
}

interface GridPalette {
  line: string;
  accent: string;
  node: string;
}

const GRID_PALETTES: Record<StarTheme, GridPalette> = {
  "deep-space": {
    line: "rgba(124, 156, 255, 0.24)",
    accent: "rgba(167, 139, 250, 0.78)",
    node: "#dbe7ff",
  },
  observatory: {
    line: "rgba(230, 192, 123, 0.22)",
    accent: "rgba(230, 192, 123, 0.8)",
    node: "#fff2cf",
  },
  nebula: {
    line: "rgba(192, 132, 252, 0.24)",
    accent: "rgba(34, 211, 238, 0.82)",
    node: "#f0abfc",
  },
  orbital: {
    line: "rgba(56, 189, 248, 0.24)",
    accent: "rgba(125, 211, 252, 0.85)",
    node: "#bae6fd",
  },
};

export function SpacetimeGrid({
  variant = "cartesian",
  massStrength = 1,
  waveAmplitude = 1,
  autoPulse = true,
  interactive = true,
  className,
  children,
}: SpacetimeGridProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.5, active: false });
  const wavesRef = useRef<GravityWave[]>([]);
  const simTimeRef = useRef(0);
  const propsRef = useRef({ variant, massStrength, waveAmplitude, autoPulse, interactive });
  const redrawRef = useRef<(() => void) | null>(null);

  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";

  useEffect(() => {
    propsRef.current = { variant, massStrength, waveAmplitude, autoPulse, interactive };
    redrawRef.current?.();
  }, [variant, massStrength, waveAmplitude, autoPulse, interactive]);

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

    const palette = GRID_PALETTES[theme];
    let visible = true;
    let rafId = 0;
    let time = simTimeRef.current;
    let lastNow = performance.now();
    let lastPulseAt = time - 3;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    const displacePoint = (bx: number, by: number, w: number, h: number) => {
      const { massStrength: mass, waveAmplitude: amp } = propsRef.current;
      let dx = 0;
      let dy = 0;
      let energy = 0;

      // Gravity well centered at pointer (or gentle center depression in static/idle state)
      const px = (pointerRef.current.active ? pointerRef.current.x : 0.5) * w;
      const py = (pointerRef.current.active ? pointerRef.current.y : 0.5) * h;
      const activeMass = pointerRef.current.active ? mass : mass * 0.45;
      const vx = bx - px;
      const vy = by - py;
      const dist2 = vx * vx + vy * vy;
      const dist = Math.sqrt(dist2 + 1);
      const soft = Math.min(w, h) * 0.16;
      const pull = (activeMass * soft * soft * 0.48) / (dist2 + soft * soft);
      dx -= (vx / dist) * pull * 28;
      dy -= (vy / dist) * pull * 28 + pull * 14;
      energy += Math.min(1, pull * 1.4);

      // LIGO Quadrupole gravitational waves: cos(2*theta) alternating stretch / squeeze chirp
      const waves = wavesRef.current;
      for (let i = 0; i < waves.length; i++) {
        const wave = waves[i];
        const age = time - wave.bornAt;
        if (age < 0 || age > 4.2) continue;
        const wx = bx - wave.x * w;
        const wy = by - wave.y * h;
        const r = Math.sqrt(wx * wx + wy * wy + 1);
        const speed = Math.max(w, h) * 0.34;
        const front = age * speed;
        const width = Math.min(w, h) * 0.22;
        const diff = r - front;
        const env = Math.exp(-(diff * diff) / (2 * width * width)) * Math.exp(-age * 0.62);
        if (env < 0.01) continue;

        const theta = Math.atan2(wy, wx);
        // Chirp frequency increases smoothly near the wave tail
        const chirp = Math.sin(diff * 0.075 - age * 5.2);
        const quad = Math.cos(2 * theta);
        const strength = env * chirp * amp * 18;
        dx += Math.cos(theta) * quad * strength;
        dy += -Math.sin(theta) * quad * strength;
        energy += env * Math.abs(chirp) * 1.15;
      }

      return { x: bx + dx, y: by + dy, energy: Math.min(1, energy) };
    };

    const draw = () => {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.max(1, w / Math.max(1, canvas.getBoundingClientRect().width || 560));
      ctx.clearRect(0, 0, w, h);

      // Trim expired waves
      if (wavesRef.current.length > 0) {
        wavesRef.current = wavesRef.current.filter((wv) => time - wv.bornAt <= 4.4);
      }

      const { variant: mode } = propsRef.current;

      if (mode === "polar") {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.hypot(w, h) * 0.52;
        const rings = 9;
        const spokes = 20;
        const ringSamples = 48;

        ctx.strokeStyle = palette.line;
        ctx.lineWidth = 1 * dpr;

        for (let ri = 1; ri <= rings; ri++) {
          const r = (ri / rings) * maxR;
          ctx.beginPath();
          for (let s = 0; s <= ringSamples; s++) {
            const a = (s / ringSamples) * Math.PI * 2;
            const pt = displacePoint(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w, h);
            if (s === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }

        for (let si = 0; si < spokes; si++) {
          const a = (si / spokes) * Math.PI * 2;
          ctx.beginPath();
          for (let r = 0; r <= 18; r++) {
            const rad = (r / 18) * maxR;
            const pt = displacePoint(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, w, h);
            if (r === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }
      } else {
        const cols = 22;
        const rows = 14;
        const pts: Array<Array<{ x: number; y: number; energy: number }>> = [];

        for (let r = 0; r <= rows; r++) {
          const row: Array<{ x: number; y: number; energy: number }> = [];
          const by = (r / rows) * h;
          for (let c = 0; c <= cols; c++) {
            const bx = (c / cols) * w;
            row.push(displacePoint(bx, by, w, h));
          }
          pts.push(row);
        }

        // Horizontal lattice lines
        ctx.lineWidth = 1 * dpr;
        ctx.strokeStyle = palette.line;
        for (let r = 0; r <= rows; r++) {
          ctx.beginPath();
          for (let c = 0; c <= cols; c++) {
            const p = pts[r][c];
            if (c === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }

        // Vertical lattice lines
        for (let c = 0; c <= cols; c++) {
          ctx.beginPath();
          for (let r = 0; r <= rows; r++) {
            const p = pts[r][c];
            if (r === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }

        // Curvature-illuminated intersection nodes
        for (let r = 0; r <= rows; r++) {
          for (let c = 0; c <= cols; c++) {
            const p = pts[r][c];
            if (p.energy < 0.18) continue;
            ctx.fillStyle = p.energy > 0.58 ? palette.node : palette.accent;
            ctx.globalAlpha = Math.min(0.95, p.energy * 0.9);
            ctx.beginPath();
            ctx.arc(p.x, p.y, (1.1 + p.energy * 2) * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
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
      if (!isReduced) {
        time += dt;
        simTimeRef.current = time;
        if (propsRef.current.autoPulse && time - lastPulseAt >= 4.4) {
          lastPulseAt = time;
          wavesRef.current.push({ x: 0.5, y: 0.5, bornAt: time });
        }
        draw();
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    pointerRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      active: true,
    };
    if (isReduced) redrawRef.current?.();
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    wavesRef.current.push({ x, y, bornAt: isReduced ? simTimeRef.current - 0.65 : simTimeRef.current });
    if (isReduced) {
      redrawRef.current?.();
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      onClick={handleClick}
      className={cn(
        "relative overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_92%,black)]",
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
