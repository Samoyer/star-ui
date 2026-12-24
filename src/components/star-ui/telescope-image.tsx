import React, { useCallback, useEffect, useRef, useState } from "react";
import {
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

export interface TelescopeImageProps {
  src: string;
  alt: string;
  fallback?: React.ReactNode;
  caption?: React.ReactNode;
  zoomable?: boolean;
  aspectRatio?: string;
  className?: string;
  imgClassName?: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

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
  className,
  imgClassName,
}: TelescopeImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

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
            className="flex min-h-0 flex-1 cursor-grab items-center justify-center overflow-hidden p-6 select-none active:cursor-grabbing"
          >
            {lightboxOpen ? (
              <img
                src={src}
                alt={alt}
                draggable={false}
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
                }}
                className="max-h-full max-w-full rounded-[var(--star-radius-control)] object-contain shadow-2xl transition-transform duration-150 ease-out"
              />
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
