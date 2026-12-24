import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme } from "./star-provider";

type StarCSSVars = React.CSSProperties & Record<`--${string}`, string | number | undefined>;

function useCanHoverFinePointer(): boolean {
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setCanHover(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setCanHover(event.matches);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return canHover;
}

export interface GyroCardProps extends React.HTMLAttributes<HTMLDivElement> {
  maxTilt?: number;
  glare?: boolean;
  perspective?: number;
  className?: string;
  children: React.ReactNode;
}

export function GyroCard({
  maxTilt = 10,
  glare = true,
  perspective = 900,
  className,
  style,
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}: GyroCardProps) {
  const { isReduced, isVivid } = useStarMotion();
  const canHover = useCanHoverFinePointer();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<{ rx: number; ry: number; mx: number; my: number } | null>(null);

  const tiltEnabled = canHover && !isReduced;
  const effectiveMaxTilt = isVivid ? maxTilt * 1.2 : maxTilt;

  const flushStyles = useCallback(() => {
    rafRef.current = null;
    const el = cardRef.current;
    const next = pendingRef.current;
    if (!el || !next) return;
    el.style.setProperty("--gyro-rx", `${next.rx.toFixed(2)}deg`);
    el.style.setProperty("--gyro-ry", `${next.ry.toFixed(2)}deg`);
    el.style.setProperty("--mx", `${next.mx.toFixed(1)}px`);
    el.style.setProperty("--my", `${next.my.toFixed(1)}px`);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || tiltEnabled) return;
    el.style.setProperty("--gyro-rx", "0deg");
    el.style.setProperty("--gyro-ry", "0deg");
  }, [tiltEnabled]);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (tiltEnabled) {
        const el = event.currentTarget;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const mx = event.clientX - rect.left;
          const my = event.clientY - rect.top;
          const nx = (mx / rect.width) * 2 - 1;
          const ny = (my / rect.height) * 2 - 1;
          const ry = Math.max(-1, Math.min(1, nx)) * effectiveMaxTilt;
          const rx = Math.max(-1, Math.min(1, ny)) * -effectiveMaxTilt;
          pendingRef.current = { rx, ry, mx, my };
          if (rafRef.current === null) {
            if (typeof requestAnimationFrame === "function") {
              rafRef.current = requestAnimationFrame(flushStyles);
            } else {
              flushStyles();
            }
          }
        }
      }
      onPointerMove?.(event);
    },
    [effectiveMaxTilt, flushStyles, onPointerMove, tiltEnabled],
  );

  const handlePointerLeave = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      pendingRef.current = null;
      event.currentTarget.style.setProperty("--gyro-rx", "0deg");
      event.currentTarget.style.setProperty("--gyro-ry", "0deg");
      onPointerLeave?.(event);
    },
    [onPointerLeave],
  );

  const mergedStyle: StarCSSVars = {
    "--gyro-perspective": `${perspective}px`,
    "--gyro-rx": "0deg",
    "--gyro-ry": "0deg",
    transform: tiltEnabled
      ? "perspective(var(--gyro-perspective)) rotateX(var(--gyro-rx)) rotateY(var(--gyro-ry))"
      : undefined,
    transformStyle: tiltEnabled ? "preserve-3d" : undefined,
    willChange: tiltEnabled ? "transform" : undefined,
    ...style,
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={mergedStyle}
      className={cn(
        "group relative overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-plate)]",
        "transition-[transform,border-color] duration-300 ease-[var(--star-ease)] hover:border-[var(--star-hairline-strong)]",
        "hover:duration-100 forced-colors:border-[CanvasText]",
        className,
      )}
      {...rest}
    >
      {glare && !isReduced ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 forced-colors:hidden"
          style={{
            background:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--star-spark) 15%, var(--star-accent) 12%, transparent), transparent 72%)",
          }}
        />
      ) : null}

      <div className="relative z-10">{children}</div>
    </div>
  );
}

export interface OrbitalBorderProps extends React.HTMLAttributes<HTMLDivElement> {
  speedSec?: number;
  radius?: string;
  active?: boolean;
  padding?: number;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}

