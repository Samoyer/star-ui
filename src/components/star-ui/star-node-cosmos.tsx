import React, { useEffect, useId, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";
import { getStarNodeToneColor, StarNodePort, type StarNodeTone } from "./star-node-card";

/* -------------------------------------------------------------------------- */
/*            StarCosmicBlackHole — event horizon sink + lensing ring          */
/* -------------------------------------------------------------------------- */

export interface StarCosmicBlackHoleProps {
  /** Node id used by edge anchors (`"<nodeId>:in"`). */
  nodeId?: string;
  x: number;
  y: number;
  /** Diameter of the rendered scene in world px (default 176). */
  size?: number;
  label?: string;
  /** Number of frames swallowed — rendered as spiralling plates. */
  swallowed?: number;
  className?: string;
}

/** Interstellar-style black hole: shadow, photon ring, lensed back disk, Doppler-beamed front disk, Einstein ring. */
export function StarCosmicBlackHole({
  nodeId = "horizon",
  x,
  y,
  size = 176,
  label = "事件视界 · 剔除帧",
  swallowed = 3,
  className,
}: StarCosmicBlackHoleProps) {
  const { isReduced } = useStarMotion();
  const uid = useId().replace(/:/g, "");
  const lensStars = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    return { a, r: 66 + ((i * 7) % 5), len: 3 + ((i * 5) % 4) };
  });
  const spiral = "M 78 -6 C 70 -30, 30 -34, 12 -18 C 0 -8, 6 6, 18 4 C 26 2, 24 -6, 0 0";

  return (
    <div
      role="img"
      aria-label={`${label}：已吞噬 ${swallowed} 帧`}
      data-node-id={nodeId}
      data-node-kind="black-hole"
      className={cn("pointer-events-none absolute", className)}
      style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}
    >
      <div className="pointer-events-auto">
        <StarNodePort id="in" side="top" label="剔除帧输入" offsetPercent={50} tone="danger" />
      </div>
      <svg viewBox="-100 -100 200 200" className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`bh-glow-${uid}`} cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffb36b" stopOpacity="0.28" />
            <stop offset="45%" stopColor="#ff7a45" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`bh-disk-${uid}`} x1="-80" y1="0" x2="80" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff1d6" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#ffb347" stopOpacity="0.85" />
            <stop offset="75%" stopColor="#c2410c" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#7c2d12" stopOpacity="0.15" />
          </linearGradient>
          <filter id={`bh-blur-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>

        <circle r="100" fill={`url(#bh-glow-${uid})`} />

        {/* Einstein ring: tangentially stretched background stars */}
        <circle r="68" fill="none" stroke="#bcd3ff" strokeOpacity="0.1" strokeWidth="0.8" />
        {lensStars.map((s, i) => {
          const deg = (s.a * 180) / Math.PI + 90;
          return (
            <ellipse
              key={i}
              cx={Math.cos(s.a) * s.r}
              cy={Math.sin(s.a) * s.r}
              rx={s.len}
              ry={0.55}
              transform={`rotate(${deg} ${Math.cos(s.a) * s.r} ${Math.sin(s.a) * s.r})`}
              fill="#e8f0ff"
              opacity={0.5}
            />
          );
        })}

        {/* Lensed far side of the disk (arches over the shadow) */}
        <ellipse rx="40" ry="34" fill="none" stroke={`url(#bh-disk-${uid})`} strokeWidth="5" opacity="0.55" filter={`url(#bh-blur-${uid})`} />

        {/* Shadow + photon ring */}
        <circle r="25" fill="#000000" />
        <circle r="26.5" fill="none" stroke="#ffe2b0" strokeWidth="1.2" opacity="0.9" />

        {/* Front disk — Doppler beaming: approaching (left) side brighter */}
        <ellipse rx="82" ry="13" fill="none" stroke={`url(#bh-disk-${uid})`} strokeWidth="6" opacity="0.75" filter={`url(#bh-blur-${uid})`} />
        <ellipse
          rx="82"
          ry="13"
          fill="none"
          stroke="#fff4dc"
          strokeWidth="0.8"
          strokeDasharray="6 10"
          opacity="0.55"
          className={isReduced ? undefined : "star-node-pipe-flow"}
        />
        {/* occlude rear half of disk behind shadow */}
        <path d="M -25 0 A 25 25 0 0 1 25 0" fill="#000000" />

        {/* Swallowed frames spiralling inward */}
        {!isReduced
          ? Array.from({ length: Math.min(3, swallowed) }, (_, i) => (
              <g key={i} opacity="0">
                <animateMotion dur="5.4s" begin={`${i * 1.8}s`} repeatCount="indefinite" rotate="auto" path={spiral} />
                <animate attributeName="opacity" values="0;0.9;0.7;0" dur="5.4s" begin={`${i * 1.8}s`} repeatCount="indefinite" />
                <rect x="-4" y="-3" width="8" height="6" rx="1" fill="#1a2040" stroke="#ff8f80" strokeWidth="0.7" />
              </g>
            ))
          : null}
      </svg>
      <p className="absolute top-full left-1/2 -translate-x-1/2 -translate-y-1 whitespace-nowrap font-star-mono text-[10px] tracking-[0.08em] text-[var(--star-node-ink-faint)]">
        {label} · {swallowed}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*              StarSupernova — one-shot stellar explosion burst              */
/* -------------------------------------------------------------------------- */

export interface StarSupernovaProps {
  x: number;
  y: number;
  size?: number;
  tone?: StarNodeTone;
  onDone?: () => void;
}

export function StarSupernova({ x, y, size = 340, tone = "warning", onDone }: StarSupernovaProps) {
  const uid = useId().replace(/:/g, "");
  const color = getStarNodeToneColor(tone);
  useEffect(() => {
    const t = window.setTimeout(() => onDone?.(), 1650);
    return () => window.clearTimeout(t);
  }, [onDone]);

  const sparks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + 0.18;
    return { x1: Math.cos(a) * 58, y1: Math.sin(a) * 58, x2: Math.cos(a) * 92, y2: Math.sin(a) * 92 };
  });

  return (
    <svg
      aria-hidden="true"
      data-cosmos="supernova"
      viewBox="-100 -100 200 200"
      className="pointer-events-none absolute z-50 overflow-visible"
      style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}
    >
      <defs>
        {/* Hollow synchrotron shockwave nebula shell */}
        <radialGradient id={`nova-shell-${uid}`} cx="0" cy="0" r="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={color} stopOpacity="0" />
          <stop offset="52%" stopColor="#7fe0c8" stopOpacity="0.04" />
          <stop offset="76%" stopColor={color} stopOpacity="0.34" />
          <stop offset="88%" stopColor="#ff8fb1" stopOpacity="0.46" />
          <stop offset="96%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`nova-core-${uid}`} cx="0" cy="0" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="26%" stopColor="#fff3d1" stopOpacity="0.88" />
          <stop offset="58%" stopColor={color} stopOpacity="0.36" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Expanding volumetric remnant shell + shockwave rings */}
      <g className="star-cosmos-nova-shell">
        <circle r="94" fill={`url(#nova-shell-${uid})`} />
        <circle r="92" fill="none" stroke="#fff6e5" strokeWidth="1.8" strokeOpacity="0.85" />
        <circle r="76" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="5 7" strokeOpacity="0.75" />
        {sparks.map((sp, i) => (
          <line
            key={i}
            x1={sp.x1}
            y1={sp.y1}
            x2={sp.x2}
            y2={sp.y2}
            stroke={i % 2 === 0 ? "#fff6e0" : "#8fb8ff"}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.8"
          />
        ))}
      </g>

      {/* Secondary inner plasma wave */}
      <circle
        r="68"
        fill="none"
        stroke="#7fe0c8"
        strokeWidth="1.3"
        strokeOpacity="0.7"
        className="star-cosmos-nova-shell"
        style={{ animationDelay: "0.1s" }}
      />

      {/* Brilliant stellar core flash + tapered 8-point diffraction spikes */}
      <g className="star-cosmos-nova-core">
        <circle r="44" fill={`url(#nova-core-${uid})`} />
        <path d="M -78 0 L 0 -2.2 L 78 0 L 0 2.2 Z" fill="#ffffff" opacity="0.92" />
        <path d="M 0 -78 L 2.2 0 L 0 78 L -2.2 0 Z" fill="#ffffff" opacity="0.92" />
        <path d="M -42 -42 L 1.2 -1.2 L 42 42 L -1.2 1.2 Z" fill="#ffe2a8" opacity="0.72" />
        <path d="M 42 -42 L 1.2 1.2 L -42 42 L -1.2 -1.2 Z" fill="#ffe2a8" opacity="0.72" />
        <circle r="6.5" fill="#ffffff" />
      </g>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*          StarSpacetimeRipple — gravitational-wave rings (one-shot)          */
