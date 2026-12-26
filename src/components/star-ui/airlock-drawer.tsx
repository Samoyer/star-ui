import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { type StarSurfaceStyle, useStarMotion } from "./star-provider";

export type AirlockDrawerReveal = "rift" | "photon" | "eclipse" | "hologram";

export interface AirlockDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  side?: "left" | "right" | "bottom";
  size?: "sm" | "md" | "lg";
  /** Starry emergence choreography: rift (stargate slit), photon (starlight beam), eclipse (lensing iris), hologram (focus lock). */
  reveal?: AirlockDrawerReveal;
  /** Floating star-cabin geometry with breathing inset & full rounded corners (default true). */
  floating?: boolean;
  /** Optional trigger element ref so `reveal="photon"` launches directly from the button center. */
  triggerRef?: React.RefObject<HTMLElement | null>;
  /** Optional explicit viewport origin coordinates for `reveal="photon"`. */
  originPoint?: { x: number; y: number } | null;
  /** Optional local surface material override ("void" | "glass" | "plate"). */
  surface?: StarSurfaceStyle;
  closeOnBackdrop?: boolean;
  hideCloseButton?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const HORIZONTAL_SIZES: Record<"sm" | "md" | "lg", string> = {
  sm: "min(340px, calc(100% - var(--star-drawer-margin, 12px) * 2))",
  md: "min(440px, calc(100% - var(--star-drawer-margin, 12px) * 2))",
  lg: "min(640px, calc(100% - var(--star-drawer-margin, 12px) * 2))",
};

const BOTTOM_MAX_HEIGHTS: Record<"sm" | "md" | "lg", string> = {
  sm: "min(42dvh, 340px)",
  md: "min(62dvh, 520px)",
  lg: "min(86dvh, 720px)",
};

const REVEAL_EYEBROW: Record<AirlockDrawerReveal, string> = {
  rift: "STARGATE · RIFT",
  photon: "PHOTON · WARP",
  eclipse: "GRAVITY · ECLIPSE",
  hologram: "OPTICS · LOCKED",
};

interface PhotonTrajectory {
  id: number;
  vw: number;
  vh: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  angleDeg: number;
  tailLength: number;
}

interface EclipseMetrics {
  id: number;
  w: number;
  h: number;
  ox: number;
  oy: number;
  maxR: number;
}

