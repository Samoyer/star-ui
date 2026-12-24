import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";
import { NebulaBackdrop } from "./nebula-backdrop";
import { Starfield } from "./starfield";

interface ShaderPalette {
  bg: [number, number, number];
  c1: [number, number, number];
  c2: [number, number, number];
  c3: [number, number, number];
  starTint: [number, number, number];
}

const SHADER_PALETTES: Record<StarTheme, ShaderPalette> = {
  "deep-space": {
    bg: [0.015, 0.025, 0.07],
    c1: [0.22, 0.34, 0.78],
    c2: [0.42, 0.28, 0.76],
    c3: [0.16, 0.56, 0.88],
    starTint: [0.85, 0.91, 1.0],
  },
  observatory: {
    bg: [0.022, 0.032, 0.055],
    c1: [0.76, 0.58, 0.32],
    c2: [0.28, 0.4, 0.62],
    c3: [0.88, 0.76, 0.52],
    starTint: [1.0, 0.95, 0.84],
  },
  nebula: {
    bg: [0.032, 0.014, 0.072],
    c1: [0.68, 0.28, 0.92],
    c2: [0.08, 0.72, 0.86],
    c3: [0.92, 0.34, 0.66],
    starTint: [0.96, 0.88, 1.0],
  },
  orbital: {
    bg: [0.01, 0.028, 0.056],
    c1: [0.12, 0.56, 0.86],
    c2: [0.06, 0.34, 0.58],
    c3: [0.7, 0.88, 1.0],
    starTint: [0.8, 0.94, 1.0],
  },
};

const VERTEX_SHADER = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  // Single fullscreen triangle using gl_VertexID (no vertex buffer required)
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
uniform float uTime;
uniform vec2 uPointer;
uniform float uNebulaIntensity;
uniform float uStarIntensity;
uniform vec3 uBg;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec3 uStarTint;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    value += amp * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

vec3 starLayer(vec2 uv, float scale, float seed, float twinkleTime, float threshold) {
  vec2 st = uv * scale;
  vec2 id = floor(st);
  vec2 gv = fract(st) - 0.5;
  vec3 acc = vec3(0.0);

  // Sample 3x3 neighboring cells so soft star halos & spikes never clip at cell edges
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offs = vec2(float(x), float(y));
      vec2 cellId = id + offs;
      float n = hash21(cellId + seed);
      if (n < threshold) continue;

      vec2 jitter = vec2(hash21(cellId * 1.37 + seed), hash21(cellId * 2.13 + seed)) - 0.5;
      vec2 dVec = gv - offs - jitter * 0.72;
      float d = length(dVec);

      // Soft circular window strictly zero well before reaching neighbor boundary (1.25)
      float edgeFade = smoothstep(1.22, 0.35, d);
      if (edgeFade <= 0.0) continue;

      float mag = smoothstep(threshold, 1.0, n);
      // Pinpoint incandescent core + tight exponential optical halo
      float core = exp(-d * d * (1200.0 - mag * 760.0));
      float halo = exp(-d * (22.0 - mag * 10.0)) * (0.1 + mag * 0.28);

      // Crisp tapered diffraction spikes only on brightest 1st-magnitude stars
      float flare = 0.0;
      if (mag > 0.8) {
        float sx = exp(-abs(dVec.y) * 140.0) * exp(-abs(dVec.x) * 10.0);
        float sy = exp(-abs(dVec.x) * 140.0) * exp(-abs(dVec.y) * 10.0);
        flare = (sx + sy) * (mag - 0.8) * 1.65;
      }

      float tw = 0.8 + 0.2 * sin(twinkleTime * (0.7 + n * 1.0) + n * 41.3);
      float temp = hash21(cellId + seed * 3.1);
      vec3 tint = mix(vec3(0.7, 0.84, 1.0), vec3(1.0, 0.84, 0.66), temp);
      tint = mix(tint, uStarTint, 0.32);

      acc += tint * (core * 1.35 + halo + flare) * edgeFade * tw * (0.32 + mag * 0.85);
    }
  }
  return acc;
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
  vec2 drift = vec2(uTime * 0.008, -uTime * 0.004);

  // Domain-warped FBM volumetric nebula
  vec2 np = uv * 1.75 + uPointer * 0.09 + drift;
  vec2 q = vec2(fbm(np + vec2(0.0, 0.0)), fbm(np + vec2(5.2, 1.3)));
  vec2 r = vec2(
    fbm(np + 2.4 * q + vec2(1.7, 9.2) + uTime * 0.012),
    fbm(np + 2.4 * q + vec2(8.3, 2.8) - uTime * 0.01)
  );
  float cloud = fbm(np + 2.2 * r);

  // Diagonal galactic band modulation
  float bandCoord = uv.x * 0.55 + uv.y * 0.85;
  float band = exp(-bandCoord * bandCoord * 3.1);
  float nebulaMask = smoothstep(0.28, 0.86, cloud) * (0.38 + 0.82 * band);

  // Dark cosmic dust lanes for photographic depth
  float dust = smoothstep(0.42, 0.82, fbm(np * 2.1 + q * 1.5 + vec2(3.1, 4.7)));
  float extinction = 1.0 - dust * 0.6 * band;

  vec3 nebColor =
    uColor1 * pow(nebulaMask, 1.35) * 0.4 +
    uColor2 * smoothstep(0.36, 0.9, q.x) * band * 0.28 +
    uColor3 * smoothstep(0.48, 0.92, r.y) * nebulaMask * 0.22;

  vec3 col = uBg + nebColor * extinction * uNebulaIntensity;

  // 3-layer parallax procedural starfield (3x3 cell neighborhood, zero clipping)
  vec3 stars = vec3(0.0);
  stars += starLayer(uv + uPointer * 0.018 + drift * 0.22, 16.0, 1.1, uTime, 0.88);
  stars += starLayer(uv + uPointer * 0.04 + drift * 0.42, 32.0, 7.7, uTime, 0.85) * 0.62;
  stars += starLayer(uv + uPointer * 0.068 + drift * 0.65, 58.0, 13.3, uTime, 0.82) * 0.36;
  col += stars * uStarIntensity * (0.68 + 0.32 * band);

  // Subtle edge vignette preserving headline contrast
  float vig = 1.0 - dot(uv * 0.68, uv * 0.68);
  col *= clamp(vig, 0.38, 1.0);

  // Cinematic ACES tone mapping + subtle gamma
  col = pow(acesToneMap(col * 1.2), vec3(0.95));
  fragColor = vec4(col, 1.0);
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

