import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  mergeRefs,
  OrbitalLayer,
  useOrbitalFloating,
  type OrbitalAlign,
  type OrbitalSide,
} from "@/lib/orbital-floating";
import { CoronaPopover } from "./corona-popover";
import { StarButton } from "./star-button";
import { useStarMotion } from "./star-provider";

type PreviewTriggerProps = {
  ref?: React.Ref<HTMLElement>;
  onPointerEnter?: (event: React.PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: React.PointerEvent<HTMLElement>) => void;
  onFocus?: (event: React.FocusEvent<HTMLElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLElement>) => void;
  "aria-describedby"?: string;
};

export interface RichStarPreviewProps {
  trigger: React.ReactElement;
  content: React.ReactNode;
  openDelay?: number;
  closeDelay?: number;
  side?: OrbitalSide;
  align?: OrbitalAlign;
  offset?: number;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
}

const PREVIEW_INITIAL_OFFSETS: Record<OrbitalSide, { x: number; y: number }> = {
  bottom: { x: 0, y: -5 },
  top: { x: 0, y: 5 },
  right: { x: -5, y: 0 },
  left: { x: 5, y: 0 },
};

function getBridgeStyle(side: OrbitalSide, offset: number): React.CSSProperties {
  const pad = Math.max(offset + 2, 8);
  switch (side) {
    case "bottom":
      return { top: -pad, left: 0, right: 0, height: pad };
    case "top":
      return { bottom: -pad, left: 0, right: 0, height: pad };
    case "right":
      return { left: -pad, top: 0, bottom: 0, width: pad };
    case "left":
      return { right: -pad, top: 0, bottom: 0, width: pad };
  }
}

