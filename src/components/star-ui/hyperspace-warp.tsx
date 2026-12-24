import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export type HyperspaceWarpVariant = "wormhole" | "hyperjump";

interface WarpPalette {
  bg: [number, number, number];
  c1: [number, number, number]; // deep tunnel / outer streaks
  c2: [number, number, number]; // energetic Doppler mid-tone
  core: [number, number, number]; // incandescent horizon corona
  cssStreak: string;
}

const WARP_PALETTES: Record<StarTheme, WarpPalette> = {
  "deep-space": {
    bg: [0.008, 0.015, 0.05],
    c1: [0.16, 0.34, 0.92],
    c2: [0.46, 0.28, 0.95],
    core: [0.76, 0.9, 1.0],
    cssStreak: "#93b4ff",
  },
  observatory: {
    bg: [0.014, 0.018, 0.036],
    c1: [0.85, 0.62, 0.28],
    c2: [0.28, 0.48, 0.85],
    core: [1.0, 0.93, 0.78],
    cssStreak: "#e6c07b",
  },
  nebula: {
    bg: [0.018, 0.008, 0.048],
    c1: [0.72, 0.24, 0.96],
    c2: [0.1, 0.78, 0.92],
    core: [0.96, 0.84, 1.0],
    cssStreak: "#c084fc",
  },
  orbital: {
    bg: [0.006, 0.02, 0.042],
    c1: [0.12, 0.62, 0.95],
    c2: [0.42, 0.84, 1.0],
    core: [0.88, 0.97, 1.0],
    cssStreak: "#38bdf8",
  },
};

const VERTEX_SHADER = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uProgress;
uniform float uTravel;
uniform float uStretch;
uniform float uTunnelMix;
uniform float uBloom;
uniform float uAlpha;
uniform float uShake;
uniform vec3 uBg;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uCore;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float hash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

// Seamless 3D value noise used with unit-circle (dir.x, dir.y, z) to guarantee ZERO seam at +/-PI
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);

  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}

float fbm3(vec3 p) {
  float val = 0.0;
  float amp = 0.54;
  for (int i = 0; i < 4; i++) {
    val += amp * noise3(p);
    p = p * 2.06 + vec3(1.7, -2.3, 3.1);
    amp *= 0.5;
  }
  return val;
}

// Wrap angular difference seamlessly across -PI..PI
float wrapAngle(float a) {
  return mod(a + PI, TWO_PI) - PI;
}

// Evaluate one layer of relativistic star-pillars using integer sector counts + [-1, 0, 1] neighbors
vec3 starPillarLayer(vec2 p, float r, float sectors, float seed, float speedMul, float densityThresh, float stretch) {
  float ang = atan(p.y, p.x);
  float logR = log(max(r, 0.002));
  float sectorSize = TWO_PI / sectors;
  float baseIdx = floor((ang + PI) / sectorSize);

  vec3 acc = vec3(0.0);
  for (int k = -1; k <= 1; k++) {
    float idx = mod(baseIdx + float(k) + sectors, sectors);
    float sCenter = -PI + (idx + 0.5) * sectorSize;

    // Deterministic per-sector properties
    float h1 = hash21(vec2(idx, seed));
    if (h1 < densityThresh) continue;

    float h2 = hash21(vec2(idx * 1.73 + 9.1, seed * 2.17));
    float h3 = hash21(vec2(idx * 2.91 + 3.7, seed * 0.83));
    float h4 = hash21(vec2(idx * 0.67 + 17.3, seed * 1.49));

    float jitter = (h2 - 0.5) * sectorSize * 0.68;
    float dAng = wrapAngle(ang - (sCenter + jitter));

    // Arc distance scales naturally with radius so streaks taper to razor needles toward center
    float arcDist = abs(dAng) * r;
    float beamWidth = mix(0.0022, 0.0046, h3) * (0.45 + r * 0.85);
    float perp = exp(-(arcDist * arcDist) / max(1e-6, beamWidth * beamWidth));
    if (perp < 0.003) continue;

    // Radial travel in log-space gives exact perspective acceleration away from vanishing point
    float period = 3.2;
    float headPos = mod(-uTravel * speedMul * (0.65 + h3 * 0.85) + h4 * period, period);
    // Map radial position monotonically outward (-2.8 .. 0.4)
    float rCoord = logR + 2.75;
    float delta = headPos - rCoord;

    // Trail length collapses to crisp star dots when stretch -> 0, elongates to blazing pillars when stretch -> 1
    float tailLen = mix(0.06, 0.9 + h3 * 1.15, stretch);
    float along = 0.0;
    if (delta >= 0.0 && delta <= tailLen) {
      float t = delta / max(tailLen, 1e-4);
      // Blazing leading head fading cleanly backward into tail
      along = pow(1.0 - t, mix(1.3, 2.2, stretch));
    }
    // Bright white-hot pinpoint coma right at leading tip
    float tip = exp(-delta * delta * (mix(900.0, 260.0, stretch)));
    float energy = (along * (0.55 + 0.85 * stretch) + tip * 1.6) * perp;

    // Fade gently at center horizon so stars emerge naturally instead of crowding throat
    float innerFade = smoothstep(0.035, 0.2, r);
    float outerFade = smoothstep(1.65, 0.5, r);

    // Authentic Doppler blue-shift + blackbody spectral mix
    vec3 tint = mix(uColor1, uCore, 0.48 + 0.35 * h2);
    tint = mix(tint, uColor2, h4 * 0.45);
    tint = mix(tint, vec3(1.0), clamp(tip * 0.85, 0.0, 1.0));

    acc += tint * energy * innerFade * outerFade * (0.5 + 0.95 * h3);
  }
  return acc;
}

