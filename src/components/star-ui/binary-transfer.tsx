import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export type BinaryTransferStatus = "idle" | "transferring" | "paused" | "completed";

export interface BinaryTransferProps {
  sourceLabel?: string;
  targetLabel?: string;
  progress?: number;
  throughputMbps?: number;
  status?: BinaryTransferStatus;
  showRocheLobe?: boolean;
  onTogglePause?: () => void;
  themeOverride?: StarTheme;
  className?: string;
}

interface BinaryShaderPalette {
  bg: [number, number, number];
  hot: [number, number, number];
  warm: [number, number, number];
  outer: [number, number, number];
  ion: [number, number, number];
  donorDot: string;
}

// Unified directly with BlackHoleDropzone (BH_PALETTES) + crisp ionized stream tint
const BINARY_SHADER_PALETTES: Record<StarTheme, BinaryShaderPalette> = {
  "deep-space": {
    bg: [0.008, 0.012, 0.036],
    hot: [0.94, 0.97, 1.0],
    warm: [0.42, 0.62, 1.0],
    outer: [0.24, 0.16, 0.62],
    ion: [0.56, 0.86, 1.0],
    donorDot: "#7c9cff",
  },
  observatory: {
    bg: [0.012, 0.013, 0.024],
    hot: [1.0, 0.95, 0.8],
    warm: [0.98, 0.62, 0.2],
    outer: [0.54, 0.18, 0.06],
    ion: [1.0, 0.84, 0.52],
    donorDot: "#f59e0b",
  },
  nebula: {
    bg: [0.015, 0.007, 0.04],
    hot: [0.94, 0.98, 1.0],
    warm: [0.84, 0.34, 0.96],
    outer: [0.14, 0.48, 0.82],
    ion: [0.24, 0.9, 1.0],
    donorDot: "#c084fc",
  },
  orbital: {
    bg: [0.006, 0.016, 0.032],
    hot: [0.92, 0.99, 1.0],
    warm: [0.2, 0.72, 0.98],
    outer: [0.06, 0.26, 0.58],
    ion: [0.64, 0.94, 1.0],
    donorDot: "#38bdf8",
  },
};

const STATUS_LABELS: Record<BinaryTransferStatus, string> = {
  idle: "轨道待命",
  transferring: "离子流桥传输中",
  paused: "已暂停离子流",
  completed: "双星质量同步完成",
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
uniform float uStreamTime;
uniform float uRot2;
uniform float uMassRatio;
uniform float uRate;
uniform float uActive;
uniform vec2 uTilt;

uniform vec3 uBg;
uniform vec3 uHot;
uniform vec3 uWarm;
uniform vec3 uOuter;
uniform vec3 uIon;

const float PI = 3.14159265;
const float TWO_PI = 6.28318530;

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

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(hash31(i), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
      mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x),
      f.y
    ),
    mix(
      mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
      mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x),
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