export function AirlockDrawer({
  open,
  onOpenChange,
  title,
  description,
  side = "right",
  size = "md",
  reveal = "rift",
  floating = true,
  triggerRef,
  originPoint,
  surface,
  closeOnBackdrop = true,
  hideCloseButton = false,
  footer,
  children,
  className,
}: AirlockDrawerProps) {
  const { isReduced, isVivid } = useStarMotion();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const prevOpenRef = useRef(false);
  const burstSeqRef = useRef(0);
  const [sealing, setSealing] = useState(false);
  const [photonFlight, setPhotonFlight] = useState<PhotonTrajectory | null>(null);
  const [eclipseMetrics, setEclipseMetrics] = useState<EclipseMetrics | null>(null);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const descId = `${baseId}-desc`;

  // Open/close native <dialog> and capture real viewport geometry before paint
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = open;

    if (!dialog) return;

    if (!open) {
      setSealing(false);
      setPhotonFlight(null);
      setEclipseMetrics(null);
      if (dialog.open) {
        dialog.close();
      }
      return;
    }

    // Capture trigger origin BEFORE showModal() shifts focus into the dialog
    let capturedOrigin: { x: number; y: number } | null = null;
    if (!wasOpen && !isReduced && typeof window !== "undefined") {
      if (originPoint) {
        capturedOrigin = originPoint;
      } else {
        const triggerEl =
          triggerRef?.current ??
          (document.activeElement instanceof HTMLElement &&
          document.activeElement !== document.body &&
          document.activeElement !== dialog
            ? document.activeElement
            : null);
        if (triggerEl) {
          const r = triggerEl.getBoundingClientRect();
          if (r.width > 0 || r.height > 0) {
            capturedOrigin = { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
          }
        }
      }
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    if (!wasOpen && !isReduced && typeof window !== "undefined") {
      burstSeqRef.current += 1;
      const burstId = burstSeqRef.current;
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const dialogRect = dialog.getBoundingClientRect();
      const hasRect = dialogRect.width > 0 && dialogRect.height > 0;
      const cabinW = hasRect ? dialogRect.width : side === "bottom" ? Math.min(vw - 24, 960) : 440;
      const cabinH = hasRect ? dialogRect.height : side === "bottom" ? 420 : vh - 24;

      setSealing(true);

      if (reveal === "photon") {
        const ex = hasRect
          ? dialogRect.left + dialogRect.width * 0.5
          : side === "left"
            ? cabinW * 0.5 + 12
            : side === "bottom"
              ? vw * 0.5
              : vw - cabinW * 0.5 - 12;
        const ey = hasRect
          ? dialogRect.top + dialogRect.height * 0.42
          : side === "bottom"
            ? vh - cabinH * 0.5 - 12
            : vh * 0.42;

        const sx =
          capturedOrigin?.x ??
          (side === "right" ? vw * 0.35 : side === "left" ? vw * 0.65 : vw * 0.5);
        const sy = capturedOrigin?.y ?? vh * 0.48;
        const dx = ex - sx;
        const dy = ey - sy;
        const dist = Math.hypot(dx, dy);
        const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
        const tailLength = Math.min(110, Math.max(44, dist * 0.22));

        setPhotonFlight({
          id: burstId,
          vw,
          vh,
          sx,
          sy,
          ex,
          ey,
          angleDeg,
          tailLength,
        });
        setEclipseMetrics(null);
      } else if (reveal === "eclipse") {
        const ox = side === "left" ? cabinW * 0.06 : side === "bottom" ? cabinW * 0.5 : cabinW * 0.94;
        const oy = side === "bottom" ? cabinH * 0.94 : cabinH * 0.16;
        const maxR = Math.hypot(Math.max(ox, cabinW - ox), Math.max(oy, cabinH - oy)) * 1.08;
        setEclipseMetrics({ id: burstId, w: cabinW, h: cabinH, ox, oy, maxR });
        setPhotonFlight(null);
      } else {
        setPhotonFlight(null);
        setEclipseMetrics(null);
      }

      const clearMs = reveal === "rift" ? 500 : 420;
      const timer = window.setTimeout(() => {
        setSealing(false);
        setPhotonFlight(null);
        setEclipseMetrics(null);
      }, clearMs);
      return () => window.clearTimeout(timer);
    }
  }, [open, isReduced, reveal, side, originPoint, triggerRef]);

  // Native close event sync + stale returnValue reset
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onOpenChange(false);
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onOpenChange]);

  // Safari fallback for `closedby="any"` using bounding rect + press-and-release outside check
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !closeOnBackdrop) return;
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [closeOnBackdrop]);

  const dialogSizeStyle: React.CSSProperties =
    side === "bottom"
      ? { maxHeight: BOTTOM_MAX_HEIGHTS[size] }
      : { width: HORIZONTAL_SIZES[size] };

  const cabinSafeAreaStyle: React.CSSProperties =
    side === "bottom"
      ? {
          paddingBottom: "var(--star-safe-bottom)",
          paddingLeft: "var(--star-safe-left)",
          paddingRight: "var(--star-safe-right)",
        }
      : side === "left"
        ? {
            paddingTop: "var(--star-safe-top)",
            paddingBottom: "var(--star-safe-bottom)",
            paddingLeft: "var(--star-safe-left)",
          }
        : {
            paddingTop: "var(--star-safe-top)",
            paddingBottom: "var(--star-safe-bottom)",
            paddingRight: "var(--star-safe-right)",
          };

  const edgeHairlineClass =
    side === "right"
      ? "inset-y-0 left-0 w-px"
      : side === "left"
        ? "inset-y-0 right-0 w-px"
        : "inset-x-0 top-0 h-px";

  const edgeGradient =
    side === "bottom"
      ? "linear-gradient(90deg, transparent 0%, var(--star-accent) 36%, var(--star-spark) 50%, var(--star-accent-2) 64%, transparent 100%)"
      : "linear-gradient(180deg, transparent 0%, var(--star-accent) 36%, var(--star-spark) 50%, var(--star-accent-2) 64%, transparent 100%)";

  const wavefrontClass =
    side === "left"
      ? "star-airlock-wavefront-ltr inset-y-0 left-0 w-28"
      : side === "bottom"
        ? "star-airlock-wavefront-btt inset-x-0 bottom-0 h-28"
        : "star-airlock-wavefront-rtl inset-y-0 right-0 w-28";

  const wavefrontGradient =
    side === "left"
      ? "linear-gradient(90deg, transparent 0%, color-mix(in oklab, var(--star-accent) 26%, transparent) 62%, color-mix(in oklab, var(--star-spark) 72%, transparent) 92%, transparent 100%)"
      : side === "bottom"
        ? "linear-gradient(0deg, transparent 0%, color-mix(in oklab, var(--star-accent) 26%, transparent) 62%, color-mix(in oklab, var(--star-spark) 72%, transparent) 92%, transparent 100%)"
        : "linear-gradient(270deg, transparent 0%, color-mix(in oklab, var(--star-accent) 26%, transparent) 62%, color-mix(in oklab, var(--star-spark) 72%, transparent) 92%, transparent 100%)";

  return (
    <dialog
      ref={dialogRef}
      data-side={side}
      data-size={size}
      data-reveal={reveal}
      data-floating={floating ? "true" : "false"}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      style={dialogSizeStyle}
      {...({ closedby: closeOnBackdrop ? "any" : "closerequest" } as Record<string, string>)}
      className={cn("star-airlock-drawer", className)}
    >
      {/* Top-Layer Photon Beam Warp overlay (renders ABOVE ::backdrop so the star shines at full brilliance) */}
      {open && sealing && reveal === "photon" && photonFlight && !isReduced ? (
        <svg
          aria-hidden="true"
          data-drawer-photon="true"
          viewBox={`0 0 ${photonFlight.vw} ${photonFlight.vh}`}
          className="pointer-events-none fixed inset-0 z-30 h-dvh w-screen overflow-visible forced-colors:hidden"
        >
          <defs>
            <radialGradient id={`${baseId}-p-halo`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--star-spark)" stopOpacity="0.98" />
              <stop offset="40%" stopColor="var(--star-accent)" stopOpacity="0.6" />
              <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${baseId}-p-tail`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0" />
              <stop offset="55%" stopColor="var(--star-accent)" stopOpacity="0.64" />
              <stop offset="100%" stopColor="var(--star-spark)" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Launch ignition pulse at trigger button */}
          <motion.circle
            key={`launch-${photonFlight.id}`}
            cx={photonFlight.sx}
            cy={photonFlight.sy}
            fill="none"
            stroke="var(--star-spark)"
            strokeWidth={1.5}
            initial={{ r: 3, opacity: 0.9 }}
            animate={{ r: 22, opacity: 0 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Velocity-locked 4-point starlight photon + tapered comet tail */}
          <motion.g
            key={`beam-${photonFlight.id}`}
            initial={{ x: photonFlight.sx, y: photonFlight.sy, opacity: 0, scale: 0.55 }}
            animate={{
              x: photonFlight.ex,
              y: photonFlight.ey,
              opacity: [0, 1, 1, 0],
              scale: [0.55, 1.25, 1.05, 0.5],
            }}
            transition={{
              duration: 0.115,
              ease: [0.16, 1, 0.3, 1],
              opacity: { duration: 0.115, times: [0, 0.12, 0.85, 1], ease: "linear" },
            }}
          >
            <g transform={`rotate(${photonFlight.angleDeg.toFixed(1)})`}>
              <motion.path
                d={`M ${(-photonFlight.tailLength).toFixed(1)} 0 Q ${(-photonFlight.tailLength * 0.32).toFixed(1)} ${isVivid ? -4.2 : -3.2} 0 0 Q ${(-photonFlight.tailLength * 0.32).toFixed(1)} ${isVivid ? 4.2 : 3.2} ${(-photonFlight.tailLength).toFixed(1)} 0 Z`}
                fill={`url(#${baseId}-p-tail)`}
                initial={{ scaleX: 0.25 }}
                animate={{ scaleX: [0.25, 1.18, 0.3] }}
                transition={{ duration: 0.115, times: [0, 0.48, 1], ease: "easeOut" }}
              />
              <circle r={isVivid ? 15 : 12} fill={`url(#${baseId}-p-halo)`} />
              <path
                d="M 0 -7 L 1.6 -1.6 L 7 0 L 1.6 1.6 L 0 7 L -1.6 1.6 L -7 0 L -1.6 -1.6 Z"
                fill="var(--star-spark)"
              />
              <circle r="2.6" fill="#ffffff" />
            </g>
          </motion.g>

          {/* Touchdown starburst right as the star-cabin radially unfolds */}
          <motion.circle
            key={`impact-${photonFlight.id}`}
            cx={photonFlight.ex}
            cy={photonFlight.ey}
            fill={`url(#${baseId}-p-halo)`}
            initial={{ r: 4, opacity: 0 }}
            animate={{ r: [4, 42, 68], opacity: [0, 0.92, 0] }}
            transition={{ duration: 0.21, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.circle
            key={`impact-ring-${photonFlight.id}`}
            cx={photonFlight.ex}
            cy={photonFlight.ey}
            fill="none"
            stroke="color-mix(in oklab, var(--star-spark) 80%, var(--star-accent))"
            strokeWidth={1.5}
            initial={{ r: 6, opacity: 0 }}
            animate={{ r: [6, 56, 84], opacity: [0, 0.85, 0] }}
            transition={{ duration: 0.22, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      ) : null}

      {/* Inner Star-Cabin Container */}
      <div
        data-surface={surface}
        style={cabinSafeAreaStyle}
        className="star-airlock-cabin"
      >
        {/* Glowing inner airlock edge hairline */}
        <span
          aria-hidden="true"
          className={cn("pointer-events-none absolute z-10", edgeHairlineClass)}
          style={{
            background: edgeGradient,
            boxShadow: "0 0 14px color-mix(in oklab, var(--star-accent) 55%, transparent)",
          }}
        />

        {/* Converging Dual-Hatch Laser Interlock seam pulse (active on open; drives rift ignition) */}
        {open && sealing && !isReduced ? (
          <>
            <span
              aria-hidden="true"
              className={cn(
                "star-airlock-seal-top pointer-events-none absolute z-20 forced-colors:hidden",
                side === "bottom"
                  ? "inset-x-0 top-0 h-[2px]"
                  : side === "left"
                    ? "top-0 right-0 h-1/2 w-[2px]"
                    : "top-0 left-0 h-1/2 w-[2px]",
              )}
              style={{
                background:
                  side === "bottom"
                    ? "linear-gradient(90deg, transparent 0%, var(--star-accent) 28%, var(--star-spark) 50%, var(--star-accent-2) 72%, transparent 100%)"
                    : "linear-gradient(180deg, transparent 0%, var(--star-accent) 55%, var(--star-spark) 100%)",
                boxShadow: "0 0 18px color-mix(in oklab, var(--star-spark) 70%, transparent)",
              }}
            />
            <span
              aria-hidden="true"
              className={cn(
                "star-airlock-seal-bottom pointer-events-none absolute z-20 forced-colors:hidden",
                side === "bottom"
                  ? "inset-x-0 bottom-0 h-[2px]"
                  : side === "left"
                    ? "right-0 bottom-0 h-1/2 w-[2px]"
                    : "bottom-0 left-0 h-1/2 w-[2px]",
              )}
              style={{
                background:
                  side === "bottom"
                    ? "linear-gradient(90deg, transparent 0%, var(--star-accent-2) 28%, var(--star-spark) 50%, var(--star-accent) 72%, transparent 100%)"
                    : "linear-gradient(0deg, transparent 0%, var(--star-accent-2) 55%, var(--star-spark) 100%)",
                boxShadow: "0 0 18px color-mix(in oklab, var(--star-spark) 70%, transparent)",
              }}
            />
          </>
        ) : null}

        {/* Mode 1 (rift): Luminous optical wavefront sweeping across the cabin */}
        {open && sealing && reveal === "rift" && !isReduced ? (
          <span
            aria-hidden="true"
            data-drawer-rift="true"
            className={cn("pointer-events-none absolute z-20 forced-colors:hidden", wavefrontClass)}
            style={{ background: wavefrontGradient }}
          />
        ) : null}

        {/* Mode 3 (eclipse): Expanding Gravitational Einstein Lensing Ring */}
        {open && sealing && reveal === "eclipse" && eclipseMetrics && !isReduced ? (
          <svg
            aria-hidden="true"
            data-drawer-eclipse="true"
            viewBox={`0 0 ${eclipseMetrics.w} ${eclipseMetrics.h}`}
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible forced-colors:hidden"
          >
            <motion.circle
              key={`ec-aura-${eclipseMetrics.id}`}
              cx={eclipseMetrics.ox}
              cy={eclipseMetrics.oy}
              fill="none"
              stroke="color-mix(in oklab, var(--star-accent) 70%, transparent)"
              strokeWidth={isVivid ? 7 : 4.5}
              initial={{ r: 4, opacity: 0.85 }}
              animate={{ r: eclipseMetrics.maxR, opacity: [0.85, 0.65, 0] }}
              transition={{ duration: 0.295, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.circle
              key={`ec-rim-${eclipseMetrics.id}`}
              cx={eclipseMetrics.ox}
              cy={eclipseMetrics.oy}
              fill="none"
              stroke="var(--star-spark)"
              strokeWidth={1.6}
              initial={{ r: 4, opacity: 1 }}
              animate={{ r: eclipseMetrics.maxR, opacity: [1, 0.9, 0] }}
              transition={{ duration: 0.295, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.circle
              key={`ec-core-${eclipseMetrics.id}`}
              cx={eclipseMetrics.ox}
              cy={eclipseMetrics.oy}
              fill="var(--star-spark)"
              initial={{ r: 5, opacity: 0.95 }}
              animate={{ r: 18, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
        ) : null}

        {/* Mode 4 (hologram): Telescope Optical Focus Scanline + Corner Reticle Lock */}
        {open && sealing && reveal === "hologram" && !isReduced ? (
          <div
            aria-hidden="true"
            data-drawer-hologram="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden forced-colors:hidden"
          >
            <span
              className="star-airlock-focus-scan absolute inset-x-0 top-0 h-16"
              style={{
                background:
                  "linear-gradient(180deg, transparent 0%, color-mix(in oklab, var(--star-accent) 22%, transparent) 64%, color-mix(in oklab, var(--star-spark) 75%, transparent) 92%, transparent 100%)",
              }}
            />
            <motion.span
              initial={{ opacity: 0.95 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.26, ease: "easeOut" }}
              className="absolute inset-2.5 rounded-[calc(var(--star-drawer-radius)-6px)] border border-[color-mix(in_oklab,var(--star-spark)_38%,transparent)]"
            />
          </div>
        ) : null}

        {side === "bottom" ? (
          <div
            aria-hidden="true"
            className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--star-border-strong)]"
          />
        ) : null}

        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--star-border)] px-6 py-5">
          <div className="min-w-0 space-y-1">
            <div
              aria-hidden="true"
              className="font-star-mono inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.16em] text-[var(--star-accent)] uppercase opacity-85"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--star-spark)]" />
              <span>{REVEAL_EYEBROW[reveal]}</span>
            </div>
            <h2
              id={titleId}
              className="font-star-display text-xl font-semibold tracking-tight text-[var(--star-text)]"
            >
              {title}
            </h2>
            {description ? (
              <p id={descId} className="text-sm leading-relaxed text-[var(--star-text-muted)]">
                {description}
              </p>
            ) : null}
          </div>

          {!hideCloseButton ? (
            <button
              type="button"
              aria-label="关闭抽屉"
              onClick={() => dialogRef.current?.close()}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] transition-[color,border-color,background-color] duration-150 hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[var(--star-text)]">
          {children}
        </div>

        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_65%,transparent)] px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
