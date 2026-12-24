import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

interface AuroraPalette {
  bg: [number, number, number];
  low: [number, number, number]; // bright lower emission edge
  mid: [number, number, number];
  high: [number, number, number]; // faint upper curtain glow
}

const AURORA_PALETTES: Record<StarTheme, AuroraPalette> = {
  "deep-space": {
    bg: [0.014, 0.024, 0.068],
    low: [0.16, 0.92, 0.68],
    mid: [0.28, 0.56, 0.98],
    high: [0.56, 0.34, 0.92],
  },
  observatory: {
    bg: [0.02, 0.028, 0.052],
    low: [0.92, 0.78, 0.44],
    mid: [0.26, 0.68, 0.74],
    high: [0.42, 0.52, 0.78],
  },
  nebula: {
    bg: [0.028, 0.014, 0.068],
    low: [0.18, 0.9, 0.94],
    mid: [0.76, 0.36, 0.98],
    high: [0.94, 0.36, 0.66],
  },
  orbital: {
    bg: [0.01, 0.026, 0.052],
    low: [0.36, 0.88, 1.0],
    mid: [0.12, 0.56, 0.92],
    high: [0.7, 0.88, 1.0],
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
uniform float uTime;
uniform vec2 uPointer;
uniform float uIntensity;
uniform vec3 uBg;
uniform vec3 uLow;
uniform vec3 uMid;
uniform vec3 uHigh;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

// Realistic pinpoint optical star layer with per-cell jitter, power-law brightness, blackbody tint & subtle scintillation
vec3 starLayer(vec2 uv, float scale, float threshold, float t, float seed) {
  vec2 aspectUv = vec2(uv.x * (uResolution.x / max(1.0, uResolution.y)), uv.y) * scale + seed;
  vec2 id = floor(aspectUv);
  vec2 gv = fract(aspectUv) - 0.5;
  float h = hash21(id + seed);
  if (h < threshold) return vec3(0.0);

  vec2 jitter = (hash22(id + seed * 1.7) - 0.5) * 0.64;
  float d2 = dot(gv - jitter, gv - jitter);
  float mag = pow(clamp((h - threshold) / max(1e-4, 1.0 - threshold), 0.0, 1.0), 2.8);
  float coreSize = mix(420.0, 130.0, mag);
  float psf = exp(-d2 * coreSize);

  // Subtle blackbody color spread (cool blue-white -> crisp white -> warm cream)
  float temp = fract(h * 37.3);
  vec3 tint = mix(vec3(0.76, 0.87, 1.0), vec3(1.0, 0.96, 0.9), smoothstep(0.25, 0.82, temp));
  tint = mix(tint, vec3(1.0, 0.86, 0.7), smoothstep(0.85, 1.0, temp));

  // Delicate rapid atmospheric scintillation (no slow fake breathing)
  float phase = h * 93.7;
  float scint = 0.84 + 0.16 * (sin(t * 4.8 + phase) * 0.6 + sin(t * 8.3 + phase * 1.7) * 0.4);
  return tint * psf * (0.18 + mag * 1.15) * scint;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 curtainLayer(vec2 uv, float t, float baseY, float seed, float speed, float heightScale) {
  // Horizontal undulating magnetic ribbon wave
  float xShift = uv.x * 2.3 + uPointer.x * 0.32 + seed * 3.7;
  float wave =
    sin(xShift + t * speed * 0.85) * 0.09 +
    sin(xShift * 2.1 - t * speed * 0.6 + seed) * 0.045 +
    (fbm(vec2(xShift * 0.85, t * speed * 0.25 + seed)) - 0.5) * 0.14;

  float yBase = baseY + wave + uPointer.y * 0.06;
  float dy = uv.y - yBase;

  // Vertical silk curtain: crisp bright bottom emission edge fading smoothly to exact 0 upward
  if (dy < -0.06 || dy > heightScale) return vec3(0.0);

  float bottomEdge = smoothstep(-0.05, 0.05, dy);
  float topEnvelope = smoothstep(heightScale, heightScale * 0.12, dy);
  float topFade = exp(-max(0.0, dy) * (4.0 / max(0.2, heightScale))) * topEnvelope;

  // Fine vertical geomagnetic ray striations
  float rayCoord = uv.x * 22.0 + sin(uv.x * 5.0 + t * 0.4 + seed) * 1.4;
  float rays = 0.55 + 0.45 * pow(noise(vec2(rayCoord, t * 0.28 + seed * 5.0)), 1.5);
  float fineRays = 0.72 + 0.28 * noise(vec2(uv.x * 64.0 + t * 0.5, dy * 3.0 + seed));

  // Altitude gradient: emerald/cyan bottom -> indigo/violet top
  float hNorm = clamp(dy / max(0.15, heightScale), 0.0, 1.0);
  vec3 tint = mix(uLow, uMid, smoothstep(0.06, 0.48, hNorm));
  tint = mix(tint, uHigh, smoothstep(0.45, 0.92, hNorm));

  float edgeBoost = exp(-pow((dy - 0.035) * 16.0, 2.0)) * 0.5 * topEnvelope;
  float strength = bottomEdge * topFade * rays * fineRays + edgeBoost * rays;
  return tint * strength;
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
  vec2 uv = vUv;
  vec3 col = uBg;

  // Three overlapping vertical aurora curtains at staggered altitudes with seamless sky fade
  vec3 c1 = curtainLayer(uv, uTime, 0.22, 1.1, 0.45, 0.68) * 0.72;
  vec3 c2 = curtainLayer(uv, uTime, 0.34, 4.7, 0.34, 0.6) * 0.56;
  vec3 c3 = curtainLayer(uv, uTime, 0.14, 8.3, 0.26, 0.72) * 0.4;

  float skyCeilingFade = smoothstep(1.0, 0.72, uv.y);
  vec3 aurora = (c1 + c2 + c3) * uIntensity * skyCeilingFade;
  float auroraLum = dot(aurora, vec3(0.299, 0.587, 0.114));

  // Three staggered optical pinpoint star layers attenuated naturally behind dense glowing curtains
  vec3 stars =
    starLayer(uv, 34.0, 0.942, uTime, 1.3) +
    starLayer(uv, 62.0, 0.955, uTime, 7.9) * 0.72 +
    starLayer(uv, 105.0, 0.968, uTime, 19.4) * 0.48;
  col += stars * (1.0 - clamp(auroraLum * 0.52, 0.0, 0.68));
  col += aurora;

  // Gentle horizon silhouette darkening
  col *= smoothstep(0.0, 0.18, uv.y) * 0.55 + 0.45;
  col = pow(acesToneMap(col * 1.06), vec3(0.96));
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

export interface AuroraCurtainProps {
  className?: string;
  speed?: number;
  intensity?: number;
  interactive?: boolean;
  themeOverride?: StarTheme;
}

export function AuroraCurtain({
  className,
  speed = 1,
  intensity = 1,
  interactive = true,
  themeOverride,
}: AuroraCurtainProps) {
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
    const uIntensity = gl.getUniformLocation(program, "uIntensity");
    const uBg = gl.getUniformLocation(program, "uBg");
    const uLow = gl.getUniformLocation(program, "uLow");
    const uMid = gl.getUniformLocation(program, "uMid");
    const uHigh = gl.getUniformLocation(program, "uHigh");

    const palette = AURORA_PALETTES[activeTheme];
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
    let visible = true;
    let rafId = 0;

    const draw = (now: number) => {
      if (!gl) return;
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * (isReduced ? 1 : 0.05);
      p.y += (p.ty - p.y) * (isReduced ? 1 : 0.05);

      const elapsed = isReduced ? 3.2 : (now - startTime) * 0.001 * speed;
      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uPointer, p.x, p.y);
      gl.uniform1f(uIntensity, intensity * (isVivid ? 1.18 : 1));
      gl.uniform3fv(uBg, palette.bg);
      gl.uniform3fv(uLow, palette.low);
      gl.uniform3fv(uMid, palette.mid);
      gl.uniform3fv(uHigh, palette.high);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    resize();
    draw(performance.now());

    const resizeObs =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            if (isReduced || !rafId) draw(performance.now());
          })
        : null;
    resizeObs?.observe(canvas);

    const loop = (now: number) => {
      draw(now);
      rafId = window.requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (isReduced || document.hidden || !visible || rafId) return;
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
    io?.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || isReduced) return;
      pointerRef.current.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerRef.current.ty = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      setFallback(true);
    };

    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onContextLost);
    if (interactive && !isReduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }
    startLoop();

    return () => {
      stopLoop();
      io?.disconnect();
      resizeObs?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl?.deleteProgram(program);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, [activeTheme, intensity, interactive, motionLevel, speed]);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className={cn("pointer-events-none h-full w-full overflow-hidden", className)}
        style={{
          background:
            "linear-gradient(180deg, var(--star-bg) 0%, color-mix(in oklab, var(--star-accent-2) 28%, var(--star-bg)) 45%, color-mix(in oklab, var(--star-accent) 42%, var(--star-bg)) 72%, var(--star-bg) 100%)",
        }}
      />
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
