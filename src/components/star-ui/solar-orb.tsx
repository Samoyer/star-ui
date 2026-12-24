import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export type SolarOrbStatus = "idle" | "listening" | "thinking" | "speaking";

interface OrbPalette {
  core: [number, number, number];
  plasma: [number, number, number];
  corona: [number, number, number];
}

const ORB_PALETTES: Record<StarTheme, OrbPalette> = {
  "deep-space": {
    core: [0.95, 0.97, 1.0],
    plasma: [0.48, 0.62, 1.0],
    corona: [0.64, 0.42, 0.98],
  },
  observatory: {
    core: [1.0, 0.96, 0.84],
    plasma: [0.95, 0.72, 0.34],
    corona: [0.78, 0.4, 0.16],
  },
  nebula: {
    core: [0.98, 0.9, 1.0],
    plasma: [0.78, 0.4, 0.98],
    corona: [0.16, 0.82, 0.96],
  },
  orbital: {
    core: [0.94, 0.99, 1.0],
    plasma: [0.24, 0.76, 0.98],
    corona: [0.08, 0.44, 0.78],
  },
};

const STATUS_PARAMS: Record<
  SolarOrbStatus,
  { speed: number; pulseAmp: number; pulseFreq: number; coronaBoost: number; label: string }
> = {
  idle: { speed: 0.45, pulseAmp: 0.02, pulseFreq: 1.1, coronaBoost: 0.78, label: "静默待命" },
  listening: { speed: 0.85, pulseAmp: 0.055, pulseFreq: 2.2, coronaBoost: 1.05, label: "正在倾听" },
  thinking: { speed: 1.75, pulseAmp: 0.035, pulseFreq: 3.1, coronaBoost: 1.15, label: "星核推演中" },
  speaking: { speed: 1.35, pulseAmp: 0.075, pulseFreq: 4.4, coronaBoost: 1.28, label: "正在播报" },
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

uniform float uTime;
uniform float uSpeed;
uniform float uPulse;
uniform float uCoronaBoost;
uniform vec2 uTilt;
uniform vec3 uCore;
uniform vec3 uPlasma;
uniform vec3 uCorona;

float hash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
      mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x),
      f.y
    ),
    mix(
      mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
      mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x),
      f.y
    ),
    f.z
  );
}

float fbm3(vec3 p) {
  float v = 0.0;
  float a = 0.52;
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p = p * 2.05 + vec3(1.3, -1.7, 2.1);
    a *= 0.5;
  }
  return v;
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
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float orbR = 0.52 + uPulse;

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // Radial fibrous solar corona outside sphere
  if (r > orbR * 0.75) {
    vec2 dir = p / max(r, 1e-4);
    float flareNoise = fbm3(vec3(dir * 3.4, uTime * uSpeed * 0.45));
    float flareRays = fbm3(vec3(dir * 7.0, uTime * uSpeed * 0.65 + 4.2));
    float dist = max(0.0, r - orbR);
    float coronaFalloff = exp(-dist * (5.2 - flareNoise * 1.4)) * uCoronaBoost;
    float halo = coronaFalloff * (0.42 + flareNoise * 0.65 + pow(flareRays, 2.0) * 0.55);
    col += mix(uPlasma, uCorona, smoothstep(0.0, 0.36, dist)) * halo;
    alpha = max(alpha, clamp(halo * 1.15, 0.0, 1.0));
  }

  // Ray-projected 3D solar sphere with granulation & physical limb darkening
  if (r <= orbR) {
    float z = sqrt(max(0.0, orbR * orbR - dot(p, p)));
    vec3 n = normalize(vec3(p, z));

    // Gentle orbital rotation & interactive pointer tilt
    float rotY = uTime * uSpeed * 0.35 + uTilt.x * 0.55;
    float cy = cos(rotY);
    float sy = sin(rotY);
    vec3 sp = vec3(n.x * cy + n.z * sy, n.y + uTilt.y * 0.25, -n.x * sy + n.z * cy);

    // Domain-warped 3D convection plasma
    float q = fbm3(sp * 3.0 + vec3(uTime * uSpeed * 0.22));
    float granules = fbm3(sp * 4.4 + q * 1.65 - vec3(0.0, uTime * uSpeed * 0.3, 0.0));

    // Physical limb darkening + glowing chromospheric rim
    float ndv = clamp(n.z, 0.0, 1.0);
    float limb = pow(ndv, 0.52);
    float chromoRim = pow(1.0 - ndv, 2.4) * 1.15;

    vec3 surf = mix(uCorona * 0.6, uPlasma, smoothstep(0.24, 0.68, granules));
    surf = mix(surf, uCore, smoothstep(0.62, 0.94, granules) * limb);
    surf = surf * (0.58 + 0.72 * limb) + mix(uPlasma, uCore, 0.65) * chromoRim;

    float edgeAA = smoothstep(orbR, orbR - 0.02, r);
    col = mix(col, surf, edgeAA);
    alpha = max(alpha, edgeAA);
  }

  col = pow(acesToneMap(col * 1.1), vec3(0.95));
  fragColor = vec4(col, alpha);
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