vec3 sampleTunnel(vec2 dir, float r) {
  // Logarithmic cylindrical depth creates true rushing 3D tunnel perspective
  float z = 1.05 / (r + 0.085) + uTravel * 2.15;

  // Seamless twist around cylinder axis without atan seam
  float twist = 0.55 / (r + 0.35) + uTravel * 0.18;
  float ct = cos(twist);
  float st = sin(twist);
  vec2 twisted = mat2(ct, -st, st, ct) * dir;

  float n1 = fbm3(vec3(twisted * 2.4, z * 0.34));
  float n2 = fbm3(vec3(twisted * 4.6 + vec2(3.1, -1.7), z * 0.58 + n1 * 1.1));
  float ridges = smoothstep(0.32, 0.86, n1 * 0.65 + n2 * 0.45);

  // Subtle plasma filaments rushing toward viewer
  float filaments = pow(smoothstep(0.45, 0.92, noise3(vec3(twisted * 9.0, z * 1.05))), 2.2);

  // Keep center vanishing throat deep & dark before peak bloom, bright luminous wall around it
  float wallMask = smoothstep(0.02, 0.24, r) * smoothstep(1.5, 0.22, r);
  vec3 wallCol = mix(uColor1, uColor2, smoothstep(0.25, 0.8, n2));
  wallCol = mix(wallCol, uCore, filaments * 0.62);

  return wallCol * (ridges * 0.62 + filaments * 0.78) * wallMask;
}

