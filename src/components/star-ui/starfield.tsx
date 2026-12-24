import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

interface StarParticle {
  x: number;
  y: number;
  z: number; // 0.22 (far) .. 1.0 (near)
  radius: number;
  spriteSize: number;
  alpha: number;
  phase: number;
  phase2: number;
  speed1: number;
  speed2: number;
  hueIndex: number;
  tier: "dust" | "mid" | "hero";
  constellation: boolean;
}

interface StarPalette {
  stars: string[]; // RGB strings aligned with spectral classes (O/B, A, F/G, K/M, accent)
  milkyWay: [string, string, string];
  dustLane: string;
  lineColor: string;
  gridColor: string;
  glowBoost: number;
}

// Blackbody spectral palette harmonized per cosmic theme
const THEME_PALETTES: Record<StarTheme, StarPalette> = {
  "deep-space": {
    stars: ["#b7d4ff", "#f7faff", "#fff2d6", "#ffd2a6", "#dbe7ff"],
    milkyWay: ["rgba(86, 118, 214, 0.14)", "rgba(130, 108, 212, 0.1)", "rgba(218, 232, 255, 0.07)"],
    dustLane: "rgba(3, 5, 16, 0.42)",
    lineColor: "rgba(148, 169, 255, 0.16)",
    gridColor: "rgba(148, 169, 255, 0.06)",
    glowBoost: 1,
  },
  observatory: {
    stars: ["#d2e0ff", "#fffaf0", "#ffe7ba", "#f2c98a", "#e6c07b"],
    milkyWay: ["rgba(230, 192, 123, 0.11)", "rgba(128, 152, 200, 0.09)", "rgba(255, 244, 214, 0.06)"],
    dustLane: "rgba(5, 8, 15, 0.46)",
    lineColor: "rgba(230, 192, 123, 0.24)",
    gridColor: "rgba(230, 192, 123, 0.09)",
    glowBoost: 0.98,
  },
  nebula: {
    stars: ["#d8b4fe", "#faf5ff", "#a5f3fc", "#fbcfe8", "#f0abfc"],
    milkyWay: ["rgba(168, 85, 247, 0.18)", "rgba(34, 211, 238, 0.12)", "rgba(244, 114, 182, 0.11)"],
    dustLane: "rgba(7, 3, 20, 0.42)",
    lineColor: "rgba(192, 132, 252, 0.18)",
    gridColor: "rgba(34, 211, 238, 0.08)",
    glowBoost: 1.18,
  },
  orbital: {
    stars: ["#bae6fd", "#f0f9ff", "#e0f2fe", "#c7e2ff", "#7dd3fc"],
    milkyWay: ["rgba(56, 189, 248, 0.12)", "rgba(125, 211, 252, 0.07)", "rgba(226, 241, 255, 0.06)"],
    dustLane: "rgba(2, 7, 15, 0.46)",
    lineColor: "rgba(56, 189, 248, 0.18)",
    gridColor: "rgba(56, 189, 248, 0.1)",
    glowBoost: 0.96,
  },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function gaussianRandom(): number {
  const u = Math.max(1e-6, Math.random());
  const v = Math.max(1e-6, Math.random());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function createStarSprite(hex: string, size = 48): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext("2d");
  if (!sctx) return null;

  const [r, g, b] = hexToRgb(hex);
  const half = size / 2;
  const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
  // Incandescent white-hot core -> exponential Gaussian halo -> chromatic tail
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.1, `rgba(${Math.min(255, r + 45)}, ${Math.min(255, g + 45)}, ${Math.min(255, b + 45)}, 0.96)`);
  grad.addColorStop(0.24, `rgba(${r}, ${g}, ${b}, 0.56)`);
  grad.addColorStop(0.46, `rgba(${r}, ${g}, ${b}, 0.16)`);
  grad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, 0.04)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, size, size);
  return sprite;
}

