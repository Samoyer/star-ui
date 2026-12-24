import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface LaunchCodeInputProps {
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onComplete?: (code: string) => void;
  type?: "numeric" | "alphanumeric";
  mask?: boolean;
  separatorAt?: number;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  autoFocus?: boolean;
  showConstellationChain?: boolean;
  className?: string;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function sanitizeCode(raw: string, type: "numeric" | "alphanumeric", maxLength: number): string {
  const cleaned =
    type === "numeric"
      ? raw.replace(/\D+/g, "")
      : raw.replace(/[^a-zA-Z0-9]+/g, "").toUpperCase();
  return cleaned.slice(0, maxLength);
}

export function LaunchCodeInput({
  length = 6,
  value,
  defaultValue = "",
  onChange,
  onComplete,
  type = "numeric",
  mask = false,
  separatorAt,
  label,
  helperText,
  error,
  disabled,
  id,
  name,
  autoFocus = false,
  showConstellationChain = true,
  className,
}: LaunchCodeInputProps) {
  const autoId = useId();
  const field = useStarField();
  const { isReduced } = useStarMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const slotsRowRef = useRef<HTMLDivElement>(null);

  const slotCount = Math.max(1, length);
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(() =>
    sanitizeCode(defaultValue, type, slotCount),
  );
  const currentValue = isControlled ? sanitizeCode(value, type, slotCount) : internalValue;

  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [scanRunId, setScanRunId] = useState(0);
  const [shakeRunId, setShakeRunId] = useState(0);
  const [chainGeom, setChainGeom] = useState<{ width: number; centers: number[] } | null>(null);

  const inputId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined;
  const mergedDescribedBy = Array.from(
    new Set(
      [ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");

  const isInvalid = Boolean(error || field?.invalid);
  const resolvedDisabled = disabled ?? field?.disabled ?? false;

  const prevInvalidRef = useRef(isInvalid);
  const lastCompletedRef = useRef<string>(currentValue.length === slotCount ? currentValue : "");

  useEffect(() => {
    if (isInvalid && !prevInvalidRef.current && !isReduced) {
      setShakeRunId((prev) => prev + 1);
    } else if (!isInvalid && prevInvalidRef.current) {
      setShakeRunId(0);
    }
    prevInvalidRef.current = isInvalid;
  }, [isInvalid, isReduced]);

  const syncActiveIndex = (el: HTMLInputElement | null) => {
    if (!el) return;
    const rawPos = el.selectionStart ?? el.value.length;
    const clamped = Math.min(Math.max(rawPos, 0), slotCount - 1);
    setActiveIndex(clamped);
  };

  const applyCode = (raw: string) => {
    const next = sanitizeCode(raw, type, slotCount);
    const prev = currentValue;

    if (!isControlled) {
      setInternalValue(next);
    }

    if (next !== prev) {
      onChange?.(next);
    }

    if (next.length === slotCount) {
      if (next !== lastCompletedRef.current) {
        lastCompletedRef.current = next;
        if (!isReduced) {
          setScanRunId((run) => run + 1);
        }
        onComplete?.(next);
      }
    } else {
      lastCompletedRef.current = "";
    }

    const nextCaret = Math.min(next.length, slotCount - 1);
    setActiveIndex(nextCaret);
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    if (resolvedDisabled) return;
    const pastedText = event.clipboardData.getData("text");
    if (!pastedText) return;
    event.preventDefault();
    applyCode(pastedText);
  };

  const hasSeparator =
    separatorAt !== undefined && separatorAt > 0 && separatorAt < slotCount;

  // Timeout cleanup fallbacks so scanRunId/shakeRunId always clear cleanly in reduced/jsdom
  useEffect(() => {
    if (scanRunId === 0 || typeof window === "undefined") return;
    const timer = window.setTimeout(() => setScanRunId(0), 760);
    return () => window.clearTimeout(timer);
  }, [scanRunId]);

  useEffect(() => {
    if (shakeRunId === 0 || typeof window === "undefined") return;
    const timer = window.setTimeout(() => setShakeRunId(0), 420);
    return () => window.clearTimeout(timer);
  }, [shakeRunId]);

  const fallbackGeom = useMemo(() => {
    const slotW = 44;
    const gap = 8;
    const sepExtra = 10 + gap;
    const centers: number[] = [];
    let cursor = 0;
    for (let i = 0; i < slotCount; i += 1) {
      centers.push(cursor + slotW / 2);
      cursor += slotW + gap;
      if (hasSeparator && i === separatorAt! - 1) {
        cursor += sepExtra;
      }
    }
    return { width: Math.max(slotW, cursor - gap), centers };
  }, [hasSeparator, separatorAt, slotCount]);

  useIsomorphicLayoutEffect(() => {
    if (!showConstellationChain || typeof window === "undefined") return;
    const row = slotsRowRef.current;
    if (!row) return;

    const measure = () => {
      const rowRect = row.getBoundingClientRect();
      if (rowRect.width === 0) return;
      const nodes = row.querySelectorAll<HTMLElement>("[data-slot-index]");
      if (nodes.length === 0) return;
      const centers: number[] = [];
      nodes.forEach((node) => {
        const nr = node.getBoundingClientRect();
        centers.push(nr.left - rowRect.left + nr.width / 2);
      });
      setChainGeom((prev) => {
        if (
          prev &&
          Math.abs(prev.width - rowRect.width) < 0.5 &&
          prev.centers.length === centers.length &&
          prev.centers.every((c, idx) => Math.abs(c - centers[idx]) < 0.5)
        ) {
          return prev;
        }
        return { width: rowRect.width, centers };
      });
    };

    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(row);
    }
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [hasSeparator, separatorAt, showConstellationChain, slotCount]);

  const resolvedChain = chainGeom ?? fallbackGeom;
  const isChainPulsing = scanRunId > 0 && !isReduced;

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--star-text)]">
          {label}
        </label>
      ) : null}

      <div className="inline-flex w-fit max-w-full flex-col gap-1">
        {showConstellationChain ? (
          <svg
            aria-hidden="true"
            data-constellation-chain="true"
            width={resolvedChain.width}
            height={14}
            viewBox={`0 0 ${resolvedChain.width} 14`}
            className="block h-[14px] max-w-full overflow-visible forced-colors:hidden"
          >
            {/* Connecting edges between consecutive slot star nodes */}
            {resolvedChain.centers.slice(0, -1).map((cx, idx) => {
              const nextCx = resolvedChain.centers[idx + 1];
              const bothFilled =
                (currentValue[idx]?.length ?? 0) > 0 &&
                (currentValue[idx + 1]?.length ?? 0) > 0;
              return (
                <line
                  key={`edge-${idx}`}
                  x1={cx}
                  y1={7}
                  x2={nextCx}
                  y2={7}
                  stroke={
                    bothFilled
                      ? isInvalid
                        ? "var(--star-danger)"
                        : isChainPulsing
                          ? "var(--star-spark)"
                          : "var(--star-accent)"
                      : "var(--star-hairline-strong)"
                  }
                  strokeWidth={bothFilled ? (isChainPulsing ? 1.5 : 1.15) : 1}
                  strokeDasharray={bothFilled ? undefined : "2.5 2.5"}
                  opacity={bothFilled ? (isChainPulsing ? 1 : 0.85) : 0.55}
                />
              );
            })}

            {/* Star nodes centered above each slot */}
            {resolvedChain.centers.map((cx, idx) => {
              const isFilled = (currentValue[idx]?.length ?? 0) > 0;
              const isSlotActive = isFocused && activeIndex === idx;
              const nodeColor = isInvalid
                ? "var(--star-danger)"
                : isChainPulsing
                  ? "var(--star-spark)"
                  : "var(--star-accent)";

              return (
                <g key={`node-${idx}`} transform={`translate(${cx} 7)`}>
                  {isFilled ? (
                    <motion.g
                      key={`star-${idx}-${isChainPulsing ? scanRunId : "idle"}`}
                      initial={isChainPulsing ? { scale: 1, opacity: 0.9 } : false}
                      animate={
                        isChainPulsing
                          ? { scale: [1, 1.4, 1], opacity: [0.9, 1, 0.9] }
                          : { scale: 1, opacity: 1 }
                      }
                      transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <circle
                        r={isChainPulsing ? 5.5 : 4}
                        fill={isInvalid ? "var(--star-danger)" : "var(--star-accent)"}
                        opacity={isChainPulsing ? 0.42 : 0.22}
                      />
                      <path
                        d="M0 -4.2 L1.1 -1.1 L4.2 0 L1.1 1.1 L0 4.2 L-1.1 1.1 L-4.2 0 L-1.1 -1.1 Z"
                        fill={nodeColor}
                      />
                    </motion.g>
                  ) : (
                    <circle
                      r="2.4"
                      fill="var(--star-bg)"
                      stroke={
                        isSlotActive
                          ? "var(--star-accent)"
                          : "var(--star-border-strong)"
                      }
                      strokeWidth="1"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        ) : null}

        <div
          className={cn(
            "relative inline-flex w-fit max-w-full items-center gap-2 rounded-[var(--star-radius-control)]",
            isFocused && "forced-colors:outline-2 forced-colors:outline-offset-2 forced-colors:outline-[Highlight]",
            shakeRunId > 0 && !isReduced && "star-otp-shake",
          )}
          onAnimationEnd={(event) => {
            if (event.currentTarget === event.target && shakeRunId > 0) {
              setShakeRunId(0);
            }
          }}
        >
        {/* Single real <input> transparently overlaid over visual slots */}
        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type="text"
          inputMode={type === "numeric" ? "numeric" : "text"}
          autoComplete="one-time-code"
          pattern={type === "numeric" ? "[0-9]*" : undefined}
          maxLength={slotCount}
          value={currentValue}
          disabled={resolvedDisabled}
          autoFocus={autoFocus}
          aria-invalid={isInvalid ? true : undefined}
          aria-describedby={mergedDescribedBy || undefined}
          onChange={(event) => applyCode(event.target.value)}
          onPaste={handlePaste}
          onFocus={(event) => {
            setIsFocused(true);
            syncActiveIndex(event.currentTarget);
          }}
          onBlur={() => {
            setIsFocused(false);
            setActiveIndex(-1);
          }}
          onSelect={(event) => syncActiveIndex(event.currentTarget)}
          onKeyUp={(event) => syncActiveIndex(event.currentTarget)}
          onClick={(event) => syncActiveIndex(event.currentTarget)}
          className={cn(
            "absolute inset-0 z-10 h-full w-full cursor-text bg-transparent text-transparent opacity-0 caret-transparent",
            "focus:outline-none disabled:cursor-not-allowed",
          )}
        />

        {/* Visual slot boxes */}
        <div
          ref={slotsRowRef}
          aria-hidden="true"
          className="relative flex items-center gap-2"
        >
          {Array.from({ length: slotCount }).map((_, idx) => {
            const char = currentValue[idx] ?? "";
            const isSlotActive = isFocused && activeIndex === idx;
            const isFilled = char.length > 0;
            const showCaret = isSlotActive && !isFilled && !resolvedDisabled;

            return (
              <React.Fragment key={idx}>
                <div
                  data-slot-index={idx}
                  data-active={isSlotActive ? "true" : undefined}
                  data-filled={isFilled ? "true" : undefined}
                  className={cn(
                    "font-star-mono relative flex h-12 w-10 items-center justify-center rounded-[var(--star-radius-control)] border text-lg font-medium select-none sm:h-13 sm:w-11",
                    "bg-[var(--star-surface)] text-[var(--star-text)] backdrop-blur-md",
                    "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--star-ease)]",
                    resolvedDisabled && "opacity-55",
                    isInvalid
                      ? "border-[color-mix(in_oklab,var(--star-danger)_76%,transparent)]"
                      : isSlotActive
                        ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_20px_-8px_var(--star-accent)]"
                        : isFilled
                          ? "border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-accent)_6%,var(--star-surface))]"
                          : "border-[var(--star-border)]",
                    isInvalid &&
                      isSlotActive &&
                      "shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_24%,transparent)]",
                    "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
                    isSlotActive && "forced-colors:border-[Highlight] forced-colors:border-2",
                  )}
                >
                  {isFilled ? (
                    mask ? (
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--star-text)]" />
                    ) : (
                      <span>{char}</span>
                    )
                  ) : showCaret ? (
                    <span
                      className={cn(
                        "h-5 w-[1.5px] rounded-full bg-[var(--star-accent)]",
                        !isReduced && "animate-pulse",
                      )}
                    />
                  ) : null}
                </div>

                {hasSeparator && idx === separatorAt - 1 ? (
                  <span
                    aria-hidden="true"
                    className="h-[1.5px] w-2.5 rounded-full bg-[var(--star-border-strong)]"
                  />
                ) : null}
              </React.Fragment>
            );
          })}

          {/* Single-shot spectral scan sweep upon reaching full code length */}
          {scanRunId > 0 && !isReduced ? (
            <div
              key={`scan-${scanRunId}`}
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[var(--star-radius-control)]"
            >
              <div
                onAnimationEnd={() => setScanRunId(0)}
                style={{
                  animationIterationCount: 1,
                  animationDuration: "720ms",
                  animationFillMode: "forwards",
                }}
                className="star-otp-scan h-full w-full"
              />
            </div>
          ) : null}
          </div>
        </div>
      </div>

      {error ? (
        <p
          id={ownDescId}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] text-[var(--star-danger)]"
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
