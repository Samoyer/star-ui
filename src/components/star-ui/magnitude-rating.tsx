import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface MagnitudeRatingProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  max?: number;
  allowHalf?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  labels?: string[];
  showValue?: boolean;
  label?: string;
  /** Map stars 1..max across Harvard spectral classes M -> K -> G -> A -> O. Default true. */
  spectralScale?: boolean;
  /** Render crisp 4-point JWST/Hubble diffraction spikes scaled by star intensity. Default true. */
  showDiffractionSpikes?: boolean;
  /** Display inline monospace apparent magnitude readout (e.g. m -1.5 at 5). Default false. */
  showApparentMagnitude?: boolean;
  className?: string;
}

interface SpectralProfile {
  id: "M" | "K" | "G" | "A" | "O" | "classic";
  core: string;
  mid: string;
  outer: string;
  rim: string;
  halo: string;
  spike: string;
}

const SPECTRAL_SCALE: readonly SpectralProfile[] = [
  {
    id: "M",
    core: "#fff1e6",
    mid: "#ff9b6a",
    outer: "#d9483b",
    rim: "#fca5a5",
    halo: "rgba(217, 72, 59, 0.56)",
    spike: "#fecaca",
  },
  {
    id: "K",
    core: "#fff8eb",
    mid: "#ffb347",
    outer: "#e07a22",
    rim: "#fdba74",
    halo: "rgba(224, 122, 34, 0.56)",
    spike: "#fed7aa",
  },
  {
    id: "G",
    core: "#ffffff",
    mid: "#ffe58f",
    outer: "#eab308",
    rim: "#fef08a",
    halo: "rgba(234, 179, 8, 0.54)",
    spike: "#fef9c3",
  },
  {
    id: "A",
    core: "#ffffff",
    mid: "#dff4ff",
    outer: "#7dd3fc",
    rim: "#bae6fd",
    halo: "rgba(125, 211, 252, 0.6)",
    spike: "#e0f2fe",
  },
  {
    id: "O",
    core: "#ffffff",
    mid: "#bfdbfe",
    outer: "#93c5fd",
    rim: "#dbeafe",
    halo: "rgba(147, 197, 253, 0.72)",
    spike: "#eff6ff",
  },
];

const CLASSIC_PROFILE: SpectralProfile = {
  id: "classic",
  core: "#fffbeb",
  mid: "#fcd34d",
  outer: "#f59e0b",
  rim: "#fde68a",
  halo: "rgba(251, 191, 36, 0.56)",
  spike: "#fef3c7",
};

const STAR_PATH =
  "M12 2.25l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.14l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z";

const SIZE_ICON_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

const SIZE_GAP_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "gap-1",
  md: "gap-1.5",
  lg: "gap-2",
};

function getSpectralProfile(index: number, max: number, spectralScale: boolean): SpectralProfile {
  if (!spectralScale) return CLASSIC_PROFILE;
  const t = max <= 1 ? 1 : index / (max - 1);
  const bucket = Math.min(
    SPECTRAL_SCALE.length - 1,
    Math.max(0, Math.round(t * (SPECTRAL_SCALE.length - 1))),
  );
  return SPECTRAL_SCALE[bucket];
}

function formatApparentMagnitude(displayValue: number): string {
  const raw = 4.5 - 1.2 * displayValue;
  const normalized = Math.abs(raw) < 0.05 ? 0 : raw;
  const sign = normalized > 0 ? "+" : "";
  return `m ${sign}${normalized.toFixed(1)}`;
}

function clampValue(val: number, max: number, allowHalf: boolean): number {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, val));
  return allowHalf ? Math.round(clamped * 2) / 2 : Math.round(clamped);
}

