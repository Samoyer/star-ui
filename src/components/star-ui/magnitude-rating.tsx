import React, { useCallback, useState } from "react";
import { Star } from "lucide-react";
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
  className?: string;
}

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
  className,
}: MagnitudeRatingProps) {
  const { isReduced, isVivid } = useStarMotion();
  const safeMax = Math.max(1, Math.round(max));
  const step = allowHalf ? 0.5 : 1;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<number>(() =>
    clampValue(defaultValue, safeMax, allowHalf),
  );
  const [hoverValue, setHoverValue] = useState<number | null>(null);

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
    },
    [allowHalf, interactive, isControlled, onValueChange, safeMax],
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

          return (
            <span
              key={index}
              aria-hidden="true"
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
              {/* Base hollow star */}
              <Star
                className={cn(
                  "h-full w-full text-[var(--star-border-strong)] forced-colors:text-[CanvasText]",
                  SIZE_ICON_CLASSES[size],
                )}
                strokeWidth={1.6}
              />

              {/* Clipped glowing filled star */}
              {isLit ? (
                <span
                  className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${fillRatio * 100}%` }}
                >
                  <Star
                    className={cn(
                      "fill-[var(--star-warning)] text-[var(--star-warning)] forced-colors:fill-[Highlight] forced-colors:text-[Highlight]",
                      SIZE_ICON_CLASSES[size],
                    )}
                    strokeWidth={1.6}
                    style={{
                      filter: isVivid
                        ? "drop-shadow(0 0 8px color-mix(in oklab, var(--star-warning) 80%, transparent))"
                        : "drop-shadow(0 0 5px color-mix(in oklab, var(--star-warning) 55%, transparent))",
                    }}
                  />
                </span>
              ) : null}
            </span>
          );
        })}
      </div>

      {showValue || activeLabel ? (
        <span className="inline-flex items-baseline gap-1.5 text-[12px] whitespace-nowrap">
          {showValue ? (
            <span className="font-star-mono text-[var(--star-text)]">
              {Number.isInteger(displayValue) ? displayValue : displayValue.toFixed(1)}
              <span className="text-[var(--star-text-faint)]">/{safeMax}</span>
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
