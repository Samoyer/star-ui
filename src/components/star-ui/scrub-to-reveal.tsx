import React, { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface ScrubToRevealProps {
  children: React.ReactNode;
  mode?: "scrub" | "scroll";
  value?: number;
  defaultValue?: number;
  onValueChange?: (pct: number) => void;
  label?: string;
  maskLabel?: string;
  className?: string;
}

function clampPct(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function ScrubToReveal({
  children,
  mode = "scrub",
  value,
  defaultValue = 40,
  onValueChange,
  label = "星尘显影进度",
  maskLabel = "拖动以显影星尘遮罩",
  className,
}: ScrubToRevealProps) {
  const { isReduced, isVivid } = useStarMotion();
  const isControlled = value !== undefined;

  const [internalPct, setInternalPct] = useState<number>(() => clampPct(defaultValue));
  const [scrollPct, setScrollPct] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastReportedScrollRef = useRef<number>(-1);
  const onValueChangeRef = useRef(onValueChange);
  onValueChangeRef.current = onValueChange;

  const pct =
    mode === "scroll"
      ? isControlled
        ? clampPct(value)
        : scrollPct
      : clampPct(isControlled ? value : internalPct);

  const effectivePct = isReduced ? 100 : pct;

  const commitScrub = useCallback(
    (next: number) => {
      const clamped = clampPct(next);
      if (!isControlled) {
        setInternalPct(clamped);
      }
      onValueChangeRef.current?.(clamped);
    },
    [isControlled],
  );

  // Scroll-mode progress tracking via IntersectionObserver + rAF-throttled scroll listener
  useEffect(() => {
    if (mode !== "scroll" || isReduced || typeof window === "undefined") return;
    const node = stageRef.current;
    if (!node) return;

    let rafId: number | null = null;
    let isVisible = true;

    const measure = () => {
      rafId = null;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const start = vh * 0.92;
      const end = vh * 0.28;
      const raw = ((start - rect.top) / Math.max(1, start - end)) * 100;
      const next = Math.round(clampPct(raw));
      if (!isControlled) {
        setScrollPct(next);
      }
      if (lastReportedScrollRef.current !== next) {
        lastReportedScrollRef.current = next;
        onValueChangeRef.current?.(next);
      }
    };

    const scheduleMeasure = () => {
      if (!isVisible || rafId !== null) return;
      rafId = window.requestAnimationFrame(measure);
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isVisible = Boolean(entry?.isIntersecting);
          if (isVisible) scheduleMeasure();
        },
        { threshold: [0, 0.1, 0.5, 1] },
      );
      observer.observe(node);
    }

    measure();
    window.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isControlled, isReduced, mode]);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      commitScrub(((clientX - rect.left) / rect.width) * 100);
    },
    [commitScrub],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (mode !== "scrub" || isReduced) return;
      if (event.button !== 0 && event.pointerType === "mouse") return;
      activePointerIdRef.current = event.pointerId;
      try {
        trackRef.current?.setPointerCapture?.(event.pointerId);
      } catch {
        // ignore environments without pointer capture
      }
      updateFromClientX(event.clientX);
    },
    [isReduced, mode, updateFromClientX],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== event.pointerId) return;
      updateFromClientX(event.clientX);
    },
    [updateFromClientX],
  );

  const endDrag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    activePointerIdRef.current = null;
    try {
      if (trackRef.current?.hasPointerCapture?.(event.pointerId)) {
        trackRef.current.releasePointerCapture(event.pointerId);
      }
    } catch {
      // ignore environments without pointer capture
    }
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (mode !== "scrub") return;
      const step = event.shiftKey ? 10 : 1;
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        event.preventDefault();
        commitScrub(pct - step);
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        event.preventDefault();
        commitScrub(pct + step);
      } else if (event.key === "Home") {
        event.preventDefault();
        commitScrub(0);
      } else if (event.key === "End") {
        event.preventDefault();
        commitScrub(100);
      }
    },
    [commitScrub, mode, pct],
  );

  const remaining = (100 - effectivePct) / 100;
  const maxBlur = isVivid ? 8 : 5;
  const blurPx = remaining * maxBlur;

  return (
    <div
      ref={stageRef}
      className={cn(
        "flex w-full flex-col gap-3 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-plate)] p-4",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
        className,
      )}
    >
      {/* Reveal content stage */}
      <div className="relative overflow-hidden rounded-[var(--star-radius-control)]">
        {/* Underlying content */}
        <div
          className="transition-[filter,opacity] duration-150 ease-[var(--star-ease)] forced-colors:[filter:none] forced-colors:opacity-100"
          style={
            isReduced
              ? undefined
              : {
                  filter: blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : "none",
                  opacity: 0.48 + 0.52 * (effectivePct / 100),
                }
          }
        >
          {children}
        </div>

        {/* Frosted stardust veil (hidden in reduced motion & forced-colors) */}
        {!isReduced && remaining > 0.005 ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 backdrop-blur-md transition-[clip-path,opacity] duration-150 ease-[var(--star-ease)] forced-colors:hidden"
            style={{
              clipPath: `inset(0 0 0 ${effectivePct}%)`,
              opacity: Math.min(1, remaining * 1.4),
              background:
                "radial-gradient(circle at 24% 32%, var(--star-nebula-1) 0%, transparent 48%), radial-gradient(circle at 76% 68%, var(--star-nebula-2) 0%, transparent 52%), color-mix(in oklab, var(--star-bg-elevated) 78%, transparent)",
            }}
          >
            {/* Stardust grain dots */}
            <div
              className="absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  "radial-gradient(var(--star-spark) 0.9px, transparent 0.9px), radial-gradient(var(--star-accent) 0.7px, transparent 0.7px)",
                backgroundSize: "26px 26px, 41px 41px",
                backgroundPosition: "0 0, 13px 17px",
              }}
            />

            {maskLabel && remaining > 0.25 ? (
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_88%,transparent)] px-3 py-1 font-star-mono text-[11.5px] text-[var(--star-text-muted)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--star-accent)]" aria-hidden="true" />
                  {maskLabel}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Reveal scanline edge */}
        {!isReduced && effectivePct > 0.5 && effectivePct < 99.5 ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 forced-colors:hidden"
            style={{
              left: `${effectivePct}%`,
              background:
                "linear-gradient(to bottom, transparent, var(--star-spark), var(--star-accent), transparent)",
              boxShadow: isVivid
                ? "0 0 14px color-mix(in oklab, var(--star-accent) 85%, transparent)"
                : "0 0 8px color-mix(in oklab, var(--star-accent) 60%, transparent)",
            }}
          />
        ) : null}
      </div>

      {/* Progress readout / scrubber control */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-[var(--star-text-muted)]">{label}</span>
          <span className="font-star-mono text-[var(--star-text)]">
            {isReduced ? "100%（已显影）" : `${Math.round(effectivePct)}%`}
          </span>
        </div>

        {mode === "scrub" && !isReduced ? (
          <div
            ref={trackRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="relative flex h-6 cursor-ew-resize items-center touch-none select-none"
          >
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--star-border-strong)] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]">
              <div
                className="h-full rounded-full forced-colors:bg-[Highlight]"
                style={{
                  width: `${effectivePct}%`,
                  background: "linear-gradient(90deg, var(--star-accent), var(--star-accent-2))",
                }}
              />
            </div>

            <div
              role="slider"
              tabIndex={0}
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(effectivePct)}
              onKeyDown={handleKeyDown}
              onPointerDown={(event) => {
                event.stopPropagation();
                handlePointerDown(event);
              }}
              className={cn(
                "absolute h-4 w-4 -translate-x-1/2 rounded-full border border-[var(--star-spark)] bg-[var(--star-surface-elevated)]",
                "transition-transform duration-150 hover:scale-110",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                "forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]",
              )}
              style={{
                left: `${effectivePct}%`,
                boxShadow: "0 0 10px color-mix(in oklab, var(--star-accent) 65%, transparent)",
              }}
            />
          </div>
        ) : (
          <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(effectivePct)}
            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--star-border-strong)] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
          >
            <div
              className="h-full rounded-full transition-[width] duration-150 forced-colors:bg-[Highlight]"
              style={{
                width: `${effectivePct}%`,
                background: "linear-gradient(90deg, var(--star-accent), var(--star-accent-2))",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