function buildMilkyWayCanvas(
  w: number,
  h: number,
  palette: StarPalette,
): HTMLCanvasElement | null {
  if (typeof document === "undefined" || w <= 0 || h <= 0) return null;
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(w));
  off.height = Math.max(1, Math.round(h));
  const octx = off.getContext("2d");
  if (!octx) return null;

  const diag = Math.hypot(w, h);
  octx.save();
  octx.translate(w * 0.52, h * 0.48);
  octx.rotate(-0.46); // Natural tilted galactic plane

  // Broad luminous galactic haze layers
  const bandClouds = [
    { x: -diag * 0.18, y: -h * 0.03, rx: diag * 0.34, ry: h * 0.24, c: palette.milkyWay[0] },
    { x: diag * 0.06, y: h * 0.02, rx: diag * 0.38, ry: h * 0.22, c: palette.milkyWay[1] },
    { x: diag * 0.26, y: -h * 0.04, rx: diag * 0.28, ry: h * 0.19, c: palette.milkyWay[0] },
    { x: -diag * 0.04, y: h * 0.01, rx: diag * 0.25, ry: h * 0.14, c: palette.milkyWay[2] },
  ];

  for (const cloud of bandClouds) {
    octx.save();
    octx.translate(cloud.x, cloud.y);
    octx.scale(1, cloud.ry / Math.max(1, cloud.rx));
    const g = octx.createRadialGradient(0, 0, 0, 0, 0, cloud.rx);
    g.addColorStop(0, cloud.c);
    g.addColorStop(0.55, cloud.c.replace(/[\d.]+\)$/, (m) => `${(parseFloat(m) * 0.32).toFixed(3)})`));
    g.addColorStop(1, "rgba(0,0,0,0)");
    octx.fillStyle = g;
    octx.beginPath();
    octx.arc(0, 0, cloud.rx, 0, Math.PI * 2);
    octx.fill();
    octx.restore();
  }

  // Subtle dark cosmic dust lanes carving organic depth
  const dustLanes = [
    { x: -diag * 0.12, y: h * 0.01, rx: diag * 0.22, ry: h * 0.048, rot: 0.08 },
    { x: diag * 0.1, y: -h * 0.02, rx: diag * 0.24, ry: h * 0.055, rot: -0.06 },
  ];
  for (const lane of dustLanes) {
    octx.save();
    octx.translate(lane.x, lane.y);
    octx.rotate(lane.rot);
    octx.scale(1, lane.ry / Math.max(1, lane.rx));
    const dg = octx.createRadialGradient(0, 0, 0, 0, 0, lane.rx);
    dg.addColorStop(0, palette.dustLane);
    dg.addColorStop(0.65, "rgba(3,5,14,0.14)");
    dg.addColorStop(1, "rgba(0,0,0,0)");
    octx.fillStyle = dg;
    octx.beginPath();
    octx.arc(0, 0, lane.rx, 0, Math.PI * 2);
    octx.fill();
    octx.restore();
  }

  // Thousands of faint unresolved galactic dust pinpoints baked once
  const hazeCount = Math.min(900, Math.round((w * h) / 1400));
  for (let i = 0; i < hazeCount; i += 1) {
    const u = (Math.random() - 0.5) * diag * 1.1;
    const v = gaussianRandom() * h * 0.12;
    const r = 0.35 + Math.random() * 0.55;
    octx.globalAlpha = 0.08 + Math.random() * 0.24;
    octx.fillStyle = palette.stars[Math.floor(Math.random() * palette.stars.length)];
    octx.fillRect(u, v, r, r);
  }
  octx.restore();

  return off;
}

export interface StarfieldProps {
  className?: string;
  density?: number;
  parallaxStrength?: number;
  interactive?: boolean;
  showMilkyWay?: boolean;
  drift?: boolean;
  themeOverride?: StarTheme;
}

