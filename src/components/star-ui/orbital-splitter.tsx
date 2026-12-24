import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { type StarSurfaceStyle, useStarMotion } from "./star-provider";

export interface OrbitalSplitterProps {
  orientation?: "horizontal" | "vertical";
  defaultSize?: number;
  size?: number;
  onSizeChange?: (size: number) => void;
  minSize?: number;
  maxSize?: number;
  step?: number;
  collapsible?: boolean;
  first: React.ReactNode;
  second: React.ReactNode;
  surface?: StarSurfaceStyle;
  ariaLabel?: string;
  className?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function OrbitalSplitter({
  orientation = "horizontal",
  defaultSize = 50,
  size: controlledSize,
  onSizeChange,
  minSize = 15,
  maxSize = 85,
  step = 2,
  collapsible = false,
  first,
  second,
  surface,
  ariaLabel = "调整面板比例",
  className,
}: OrbitalSplitterProps) {
  const { isReduced, isVivid } = useStarMotion();
  const isControlled = controlledSize !== undefined;
  const safeDefault = clamp(defaultSize, minSize, maxSize);
  const [uncontrolledSize, setUncontrolledSize] = useState(safeDefault);
  const [isDragging, setIsDragging] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastExpandedRef = useRef<number>(safeDefault);

  const rawSize = isControlled ? controlledSize : uncontrolledSize;
  const pct =
    collapsible && rawSize <= 0
      ? 0
      : clamp(rawSize, minSize, maxSize);

  useEffect(() => {
    if (pct >= minSize) {
      lastExpandedRef.current = pct;
    }
  }, [pct, minSize]);

  const commitSize = useCallback(
    (next: number) => {
      if (!isControlled) {
        setUncontrolledSize(next);
      }
      onSizeChange?.(next);
    },
    [isControlled, onSizeChange],
  );

  const computePctFromPointer = useCallback(
    (clientX: number, clientY: number): number | null => {
      const container = containerRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      if (orientation === "horizontal") {
        if (rect.width <= 0) return null;
        return ((clientX - rect.left) / rect.width) * 100;
      }
      if (rect.height <= 0) return null;
      return ((clientY - rect.top) / rect.height) * 100;
    },
    [orientation],
  );

  const releaseDrag = useCallback((el?: HTMLDivElement | null) => {
    const pointerId = activePointerIdRef.current;
    if (pointerId !== null && el && typeof el.releasePointerCapture === "function") {
      try {
        if (el.hasPointerCapture?.(pointerId)) {
          el.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if capture was already released
      }
    }
    activePointerIdRef.current = null;
    setIsDragging(false);
  }, []);

  useEffect(() => {
    const handleEl = handleRef.current;
    return () => {
      releaseDrag(handleEl);
    };
  }, [releaseDrag]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      event.preventDefault();
      event.currentTarget.focus();
      activePointerIdRef.current = event.pointerId;
      if (typeof event.currentTarget.setPointerCapture === "function") {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore environments without pointer capture support
        }
      }
      setIsDragging(true);
    },
    [],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      const rawPct = computePctFromPointer(event.clientX, event.clientY);
      if (rawPct === null) return;
      if (collapsible && rawPct < minSize * 0.5) {
        commitSize(0);
      } else {
        commitSize(clamp(rawPct, minSize, maxSize));
      }
    },
    [collapsible, commitSize, computePctFromPointer, maxSize, minSize],
  );

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      releaseDrag(event.currentTarget);
    },
    [releaseDrag],
  );

  const handleDoubleClick = useCallback(() => {
    commitSize(safeDefault);
  }, [commitSize, safeDefault]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const deltaStep = event.shiftKey ? step * 5 : step;
      const decKey = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
      const incKey = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";

      if (event.key === decKey) {
        event.preventDefault();
        if (collapsible && pct - deltaStep < minSize && pct <= minSize) {
          commitSize(0);
        } else {
          commitSize(clamp(pct - deltaStep, minSize, maxSize));
        }
      } else if (event.key === incKey) {
        event.preventDefault();
        if (collapsible && pct === 0) {
          commitSize(clamp(lastExpandedRef.current, minSize, maxSize));
        } else {
          commitSize(clamp(pct + deltaStep, minSize, maxSize));
        }
      } else if (event.key === "Home") {
        event.preventDefault();
        commitSize(minSize);
      } else if (event.key === "End") {
        event.preventDefault();
        commitSize(maxSize);
      } else if (event.key === "Enter" && collapsible) {
        event.preventDefault();
        if (pct === 0) {
          commitSize(clamp(lastExpandedRef.current, minSize, maxSize));
        } else {
          commitSize(0);
        }
      }
    },
    [collapsible, commitSize, maxSize, minSize, orientation, pct, step],
  );

  const isHorizontal = orientation === "horizontal";
  const separatorOrientation: "horizontal" | "vertical" = isHorizontal ? "vertical" : "horizontal";
  const isCollapsed = collapsible && pct === 0;

  return (
    <div
      ref={containerRef}
      data-orientation={orientation}
      data-surface={surface}
      className={cn(
        "star-surface-panel flex h-full w-full min-h-0 min-w-0 overflow-hidden rounded-[var(--star-radius)]",
        isHorizontal ? "flex-row" : "flex-col",
        isDragging && "select-none",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      <div
        className={cn(
          "min-h-0 min-w-0 overflow-hidden",
          !isDragging && !isReduced && "transition-[flex-basis] duration-150 ease-[var(--star-ease)]",
          isCollapsed && "pointer-events-none",
        )}
        style={{
          flexGrow: 0,
          flexShrink: 0,
          flexBasis: `${pct}%`,
        }}
        aria-hidden={isCollapsed || undefined}
      >
        {first}
      </div>

      {/* Starlight draggable divider handle */}
      <div
        ref={handleRef}
        role="separator"
        aria-orientation={separatorOrientation}
        aria-valuemin={isCollapsed ? 0 : minSize}
        aria-valuemax={maxSize}
        aria-valuenow={Math.round(pct)}
        aria-label={ariaLabel}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className={cn(
          "group relative z-10 flex shrink-0 touch-none items-center justify-center outline-none",
          isHorizontal ? "w-3 cursor-col-resize" : "h-3 cursor-row-resize",
          "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--star-accent)]",
        )}
      >
        {/* Hairline beam */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none rounded-full bg-[var(--star-border-strong)] transition-all",
            isReduced && "transition-none",
            isHorizontal ? "h-full w-px" : "h-px w-full",
            "group-hover:bg-[var(--star-accent)] group-focus-visible:bg-[var(--star-accent)]",
            isDragging && "bg-[var(--star-accent)]",
            !isReduced &&
              (isDragging || isVivid) &&
              "shadow-[0_0_12px_color-mix(in_oklab,var(--star-accent)_75%,transparent)]",
            "forced-colors:bg-[CanvasText] forced-colors:group-hover:bg-[Highlight] forced-colors:group-focus-visible:bg-[Highlight]",
          )}
        />

        {/* Spectrograph entrance slit micro-graduation ticks */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute flex items-center justify-center opacity-55 transition-opacity group-hover:opacity-90 group-focus-visible:opacity-95",
            isReduced && "transition-none",
            isDragging && "opacity-100",
            isHorizontal ? "flex-col gap-[3px]" : "flex-row gap-[3px]",
            "forced-colors:hidden",
          )}
        >
          {[-2, -1, 0, 1, 2].map((tick) => {
            const isMajor = tick === 0;
            const isOuter = Math.abs(tick) === 2;
            const tickSizeClass = isHorizontal
              ? isMajor
                ? "h-px w-2.5"
                : isOuter
                  ? "h-px w-1.5"
                  : "h-px w-2"
              : isMajor
                ? "h-2.5 w-px"
                : isOuter
                  ? "h-1.5 w-px"
                  : "h-2 w-px";
            return (
              <span
                key={tick}
                className={cn(
                  "rounded-full bg-[var(--star-border-strong)]",
                  tickSizeClass,
                  isMajor && "bg-[var(--star-accent)]/70",
                  (isDragging || isFocused) && "bg-[var(--star-accent)]",
                )}
              />
            );
          })}
        </span>

        {/* Spectrograph entrance slit capsule */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute flex items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] transition-colors",
            isReduced && "transition-none",
            isHorizontal ? "h-10 w-2 flex-col gap-[3px]" : "h-2 w-10 flex-row gap-[3px]",
            "group-hover:border-[var(--star-accent)] group-focus-visible:border-[var(--star-accent)]",
            isDragging &&
              "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_26%,var(--star-bg-elevated))]",
            "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          )}
        >
          <span
            className={cn(
              "rounded-full bg-[var(--star-text-muted)] group-hover:bg-[var(--star-accent)]",
              isHorizontal ? "h-[5px] w-px" : "h-px w-[5px]",
              (isDragging || isFocused) && "bg-[var(--star-spark)]",
            )}
          />
          <span
            className={cn(
              "rounded-full bg-[var(--star-accent)]/80",
              isHorizontal ? "h-2.5 w-[1.5px]" : "h-[1.5px] w-2.5",
              (isDragging || isFocused) && "bg-[var(--star-spark)]",
            )}
          />
          <span
            className={cn(
              "rounded-full bg-[var(--star-text-muted)] group-hover:bg-[var(--star-accent)]",
              isHorizontal ? "h-[5px] w-px" : "h-px w-[5px]",
              (isDragging || isFocused) && "bg-[var(--star-spark)]",
            )}
          />
        </span>

        {/* Vernier Ratio Pill (visible while dragging or keyboard-focused) */}
        {isDragging || isFocused ? (
          <span
            data-vernier-pill="true"
            aria-hidden="true"
            className={cn(
              "font-star-mono pointer-events-none absolute z-20 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_60%,transparent)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_92%,transparent)] px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-[var(--star-text)] tabular-nums shadow-[0_6px_18px_rgba(0,0,0,0.45)] backdrop-blur-md",
              isHorizontal
                ? pct > 76
                  ? "top-1/2 right-4 -translate-y-1/2"
                  : "top-1/2 left-4 -translate-y-1/2"
                : pct > 76
                  ? "bottom-4 left-1/2 -translate-x-1/2"
                  : "top-4 left-1/2 -translate-x-1/2",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            )}
          >
            {`${Math.round(pct)}% │ ${100 - Math.round(pct)}%`}
          </span>
        ) : null}
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{second}</div>
    </div>
  );
}
