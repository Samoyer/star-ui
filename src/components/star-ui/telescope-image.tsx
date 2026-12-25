import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Aperture,
  Crosshair,
  ImageOff,
  Maximize2,
  RotateCw,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { NebulaSkeleton } from "./nebula-skeleton";
import { useStarMotion } from "./star-provider";

export type TelescopeSpectralBand = "visible" | "negative" | "h-alpha";

export interface TelescopeImageProps {
  src: string;
  alt: string;
  fallback?: React.ReactNode;
  caption?: React.ReactNode;
  zoomable?: boolean;
  aspectRatio?: string;
  defaultReticle?: boolean;
  baseFovArcmin?: number;
  className?: string;
  imgClassName?: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

const SPECTRAL_BAND_ORDER: TelescopeSpectralBand[] = ["visible", "negative", "h-alpha"];

const SPECTRAL_BAND_META: Record<
  TelescopeSpectralBand,
  { label: string; title: string; filter?: string }
> = {
  visible: {
    label: "VIS",
    title: "可见光波段",
  },
  negative: {
    label: "INV",
    title: "反色增强波段",
    filter: "invert(1) hue-rotate(180deg) contrast(1.08)",
  },
  "h-alpha": {
    label: "H-α",
    title: "氢 α 窄带波段",
    filter: "grayscale(1) sepia(1) hue-rotate(-36deg) saturate(3.2) contrast(1.18) brightness(0.95)",
  },
};

const RETICLE_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z * 100) / 100));
}

