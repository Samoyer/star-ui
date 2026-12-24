import React, { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/cn";
import { useStarMotion } from "./star-provider";

export interface OrbitDeckItem {
  id: string;
  title: string;
  eyebrow?: string;
  description?: string;
  content?: React.ReactNode;
  badge?: string;
}

export interface OrbitCardDeckProps {
  items: OrbitDeckItem[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  loop?: boolean;
  ariaLabel?: string;
  className?: string;
}

const SWIPE_THRESHOLD = 68;

function resolveIndex(raw: number, length: number, loop: boolean): number {
  if (length <= 0) return 0;
  if (loop) {
    return ((raw % length) + length) % length;
  }
  return Math.max(0, Math.min(length - 1, raw));
}

export function OrbitCardDeck({
  items,
  index,
  defaultIndex = 0,
  onIndexChange,
  loop = true,
  ariaLabel = "轨道卡组",
  className,
}: OrbitCardDeckProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [internalIndex, setInternalIndex] = useState<number>(() =>
    resolveIndex(defaultIndex, items.length, loop),
  );
  const [isDragging, setIsDragging] = useState(false);

  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef<number>(0);
  const snapAnimRef = useRef<ReturnType<typeof animate> | null>(null);

  useEffect(() => {
    return () => {
      snapAnimRef.current?.stop();
      snapAnimRef.current = null;
    };
  }, []);

  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-220, 0, 220], [-8, 0, 8]);
  const liftOffset = useTransform(dragX, (value) => Math.min(1, Math.abs(value) / 140));
  const secondY = useTransform(liftOffset, [0, 1], [14, 4]);
  const secondScale = useTransform(liftOffset, [0, 1], [0.95, 0.99]);
  const thirdY = useTransform(liftOffset, [0, 1], [28, 16]);
  const thirdScale = useTransform(liftOffset, [0, 1], [0.9, 0.94]);

  const activeIndex = resolveIndex(
    index !== undefined ? index : internalIndex,
    items.length,
    loop,
  );

  const setActiveIndex = useCallback(
    (nextRaw: number) => {
      if (items.length === 0) return;
      const next = resolveIndex(nextRaw, items.length, loop);
      if (next === activeIndex && !loop) return;
      if (index === undefined) {
        setInternalIndex(next);
      }
      onIndexChange?.(next);
    },
    [activeIndex, index, items.length, loop, onIndexChange],
  );

  const canGoPrev = items.length > 1 && (loop || activeIndex > 0);
  const canGoNext = items.length > 1 && (loop || activeIndex < items.length - 1);

  const goPrev = useCallback(() => {
    if (!canGoPrev) return;
    setActiveIndex(activeIndex - 1);
  }, [activeIndex, canGoPrev, setActiveIndex]);

  const goNext = useCallback(() => {
    if (!canGoNext) return;
    setActiveIndex(activeIndex + 1);
  }, [activeIndex, canGoNext, setActiveIndex]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (items.length <= 1) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select")) return;

      snapAnimRef.current?.stop();
      snapAnimRef.current = null;
      pointerIdRef.current = event.pointerId;
      startXRef.current = event.clientX;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // ignore environments without pointer capture support
      }
    },
    [items.length],
  );

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;
    const dx = event.clientX - startXRef.current;
    dragX.set(dx);
  }, [dragX]);

  const finishDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
      if (pointerIdRef.current !== event.pointerId) return;
      pointerIdRef.current = null;
      setIsDragging(false);

      try {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // ignore capture release errors
      }

      const dx = dragX.get();
      if (!cancelled && Math.abs(dx) >= SWIPE_THRESHOLD) {
        dragX.set(0);
        if (dx < 0) {
          goNext();
        } else {
          goPrev();
        }
      } else if (isReduced) {
        dragX.set(0);
      } else {
        snapAnimRef.current?.stop();
        snapAnimRef.current = animate(dragX, 0, {
          type: "spring",
          stiffness: 420,
          damping: 32,
        });
      }
    },
    [dragX, goNext, goPrev, isReduced],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    },
    [goNext, goPrev],
  );

  if (items.length === 0) {
    return null;
  }

  const visibleCount = Math.min(3, items.length);
  const stack: Array<{ item: OrbitDeckItem; offset: number; realIndex: number }> = [];
  for (let offset = 0; offset < visibleCount; offset += 1) {
    const rawIdx = activeIndex + offset;
    if (!loop && rawIdx >= items.length) break;
    const realIndex = resolveIndex(rawIdx, items.length, loop);
    if (offset > 0 && stack.some((entry) => entry.realIndex === realIndex)) continue;
    stack.push({ item: items[realIndex], offset, realIndex });
  }

  const transition = isReduced
    ? { duration: 0 }
    : isVivid
      ? { type: "spring" as const, stiffness: 320, damping: 24, mass: 0.9 }
      : { type: "spring" as const, stiffness: 360, damping: 32, mass: 0.95 };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex w-full flex-col gap-4 rounded-[var(--star-radius)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--star-accent)]",
        className,
      )}
    >
      {/* Stacked cards stage */}
      <div className="relative h-[260px] w-full pb-8 sm:h-[272px]">
        {[...stack].reverse().map(({ item, offset }) => {
          const isTop = offset === 0;
          const zIndex = 30 - offset * 10;

          return (
            <motion.div
              key={item.id}
              data-deck-offset={offset}
              aria-hidden={!isTop}
              initial={false}
              animate={{
                y: isReduced ? offset * 10 : offset * 14,
                scale: isReduced ? 1 - offset * 0.03 : 1 - offset * 0.05,
                rotate: isReduced ? 0 : offset === 1 ? 1.8 : offset === 2 ? -1.8 : 0,
                opacity: offset === 0 ? 1 : offset === 1 ? 0.86 : 0.66,
              }}
              transition={transition}
              style={
                isTop
                  ? {
                      zIndex,
                      x: isReduced ? 0 : dragX,
                      rotate: isReduced ? 0 : dragRotate,
                      touchAction: "pan-y",
                    }
                  : offset === 1 && !isReduced
                    ? {
                        zIndex,
                        y: secondY,
                        scale: secondScale,
                      }
                    : offset === 2 && !isReduced
                      ? {
                          zIndex,
                          y: thirdY,
                          scale: thirdScale,
                        }
                      : { zIndex }
              }
              onPointerDown={isTop ? handlePointerDown : undefined}
              onPointerMove={isTop ? handlePointerMove : undefined}
              onPointerUp={isTop ? (event) => finishDrag(event, false) : undefined}
              onPointerCancel={isTop ? (event) => finishDrag(event, true) : undefined}
              className={cn(
                "absolute inset-x-0 top-0 flex h-[220px] flex-col justify-between overflow-hidden rounded-[var(--star-radius)] border p-5 sm:h-[232px] sm:p-6",
                isTop
                  ? "border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] shadow-[0_22px_50px_-24px_rgba(0,0,0,0.92),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]"
                  : "pointer-events-none border-[var(--star-border)] bg-[var(--star-plate)] shadow-[0_14px_32px_-20px_rgba(0,0,0,0.8)]",
                isTop && (isDragging ? "cursor-grabbing" : items.length > 1 ? "cursor-grab" : "cursor-default"),
                "select-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
              )}
            >
              {/* Soft orbital sheen on top card */}
              {isTop && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(ellipse 75% 60% at 10% 0%, color-mix(in oklab, var(--star-accent) 16%, transparent), transparent 64%), radial-gradient(ellipse 65% 55% at 95% 100%, color-mix(in oklab, var(--star-accent-2) 12%, transparent), transparent 62%)",
                  }}
                />
              )}

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  {item.eyebrow && (
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--star-text-faint)]">
                      {item.eyebrow}
                    </p>
                  )}
                  <h3 className="text-lg font-semibold leading-snug tracking-tight text-[var(--star-text)]">
                    {item.title}
                  </h3>
                </div>

                {item.badge && (
                  <span className="shrink-0 rounded-[calc(var(--star-radius-control)-2px)] border border-[color-mix(in_oklab,var(--star-accent)_35%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[var(--star-accent)] forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]">
                    {item.badge}
                  </span>
                )}
              </div>

              <div className="relative z-10 mt-3 flex flex-1 flex-col justify-between gap-3">
                {item.description && (
                  <p className="line-clamp-3 text-sm leading-relaxed text-[var(--star-text-muted)]">
                    {item.description}
                  </p>
                )}
                {item.content && <div className="mt-auto">{item.content}</div>}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Controls & counter readout */}
      <div className="flex items-center justify-between gap-3">
        <div
          aria-live="polite"
          className="font-star-mono text-xs tracking-[0.14em] text-[var(--star-text-muted)]"
        >
          <span className="text-[var(--star-text)]">
            {String(activeIndex + 1).padStart(2, "0")}
          </span>
          <span className="mx-1.5 text-[var(--star-text-faint)]">/</span>
          <span>{String(items.length).padStart(2, "0")}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {items.map((item, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`切换到第 ${idx + 1} 张：${item.title}`}
                aria-current={isCurrent ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "h-1.5 cursor-pointer rounded-full transition-all duration-200",
                  isCurrent
                    ? "w-5 bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)]"
                    : "w-1.5 bg-[var(--star-border-strong)] hover:bg-[var(--star-text-muted)]",
                )}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrev}
            disabled={!canGoPrev}
            aria-label="上一张卡片"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)] transition-colors hover:border-[var(--star-border-strong)] hover:bg-[var(--star-surface-elevated)] disabled:cursor-not-allowed disabled:opacity-40 forced-colors:border-[CanvasText]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={!canGoNext}
            aria-label="下一张卡片"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)] transition-colors hover:border-[var(--star-border-strong)] hover:bg-[var(--star-surface-elevated)] disabled:cursor-not-allowed disabled:opacity-40 forced-colors:border-[CanvasText]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
