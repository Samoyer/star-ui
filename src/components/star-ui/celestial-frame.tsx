import React from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export type CelestialFrameRatio = "16/9" | "4/3" | "1/1" | "21/9" | "3/2" | number;

export interface CelestialFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  ratio?: CelestialFrameRatio;
  reticle?: boolean;
  cornerLabel?: React.ReactNode;
  surface?: StarSurfaceStyle;
  children?: React.ReactNode;
}

function formatAspectRatio(ratio: CelestialFrameRatio): string {
  if (typeof ratio === "number") {
    return String(ratio);
  }
  const [w, h] = ratio.split("/");
  if (w && h) {
    return `${w.trim()} / ${h.trim()}`;
  }
  return ratio;
}

export function CelestialFrame({
  ratio = "16/9",
  reticle = false,
  cornerLabel,
  surface,
  className,
  style,
  children,
  ...rest
}: CelestialFrameProps) {
  const { isVivid, isReduced } = useStarMotion();

  return (
    <div
      data-surface={surface}
      className={cn(
        "star-surface-panel group/frame relative w-full overflow-hidden rounded-[var(--star-radius)]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
      style={{ aspectRatio: formatAspectRatio(ratio), ...style }}
      {...rest}
    >
      {!isReduced ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px overflow-hidden forced-colors:hidden"
        >
          <span
            className={cn(
              "star-shimmer-rail block h-full w-1/3 bg-gradient-to-r from-transparent via-[var(--star-accent)] to-transparent",
              isVivid ? "opacity-85" : "opacity-55",
            )}
          />
        </span>
      ) : null}

      <div className="relative h-full w-full [&>img]:h-full [&>img]:w-full [&>img]:object-cover [&>video]:h-full [&>video]:w-full [&>video]:object-cover">
        {children}
      </div>

      {reticle ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 text-[var(--star-accent)]",
            isVivid ? "opacity-90" : "opacity-65",
            "forced-colors:text-[CanvasText]",
          )}
        >
          {/* Corner viewfinder brackets */}
          <span
            className={cn(
              "absolute top-2.5 left-2.5 h-3.5 w-3.5 rounded-tl-[2px] border-t border-l border-current",
              !isReduced &&
                "transition-transform duration-200 ease-[var(--star-ease)] group-hover/frame:translate-x-0.5 group-hover/frame:translate-y-0.5",
            )}
          />
          <span
            className={cn(
              "absolute top-2.5 right-2.5 h-3.5 w-3.5 rounded-tr-[2px] border-t border-r border-current",
              !isReduced &&
                "transition-transform duration-200 ease-[var(--star-ease)] group-hover/frame:-translate-x-0.5 group-hover/frame:translate-y-0.5",
            )}
          />
          <span
            className={cn(
              "absolute bottom-2.5 left-2.5 h-3.5 w-3.5 rounded-bl-[2px] border-b border-l border-current",
              !isReduced &&
                "transition-transform duration-200 ease-[var(--star-ease)] group-hover/frame:translate-x-0.5 group-hover/frame:-translate-y-0.5",
            )}
          />
          <span
            className={cn(
              "absolute right-2.5 bottom-2.5 h-3.5 w-3.5 rounded-br-[2px] border-r border-b border-current",
              !isReduced &&
                "transition-transform duration-200 ease-[var(--star-ease)] group-hover/frame:-translate-x-0.5 group-hover/frame:-translate-y-0.5",
            )}
          />

          {/* Subtle center observatory crosshair */}
          <span className="absolute top-1/2 left-1/2 h-px w-4 -translate-x-1/2 -translate-y-1/2 bg-current opacity-35" />
          <span className="absolute top-1/2 left-1/2 h-4 w-px -translate-x-1/2 -translate-y-1/2 bg-current opacity-35" />
          <span
            className={cn(
              "absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current opacity-65",
              !isReduced && "star-breathe",
            )}
          />
        </div>
      ) : null}

      {cornerLabel ? (
        <span
          className={cn(
            "pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-[calc(var(--star-radius-control)-2px)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_78%,transparent)] px-2 py-0.5 font-star-mono text-[10px] font-medium tracking-wider text-[var(--star-text-muted)] uppercase backdrop-blur-sm",
            reticle && "top-4 left-4",
            "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          )}
        >
          {cornerLabel}
        </span>
      ) : null}
    </div>
  );
}
