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
  /** Render deterministic protostar glints and survey-plate fiducials/constellation guides. Default true. */
  celestialMarks?: boolean;
  className?: string;
}

export interface NebulaSkeletonRowProps {
  columns?: number;
  animated?: boolean;
  /** Render deterministic protostar glints inside cell placeholder spans. Default true. */
  celestialMarks?: boolean;
  className?: string;
  cellClassName?: string;
}

function toCssSize(value?: string | number): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

const COLUMN_WIDTHS = ["72%", "56%", "84%", "44%", "64%", "50%"];

interface GlintPoint {
  left: string;
  top: string;
  delay: string;
  size: string;
}

const RECT_GLINTS: readonly GlintPoint[] = [
  { left: "18%", top: "30%", delay: "0s", size: "3px" },
  { left: "54%", top: "62%", delay: "0.7s", size: "3.5px" },
  { left: "82%", top: "28%", delay: "1.35s", size: "2.5px" },
];

const CARD_GLINTS: readonly GlintPoint[] = [
  { left: "22%", top: "48%", delay: "0.25s", size: "3px" },
  { left: "74%", top: "36%", delay: "1.1s", size: "3px" },
];

const LINE_GLINT_POSITIONS = ["28%", "64%", "42%", "78%", "36%"] as const;

function getBlockClass(shouldAnimate: boolean) {
  return shouldAnimate
    ? "star-nebula-shimmer forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
    : "border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-surface)_92%,var(--star-bg-elevated))] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]";
}

function ProtostarGlints({ points }: { points: readonly GlintPoint[] }) {
  return (
    <>
      {points.map((pt, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 forced-colors:hidden"
          style={{
            left: pt.left,
            top: pt.top,
            width: pt.size,
            height: pt.size,
          }}
        >
          <span
            className="star-protostar-glint block h-full w-full rounded-full bg-[var(--star-spark)]"
            style={{ animationDelay: pt.delay }}
          />
        </span>
      ))}
    </>
  );
}

function SingleProtostarGlint({ left, delay }: { left: string; delay: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 h-[3px] w-[3px] -translate-x-1/2 -translate-y-1/2 forced-colors:hidden"
      style={{ left }}
    >
      <span
        className="star-protostar-glint block h-full w-full rounded-full bg-[var(--star-spark)]"
        style={{ animationDelay: delay }}
      />
    </span>
  );
}

function SurveyPlateMarks() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden forced-colors:hidden">
      {/* 6x6px observatory survey-plate corner fiducial crosshairs */}
      <svg
        focusable="false"
        width="6"
        height="6"
        viewBox="0 0 6 6"
        className="absolute top-1.5 left-1.5 text-[var(--star-border-strong)] opacity-70"
      >
        <path d="M0.5 6 V0.5 H6" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        focusable="false"
        width="6"
        height="6"
        viewBox="0 0 6 6"
        className="absolute top-1.5 right-1.5 text-[var(--star-border-strong)] opacity-70"
      >
        <path d="M0 0.5 H5.5 V6" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        focusable="false"
        width="6"
        height="6"
        viewBox="0 0 6 6"
        className="absolute bottom-1.5 left-1.5 text-[var(--star-border-strong)] opacity-70"
      >
        <path d="M0.5 0 V5.5 H6" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        focusable="false"
        width="6"
        height="6"
        viewBox="0 0 6 6"
        className="absolute right-1.5 bottom-1.5 text-[var(--star-border-strong)] opacity-70"
      >
        <path d="M0 5.5 H5.5 V0" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* Faint constellation guide-lines */}
      <svg
        focusable="false"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full opacity-[0.18]"
      >
        <polyline
          points="18,30 54,62 82,28"
          fill="none"
          stroke="var(--star-spark)"
          strokeWidth="0.6"
          strokeDasharray="2 3"
        />
        <line
          x1="54"
          y1="62"
          x2="72"
          y2="78"
          stroke="var(--star-spark)"
          strokeWidth="0.5"
          strokeDasharray="1.5 3"
        />
        <circle cx="18" cy="30" r="0.9" fill="var(--star-spark)" />
        <circle cx="54" cy="62" r="1.1" fill="var(--star-spark)" />
        <circle cx="82" cy="28" r="0.85" fill="var(--star-spark)" />
      </svg>
    </span>
  );
}