export interface DeepSpaceShaderProps {
  className?: string;
  speed?: number;
  nebulaIntensity?: number;
  starIntensity?: number;
  interactive?: boolean;
  themeOverride?: StarTheme;
}

export function DeepSpaceShader({
  className,
  speed = 1,
  nebulaIntensity = 1,
  starIntensity = 1,
  interactive = true,
  themeOverride,
}: DeepSpaceShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ tx: 0, ty: 0, x: 0, y: 0 });
  const [fallback, setFallback] = useState(false);
  const { theme: contextTheme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const activeTheme = themeOverride ?? contextTheme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch {
      gl = null;
    }

    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    setFallback(false);

    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uPointer = gl.getUniformLocation(program, "uPointer");
    const uNebulaIntensity = gl.getUniformLocation(program, "uNebulaIntensity");
    const uStarIntensity = gl.getUniformLocation(program, "uStarIntensity");
    const uBg = gl.getUniformLocation(program, "uBg");
    const uColor1 = gl.getUniformLocation(program, "uColor1");
    const uColor2 = gl.getUniformLocation(program, "uColor2");
    const uColor3 = gl.getUniformLocation(program, "uColor3");
    const uStarTint = gl.getUniformLocation(program, "uStarTint");

    const palette = SHADER_PALETTES[activeTheme];
    const isReduced = motionLevel === "reduced";
    const isVivid = motionLevel === "vivid";

    const resize = () => {
      if (!gl) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const startTime = performance.now();

    const drawFrame = (now: number) => {
      if (!gl) return;
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * (isReduced ? 1 : 0.05);
      p.y += (p.ty - p.y) * (isReduced ? 1 : 0.05);

      const elapsed = isReduced ? 4.2 : ((now - startTime) * 0.001) * speed;

      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uPointer, p.x, p.y);
      gl.uniform1f(uNebulaIntensity, nebulaIntensity * (isVivid ? 1.18 : 1));
      gl.uniform1f(uStarIntensity, starIntensity * (isVivid ? 1.15 : 1));
      gl.uniform3fv(uBg, palette.bg);
      gl.uniform3fv(uColor1, palette.c1);
      gl.uniform3fv(uColor2, palette.c2);
      gl.uniform3fv(uColor3, palette.c3);
      gl.uniform3fv(uStarTint, palette.starTint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let rafId = 0;
    const loop = (now: number) => {
      drawFrame(now);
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

    resize();
    drawFrame(performance.now());

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            if (isReduced || !rafId) drawFrame(performance.now());
          })
        : null;
    observer?.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || isReduced) return;
      pointerRef.current.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerRef.current.ty = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      setFallback(true);
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    if (interactive && !isReduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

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
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl?.deleteProgram(program);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, [activeTheme, interactive, motionLevel, nebulaIntensity, speed, starIntensity]);

  if (fallback) {
    return (
      <div className={cn("pointer-events-none relative h-full w-full overflow-hidden", className)}>
        <NebulaBackdrop variant="aurora" intensity="balanced" />
        <Starfield themeOverride={activeTheme} interactive={interactive} />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none block h-full w-full", className)}
    />
  );
}
