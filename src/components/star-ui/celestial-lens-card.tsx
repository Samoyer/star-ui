import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { useStarMotion } from "./star-provider";

export interface CelestialLensCardProps {
  children: React.ReactNode;
  zoom?: number;
  lensSize?: number;
  className?: string;
}

interface PointerState {
  x: number;
  y: number;
  width: number;
  height: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function CelestialLensCard({
  children,
  zoom = 1.6,
  lensSize = 132,
  className,
}: CelestialLensCardProps) {
  const { isReduced, isVivid } = useStarMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const pointerRef = useRef<PointerState | null>(null);

  const [canUseLens, setCanUseLens] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const safeZoom = clamp(zoom, 1.05, 4);
  const safeLensSize = clamp(lensSize, 64, 320);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      setCanUseLens(false);
      return;
    }

    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      setCanUseLens(mq.matches);
      if (!mq.matches) {
        setHovered(false);
      }
    };
    update();

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }

    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const applyLensTransform = useCallback(() => {
    rafRef.current = null;
    const state = pointerRef.current;
    const lensEl = lensRef.current;
    const mirrorEl = mirrorRef.current;
    if (!state || !lensEl || !mirrorEl) return;

    const half = safeLensSize / 2;
    const cx = clamp(state.x, 0, state.width);
    const cy = clamp(state.y, 0, state.height);

    lensEl.style.transform = `translate3d(${cx - half}px, ${cy - half}px, 0)`;
    mirrorEl.style.transformOrigin = `${cx}px ${cy}px`;
    mirrorEl.style.transform = `translate3d(${half - cx}px, ${half - cy}px, 0) scale(${safeZoom})`;
  }, [safeLensSize, safeZoom]);

  const scheduleUpdate = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(applyLensTransform);
    }
  }, [applyLensTransform]);

  useEffect(() => {
    if (hovered && pointerRef.current) {
      scheduleUpdate();
    }
  }, [hovered, scheduleUpdate]);

  const activeLens = canUseLens && !isReduced;

  const handlePointerEnter = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!activeLens || event.pointerType === "touch") return;
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;

      pointerRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        width: rect.width,
        height: rect.height,
      };
      setDimensions({ width: rect.width, height: rect.height });
      setHovered(true);
      scheduleUpdate();
    },
    [activeLens, scheduleUpdate],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!activeLens || event.pointerType === "touch") return;
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;

      pointerRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        width: rect.width,
        height: rect.height,
      };

      if (!hovered) {
        setDimensions({ width: rect.width, height: rect.height });
        setHovered(true);
      } else if (
        Math.abs(rect.width - dimensions.width) > 1 ||
        Math.abs(rect.height - dimensions.height) > 1
      ) {
        setDimensions({ width: rect.width, height: rect.height });
      }

      scheduleUpdate();
    },
    [activeLens, dimensions.height, dimensions.width, hovered, scheduleUpdate],
  );

  const handlePointerLeave = useCallback(() => {
    setHovered(false);
    pointerRef.current = null;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={cn(
        "relative overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)]",
        "transition-colors duration-200 hover:border-[var(--star-border-strong)]",
        activeLens && "cursor-crosshair",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {/* Base content */}
      <div className="relative z-0 h-full w-full">{children}</div>

      {/* Optical magnifier lens overlay */}
      {activeLens && hovered && dimensions.width > 0 && dimensions.height > 0 && (
        <div
          ref={lensRef}
          aria-hidden="true"
          style={{
            width: safeLensSize,
            height: safeLensSize,
            boxShadow: isVivid
              ? "0 0 0 1px color-mix(in oklab, var(--star-accent) 65%, white 20%), 0 0 36px -6px color-mix(in oklab, var(--star-accent) 70%, transparent), inset 0 0 24px color-mix(in oklab, var(--star-spark) 22%, transparent)"
              : "0 0 0 1px color-mix(in oklab, var(--star-accent) 50%, white 12%), 0 0 24px -8px color-mix(in oklab, var(--star-accent) 52%, transparent), inset 0 0 18px color-mix(in oklab, var(--star-spark) 14%, transparent)",
          }}
          className="pointer-events-none absolute left-0 top-0 z-20 overflow-hidden rounded-full bg-[var(--star-bg-elevated)] forced-colors:border forced-colors:border-[Highlight]"
        >
          {/* Magnified mirror content */}
          <div
            ref={mirrorRef}
            style={{
              width: dimensions.width,
              height: dimensions.height,
            }}
            className="pointer-events-none absolute left-0 top-0 select-none will-change-transform"
          >
            {children}
          </div>

          {/* Specular glass rim sheen */}
          <div
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                "radial-gradient(circle at 28% 24%, color-mix(in oklab, var(--star-spark) 24%, transparent) 0%, transparent 46%), radial-gradient(circle at 50% 50%, transparent 62%, color-mix(in oklab, var(--star-accent) 18%, transparent) 100%)",
            }}
          />

          {/* Subtle optical reticle hairlines */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)]" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)]" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[color-mix(in_oklab,var(--star-spark)_55%,transparent)]" />
        </div>
      )}
    </div>
  );
}
