import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface OdometerEpochProps {
  value: number;
  durationMs?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: string;
  trigger?: "mount" | "inView";
  className?: string;
}

function formatEpochNumber(
  raw: number,
  decimals: number,
  prefix: string,
  suffix: string,
  separator: string,
): string {
  const safe = Number.isFinite(raw) ? raw : 0;
  const clampedDecimals = Math.max(0, Math.floor(decimals));
  const isNegative = safe < 0;
  const fixed = Math.abs(safe).toFixed(clampedDecimals);
  const [intPart, fracPart] = fixed.split(".");
  const grouped = separator
    ? (intPart ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, separator)
    : (intPart ?? "0");
  const sign = isNegative ? "-" : "";
  const fraction = fracPart !== undefined ? `.${fracPart}` : "";
  return `${prefix}${sign}${grouped}${fraction}${suffix}`;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function OdometerEpoch({
  value,
  durationMs = 900,
  decimals = 0,
  prefix = "",
  suffix = "",
  separator = ",",
  trigger = "mount",
  className,
}: OdometerEpochProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [displayValue, setDisplayValue] = useState<number>(() => (isReduced ? value : 0));
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [inView, setInView] = useState<boolean>(() => trigger !== "inView");

  const nodeRef = useRef<HTMLSpanElement | null>(null);
  const displayValueRef = useRef<number>(isReduced ? value : 0);
  const rafRef = useRef<number | null>(null);

  const cancelFrame = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (trigger !== "inView") {
      setInView(true);
      return;
    }
    if (isReduced) {
      setInView(true);
      return;
    }
    const el = nodeRef.current;
    if (!el || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [trigger, isReduced]);

  useEffect(() => {
    cancelFrame();

    const target = Number.isFinite(value) ? value : 0;

    if (isReduced || durationMs <= 0) {
      displayValueRef.current = target;
      setDisplayValue(target);
      setIsRolling(false);
      return;
    }

    if (!inView) {
      return;
    }

    const from = displayValueRef.current;
    if (from === target) {
      setIsRolling(false);
      return;
    }

    const startTime = performance.now();
    const duration = Math.max(16, durationMs);
    setIsRolling(true);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / duration));
      const eased = easeOutCubic(progress);
      const next = from + (target - from) * eased;

      displayValueRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        displayValueRef.current = target;
        setDisplayValue(target);
        setIsRolling(false);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return cancelFrame;
  }, [value, durationMs, inView, isReduced, cancelFrame]);

  const currentFormatted = formatEpochNumber(displayValue, decimals, prefix, suffix, separator);
  const finalFormatted = formatEpochNumber(value, decimals, prefix, suffix, separator);

  return (
    <span
      ref={nodeRef}
      aria-label={finalFormatted}
      className={cn(
        "font-star-mono tabular-nums transition-colors duration-200",
        isRolling &&
          isVivid &&
          "text-[var(--star-spark)] [text-shadow:0_0_12px_color-mix(in_oklab,var(--star-accent)_45%,transparent)] forced-colors:text-[CanvasText] forced-colors:[text-shadow:none]",
        className,
      )}
    >
      <span aria-hidden="true">{isReduced ? finalFormatted : currentFormatted}</span>
    </span>
  );
}

export interface EpochCountdownProps {
  targetDate: Date | number | string;
  labels?: {
    days?: string;
    hours?: string;
    minutes?: string;
    seconds?: string;
  };
  onComplete?: () => void;
  compact?: boolean;
  className?: string;
}

interface RemainingParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  remainingMs: number;
}

function toTimestamp(targetDate: Date | number | string): number {
  if (targetDate instanceof Date) return targetDate.getTime();
  if (typeof targetDate === "number") return targetDate;
  return new Date(targetDate).getTime();
}

function getRemaining(targetMs: number): RemainingParts {
  if (!Number.isFinite(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, remainingMs: 0 };
  }
  const diff = Math.max(0, targetMs - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, remainingMs: diff };
}

function pad2(num: number): string {
  return String(num).padStart(2, "0");
}

export function EpochCountdown({
  targetDate,
  labels,
  onComplete,
  compact = false,
  className,
}: EpochCountdownProps) {
  const targetMs = useMemo(() => toTimestamp(targetDate), [targetDate]);
  const [remaining, setRemaining] = useState<RemainingParts>(() => getRemaining(targetMs));

  const onCompleteRef = useRef<(() => void) | undefined>(onComplete);
  const completedForRef = useRef<number | null>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const initial = getRemaining(targetMs);
    setRemaining(initial);

    if (initial.remainingMs <= 0) {
      if (completedForRef.current !== targetMs) {
        completedForRef.current = targetMs;
        onCompleteRef.current?.();
      }
      return;
    }

    const intervalId = window.setInterval(() => {
      const next = getRemaining(targetMs);
      setRemaining(next);
      if (next.remainingMs <= 0) {
        window.clearInterval(intervalId);
        if (completedForRef.current !== targetMs) {
          completedForRef.current = targetMs;
          onCompleteRef.current?.();
        }
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [targetMs]);

  const segments = [
    { key: "days", value: pad2(remaining.days), label: labels?.days ?? (compact ? "D" : "DAYS") },
    { key: "hours", value: pad2(remaining.hours), label: labels?.hours ?? (compact ? "H" : "HRS") },
    { key: "minutes", value: pad2(remaining.minutes), label: labels?.minutes ?? (compact ? "M" : "MIN") },
    { key: "seconds", value: pad2(remaining.seconds), label: labels?.seconds ?? (compact ? "S" : "SEC") },
  ];

  const ariaLabel = `${segments[0].value}:${segments[1].value}:${segments[2].value}:${segments[3].value}`;

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center font-star-mono tabular-nums",
        compact ? "gap-1 text-xs" : "gap-2 text-lg",
        className,
      )}
    >
      {segments.map((seg, idx) => (
        <Fragment key={seg.key}>
          <div
            className={cn(
              "flex flex-col items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[var(--star-surface)] text-[var(--star-text)] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
              compact ? "min-w-[2.45rem] flex-row gap-0.5 px-1.5 py-1" : "min-w-[3.4rem] px-2.5 py-2",
            )}
          >
            <span className={cn("font-semibold leading-none tracking-tight", compact ? "text-xs" : "text-xl")}>
              {seg.value}
            </span>
            <span
              className={cn(
                "text-[var(--star-text-faint)] leading-none tracking-widest uppercase forced-colors:text-[CanvasText]",
                compact ? "text-[10px]" : "mt-1 text-[10px]",
              )}
            >
              {seg.label}
            </span>
          </div>
          {idx < segments.length - 1 && (
            <span
              aria-hidden="true"
              className={cn(
                "select-none text-[var(--star-text-muted)] forced-colors:text-[CanvasText]",
                compact ? "mx-0.5 text-xs" : "mx-1 text-base",
              )}
            >
              :
            </span>
          )}
        </Fragment>
      ))}
    </div>
  );
}
