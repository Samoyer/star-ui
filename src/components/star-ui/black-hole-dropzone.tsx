import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, RotateCcw, Sparkles, Upload, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { SpectralBar } from "./spectral-bar";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

interface BlackHolePalette {
  bg: [number, number, number];
  hot: [number, number, number]; // approaching Doppler plasma core
  warm: [number, number, number]; // mid accretion emission
  outer: [number, number, number]; // cool outer filaments & redshift
}

const BH_PALETTES: Record<StarTheme, BlackHolePalette> = {
  "deep-space": {
    bg: [0.008, 0.012, 0.036],
    hot: [0.92, 0.96, 1.0],
    warm: [0.42, 0.62, 1.0],
    outer: [0.24, 0.16, 0.62],
  },
  observatory: {
    bg: [0.012, 0.013, 0.024],
    hot: [1.0, 0.95, 0.8],
    warm: [0.98, 0.62, 0.2],
    outer: [0.54, 0.18, 0.06],
  },
  nebula: {
    bg: [0.015, 0.007, 0.04],
    hot: [0.94, 0.97, 1.0],
    warm: [0.84, 0.34, 0.96],
    outer: [0.12, 0.56, 0.82],
  },
  orbital: {
    bg: [0.006, 0.016, 0.032],
    hot: [0.92, 0.99, 1.0],
    warm: [0.2, 0.72, 0.98],
    outer: [0.06, 0.26, 0.58],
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
uniform float uGravity;     // 0 idle .. 1 active drag/hover pull
uniform float uConsume;     // 0..1 tidal disruption flare pulse on drop
uniform float uInclination; // camera elevation above equatorial plane (rad)
uniform vec2 uTilt;         // smoothed pointer parallax (-1..1)
uniform vec3 uBg;
uniform vec3 uHot;
uniform vec3 uWarm;
uniform vec3 uOuter;

float hash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i);
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

float fbmDisk(vec3 p) {
  float v = 0.0;
  float a = 0.52;
  for (int i = 0; i < 5; i++) {
    v += a * noise3(p);
    p = p * 2.07 + vec3(1.73, -2.19, 1.41);
    a *= 0.5;
  }
  return v;
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Seamless unit-circle swirling filament sample (no atan seam, dual-phase advection prevents wind-up)
float swirlLayer(vec2 dir, float rDisk, float phase, float twistScale) {
  float invR = 1.0 / pow(max(rDisk * 0.68, 0.9), 1.05);
  float angle = (phase - 0.5) * twistScale * invR + 6.5 / (rDisk + 0.8);
  vec2 sd = rot2(angle) * dir;
  // Domain-warp slightly so glowing gas forms organic shearing wisps instead of rigid grooves
  float warp = fbmDisk(vec3(sd * 2.1, rDisk * 0.65 - phase * 0.45));
  vec2 wDir = rot2((warp - 0.5) * 0.65) * sd;
  float n1 = fbmDisk(vec3(wDir * 2.85, rDisk * 1.45 - phase * 0.55 + warp * 0.9));
  float n2 = fbmDisk(vec3(wDir * 5.6, rDisk * 3.0 + n1 * 1.4));
  return mix(n1, n2, 0.34);
}

// Physically inspired relativistic Keplerian accretion disk evaluated at exact y = 0 crossing
vec4 sampleDisk(vec3 hit, vec3 rayDir, float rDisk, float time, float gravity, float consume) {
  float innerR = 2.35 - gravity * 0.08;
  float outerR = 10.6 + gravity * 0.45;
  if (rDisk < innerR || rDisk > outerR) return vec4(0.0);

  // Softly separated glowing ISCO inner lip (leaves delicate dark gap before photon ring)
  float innerEdge = smoothstep(innerR, innerR + 0.65, rDisk);
  float outerEdge = smoothstep(outerR, innerR + 2.8, rDisk);
  float radialProfile = innerEdge * outerEdge;

  // Steep thermal falloff: hotter, denser plasma nearer the inner orbit
  float uRad = clamp((rDisk - innerR) / max(outerR - innerR, 0.1), 0.0, 1.0);
  float radialHeat = pow(1.0 - uRad, 1.65);

  vec2 dir = hit.xz / max(rDisk, 1e-4);

  // Dual-phase continuous Keplerian differential advection (zero twist aliasing over time)
  float cycle = time * (0.1 + gravity * 0.065) + consume * 0.24;
  float p0 = fract(cycle);
  float p1 = fract(cycle + 0.5);
  float w0 = 1.0 - abs(p0 * 2.0 - 1.0);
  float w1 = 1.0 - w0;
  float s0 = swirlLayer(dir, rDisk, p0, 5.2);
  float s1 = swirlLayer(dir, rDisk, p1, 5.2);
  float plasma = s0 * w0 + s1 * w1;

  // Subtle organic gas striations modulated by turbulence (avoids rigid vinyl-record stripes)
  float streak = 0.72 + 0.28 * sin(rDisk * 7.6 + plasma * 7.8 - time * 0.9);
  float fineWisps = 0.8 + 0.2 * sin(rDisk * 15.2 - plasma * 6.2 + time * 0.5);
  float filaments = smoothstep(0.16, 0.9, plasma * 1.18) * streak * fineWisps;

  // Soft luminous inner plasma rim
  float innerRim = exp(-pow((rDisk - (innerR + 0.6)) * 1.9, 2.0)) * (0.55 + 0.45 * filaments);

  // Tidal disruption inward shockwave ring on file drop (brightens filaments without whiteout)
  float shockR = mix(innerR + 0.45, outerR * 0.78, consume);
  float shock = exp(-pow((rDisk - shockR) * 2.5, 2.0)) * consume * 0.82;

  // Relativistic Doppler beaming: left (-X) side orbits toward camera (+Z)
  vec3 orbVel = normalize(vec3(hit.z, 0.0, -hit.x));
  float beta = clamp(0.48 / sqrt(max(rDisk * 0.42, 0.65)), 0.12, 0.52);
  float cosAngle = dot(-rayDir, orbVel);
  float doppler = clamp(1.0 + cosAngle * beta * 1.25, 0.42, 1.56);
  float beaming = pow(doppler, 1.48);

  // Gentle gravitational redshift at the innermost edge
  float gravRed = smoothstep(innerR, innerR + 1.5, rDisk);

  float density = clamp(radialProfile * (0.28 + 0.92 * filaments) + innerRim * 0.26 + shock * 0.24, 0.0, 0.96);
  float energy = (radialProfile * (0.24 + 1.05 * filaments) * (0.42 + 0.96 * radialHeat) + innerRim * 0.42 + shock * 0.62) * beaming;

  // Thermal color ramp: keeps swirling filament structure clearly visible even on bright Doppler side
  float temp = clamp(radialHeat * 0.62 + filaments * 0.34 + (doppler - 0.88) * 0.45 + innerRim * 0.26 + shock * 0.28, 0.0, 1.22);
  temp *= mix(0.74, 1.0, gravRed);

  vec3 col = mix(uOuter, uWarm, smoothstep(0.06, 0.58, temp));
  col = mix(col, uHot, smoothstep(0.62, 1.2, temp));

  float alpha = clamp(density * (0.72 + 0.24 * radialHeat), 0.0, 0.9);
  return vec4(col * energy * (0.9 + gravity * 0.16 + consume * 0.42), alpha);
}

// 3D spherical starfield sampled along the gravitationally bent escape direction
vec3 sampleStarfield(vec3 dir, vec3 bg, vec3 warm, vec3 hot, vec3 outer) {
  vec3 col = bg;

  // Subtle distant galactic band tilted behind the black hole
  vec3 galNormal = normalize(vec3(0.28, 0.86, 0.42));
  float band = exp(-pow(dot(dir, galNormal) * 4.0, 2.0));
  float bandNoise = noise3(dir * 5.2 + vec3(1.2, -0.7, 2.3)) * 0.65 + noise3(dir * 11.5) * 0.35;
  col += mix(outer, warm, 0.24) * band * bandNoise * 0.2;

  // Crisp multi-layer point stars (3D cells prevent polar seams; circular PSF avoids square clipping)
  vec3 p1 = dir * 64.0;
  vec3 i1 = floor(p1);
  vec3 f1 = fract(p1) - 0.5;
  float h1 = hash31(i1);
  vec3 j1 = (vec3(hash31(i1 + 11.3), hash31(i1 + 27.9), hash31(i1 + 43.1)) - 0.5) * 0.56;
  float d1 = length(f1 - j1);
  float s1 = smoothstep(0.938, 0.996, h1) * exp(-d1 * d1 * 90.0);

  vec3 p2 = dir * 118.0;
  vec3 i2 = floor(p2);
  vec3 f2 = fract(p2) - 0.5;
  float h2 = hash31(i2 + 71.7);
  vec3 j2 = (vec3(hash31(i2 + 19.1), hash31(i2 + 37.3), hash31(i2 + 53.7)) - 0.5) * 0.52;
  float d2 = length(f2 - j2);
  float s2 = smoothstep(0.948, 0.998, h2) * exp(-d2 * d2 * 125.0);

  vec3 starCol1 = mix(vec3(0.76, 0.86, 1.0), mix(warm, hot, 0.72), fract(h1 * 17.3));
  vec3 starCol2 = mix(hot, vec3(0.84, 0.91, 1.0), fract(h2 * 23.7));
  col += starCol1 * s1 * 1.45 + starCol2 * s2 * 0.95;

  return col;
}

vec3 geodesicAccel(vec3 p, float h2) {
  float r2 = dot(p, p);
  float r = sqrt(max(r2, 1e-4));
  return -1.5 * h2 * p / (r2 * r2 * r);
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
  vec2 uv = (vUv - 0.5) * aspect * 2.0;

  // Dynamic Gargantua roll for cinematic diagonal composition
  vec2 screenP = rot2(-0.145) * uv;

  // Responsive FOV + pulled-back distance for true Schwarzschild shadow (b_crit ≈ 2.598) and disk [2.35, 10.6]
  float fov = mix(1.42, 2.02, smoothstep(0.85, 1.65, aspect.x));
  float camDist = 19.5;
  float elev = clamp(uInclination - uTilt.y * 0.1, 0.045, 0.58);
  float azim = uTilt.x * 0.28;

  // Camera orbiting origin (black hole centered at 0,0,0)
  vec3 ro = vec3(
    sin(azim) * cos(elev) * camDist,
    sin(elev) * camDist,
    cos(azim) * cos(elev) * camDist
  );
  vec3 forward = normalize(-ro);
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);
  vec3 rd = normalize(forward * fov + right * screenP.x + up * screenP.y);

  // Exact un-normalized Schwarzschild Binet null geodesic: d²r/dλ² = -1.5 * rs * h² * r / r⁵ (rs = 1.0)
  // Velocity magnitude |vel| naturally grows near photon sphere — NEVER renormalize vel!
  vec3 vel = rd;
  vec3 hVec = cross(ro, vel);
  float h2 = dot(hVec, hVec);

  vec3 pos = ro;
  vec3 col = vec3(0.0);
  float trans = 1.0;
  bool escaped = false;
  float minR = 1e6;
  float photonDopplerAcc = 0.0;
  float coronaAcc = 0.0;
  float coronaDoppler = 0.0;

  const int MAX_STEPS = 140;
  for (int i = 0; i < MAX_STEPS; i++) {
    float r = length(pos);
    minR = min(minR, r);

    // Event horizon capture (pure pitch-black shadow)
    if (r < 1.02) {
      break;
    }

    // Ray has escaped deep space behind the black hole
    if (r > 28.0 && dot(pos, vel) > 0.0) {
      escaped = true;
      break;
    }

    // Adaptive spatial step ds converted to affine step dt = ds / |vel|
    float speed = length(vel);
    float ds = clamp((r - 0.8) * 0.11, 0.05, 0.65);
    float dt = ds / max(speed, 0.5);

    // Exact RK2 midpoint step WITHOUT renormalizing vel
    vec3 k1 = geodesicAccel(pos, h2);
    vec3 pMid = pos + vel * (0.5 * dt);
    vec3 vMid = vel + k1 * (0.5 * dt);
    vec3 k2 = geodesicAccel(pMid, h2);

    vec3 prevPos = pos;
    pos += vMid * dt;
    vel += k2 * dt;

    vec3 rayDir = normalize(vel);

    // Exact analytical equatorial crossing (razor-sharp filaments, zero raymarch slice stripes)
    if (prevPos.y * pos.y <= 0.0 && abs(pos.y - prevPos.y) > 1e-6) {
      float tCross = -prevPos.y / (pos.y - prevPos.y);
      vec3 hit = mix(prevPos, pos, clamp(tCross, 0.0, 1.0));
      float rDisk = length(hit.xz);
      vec4 disk = sampleDisk(hit, rayDir, rDisk, uTime, uGravity, uConsume);
      if (disk.a > 0.001) {
        col += trans * disk.rgb;
        trans *= (1.0 - disk.a * 0.88);
        if (trans < 0.012) break;
      }
    }

    // Ultra-lightweight volumetric plasma corona matching physical disk extent [2.2, 9.8]
    if (abs(pos.y) < 0.48 && r > 2.2 && r < 9.8) {
      float hFade = exp(-pos.y * pos.y * 14.0);
      float rFade = smoothstep(2.2, 3.0, r) * smoothstep(9.8, 3.4, r);
      float c = hFade * rFade * ds * 0.085;
      vec3 orbVel = normalize(vec3(pos.z, 0.0, -pos.x));
      float dop = clamp(1.0 + dot(-rayDir, orbVel) * 0.38, 0.58, 1.45);
      coronaAcc += c * trans;
      coronaDoppler += c * trans * dop;
    }

    // Accumulate side bias near photon sphere using spatial step ds
    if (r < 2.25) {
      vec3 orbVel = normalize(vec3(pos.z, 0.0, -pos.x));
      photonDopplerAcc += dot(-rayDir, orbVel) * ds * 0.22;
    }
  }

  // Soft edge-on scattering corona tinted by theme plasma
  if (coronaAcc > 0.0005) {
    float avgDop = coronaDoppler / max(coronaAcc, 1e-4);
    vec3 coronaCol = mix(uOuter, uWarm, clamp(avgDop * 0.58, 0.0, 1.0));
    col += coronaCol * coronaAcc * (0.38 + uGravity * 0.22 + uConsume * 0.45);
  }

  // Background starfield bent into genuine Einstein arcs (ONLY for rays that truly escaped to infinity)
  if (escaped) {
    vec3 bgCol = sampleStarfield(normalize(vel), uBg, uWarm, uHot, uOuter);
    col += trans * bgCol;

    // Subtle Schwarzschild photon ring caustic (kept understated so genuine n=1 disk lensing dominates)
    float pDist = max(minR - 1.5, 0.0);
    float ringSharp = exp(-pDist * 45.0);
    float ringSecondary = exp(-pDist * 12.0);
    float ringBias = clamp(0.84 + photonDopplerAcc * 0.22, 0.62, 1.3);
    vec3 photonCol = mix(uWarm, uHot, 0.68);
    col += trans * photonCol * (ringSharp * 0.24 + ringSecondary * 0.06) * ringBias * (1.0 + uGravity * 0.2 + uConsume * 0.45);
  } else {
    if (uConsume > 0.02) {
      col += trans * mix(uWarm, uHot, 0.5) * uConsume * 0.025;
    }
  }

  // Gentle vignette keeps outer card borders deep and blends naturally into UI chrome
  float vig = smoothstep(2.45, 0.72, length(uv * vec2(0.82, 1.0)));
  col = mix(uBg * 0.45, col, mix(0.68, 1.0, vig));

  // ACES Filmic tone mapping preserves deep pitch-black shadow and smooth HDR highlights
  col = pow(acesToneMap(col * 0.92), vec3(0.95));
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

export interface BlackHoleUploadItem {
  id: string;
  name: string;
  size?: number;
  progress: number;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
}

const UPLOAD_STATUS_LABEL: Record<BlackHoleUploadItem["status"], string> = {
  queued: "排队中",
  uploading: "上传中",
  done: "已归档",
  error: "异常",
};

function formatDropzoneBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

export interface BlackHoleDropzoneProps {
  onDropFiles?: (files: FileList | File[]) => void;
  onConsume?: (label: string) => void;
  title?: string;
  hint?: string;
  accept?: string;
  spinSpeed?: number;
  inclination?: number;
  className?: string;
  themeOverride?: StarTheme;
  showQueue?: boolean;
  files?: BlackHoleUploadItem[];
  maxFiles?: number;
  maxSizeBytes?: number;
  onRemoveFile?: (id: string) => void;
  onRetryFile?: (id: string) => void;
  onValidationError?: (message: string) => void;
}

export function BlackHoleDropzone({
  onDropFiles,
  onConsume,
  title = "引力事件视界投递口",
  hint = "拖入任意文件，或点击投递星尘样本体验吸积盘吞噬",
  accept,
  spinSpeed = 1,
  inclination = 0.14,
  className,
  themeOverride,
  showQueue = false,
  files: queueFiles,
  maxFiles,
  maxSizeBytes,
  onRemoveFile,
  onRetryFile,
  onValidationError,
}: BlackHoleDropzoneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const gravityTargetRef = useRef(0);
  const consumeRef = useRef(0);
  const tiltTargetRef = useRef<[number, number]>([0, 0]);
  const spinSpeedRef = useRef(spinSpeed);
  const inclinationRef = useRef(inclination);
  const redrawRef = useRef<(() => void) | null>(null);

  const [dragging, setDragging] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [lastItem, setLastItem] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { theme: contextTheme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const activeTheme = themeOverride ?? contextTheme;

  // Keep live uniform props synced without tearing down the WebGL2 context
  useEffect(() => {
    spinSpeedRef.current = spinSpeed;
    inclinationRef.current = inclination;
    redrawRef.current?.();
  }, [spinSpeed, inclination]);

  const triggerConsume = (label: string) => {
    consumeRef.current = 1;
    setLastItem(label);
    onConsume?.(label);
    redrawRef.current?.();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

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
    const uGravity = gl.getUniformLocation(program, "uGravity");
    const uConsume = gl.getUniformLocation(program, "uConsume");
    const uInclination = gl.getUniformLocation(program, "uInclination");
    const uTilt = gl.getUniformLocation(program, "uTilt");
    const uBg = gl.getUniformLocation(program, "uBg");
    const uHot = gl.getUniformLocation(program, "uHot");
    const uWarm = gl.getUniformLocation(program, "uWarm");
    const uOuter = gl.getUniformLocation(program, "uOuter");

    const palette = BH_PALETTES[activeTheme];
    const isReduced = motionLevel === "reduced";

    const resize = () => {
      if (!gl) return;
      const rect = canvas.getBoundingClientRect();
      // Cap DPR at 1.35 for silky 60fps Schwarzschild geodesic raymarching
      const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    let gravity = 0;
    let tiltX = 0;
    let tiltY = 0;
    let simTime = 3.6;
    let lastTime = performance.now();
    let visible = true;
    let rafId = 0;

    const draw = (now: number) => {
      if (!gl) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) * 0.001));
      lastTime = now;

      const lerpFactor = isReduced ? 1 : Math.min(1, dt * 5.2);
      gravity += (gravityTargetRef.current - gravity) * lerpFactor;
      tiltX += (tiltTargetRef.current[0] - tiltX) * (isReduced ? 1 : Math.min(1, dt * 4.2));
      tiltY += (tiltTargetRef.current[1] - tiltY) * (isReduced ? 1 : Math.min(1, dt * 4.2));
      consumeRef.current = Math.max(0, consumeRef.current - dt * 1.15);

      if (!isReduced) {
        simTime += dt * spinSpeedRef.current;
      }

      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, isReduced ? 3.6 : simTime);
      gl.uniform1f(uGravity, gravity);
      gl.uniform1f(uConsume, consumeRef.current);
      gl.uniform1f(uInclination, inclinationRef.current);
      gl.uniform2f(uTilt, tiltX, tiltY);
      gl.uniform3fv(uBg, palette.bg);
      gl.uniform3fv(uHot, palette.hot);
      gl.uniform3fv(uWarm, palette.warm);
      gl.uniform3fv(uOuter, palette.outer);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    redrawRef.current = () => {
      if (isReduced) draw(performance.now());
    };

    resize();
    draw(performance.now());

    const resizeObs =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            if (isReduced) draw(performance.now());
          })
        : null;
    resizeObs?.observe(canvas);

    const loop = (now: number) => {
      draw(now);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (isReduced || document.hidden || !visible || rafId) return;
      lastTime = performance.now();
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
      resizeObs?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl?.deleteProgram(program);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, [activeTheme, motionLevel]);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(true);
    gravityTargetRef.current = 1;
  };

  const handleDragLeave = () => {
    setDragging(false);
    gravityTargetRef.current = 0;
  };

  const processIncomingFiles = (incomingList: FileList) => {
    const incoming = Array.from(incomingList);
    if (incoming.length === 0) return;

    if (maxFiles !== undefined) {
      const existingCount = queueFiles?.length ?? 0;
      if (existingCount + incoming.length > maxFiles) {
        const message = `最多允许上传 ${maxFiles} 个文件`;
        setValidationError(message);
        onValidationError?.(message);
        return;
      }
    }

    if (maxSizeBytes !== undefined) {
      const oversized = incoming.find((file) => file.size > maxSizeBytes);
      if (oversized) {
        const message = `文件「${oversized.name}」超出上限（${formatDropzoneBytes(maxSizeBytes)}）`;
        setValidationError(message);
        onValidationError?.(message);
        return;
      }
    }

    setValidationError(null);
    onDropFiles?.(incomingList);
    const label =
      incoming.length === 1
        ? incoming[0].name
        : `${incoming.length} 个星际文件`;
    triggerConsume(label);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    gravityTargetRef.current = 0.25;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processIncomingFiles(e.dataTransfer.files);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    tiltTargetRef.current = [Math.max(-1, Math.min(1, nx)), Math.max(-1, Math.min(1, ny))];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processIncomingFiles(files);
      e.target.value = "";
    }
  };

  return (
    <div
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => {
        gravityTargetRef.current = Math.max(gravityTargetRef.current, 0.55);
      }}
      onPointerLeave={() => {
        tiltTargetRef.current = [0, 0];
        if (!dragging) gravityTargetRef.current = 0;
      }}
      className={cn(
        "group relative flex min-h-[290px] w-full flex-col justify-between overflow-hidden rounded-[calc(var(--star-radius)+2px)] border p-6 transition-[border-color,box-shadow] duration-250 ease-[var(--star-ease)]",
        dragging
          ? "border-[var(--star-accent)] shadow-[0_0_48px_-14px_var(--star-accent)]"
          : "border-[var(--star-border)] hover:border-[var(--star-border-strong)]",
        className,
      )}
    >
      {/* Background 3D Schwarzschild geodesic raymarched black hole */}
      {fallback ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, #000000 0%, #000000 18%, color-mix(in oklab, var(--star-accent) 55%, transparent) 24%, color-mix(in oklab, var(--star-accent-2) 22%, transparent) 44%, var(--star-bg) 78%)",
          }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      {/* Subtle bottom/top contrast scrims so UI text stays razor-crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(3,6,18,0.52) 0%, transparent 32%, transparent 66%, rgba(3,6,18,0.74) 100%)",
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-star-display text-xl font-medium text-[var(--star-text)]">
            {title}
          </h3>
          <p className="max-w-sm text-[13px] text-[var(--star-text-muted)]">{hint}</p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_84%,transparent)] px-3 py-1.5 text-[13px] font-medium text-[var(--star-text)] backdrop-blur-md transition-[border-color,background-color] duration-150 hover:border-[var(--star-accent)]"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>选择文件</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={accept}
          aria-label="选择要投递的文件"
          onChange={handleFileChange}
          className="sr-only"
        />
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-16">
        <p
          className={cn(
            "font-star-mono text-[13px] text-[var(--star-text-muted)]",
            showQueue &&
              "rounded-full bg-[color-mix(in_oklab,var(--star-bg)_68%,transparent)] px-2.5 py-1 backdrop-blur-sm",
          )}
        >
          {dragging
            ? "引力锁定：松开即可吸入事件视界"
            : lastItem
              ? `已吞噬：${lastItem}`
              : "WebGL2 · Schwarzschild Geodesic"}
        </p>

        <button
          type="button"
          onClick={() => triggerConsume("nebula-archive.tar.gz")}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_60%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-bg))] px-3.5 py-1.5 text-[13px] font-medium text-[var(--star-text)] backdrop-blur-md transition-[background-color,box-shadow] duration-150 hover:bg-[color-mix(in_oklab,var(--star-accent)_34%,var(--star-bg))] hover:shadow-[0_0_20px_-6px_var(--star-accent)]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>投递星尘样本</span>
        </button>
      </div>

      {validationError && !showQueue ? (
        <div
          role="alert"
          className="relative z-10 mt-3 flex items-center gap-2 rounded-[var(--star-radius-control)] border border-[color-mix(in_oklab,var(--star-danger)_52%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_16%,var(--star-bg))] px-3 py-2 text-xs text-[var(--star-text)] backdrop-blur-md forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--star-danger)]" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      ) : null}

      {showQueue && (validationError || (queueFiles && queueFiles.length > 0)) ? (
        <div
          aria-label="上传队列"
          className="relative z-10 mt-4 flex flex-col gap-2 rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_84%,black_16%)] p-3 backdrop-blur-md forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
        >
          {validationError ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-[calc(var(--star-radius-control)-2px)] border border-[color-mix(in_oklab,var(--star-danger)_52%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)] px-2.5 py-1.5 text-xs text-[var(--star-text)] forced-colors:border-[CanvasText]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--star-danger)]" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          ) : null}

          {queueFiles && queueFiles.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {queueFiles.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1.5 rounded-[calc(var(--star-radius-control)-2px)] border border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-bg)_72%,transparent)] px-2.5 py-2 forced-colors:border-[CanvasText]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-[var(--star-text)]" title={item.name}>
                        {item.name}
                      </span>
                      {item.size !== undefined ? (
                        <span className="font-star-mono shrink-0 text-[11px] text-[var(--star-text-faint)] tabular-nums">
                          {formatDropzoneBytes(item.size)}
                        </span>
                      ) : null}
                    </span>

                    <span className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={cn(
                          "rounded-[calc(var(--star-radius-control)-3px)] border px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap",
                          item.status === "done"
                            ? "border-[color-mix(in_oklab,var(--star-success)_42%,transparent)] bg-[color-mix(in_oklab,var(--star-success)_12%,transparent)] text-[var(--star-success)]"
                            : item.status === "error"
                              ? "border-[color-mix(in_oklab,var(--star-danger)_45%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)] text-[var(--star-danger)]"
                              : item.status === "uploading"
                                ? "border-[color-mix(in_oklab,var(--star-accent)_42%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] text-[var(--star-accent)]"
                                : "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] text-[var(--star-text-muted)]",
                          "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                        )}
                      >
                        {UPLOAD_STATUS_LABEL[item.status]}
                      </span>

                      {item.status === "error" && onRetryFile ? (
                        <button
                          type="button"
                          aria-label="重试上传"
                          onClick={() => onRetryFile(item.id)}
                          className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-3px)] text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] hover:text-[var(--star-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}

                      {onRemoveFile ? (
                        <button
                          type="button"
                          aria-label="移除文件"
                          onClick={() => onRemoveFile(item.id)}
                          className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-3px)] text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-danger)_18%,transparent)] hover:text-[var(--star-danger)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  </div>

                  <SpectralBar
                    value={item.progress}
                    max={100}
                    indeterminate={item.status === "uploading" && item.progress <= 0}
                    showFraunhofer={false}
                    showScale={false}
                    label={`${item.name} 上传进度`}
                    className="gap-1 [&_div:first-child]:hidden [&_div:last-child]:h-1.5"
                  />

                  {item.status === "error" && item.error ? (
                    <p className="text-[11px] text-[var(--star-danger)]">{item.error}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