export function RichStarPreview({
  trigger,
  content,
  openDelay = 220,
  closeDelay = 160,
  side = "top",
  align = "center",
  offset = 8,
  disabled = false,
  className,
  contentClassName,
}: RichStarPreviewProps) {
  const { isReduced } = useStarMotion();
  const tooltipId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [present, setPresent] = useState(false);

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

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

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (isOpen) setPresent(true);
  }, [isOpen]);

  useEffect(() => {
    if (disabled && isOpen) {
      clearTimers();
      setIsOpen(false);
    }
  }, [clearTimers, disabled, isOpen]);

  const scheduleOpen = useCallback(() => {
    if (disabled) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (isOpen) return;
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
    }
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setIsOpen(true);
    }, openDelay);
  }, [disabled, isOpen, openDelay]);

  const scheduleClose = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsOpen(false);
    }, closeDelay);
  }, [closeDelay]);

  const floating = useOrbitalFloating({
    open: isOpen,
    onOpenChange: (next) => {
      clearTimers();
      setIsOpen(next);
    },
    placement: side,
    align,
    offset,
    closeOnOutsideClick: true,
    closeOnEscape: true,
    // WCAG 3.2.1: hover preview must NEVER steal or yank focus
    restoreFocus: false,
  });

  const triggerEl = trigger as React.ReactElement<PreviewTriggerProps>;
  const triggerProps = triggerEl.props ?? {};
  // React 19: read props.ref only, never element.ref
  const existingRef = triggerProps.ref;
  const existingDescribedBy = triggerProps["aria-describedby"];
  const describedBy = isOpen
    ? existingDescribedBy
      ? `${existingDescribedBy} ${tooltipId}`
      : tooltipId
    : existingDescribedBy;

  const clonedTrigger = React.cloneElement(triggerEl, {
    ref: mergeRefs<HTMLElement>(existingRef, floating.setAnchorRef),
    "aria-describedby": describedBy,
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
      triggerProps.onPointerEnter?.(event);
      scheduleOpen();
    },
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      triggerProps.onPointerLeave?.(event);
      scheduleClose();
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      triggerProps.onFocus?.(event);
      scheduleOpen();
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      triggerProps.onBlur?.(event);
      scheduleClose();
    },
  });

  const shift = PREVIEW_INITIAL_OFFSETS[floating.resolvedSide];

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
        onPointerEnter={scheduleOpen}
        onPointerLeave={scheduleClose}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!isOpen) setPresent(false);
          }}
        >
          {isOpen ? (
            <motion.div
              key="rich-star-preview-content"
              id={tooltipId}
              role="tooltip"
              data-side={floating.resolvedSide}
              initial={
                isReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: shift.x, y: shift.y, scale: 0.96 }
              }
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={
                isReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: shift.x * 0.6, y: shift.y * 0.6, scale: 0.97 }
              }
              transition={{ duration: isReduced ? 0.1 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "relative max-w-[300px] rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_95%,black_5%)] p-3 text-[13px] leading-relaxed text-[var(--star-text)] shadow-[0_20px_54px_-16px_rgba(0,0,0,0.82),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_12%,transparent)] backdrop-blur-xl forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
                contentClassName,
              )}
            >
              {/* Invisible pointer bridge across offset gap */}
              <span
                aria-hidden="true"
                className="pointer-events-auto absolute"
                style={getBridgeStyle(floating.resolvedSide, offset)}
              />

              {/* Top corona hairline highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_55%,transparent)] to-transparent forced-colors:hidden"
              />

              <div className="relative z-10">{content}</div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </OrbitalLayer>
    </>
  );
}

export interface StarPopconfirmProps {
  trigger: React.ReactElement;
  title: React.ReactNode;
  description?: React.ReactNode;
  tone?: "warning" | "danger";
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
  side?: OrbitalSide;
  align?: OrbitalAlign;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export function StarPopconfirm({
  trigger,
  title,
  description,
  tone = "warning",
  confirmLabel = "确认",
  cancelLabel = "取消",
  onConfirm,
  onCancel,
  loading = false,
  side = "top",
  align = "center",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  className,
}: StarPopconfirmProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [submitting, setSubmitting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const isBusy = loading || submitting;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const handleCancel = useCallback(() => {
    if (isBusy) return;
    onCancel?.();
    setOpen(false);
  }, [isBusy, onCancel, setOpen]);

  const handleConfirm = useCallback(async () => {
    if (isBusy) return;
    const result = onConfirm();
    if (result && typeof (result as Promise<void>).then === "function") {
      setSubmitting(true);
      try {
        await result;
        if (mountedRef.current) {
          setOpen(false);
        }
      } finally {
        if (mountedRef.current) {
          setSubmitting(false);
        }
      }
    } else {
      setOpen(false);
    }
  }, [isBusy, onConfirm, setOpen]);

  const isDanger = tone === "danger";
  const Icon = isDanger ? ShieldAlert : AlertTriangle;

  return (
    <CoronaPopover
      open={isOpen}
      onOpenChange={(next) => {
        if (!next && isBusy) return;
        setOpen(next);
      }}
      trigger={trigger}
      side={side}
      align={align}
      showArrow
      role="alertdialog"
      ariaLabel={typeof title === "string" ? title : "确认操作"}
      contentClassName={cn(
        "w-[272px] max-w-[calc(100vw-2rem)] p-3.5",
        isDanger
          ? "border-[color-mix(in_oklab,var(--star-danger)_45%,var(--star-border-strong))]"
          : "border-[color-mix(in_oklab,var(--star-warning)_42%,var(--star-border-strong))]",
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
            isDanger
              ? "bg-[color-mix(in_oklab,var(--star-danger)_16%,transparent)] text-[var(--star-danger)]"
              : "bg-[color-mix(in_oklab,var(--star-warning)_16%,transparent)] text-[var(--star-warning)]",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium leading-snug text-[var(--star-text)]">
            {title}
          </div>
          {description ? (
            <div className="mt-1 text-[12px] leading-relaxed text-[var(--star-text-muted)]">
              {description}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-end gap-2">
        <StarButton
          variant="glass"
          size="sm"
          disabled={isBusy}
          onClick={handleCancel}
        >
          {cancelLabel}
        </StarButton>
        <StarButton
          variant={isDanger ? "destructive" : "glass"}
          size="sm"
          loading={isBusy}
          onClick={() => {
            void handleConfirm();
          }}
          className={cn(
            !isDanger &&
              "border-[color-mix(in_oklab,var(--star-warning)_58%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_16%,var(--star-bg-elevated))] text-[color-mix(in_oklab,var(--star-warning)_82%,var(--star-text))] hover:border-[var(--star-warning)] hover:bg-[color-mix(in_oklab,var(--star-warning)_25%,var(--star-bg-elevated))]",
          )}
        >
          {confirmLabel}
        </StarButton>
      </div>
    </CoronaPopover>
  );
}
