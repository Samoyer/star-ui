import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { OrbitalLayer, type OrbitalSide } from "@/lib/orbital-floating";
import { StarButton } from "./star-button";
import { useStarMotion } from "./star-provider";

export interface ConstellationTourStep {
  id: string;
  target?: string | React.RefObject<HTMLElement | null>;
  title: React.ReactNode;
  description: React.ReactNode;
  placement?: OrbitalSide;
  padding?: number;
}

export interface ConstellationTourProps {
  steps: ConstellationTourStep[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  step?: number;
  defaultStep?: number;
  onStepChange?: (index: number) => void;
  onFinish?: () => void;
  closeOnOverlayClick?: boolean;
  className?: string;
}

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const CARD_GAP = 16;
const VIEWPORT_MARGIN = 16;

function resolveTargetElement(
  target: ConstellationTourStep["target"],
): HTMLElement | null {
  if (!target || typeof document === "undefined") return null;
  if (typeof target === "string") {
    try {
      return document.querySelector<HTMLElement>(target);
    } catch {
      return null;
    }
  }
  return target.current ?? null;
}

function clamp(val: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(val, min), max);
}

function computeCardStyle(
  rect: TargetRect | null,
  cardSize: { width: number; height: number },
  preferred: OrbitalSide,
  vw: number,
  vh: number,
): React.CSSProperties {
  if (!rect || vw <= 0 || vh <= 0) {
    return {
      position: "fixed",
      left: "50%",
      top: "50%",
      transform: "translate(-50%, -50%)",
    };
  }

  const w = cardSize.width || 320;
  const h = cardSize.height || 180;

  const spaceBottom = vh - (rect.top + rect.height) - CARD_GAP - VIEWPORT_MARGIN;
  const spaceTop = rect.top - CARD_GAP - VIEWPORT_MARGIN;
  const spaceRight = vw - (rect.left + rect.width) - CARD_GAP - VIEWPORT_MARGIN;
  const spaceLeft = rect.left - CARD_GAP - VIEWPORT_MARGIN;

  let side: OrbitalSide = preferred;
  if (side === "bottom" && h > spaceBottom && spaceTop > spaceBottom) side = "top";
  if (side === "top" && h > spaceTop && spaceBottom > spaceTop) side = "bottom";
  if (side === "right" && w > spaceRight && spaceLeft > spaceRight) side = "left";
  if (side === "left" && w > spaceLeft && spaceRight > spaceLeft) side = "right";

  let left = 0;
  let top = 0;

  if (side === "bottom") {
    top = rect.top + rect.height + CARD_GAP;
    left = rect.left + rect.width / 2 - w / 2;
  } else if (side === "top") {
    top = rect.top - h - CARD_GAP;
    left = rect.left + rect.width / 2 - w / 2;
  } else if (side === "right") {
    left = rect.left + rect.width + CARD_GAP;
    top = rect.top + rect.height / 2 - h / 2;
  } else {
    left = rect.left - w - CARD_GAP;
    top = rect.top + rect.height / 2 - h / 2;
  }

  left = clamp(left, VIEWPORT_MARGIN, vw - w - VIEWPORT_MARGIN);
  top = clamp(top, VIEWPORT_MARGIN, vh - h - VIEWPORT_MARGIN);

  return {
    position: "fixed",
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
  };
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function ConstellationTour({
  steps,
  open,
  onOpenChange,
  step: controlledStep,
  defaultStep = 0,
  onStepChange,
  onFinish,
  closeOnOverlayClick = false,
  className,
}: ConstellationTourProps) {
  const { isReduced } = useStarMotion();
  const maskId = useId();
  const titleId = useId();
  const descId = useId();

  const isControlled = controlledStep !== undefined;
  const [uncontrolledStep, setUncontrolledStep] = useState(defaultStep);

  const maxIndex = Math.max(0, steps.length - 1);
  const rawIndex = isControlled ? controlledStep : uncontrolledStep;
  const activeIndex = clamp(rawIndex, 0, maxIndex);
  const currentStep = steps[activeIndex];

  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState<{ vw: number; vh: number }>({ vw: 0, vh: 0 });
  const [cardSize, setCardSize] = useState<{ width: number; height: number }>({
    width: 320,
    height: 190,
  });

  const cardRef = useRef<HTMLDivElement | null>(null);
  const primaryWrapRef = useRef<HTMLSpanElement | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  const setStepIndex = useCallback(
    (next: number) => {
      const clamped = clamp(next, 0, maxIndex);
      if (!isControlled) {
        setUncontrolledStep(clamped);
      }
      onStepChange?.(clamped);
    },
    [isControlled, maxIndex, onStepChange],
  );

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handleFinish = useCallback(() => {
    onFinish?.();
    onOpenChange(false);
  }, [onFinish, onOpenChange]);

  const isLastStep = activeIndex >= steps.length - 1;
  const isFirstStep = activeIndex === 0;

  // Save & restore focus only when tour opens/closes (never steal focus while closed)
  useEffect(() => {
    if (!open || typeof document === "undefined") return;

    prevFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const rafId = window.requestAnimationFrame(() => {
      const btn = primaryWrapRef.current?.querySelector("button");
      if (btn && typeof btn.focus === "function") {
        btn.focus();
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      const prev = prevFocusedRef.current;
      prevFocusedRef.current = null;
      if (prev && prev.isConnected && typeof prev.focus === "function") {
        window.requestAnimationFrame(() => prev.focus());
      }
    };
  }, [open]);

  // Track target rect via ResizeObserver, scroll, and resize
  useIsomorphicLayoutEffect(() => {
    if (!open || !currentStep || typeof window === "undefined") {
      setTargetRect(null);
      return;
    }

    const padding = currentStep.padding ?? 8;
    const targetEl = resolveTargetElement(currentStep.target);

    if (targetEl && typeof targetEl.scrollIntoView === "function") {
      const initial = targetEl.getBoundingClientRect();
      const outOfView =
        initial.top < 0 ||
        initial.left < 0 ||
        initial.bottom > window.innerHeight ||
        initial.right > window.innerWidth;
      if (outOfView) {
        targetEl.scrollIntoView({
          behavior: isReduced ? "auto" : "smooth",
          block: "nearest",
          inline: "nearest",
        });
      }
    }

    const measure = () => {
      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      setViewport((prev) => (prev.vw === vw && prev.vh === vh ? prev : { vw, vh }));

      const el = resolveTargetElement(currentStep.target);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({
        left: Math.max(0, rect.left - padding),
        top: Math.max(0, rect.top - padding),
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
      });

      const card = cardRef.current;
      if (card) {
        const cr = card.getBoundingClientRect();
        if (cr.width > 0 && cr.height > 0) {
          setCardSize((prev) =>
            Math.abs(prev.width - cr.width) < 1 && Math.abs(prev.height - cr.height) < 1
              ? prev
              : { width: cr.width, height: cr.height },
          );
        }
      }
    };

    measure();
    const rafId = window.requestAnimationFrame(measure);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      if (targetEl) ro.observe(targetEl);
      if (cardRef.current) ro.observe(cardRef.current);
    }

    window.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [activeIndex, currentStep, isReduced, open]);

  // Keyboard navigation while tour is open
  useEffect(() => {
    if (!open || typeof document === "undefined") return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target != null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        handleClose();
        return;
      }

      if (isTyping) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        if (!isLastStep) {
          setStepIndex(activeIndex + 1);
        }
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (!isFirstStep) {
          setStepIndex(activeIndex - 1);
        }
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [activeIndex, handleClose, isFirstStep, isLastStep, open, setStepIndex]);

  if (!open || steps.length === 0 || !currentStep) {
    return null;
  }

  const cardStyle = computeCardStyle(
    targetRect,
    cardSize,
    currentStep.placement ?? "bottom",
    viewport.vw,
    viewport.vh,
  );

  return (
    <OrbitalLayer
      open={open}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100dvh", pointerEvents: "auto" }}
      dataState="open"
    >
      {/* Full-viewport SVG spotlight cutout mask */}
      <svg
        aria-hidden="true"
        onClick={() => {
          if (closeOnOverlayClick) handleClose();
        }}
        className="fixed inset-0 h-full w-full"
        width="100%"
        height="100%"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {targetRect ? (
              <rect
                x={targetRect.left}
                y={targetRect.top}
                width={targetRect.width}
                height={targetRect.height}
                rx="12"
                ry="12"
                fill="black"
              />
            ) : null}
          </mask>
        </defs>

        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(3, 6, 18, 0.72)"
          mask={`url(#${maskId})`}
        />

        {targetRect ? (
          <rect
            x={targetRect.left}
            y={targetRect.top}
            width={targetRect.width}
            height={targetRect.height}
            rx="12"
            ry="12"
            fill="none"
            stroke="var(--star-accent)"
            strokeWidth="1.5"
            className="pointer-events-none forced-colors:stroke-[Highlight]"
            style={
              isReduced
                ? undefined
                : {
                    filter:
                      "drop-shadow(0 0 10px color-mix(in oklab, var(--star-accent) 70%, transparent))",
                    transition: "all 260ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }
            }
          />
        ) : null}
      </svg>

      {/* Tour Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          ref={cardRef}
          role="dialog"
          aria-modal={true}
          aria-labelledby={titleId}
          aria-describedby={descId}
          style={cardStyle}
          initial={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          transition={{ duration: isReduced ? 0.1 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "relative z-10 w-[336px] max-w-[calc(100vw-2rem)] rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_96%,black_4%)] p-4 text-[var(--star-text)] shadow-[0_24px_70px_-18px_rgba(0,0,0,0.88),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_18%,transparent)] backdrop-blur-xl forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            className,
          )}
        >
          {/* Top hairline highlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_65%,transparent)] to-transparent forced-colors:hidden"
          />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-star-mono text-[11px] text-[var(--star-accent)]">
                {activeIndex + 1} / {steps.length}
              </div>
              <h3
                id={titleId}
                className="m-0 mt-0.5 text-[15px] font-medium leading-snug text-[var(--star-text)]"
              >
                {currentStep.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="关闭引导"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] text-[var(--star-text-faint)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p
            id={descId}
            className="m-0 mt-2 text-[13px] leading-relaxed text-[var(--star-text-muted)]"
          >
            {currentStep.description}
          </p>

          {/* Constellation step progress dots */}
          <div className="mt-4 flex items-center justify-center gap-1.5" role="group" aria-label="引导步骤">
            {steps.map((s, idx) => {
              const isCurrent = idx === activeIndex;
              const isPast = idx < activeIndex;
              return (
                <React.Fragment key={s.id}>
                  {idx > 0 ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-px w-4",
                        isPast || isCurrent
                          ? "bg-[color-mix(in_oklab,var(--star-accent)_65%,transparent)]"
                          : "bg-[var(--star-hairline-strong)]",
                      )}
                    />
                  ) : null}
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={`跳转到第 ${idx + 1} 步`}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => setStepIndex(idx)}
                    className={cn(
                      "h-2 cursor-pointer rounded-full border-0 p-0 transition-all duration-150",
                      isCurrent
                        ? "w-4 bg-[var(--star-accent)] shadow-[0_0_8px_color-mix(in_oklab,var(--star-accent)_75%,transparent)] forced-colors:bg-[Highlight]"
                        : isPast
                          ? "w-2 bg-[color-mix(in_oklab,var(--star-accent)_55%,transparent)]"
                          : "w-2 bg-[var(--star-border-strong)]",
                    )}
                  />
                </React.Fragment>
              );
            })}
          </div>

          {/* Explicit navigation actions */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--star-hairline)] pt-3">
            <button
              type="button"
              onClick={handleClose}
              className="cursor-pointer rounded-[var(--star-radius-control)] px-2 py-1 text-[12px] text-[var(--star-text-faint)] transition-colors hover:text-[var(--star-text)]"
            >
              跳过
            </button>

            <div className="flex items-center gap-2">
              <StarButton
                variant="glass"
                size="sm"
                disabled={isFirstStep}
                onClick={() => setStepIndex(activeIndex - 1)}
              >
                上一步
              </StarButton>

              <span ref={primaryWrapRef} className="inline-flex">
                {isLastStep ? (
                  <StarButton variant="orbit" size="sm" onClick={handleFinish}>
                    完成
                  </StarButton>
                ) : (
                  <StarButton
                    variant="orbit"
                    size="sm"
                    onClick={() => setStepIndex(activeIndex + 1)}
                  >
                    下一步
                  </StarButton>
                )}
              </span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </OrbitalLayer>
  );
}
