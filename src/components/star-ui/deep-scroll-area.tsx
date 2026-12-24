import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface DeepScrollAreaProps {
  orientation?: "vertical" | "horizontal" | "both";
  maxHeight?: string | number;
  maxWidth?: string | number;
  showFades?: boolean;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

function detectScrollTimelineSupport(): boolean {
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") {
    return false;
  }
  return (
    CSS.supports("animation-timeline", "scroll()") &&
    CSS.supports("animation-range", "0px 10px")
  );
}

function toCssSize(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

export function DeepScrollArea({
  orientation = "vertical",
  maxHeight,
  maxWidth,
  showFades = true,
  ariaLabel,
  className,
  children,
}: DeepScrollAreaProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const startSentinelRef = useRef<HTMLSpanElement | null>(null);
  const endSentinelRef = useRef<HTMLSpanElement | null>(null);

  const supportsNativeFade = useMemo(() => detectScrollTimelineSupport(), []);
  const useFallback = showFades && !supportsNativeFade;

  const [moreStart, setMoreStart] = useState(false);
  const [moreEnd, setMoreEnd] = useState(false);

  const isHorizontal = orientation === "horizontal";

  useEffect(() => {
    if (!useFallback) {
      setMoreStart(false);
      setMoreEnd(false);
      return;
    }

    const container = scrollRef.current;
    const startSentinel = startSentinelRef.current;
    const endSentinel = endSentinelRef.current;
    if (!container) return;

    const syncByMetrics = () => {
      if (isHorizontal) {
        const canScroll = container.scrollWidth > container.clientWidth + 1;
        setMoreStart(canScroll && container.scrollLeft > 1);
        setMoreEnd(
          canScroll &&
            container.scrollLeft + container.clientWidth < container.scrollWidth - 1,
        );
      } else {
        const canScroll = container.scrollHeight > container.clientHeight + 1;
        setMoreStart(canScroll && container.scrollTop > 1);
        setMoreEnd(
          canScroll &&
            container.scrollTop + container.clientHeight < container.scrollHeight - 1,
        );
      }
    };

    syncByMetrics();

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && startSentinel && endSentinel) {
      io = new IntersectionObserver(
        (entries) => {
          const canScroll = isHorizontal
            ? container.scrollWidth > container.clientWidth + 1
            : container.scrollHeight > container.clientHeight + 1;

          for (const entry of entries) {
            if (entry.target === startSentinel) {
              setMoreStart(canScroll && !entry.isIntersecting);
            } else if (entry.target === endSentinel) {
              setMoreEnd(canScroll && !entry.isIntersecting);
            }
          }
        },
        { root: container, threshold: 0 },
      );

      io.observe(startSentinel);
      io.observe(endSentinel);
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(syncByMetrics);
      ro.observe(container);
    }

    container.addEventListener("scroll", syncByMetrics, { passive: true });

    return () => {
      io?.disconnect();
      ro?.disconnect();
      container.removeEventListener("scroll", syncByMetrics);
    };
  }, [isHorizontal, useFallback]);

  const overflowClass =
    orientation === "horizontal"
      ? "overflow-x-auto overflow-y-hidden"
      : orientation === "both"
        ? "overflow-auto"
        : "overflow-y-auto overflow-x-hidden";

  const fadeClass = showFades
    ? orientation === "horizontal"
      ? "star-scroll-fade-x"
      : "star-scroll-fade-y"
    : undefined;

  const style: React.CSSProperties = {
    maxHeight: toCssSize(maxHeight),
    maxWidth: toCssSize(maxWidth),
  };

  return (
    <div
      ref={scrollRef}
      tabIndex={0}
      role={ariaLabel ? "region" : undefined}
      aria-label={ariaLabel}
      data-orientation={orientation}
      style={style}
      className={cn(
        "star-scroll-area relative rounded-[var(--star-radius)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
        overflowClass,
        fadeClass,
        useFallback && moreStart && "more-start",
        useFallback && moreEnd && "more-end",
        className,
      )}
    >
      {useFallback ? (
        <span
          ref={startSentinelRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none block shrink-0",
            isHorizontal ? "inline-block h-px w-px align-top" : "h-px w-full",
          )}
        />
      ) : null}

      {children}

      {useFallback ? (
        <span
          ref={endSentinelRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none block shrink-0",
            isHorizontal ? "inline-block h-px w-px align-top" : "h-px w-full",
          )}
        />
      ) : null}
    </div>
  );
}