export function NebulaSkeleton({
  variant = "text",
  lines = 3,
  width,
  height,
  animated = true,
  columns = 4,
  celestialMarks = true,
  className,
}: NebulaSkeletonProps) {
  const { isReduced } = useStarMotion();
  const shouldAnimate = animated && !isReduced;
  const showGlints = celestialMarks && shouldAnimate;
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
          "relative inline-block shrink-0 overflow-hidden rounded-full",
          !cssWidth && !cssHeight && "h-10 w-10",
          blockClass,
          className,
        )}
      >
        {showGlints ? (
          <ProtostarGlints points={[{ left: "38%", top: "36%", delay: "0.2s", size: "3px" }]} />
        ) : null}
      </span>
    );
  }

  if (variant === "rect") {
    return (
      <div
        aria-hidden="true"
        style={{ width: cssWidth, height: cssHeight }}
        className={cn(
          "relative overflow-hidden rounded-[var(--star-radius-control)]",
          !cssWidth && "w-full",
          !cssHeight && "h-24",
          blockClass,
          className,
        )}
      >
        {celestialMarks ? <SurveyPlateMarks /> : null}
        {showGlints ? <ProtostarGlints points={RECT_GLINTS} /> : null}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        aria-hidden="true"
        style={{ width: cssWidth, height: cssHeight }}
        className={cn(
          "relative flex w-full flex-col gap-3.5 overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-4",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          className,
        )}
      >
        {celestialMarks ? <SurveyPlateMarks /> : null}
        <div className="flex items-center gap-3">
          <span className={cn("relative h-9 w-9 shrink-0 overflow-hidden rounded-full", blockClass)}>
            {showGlints ? <SingleProtostarGlint left="42%" delay="0.1s" /> : null}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className={cn("relative h-3 w-2/5 overflow-hidden rounded-full", blockClass)}>
              {showGlints ? <SingleProtostarGlint left="62%" delay="0.5s" /> : null}
            </span>
            <span className={cn("relative h-2.5 w-3/5 overflow-hidden rounded-full", blockClass)}>
              {showGlints ? <SingleProtostarGlint left="34%" delay="0.9s" /> : null}
            </span>
          </div>
        </div>
        <div className={cn("relative h-24 w-full overflow-hidden rounded-[var(--star-radius-control)]", blockClass)}>
          {showGlints ? <ProtostarGlints points={CARD_GLINTS} /> : null}
        </div>
        <div className="flex flex-col gap-2">
          <span className={cn("relative h-3 w-full overflow-hidden rounded-full", blockClass)}>
            {showGlints ? <SingleProtostarGlint left="48%" delay="0.4s" /> : null}
          </span>
          <span className={cn("relative h-3 w-4/5 overflow-hidden rounded-full", blockClass)}>
            {showGlints ? <SingleProtostarGlint left="70%" delay="1.2s" /> : null}
          </span>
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
              className={cn("relative block h-3 overflow-hidden rounded-full", blockClass)}
            >
              {showGlints ? (
                <SingleProtostarGlint
                  left={LINE_GLINT_POSITIONS[idx % LINE_GLINT_POSITIONS.length]}
                  delay={`${((idx * 0.45) % 1.8).toFixed(2)}s`}
                />
              ) : null}
            </span>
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
              "relative block overflow-hidden rounded-full",
              !cssHeight && "h-3",
              isLast ? "w-2/3" : "w-full",
              blockClass,
            )}
          >
            {showGlints ? (
              <SingleProtostarGlint
                left={LINE_GLINT_POSITIONS[idx % LINE_GLINT_POSITIONS.length]}
                delay={`${((idx * 0.4) % 1.6).toFixed(2)}s`}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

export function NebulaSkeletonRow({
  columns = 4,
  animated = true,
  celestialMarks = true,
  className,
  cellClassName,
}: NebulaSkeletonRowProps) {
  const { isReduced } = useStarMotion();
  const shouldAnimate = animated && !isReduced;
  const showGlints = celestialMarks && shouldAnimate;
  const blockClass = getBlockClass(shouldAnimate);
  const colCount = Math.max(1, columns);

  return (
    <tr aria-hidden="true" className={cn("border-b border-[var(--star-hairline)]", className)}>
      {Array.from({ length: colCount }).map((_, idx) => (
        <td key={idx} className={cn("px-4 py-3", cellClassName)}>
          <span
            style={{ width: COLUMN_WIDTHS[idx % COLUMN_WIDTHS.length] }}
            className={cn("relative block h-3 overflow-hidden rounded-full", blockClass)}
          >
            {showGlints ? (
              <SingleProtostarGlint
                left={LINE_GLINT_POSITIONS[idx % LINE_GLINT_POSITIONS.length]}
                delay={`${((idx * 0.45) % 1.8).toFixed(2)}s`}
              />
            ) : null}
          </span>
        </td>
      ))}
    </tr>
  );
}
