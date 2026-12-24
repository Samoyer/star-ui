import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { AlertOctagon, AlertTriangle, Check, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

function useCanHoverFinePointer(): boolean {
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setCanHover(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setCanHover(event.matches);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return canHover;
}

export interface GravityMagnetProps {
  children: React.ReactNode;
  strength?: number;
  radius?: number;
  className?: string;
}

export function GravityMagnet({
  children,
  strength = 0.25,
  radius = 120,
  className,
}: GravityMagnetProps) {
  const { isReduced } = useStarMotion();
  const canHover = useCanHoverFinePointer();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const enabled = canHover && !isReduced;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 20, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 260, damping: 20, mass: 0.45 });

  useEffect(() => {
    if (!enabled) {
      rawX.set(0);
      rawY.set(0);
      return;
    }

    const handleMove = (event: PointerEvent) => {
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < radius && radius > 0) {
        const pull = (1 - dist / radius) * strength;
        rawX.set(dx * pull);
        rawY.set(dy * pull);
      } else {
        rawX.set(0);
        rawY.set(0);
      }
    };

    const handleReset = () => {
      rawX.set(0);
      rawY.set(0);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    document.addEventListener("pointerleave", handleReset);
    window.addEventListener("blur", handleReset);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerleave", handleReset);
      window.removeEventListener("blur", handleReset);
    };
  }, [enabled, radius, rawX, rawY, strength]);

  if (!enabled) {
    return <div className={cn("inline-flex", className)}>{children}</div>;
  }

  return (
    <motion.div
      ref={wrapperRef}
      style={{ x, y }}
      className={cn("inline-flex will-change-transform", className)}
    >
      {children}
    </motion.div>
  );
}

export interface IgnitionHoldButtonProps {
  children: React.ReactNode;
  holdDurationMs?: number;
  onIgnite: () => void;
  tone?: "accent" | "danger";
  disabled?: boolean;
  completedLabel?: string;
  className?: string;
}

export function IgnitionHoldButton({
  children,
  holdDurationMs = 1200,
  onIgnite,
  tone = "accent",
  disabled = false,
  completedLabel = "已点火",
  className,
}: IgnitionHoldButtonProps) {
  const { isReduced } = useStarMotion();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [completed, setCompleted] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const resetTimerRef = useRef<number | null>(null);
  const onIgniteRef = useRef(onIgnite);

  useEffect(() => {
    onIgniteRef.current = onIgnite;
  }, [onIgnite]);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const clearResetTimer = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopRaf();
      clearResetTimer();
    };
  }, [clearResetTimer, stopRaf]);

  const cancelHold = useCallback(() => {
    stopRaf();
    setHolding(false);
    setProgress(0);
  }, [stopRaf]);

  const startHold = useCallback(() => {
    if (disabled || holding || completed) return;
    stopRaf();
    clearResetTimer();
    setHolding(true);
    setProgress(0);
    startTimeRef.current = performance.now();

    const duration = Math.max(100, holdDurationMs);

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const next = Math.min(1, elapsed / duration);
      setProgress(next);

      if (next >= 1) {
        rafRef.current = null;
        setHolding(false);
        setCompleted(true);
        onIgniteRef.current();
        resetTimerRef.current = window.setTimeout(() => {
          setCompleted(false);
          setProgress(0);
          resetTimerRef.current = null;
        }, 1600);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    if (typeof requestAnimationFrame === "function") {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [clearResetTimer, completed, disabled, holdDurationMs, holding, stopRaf]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      startHold();
    },
    [startHold],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (event.repeat) return;
      startHold();
    },
    [startHold],
  );

  const handleKeyUp = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (!completed) {
        cancelHold();
      }
    },
    [cancelHold, completed],
  );

  const pct = Math.round(progress * 100);
  const toneVar = tone === "danger" ? "var(--star-danger)" : "var(--star-accent)";

  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onPointerDown={handlePointerDown}
      onPointerUp={() => {
        if (!completed) cancelHold();
      }}
      onPointerLeave={() => {
        if (holding && !completed) cancelHold();
      }}
      onPointerCancel={() => {
        if (!completed) cancelHold();
      }}
      onBlur={() => {
        if (holding && !completed) cancelHold();
      }}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      className={cn(
        "relative inline-flex min-h-11 min-w-[10.5rem] items-center justify-center gap-2 overflow-hidden",
        "rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)] bg-[var(--star-plate)] px-5 py-2.5",
        "text-sm font-medium text-[var(--star-text)] select-none touch-none",
        "transition-[border-color,opacity,transform] duration-200 ease-[var(--star-ease)]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
        disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer",
        !isReduced && holding && "scale-[0.985]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[ButtonFace] forced-colors:text-[ButtonText]",
        className,
      )}
      style={{
        borderColor: holding || completed
          ? `color-mix(in oklab, ${toneVar} 68%, var(--star-hairline-strong))`
          : undefined,
        boxShadow:
          !isReduced && (holding || completed)
            ? `0 0 22px -6px color-mix(in oklab, ${toneVar} 68%, transparent)`
            : undefined,
      }}
    >
      {/* Internal fill progress wash */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 origin-left forced-colors:opacity-30"
        style={{
          transform: `scaleX(${completed ? 1 : progress})`,
          background: `linear-gradient(90deg, color-mix(in oklab, ${toneVar} 18%, transparent), color-mix(in oklab, ${toneVar} 34%, transparent))`,
        }}
      />

      {/* Perimeter SVG charge ring */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full forced-colors:hidden"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <rect
          x="1"
          y="1"
          width="98"
          height="98"
          rx="8"
          ry="8"
          fill="none"
          stroke={toneVar}
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100 - (completed ? 100 : progress * 100)}
          strokeLinecap="round"
        />
      </svg>

      <span className="relative z-10 inline-flex items-center gap-2">
        {completed ? (
          <>
            <Check className="h-4 w-4" style={{ color: toneVar }} aria-hidden="true" />
            <span>{completedLabel}</span>
          </>
        ) : (
          children
        )}
      </span>

      <span
        role="progressbar"
        aria-label={completed ? completedLabel : "长按确认进度"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={completed ? 100 : pct}
        className="sr-only"
      />

      <span className="sr-only" aria-live="polite">
        {completed
          ? completedLabel
          : holding
            ? `长按确认进度 ${pct}%`
            : "长按以确认操作"}
      </span>
    </button>
  );
}

