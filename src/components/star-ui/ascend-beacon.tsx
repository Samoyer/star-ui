import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface AscendBeaconProps {
  threshold?: number;
  containerRef?: React.RefObject<HTMLElement | null>;
  contained?: boolean;
  ariaLabel?: string;
  className?: string;
}

const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function AscendBeacon({
  threshold = 320,
  containerRef,
  contained = false,
  ariaLabel = "返回顶部",
  className,
}: AscendBeaconProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [visible, setVisible] = useState(threshold <= 0);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);

  const measure = useCallback(() => {
    const container = containerRef?.current;
    if (container) {
      const top = container.scrollTop;
      const max = Math.max(0, container.scrollHeight - container.clientHeight);
      setVisible(top >= threshold);
      setProgress(max > 0 ? Math.min(1, Math.max(0, top / max)) : 0);
      return;
    }
    if (typeof window === "undefined") return;
    const doc = document.documentElement;
    const top = window.scrollY || doc.scrollTop || 0;
    const max = Math.max(0, doc.scrollHeight - window.innerHeight);
    setVisible(top >= threshold);
    setProgress(max > 0 ? Math.min(1, Math.max(0, top / max)) : 0);
  }, [containerRef, threshold]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const container = containerRef?.current;
    const target: EventTarget = container ?? window;

    const scheduleMeasure = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        measure();
      });
    };

    measure();
    target.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      target.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [containerRef, measure]);

  const handleScrollTop = useCallback(() => {
    const behavior: ScrollBehavior = isReduced ? "auto" : "smooth";
    const container = containerRef?.current;
    if (container) {
      container.scrollTo({ top: 0, behavior });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior });
    }
  }, [containerRef, isReduced]);

  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          key="star-ascend-beacon"
          type="button"
          aria-label={ariaLabel}
          onClick={handleScrollTop}
          initial={isReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={isReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.9 }}
          transition={{ duration: isReduced ? 0.1 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "group inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_90%,transparent)] text-[var(--star-text)] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.75)] backdrop-blur-xl outline-none",
            contained ? "absolute right-4 bottom-4 z-20" : "fixed right-6 bottom-6 z-40",
            isVivid &&
              "shadow-[0_14px_38px_-10px_rgba(0,0,0,0.82),0_0_24px_-8px_color-mix(in_oklab,var(--star-accent)_55%,transparent)]",
            "hover:border-[var(--star-accent)] hover:text-[var(--star-accent)]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            className,
          )}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 44 44"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--star-border)"
              strokeWidth="2"
              className="forced-colors:stroke-[CanvasText]"
            />
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--star-accent)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="forced-colors:stroke-[Highlight]"
            />
          </svg>
          <ArrowUp
            aria-hidden="true"
            className={cn(
              "relative z-10 h-4 w-4",
              !isReduced && "transition-transform duration-150 group-hover:-translate-y-0.5",
            )}
          />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}

export interface OrbitalFloatAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

export interface OrbitalFloatGroupProps {
  actions: OrbitalFloatAction[];
  triggerIcon?: React.ReactNode;
  ariaLabel?: string;
  contained?: boolean;
  defaultOpen?: boolean;
  direction?: "up" | "left";
  className?: string;
}

export function OrbitalFloatGroup({
  actions,
  triggerIcon,
  ariaLabel = "快捷操作",
  contained = false,
  defaultOpen = false,
  direction = "up",
  className,
}: OrbitalFloatGroupProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [open, setOpen] = useState(defaultOpen);
  const clusterId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex items-end gap-2.5",
        direction === "up" ? "flex-col-reverse" : "flex-row-reverse items-center",
        contained ? "absolute right-4 bottom-4 z-20" : "fixed right-6 bottom-6 z-40",
        className,
      )}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={open ? clusterId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-surface-elevated))] text-[var(--star-text)] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-colors outline-none",
          isVivid &&
            "shadow-[0_16px_38px_-10px_rgba(0,0,0,0.85),0_0_28px_-6px_color-mix(in_oklab,var(--star-accent)_60%,transparent)]",
          "hover:bg-[color-mix(in_oklab,var(--star-accent)_32%,var(--star-surface-elevated))]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
          "forced-colors:border-[Highlight] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex items-center justify-center",
            !isReduced && "transition-transform duration-200 ease-[var(--star-ease)]",
            !isReduced && open && !triggerIcon && "rotate-45",
          )}
        >
          {triggerIcon ?? <Plus className="h-5 w-5" />}
        </span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="orbital-float-actions"
            id={clusterId}
            role="group"
            aria-label={ariaLabel}
            initial={isReduced ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isReduced ? 0.1 : 0.16 }}
            className={cn(
              "flex gap-2",
              direction === "up" ? "flex-col-reverse items-end" : "flex-row-reverse items-center",
            )}
          >
            {actions.map((action, idx) => (
              <motion.button
                key={action.id}
                type="button"
                disabled={action.disabled}
                aria-label={action.label}
                initial={
                  isReduced
                    ? { opacity: 0 }
                    : direction === "up"
                      ? { opacity: 0, y: 10, scale: 0.9 }
                      : { opacity: 0, x: 10, scale: 0.9 }
                }
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                exit={
                  isReduced
                    ? { opacity: 0 }
                    : direction === "up"
                      ? { opacity: 0, y: 8, scale: 0.92 }
                      : { opacity: 0, x: 8, scale: 0.92 }
                }
                transition={{
                  duration: isReduced ? 0.1 : 0.18,
                  delay: isReduced ? 0 : idx * 0.035,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={() => {
                  if (action.disabled) return;
                  action.onSelect();
                  setOpen(false);
                }}
                className={cn(
                  "group inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-full border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_94%,black_6%)] px-3 py-1.5 text-[12px] font-medium whitespace-nowrap text-[var(--star-text)] shadow-[0_12px_28px_-10px_rgba(0,0,0,0.78)] backdrop-blur-xl transition-colors outline-none",
                  "hover:border-[var(--star-accent)] hover:bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface-elevated))]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                  "disabled:cursor-not-allowed disabled:opacity-45",
                  "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
                )}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-[var(--star-accent)] forced-colors:text-[Highlight]"
                >
                  {action.icon}
                </span>
                <span>{action.label}</span>
              </motion.button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