export function OrbitalBorder({
  speedSec,
  radius = "var(--star-radius)",
  active = true,
  padding = 1,
  className,
  innerClassName,
  style,
  children,
  ...rest
}: OrbitalBorderProps) {
  const { isReduced } = useStarMotion();
  const isAnimating = active && !isReduced;
  const safePadding = Math.max(0, padding);

  return (
    <div
      className={cn(
        "relative overflow-hidden forced-colors:border forced-colors:border-[CanvasText]",
        className,
      )}
      style={{
        borderRadius: radius,
        padding: `${safePadding}px`,
        ...style,
      }}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[inherit] forced-colors:hidden",
          isAnimating ? "star-orbit-ring-slow" : "bg-[var(--star-hairline-strong)]",
        )}
        style={
          isAnimating && speedSec !== undefined
            ? { animationDuration: `${Math.max(0.5, speedSec)}s` }
            : undefined
        }
      />

      <div
        className={cn(
          "relative z-10 h-full w-full overflow-hidden bg-[var(--star-plate)]",
          innerClassName,
        )}
        style={{
          borderRadius: `max(0px, calc(${radius} - ${safePadding}px))`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export type BentoSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface BentoResponsiveSpan {
  base?: BentoSpan;
  sm?: BentoSpan;
  md?: BentoSpan;
  lg?: BentoSpan;
  xl?: BentoSpan;
}

const BASE_COL_SPAN: Record<BentoSpan, string> = {
  1: "col-span-1",
  2: "col-span-2",
  3: "col-span-3",
  4: "col-span-4",
  5: "col-span-5",
  6: "col-span-6",
  7: "col-span-7",
  8: "col-span-8",
  9: "col-span-9",
  10: "col-span-10",
  11: "col-span-11",
  12: "col-span-12",
};

const SM_COL_SPAN: Record<BentoSpan, string> = {
  1: "sm:col-span-1",
  2: "sm:col-span-2",
  3: "sm:col-span-3",
  4: "sm:col-span-4",
  5: "sm:col-span-5",
  6: "sm:col-span-6",
  7: "sm:col-span-7",
  8: "sm:col-span-8",
  9: "sm:col-span-9",
  10: "sm:col-span-10",
  11: "sm:col-span-11",
  12: "sm:col-span-12",
};

const MD_COL_SPAN: Record<BentoSpan, string> = {
  1: "md:col-span-1",
  2: "md:col-span-2",
  3: "md:col-span-3",
  4: "md:col-span-4",
  5: "md:col-span-5",
  6: "md:col-span-6",
  7: "md:col-span-7",
  8: "md:col-span-8",
  9: "md:col-span-9",
  10: "md:col-span-10",
  11: "md:col-span-11",
  12: "md:col-span-12",
};

const LG_COL_SPAN: Record<BentoSpan, string> = {
  1: "lg:col-span-1",
  2: "lg:col-span-2",
  3: "lg:col-span-3",
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  8: "lg:col-span-8",
  9: "lg:col-span-9",
  10: "lg:col-span-10",
  11: "lg:col-span-11",
  12: "lg:col-span-12",
};

const XL_COL_SPAN: Record<BentoSpan, string> = {
  1: "xl:col-span-1",
  2: "xl:col-span-2",
  3: "xl:col-span-3",
  4: "xl:col-span-4",
  5: "xl:col-span-5",
  6: "xl:col-span-6",
  7: "xl:col-span-7",
  8: "xl:col-span-8",
  9: "xl:col-span-9",
  10: "xl:col-span-10",
  11: "xl:col-span-11",
  12: "xl:col-span-12",
};

const ROW_SPAN_MAP: Record<1 | 2 | 3, string> = {
  1: "lg:row-span-1",
  2: "lg:row-span-2",
  3: "lg:row-span-3",
};

function resolveColSpanClasses(colSpan: BentoSpan | BentoResponsiveSpan): string {
  if (typeof colSpan === "number") {
    const smSpan = Math.min(6, Math.max(2, Math.ceil(colSpan / 2))) as BentoSpan;
    return cn("col-span-1", SM_COL_SPAN[colSpan >= 8 ? 6 : smSpan], LG_COL_SPAN[colSpan]);
  }
  return cn(
    colSpan.base ? BASE_COL_SPAN[colSpan.base] : "col-span-1",
    colSpan.sm && SM_COL_SPAN[colSpan.sm],
    colSpan.md && MD_COL_SPAN[colSpan.md],
    colSpan.lg && LG_COL_SPAN[colSpan.lg],
    colSpan.xl && XL_COL_SPAN[colSpan.xl],
  );
}

export interface ConstellationBentoProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children: React.ReactNode;
}

export function ConstellationBento({
  className,
  children,
  ...rest
}: ConstellationBentoProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-6 lg:grid-cols-12",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface ConstellationBentoItemProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  colSpan?: BentoSpan | BentoResponsiveSpan;
  rowSpan?: 1 | 2 | 3;
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function ConstellationBentoItem({
  colSpan = 4,
  rowSpan,
  eyebrow,
  title,
  description,
  className,
  onPointerMove,
  children,
  ...rest
}: ConstellationBentoItemProps) {
  const { theme } = useStarTheme();
  const { isReduced } = useStarMotion();

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!isReduced) {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
      }
      onPointerMove?.(event);
    },
    [isReduced, onPointerMove],
  );

  return (
    <div
      onPointerMove={handlePointerMove}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-plate)] p-5 sm:p-6",
        "transition-[border-color] duration-250 ease-[var(--star-ease)] hover:border-[var(--star-hairline-strong)]",
        "forced-colors:border-[CanvasText]",
        resolveColSpanClasses(colSpan),
        rowSpan && ROW_SPAN_MAP[rowSpan],
        className,
      )}
      {...rest}
    >
      {!isReduced ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 forced-colors:hidden"
          style={{
            background:
              "radial-gradient(260px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--star-accent) 13%, transparent), transparent 72%)",
          }}
        />
      ) : null}

      {theme === "observatory" ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-2.5 text-[10px] leading-none text-[var(--star-accent)] opacity-55 forced-colors:hidden"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 bottom-2.5 text-[10px] leading-none text-[var(--star-accent)] opacity-55 forced-colors:hidden"
          >
            +
          </span>
        </>
      ) : null}

      {theme === "orbital" ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t border-l border-[var(--star-accent)] opacity-60 forced-colors:hidden"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r border-b border-[var(--star-accent)] opacity-60 forced-colors:hidden"
          />
        </>
      ) : null}

      <div className="relative z-10 flex h-full flex-col gap-3">
        {(eyebrow || title || description) ? (
          <header className="space-y-1.5">
            {eyebrow ? (
              <p className="font-star-mono text-[11px] tracking-widest text-[var(--star-accent)] uppercase">
                {eyebrow}
              </p>
            ) : null}
            {title ? (
              <h3 className="text-base font-medium tracking-tight text-[var(--star-text)]">
                {title}
              </h3>
            ) : null}
            {description ? (
              <p className="text-sm leading-relaxed text-[var(--star-text-muted)]">
                {description}
              </p>
            ) : null}
          </header>
        ) : null}

        {children ? <div className="flex-1">{children}</div> : null}
      </div>
    </div>
  );
}