export type SignalFeedTone = "info" | "success" | "warning" | "danger";

export interface SignalFeedItem {
  id: string;
  title: string;
  subtitle?: string;
  timestamp?: string;
  tone?: SignalFeedTone;
  icon?: React.ReactNode;
}

export interface SignalFeedProps {
  items: SignalFeedItem[];
  maxVisible?: number;
  staggerMs?: number;
  className?: string;
}

const TONE_COLOR_VAR: Record<SignalFeedTone, string> = {
  info: "var(--star-info)",
  success: "var(--star-success)",
  warning: "var(--star-warning)",
  danger: "var(--star-danger)",
};

function renderDefaultToneIcon(tone: SignalFeedTone) {
  switch (tone) {
    case "success":
      return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
    case "warning":
      return <AlertTriangle className="h-4 w-4" aria-hidden="true" />;
    case "danger":
      return <AlertOctagon className="h-4 w-4" aria-hidden="true" />;
    case "info":
    default:
      return <Info className="h-4 w-4" aria-hidden="true" />;
  }
}

export function SignalFeed({
  items,
  maxVisible = 5,
  staggerMs = 60,
  className,
}: SignalFeedProps) {
  const { isReduced } = useStarMotion();
  const visibleItems = items.slice(0, Math.max(0, maxVisible));

  return (
    <ul
      role="log"
      aria-live="polite"
      aria-relevant="additions text"
      className={cn("flex flex-col gap-2.5", className)}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {visibleItems.map((item, index) => {
          const tone: SignalFeedTone = item.tone ?? "info";
          const toneVar = TONE_COLOR_VAR[tone];
          const delaySec = isReduced ? 0 : Math.min(index, 5) * (Math.max(0, staggerMs) / 1000);

          return (
            <motion.li
              key={item.id}
              layout={!isReduced}
              initial={
                isReduced
                  ? { opacity: 1 }
                  : { opacity: 0, y: -12, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                isReduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.16 } }
              }
              transition={
                isReduced
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      stiffness: 380,
                      damping: 30,
                      mass: 0.7,
                      delay: delaySec,
                    }
              }
              className={cn(
                "relative flex items-start gap-3 overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-plate)] px-3.5 py-3",
                "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
              )}
            >
              {!isReduced ? (
                <motion.span
                  aria-hidden="true"
                  initial={{ opacity: 0.85 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.85, delay: delaySec, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-0 rounded-[inherit] forced-colors:hidden"
                  style={{
                    boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${toneVar} 52%, transparent), inset 0 0 24px -10px color-mix(in oklab, ${toneVar} 55%, transparent)`,
                  }}
                />
              ) : null}

              <span
                className="relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[var(--star-surface)]"
                style={{ color: toneVar }}
                aria-hidden="true"
              >
                {item.icon ?? renderDefaultToneIcon(tone)}
              </span>

              <div className="relative z-10 min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-medium text-[var(--star-text)]">
                    {item.title}
                  </p>
                  {item.timestamp ? (
                    <time className="shrink-0 font-star-mono text-[11px] text-[var(--star-text-faint)]">
                      {item.timestamp}
                    </time>
                  ) : null}
                </div>
                {item.subtitle ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--star-text-muted)]">
                    {item.subtitle}
                  </p>
                ) : null}
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
