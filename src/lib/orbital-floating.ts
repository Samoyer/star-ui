import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export type OrbitalSide = "top" | "bottom" | "left" | "right";
export type OrbitalAlign = "start" | "center" | "end";

export interface UseOrbitalFloatingOptions {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: OrbitalSide;
  align?: OrbitalAlign;
  offset?: number;
  margin?: number;
  matchAnchorWidth?: boolean;
  flip?: boolean;
  closeOnOutsideClick?: boolean;
  closeOnEscape?: boolean;
  restoreFocus?: boolean;
  getAnchorRect?: () => DOMRect | null;
}

export interface UseOrbitalFloatingResult {
  anchorRef: React.MutableRefObject<HTMLElement | null>;
  floatingRef: React.MutableRefObject<HTMLElement | null>;
  setAnchorRef: (node: HTMLElement | null) => void;
  setFloatingRef: (node: HTMLElement | null) => void;
  resolvedSide: OrbitalSide;
  floatingStyle: React.CSSProperties;
  arrowStyle: React.CSSProperties;
  supportsPopover: boolean;
  updatePosition: () => void;
  close: (options?: { restoreFocus?: boolean }) => void;
}

interface EscapeEntry {
  id: number;
  handleEscape: (event: KeyboardEvent) => void;
}

const escapeStack: EscapeEntry[] = [];
let escapeSeq = 0;
let escapeListenerAttached = false;

function onGlobalEscapeKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  if (event.isComposing || event.keyCode === 229) return;
  if (escapeStack.length === 0) return;
  const top = escapeStack[escapeStack.length - 1];
  top.handleEscape(event);
}

function registerEscapeHandler(handleEscape: (event: KeyboardEvent) => void): () => void {
  if (typeof document === "undefined") return () => {};
  const id = ++escapeSeq;
  escapeStack.push({ id, handleEscape });
  if (!escapeListenerAttached) {
    document.addEventListener("keydown", onGlobalEscapeKeyDown, true);
    escapeListenerAttached = true;
  }
  return () => {
    const idx = escapeStack.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      escapeStack.splice(idx, 1);
    }
    if (escapeStack.length === 0 && escapeListenerAttached) {
      document.removeEventListener("keydown", onGlobalEscapeKeyDown, true);
      escapeListenerAttached = false;
    }
  };
}

export function detectPopoverSupport(): boolean {
  if (typeof HTMLElement === "undefined") return false;
  const proto = HTMLElement.prototype as { showPopover?: unknown };
  return typeof proto.showPopover === "function";
}

export function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined | null>
): React.RefCallback<T> {
  return (value: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") {
        ref(value);
      } else {
        (ref as React.MutableRefObject<T | null>).current = value;
      }
    }
  };
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface PositionState {
  left: number;
  top: number;
  width?: number;
  resolvedSide: OrbitalSide;
  arrowX?: number;
  arrowY?: number;
  positioned: boolean;
}

const ARROW_EDGE_PADDING = 12;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function resolveSide(
  placement: OrbitalSide,
  anchor: DOMRect,
  floating: DOMRect,
  offset: number,
  margin: number,
  vw: number,
  vh: number,
  flip: boolean,
): OrbitalSide {
  if (!flip) return placement;

  const spaceTop = anchor.top - offset - margin;
  const spaceBottom = vh - anchor.bottom - offset - margin;
  const spaceLeft = anchor.left - offset - margin;
  const spaceRight = vw - anchor.right - offset - margin;

  switch (placement) {
    case "bottom":
      return floating.height > spaceBottom && spaceTop > spaceBottom ? "top" : "bottom";
    case "top":
      return floating.height > spaceTop && spaceBottom > spaceTop ? "bottom" : "top";
    case "right":
      return floating.width > spaceRight && spaceLeft > spaceRight ? "left" : "right";
    case "left":
      return floating.width > spaceLeft && spaceRight > spaceLeft ? "right" : "left";
  }
}

