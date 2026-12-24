import React, { useCallback, useRef, useState } from "react";
import { MoveHorizontal, MoveVertical } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

function clampPct(value: number): number {
  if (Number.isNaN(value)) return 50;
  return Math.max(0, Math.min(100, value));
}

export interface EclipseCompareProps {
  before: React.ReactNode;
  after: React.ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  orientation?: "horizontal" | "vertical";
  ariaLabel?: string;
  className?: string;
}

export function EclipseCompare({
  before,
  after,
  beforeLabel = "光学观测",
  afterLabel = "红外波段",
  value,
  defaultValue = 50,
  onValueChange,
  orientation = "horizontal",
  ariaLabel = "观测波段对比滑块",
  className,
}: EclipseCompareProps) {
  const { isReduced } = useStarMotion();
  const isControlled = value !== undefined;
  const [internalPct, setInternalPct] = useState(() => clampPct(defaultValue));
  const [dragging, setDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const pct = clampPct(isControlled ? value : internalPct);
  const isHorizontal = orientation === "horizontal";

  const commitPct = useCallback(
    (next: number) => {
      const clamped = clampPct(next);
      if (!isControlled) {
        setInternalPct(clamped);
      }
      onValueChange?.(clamped);
    },
    [isControlled, onValueChange],
  );

  const updateFromClientPos = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (isHorizontal) {
        if (rect.width <= 0) return;
        commitPct(((clientX - rect.left) / rect.width) * 100);
      } else {
        if (rect.height <= 0) return;
        commitPct(((clientY - rect.top) / rect.height) * 100);
      }
    },
    [commitPct, isHorizontal],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      activePointerIdRef.current = event.pointerId;
      setDragging(true);
      try {
        containerRef.current?.setPointerCapture?.(event.pointerId);
      } catch {
        // ignore environments without pointer capture support
      }
      updateFromClientPos(event.clientX, event.clientY);
    },
    [updateFromClientPos],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      updateFromClientPos(event.clientX, event.clientY);
    },
    [updateFromClientPos],
  );

  const endDrag = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    activePointerIdRef.current = null;
    setDragging(false);
    try {
      if (containerRef.current?.hasPointerCapture?.(event.pointerId)) {
        containerRef.current.releasePointerCapture(event.pointerId);
      }
    } catch {
      // ignore environments without pointer capture support
    }
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 10 : 1;
      if (event.key === "Home") {
        event.preventDefault();
        commitPct(0);
        return;
      }
      if (event.key === "End") {
        event.preventDefault();
        commitPct(100);
        return;
      }
      if (isHorizontal) {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          commitPct(pct - step);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          commitPct(pct + step);
        }
      } else {
        if (event.key === "ArrowUp") {
          event.preventDefault();
          commitPct(pct - step);
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          commitPct(pct + step);
        }
      }
    },
    [commitPct, isHorizontal, pct],
  );

  const clipPath = isHorizontal
    ? `inset(0 ${100 - pct}% 0 0)`
    : `inset(0 0 ${100 - pct}% 0)`;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={cn(
        "relative overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-plate)] select-none touch-none",
        isHorizontal ? "cursor-ew-resize" : "cursor-ns-resize",
        "forced-colors:border-[CanvasText]",
        className,
      )}
    >
      {/* After (base) layer */}
      <div className="h-full w-full">{after}</div>

      {/* Before (clipped) layer — identical geometry, zero reflow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ clipPath }}
      >
        {before}
      </div>

      {/* Corner band labels */}
      {beforeLabel ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-3 left-3 z-20 rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)]",
            "bg-[color-mix(in_oklab,var(--star-bg-elevated)_78%,transparent)] px-2.5 py-1 font-star-mono text-[11px] tracking-wide text-[var(--star-text)] backdrop-blur-md",
            "transition-opacity duration-200 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            pct < 12 && "opacity-35",
          )}
        >
          {beforeLabel}
        </span>
      ) : null}

      {afterLabel ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute z-20 rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)]",
            "bg-[color-mix(in_oklab,var(--star-bg-elevated)_78%,transparent)] px-2.5 py-1 font-star-mono text-[11px] tracking-wide text-[var(--star-text)] backdrop-blur-md",
            "transition-opacity duration-200 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            isHorizontal ? "top-3 right-3" : "bottom-3 left-3",
            pct > 88 && "opacity-35",
          )}
        >
          {afterLabel}
        </span>
      ) : null}

      {/* Eclipse divider hairline */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute z-20",
          isHorizontal
            ? "inset-y-0 w-px -translate-x-1/2"
            : "inset-x-0 h-px -translate-y-1/2",
        )}
        style={{
          left: isHorizontal ? `${pct}%` : undefined,
          top: isHorizontal ? undefined : `${pct}%`,
          background: isHorizontal
            ? "linear-gradient(to bottom, color-mix(in oklab, var(--star-accent) 60%, transparent), var(--star-spark), color-mix(in oklab, var(--star-accent-2) 60%, transparent))"
            : "linear-gradient(to right, color-mix(in oklab, var(--star-accent) 60%, transparent), var(--star-spark), color-mix(in oklab, var(--star-accent-2) 60%, transparent))",
          boxShadow: isReduced
            ? undefined
            : "0 0 12px color-mix(in oklab, var(--star-accent) 70%, transparent)",
        }}
      >
        {/* Subtle corona halo */}
        {!isReduced ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute forced-colors:hidden",
              isHorizontal
                ? "inset-y-0 left-1/2 w-5 -translate-x-1/2"
                : "inset-x-0 top-1/2 h-5 -translate-y-1/2",
            )}
            style={{
              background: isHorizontal
                ? "linear-gradient(to right, transparent, color-mix(in oklab, var(--star-accent) 18%, transparent), transparent)"
                : "linear-gradient(to bottom, transparent, color-mix(in oklab, var(--star-accent) 18%, transparent), transparent)",
            }}
          />
        ) : null}
      </div>

      {/* Draggable accessible slider handle */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-orientation={orientation}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        onKeyDown={handleKeyDown}
        onPointerDown={(event) => {
          event.stopPropagation();
          handlePointerDown(event);
        }}
        className={cn(
          "absolute z-30 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full",
          "border border-[var(--star-spark)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_90%,var(--star-accent)_10%)] text-[var(--star-text)] backdrop-blur-md",
          "transition-transform duration-150 ease-[var(--star-ease)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
          isHorizontal ? "cursor-ew-resize" : "cursor-ns-resize",
          !isReduced && (dragging ? "scale-110" : "hover:scale-105"),
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
        )}
        style={{
          left: isHorizontal ? `${pct}%` : "50%",
          top: isHorizontal ? "50%" : `${pct}%`,
          boxShadow: isReduced
            ? undefined
            : dragging
              ? "0 0 0 4px color-mix(in oklab, var(--star-accent) 28%, transparent), 0 0 22px color-mix(in oklab, var(--star-accent) 68%, transparent)"
              : "0 0 18px color-mix(in oklab, var(--star-accent) 45%, transparent)",
        }}
      >
        {isHorizontal ? (
          <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
        ) : (
          <MoveVertical className="h-4 w-4" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
