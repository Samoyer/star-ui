import React, { useId } from "react";
import { cn } from "@/lib/cn";

export interface LunarPhaseInfo {
  name: string;
  enName: string;
  illumination: number; // 0..1
}

export function getLunarPhaseInfo(value: number): LunarPhaseInfo {
  const clamped = Math.max(0, Math.min(100, value));
  const phase = clamped / 100; // 0 = new moon, 0.5 = full moon, 1 = next new moon
  const illumination = 0.5 * (1 - Math.cos(phase * Math.PI * 2));

  if (clamped < 4 || clamped > 96) return { name: "新月", enName: "New Moon", illumination };
  if (clamped < 22) return { name: "娥眉月", enName: "Waxing Crescent", illumination };
  if (clamped <= 28) return { name: "上弦月", enName: "First Quarter", illumination };
  if (clamped < 46) return { name: "盈凸月", enName: "Waxing Gibbous", illumination };
  if (clamped <= 54) return { name: "满月", enName: "Full Moon", illumination };
  if (clamped < 72) return { name: "亏凸月", enName: "Waning Gibbous", illumination };
  if (clamped <= 78) return { name: "下弦月", enName: "Last Quarter", illumination };
  return { name: "残月", enName: "Waning Crescent", illumination };
}

function buildLitMoonPath(phase: number, r: number): string {
  // phase in [0, 1]: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter, 1 new
  const cx = 50;
  const cy = 50;
  const k = Math.cos(phase * Math.PI * 2); // 1 new -> 0 quarter -> -1 full -> 0 quarter -> 1 new
  const rx = Math.abs(k) * r;

  if (phase <= 0.004 || phase >= 0.996) return "";
  if (Math.abs(phase - 0.5) < 0.004) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  }

  // Waxing lights the right hemisphere; waning lights the left hemisphere
  if (phase < 0.5) {
    const sweepTerminator = k > 0 ? 0 : 1;
    return `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepTerminator} ${cx} ${cy - r} Z`;
  }
  const sweepTerminator = k > 0 ? 1 : 0;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepTerminator} ${cx} ${cy - r} Z`;
}

export interface LunarSliderProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const MOON_SIZE = {
  sm: 56,
  md: 76,
  lg: 104,
};

export function LunarSlider({
  value,
  onChange,
  label = "月相盈亏调节",
  size = "md",
  className,
}: LunarSliderProps) {
  const inputId = useId();
  const clipId = useId();
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, value));
  const phase = clamped / 100;
  const info = getLunarPhaseInfo(clamped);
  const pct = Math.round(info.illumination * 100);
  const moonPath = buildLitMoonPath(phase, 40);
  const px = MOON_SIZE[size];

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      <div className="flex items-center gap-4">
        {/* Physically modeled lunar phase sphere */}
        <div
          aria-hidden="true"
          className="relative flex shrink-0 items-center justify-center"
          style={{ width: px, height: px }}
        >
          <span
            className="pointer-events-none absolute inset-0 rounded-full blur-xl transition-opacity duration-200"
            style={{
              opacity: 0.14 + info.illumination * 0.52,
              background: "var(--star-accent)",
            }}
          />
          <svg viewBox="0 0 100 100" className="relative h-full w-full overflow-visible">
            <defs>
              <clipPath id={clipId}>
                <circle cx="50" cy="50" r="40" />
              </clipPath>
              <radialGradient id={gradId} cx="36%" cy="34%" r="72%">
                <stop offset="0%" stopColor="#fffef8" />
                <stop offset="55%" stopColor="var(--star-spark)" />
                <stop offset="100%" stopColor="color-mix(in oklab, var(--star-accent) 65%, #9aa7bf)" />
              </radialGradient>
            </defs>

            {/* Earthshine dark lunar body */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="color-mix(in oklab, var(--star-bg-elevated) 82%, var(--star-border) 18%)"
              stroke="var(--star-border-strong)"
              strokeWidth="1"
            />

            {/* Illuminated portion computed from true terminator ellipse */}
            {moonPath ? <path d={moonPath} fill={`url(#${gradId})`} clipPath={`url(#${clipId})`} /> : null}

            {/* Subtle lunar maria craters */}
            <g clipPath={`url(#${clipId})`} opacity="0.2">
              <circle cx="40" cy="42" r="9" fill="#0b1024" />
              <circle cx="60" cy="55" r="11" fill="#0b1024" />
              <circle cx="52" cy="34" r="5" fill="#0b1024" />
              <circle cx="38" cy="64" r="6" fill="#0b1024" />
            </g>
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor={inputId} className="text-sm font-medium text-[var(--star-text)]">
              {label}
            </label>
            <span className="font-star-mono text-[13px] text-[var(--star-accent)]">
              {info.name} · {pct}%
            </span>
          </div>
          <p className="text-[13px] text-[var(--star-text-muted)]">{info.enName}</p>
        </div>
      </div>

      <input
        id={inputId}
        type="range"
        min={0}
        max={100}
        step={1}
        value={clamped}
        aria-valuetext={`${info.name} · 照明 ${pct}%`}
        onChange={(e) => onChange(Number(e.target.value))}
        className="star-range"
        style={{ "--slider-progress": `${clamped}%` } as React.CSSProperties}
      />

      <div className="flex justify-between text-[12px] text-[var(--star-text-muted)]">
        <span>新月</span>
        <span>上弦</span>
        <span>满月</span>
        <span>下弦</span>
        <span>残月</span>
      </div>
    </div>
  );
}