// Standard math CCW rotation: positive angle rotates +X toward +Y.
// For texture sampling: rotateCCW(p, -theta) rotates rendered pattern COUNTER-CLOCKWISE by theta.
vec2 rotateCCW(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

// Analytical 2D top-down Roche-lobe teardrop normalized radius (1.0 at silhouette, L1 cusp at +1.28 r1)
float donorTeardropR(vec2 rel, float r1) {
  vec2 q = rel / max(r1, 0.05);
  float xPos = clamp(q.x, 0.0, 1.42);
  float tX = smoothstep(0.0, 1.28, xPos);
  float bulge = 0.28 * pow(tX, 1.65);
  float pinch = 1.0 + 0.52 * pow(smoothstep(0.18, 1.28, xPos), 2.15);
  vec2 qs = vec2(q.x - bulge, q.y * pinch);
  return length(qs);
}

vec2 bezier3(vec2 p0, vec2 p1, vec2 p2, vec2 p3, float t) {
  float inv = 1.0 - t;
  return inv * inv * inv * p0
       + 3.0 * inv * inv * t * p1
       + 3.0 * inv * t * t * p2
       + t * t * t * p3;
}

vec2 bezier3Deriv(vec2 p0, vec2 p1, vec2 p2, vec2 p3, float t) {
  float inv = 1.0 - t;
  return 3.0 * inv * inv * (p1 - p0)
       + 6.0 * inv * t * (p2 - p1)
       + 3.0 * t * t * (p3 - p2);
}

vec2 distToSeg2(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float len2 = max(dot(ab, ab), 1e-6);
  float h = clamp(dot(p - a, ab) / len2, 0.0, 1.0);
  vec2 d = p - (a + ab * h);
  return vec2(dot(d, d), h);
}

// Dual-phase 2D CCW Keplerian swirling filament with gentle INWARD radial accretion drift
float swirlLayerCCW(vec2 dir, float rNorm, float phase, float twistScale) {
  float invR = 1.0 / pow(max(rNorm * 0.8 + 0.34, 0.38), 1.05);
  float phi = (phase - 0.5) * twistScale * invR + 4.6 / (rNorm + 0.34);
  vec2 sd = rotateCCW(dir, -phi);
  float warp = fbmDisk(vec3(sd * 2.1, rNorm * 1.45 + phase * 0.38));
  vec2 wDir = rotateCCW(sd, -(warp - 0.5) * 0.72);
  float n1 = fbmDisk(vec3(wDir * 2.85, rNorm * 2.85 + phase * 0.45 + warp * 0.9));
  float n2 = fbmDisk(vec3(wDir * 5.6, rNorm * 5.8 + n1 * 1.35));
  return mix(n1, n2, 0.34);
}

// Dual-phase tidally-locked boiling convection + smooth surface streaming toward L1 (+1.32, 0)
vec2 sampleDonorConvection(vec2 loc, float z, float phase, float siphonWeight) {
  vec2 toL1 = normalize(vec2(1.32, 0.0) - loc);
  // Subtracting phase * toL1 advects boiling photosphere plasma smoothly TOWARD the L1 cusp
  vec3 sp = vec3(loc - toL1 * (phase - 0.5) * 0.48 * siphonWeight, z + (phase - 0.5) * 0.28);
  float q = fbm3(sp * 2.8 + vec3(uTime * 0.05, -uTime * 0.04, uTime * 0.07));
  float granules = fbm3(sp * 4.4 + q * 1.72 + vec3(0.0, 0.0, uTime * 0.09));
  float fine = fbm3(sp * 9.0 - q * 1.35 + vec3(0.0, 0.0, -uTime * 0.11));
  float ridge = pow(clamp(1.0 - abs(fine * 2.0 - 1.0), 0.0, 1.0), 2.5);
  return vec2(granules, ridge);
}

// O(1) crisp turbulence-riding ionized plasma needles accelerating monotonically from L1 into Sirius B
float ionParticleLayer(float s, float v, float freqS, float lanes, float speedMult, float seed) {
  float sAcc = s * (0.68 + 0.56 * s);
  float gx = sAcc * freqS - uStreamTime * speedMult;
  float gy = v * lanes;
  float ix = floor(gx);
  float iy = floor(gy);
  float fx = fract(gx) - 0.5;
  float fy = fract(gy) - 0.5;

  float acc = 0.0;
  for (int ox = -1; ox <= 0; ox++) {
    for (int oy = -1; oy <= 1; oy++) {
      vec2 cell = vec2(ix + float(ox), iy + float(oy));
      float h = hash21(cell + seed);
      if (h > 0.48) {
        float jx = (hash21(cell + seed + 13.7) - 0.5) * 0.70;
        float jy = (hash21(cell + seed + 29.3) - 0.5) * 0.70;
        float dx = (fx - float(ox)) - jx;
        float dy = (fy - float(oy)) - jy;
        float stretch = mix(0.28, 0.64, hash21(cell + seed + 51.1));
        float tailFactor = dx < 0.0 ? (stretch * (0.95 - s * 0.28)) : 2.5;
        float widthFactor = mix(2.8, 4.4, hash21(cell + seed + 73.9));
        float d2 = (dx * tailFactor) * (dx * tailFactor) + (dy * widthFactor) * (dy * widthFactor);
        float bright = smoothstep(0.48, 0.995, h);
        float lum = 0.12 + 1.18 * pow(bright, 2.5);
        acc += exp(-d2 * 28.0) * lum;
      }
    }
  }
  return acc * smoothstep(1.75, 0.32, abs(v));
}

// Crisp 2D multi-layer deep-space starfield & galactic band (matching BlackHoleDropzone)
vec3 sampleStarfield(vec2 uv, vec2 shift) {
  vec3 col = uBg;

  float band = exp(-pow(dot(uv, normalize(vec2(0.28, 0.96))) * 1.75, 2.0));
  float bandN = noise3(vec3(uv * 2.4 + shift * 0.24, 1.3)) * 0.65 + noise3(vec3(uv * 5.2, 3.8)) * 0.35;
  col += mix(uOuter, uWarm, 0.22) * band * bandN * 0.16;

  vec2 g1 = (uv + shift * 0.3) * 32.0;
  vec2 id1 = floor(g1);
  vec2 gv1 = fract(g1) - 0.5;
  float h1 = hash21(id1);
  if (h1 > 0.91) {
    vec2 j1 = (vec2(hash21(id1 + 11.3), hash21(id1 + 27.9)) - 0.5) * 0.66;
    float d1 = length(gv1 - j1);
    float mag1 = smoothstep(0.91, 0.998, h1);
    float twinkle = 0.86 + 0.14 * sin(uTime * 2.6 + h1 * 80.0);
    vec3 sc1 = mix(vec3(0.76, 0.86, 1.0), mix(uWarm, uHot, 0.72), fract(h1 * 17.3));
    col += sc1 * exp(-d1 * d1 * 145.0) * (0.2 + mag1 * 0.95) * twinkle;
  }

  vec2 g2 = (uv + shift * 0.16) * 64.0 + 7.3;
  vec2 id2 = floor(g2);
  vec2 gv2 = fract(g2) - 0.5;
  float h2 = hash21(id2);
  if (h2 > 0.93) {
    vec2 j2 = (vec2(hash21(id2 + 5.7), hash21(id2 + 19.1)) - 0.5) * 0.62;
    float d2 = length(gv2 - j2);
    col += mix(uHot, vec3(0.84, 0.91, 1.0), fract(h2 * 23.7)) * exp(-d2 * d2 * 185.0) * (0.12 + smoothstep(0.93, 1.0, h2) * 0.44);
  }

  return col;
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
  vec2 uv = (vUv - 0.5) * 2.0 * aspect;

  // Responsive pure 2D top-down framing: balanced desktop fill & unclipped 390px mobile
  float fitScale = max(0.92, 1.54 / max(aspect.x, 0.4));
  vec2 p = uv * fitScale + uTilt * 0.04;

  // Deep-space starfield with subtle 2D parallax
  vec3 col = sampleStarfield(uv, uTilt * 0.055);

  // Coplanar 2D binary orbital positions in co-rotating frame (CCW binary orbit)
  vec2 c1 = vec2(-0.64, 0.02); // Tidally-locked Roche-lobe donor star (Rigel A)
  vec2 c2 = vec2(0.72, 0.02);  // Compact accretor (Sirius B) + 2D circular CCW Keplerian disk

  float breathe = 1.0 + 0.005 * sin(uTime * 1.7);
  float r1 = mix(0.52, 0.39, uMassRatio) * breathe;
  float rCore = mix(0.038, 0.052, uMassRatio);
  float diskInner = 0.13;
  float diskOuter = mix(0.36, 0.52, uMassRatio) * breathe;

  // Real 2D Lubow & Shu (1975) ballistic Coriolis-deflected Roche-lobe overflow trajectory:
  // Rooted deep inside Rigel A's dissolving L1 throat -> downward (-Y) Coriolis bend -> CCW merge into bottom of Sirius B's disk
  vec2 sp0 = c1 + vec2(r1 * 0.88, 0.0);
  vec2 sp1 = c1 + vec2(r1 * 1.72, -0.05);
  vec2 sp2 = c2 + vec2(-diskOuter * 0.58, -diskOuter * 1.02);
  vec2 sp3 = c2 + vec2(diskOuter * 0.54, -diskOuter * 0.56);

  // Dynamically locked geometric stream-disk collision anchor across 0% -> 100% mass transfer
  vec2 impactPt = bezier3(sp0, sp1, sp2, sp3, 0.58);
  vec2 impactRel = impactPt - c2;
  float hsAng = atan(impactRel.y, impactRel.x);
  float hsU = clamp(length(impactRel) / max(diskOuter, 0.05), 0.72, 0.94);

  // -------------------------------------------------------------------------
  // 1) Left Donor Star (Rigel A) — Tidally-Locked 2D Roche Teardrop + Diffuse Giant Atmosphere
  // -------------------------------------------------------------------------
  vec2 rel1 = p - c1;
  float d1 = length(rel1);
  float r1Norm = donorTeardropR(rel1, r1);

  if (r1Norm < 2.05) {
    float guard1 = smoothstep(2.00, 1.04, r1Norm);
    vec2 dir1 = rel1 / max(d1, 1e-4);
    vec2 loc = rel1 / max(r1, 0.05);

    // Effective gravity -> 0 at the L1 saddle: photosphere loses sharp boundary and shreds into outflow
    float l1Nozzle = smoothstep(0.54, 1.24, loc.x) * exp(-loc.y * loc.y * 2.65);

    // Organic boiling atmospheric limb undulation (subtle on far side, shredded wisps at L1 nozzle)
    float atmoBroad = fbm3(vec3(dir1 * 3.8 + vec2(uTime * 0.03, 0.0), uTime * 0.14 - r1Norm * 0.7));
    float atmoFine = fbm3(vec3(dir1 * 8.2 - vec2(uStreamTime * 0.22 * l1Nozzle, 0.0), -uTime * 0.22 + 3.1));
    float atmoPerturb = ((atmoBroad - 0.5) * 0.055 + (atmoFine - 0.5) * 0.030) * (1.0 + l1Nozzle * 2.4);
    float rEff = r1Norm - atmoPerturb;

    // Breathing 2D fibrous stellar wind corona hugging the soft Roche envelope
    float distOut = max(0.0, rEff - 0.85);
    float flareNoise = fbm3(vec3(dir1 * 3.4, distOut * 1.55 - uTime * 0.22));
    float flareRays = fbm3(vec3(dir1 * 7.4, distOut * 2.15 - uTime * 0.34 + 4.2));
    float coronaFalloff = exp(-distOut * (3.9 - flareNoise * 1.35)) * guard1;
    float halo = coronaFalloff * (0.40 + flareNoise * 0.54 + pow(flareRays, 2.0) * 0.42);
    float l1Side = smoothstep(0.28, 1.0, dir1.x);
    vec3 haloCol = mix(uWarm, uOuter, smoothstep(0.0, 0.58, distOut));
    col += haloCol * halo * (0.48 + 0.30 * l1Side * uActive);

    // Tidally-locked boiling photosphere: diffuse limb-darkened atmosphere melting seamlessly into L1 stream
    if (rEff <= 1.22) {
      float rc = clamp(rEff / (1.0 + l1Nozzle * 0.14), 0.0, 1.0);
      float z = sqrt(max(0.0, 1.0 - rc * rc));

      float siphonWeight = smoothstep(-0.30, 1.18, loc.x) * (0.35 + 0.65 * uActive);
      float cyc1 = uStreamTime * 0.38 + uTime * 0.045;
      float pA = fract(cyc1);
      float pB = fract(cyc1 + 0.5);
      float wA = 1.0 - abs(pA * 2.0 - 1.0);
      float wB = 1.0 - wA;
      vec2 cA = sampleDonorConvection(loc, z, pA, siphonWeight);
      vec2 cB = sampleDonorConvection(loc, z, pB, siphonWeight);
      float granules = cA.x * wA + cB.x * wB;
      float ridge = cA.y * wA + cB.y * wB;

      // Stronger limb darkening + soft sub-limb chromospheric glow (completely suppressed at L1 nozzle — no hard shell)
      float limb = pow(z, 0.68);
      float softChromo = exp(-pow((rc - 0.87) * 6.2, 2.0)) * 0.24 * (1.0 - l1Nozzle * 0.94);

      vec3 surf = mix(uOuter * 0.40, uWarm, smoothstep(0.18, 0.68, granules));
      surf = mix(surf, mix(uWarm, uHot, 0.66), clamp(smoothstep(0.62, 0.95, granules) * limb + ridge * 0.26 * limb, 0.0, 0.86));
      surf = surf * (0.36 + 0.92 * limb) + mix(uWarm, uHot, 0.42) * softChromo;

      // Physical von Zeipel gravity darkening approaching L1 + wispy ionized plasma funnel
      float gravDark = 1.0 - 0.28 * smoothstep(0.68, 1.26, loc.x);
      surf *= gravDark;
      float l1Funnel = smoothstep(0.80, 1.26, loc.x) * exp(-loc.y * loc.y * 4.4);
      surf += mix(uWarm, uIon, 0.58) * l1Funnel * (0.28 + 0.42 * uActive) * (0.65 + 0.35 * atmoFine);

      // Soft giant-star atmospheric fade around perimeter, dissolving widely into pulled gas at the L1 tip
      float outerCut = mix(1.05, 1.18, l1Nozzle);
      float innerCore = mix(0.86, 0.56, l1Nozzle);
      float wispBreak = mix(1.0, 0.62 + 0.52 * smoothstep(0.24, 0.84, granules * 0.55 + atmoFine * 0.55), l1Nozzle * smoothstep(0.62, 1.08, rEff));
      float edgeAlpha = pow(smoothstep(outerCut, innerCore, rEff), mix(1.18, 1.65, l1Nozzle)) * clamp(wispBreak, 0.0, 1.0);
      col = mix(col, surf, edgeAlpha);
    }
  }

  // -------------------------------------------------------------------------
  // 2) Right Accretor (Sirius B) + Pure 2D Circular Swirling Keplerian Disk (CCW)
  // -------------------------------------------------------------------------
  vec2 rel2 = p - c2;
  float d2 = length(rel2);
  float uRad = d2 / max(diskOuter, 0.05);

  if (uRad < 2.2) {
    float guard2 = smoothstep(2.15, 1.25, uRad);
    vec2 dir2 = rel2 / max(d2, 1e-4);
    float ang2 = atan(rel2.y, rel2.x);

    col += uOuter * exp(-uRad * uRad * 1.45) * 0.20 * guard2;

    float innerEdge = smoothstep(diskInner * 0.94, diskInner + 0.04, d2);
    float outerEdge = smoothstep(diskOuter * 1.18, diskOuter * 0.58, d2);
    float radialProfile = innerEdge * outerEdge;

    if (radialProfile > 0.001) {
      float diskU = clamp((d2 - diskInner) / max(diskOuter - diskInner, 0.05), 0.0, 1.0);
      float radialHeat = pow(1.0 - diskU, 1.55);

      // Strictly monotonic CPU-integrated CCW Keplerian phase (zero jitter or reversal)
      float cycle2 = uRot2;
      float q0 = fract(cycle2);
      float q1 = fract(cycle2 + 0.5);
      float w0 = 1.0 - abs(q0 * 2.0 - 1.0);
      float w1 = 1.0 - w0;
      float s0 = swirlLayerCCW(dir2, diskU, q0, 4.6);
      float s1 = swirlLayerCCW(dir2, diskU, q1, 4.6);
      float plasma2 = s0 * w0 + s1 * w1;

      // Physically trailing 2D CCW Keplerian spiral arms + inward fine accretion ripples
      float streak2 = 0.64 + 0.36 * sin(diskU * 18.0 + plasma2 * 7.4 + ang2 * 2.0 - uRot2 * TWO_PI * 1.15);
      float fine2 = 0.76 + 0.24 * sin(diskU * 32.0 - plasma2 * 5.6 + uRot2 * TWO_PI * 0.55);
      float fil2 = smoothstep(0.18, 0.92, plasma2 * 1.22) * streak2 * fine2;

      // Crisp luminous ISCO inner plasma lip surrounding the dark magnetospheric cavity
      float innerLip = exp(-pow((d2 - (diskInner + 0.026)) * 32.0, 2.0)) * (0.62 + 0.38 * fil2);

      // Subtle grazing brightness boosted along the bottom-left impact quadrant
      float botBoost = smoothstep(-0.2, 1.0, dot(dir2, normalize(vec2(-0.35, -0.94))));
      float beaming = clamp(0.84 + botBoost * 0.32, 0.74, 1.28);

      float temp2 = clamp(radialHeat * 0.56 + fil2 * 0.42 + innerLip * 0.40 + (beaming - 0.92) * 0.36, 0.0, 1.30);
      vec3 dCol = mix(uOuter * 0.34, uWarm, smoothstep(0.06, 0.52, temp2));
      dCol = mix(dCol, uIon, smoothstep(0.46, 0.88, temp2) * 0.62);
      dCol = mix(dCol, uHot, smoothstep(0.74, 1.20, temp2));

      float dEnergy = (radialProfile * (0.18 + 1.16 * fil2) * (0.44 + 0.94 * radialHeat) + innerLip * 0.62) * beaming;
      float dAlpha = clamp(radialProfile * (0.30 + 0.86 * fil2) + innerLip * 0.40, 0.0, 0.92) * guard2;

      col = col * (1.0 - dAlpha * 0.82) + dCol * dEnergy * (0.96 + uMassRatio * 0.18) * guard2;
    }

    // Dynamically locked 2D curved supersonic bow-shock hot spot & CCW shearing wake
    float shockDelta = mod(ang2 - hsAng + PI, TWO_PI) - PI;
    float ccwDelta = mod(ang2 - hsAng + TWO_PI, TWO_PI);
    float hsPulse = 0.92 + 0.08 * sin(uTime * 8.2);
    float wakeNoise = 0.52 + 0.48 * fbmDisk(vec3(rotateCCW(dir2, -uRot2 * 2.4) * 4.4, uRad * 3.4 + uStreamTime * 0.45));
    float radialRing = exp(-pow((uRad - hsU) * 9.5, 2.0));
    float shockArc = (shockDelta < 0.0 ? exp(-shockDelta * shockDelta * 30.0) : exp(-shockDelta * 2.0)) * radialRing;
    float shockCrest = exp(-pow(shockDelta * 5.8, 2.0)) * exp(-pow((uRad - hsU) * 19.0, 2.0));
    float wake = exp(-ccwDelta * 1.8) * exp(-pow((uRad - (hsU - 0.04)) * 7.6, 2.0)) * step(ccwDelta, 2.5) * wakeNoise;
    float hotVis = (0.36 + 0.76 * uActive) * hsPulse * guard2;

    col += mix(uWarm, uIon, 0.58) * wake * 0.56 * hotVis;
    col += mix(uIon, uHot, 0.56) * shockArc * (0.46 + 0.44 * wakeNoise) * hotVis;
    col += mix(uHot, vec3(1.0), 0.54) * shockCrest * 0.84 * hotVis;
  }

  // Jewel-like compact Sirius B core + delicate 4-point optical diffraction spikes
  {
    float coreMask = smoothstep(rCore * 1.15, rCore * 0.65, d2);
    float corePin = exp(-d2 * d2 * 920.0);
    float coreHalo = exp(-d2 * d2 * 105.0);

    vec2 spk = rotateCCW(rel2, -0.10);
    float spikeX = exp(-abs(spk.y) * 205.0) * exp(-abs(spk.x) * 9.0);
    float spikeY = exp(-abs(spk.x) * 205.0) * exp(-abs(spk.y) * 9.0);
    float diagX = exp(-abs((spk.x + spk.y) * 0.707) * 230.0) * exp(-d2 * 18.0) * 0.25;
    float diagY = exp(-abs((spk.x - spk.y) * 0.707) * 230.0) * exp(-d2 * 18.0) * 0.25;

    col += mix(uIon, uHot, 0.62) * (coreHalo * 0.58 + (spikeX + spikeY) * 0.90 + diagX + diagY);
    col = mix(col, mix(uIon, uHot, 0.68) * 1.18, coreMask * 0.92);
    col += vec3(1.0) * corePin * 1.42;
  }

  // -------------------------------------------------------------------------
  // 3) 2D Real Coriolis-Deflected Roche-Lobe Accretion Stream + Accelerating Ion Sparks
  // -------------------------------------------------------------------------
  float bestD2 = 1e6;
  float bestS = 0.0;
  vec2 prevPt = sp0;
  for (int i = 1; i <= 20; i++) {
    vec2 curPt = bezier3(sp0, sp1, sp2, sp3, float(i) / 20.0);
    vec2 res = distToSeg2(p, prevPt, curPt);
    if (res.x < bestD2) {
      bestD2 = res.x;
      bestS = (float(i - 1) + res.y) / 20.0;
    }
    prevPt = curPt;
  }

  // Flared L1 funnel (0.155) -> focused supersonic jet (0.048) -> fanning shock merge (0.086)
  float widthStart = mix(0.155, 0.048, smoothstep(0.0, 0.42, bestS));
  float streamWidth = mix(widthStart, 0.086, smoothstep(0.56, 1.0, bestS));
  float distRough = sqrt(bestD2);

  if (distRough < streamWidth * 3.8) {
    vec2 curvePt = bezier3(sp0, sp1, sp2, sp3, bestS);
    vec2 tang = bezier3Deriv(sp0, sp1, sp2, sp3, bestS);
    tang = tang / max(length(tang), 1e-4);
    vec2 norm = vec2(-tang.y, tang.x);
    float signedPerp = dot(p - curvePt, norm);
    float vNorm = signedPerp / max(streamWidth, 0.01);

    float streamVis = mix(0.32, 1.0, uActive) * (0.92 + 0.08 * clamp(uRate, 0.25, 1.8));
    float alongProj = dot(p - curvePt, tang);
    float startCap = bestS <= 0.001 ? smoothstep(-0.040, 0.012, alongProj) : 1.0;
    float endCap = bestS >= 0.999 ? smoothstep(0.032, -0.010, alongProj) : 1.0;
    float startFade = smoothstep(0.0, 0.14, bestS) * startCap;
    float finishFade = smoothstep(1.0, 0.72, bestS) * endCap;
    float radialGuard = smoothstep(3.75, 2.35, abs(vNorm));
    float envFade = startFade * finishFade * radialGuard;

    // Strictly monotonic gravitational acceleration + Poiseuille edge shear (zero phase reversal!)
    float sAccel = bestS * (0.68 + 0.56 * bestS);
    float shearLag = 0.17 * min(vNorm * vNorm, 3.0);
    float sFlow = sAccel * 4.3 - uStreamTime * 2.65 - shearLag;

    // Stage 1: Kelvin-Helmholtz fluid displacement bends centerline & carves organic margins
    float w1 = fbm3(vec3(sFlow * 0.68, vNorm * 0.88, uTime * 0.18));
    float w2 = fbm3(vec3(sFlow * 1.20 - 3.1, vNorm * 1.40 + 1.7, uTime * 0.24 + 4.5));
    float vBend = (w1 - 0.5) * 0.58 + (w2 - 0.5) * 0.26;
    float vTurb = vNorm + vBend;

    // Stage 2: High-contrast translucent sheared plasma clouds + sharp organic wisps
    float gasBroad = fbmDisk(vec3(sFlow * 0.76 + w2 * 1.12, vTurb * 1.42 + (w1 - 0.5) * 1.02, uTime * 0.13));
    float gasFine  = fbmDisk(vec3(sFlow * 1.55 + gasBroad * 1.32, vTurb * 2.55 - (w2 - 0.5) * 1.18, uTime * 0.22 + 2.3));

    float ridgeA = pow(clamp(1.0 - abs(gasFine * 2.0 - 1.0), 0.0, 1.0), 2.55);
    float ridgeB = pow(clamp(1.0 - abs(gasBroad * 2.0 - 1.0), 0.0, 1.0), 2.05);
    float wisp = clamp(ridgeA * 0.78 + ridgeB * 0.46, 0.0, 1.25);

    float coreEnv = exp(-vTurb * vTurb * (2.05 - gasBroad * 0.65));
    float sheathEnv = exp(-vNorm * vNorm * 0.44) * smoothstep(0.22, 0.85, gasBroad * 0.72 + w1 * 0.42);
    float outerTail = exp(-pow((vNorm + 0.55) * 0.85, 2.0)) * smoothstep(0.34, 0.86, gasBroad) * 0.28;

    float riftContrast = pow(smoothstep(0.18, 0.92, gasBroad * 0.65 + gasFine * 0.55), 1.45);
    float fluidDensity = coreEnv * (0.10 + 0.92 * riftContrast);
    float filDensity = coreEnv * wisp * (0.45 + 0.55 * smoothstep(0.26, 0.84, gasFine));

    // Thermal climb: donor L1 chromosphere uWarm -> electric shock-ionized uIon -> hot impact uHot
    float streamHeat = clamp(
      0.14 + 0.52 * smoothstep(0.08, 0.78, bestS) + filDensity * 0.42 + coreEnv * 0.14,
      0.0,
      1.25
    );
    vec3 sCol = mix(uOuter * 0.44, uWarm, smoothstep(0.06, 0.46, streamHeat));
    sCol = mix(sCol, uIon, smoothstep(0.36, 0.78, streamHeat) * 0.78);
    sCol = mix(sCol, uHot, smoothstep(0.80, 1.22, streamHeat));

    // Subtle mid-stream volumetric absorption (only in open vacuum gap so Rigel A and disk stay bright)
    float absorbGate = smoothstep(0.14, 0.28, bestS) * smoothstep(0.68, 0.46, bestS);
    float sAlpha = clamp((fluidDensity * 0.52 + sheathEnv * 0.18) * envFade * absorbGate * streamVis, 0.0, 0.58);
    col = col * (1.0 - sAlpha * 0.50);

    // Emissive sheared plasma stream
    col += mix(uOuter, uWarm, 0.45) * (sheathEnv * 0.28 + outerTail * 0.20) * envFade * streamVis;
    col += sCol * (fluidDensity * 0.44 + filDensity * 0.60) * envFade * streamVis;

    // Strictly monotonic accelerating ionized plasma needles & micro-sparks (流动离子特效)
    float ionMask = 0.38 + 0.92 * fluidDensity;
    float pHero = ionParticleLayer(bestS, vTurb * 0.92, 9.0, 2.5, 4.4, 3.1) * ionMask;
    float pMid  = ionParticleLayer(bestS, vTurb * 0.78, 17.0, 4.0, 6.4, 17.4) * ionMask;
    float pFine = ionParticleLayer(bestS, vNorm + vBend * 0.55, 30.0, 5.4, 8.6, 41.9);

    col += mix(uIon, uHot, 0.62) * pHero * 1.18 * envFade * streamVis;
    col += mix(uWarm, uIon, 0.72) * pMid * 0.82 * envFade * streamVis;
    col += mix(uIon, uHot, 0.75) * pFine * 0.54 * envFade * streamVis;
  }

  // Gentle vignette matching BlackHoleDropzone
  float vig = smoothstep(2.38, 0.64, length(uv * vec2(0.84, 1.0)));
  col = mix(uBg * 0.48, col, mix(0.68, 1.0, vig));

  // ACES Filmic tone mapping matching BlackHoleDropzone
  col = pow(acesToneMap(col * 0.94), vec3(0.95));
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

export function BinaryTransfer({
  sourceLabel = "巨星供体 · Rigel A",
  targetLabel = "致密伴星 · Sirius B",
  progress = 68,
  throughputMbps = 420,
  status = "transferring",
  showRocheLobe = false,
  onTogglePause,
  themeOverride,
  className,
}: BinaryTransferProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ progress, throughputMbps, status, showRocheLobe });
  const tiltTargetRef = useRef<[number, number]>([0, 0]);
  const redrawRef = useRef<(() => void) | null>(null);
  const [fallback, setFallback] = useState(false);

  const { theme: contextTheme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const activeTheme = themeOverride ?? contextTheme;
  const palette = BINARY_SHADER_PALETTES[activeTheme];
  const isReduced = motionLevel === "reduced";
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const massTransferred = ((clampedProgress / 100) * 0.42).toFixed(2);
  const ariaLabel = `双星洛希瓣数据传输：${sourceLabel} 向 ${targetLabel} 同步，进度 ${Math.round(clampedProgress)}%，速率 ${throughputMbps} MB/s`;

  useEffect(() => {
    propsRef.current = { progress, throughputMbps, status, showRocheLobe };
    redrawRef.current?.();
  }, [progress, throughputMbps, status, showRocheLobe]);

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
    const uStreamTime = gl.getUniformLocation(program, "uStreamTime");
    const uRot2 = gl.getUniformLocation(program, "uRot2");
    const uMassRatio = gl.getUniformLocation(program, "uMassRatio");
    const uRate = gl.getUniformLocation(program, "uRate");
    const uActive = gl.getUniformLocation(program, "uActive");
    const uTilt = gl.getUniformLocation(program, "uTilt");

    const uBg = gl.getUniformLocation(program, "uBg");
    const uHot = gl.getUniformLocation(program, "uHot");
    const uWarm = gl.getUniformLocation(program, "uWarm");
    const uOuter = gl.getUniformLocation(program, "uOuter");
    const uIon = gl.getUniformLocation(program, "uIon");

    const pal = BINARY_SHADER_PALETTES[activeTheme];

    const resize = () => {
      if (!gl) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    let simTime = 3.8;
    let streamDist = 3.8;
    let rot2 = 0.4;
    let activeSmooth = propsRef.current.status === "transferring" ? 1 : 0.16;
    let massSmooth = Math.max(0, Math.min(1, propsRef.current.progress / 100));
    let tiltX = 0;
    let tiltY = 0;
    let lastNow = performance.now();
    let visible = true;
    let rafId = 0;

    const draw = (now: number) => {
      if (!gl) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
      lastNow = now;

      const { progress: prog, throughputMbps: rate, status: st } = propsRef.current;
      const targetMass = Math.max(0, Math.min(1, prog / 100));
      const rateNorm = Math.max(0.25, Math.min(2.2, rate / 360));
      const activeTarget = st === "transferring" ? 1 : st === "completed" ? 0.4 : 0.14;

      const smoothK = isReduced ? 1 : Math.min(1, dt * 4.5);
      activeSmooth += (activeTarget - activeSmooth) * smoothK;
      massSmooth += (targetMass - massSmooth) * (isReduced ? 1 : Math.min(1, dt * 5.0));
      tiltX += (tiltTargetRef.current[0] - tiltX) * (isReduced ? 1 : Math.min(1, dt * 4.2));
      tiltY += (tiltTargetRef.current[1] - tiltY) * (isReduced ? 1 : Math.min(1, dt * 4.2));

      if (!isReduced) {
        simTime += dt;
        const vStream = st === "transferring" ? 0.34 * (0.72 + 0.32 * rateNorm) : 0;
        const rWindCur = (0.36 + (0.52 - 0.36) * massSmooth) * 0.8;
        streamDist += dt * vStream;
        rot2 += dt * ((vStream / (Math.max(rWindCur, 0.2) * Math.PI * 2)) * 1.15 + 0.015);
      }

      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, isReduced ? 3.8 : simTime);
      gl.uniform1f(uStreamTime, isReduced ? 3.8 : streamDist);
      gl.uniform1f(uRot2, isReduced ? 0.4 : rot2);
      gl.uniform1f(uMassRatio, isReduced ? targetMass : massSmooth);
      gl.uniform1f(uRate, rateNorm);
      gl.uniform1f(uActive, activeSmooth);
      gl.uniform2f(uTilt, tiltX, tiltY);

      gl.uniform3fv(uBg, pal.bg);
      gl.uniform3fv(uHot, pal.hot);
      gl.uniform3fv(uWarm, pal.warm);
      gl.uniform3fv(uOuter, pal.outer);
      gl.uniform3fv(uIon, pal.ion);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    redrawRef.current = () => {
      if (isReduced) draw(performance.now());
    };

    resize();
    draw(performance.now());

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            if (isReduced) draw(performance.now());
          })
        : null;
    ro?.observe(canvas);

    const loop = (now: number) => {
      draw(now);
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
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl?.deleteProgram(program);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, [activeTheme, isReduced]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    tiltTargetRef.current = [Math.max(-1, Math.min(1, nx)), Math.max(-1, Math.min(1, ny))];
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        tiltTargetRef.current = [0, 0];
      }}
      className={cn(
        "group relative flex min-h-[320px] w-full flex-col justify-between overflow-hidden rounded-[calc(var(--star-radius)+2px)] border border-[var(--star-border)] p-5 transition-[border-color] duration-250 ease-[var(--star-ease)] hover:border-[var(--star-border-strong)] sm:p-6",
        className,
      )}
    >
      {/* Background full-bleed WebGL2 BlackHole-styled binary star & flowing ion stream */}
      {fallback ? (
        <div
          role="img"
          aria-label={ariaLabel}
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 26% 50%, color-mix(in oklab, var(--star-accent-2) 55%, transparent) 0%, transparent 32%), radial-gradient(circle at 76% 50%, color-mix(in oklab, var(--star-accent) 60%, transparent) 0%, transparent 24%), var(--star-bg)",
          }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={ariaLabel}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      {/* Subtle top/bottom contrast scrims so HUD labels stay razor-crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(3,6,18,0.6) 0%, transparent 26%, transparent 66%, rgba(3,6,18,0.8) 100%)",
        }}
      />

      {/* Top telemetry row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span className="font-star-mono inline-flex items-center gap-2 text-[var(--star-text)]">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: palette.donorDot, boxShadow: `0 0 8px ${palette.donorDot}` }}
          />
          {sourceLabel}
        </span>
        <span className="font-star-mono text-[12px] text-[var(--star-text-muted)]" aria-live="polite">
          {STATUS_LABELS[status]} · ΔM {massTransferred} M☉
        </span>
        <span className="font-star-mono inline-flex items-center gap-2 text-[var(--star-accent)]">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[var(--star-accent)]"
            style={{ boxShadow: "0 0 8px var(--star-accent)" }}
          />
          {targetLabel}
        </span>
      </div>

      {/* Bottom progress & control row */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 pt-28">
        <div className="flex min-w-[180px] flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[var(--star-text-muted)]">传输进度</span>
            <span className="font-star-mono text-[var(--star-text)]">
              {Math.round(clampedProgress)}% · {status === "transferring" ? `${throughputMbps} MB/s` : "0 MB/s"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--star-border)_45%,var(--star-bg))]">
            <div
              className="h-full rounded-full bg-[var(--star-accent)] transition-[width] duration-150 ease-linear"
              style={{
                width: `${clampedProgress}%`,
                boxShadow: "0 0 12px var(--star-accent)",
              }}
            />
          </div>
        </div>

        {onTogglePause ? (
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_50%,var(--star-border-strong))] bg-[color-mix(in_oklab,var(--star-surface-elevated)_76%,transparent)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--star-text)] backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-150 hover:border-[var(--star-accent)] hover:shadow-[0_0_20px_-6px_var(--star-accent)]"
          >
            {status === "paused" ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>继续传输</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>暂停流桥</span>
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