export function Starfield({
  className,
  density = 1,
  parallaxStrength = 18,
  interactive = true,
  showMilkyWay = true,
  drift = true,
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

    // Pre-render Gaussian PSF star sprites once per theme
    const sprites = palette.stars.map((hex) => createStarSprite(hex, 48));
    let milkyWayCanvas: HTMLCanvasElement | null = null;

    const buildStars = (w: number, h: number) => {
      const area = w * h;
      const count = Math.max(90, Math.min(540, Math.round((area / 3600) * countMultiplier)));

      // 2-3 subtle open star clusters
      const clusters = Array.from({ length: 2 + (w > 900 ? 1 : 0) }, () => ({
        x: w * (0.15 + Math.random() * 0.7),
        y: h * (0.15 + Math.random() * 0.7),
        spread: Math.min(w, h) * (0.09 + Math.random() * 0.08),
      }));

      const angle = -0.46;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const diag = Math.hypot(w, h);

      const next: StarParticle[] = [];
      for (let i = 0; i < count; i += 1) {
        const pick = Math.random();
        let x: number;
        let y: number;

        // 42% concentrated along the tilted Milky Way band, 14% in clusters, 44% across sky
        if (showMilkyWay && pick < 0.42) {
          const u = (Math.random() - 0.5) * diag * 1.1;
          const v = gaussianRandom() * h * 0.14;
          x = w * 0.52 + u * cosA - v * sinA;
          y = h * 0.48 + u * sinA + v * cosA;
        } else if (pick < 0.56) {
          const c = clusters[i % clusters.length];
          x = c.x + gaussianRandom() * c.spread;
          y = c.y + gaussianRandom() * c.spread;
        } else {
          x = Math.random() * w;
          y = Math.random() * h;
        }

        // Wrap into bounds cleanly
        x = ((x % w) + w) % w;
        y = ((y % h) + h) % h;

        // Power-law stellar magnitude distribution
        const mag = Math.random();
        let tier: StarParticle["tier"] = "dust";
        let z = 0.22 + Math.random() * 0.34;
        let radius = 0.45 + Math.random() * 0.45;
        let spriteSize = 3.2 + Math.random() * 3.8;
        let alpha = 0.22 + Math.random() * 0.42;

        if (mag > 0.965) {
          tier = "hero";
          z = 0.78 + Math.random() * 0.22;
          radius = 1.6 + Math.random() * 0.9;
          spriteSize = 20 + Math.random() * 14;
          alpha = 0.85 + Math.random() * 0.15;
        } else if (mag > 0.78) {
          tier = "mid";
          z = 0.48 + Math.random() * 0.36;
          radius = 0.95 + Math.random() * 0.65;
          spriteSize = 8 + Math.random() * 7;
          alpha = 0.48 + Math.random() * 0.38;
        }

        // Blackbody weighted hue index: mostly white/blue-white, fewer warm amber
        const hRoll = Math.random();
        const hueIndex =
          hRoll < 0.28 ? 0 : hRoll < 0.62 ? 1 : hRoll < 0.82 ? 2 : hRoll < 0.92 ? 3 : 4;

        next.push({
          x,
          y,
          z,
          radius,
          spriteSize,
          alpha,
          phase: Math.random() * Math.PI * 2,
          phase2: Math.random() * Math.PI * 2,
          // Keep scintillation dual-frequency safely under 2Hz
          speed1: 0.4 + Math.random() * 1.1,
          speed2: 1.1 + Math.random() * 1.35,
          hueIndex,
          tier,
          constellation: tier === "hero" || (tier === "mid" && i % 11 === 0),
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
      milkyWayCanvas = showMilkyWay ? buildMilkyWayCanvas(width, height, palette) : null;
    };

    const drawDiffractionSpikes = (
      x: number,
      y: number,
      length: number,
      color: string,
      alpha: number,
      withSecondary: boolean,
    ) => {
      const drawSpike = (dx: number, dy: number, len: number, width: number, op: number) => {
        const g = ctx.createLinearGradient(x - dx * len, y - dy * len, x + dx * len, y + dy * len);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.45, color);
        g.addColorStop(0.5, "rgba(255,255,255,1)");
        g.addColorStop(0.55, color);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.save();
        ctx.globalAlpha = op;
        ctx.strokeStyle = g;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x - dx * len, y - dy * len);
        ctx.lineTo(x + dx * len, y + dy * len);
        ctx.stroke();
        ctx.restore();
      };

      drawSpike(1, 0, length, 0.9, alpha * 0.72);
      drawSpike(0, 1, length, 0.9, alpha * 0.72);
      if (withSecondary) {
        drawSpike(0.707, 0.707, length * 0.45, 0.65, alpha * 0.34);
        drawSpike(-0.707, 0.707, length * 0.45, 0.65, alpha * 0.34);
      }
    };

    const drawOrbitalGrid = (w: number, h: number, ox: number, oy: number) => {
      ctx.save();
      ctx.strokeStyle = palette.gridColor;
      ctx.lineWidth = 1;
      const cx = w * 0.5 + ox * 0.22;
      const cy = h * 0.48 + oy * 0.22;
      const maxR = Math.hypot(w, h) * 0.54;
      for (let i = 1; i <= 3; i += 1) {
        const r = (maxR * i) / 3.4;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.stroke();

      // Subtle degree ticks along primary orbital ring
      const ringR = maxR / 3.4;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const inner = deg % 45 === 0 ? ringR - 7 : ringR - 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
        ctx.lineTo(cx + Math.cos(rad) * (ringR + 4), cy + Math.sin(rad) * (ringR + 4));
        ctx.stroke();
      }
      ctx.restore();
    };

    const startTime = performance.now();

    const render = (timeMs: number) => {
      const { width: w, height: h } = sizeRef.current;
      const elapsed = (timeMs - startTime) * 0.001;
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * (isReduced ? 1 : 0.055);
      p.y += (p.targetY - p.y) * (isReduced ? 1 : 0.055);

      ctx.clearRect(0, 0, w, h);

      // Subtle pre-baked Milky Way cloud layer
      if (milkyWayCanvas) {
        ctx.save();
        ctx.globalAlpha = isVivid ? 1 : 0.86;
        ctx.drawImage(milkyWayCanvas, p.x * 0.14, p.y * 0.14, w, h);
        ctx.restore();
      }

      if (activeTheme === "orbital") {
        drawOrbitalGrid(w, h, p.x, p.y);
      }

      const stars = starsRef.current;
      const constNodes: Array<{ x: number; y: number }> = [];
      const driftOffset = drift && !isReduced ? elapsed : 0;

      // Additive optical blending gives realistic star core brightness
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        const px = ((s.x + p.x * s.z + driftOffset * s.z * 2.1) % w + w) % w;
        const py = ((s.y + p.y * s.z + driftOffset * s.z * 0.65) % h + h) % h;

        // Dual-frequency organic atmospheric scintillation
        const wave = isReduced
          ? 1
          : 0.72 +
            0.18 * Math.sin(elapsed * s.speed1 + s.phase) +
            0.1 * Math.sin(elapsed * s.speed2 + s.phase2);
        const alpha = Math.min(1, s.alpha * wave * palette.glowBoost * (isVivid ? 1.15 : 1));
        const sprite = sprites[s.hueIndex % sprites.length];

        if (sprite && s.tier !== "dust") {
          const drawSize = s.spriteSize * (isVivid ? 1.18 : 1);
          ctx.globalAlpha = alpha;
          ctx.drawImage(sprite, px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);
        } else {
          // Crisp tiny pinpoint dust stars
          ctx.globalAlpha = alpha;
          ctx.fillStyle = palette.stars[s.hueIndex % palette.stars.length];
          ctx.beginPath();
          ctx.arc(px, py, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        if (s.tier === "hero") {
          const spikeLen = s.spriteSize * (activeTheme === "observatory" ? 0.92 : isVivid ? 0.88 : 0.7);
          drawDiffractionSpikes(
            px,
            py,
            spikeLen,
            palette.stars[s.hueIndex % palette.stars.length],
            alpha,
            activeTheme === "observatory" || activeTheme === "nebula" || isVivid,
          );
        }

        if (activeTheme === "observatory" && s.constellation) {
          constNodes.push({ x: px, y: py });
        }
      }
      ctx.restore();

      // Delicate golden constellation lines in Observatory theme
      if (activeTheme === "observatory" && constNodes.length > 1) {
        const maxDist = Math.min(190, Math.max(120, w * 0.14));
        const maxDistSq = maxDist * maxDist;
        ctx.save();
        ctx.strokeStyle = palette.lineColor;
        ctx.lineWidth = 0.75;
        for (let i = 0; i < constNodes.length; i += 1) {
          let links = 0;
          for (let j = i + 1; j < constNodes.length && links < 2; j += 1) {
            const dx = constNodes[i].x - constNodes[j].x;
            const dy = constNodes[i].y - constNodes[j].y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 1600 && dSq < maxDistSq) {
              ctx.globalAlpha = (1 - Math.sqrt(dSq) / maxDist) * 0.85;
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

    let rafId = 0;

    resize();
    render(performance.now());

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            if (isReduced || !rafId) render(performance.now());
          })
        : null;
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
  }, [activeTheme, density, drift, interactive, motionLevel, parallaxStrength, showMilkyWay]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none block h-full w-full", className)}
    />
  );
}