export function MagnitudeRating({
  value: controlledValue,
  defaultValue = 0,
  onValueChange,
  max = 5,
  allowHalf = false,
  readOnly = false,
  disabled = false,
  size = "md",
  labels,
  showValue = false,
  label = "星等评分",
  spectralScale = true,
  showDiffractionSpikes = true,
  showApparentMagnitude = false,
  className,
}: MagnitudeRatingProps) {
  const { isReduced, isVivid } = useStarMotion();
  const uid = useId().replace(/:/g, "");
  const safeMax = Math.max(1, Math.round(max));
  const step = allowHalf ? 0.5 : 1;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<number>(() =>
    clampValue(defaultValue, safeMax, allowHalf),
  );
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const [burst, setBurst] = useState<{ key: number; index: number } | null>(null);
  const burstKeyRef = useRef(0);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const currentValue = clampValue(
    isControlled ? controlledValue : uncontrolledValue,
    safeMax,
    allowHalf,
  );
  const interactive = !readOnly && !disabled;
  const displayValue = interactive && hoverValue !== null ? hoverValue : currentValue;

  const commitValue = useCallback(
    (next: number) => {
      if (!interactive) return;
      const normalized = clampValue(next, safeMax, allowHalf);
      if (!isControlled) {
        setUncontrolledValue(normalized);
      }
      onValueChange?.(normalized);

      if (!isReduced && normalized > 0 && normalized >= currentValue) {
        const targetIndex = Math.max(0, Math.min(safeMax - 1, Math.ceil(normalized) - 1));
        burstKeyRef.current += 1;
        const nextKey = burstKeyRef.current;
        if (burstTimerRef.current !== null) {
          window.clearTimeout(burstTimerRef.current);
        }
        setBurst({ key: nextKey, index: targetIndex });
        burstTimerRef.current = window.setTimeout(() => {
          setBurst((prev) => (prev && prev.key === nextKey ? null : prev));
          burstTimerRef.current = null;
        }, 460);
      }
    },
    [allowHalf, currentValue, interactive, isControlled, isReduced, onValueChange, safeMax],
  );

  const resolvePointerValue = useCallback(
    (event: React.PointerEvent<HTMLSpanElement> | React.MouseEvent<HTMLSpanElement>, index: number) => {
      if (!allowHalf) return index + 1;
      const rect = event.currentTarget.getBoundingClientRect();
      const offsetX = event.clientX - rect.left;
      return offsetX <= rect.width / 2 ? index + 0.5 : index + 1;
    },
    [allowHalf],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;
      let next: number | null = null;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowUp":
          next = currentValue + step;
          break;
        case "ArrowLeft":
        case "ArrowDown":
          next = currentValue - step;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = safeMax;
          break;
        default:
          return;
      }
      event.preventDefault();
      commitValue(next);
    },
    [commitValue, currentValue, interactive, safeMax, step],
  );

  const labelIndex = Math.ceil(displayValue) - 1;
  const activeLabel =
    labels && labelIndex >= 0 && labelIndex < labels.length ? labels[labelIndex] : undefined;

  const ariaValueIndex = Math.ceil(currentValue) - 1;
  const ariaLabelText =
    labels && ariaValueIndex >= 0 && ariaValueIndex < labels.length
      ? labels[ariaValueIndex]
      : undefined;
  const valueText = ariaLabelText
    ? `${currentValue} / ${safeMax}，${ariaLabelText}`
    : `${currentValue} / ${safeMax} 星等`;

  const stars = Array.from({ length: safeMax }, (_, i) => i);

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={currentValue}
        aria-valuetext={valueText}
        aria-readonly={readOnly || undefined}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={handleKeyDown}
        onPointerLeave={() => {
          if (interactive) setHoverValue(null);
        }}
        className={cn(
          "inline-flex items-center rounded-[var(--star-radius-control)] py-1 pr-1 outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
          SIZE_GAP_CLASSES[size],
          interactive ? "cursor-pointer" : "cursor-default",
          disabled && "opacity-45",
        )}
      >
        {stars.map((index) => {
          const fillRatio =
            displayValue >= index + 1
              ? 1
              : allowHalf && displayValue >= index + 0.5
                ? 0.5
                : 0;
          const isLit = fillRatio > 0;
          const isPreviewed = interactive && hoverValue !== null && fillRatio > 0;
          const profile = getSpectralProfile(index, safeMax, spectralScale);
          const intensity = safeMax <= 1 ? 1 : (index + 1) / safeMax;
          const gradId = `${uid}-star-${index}-grad`;
          const haloId = `${uid}-star-${index}-halo`;
          const spikeReach = 8.5 + intensity * 6.5;
          const spikeOpacity = (0.34 + intensity * 0.52) * (isVivid ? 1.1 : 1) * (fillRatio === 0.5 ? 0.55 : 1);

          return (
            <span
              key={index}
              aria-hidden="true"
              data-spectral-class={profile.id}
              onPointerMove={(e) => {
                if (!interactive) return;
                setHoverValue(resolvePointerValue(e, index));
              }}
              onClick={(e) => {
                if (!interactive) return;
                commitValue(resolvePointerValue(e, index));
              }}
              className={cn(
                "relative inline-flex shrink-0 items-center justify-center",
                SIZE_ICON_CLASSES[size],
                !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
                isPreviewed && !isReduced && "scale-110",
              )}
            >
              {/* One-shot flare burst on commit */}
              {!isReduced && burst && burst.index === index ? (
                <span
                  key={burst.key}
                  aria-hidden="true"
                  onAnimationEnd={() => {
                    const endedKey = burst.key;
                    if (burstTimerRef.current !== null) {
                      window.clearTimeout(burstTimerRef.current);
                      burstTimerRef.current = null;
                    }
                    setBurst((prev) => (prev && prev.key === endedKey ? null : prev));
                  }}
                  className="star-flare-burst pointer-events-none absolute -inset-2 rounded-full forced-colors:hidden"
                  style={{
                    border: `1.5px solid ${profile.spike}`,
                    background: `radial-gradient(circle, color-mix(in oklab, ${profile.spike} 45%, transparent) 0%, ${profile.halo} 42%, transparent 72%)`,
                  }}
                />
              ) : null}

              {/* Airy disk halo */}
              {isLit ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-full forced-colors:hidden"
                  style={{
                    background: `radial-gradient(circle, ${profile.halo} 0%, transparent 72%)`,
                    opacity: Math.min(1, (0.42 + intensity * 0.45) * (isVivid ? 1.15 : 0.92) * (fillRatio === 0.5 ? 0.65 : 1)),
                    transform: isPreviewed && !isReduced ? "scale(1.12)" : "scale(1)",
                    transition: isReduced ? undefined : "transform 150ms var(--star-ease), opacity 150ms var(--star-ease)",
                  }}
                />
              ) : null}

              {/* JWST / Hubble 4-point diffraction spikes */}
              {isLit && showDiffractionSpikes ? (
                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox="-6 -6 36 36"
                  className="pointer-events-none absolute -inset-1 h-[calc(100%+0.5rem)] w-[calc(100%+0.5rem)] overflow-visible forced-colors:hidden"
                  style={{
                    opacity: Math.min(1, spikeOpacity),
                  }}
                >
                  <path
                    d={`M12 ${12 - spikeReach} L12.7 11.3 L${12 + spikeReach} 12 L12.7 12.7 L12 ${12 + spikeReach} L11.3 12.7 L${12 - spikeReach} 12 L11.3 11.3 Z`}
                    fill={profile.spike}
                  />
                </svg>
              ) : null}

              {/* Base faint optical socket */}
              <svg
                aria-hidden="true"
                focusable="false"
                viewBox="0 0 24 24"
                className={cn(
                  "h-full w-full text-[var(--star-border-strong)] forced-colors:text-[CanvasText]",
                  SIZE_ICON_CLASSES[size],
                )}
              >
                <path
                  d={STAR_PATH}
                  fill="color-mix(in oklab, var(--star-surface-elevated) 75%, transparent)"
                  stroke="currentColor"
                  strokeWidth={1.35}
                  strokeLinejoin="round"
                  className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
                />
              </svg>

              {/* fillRatio-clipped spectral photosphere */}
              {isLit ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${fillRatio * 100}%` }}
                >
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    viewBox="0 0 24 24"
                    className={cn("block", SIZE_ICON_CLASSES[size])}
                  >
                    <defs>
                      <radialGradient id={gradId} cx="50%" cy="46%" r="58%">
                        <stop offset="0%" stopColor={profile.core} />
                        <stop offset="44%" stopColor={profile.mid} />
                        <stop offset="100%" stopColor={profile.outer} />
                      </radialGradient>
                      <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor={profile.core} stopOpacity="0.95" />
                        <stop offset="100%" stopColor={profile.outer} stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <circle
                      cx="12"
                      cy="12"
                      r={4.2 + intensity * 2.2}
                      fill={`url(#${haloId})`}
                      className="forced-colors:hidden"
                    />
                    <path
                      d={STAR_PATH}
                      fill={`url(#${gradId})`}
                      stroke={profile.rim}
                      strokeWidth={0.95}
                      strokeLinejoin="round"
                      className="forced-colors:fill-[Highlight] forced-colors:stroke-[Highlight]"
                    />
                    <circle
                      cx="12"
                      cy="11.6"
                      r={1.65 + intensity * 0.75}
                      fill={profile.core}
                      className="forced-colors:hidden"
                    />
                  </svg>
                </span>
              ) : null}
            </span>
          );
        })}
      </div>

      {showValue || showApparentMagnitude || activeLabel ? (
        <span className="inline-flex items-baseline gap-1.5 text-[12px] whitespace-nowrap">
          {showValue ? (
            <span className="font-star-mono text-[var(--star-text)]">
              {Number.isInteger(displayValue) ? displayValue : displayValue.toFixed(1)}
              <span className="text-[var(--star-text-faint)]">/{safeMax}</span>
            </span>
          ) : null}
          {showApparentMagnitude ? (
            <span className="font-star-mono text-[var(--star-text-muted)]">
              {formatApparentMagnitude(displayValue)}
            </span>
          ) : null}
          {activeLabel ? (
            <span className="text-[var(--star-text-muted)]">{activeLabel}</span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