export function useOrbitalFloating({
  open,
  onOpenChange,
  placement = "bottom",
  align = "start",
  offset = 8,
  margin = 8,
  matchAnchorWidth = false,
  flip = true,
  closeOnOutsideClick = true,
  closeOnEscape = true,
  restoreFocus = true,
  getAnchorRect,
}: UseOrbitalFloatingOptions): UseOrbitalFloatingResult {
  const anchorRef = useRef<HTMLElement | null>(null);
  const floatingRef = useRef<HTMLElement | null>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  const restoreFocusRef = useRef(restoreFocus);
  const getAnchorRectRef = useRef(getAnchorRect);
  const restoreFocusRafRef = useRef<number | null>(null);

  onOpenChangeRef.current = onOpenChange;
  restoreFocusRef.current = restoreFocus;
  getAnchorRectRef.current = getAnchorRect;

  const supportsPopover = useMemo(() => detectPopoverSupport(), []);

  const [pos, setPos] = useState<PositionState>(() => ({
    left: 0,
    top: 0,
    resolvedSide: placement,
    positioned: false,
  }));

  const setAnchorRef = useCallback((node: HTMLElement | null) => {
    anchorRef.current = node;
  }, []);

  const setFloatingRef = useCallback((node: HTMLElement | null) => {
    floatingRef.current = node;
  }, []);

  const cancelRestoreFocus = useCallback(() => {
    if (
      restoreFocusRafRef.current !== null &&
      typeof window !== "undefined" &&
      typeof window.cancelAnimationFrame === "function"
    ) {
      window.cancelAnimationFrame(restoreFocusRafRef.current);
    }
    restoreFocusRafRef.current = null;
  }, []);

  useEffect(() => cancelRestoreFocus, [cancelRestoreFocus]);

  const close = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      const shouldRestore = options?.restoreFocus ?? restoreFocusRef.current;
      onOpenChangeRef.current?.(false);
      if (shouldRestore) {
        const anchor = anchorRef.current;
        if (anchor && typeof anchor.focus === "function") {
          cancelRestoreFocus();
          if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
            restoreFocusRafRef.current = window.requestAnimationFrame(() => {
              restoreFocusRafRef.current = null;
              if (anchor && anchor.isConnected) {
                anchor.focus({ preventScroll: true });
              }
            });
          } else if (anchor.isConnected) {
            anchor.focus({ preventScroll: true });
          }
        }
      }
    },
    [cancelRestoreFocus],
  );

  const updatePosition = useCallback(() => {
    if (typeof window === "undefined") return;
    const anchor = anchorRef.current;
    const floating = floatingRef.current;
    const virtualRect = getAnchorRectRef.current?.() ?? null;
    if ((!anchor && !virtualRect) || !floating) return;

    const vw = window.innerWidth || 0;
    const vh = window.innerHeight || 0;
    const anchorRect = virtualRect ?? anchor!.getBoundingClientRect();
    const floatingRect = floating.getBoundingClientRect();

    const maxAvailableWidth = Math.max(0, vw - margin * 2);
    const desiredWidth = matchAnchorWidth
      ? Math.min(anchorRect.width, maxAvailableWidth || anchorRect.width)
      : undefined;
    const effWidth = desiredWidth ?? floatingRect.width;
    const effHeight = floatingRect.height;

    const resolvedSide = resolveSide(
      placement,
      anchorRect,
      { ...floatingRect, width: effWidth, height: effHeight } as DOMRect,
      offset,
      margin,
      vw,
      vh,
      flip,
    );

    let left = 0;
    let top = 0;

    if (resolvedSide === "top" || resolvedSide === "bottom") {
      top =
        resolvedSide === "bottom"
          ? anchorRect.bottom + offset
          : anchorRect.top - effHeight - offset;

      if (align === "start") {
        left = anchorRect.left;
      } else if (align === "end") {
        left = anchorRect.right - effWidth;
      } else {
        left = anchorRect.left + (anchorRect.width - effWidth) / 2;
      }
    } else {
      left =
        resolvedSide === "right"
          ? anchorRect.right + offset
          : anchorRect.left - effWidth - offset;

      if (align === "start") {
        top = anchorRect.top;
      } else if (align === "end") {
        top = anchorRect.bottom - effHeight;
      } else {
        top = anchorRect.top + (anchorRect.height - effHeight) / 2;
      }
    }

    if (vw > 0) {
      left = clamp(left, margin, vw - effWidth - margin);
    }
    if (vh > 0) {
      top = clamp(top, margin, vh - effHeight - margin);
    }

    let arrowX: number | undefined;
    let arrowY: number | undefined;
    if (resolvedSide === "top" || resolvedSide === "bottom") {
      const anchorCenterX = anchorRect.left + anchorRect.width / 2;
      arrowX = clamp(
        anchorCenterX - left,
        ARROW_EDGE_PADDING,
        Math.max(ARROW_EDGE_PADDING, effWidth - ARROW_EDGE_PADDING),
      );
    } else {
      const anchorCenterY = anchorRect.top + anchorRect.height / 2;
      arrowY = clamp(
        anchorCenterY - top,
        ARROW_EDGE_PADDING,
        Math.max(ARROW_EDGE_PADDING, effHeight - ARROW_EDGE_PADDING),
      );
    }

    setPos((prev) => {
      const sameSide = prev.resolvedSide === resolvedSide;
      const sameLeft = Math.abs(prev.left - left) < 0.5;
      const sameTop = Math.abs(prev.top - top) < 0.5;
      const sameWidth =
        (prev.width === undefined && desiredWidth === undefined) ||
        (prev.width !== undefined &&
          desiredWidth !== undefined &&
          Math.abs(prev.width - desiredWidth) < 0.5);
      const sameArrowX =
        prev.arrowX === arrowX ||
        (prev.arrowX !== undefined && arrowX !== undefined && Math.abs(prev.arrowX - arrowX) < 0.5);
      const sameArrowY =
        prev.arrowY === arrowY ||
        (prev.arrowY !== undefined && arrowY !== undefined && Math.abs(prev.arrowY - arrowY) < 0.5);
      if (prev.positioned && sameSide && sameLeft && sameTop && sameWidth && sameArrowX && sameArrowY) {
        return prev;
      }
      return {
        left: Math.round(left),
        top: Math.round(top),
        width: desiredWidth !== undefined ? Math.round(desiredWidth) : undefined,
        resolvedSide,
        arrowX: arrowX !== undefined ? Math.round(arrowX) : undefined,
        arrowY: arrowY !== undefined ? Math.round(arrowY) : undefined,
        positioned: true,
      };
    });
  }, [align, flip, margin, matchAnchorWidth, offset, placement]);

  // Keep position synced on open, scroll, resize, and element size changes
  useIsomorphicLayoutEffect(() => {
    if (!open || typeof window === "undefined") return;

    cancelRestoreFocus();
    updatePosition();
    const rafId =
      typeof window.requestAnimationFrame === "function"
        ? window.requestAnimationFrame(updatePosition)
        : 0;

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => updatePosition());
      if (anchorRef.current) ro.observe(anchorRef.current);
      if (floatingRef.current) ro.observe(floatingRef.current);
    }

    const onScroll = () => updatePosition();
    const onResize = () => updatePosition();

    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, updatePosition, cancelRestoreFocus]);

  // LIFO Escape dismissal (prevents enclosing <dialog> or parent overlays from closing)
  useEffect(() => {
    if (!open || !closeOnEscape) return;
    return registerEscapeHandler((event) => {
      event.preventDefault();
      event.stopPropagation();
      close({ restoreFocus: restoreFocusRef.current });
    });
  }, [open, closeOnEscape, close]);

  // Outside pointerdown dismissal
  useEffect(() => {
    if (!open || !closeOnOutsideClick || typeof document === "undefined") return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const path = typeof event.composedPath === "function" ? event.composedPath() : [];
      const anchor = anchorRef.current;
      const floating = floatingRef.current;

      const insideAnchor =
        anchor != null && (path.includes(anchor) || (target != null && anchor.contains(target)));
      const insideFloating =
        floating != null &&
        (path.includes(floating) || (target != null && floating.contains(target)));

      if (!insideAnchor && !insideFloating) {
        onOpenChangeRef.current?.(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open, closeOnOutsideClick]);

  const floatingStyle = useMemo<React.CSSProperties>(() => {
    const style: React.CSSProperties = {
      position: "fixed",
      left: `${pos.left}px`,
      top: `${pos.top}px`,
      pointerEvents: "auto",
    };
    if (!supportsPopover) {
      style.zIndex = 60;
    }
    if (pos.width !== undefined) {
      style.minWidth = `${pos.width}px`;
      style.width = `${pos.width}px`;
    }
    return style;
  }, [pos.left, pos.top, pos.width, supportsPopover]);

  const arrowStyle = useMemo<React.CSSProperties>(() => {
    if (pos.resolvedSide === "top" || pos.resolvedSide === "bottom") {
      return pos.arrowX !== undefined ? { left: `${pos.arrowX}px` } : { left: "50%" };
    }
    return pos.arrowY !== undefined ? { top: `${pos.arrowY}px` } : { top: "50%" };
  }, [pos.arrowX, pos.arrowY, pos.resolvedSide]);

  return {
    anchorRef,
    floatingRef,
    setAnchorRef,
    setFloatingRef,
    resolvedSide: pos.resolvedSide,
    floatingStyle,
    arrowStyle,
    supportsPopover,
    updatePosition,
    close,
  };
}

export interface OrbitalLayerProps extends React.HTMLAttributes<HTMLDivElement> {
  open: boolean;
  floatingRef?: React.Ref<HTMLDivElement>;
  resolvedSide?: OrbitalSide;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  ariaModal?: boolean;
  dataState?: string;
}

function setElementPopoverState(el: HTMLDivElement | null, shouldShow: boolean): boolean {
  if (!el) return true;
  const popoverEl = el as HTMLDivElement & {
    showPopover?: () => void;
    hidePopover?: () => void;
  };
  if (typeof popoverEl.showPopover !== "function") return false;
  try {
    const isOpen = el.matches(":popover-open");
    if (shouldShow && !isOpen) {
      popoverEl.showPopover();
    } else if (!shouldShow && isOpen && typeof popoverEl.hidePopover === "function") {
      popoverEl.hidePopover();
    }
    return true;
  } catch {
    // Ignore benign errors on hide; signal failure on show so caller falls back to portal
    return !shouldShow;
  }
}

export function OrbitalLayer({
  open,
  floatingRef,
  resolvedSide,
  style,
  className,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  ariaModal,
  dataState,
  children,
  ...rest
}: OrbitalLayerProps): React.ReactElement | null {
  const localRef = useRef<HTMLDivElement | null>(null);
  const supportsPopover = useMemo(() => detectPopoverSupport(), []);
  const [popoverFailed, setPopoverFailed] = useState(false);
  const usePopover = supportsPopover && !popoverFailed;

  const combinedRef = useMemo(
    () => mergeRefs<HTMLDivElement>(localRef, floatingRef),
    [floatingRef],
  );

  useIsomorphicLayoutEffect(() => {
    if (!usePopover) return;
    const el = localRef.current;
    const ok = setElementPopoverState(el, open);
    if (open && !ok) {
      setPopoverFailed(true);
    }
    return () => {
      setElementPopoverState(el, false);
    };
  }, [open, usePopover]);

  if (!open) return null;

  const layerClass = usePopover
    ? className
      ? `star-floating-layer ${className}`
      : "star-floating-layer"
    : className;

  const mergedStyle: React.CSSProperties = usePopover
    ? { position: "fixed", ...style }
    : { position: "fixed", zIndex: 60, ...style };

  const elementProps: Record<string, unknown> = {
    ...rest,
    ref: combinedRef,
    className: layerClass,
    style: mergedStyle,
    "data-side": resolvedSide,
    "data-state": dataState ?? (open ? "open" : "closed"),
  };

  if (ariaLabel !== undefined) elementProps["aria-label"] = ariaLabel;
  if (ariaLabelledBy !== undefined) elementProps["aria-labelledby"] = ariaLabelledBy;
  if (ariaDescribedBy !== undefined) elementProps["aria-describedby"] = ariaDescribedBy;
  if (ariaModal !== undefined) elementProps["aria-modal"] = ariaModal;
  if (usePopover) {
    elementProps.popover = "manual";
  }

  const node = React.createElement("div", elementProps, children);

  if (usePopover) {
    return node;
  }

  if (typeof document !== "undefined" && document.body) {
    return createPortal(node, document.body);
  }

  return node;
}
