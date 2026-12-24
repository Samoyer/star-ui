import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import {
  mergeRefs,
  OrbitalLayer,
  useOrbitalFloating,
  type OrbitalAlign,
  type OrbitalSide,
} from "@/lib/orbital-floating";
import { useStarMotion } from "./star-provider";

export interface StarTooltipProps {
  content: React.ReactNode;
  children: React.ReactElement<{
    ref?: React.Ref<HTMLElement>;
    "aria-describedby"?: string;
    onPointerEnter?: (e: React.PointerEvent) => void;
    onPointerLeave?: (e: React.PointerEvent) => void;
    onFocus?: (e: React.FocusEvent) => void;
    onBlur?: (e: React.FocusEvent) => void;
  }>;
  side?: OrbitalSide;
  align?: OrbitalAlign;
  offset?: number;
  delayDuration?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

// Hover bridge prevents pointer leaving gap from closing tooltip (WCAG 1.4.13)
const BRIDGE_CLASSES: Record<OrbitalSide, string> = {
  top: "after:absolute after:inset-x-0 after:top-full after:h-3 after:content-['']",
  bottom: "after:absolute after:inset-x-0 after:bottom-full after:h-3 after:content-['']",
  left: "after:absolute after:inset-y-0 after:left-full after:w-3 after:content-['']",
  right: "after:absolute after:inset-y-0 after:right-full after:w-3 after:content-['']",
};

export function StarTooltip({
  content,
  children,
  side = "top",
  align = "center",
  offset = 8,
  delayDuration = 180,
  open: controlledOpen,
  onOpenChange,
  className,
}: StarTooltipProps) {
  const { isReduced } = useStarMotion();
  const tooltipId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const [present, setPresent] = useState(isOpen);

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) setPresent(true);
  }, [isOpen]);

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const showImmediate = useCallback(() => {
    clearTimers();
    setOpen(true);
  }, [clearTimers, setOpen]);

  const scheduleShow = useCallback(() => {
    clearTimers();
    if (delayDuration <= 0) {
      setOpen(true);
      return;
    }
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setOpen(true);
    }, delayDuration);
  }, [clearTimers, delayDuration, setOpen]);

  const scheduleHide = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setOpen(false);
    }, 120);
  }, [clearTimers, setOpen]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const floating = useOrbitalFloating({
    open: isOpen,
    onOpenChange: (next) => {
      clearTimers();
      setOpen(next);
    },
    placement: side,
    align,
    offset,
    closeOnOutsideClick: true,
    closeOnEscape: true,
    restoreFocus: false,
  });

  const existingRef = children.props.ref;

  const describedBy = isOpen
    ? [children.props["aria-describedby"], tooltipId].filter(Boolean).join(" ")
    : children.props["aria-describedby"];

  const child = React.cloneElement(children, {
    ref: mergeRefs<HTMLElement>(existingRef, floating.setAnchorRef),
    "aria-describedby": describedBy,
    onPointerEnter: (e: React.PointerEvent) => {
      children.props.onPointerEnter?.(e);
      if (isOpen) {
        showImmediate();
      } else {
        scheduleShow();
      }
    },
    onPointerLeave: (e: React.PointerEvent) => {
      children.props.onPointerLeave?.(e);
      scheduleHide();
    },
    onFocus: (e: React.FocusEvent) => {
      children.props.onFocus?.(e);
      // Keyboard focus opens immediately with 0ms delay
      showImmediate();
    },
    onBlur: (e: React.FocusEvent) => {
      children.props.onBlur?.(e);
      scheduleHide();
    },
  });

  return (
    <>
      {child}
      <OrbitalLayer
        open={isOpen || present}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={{
          ...floating.floatingStyle,
          pointerEvents: isOpen ? "auto" : "none",
        }}
        dataState={isOpen ? "open" : "closed"}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!isOpen) setPresent(false);
          }}
        >
          {isOpen ? (
            <motion.span
              key="star-tooltip-content"
              id={tooltipId}
              role="tooltip"
              data-side={floating.resolvedSide}
              onPointerEnter={showImmediate}
              onPointerLeave={scheduleHide}
              initial={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: isReduced ? 0.1 : 0.14, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "relative block w-max max-w-[260px] rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-1.5 text-[13px] leading-snug text-[var(--star-text)] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.85)] backdrop-blur-md",
                BRIDGE_CLASSES[floating.resolvedSide],
                className,
              )}
            >
              {content}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </OrbitalLayer>
    </>
  );
}
