import React, { useCallback, useEffect, useId, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

type StarCSSVars = React.CSSProperties & Record<`--${string}`, string | number | undefined>;

interface BeamCoords {
  width: number;
  height: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  d: string;
}

export interface LaserTransitBeamProps {
  containerRef: React.RefObject<HTMLElement | null>;
  fromRef: React.RefObject<HTMLElement | null>;
  toRef: React.RefObject<HTMLElement | null>;
  curvature?: number;
  reverse?: boolean;
  durationSec?: number;
  strokeWidth?: number;
  className?: string;
}

export function LaserTransitBeam({
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false,
  durationSec = 2.8,
  strokeWidth = 2,
  className,
}: LaserTransitBeamProps) {
  const { isReduced } = useStarMotion();
  const rawId = useId();
  const gradientId = `star-beam-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [coords, setCoords] = useState<BeamCoords | null>(null);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const from = fromRef.current;
    const to = toRef.current;
    if (!container || !from || !to) {
      setCoords(null);
      return;
    }

    const cRect = container.getBoundingClientRect();
    const fRect = from.getBoundingClientRect();
    const tRect = to.getBoundingClientRect();

    const x1 = fRect.left - cRect.left + fRect.width / 2;
    const y1 = fRect.top - cRect.top + fRect.height / 2;
    const x2 = tRect.left - cRect.left + tRect.width / 2;
    const y2 = tRect.top - cRect.top + tRect.height / 2;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const nx = -dy / len;
    const ny = dx / len;
    const cx = mx + nx * curvature;
    const cy = my + ny * curvature;

    setCoords({
      width: cRect.width,
      height: cRect.height,
      x1,
      y1,
      x2,
      y2,
      d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
    });
  }, [containerRef, curvature, fromRef, toRef]);

  useEffect(() => {
    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => measure());
      if (containerRef.current) ro.observe(containerRef.current);
      if (fromRef.current) ro.observe(fromRef.current);
      if (toRef.current) ro.observe(toRef.current);
    }

    const onResize = () => measure();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", onResize);
    }

    return () => {
      ro?.disconnect();
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", onResize);
      }
    };
  }, [containerRef, fromRef, measure, toRef]);

  if (!coords) {
    return null;
  }

  const beamStyle: StarCSSVars | undefined = isReduced
    ? undefined
    : {
        "--star-beam-duration": `${Math.max(0.4, durationSec)}s`,
        animationDirection: reverse ? "reverse" : "normal",
      };

  return (
    <svg
      aria-hidden="true"
      width={coords.width || undefined}
      height={coords.height || undefined}
      viewBox={`0 0 ${Math.max(1, coords.width)} ${Math.max(1, coords.height)}`}
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full overflow-visible",
        className,
      )}
    >
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1={coords.x1}
          y1={coords.y1}
          x2={coords.x2}
          y2={coords.y2}
        >
          <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.15" />
          <stop offset="42%" stopColor="var(--star-accent)" stopOpacity="0.95" />
          <stop offset="55%" stopColor="var(--star-spark)" stopOpacity="1" />
          <stop offset="100%" stopColor="var(--star-accent-2)" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      {/* Base hairline track */}
      <path
        d={coords.d}
        fill="none"
        stroke="var(--star-hairline-strong)"
        strokeWidth={Math.max(1, strokeWidth * 0.75)}
        strokeLinecap="round"
      />

      {/* Glowing pulse path (static gradient path when reduced motion) */}
      <path
        d={coords.d}
        fill="none"
        pathLength={isReduced ? undefined : 100}
        stroke={`url(#${gradientId})`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={isReduced ? undefined : "24 76"}
        className={isReduced ? undefined : "star-beam-dash"}
        style={beamStyle}
      />

      {/* Endpoint anchors */}
      <circle
        cx={coords.x1}
        cy={coords.y1}
        r={Math.max(2, strokeWidth)}
        fill="var(--star-accent)"
        opacity="0.7"
      />
      <circle
        cx={coords.x2}
        cy={coords.y2}
        r={Math.max(2, strokeWidth)}
        fill="var(--star-accent-2)"
        opacity="0.7"
      />
    </svg>
  );
}

export interface LagrangeOrbitProps {
  children: React.ReactNode;
  radius?: number;
  durationSec?: number;
  reverse?: boolean;
  showTrack?: boolean;
  iconSize?: number;
  className?: string;
}

export function LagrangeOrbit({
  children,
  radius = 84,
  durationSec = 18,
  reverse = false,
  showTrack = true,
  iconSize = 36,
  className,
}: LagrangeOrbitProps) {
  const { isReduced } = useStarMotion();
  const nodes = React.Children.toArray(children);
  const count = nodes.length;
  const diameter = radius * 2 + iconSize;

  const orbitStyle: StarCSSVars | undefined = isReduced
    ? undefined
    : {
        "--star-orbit-duration": `${Math.max(1, durationSec)}s`,
      };

  return (
    <div
      className={cn("relative flex items-center justify-center", className)}
      style={{
        width: `${diameter}px`,
        height: `${diameter}px`,
      }}
    >
      {showTrack ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border border-dashed border-[var(--star-hairline-strong)] forced-colors:border-[CanvasText]"
          style={{
            width: `${radius * 2}px`,
            height: `${radius * 2}px`,
          }}
        />
      ) : null}

      <div
        className={cn(
          "absolute inset-0",
          !isReduced && "star-lagrange-orbit",
        )}
        data-reverse={!isReduced && reverse ? "true" : undefined}
        style={orbitStyle}
      >
        {nodes.map((child, index) => {
          const angleDeg = count > 0 ? (index * 360) / count - 90 : -90;
          const rad = (angleDeg * Math.PI) / 180;
          const x = Math.cos(rad) * radius;
          const y = Math.sin(rad) * radius;

          return (
            <div
              key={index}
              className="absolute top-1/2 left-1/2"
              style={{
                width: `${iconSize}px`,
                height: `${iconSize}px`,
                marginLeft: `${x - iconSize / 2}px`,
                marginTop: `${y - iconSize / 2}px`,
              }}
            >
              <div
                className={cn(
                  "flex h-full w-full items-center justify-center rounded-full border border-[var(--star-hairline-strong)]",
                  "bg-[var(--star-surface-elevated)] text-[var(--star-text)] shadow-sm",
                  "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
                  !isReduced && "star-lagrange-orbit",
                )}
                data-reverse={!isReduced && !reverse ? "true" : undefined}
                style={orbitStyle}
              >
                {child}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