export interface SolarOrbProps {
  status?: SolarOrbStatus;
  size?: number;
  interactive?: boolean;
  themeOverride?: StarTheme;
  className?: string;
}

export function SolarOrb({
  status = "idle",
  size = 180,
  interactive = true,
  themeOverride,
  className,
}: SolarOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tiltRef = useRef({ tx: 0, ty: 0, x: 0, y: 0 });
  const [fallback, setFallback] = useState(false);

  const { theme: contextTheme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const activeTheme = themeOverride ?? contextTheme;
  const meta = STATUS_PARAMS[status];
  const metaRef = useRef(meta);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    metaRef.current = meta;
    redrawRef.current?.();
  }, [meta]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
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

    const uTime = gl.getUniformLocation(program, "uTime");
    const uSpeed = gl.getUniformLocation(program, "uSpeed");
    const uPulse = gl.getUniformLocation(program, "uPulse");
    const uCoronaBoost = gl.getUniformLocation(program, "uCoronaBoost");
    const uTilt = gl.getUniformLocation(program, "uTilt");
    const uCore = gl.getUniformLocation(program, "uCore");
    const uPlasma = gl.getUniformLocation(program, "uPlasma");
    const uCorona = gl.getUniformLocation(program, "uCorona");

    const palette = ORB_PALETTES[activeTheme];
    const isReduced = motionLevel === "reduced";
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    const startTime = performance.now();
    let visible = true;
    let rafId = 0;

    const draw = (now: number) => {
      if (!gl) return;
      const t = tiltRef.current;
      t.x += (t.tx - t.x) * (isReduced ? 1 : 0.08);
      t.y += (t.ty - t.y) * (isReduced ? 1 : 0.08);

      const currentMeta = metaRef.current;
      const elapsed = isReduced ? 1.8 : (now - startTime) * 0.001;
      const pulse = isReduced ? 0 : Math.sin(elapsed * currentMeta.pulseFreq) * currentMeta.pulseAmp;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uSpeed, currentMeta.speed);
      gl.uniform1f(uPulse, pulse);
      gl.uniform1f(uCoronaBoost, currentMeta.coronaBoost);
      gl.uniform2f(uTilt, t.x, t.y);
      gl.uniform3fv(uCore, palette.core);
      gl.uniform3fv(uPlasma, palette.plasma);
      gl.uniform3fv(uCorona, palette.corona);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    redrawRef.current = () => {
      if (isReduced) draw(performance.now());
    };

    draw(performance.now());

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
    startLoop();

    return () => {
      redrawRef.current = null;
      stopLoop();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl?.deleteProgram(program);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, [activeTheme, motionLevel, size]);

  return (
    <div
      role="status"
      aria-label={`日冕能量球：${meta.label}`}
      style={{ width: size, height: size }}
      onPointerMove={(e) => {
        if (!interactive) return;
        const rect = e.currentTarget.getBoundingClientRect();
        tiltRef.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        tiltRef.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }}
      onPointerLeave={() => {
        tiltRef.current.tx = 0;
        tiltRef.current.ty = 0;
      }}
      className={cn("relative inline-flex items-center justify-center", className)}
    >
      {fallback ? (
        <span
          aria-hidden="true"
          className="h-[58%] w-[58%] rounded-full"
          style={{
            background:
              "radial-gradient(circle at 35% 35%, #ffffff 0%, var(--star-spark) 28%, var(--star-accent) 62%, var(--star-accent-2) 100%)",
            boxShadow: "0 0 36px var(--star-accent), 0 0 64px -12px var(--star-accent-2)",
          }}
        />
      ) : (
        <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
      )}
    </div>
  );
}
