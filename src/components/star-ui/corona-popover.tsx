import React, { useCallback, useEffect, useId, useState } from "react";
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

type TriggerProps = {
  ref?: React.Ref<HTMLElement>;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
  "aria-haspopup"?: React.AriaAttributes["aria-haspopup"];
};

export interface CoronaPopoverProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: React.ReactElement;
  children: React.ReactNode;
  side?: OrbitalSide;
  align?: OrbitalAlign;
  offset?: number;
  matchTriggerWidth?: boolean;
  showArrow?: boolean;
  closeOnOutsideClick?: boolean;
  closeOnEscape?: boolean;
  restoreFocus?: boolean;
  className?: string;
  contentClassName?: string;
  role?: React.AriaRole;
  ariaLabel?: string;
}

const ARROW_POSITION_CLASSES: Record<OrbitalSide, string> = {
  bottom: "-top-[5px] -translate-x-1/2 border-t border-l",
  top: "-bottom-[5px] -translate-x-1/2 border-r border-b",
  right: "-left-[5px] -translate-y-1/2 border-b border-l",
  left: "-right-[5px] -translate-y-1/2 border-t border-r",
};

const INITIAL_OFFSETS: Record<OrbitalSide, { x: number; y: number }> = {
  bottom: { x: 0, y: -6 },
  top: { x: 0, y: 6 },
  right: { x: -6, y: 0 },
  left: { x: 6, y: 0 },
};

export function CoronaPopover({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  trigger,
  children,
  side = "bottom",
  align = "start",
  offset = 8,
  matchTriggerWidth = false,
  showArrow = false,
  closeOnOutsideClick = true,
  closeOnEscape = true,
  restoreFocus = true,
  className,
  contentClassName,
  role = "dialog",
  ariaLabel,
}: CoronaPopoverProps) {
  const { isReduced } = useStarMotion();
  const contentId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const [present, setPresent] = useState(isOpen);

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

  const floating = useOrbitalFloating({
    open: isOpen,
    onOpenChange: setOpen,
    placement: side,
    align,
    offset,
    matchAnchorWidth: matchTriggerWidth,
    closeOnOutsideClick,
    closeOnEscape,
    restoreFocus,
  });

  const triggerEl = trigger as React.ReactElement<TriggerProps>;
  const triggerProps = triggerEl.props ?? {};
  const existingRef = triggerProps.ref;
  const hasPopupValue: React.AriaAttributes["aria-haspopup"] =
    triggerProps["aria-haspopup"] ??
    (role === "menu"
      ? "menu"
      : role === "listbox"
        ? "listbox"
        : role === "dialog"
          ? "dialog"
          : true);

  const clonedTrigger = React.cloneElement(triggerEl, {
    ref: mergeRefs<HTMLElement>(existingRef, floating.setAnchorRef),
    "aria-expanded": isOpen,
    "aria-controls": isOpen ? contentId : triggerProps["aria-controls"],
    "aria-haspopup": hasPopupValue,
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      triggerProps.onClick?.(event);
      if (event.defaultPrevented) return;
      setOpen(!isOpen);
    },
  });

  const shift = INITIAL_OFFSETS[floating.resolvedSide];

  return (
    <>
      {clonedTrigger}
      <OrbitalLayer
        open={isOpen || present}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={floating.floatingStyle}
        dataState={isOpen ? "open" : "closed"}
        className={className}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!isOpen) setPresent(false);
          }}
        >
          {isOpen ? (
            <motion.div
              key="corona-popover-content"
              id={contentId}
              role={role}
              aria-label={ariaLabel}
              data-side={floating.resolvedSide}
              initial={
                isReduced ? { opacity: 0 } : { opacity: 0, x: shift.x, y: shift.y, scale: 0.96 }
              }
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={
                isReduced ? { opacity: 0 } : { opacity: 0, x: shift.x * 0.6, y: shift.y * 0.6, scale: 0.97 }
              }
              transition={{ duration: isReduced ? 0.12 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "relative rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_94%,black_6%)] p-3 text-sm text-[var(--star-text)] shadow-[0_20px_54px_-16px_rgba(0,0,0,0.82),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_12%,transparent)] backdrop-blur-xl",
                contentClassName,
              )}
            >
              {/* Top corona hairline highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_60%,transparent)] to-transparent"
              />

              {showArrow ? (
                <span
                  aria-hidden="true"
                  style={floating.arrowStyle}
                  className={cn(
                    "pointer-events-none absolute h-2.5 w-2.5 rotate-45 border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_94%,black_6%)]",
                    ARROW_POSITION_CLASSES[floating.resolvedSide],
                  )}
                />
              ) : null}

              <div className="relative z-10">{children}</div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </OrbitalLayer>
    </>
  );
}