export function TelescopeImage({
  src,
  alt,
  fallback,
  caption,
  zoomable = true,
  aspectRatio,
  defaultReticle = true,
  baseFovArcmin = 60,
  className,
  imgClassName,
}: TelescopeImageProps) {
  const { isReduced } = useStarMotion();
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showReticle, setShowReticle] = useState(defaultReticle);
  const [band, setBand] = useState<TelescopeSpectralBand>("visible");
  const [bandFlashKey, setBandFlashKey] = useState(0);
  const [isBandFlashing, setIsBandFlashing] = useState(false);
  const bandFlashTimerRef = useRef<number | null>(null);

  const safeBaseFov = Number.isFinite(baseFovArcmin) && baseFovArcmin > 0 ? baseFovArcmin : 60;
  const bandMeta = SPECTRAL_BAND_META[band];

  useEffect(() => {
    return () => {
      if (bandFlashTimerRef.current !== null) {
        window.clearTimeout(bandFlashTimerRef.current);
      }
    };
  }, []);

  const cycleBand = useCallback(() => {
    setBand((prev) => {
      const idx = SPECTRAL_BAND_ORDER.indexOf(prev);
      return SPECTRAL_BAND_ORDER[(idx + 1) % SPECTRAL_BAND_ORDER.length];
    });
    if (!isReduced) {
      if (bandFlashTimerRef.current !== null) {
        window.clearTimeout(bandFlashTimerRef.current);
      }
      setBandFlashKey((k) => k + 1);
      setIsBandFlashing(true);
      bandFlashTimerRef.current = window.setTimeout(() => {
        setIsBandFlashing(false);
        bandFlashTimerRef.current = null;
      }, 460);
    }
  }, [isReduced]);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  // Reset image status when src changes
  useEffect(() => {
    setHasError(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  const resetTransform = useCallback(() => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }, []);

  const openLightbox = useCallback(() => {
    if (!zoomable || hasError) return;
    resetTransform();
    setLightboxOpen(true);
  }, [zoomable, hasError, resetTransform]);

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  // Sync native <dialog> top-layer modal open/close
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxOpen) {
      wasOpenRef.current = true;
      if (!dialog.open && typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    } else {
      if (dialog.open && typeof dialog.close === "function") {
        dialog.close();
      }
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef.current?.focus();
      }
    }
  }, [lightboxOpen]);

  // Attach non-passive native wheel listener so preventDefault() blocks scroll cleanly
  useEffect(() => {
    if (!lightboxOpen) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onNativeWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoom((prev) => clampZoom(prev + delta));
    };
    viewport.addEventListener("wheel", onNativeWheel, { passive: false });
    return () => {
      viewport.removeEventListener("wheel", onNativeWheel);
    };
  }, [lightboxOpen]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      origX: offset.x,
      origY: offset.y,
    };
    if (typeof event.currentTarget.setPointerCapture === "function") {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // ignore synthetic events
      }
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = event.clientX - dragStateRef.current.startX;
    const dy = event.clientY - dragStateRef.current.startY;
    setOffset({
      x: dragStateRef.current.origX + dx,
      y: dragStateRef.current.origY + dy,
    });
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current.active = false;
    if (
      typeof event.currentTarget.hasPointerCapture === "function" &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const frameStyle: React.CSSProperties | undefined = aspectRatio
    ? { aspectRatio }
    : undefined;

  const mediaContent = hasError ? (
    fallback ?? (
      <div className="flex h-full min-h-[160px] w-full flex-col items-center justify-center gap-2 bg-[var(--star-surface)] p-6 text-center text-[var(--star-text-muted)]">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)]">
          <ImageOff className="h-5 w-5 text-[var(--star-text-faint)]" aria-hidden="true" />
        </div>
        <span className="text-xs">影像信号中断</span>
        {alt ? <span className="max-w-[240px] truncate text-[11px] text-[var(--star-text-faint)]">{alt}</span> : null}
      </div>
    )
  ) : (
    <>
      {!loaded ? (
        <NebulaSkeleton
          variant="rect"
          className="absolute inset-0 h-full w-full rounded-none border-0"
        />
      ) : null}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setHasError(true);
          setLoaded(false);
        }}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-300",
          loaded ? "opacity-100" : "opacity-0",
          imgClassName,
        )}
      />
      {zoomable && loaded ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-bg)_75%,transparent)] text-[var(--star-text)] opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      ) : null}
    </>
  );

  return (
    <figure className={cn("m-0 flex flex-col gap-2", className)}>
      {zoomable && !hasError ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={openLightbox}
          aria-label={`放大查看 ${alt}`}
          style={frameStyle}
          className={cn(
            "group relative block w-full cursor-zoom-in overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-0 text-left",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)] forced-colors:border-[CanvasText]",
          )}
        >
          {mediaContent}
        </button>
      ) : (
        <div
          style={frameStyle}
          className="relative w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] forced-colors:border-[CanvasText]"
        >
          {mediaContent}
        </div>
      )}

      {caption ? (
        <figcaption className="text-center text-xs text-[var(--star-text-muted)]">
          {caption}
        </figcaption>
      ) : null}

      {/* Native <dialog> Top-Layer Lightbox: NEVER put `relative` on <dialog>! */}
      <dialog
        ref={dialogRef}
        aria-label={alt || "影像预览"}
        onCancel={(event) => {
          event.preventDefault();
          closeLightbox();
        }}
        onClose={() => {
          setLightboxOpen(false);
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            closeLightbox();
          }
        }}
        className="fixed inset-0 m-auto h-[100dvh] max-h-none w-[100vw] max-w-none border-0 bg-[rgba(3,6,18,0.88)] p-0 text-[var(--star-text)] backdrop-blur-xl backdrop:bg-transparent forced-colors:bg-[Canvas]"
      >
        <div className="relative flex h-full w-full flex-col">
          {/* Top toolbar */}
          <div className="z-20 flex items-center justify-between gap-4 border-b border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_76%,transparent)] px-4 py-3 backdrop-blur-md">
            <span className="min-w-0 truncate text-sm font-medium text-[var(--star-text)]">
              {alt}
            </span>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label="缩小"
                disabled={zoom <= MIN_ZOOM}
                onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)] hover:text-[var(--star-text)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="font-star-mono min-w-[3.25rem] text-center text-xs text-[var(--star-text)]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="放大"
                disabled={zoom >= MAX_ZOOM}
                onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)] hover:text-[var(--star-text)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="旋转 90 度"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)] hover:text-[var(--star-text)]"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="重置视图"
                onClick={resetTransform}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)] hover:text-[var(--star-text)]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="切换目镜分划尺"
                aria-pressed={showReticle}
                title={showReticle ? "隐藏目镜分划尺" : "显示目镜分划尺"}
                onClick={() => setShowReticle((prev) => !prev)}
                className={cn(
                  "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border transition-colors",
                  isReduced && "transition-none",
                  showReticle
                    ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_18%,var(--star-surface))] text-[var(--star-accent)]"
                    : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)] hover:text-[var(--star-text)]",
                  "forced-colors:border-[ButtonText]",
                )}
              >
                <Crosshair className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="切换观测波段"
                title={`当前：${bandMeta.title}（点击切换）`}
                onClick={cycleBand}
                className={cn(
                  "font-star-mono inline-flex h-8 min-w-[3.4rem] cursor-pointer items-center justify-center gap-1 rounded-[var(--star-radius-control)] border px-2 text-[11px] font-medium transition-colors",
                  isReduced && "transition-none",
                  band !== "visible"
                    ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_18%,var(--star-surface))] text-[var(--star-accent)]"
                    : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)] hover:text-[var(--star-text)]",
                  "forced-colors:border-[ButtonText]",
                )}
              >
                <Aperture className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{bandMeta.label}</span>
              </button>
              <button
                type="button"
                aria-label="关闭预览"
                onClick={closeLightbox}
                className="ml-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] text-[var(--star-text)] hover:border-[var(--star-accent)] hover:text-[var(--star-accent)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive viewport */}
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={cn(
              "relative flex min-h-0 flex-1 cursor-grab items-center justify-center overflow-hidden p-6 select-none active:cursor-grabbing",
              lightboxOpen && !isReduced && "star-aperture-in",
            )}
          >
            {lightboxOpen ? (
              <img
                src={src}
                alt={alt}
                draggable={false}
                data-spectral-band={band}
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
                  filter: bandMeta.filter,
                }}
                className={cn(
                  "max-h-full max-w-full rounded-[var(--star-radius-control)] object-contain shadow-2xl ease-out",
                  !isReduced && "transition-transform duration-150",
                )}
              />
            ) : null}

            {/* Brief spectral-band shutter flare pulse */}
            {lightboxOpen && isBandFlashing && !isReduced ? (
              <div
                key={bandFlashKey}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden forced-colors:hidden"
              >
                <span
                  className="star-flare-burst h-64 w-64 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, color-mix(in oklab, var(--star-spark) 40%, transparent) 0%, color-mix(in oklab, var(--star-accent) 22%, transparent) 42%, transparent 72%)",
                    boxShadow: "0 0 0 1px color-mix(in oklab, var(--star-accent) 55%, transparent)",
                  }}
                />
              </div>
            ) : null}

            {/* Observatory Eyepiece Reticle HUD */}
            {lightboxOpen && showReticle ? (
              <div
                data-reticle-hud="true"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden forced-colors:hidden"
              >
                <svg
                  viewBox="0 0 600 600"
                  preserveAspectRatio="xMidYMid meet"
                  className="h-full w-full"
                >
                  {/* Concentric angular measurement rings */}
                  <circle
                    cx={300}
                    cy={300}
                    r={95}
                    fill="none"
                    stroke="var(--star-accent)"
                    strokeWidth={0.75}
                    strokeDasharray="3 5"
                    opacity={0.35}
                  />
                  <circle
                    cx={300}
                    cy={300}
                    r={170}
                    fill="none"
                    stroke="var(--star-accent)"
                    strokeWidth={0.9}
                    opacity={0.32}
                  />
                  <g
                    className={cn(!isReduced && "star-spin-slower-rev")}
                    style={!isReduced ? { transformOrigin: "300px 300px" } : undefined}
                  >
                    <circle
                      cx={300}
                      cy={300}
                      r={235}
                      fill="none"
                      stroke="var(--star-accent)"
                      strokeWidth={1}
                      strokeDasharray="10 6"
                      opacity={0.42}
                    />

                    {/* Outer angular vernier ticks */}
                    {RETICLE_ANGLES.map((deg) => {
                      const rad = ((deg - 90) * Math.PI) / 180;
                      const isMajor = deg % 45 === 0;
                      const rIn = isMajor ? 224 : 229;
                      const rOut = 235;
                      return (
                        <line
                          key={deg}
                          x1={300 + Math.cos(rad) * rIn}
                          y1={300 + Math.sin(rad) * rIn}
                          x2={300 + Math.cos(rad) * rOut}
                          y2={300 + Math.sin(rad) * rOut}
                          stroke="var(--star-accent)"
                          strokeWidth={isMajor ? 1.3 : 0.75}
                          opacity={isMajor ? 0.65 : 0.38}
                        />
                      );
                    })}
                  </g>

                  {/* Open-center crosshair arms */}
                  <g stroke="var(--star-accent)" strokeWidth={0.95} opacity={0.55}>
                    <line x1={300} y1={52} x2={300} y2={274} />
                    <line x1={300} y1={326} x2={300} y2={548} />
                    <line x1={52} y1={300} x2={274} y2={300} />
                    <line x1={326} y1={300} x2={548} y2={300} />
                  </g>

                  {/* Minor crosshair graduation ticks */}
                  {[-120, -60, 60, 120].map((d) => (
                    <g key={d} stroke="var(--star-accent)" strokeWidth={0.85} opacity={0.48}>
                      <line x1={300 + d} y1={294} x2={300 + d} y2={306} />
                      <line x1={294} y1={300 + d} x2={306} y2={300 + d} />
                    </g>
                  ))}

                  {/* Center clearance ring */}
                  <circle
                    cx={300}
                    cy={300}
                    r={22}
                    fill="none"
                    stroke="var(--star-accent)"
                    strokeWidth={0.8}
                    opacity={0.42}
                  />
                  <circle cx={300} cy={300} r={1.8} fill="var(--star-spark)" opacity={0.75} />

                  {/* Corner framing brackets */}
                  <g stroke="var(--star-accent)" strokeWidth={1.15} fill="none" opacity={0.42}>
                    <path d="M 32 58 L 32 32 L 58 32" />
                    <path d="M 542 32 L 568 32 L 568 58" />
                    <path d="M 32 542 L 32 568 L 58 568" />
                    <path d="M 542 568 L 568 568 L 568 542" />
                  </g>
                </svg>

                {/* Live FOV telemetry badge */}
                <div className="font-star-mono absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-bg)_72%,transparent)] px-3 py-1 text-[11px] tracking-wide text-[var(--star-accent)] backdrop-blur-md">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-1.5 w-1.5 rounded-full bg-[var(--star-spark)] opacity-85 forced-colors:hidden",
                      !isReduced && "star-breathe",
                    )}
                  />
                  <span>
                    {`FOV ${(safeBaseFov / zoom).toFixed(1)}′ · PA ${rotation}° · ${zoom.toFixed(2)}×`}
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {caption ? (
            <div className="border-t border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_76%,transparent)] px-4 py-2.5 text-center text-xs text-[var(--star-text-muted)] backdrop-blur-md">
              {caption}
            </div>
          ) : null}
        </div>
      </dialog>
    </figure>
  );
}
