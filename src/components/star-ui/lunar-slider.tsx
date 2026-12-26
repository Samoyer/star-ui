import React, { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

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

export interface LunarSliderMark {
  value: number;
  label?: string;
}

export interface LunarSliderProps {
  value?: number;
  onChange?: (value: number) => void;
  rangeValue?: [number, number];
  onRangeChange?: (value: [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  marks?: LunarSliderMark[];
  orientation?: "horizontal" | "vertical";
  label?: string;
  size?: "sm" | "md" | "lg";
  showMoon?: boolean;
  formatValue?: (value: number) => string;
  className?: string;
}

const MOON_SIZE = {
  sm: 56,
  md: 76,
  lg: 104,
};

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function LunarSlider({
  value,
  onChange,
  rangeValue,
  onRangeChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  marks,
  orientation = "horizontal",
  label = "月相盈亏调节",
  size = "md",
  showMoon = true,
  formatValue,
  className,
}: LunarSliderProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [isInteracting, setIsInteracting] = useState(false);
  const [markPop, setMarkPop] = useState(false);
  const popTimerRef = useRef<number | null>(null);
  const inputId = useId();
  const clipId = useId();
  const gradId = useId();

  useEffect(() => {
    return () => {
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
    };
  }, []);

  const safeMax = max > min ? max : min + 1;
  const span = safeMax - min;
  const isRange = rangeValue !== undefined;
  const isVertical = orientation === "vertical";

  const singleVal = clampVal(value ?? min, min, safeMax);
  const rawLo = isRange ? clampVal(rangeValue[0], min, safeMax) : min;
  const rawHi = isRange ? clampVal(rangeValue[1], min, safeMax) : singleVal;
  const lo = Math.min(rawLo, rawHi);
  const hi = Math.max(rawLo, rawHi);

  const singlePct = ((singleVal - min) / span) * 100;
  const loPct = ((lo - min) / span) * 100;
  const hiPct = ((hi - min) / span) * 100;

  const displayPhasePct = isRange ? hiPct : singlePct;
  const phase = displayPhasePct / 100;
  const info = getLunarPhaseInfo(displayPhasePct);
  const loInfo = getLunarPhaseInfo(loPct);
  const pct = Math.round(info.illumination * 100);
  const moonPath = buildLitMoonPath(phase, 40);
  const px = MOON_SIZE[size];

  const handleMarkClick = (markVal: number) => {
    if (disabled) return;
    const clampedMark = clampVal(markVal, min, safeMax);
    if (isRange) {
      const distLo = Math.abs(clampedMark - lo);
      const distHi = Math.abs(clampedMark - hi);
      if (distLo <= distHi) {
        onRangeChange?.([Math.min(clampedMark, hi), hi]);
      } else {
        onRangeChange?.([lo, Math.max(clampedMark, lo)]);
      }
    } else {
      onChange?.(clampedMark);
    }

    if (!isReduced) {
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
      setMarkPop(true);
      popTimerRef.current = window.setTimeout(() => {
        setMarkPop(false);
        popTimerRef.current = null;
      }, 220);
    }
  };

  const showTrackGlow = isInteracting && !disabled;
  const trackInteractionHandlers = {
    onPointerDown: () => {
      if (!disabled) setIsInteracting(true);
    },
    onPointerUp: () => setIsInteracting(false),
    onPointerCancel: () => setIsInteracting(false),
    onFocus: () => {
      if (!disabled) setIsInteracting(true);
    },
    onBlur: (event: React.FocusEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
        setIsInteracting(false);
      }
    },
  };

  const moonlightGlowShadow = showTrackGlow
    ? isVivid
      ? "0 0 18px color-mix(in oklab, var(--star-accent) 72%, transparent), 0 0 6px color-mix(in oklab, var(--star-spark) 55%, transparent)"
      : "0 0 12px color-mix(in oklab, var(--star-accent) 52%, transparent), 0 0 4px color-mix(in oklab, var(--star-spark) 38%, transparent)"
    : undefined;

  const moonSphere = (
    <div
      aria-hidden="true"
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: px, height: px }}
    >
      {!isReduced ? (
        <span
          aria-hidden="true"
          className="star-breathe pointer-events-none absolute -inset-2 rounded-full forced-colors:hidden"
          style={{
            opacity: (0.2 + info.illumination * 0.34) * (isVivid ? 1.25 : 1),
            background:
              "radial-gradient(circle, color-mix(in oklab, var(--star-spark) 38%, var(--star-accent)) 0%, color-mix(in oklab, var(--star-accent) 24%, transparent) 52%, transparent 74%)",
            border: "1px solid color-mix(in oklab, var(--star-accent) 28%, transparent)",
          }}
        />
      ) : null}
      <span
        className={cn(
          "pointer-events-none absolute inset-0 rounded-full blur-xl forced-colors:hidden",
          !isReduced && "transition-opacity duration-200",
        )}
        style={{
          opacity: 0.14 + info.illumination * 0.52,
          background: "var(--star-accent)",
        }}
      />
      <svg
        viewBox="0 0 100 100"
        className={cn(
          "relative h-full w-full overflow-visible",
          !isReduced && "transition-transform duration-200 ease-[var(--star-ease)]",
        )}
        style={{
          transform: markPop && !isReduced ? "scale(1.08)" : "scale(1)",
        }}
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="50" cy="50" r="40" />
          </clipPath>
          <radialGradient id={gradId} cx="36%" cy="34%" r="72%">
            <stop offset="0%" stopColor="#fffef8" />
            <stop offset="55%" stopColor="var(--star-spark)" />
            <stop
              offset="100%"
              stopColor="color-mix(in oklab, var(--star-accent) 65%, #9aa7bf)"
            />
          </radialGradient>
        </defs>

        <circle
          cx="50"
          cy="50"
          r="40"
          fill="color-mix(in oklab, var(--star-bg-elevated) 82%, var(--star-border) 18%)"
          stroke="var(--star-border-strong)"
          strokeWidth="1"
          className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
        />

        {moonPath ? (
          <path
            d={moonPath}
            fill={`url(#${gradId})`}
            clipPath={`url(#${clipId})`}
            className="forced-colors:fill-[Highlight]"
          />
        ) : null}

        <g clipPath={`url(#${clipId})`} opacity="0.2" className="forced-colors:hidden">
          <circle cx="40" cy="42" r="9" fill="#0b1024" />
          <circle cx="60" cy="55" r="11" fill="#0b1024" />
          <circle cx="52" cy="34" r="5" fill="#0b1024" />
          <circle cx="38" cy="64" r="6" fill="#0b1024" />
        </g>
      </svg>
    </div>
  );

  const formatNum = (val: number) => (formatValue ? formatValue(val) : String(val));

  const readoutText = showMoon
    ? isRange
      ? `${formatNum(lo)} – ${formatNum(hi)} · ${info.name}`
      : `${info.name} · ${formatValue ? formatValue(singleVal) : `${pct}%`}`
    : isRange
      ? `${formatNum(lo)} – ${formatNum(hi)}`
      : formatNum(singleVal);

  const rangeTrack = (
    <div
      {...trackInteractionHandlers}
      className={cn(
        "relative flex items-center",
        isVertical ? "h-44 w-10 justify-center" : "h-8 w-full",
      )}
    >
      {/* Track backdrop */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute rounded-full bg-[color-mix(in_oklab,var(--star-border-strong)_72%,var(--star-bg))] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          isVertical ? "inset-y-0 left-1/2 w-1.5 -translate-x-1/2" : "inset-x-0 top-1/2 h-1.5 -translate-y-1/2",
        )}
      />

      {/* Active segment between lo and hi */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute rounded-full bg-[var(--star-accent)] forced-colors:bg-[Highlight]",
          !isReduced && "transition-shadow duration-200 ease-[var(--star-ease)]",
        )}
        style={
          isVertical
            ? {
                left: "50%",
                transform: "translateX(-50%)",
                width: "0.375rem",
                bottom: `${loPct}%`,
                height: `${Math.max(0, hiPct - loPct)}%`,
                boxShadow: moonlightGlowShadow,
              }
            : {
                top: "50%",
                transform: "translateY(-50%)",
                height: "0.375rem",
                left: `${loPct}%`,
                width: `${Math.max(0, hiPct - loPct)}%`,
                boxShadow: moonlightGlowShadow,
              }
        }
      />

      {/* Minimum thumb */}
      <input
        id={inputId}
        type="range"
        min={min}
        max={safeMax}
        step={step}
        value={lo}
        disabled={disabled}
        aria-label={`${label} 最小值`}
        aria-orientation={orientation}
        aria-valuetext={showMoon ? `${loInfo.name} · ${lo}` : formatNum(lo)}
        onChange={(e) => {
          const next = Math.min(Number(e.target.value), hi);
          onRangeChange?.([clampVal(next, min, safeMax), hi]);
        }}
        className={cn(
          "star-range pointer-events-none absolute inset-0 m-0 bg-transparent",
          "[&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent [&::-moz-range-progress]:bg-transparent",
          "[&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:pointer-events-auto",
          isVertical && "h-full w-8 [writing-mode:vertical-lr] [direction:rtl]",
          loPct > 50 ? "z-20" : "z-10",
        )}
        style={{ "--slider-progress": "0%" } as React.CSSProperties}
      />

      {/* Maximum thumb */}
      <input
        type="range"
        min={min}
        max={safeMax}
        step={step}
        value={hi}
        disabled={disabled}
        aria-label={`${label} 最大值`}
        aria-orientation={orientation}
        aria-valuetext={showMoon ? `${info.name} · ${hi}` : formatNum(hi)}
        onChange={(e) => {
          const next = Math.max(Number(e.target.value), lo);
          onRangeChange?.([lo, clampVal(next, min, safeMax)]);
        }}
        className={cn(
          "star-range pointer-events-none absolute inset-0 m-0 bg-transparent",
          "[&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent [&::-moz-range-progress]:bg-transparent",
          "[&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:pointer-events-auto",
          isVertical && "h-full w-8 [writing-mode:vertical-lr] [direction:rtl]",
          loPct > 50 ? "z-10" : "z-20",
        )}
        style={{ "--slider-progress": "0%" } as React.CSSProperties}
      />
    </div>
  );

  const singleControl = (
    <div
      {...trackInteractionHandlers}
      className={cn(
        "relative flex items-center",
        isVertical ? "h-44 w-8 justify-center" : "h-8 w-full",
      )}
    >
      {/* Active track moonlight halo */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute rounded-full forced-colors:hidden",
          !isReduced && "transition-[opacity,box-shadow] duration-200 ease-[var(--star-ease)]",
        )}
        style={
          isVertical
            ? {
                left: "50%",
                transform: "translateX(-50%)",
                width: "0.375rem",
                bottom: 0,
                height: `${singlePct}%`,
                opacity: showTrackGlow ? 1 : 0,
                boxShadow: moonlightGlowShadow,
              }
            : {
                top: "50%",
                transform: "translateY(-50%)",
                height: "0.375rem",
                left: 0,
                width: `${singlePct}%`,
                opacity: showTrackGlow ? 1 : 0,
                boxShadow: moonlightGlowShadow,
              }
        }
      />
      <input
        id={inputId}
        type="range"
        min={min}
        max={safeMax}
        step={step}
        value={singleVal}
        disabled={disabled}
        aria-orientation={isVertical ? "vertical" : undefined}
        aria-valuetext={showMoon ? `${info.name} · 照明 ${pct}%` : formatNum(singleVal)}
        onChange={(e) => onChange?.(Number(e.target.value))}
        className={cn(
          "star-range relative z-10",
          isVertical && "h-44 w-8 [writing-mode:vertical-lr] [direction:rtl]",
          disabled && "cursor-not-allowed",
        )}
        style={{ "--slider-progress": `${singlePct}%` } as React.CSSProperties}
      />
    </div>
  );

  const marksView =
    marks && marks.length > 0 ? (
      <div
        className={cn(
          "relative",
          isVertical ? "h-44 w-12" : "h-5 w-full",
        )}
      >
        {marks.map((mark) => {
          const mPct = clampVal(((mark.value - min) / span) * 100, 0, 100);
          const isInActive = isRange
            ? mark.value >= lo && mark.value <= hi
            : mark.value <= singleVal;

          return (
            <button
              key={`${mark.value}-${mark.label ?? ""}`}
              type="button"
              disabled={disabled}
              onClick={() => handleMarkClick(mark.value)}
              style={
                isVertical
                  ? { bottom: `${mPct}%`, transform: "translateY(50%)" }
                  : { left: `${mPct}%`, transform: "translateX(-50%)" }
              }
              className={cn(
                "absolute flex cursor-pointer items-center gap-1 text-[11px] whitespace-nowrap transition-colors outline-none disabled:cursor-not-allowed",
                isVertical ? "left-0 flex-row" : "top-0 flex-col",
                isInActive ? "text-[var(--star-accent)]" : "text-[var(--star-text-faint)]",
                "hover:text-[var(--star-text)] focus-visible:outline-1 focus-visible:outline-[var(--star-accent)]",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isInActive
                    ? "bg-[var(--star-accent)] forced-colors:bg-[Highlight]"
                    : "bg-[var(--star-border-strong)] forced-colors:bg-[CanvasText]",
                )}
              />
              {mark.label ? <span>{mark.label}</span> : null}
            </button>
          );
        })}
      </div>
    ) : showMoon && !isVertical ? (
      <div className="flex justify-between text-[12px] text-[var(--star-text-muted)]">
        <span>新月</span>
        <span>上弦</span>
        <span>满月</span>
        <span>下弦</span>
        <span>残月</span>
      </div>
    ) : null;

  return (
    <div
      data-orientation={orientation}
      className={cn(
        "flex w-full",
        showMoon ? "gap-3" : "gap-1.5",
        isVertical ? "flex-row items-center" : "flex-col",
        disabled && "opacity-55",
        className,
      )}
    >
      {isVertical ? (
        <>
          <div className="flex items-center gap-2">
            {isRange ? rangeTrack : singleControl}
            {marksView}
          </div>
          <div className="flex flex-col items-start gap-2">
            {showMoon ? moonSphere : null}
            <label htmlFor={inputId} className="text-sm font-medium text-[var(--star-text)]">
              {label}
            </label>
            <span className="font-star-mono text-[13px] tabular-nums text-[var(--star-accent)]">
              {readoutText}
            </span>
            {showMoon ? (
              <p className="text-[13px] text-[var(--star-text-muted)]">{info.enName}</p>
            ) : null}
          </div>
        </>
      ) : showMoon ? (
        <>
          <div className="flex items-center gap-4">
            {moonSphere}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor={inputId} className="text-sm font-medium text-[var(--star-text)]">
                  {label}
                </label>
                <span className="font-star-mono text-[13px] text-[var(--star-accent)]">
                  {readoutText}
                </span>
              </div>
              <p className="text-[13px] text-[var(--star-text-muted)]">{info.enName}</p>
            </div>
          </div>

          {isRange ? rangeTrack : singleControl}
          {marksView}
        </>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor={inputId}
              className={cn(
                size === "sm"
                  ? "text-[12px] text-[var(--star-text-muted)]"
                  : "text-sm font-medium text-[var(--star-text)]",
              )}
            >
              {label}
            </label>
            <span
              className={cn(
                "font-star-mono tabular-nums text-[var(--star-accent)]",
                size === "sm" ? "text-[12px]" : "text-[13px]",
              )}
            >
              {readoutText}
            </span>
          </div>

          {isRange ? rangeTrack : singleControl}
          {marksView}
        </>
      )}
    </div>
  );
}
