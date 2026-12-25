import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface VernierNumberInputProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  shiftStep?: number;
  precision?: number;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  scrubbable?: boolean;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  placeholder?: string;
  className?: string;
  ref?: React.Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

function inferPrecision(step: number): number {
  if (!Number.isFinite(step) || step === 0) return 0;
  const text = String(step).toLowerCase();
  if (text.includes("e-")) {
    const exp = Number(text.split("e-")[1]);
    return Number.isFinite(exp) ? exp : 0;
  }
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

function clampAndRound(
  raw: number,
  min: number | undefined,
  max: number | undefined,
  precision: number,
): number {
  let next = raw;
  if (min !== undefined && next < min) next = min;
  if (max !== undefined && next > max) next = max;
  if (precision >= 0) {
    const factor = 10 ** precision;
    next = Math.round(next * factor) / factor;
  }
  return Object.is(next, -0) ? 0 : next;
}

function formatNumber(val: number | undefined, precision: number): string {
  if (val === undefined || !Number.isFinite(val)) return "";
  return precision > 0 ? val.toFixed(precision) : String(val);
}

export function VernierNumberInput({
  value: controlledValue,
  defaultValue,
  onValueChange,
  min,
  max,
  step = 1,
  shiftStep,
  precision,
  prefix,
  suffix,
  scrubbable = true,
  label,
  helperText,
  error,
  disabled,
  required,
  id,
  name,
  placeholder,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: VernierNumberInputProps) {
  const autoId = useId();
  const field = useStarField();
  const { isReduced } = useStarMotion();
  const effectiveShiftStep = shiftStep ?? step * 10;
  const effectivePrecision = precision !== undefined ? Math.max(0, Math.floor(precision)) : inferPrecision(step);

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<number | undefined>(() =>
    defaultValue !== undefined ? clampAndRound(defaultValue, min, max, effectivePrecision) : undefined,
  );
  const currentValue = isControlled ? controlledValue : uncontrolledValue;
  const [draft, setDraft] = useState<string>(() => formatNumber(currentValue, effectivePrecision));
  const [isFocused, setIsFocused] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [stepPulseKey, setStepPulseKey] = useState(0);
  const [isStepPulsing, setIsStepPulsing] = useState(false);
  const stepPulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (stepPulseTimerRef.current !== null) {
        window.clearTimeout(stepPulseTimerRef.current);
      }
    };
  }, []);

  const scrubStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startValue: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startValue: 0,
  });

  useEffect(() => {
    if (!isFocused) {
      setDraft(formatNumber(currentValue, effectivePrecision));
    }
  }, [currentValue, effectivePrecision, isFocused]);

  const inputId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined;
  const mergedDescribedBy = Array.from(
    new Set(
      [ariaDescribedBy, ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");

  const isInvalid = ariaInvalid !== undefined ? ariaInvalid : error || field?.invalid ? true : undefined;
  const resolvedRequired = required ?? field?.required;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;

  const commitNumber = useCallback(
    (nextRaw: number) => {
      if (!Number.isFinite(nextRaw)) return;
      const clamped = clampAndRound(nextRaw, min, max, effectivePrecision);
      if (!isControlled) {
        setUncontrolledValue(clamped);
      }
      setDraft(formatNumber(clamped, effectivePrecision));
      onValueChange?.(clamped);
    },
    [effectivePrecision, isControlled, max, min, onValueChange],
  );

  const applyDelta = useCallback(
    (delta: number) => {
      if (resolvedDisabled) return;
      const base = currentValue !== undefined && Number.isFinite(currentValue)
        ? currentValue
        : min !== undefined
          ? min
          : 0;
      const next = clampAndRound(base + delta, min, max, effectivePrecision);
      commitNumber(base + delta);
      if (!isReduced && next !== currentValue) {
        setStepPulseKey((k) => k + 1);
        setIsStepPulsing(true);
        if (stepPulseTimerRef.current !== null) {
          window.clearTimeout(stepPulseTimerRef.current);
        }
        stepPulseTimerRef.current = window.setTimeout(() => {
          setIsStepPulsing(false);
          stepPulseTimerRef.current = null;
        }, 210);
      }
    },
    [commitNumber, currentValue, effectivePrecision, isReduced, max, min, resolvedDisabled],
  );

  const commitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraft(formatNumber(currentValue, effectivePrecision));
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) {
      commitNumber(parsed);
    } else {
      setDraft(formatNumber(currentValue, effectivePrecision));
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (resolvedDisabled) return;

    if (event.key === "ArrowUp") {
      event.preventDefault();
      applyDelta(event.shiftKey ? effectiveShiftStep : step);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      applyDelta(-(event.shiftKey ? effectiveShiftStep : step));
      return;
    }

    if (event.key === "Home" && min !== undefined) {
      event.preventDefault();
      commitNumber(min);
      return;
    }

    if (event.key === "End" && max !== undefined) {
      event.preventDefault();
      commitNumber(max);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      commitDraft();
    }
  };

  const canScrub = scrubbable && !resolvedDisabled;

  const handleScrubPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (!canScrub || event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget;
    if (typeof target.setPointerCapture === "function") {
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failures in synthetic environments
      }
    }
    scrubStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startValue:
        currentValue !== undefined && Number.isFinite(currentValue)
          ? currentValue
          : min !== undefined
            ? min
            : 0,
    };
    setIsScrubbing(true);
  };

  const handleScrubPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const state = scrubStateRef.current;
    if (!state.active || event.pointerId !== state.pointerId) return;
    const dx = event.clientX - state.startX;
    const multiplier = event.shiftKey ? effectiveShiftStep : step;
    const steps = Math.round(dx / 4);
    commitNumber(state.startValue + steps * multiplier);
  };

  const handleScrubPointerEnd = (event: React.PointerEvent<HTMLElement>) => {
    const state = scrubStateRef.current;
    if (!state.active || event.pointerId !== state.pointerId) return;
    state.active = false;
    setIsScrubbing(false);
    const target = event.currentTarget;
    if (typeof target.releasePointerCapture === "function") {
      try {
        target.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release failures
      }
    }
  };

  const atMin = min !== undefined && currentValue !== undefined && currentValue <= min;
  const atMax = max !== undefined && currentValue !== undefined && currentValue >= max;
  const tickOffsetPx =
    currentValue !== undefined && Number.isFinite(currentValue)
      ? -((currentValue / Math.max(0.001, step)) * 4) % 8
      : 0;

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[var(--star-text)]"
        >
          {label}
        </label>
      ) : null}

      <div
        className={cn(
          "group relative flex h-11 w-full items-stretch overflow-hidden rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] backdrop-blur-md",
          "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
          resolvedDisabled && "opacity-55",
          isInvalid
            ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-within:border-[var(--star-danger)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
            : isScrubbing
              ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]"
              : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-within:border-[var(--star-accent)] focus-within:bg-[var(--star-surface-elevated)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]",
          "forced-colors:border-[ButtonText]",
        )}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="减少"
          disabled={resolvedDisabled || atMin}
          onClick={() => applyDelta(-step)}
          className={cn(
            "inline-flex w-9 shrink-0 cursor-pointer items-center justify-center border-r border-[var(--star-hairline)] text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-accent)_10%,transparent)] hover:text-[var(--star-text)] disabled:cursor-not-allowed disabled:opacity-40",
            isReduced
              ? "transition-colors"
              : "transition-[color,background-color,transform] duration-150 active:scale-90 disabled:active:scale-100",
          )}
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <div className="relative flex min-w-0 flex-1 items-center gap-1.5 px-2.5">
          {prefix ? (
            <span
              title={canScrub ? "左右拖动以微调数值" : undefined}
              onPointerDown={handleScrubPointerDown}
              onPointerMove={handleScrubPointerMove}
              onPointerUp={handleScrubPointerEnd}
              onPointerCancel={handleScrubPointerEnd}
              className={cn(
                "font-star-mono shrink-0 text-[13px] text-[var(--star-text-muted)] select-none",
                canScrub && "cursor-ew-resize touch-none hover:text-[var(--star-accent)]",
                isScrubbing && "text-[var(--star-accent)]",
              )}
            >
              {prefix}
            </span>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            name={name}
            type="text"
            inputMode="decimal"
            role="spinbutton"
            autoComplete="off"
            value={draft}
            placeholder={placeholder}
            disabled={resolvedDisabled}
            required={resolvedRequired}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={currentValue !== undefined && Number.isFinite(currentValue) ? currentValue : undefined}
            aria-label={label ? undefined : ariaLabel}
            aria-invalid={isInvalid}
            aria-describedby={mergedDescribedBy || undefined}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              setIsFocused(false);
              commitDraft();
            }}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            className={cn(
              "font-star-mono min-w-0 flex-1 bg-transparent text-center text-sm text-[var(--star-text)] placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_75%,transparent)] focus:outline-none disabled:cursor-not-allowed",
              isStepPulsing && !isReduced && "star-step-pop",
            )}
          />
          {isStepPulsing && stepPulseKey > 0 && !isReduced ? (
            <span
              key={stepPulseKey}
              aria-hidden="true"
              className="star-step-pop pointer-events-none absolute inset-x-1.5 inset-y-1.5 rounded-[calc(var(--star-radius-control)-3px)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] forced-colors:hidden"
            />
          ) : null}

          {suffix ? (
            <span
              title={canScrub ? "左右拖动以微调数值" : undefined}
              onPointerDown={handleScrubPointerDown}
              onPointerMove={handleScrubPointerMove}
              onPointerUp={handleScrubPointerEnd}
              onPointerCancel={handleScrubPointerEnd}
              className={cn(
                "font-star-mono shrink-0 text-[13px] text-[var(--star-text-muted)] select-none",
                canScrub && "cursor-ew-resize touch-none hover:text-[var(--star-accent)]",
                isScrubbing && "text-[var(--star-accent)]",
              )}
            >
              {suffix}
            </span>
          ) : null}

          {/* Subtle bottom vernier tick ruler hairline (also draggable when scrubbable) */}
          <span
            aria-hidden="true"
            title={canScrub ? "左右拖动以微调数值" : undefined}
            onPointerDown={handleScrubPointerDown}
            onPointerMove={handleScrubPointerMove}
            onPointerUp={handleScrubPointerEnd}
            onPointerCancel={handleScrubPointerEnd}
            className={cn(
              "absolute inset-x-1 bottom-0 h-1.5 forced-colors:hidden",
              isReduced || isScrubbing
                ? "transition-opacity duration-200"
                : "transition-[opacity,background-position] duration-200 ease-[var(--star-ease)]",
              canScrub ? "cursor-ew-resize touch-none" : "pointer-events-none",
              isFocused || isScrubbing ? "opacity-90" : "opacity-35 group-hover:opacity-60",
            )}
            style={{
              backgroundImage:
                "repeating-linear-gradient(to right, currentColor 0px, currentColor 1px, transparent 1px, transparent 8px)",
              backgroundSize: "8px 4px",
              backgroundRepeat: "repeat-x",
              backgroundPositionX: `${tickOffsetPx}px`,
              backgroundPositionY: "bottom",
              color: isInvalid
                ? "var(--star-danger)"
                : isFocused || isScrubbing
                  ? "var(--star-accent)"
                  : "var(--star-text-faint)",
            }}
          />
        </div>

        <button
          type="button"
          tabIndex={-1}
          aria-label="增加"
          disabled={resolvedDisabled || atMax}
          onClick={() => applyDelta(step)}
          className={cn(
            "inline-flex w-9 shrink-0 cursor-pointer items-center justify-center border-l border-[var(--star-hairline)] text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-accent)_10%,transparent)] hover:text-[var(--star-text)] disabled:cursor-not-allowed disabled:opacity-40",
            isReduced
              ? "transition-colors"
              : "transition-[color,background-color,transform] duration-150 active:scale-90 disabled:active:scale-100",
          )}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {error ? (
        <p
          key={error}
          id={ownDescId}
          role="alert"
          className={cn(
            "flex items-center gap-1.5 text-[13px] text-[var(--star-danger)]",
            !isReduced && "star-alert-shake",
          )}
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={ownDescId} className="text-[13px] text-[var(--star-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