vec3 acesToneMap(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
  vec2 uv = (vUv - 0.5) * aspect;

  // Subtle G-force camera micro-shake during relativistic ignition
  vec2 shake = vec2(
    sin(uTravel * 73.0 + 1.1),
    cos(uTravel * 91.0 - 0.7)
  ) * uShake;

  // Slight anticipation radial pull-back right before surge
  float pull = 1.0 + 0.09 * sin(clamp(uProgress / 0.24, 0.0, 1.0) * PI) * (1.0 - uStretch);
  vec2 p = (uv + shake) * pull;

  float r = length(p);
  vec2 dir = p / max(r, 1e-4);

  // Physical relativistic chromatic aberration (radial RGB split scales with velocity)
  float ca = uStretch * (0.012 + r * 0.024);
  vec2 pR = p * (1.0 - ca);
  vec2 pG = p;
  vec2 pB = p * (1.0 + ca);

  vec3 col = uBg;

  // Volumetric wormhole plasma tunnel (strong in wormhole mode, whisper-subtle in hyperjump)
  if (uTunnelMix > 0.01) {
    float tR = dot(sampleTunnel(dir, r * (1.0 - ca * 1.15)), vec3(1.0, 0.3, 0.2));
    vec3 tG = sampleTunnel(dir, r);
    float tB = dot(sampleTunnel(dir, r * (1.0 + ca * 1.15)), vec3(0.2, 0.35, 1.0));
    vec3 chromTunnel = vec3(
      mix(tG.r, tR * 0.58, 0.45),
      tG.g,
      mix(tG.b, tB * 0.68, 0.5)
    );
    col += chromTunnel * uTunnelMix * 1.25;
  }

  // Dense multi-layer relativistic star pillars with RGB dispersion
  float streakDensityBoost = mix(0.0, 0.14, 1.0 - uTunnelMix);
  vec3 starsR =
    starPillarLayer(pR, length(pR), 72.0, 1.7, 1.05, 0.58 - streakDensityBoost, uStretch) +
    starPillarLayer(pR, length(pR), 120.0, 9.3, 0.72, 0.54 - streakDensityBoost, uStretch) * 0.62;
  vec3 starsG =
    starPillarLayer(pG, r, 72.0, 1.7, 1.05, 0.58 - streakDensityBoost, uStretch) +
    starPillarLayer(pG, r, 120.0, 9.3, 0.72, 0.54 - streakDensityBoost, uStretch) * 0.62;
  vec3 starsB =
    starPillarLayer(pB, length(pB), 72.0, 1.7, 1.05, 0.58 - streakDensityBoost, uStretch) +
    starPillarLayer(pB, length(pB), 120.0, 9.3, 0.72, 0.54 - streakDensityBoost, uStretch) * 0.62;

  vec3 stars = vec3(starsR.r, starsG.g, starsB.b);
  // Crisp foreground ultra-fast dust streaks for exhilarating speed perception
  stars += starPillarLayer(p, r, 180.0, 21.1, 1.45, 0.68 - streakDensityBoost, uStretch) * 0.48;
  col += stars * (0.7 + 0.42 * uStretch);

  // Organic FBM-modulated Einstein gravitational corona (keep dark center depth!)
  float coronaNoise = fbm3(vec3(dir * 3.8, uTravel * 0.85));
  float horizonRing = exp(-pow((r - 0.18 - coronaNoise * 0.045) * 9.0, 2.0)) * (0.2 + 0.48 * uStretch);
  float throatGlow = exp(-r * (6.8 - uBloom * 1.6)) * (0.12 + uBloom * 0.52);
  col += mix(uColor2, uCore, 0.58) * horizonRing * (0.38 + 0.68 * uTunnelMix);
  col += mix(uColor1, uCore, 0.52) * throatGlow;

  // Subtle peak gate pulse (rich cosmic glow, never washing out to flat white)
  col += mix(uColor1, uCore, 0.55) * uBloom * 0.14;

  // Cinematic ACES Filmic tone mapping with preserved deep blacks
  col = pow(acesToneMap(col * 1.04), vec3(0.98));
  fragColor = vec4(col, uAlpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export interface HyperspaceWarpProps {
  active: boolean;
  durationMs?: number;
  mode?: "fullscreen" | "contained";
  variant?: HyperspaceWarpVariant;
  targetLabel?: string;
  onPeak?: () => void;
  onComplete?: () => void;
  themeOverride?: StarTheme;
  className?: string;
}

export function HyperspaceWarp({
  active,
  durationMs = 1650,
  mode = "fullscreen",
  variant = "wormhole",
  targetLabel,
  onPeak,
  onComplete,
  themeOverride,
  className,
}: HyperspaceWarpProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onPeakRef = useRef(onPeak);
  const onCompleteRef = useRef(onComplete);
  onPeakRef.current = onPeak;
  onCompleteRef.current = onComplete;

  const { theme: contextTheme } = useStarTheme();
  const { isReduced } = useStarMotion();
  const activeTheme = themeOverride ?? contextTheme;

  const [labelOpacity, setLabelOpacity] = useState(0);
  const [reducedVeil, setReducedVeil] = useState(0);
  const [fallback2D, setFallback2D] = useState(false);

  const peakFiredRef = useRef(false);
  const completedRef = useRef(false);
  const startTimeRef = useRef(0);
  const safetyTimerRef = useRef(0);

  // Reduced-motion gentle cosmic veil fade (no radial streaking)
  useEffect(() => {
    if (!active || !isReduced) {
      setReducedVeil(0);
      return;
    }

    const total = Math.max(400, Math.min(700, Math.round(durationMs * 0.4)));
    setReducedVeil(1);
    setLabelOpacity(targetLabel ? 1 : 0);

    const peakTimer = window.setTimeout(() => {
      onPeakRef.current?.();
    }, Math.round(total * 0.5));

    const endTimer = window.setTimeout(() => {
      setReducedVeil(0);
      setLabelOpacity(0);
      onCompleteRef.current?.();
    }, total);

    return () => {
      window.clearTimeout(peakTimer);
      window.clearTimeout(endTimer);
    };
  }, [active, durationMs, isReduced, targetLabel]);

  // Warp session lifecycle & safety settlement timer (guarantees onPeak/onComplete even if tab hidden or context lost)
  useEffect(() => {
    if (!active) {
      if (safetyTimerRef.current) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = 0;
      }
      setFallback2D(false);
      peakFiredRef.current = false;
      completedRef.current = false;
      startTimeRef.current = 0;
      setLabelOpacity(0);
      return;
    }

    if (isReduced) return;

    startTimeRef.current = performance.now();
    peakFiredRef.current = false;
    completedRef.current = false;

    safetyTimerRef.current = window.setTimeout(() => {
      safetyTimerRef.current = 0;
      if (!peakFiredRef.current) {
        peakFiredRef.current = true;
        onPeakRef.current?.();
      }
      if (!completedRef.current) {
        completedRef.current = true;
        setLabelOpacity(0);
        onCompleteRef.current?.();
      }
    }, durationMs + 450);

    return () => {
      if (safetyTimerRef.current) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = 0;
      }
    };
  }, [active, durationMs, isReduced]);

  // Primary WebGL2 Relativistic Shader engine (with isolated fresh-canvas 2D fallback)
  useEffect(() => {
    if (!active || isReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const palette = WARP_PALETTES[activeTheme];
    let rafId = 0;
    if (!startTimeRef.current) {
      startTimeRef.current = performance.now();
    }
    const startTime = startTimeRef.current;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      if (safetyTimerRef.current) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = 0;
      }
      setLabelOpacity(0);
      onCompleteRef.current?.();
    };

    const updateTimeline = (progress: number) => {
      if (!peakFiredRef.current && progress >= 0.64) {
        peakFiredRef.current = true;
        onPeakRef.current?.();
      }
      if (targetLabel) {
        if (progress > 0.66 && progress < 0.96) {
          const lFade =
            progress < 0.76 ? (progress - 0.66) / 0.1 : 1 - (progress - 0.76) / 0.2;
          setLabelOpacity(Math.max(0, Math.min(1, lFade)));
        } else {
          setLabelOpacity(0);
        }
      }
    };

    // Fallback 2D renderer runs ONLY on a brand-new canvas mounted with key="fallback-2d"
    const runFallback2D = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return undefined;

      const resize2D = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize2D();
      const observer2D =
        typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize2D) : null;
      observer2D?.observe(canvas);

      const rays = Array.from({ length: 160 }, () => ({
        angle: Math.random() * Math.PI * 2,
        offset: Math.random(),
        speed: 0.6 + Math.random() * 1.1,
      }));

      const tick2D = (now: number) => {
        const progress = Math.min(1, (now - startTime) / Math.max(300, durationMs));
        updateTimeline(progress);

        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, rect.width);
        const h = Math.max(1, rect.height);
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.hypot(cx, cy);
        const fade = Math.min(1, progress / 0.16) * (progress > 0.68 ? 1 - (progress - 0.68) / 0.32 : 1);

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = `rgba(4, 8, 22, ${(fade * 0.85).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const ray of rays) {
          const d = ((progress * 2.2 * ray.speed + ray.offset) % 1) * maxR;
          const tail = Math.max(0, d - maxR * (0.06 + 0.25 * fade));
          ctx.strokeStyle = palette.cssStreak;
          ctx.globalAlpha = fade * 0.72;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ray.angle) * tail, cy + Math.sin(ray.angle) * tail);
          ctx.lineTo(cx + Math.cos(ray.angle) * d, cy + Math.sin(ray.angle) * d);
          ctx.stroke();
        }
        ctx.restore();

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick2D);
        } else {
          ctx.clearRect(0, 0, w, h);
          finish();
        }
      };

      rafId = window.requestAnimationFrame(tick2D);
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        observer2D?.disconnect();
      };
    };

    if (fallback2D) {
      return runFallback2D();
    }

    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      gl = null;
    }

    if (!gl) {
      setFallback2D(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setFallback2D(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback2D(true);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback2D(true);
      return;
    }

    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uProgress = gl.getUniformLocation(program, "uProgress");
    const uTravel = gl.getUniformLocation(program, "uTravel");
    const uStretch = gl.getUniformLocation(program, "uStretch");
    const uTunnelMix = gl.getUniformLocation(program, "uTunnelMix");
    const uBloom = gl.getUniformLocation(program, "uBloom");
    const uAlpha = gl.getUniformLocation(program, "uAlpha");
    const uShake = gl.getUniformLocation(program, "uShake");
    const uBg = gl.getUniformLocation(program, "uBg");
    const uColor1 = gl.getUniformLocation(program, "uColor1");
    const uColor2 = gl.getUniformLocation(program, "uColor2");
    const uCore = gl.getUniformLocation(program, "uCore");

    const resize = () => {
      if (!gl) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);

    let lastTime = startTime;
    let travel = 0;

    const tick = (now: number) => {
      if (!gl) return;
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      const progress = Math.min(1, (now - startTime) / Math.max(350, durationMs));
      updateTimeline(progress);

      // 4-Act relativistic velocity curve:
      // 1. Anticipation (0..0.16), 2. Surge (0.16..0.42), 3. Cruise (0.42..0.70), 4. Brake snap (0.70..1.0)
      let speed = 0.25;
      let stretch = 0;
      if (progress < 0.16) {
        const u = progress / 0.16;
        speed = 0.12 + u * u * 0.7;
        stretch = u * 0.18;
      } else if (progress < 0.42) {
        const u = (progress - 0.16) / 0.26;
        speed = 0.82 + Math.pow(u, 1.9) * 3.8;
        stretch = 0.18 + Math.pow(u, 1.35) * 0.82;
      } else if (progress < 0.7) {
        speed = 4.62;
        stretch = 1.0;
      } else {
        const u = (progress - 0.7) / 0.3;
        speed = 4.62 * Math.pow(1 - u, 2.3) + 0.08;
        stretch = Math.pow(1 - u, 2.2);
      }

      travel += speed * dt;

      const alphaIn = Math.min(1, progress / 0.14);
      const alphaOut = progress > 0.7 ? Math.pow(1 - (progress - 0.7) / 0.3, 1.25) : 1;
      const alpha = alphaIn * alphaOut;

      // Soft cinematic peak bloom right around theme-swap instant (0.64)
      const peakDist = Math.abs(progress - 0.64);
      const bloom = Math.exp(-peakDist * peakDist * 72);

      // Tunnel plasma mix: full volumetric cylinder in wormhole, subtle dust sheen in hyperjump
      const baseTunnel = variant === "wormhole" ? 1.0 : 0.16;
      const tunnelMix = baseTunnel * Math.min(1, stretch * 1.15);

      // Tiny relativistic G-force micro-shake peaking during ignition & cruise
      const shakeAmp = Math.sin(Math.min(1, Math.max(0, (progress - 0.16) / 0.56)) * Math.PI) * 0.0028;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uProgress, progress);
      gl.uniform1f(uTravel, travel);
      gl.uniform1f(uStretch, stretch);
      gl.uniform1f(uTunnelMix, tunnelMix);
      gl.uniform1f(uBloom, bloom);
      gl.uniform1f(uAlpha, alpha);
      gl.uniform1f(uShake, shakeAmp);
      gl.uniform3fv(uBg, palette.bg);
      gl.uniform3fv(uColor1, palette.c1);
      gl.uniform3fv(uColor2, palette.c2);
      gl.uniform3fv(uCore, palette.core);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        finish();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      observer?.disconnect();
      setFallback2D(true);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl?.deleteProgram(program);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, [active, activeTheme, durationMs, fallback2D, isReduced, mode, targetLabel, variant]);

  if (!active) return null;

  const content = (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none overflow-hidden",
        mode === "fullscreen" ? "fixed inset-0 z-50" : "absolute inset-0 z-30 rounded-[inherit]",
        className,
      )}
    >
      {isReduced ? (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: reducedVeil * 0.82,
            background:
              "radial-gradient(circle at center, color-mix(in oklab, var(--star-accent) 42%, var(--star-bg)) 0%, var(--star-bg) 78%)",
          }}
        />
      ) : (
        <canvas
          key={fallback2D ? "fallback-2d" : "webgl2"}
          ref={canvasRef}
          className="block h-full w-full"
        />
      )}

      {targetLabel && labelOpacity > 0.01 ? (
        <div
          className="absolute inset-0 flex items-center justify-center px-6 text-center"
          style={{ opacity: labelOpacity }}
        >
          <p
            className="font-star-display rounded-full px-5 py-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl"
            style={{
              background: "radial-gradient(closest-side, rgba(4, 7, 20, 0.62) 0%, transparent 100%)",
              textShadow:
                "0 2px 18px rgba(0, 0, 0, 0.85), 0 0 28px color-mix(in oklab, var(--star-accent) 80%, transparent)",
            }}
          >
            {targetLabel}
          </p>
        </div>
      ) : null}
    </div>
  );

  // Portal fullscreen warps to document.body so parent backdrop-filter/transform cards never trap fixed positioning
  if (mode === "fullscreen" && typeof document !== "undefined") {
    return createPortal(content, document.body);
  }
  return content;
}
