import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface OrbitalCarouselItem {
  id: string;
  content: React.ReactNode;
  label?: string;
}

export interface OrbitalCarouselProps {
  items?: OrbitalCarouselItem[];
  children?: React.ReactNode;
  autoPlay?: boolean;
  intervalMs?: number;
  pauseOnHover?: boolean;
  showArrows?: boolean;
  showDots?: boolean;
  loop?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function OrbitalCarousel({
  items,
  children,
  autoPlay = false,
  intervalMs = 4500,
  pauseOnHover = true,
  showArrows = true,
  showDots = true,
  loop = true,
  ariaLabel = "星轨轮播",
  className,
}: OrbitalCarouselProps) {
  const { isReduced } = useStarMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const slides = useMemo<OrbitalCarouselItem[]>(() => {
    if (items && items.length > 0) return items;
    const childArray = React.Children.toArray(children);
    return childArray.map((child, idx) => ({
      id: React.isValidElement(child) && child.key !== null ? String(child.key) : `slide-${idx}`,
      content: child,
      label: `第 ${idx + 1} 张`,
    }));
  }, [items, children]);

  const count = slides.length;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(count - 1);
    }
  }, [activeIndex, count]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const goTo = useCallback(
    (rawIndex: number) => {
      if (count === 0) return;
      let next = rawIndex;
      if (loop) {
        next = ((rawIndex % count) + count) % count;
      } else {
        next = Math.max(0, Math.min(count - 1, rawIndex));
      }
      setActiveIndex(next);
      const track = trackRef.current;
      if (track && typeof track.scrollTo === "function") {
        const targetLeft = next * track.clientWidth;
        track.scrollTo({
          left: targetLeft,
          behavior: isReduced ? "auto" : "smooth",
        });
      }
    },
    [count, loop, isReduced],
  );

  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const track = trackRef.current;
      if (!track || track.clientWidth <= 0) return;
      const idx = Math.round(track.scrollLeft / track.clientWidth);
      if (idx >= 0 && idx < count) {
        setActiveIndex(idx);
      }
    });
  }, [count]);

  const canGoPrev = loop ? count > 1 : activeIndex > 0;
  const canGoNext = loop ? count > 1 : activeIndex < count - 1;

  // Auto-play (disabled in reduced motion, paused on hover/focus)
  useEffect(() => {
    if (!autoPlay || isReduced || count <= 1) return;
    if ((pauseOnHover && isHovered) || isFocused) return;
    if (!loop && activeIndex >= count - 1) return;

    const timer = window.setInterval(() => {
      goTo(activeIndex + 1);
    }, Math.max(1000, intervalMs));

    return () => window.clearInterval(timer);
  }, [autoPlay, isReduced, count, pauseOnHover, isHovered, isFocused, loop, activeIndex, intervalMs, goTo]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (canGoPrev) goTo(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (canGoNext) goTo(activeIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(count - 1);
    }
  };

  if (count === 0) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      className={cn(
        "group relative w-full rounded-[var(--star-radius)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
        className,
      )}
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="star-carousel-track flex w-full overflow-x-auto rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] forced-colors:border-[CanvasText]"
      >
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={slide.label ?? `${index + 1} / ${count}`}
            className="w-full shrink-0 snap-center"
          >
            {slide.content}
          </div>
        ))}
      </div>

      {/* Prev / Next Controls */}
      {showArrows && count > 1 ? (
        <>
          <button
            type="button"
            aria-label="上一张"
            disabled={!canGoPrev}
            onClick={() => goTo(activeIndex - 1)}
            className={cn(
              "absolute top-1/2 left-3 z-10 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full",
              "border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_84%,transparent)] text-[var(--star-text)] backdrop-blur-md",
              "transition-all duration-150 hover:border-[var(--star-accent)] hover:text-[var(--star-accent)]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
              "disabled:cursor-not-allowed disabled:opacity-35 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
            )}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="下一张"
            disabled={!canGoNext}
            onClick={() => goTo(activeIndex + 1)}
            className={cn(
              "absolute top-1/2 right-3 z-10 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full",
              "border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_84%,transparent)] text-[var(--star-text)] backdrop-blur-md",
              "transition-all duration-150 hover:border-[var(--star-accent)] hover:text-[var(--star-accent)]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
              "disabled:cursor-not-allowed disabled:opacity-35 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
            )}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      ) : null}

      {/* Star-dot Indicators */}
      {showDots && count > 1 ? (
        <div
          role="group"
          aria-label="轮播指示器"
          className="mt-3 flex items-center justify-center gap-2"
        >
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                aria-label={slide.label ? `切换到${slide.label}` : `切换到第 ${index + 1} 张`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => goTo(index)}
                className={cn(
                  "cursor-pointer rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                  isActive
                    ? "h-2 w-6 bg-[var(--star-accent)] shadow-[0_0_10px_color-mix(in_oklab,var(--star-accent)_70%,transparent)] forced-colors:bg-[Highlight]"
                    : "h-2 w-2 bg-[var(--star-border-strong)] hover:bg-[var(--star-text-muted)] forced-colors:border forced-colors:border-[CanvasText]",
                )}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
