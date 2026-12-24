import React from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type NebulaSkeletonVariant = "text" | "rect" | "circle" | "card" | "table-row";

export interface NebulaSkeletonProps {
  variant?: NebulaSkeletonVariant;
  lines?: number;
  width?: string | number;
  height?: string | number;
  animated?: boolean;
  columns?: number;
  className?: string;
}

export interface NebulaSkeletonRowProps {
  columns?: number;
  animated?: boolean;
  className?: string;
  cellClassName?: string;
}

function toCssSize(value?: string | number): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const COLUMN_WIDTHS = ["72%", "56%", "84%", "44%", "64%", "50%"];

function getBlockClass(shouldAnimate: boolean) {
  return shouldAnimate
    ? "star-nebula-shimmer forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
    : "border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-surface)_92%,var(--star-bg-elevated))] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]";
}

export function NebulaSkeleton({
  variant = "text",
  lines = 3,
  width,
  height,
  animated = true,
  columns = 4,
  className,
}: NebulaSkeletonProps) {
  const { isReduced } = useStarMotion();
  const shouldAnimate = animated && !isReduced;
  const blockClass = getBlockClass(shouldAnimate);
  const cssWidth = toCssSize(width);
  const cssHeight = toCssSize(height);

  if (variant === "circle") {
    const sizeStyle: React.CSSProperties = {
      width: cssWidth ?? cssHeight,
      height: cssHeight ?? cssWidth,
    };
    return (
      <span
        aria-hidden="true"
        style={sizeStyle}
        className={cn(
          "inline-block shrink-0 rounded-full",
          !cssWidth && !cssHeight && "h-10 w-10",
          blockClass,
          className,
        )}
      />
    );
  }

  if (variant === "rect") {
    return (
      <div
        aria-hidden="true"
        style={{ width: cssWidth, height: cssHeight }}
        className={cn(
          "rounded-[var(--star-radius-control)]",
          !cssWidth && "w-full",
          !cssHeight && "h-24",
          blockClass,
          className,
        )}
      />
    );
  }

  if (variant === "card") {
    return (
      <div
        aria-hidden="true"
        style={{ width: cssWidth, height: cssHeight }}
        className={cn(
          "flex w-full flex-col gap-3.5 rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-4",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          className,
        )}
      >
        <div className="flex items-center gap-3">
          <span className={cn("h-9 w-9 shrink-0 rounded-full", blockClass)} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className={cn("h-3 w-2/5 rounded-full", blockClass)} />
            <span className={cn("h-2.5 w-3/5 rounded-full", blockClass)} />
          </div>
        </div>
        <div className={cn("h-24 w-full rounded-[var(--star-radius-control)]", blockClass)} />
        <div className="flex flex-col gap-2">
          <span className={cn("h-3 w-full rounded-full", blockClass)} />
          <span className={cn("h-3 w-4/5 rounded-full", blockClass)} />
        </div>
      </div>
    );
  }

  if (variant === "table-row") {
    const colCount = Math.max(1, columns);
    return (
      <div
        aria-hidden="true"
        style={{ width: cssWidth, height: cssHeight }}
        className={cn(
          "flex w-full items-center gap-4 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[var(--star-surface)] px-4 py-3",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          className,
        )}
      >
        {Array.from({ length: colCount }).map((_, idx) => (
          <div key={idx} className="min-w-0 flex-1">
            <span
              style={{ width: COLUMN_WIDTHS[idx % COLUMN_WIDTHS.length] }}
              className={cn("block h-3 rounded-full", blockClass)}
            />
          </div>
        ))}
      </div>
    );
  }

  const lineCount = Math.max(1, lines);
  return (
    <div
      aria-hidden="true"
      style={{ width: cssWidth }}
      className={cn("flex w-full flex-col gap-2.5", className)}
    >
      {Array.from({ length: lineCount }).map((_, idx) => {
        const isLast = lineCount > 1 && idx === lineCount - 1;
        return (
          <span
            key={idx}
            style={{ height: cssHeight }}
            className={cn(
              "block rounded-full",
              !cssHeight && "h-3",
              isLast ? "w-2/3" : "w-full",
              blockClass,
            )}
          />
        );
      })}
    </div>
  );
}

export function NebulaSkeletonRow({
  columns = 4,
  animated = true,
  className,
  cellClassName,
}: NebulaSkeletonRowProps) {
  const { isReduced } = useStarMotion();
  const blockClass = getBlockClass(animated && !isReduced);
  const colCount = Math.max(1, columns);

  return (
    <tr aria-hidden="true" className={cn("border-b border-[var(--star-hairline)]", className)}>
      {Array.from({ length: colCount }).map((_, idx) => (
        <td key={idx} className={cn("px-4 py-3", cellClassName)}>
          <span
            style={{ width: COLUMN_WIDTHS[idx % COLUMN_WIDTHS.length] }}
            className={cn("block h-3 rounded-full", blockClass)}
          />
        </td>
      ))}
    </tr>
  );
}