/* -------------------------------------------------------------------------- */

export interface StarSpacetimeRippleProps {
  x: number;
  y: number;
  radius?: number;
  tone?: StarNodeTone;
  onDone?: () => void;
}

export function StarSpacetimeRipple({ x, y, radius = 190, tone = "info", onDone }: StarSpacetimeRippleProps) {
  const color = getStarNodeToneColor(tone);
  useEffect(() => {
    const t = window.setTimeout(() => onDone?.(), 1900);
    return () => window.clearTimeout(t);
  }, [onDone]);

  return (
    <svg
      aria-hidden="true"
      data-cosmos="ripple"
      viewBox="-100 -100 200 200"
      className="pointer-events-none absolute overflow-visible"
      style={{ left: x - radius, top: y - radius, width: radius * 2, height: radius * 2 }}
    >
      {[0, 0.18, 0.36].map((delay) => (
        <ellipse
          key={delay}
          rx="98"
          ry="80"
          fill="none"
          stroke={color}
          strokeWidth="0.8"
          strokeOpacity="0.55"
          className="star-cosmos-ripple"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*                 Screen-space sky life: meteors, starship, 三体              */
/* -------------------------------------------------------------------------- */

const METEORS = [
  { top: "8%", left: "62%", cycle: "13s", delay: "1.5s", w: 130 },
  { top: "22%", left: "88%", cycle: "17s", delay: "6s", w: 100 },
  { top: "4%", left: "34%", cycle: "21s", delay: "11s", w: 150 },
];

export function StarMeteorLayer() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {METEORS.map((m) => (
        <span
          key={m.left}
          className="star-cosmos-meteor absolute h-px"
          style={
            {
              top: m.top,
              left: m.left,
              width: m.w,
              background: "linear-gradient(90deg, transparent 0%, rgba(190,210,255,0.4) 70%, #ffffff 100%)",
              "--meteor-cycle": m.cycle,
              "--meteor-delay": m.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function StarStarshipLayer() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[3%] h-6 overflow-hidden">
      <svg viewBox="0 0 60 12" width="54" height="11" className="star-cosmos-ship absolute top-1" style={{ opacity: 0.55 }}>
        <defs>
          <linearGradient id="ship-trail" x1="0" x2="1">
            <stop offset="0%" stopColor="#8fb8ff" stopOpacity="0" />
            <stop offset="100%" stopColor="#8fb8ff" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <rect x="0" y="5.4" width="24" height="1.2" fill="url(#ship-trail)" />
        <path d="M24 6 L30 3.6 L50 4.6 L58 6 L50 7.4 L30 8.4 Z" fill="#c9d4ee" opacity="0.85" />
        <path d="M34 3.9 L40 1.2 L44 4.3 Z M34 8.1 L40 10.8 L44 7.7 Z" fill="#9aa6c4" />
        <circle cx="24.5" cy="6" r="1.4" fill="#bfe0ff" />
      </svg>
    </div>
  );
}

function figureEightPath(cx: number, cy: number, a: number, b: number) {
  const pts: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    const x = cx + a * Math.sin(t);
    const y = cy + b * Math.sin(t) * Math.cos(t);
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${pts.join(" ")} Z`;
}

/** 三日凌空 — three suns on the Chenciner–Montgomery figure-eight periodic orbit. */
export function StarThreeBodyGlyph({ className }: { className?: string }) {
  const { isReduced } = useStarMotion();
  const path = figureEightPath(40, 13, 26, 18);
  const suns = [
    { color: "#ffe4a8", delay: "0s", phase: 0 },
    { color: "#ffc27a", delay: "-3s", phase: 1 },
    { color: "#fff6dc", delay: "-6s", phase: 2 },
  ];
  return (
    <div aria-label="三体：三日凌空 · 8 字形周期解" role="img" className={cn("pointer-events-none flex items-center gap-2", className)}>
      <svg viewBox="0 0 80 26" width="80" height="26" aria-hidden="true">
        <path d={path} fill="none" stroke="#ffd08a" strokeOpacity="0.12" strokeWidth="0.6" />
        {suns.map((s) => {
          const t = (s.phase / 3) * Math.PI * 2;
          const sx = 40 + 26 * Math.sin(t);
          const sy = 13 + 18 * Math.sin(t) * Math.cos(t);
          return isReduced ? (
            <circle key={s.delay} cx={sx} cy={sy} r="1.8" fill={s.color} />
          ) : (
            <g key={s.delay}>
              <animateMotion dur="9s" begin={s.delay} repeatCount="indefinite" path={path} />
              <circle r="4" fill={s.color} opacity="0.18" />
              <circle r="1.8" fill={s.color} />
            </g>
          );
        })}
      </svg>
      <span className="font-star-mono text-[9.5px] tracking-[0.1em] text-[var(--star-node-ink-faint)]">三日凌空</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*               StarDarkForestCountdown — 三体「宇宙倒计时」                  */
/* -------------------------------------------------------------------------- */

export interface StarDarkForestCountdownProps {
  /** Start value in seconds (default 1194:16:37). */
  startSeconds?: number;
  className?: string;
}

export function StarDarkForestCountdown({
  startSeconds = 1194 * 3600 + 16 * 60 + 37,
  className,
}: StarDarkForestCountdownProps) {
  const [left, setLeft] = useState(startSeconds);
  useEffect(() => {
    const t = window.setInterval(() => setLeft((v) => (v > 0 ? v - 1 : startSeconds)), 1000);
    return () => window.clearInterval(t);
  }, [startSeconds]);
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  const text = `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return (
    <span className={cn("font-star-mono tabular-nums text-[var(--star-node-c-danger)]", className)} aria-label={`宇宙倒计时 ${text}`}>
      {text}
    </span>
  );
}
