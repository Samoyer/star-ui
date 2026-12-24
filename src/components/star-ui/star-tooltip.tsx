import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";

export interface StarTooltipProps {
  content: React.ReactNode;
  children: React.ReactElement<{
    "aria-describedby"?: string;
    onPointerEnter?: (e: React.PointerEvent) => void;
    onPointerLeave?: (e: React.PointerEvent) => void;
    onFocus?: (e: React.FocusEvent) => void;
    onBlur?: (e: React.FocusEvent) => void;
  }>;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}

const SIDE_CLASSES = {
  top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
  bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
  left: "right-full top-1/2 -translate-y-1/2 mr-2",
  right: "left-full top-1/2 -translate-y-1/2 ml-2",
};

// Hover bridge prevents pointer leaving gap from closing tooltip (WCAG 1.4.13)
const BRIDGE_CLASSES = {
  top: "after:absolute after:inset-x-0 after:top-full after:h-2.5 after:content-['']",
  bottom: "after:absolute after:inset-x-0 after:bottom-full after:h-2.5 after:content-['']",
  left: "after:absolute after:inset-y-0 after:left-full after:w-2.5 after:content-['']",
  right: "after:absolute after:inset-y-0 after:right-full after:w-2.5 after:content-['']",
};

export function StarTooltip({
  content,
  children,
  side = "top",
  className,
}: StarTooltipProps) {
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const show = () => {
    clearCloseTimer();
    setOpen(true);
  };

  const scheduleHide = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => setOpen(false), 120);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearCloseTimer();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => () => clearCloseTimer(), []);

  const child = React.cloneElement(children, {
    "aria-describedby": open
      ? [children.props["aria-describedby"], tooltipId].filter(Boolean).join(" ")
      : children.props["aria-describedby"],
    onPointerEnter: (e: React.PointerEvent) => {
      children.props.onPointerEnter?.(e);
      show();
    },
    onPointerLeave: (e: React.PointerEvent) => {
      children.props.onPointerLeave?.(e);
      scheduleHide();
    },
    onFocus: (e: React.FocusEvent) => {
      children.props.onFocus?.(e);
      show();
    },
    onBlur: (e: React.FocusEvent) => {
      children.props.onBlur?.(e);
      scheduleHide();
    },
  });

  return (
    <span className="relative inline-flex">
      {child}
      <AnimatePresence>
        {open ? (
          <motion.span
            id={tooltipId}
            role="tooltip"
            onPointerEnter={show}
            onPointerLeave={scheduleHide}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "absolute z-40 w-max max-w-[260px] rounded-[calc(var(--star-radius)-2px)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-1.5 text-[13px] leading-snug text-[var(--star-text)] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.85)] backdrop-blur-md",
              SIDE_CLASSES[side],
              BRIDGE_CLASSES[side],
              className,
            )}
          >
            {content}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}
