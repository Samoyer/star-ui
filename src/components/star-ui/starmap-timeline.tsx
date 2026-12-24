import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type StarmapTimelineStatus = "default" | "active" | "success" | "warning" | "danger";

export interface StarmapTimelineItem {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  timestamp?: React.ReactNode;
  meta?: React.ReactNode;
  icon?: React.ReactNode;
  status?: StarmapTimelineStatus;
}

export interface StarmapTimelineProps {
  items: StarmapTimelineItem[];
  scrollTrace?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  className?: string;
}

const STATUS_DOT_STYLES: Record<StarmapTimelineStatus, string> = {
  default: "bg-[var(--star-text-faint)]",
  active:
    "bg-[var(--star-accent)] shadow-[0_0_10px_color-mix(in_oklab,var(--star-accent)_80%,transparent)]",
  success:
    "bg-[var(--star-success)] shadow-[0_0_10px_color-mix(in_oklab,var(--star-success)_75%,transparent)]",
  warning:
    "bg-[var(--star-warning)] shadow-[0_0_10px_color-mix(in_oklab,var(--star-warning)_75%,transparent)]",
  danger:
    "bg-[var(--star-danger)] shadow-[0_0_10px_color-mix(in_oklab,var(--star-danger)_75%,transparent)]",
};

const STATUS_NODE_RING: Record<StarmapTimelineStatus, string> = {
  default: "border-[var(--star-border-strong)] text-[var(--star-text-muted)]",
  active:
    "border-[var(--star-accent)] text-[var(--star-accent)] shadow-[0_0_16px_-2px_color-mix(in_oklab,var(--star-accent)_65%,transparent)]",
  success:
    "border-[color-mix(in_oklab,var(--star-success)_75%,var(--star-border-strong))] text-[var(--star-success)] shadow-[0_0_14px_-4px_color-mix(in_oklab,var(--star-success)_55%,transparent)]",
  warning:
    "border-[color-mix(in_oklab,var(--star-warning)_75%,var(--star-border-strong))] text-[var(--star-warning)] shadow-[0_0_14px_-4px_color-mix(in_oklab,var(--star-warning)_55%,transparent)]",
  danger:
    "border-[color-mix(in_oklab,var(--star-danger)_75%,var(--star-border-strong))] text-[var(--star-danger)] shadow-[0_0_14px_-4px_color-mix(in_oklab,var(--star-danger)_55%,transparent)]",
};

export function StarmapTimeline({
  items,
  scrollTrace = true,
  compact = false,
  ariaLabel = "星图时间轴",
  className,
}: StarmapTimelineProps) {
  const { isReduced, isVivid } = useStarMotion();
  const listRef = useRef<HTMLOListElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const traceActive = scrollTrace && !isReduced;

  const [progress, setProgress] = useState<number>(() => (traceActive ? 0.15 : 1));
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() =>
    traceActive ? new Set() : new Set(items.map((item) => item.id)),
  );

  useEffect(() => {
    if (!traceActive) {
      setProgress(1);
      setRevealedIds(new Set(items.map((item) => item.id)));
      return;
    }

    const listEl = listRef.current;
    if (!listEl || typeof window === "undefined") {
      setProgress(1);
      return;
    }

    let rafId = 0;

    const computeProgress = () => {
      const el = listRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 0;
      if (rect.height <= 0 || vh <= 0) {
        setProgress(1);
        return;
      }
      // Trace point moves from 82% viewport height downward across the timeline
      const anchorY = vh * 0.82;
      const raw = (anchorY - rect.top) / rect.height;
      const clamped = Math.max(0.08, Math.min(1, raw));
      setProgress((prev) => (Math.abs(prev - clamped) < 0.005 ? prev : clamped));
    };

    const scheduleProgress = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        computeProgress();
      });
    };

    computeProgress();

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          setRevealedIds((prev) => {
            let changed = false;
            const next = new Set(prev);
            for (const entry of entries) {
              const id = (entry.target as HTMLElement).dataset.timelineId;
              if (!id) continue;
              if (entry.isIntersecting && !next.has(id)) {
                next.add(id);
                changed = true;
              }
            }
            return changed ? next : prev;
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
      );

      for (const item of items) {
        const node = itemRefs.current.get(item.id);
        if (node) io.observe(node);
      }
    } else {
      setRevealedIds(new Set(items.map((item) => item.id)));
    }

    window.addEventListener("scroll", scheduleProgress, { passive: true, capture: true });
    window.addEventListener("resize", scheduleProgress, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener("scroll", scheduleProgress, true);
      window.removeEventListener("resize", scheduleProgress);
    };
  }, [items, traceActive]);

  const railLeftClass = compact ? "left-[11px]" : "left-[13px]";
  const nodeSizeClass = compact ? "h-6 w-6" : "h-7 w-7";
  const railInsetClass = compact ? "top-3 bottom-3" : "top-3.5 bottom-3.5";

  return (
    <ol
      ref={listRef}
      aria-label={ariaLabel}
      className={cn(
        "relative m-0 flex list-none flex-col p-0",
        compact ? "gap-3.5" : "gap-6",
        className,
      )}
    >
      {/* Background vertical rail */}
      {items.length > 1 ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute w-px bg-[var(--star-hairline-strong)] forced-colors:bg-[CanvasText]",
            railLeftClass,
            railInsetClass,
          )}
        />
      ) : null}

      {/* Progressive glowing trace rail */}
      {items.length > 1 ? (
        <span
          aria-hidden="true"
          data-trace-active={traceActive ? "true" : "false"}
          style={{
            transform: `scaleY(${isReduced ? 1 : progress})`,
            transformOrigin: "50% 0%",
          }}
          className={cn(
            "pointer-events-none absolute w-px bg-gradient-to-b from-[var(--star-accent)] via-[var(--star-accent-2)] to-[color-mix(in_oklab,var(--star-accent)_40%,transparent)] transition-transform duration-150 ease-out forced-colors:bg-[Highlight]",
            isVivid &&
              "shadow-[0_0_8px_color-mix(in_oklab,var(--star-accent)_75%,transparent)]",
            railLeftClass,
            railInsetClass,
          )}
        />
      ) : null}

      {items.map((item, index) => {
        const status: StarmapTimelineStatus = item.status ?? "default";
        const isActive = status === "active";
        const isRevealed = !traceActive || revealedIds.has(item.id);

        return (
          <motion.li
            key={item.id}
            ref={(el) => {
              if (el) {
                itemRefs.current.set(item.id, el);
              } else {
                itemRefs.current.delete(item.id);
              }
            }}
            data-timeline-id={item.id}
            data-status={status}
            data-revealed={isRevealed ? "true" : "false"}
            aria-current={isActive ? "step" : undefined}
            initial={traceActive ? { opacity: 0.35, y: 8 } : false}
            animate={
              traceActive
                ? { opacity: isRevealed ? 1 : 0.45, y: isRevealed ? 0 : 8 }
                : { opacity: 1, y: 0 }
            }
            transition={{
              duration: isReduced ? 0 : 0.32,
              delay: traceActive && isRevealed ? Math.min(index * 0.04, 0.2) : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn("relative flex items-start", compact ? "gap-3" : "gap-4")}
          >
            {/* Node marker */}
            <span
              aria-hidden="true"
              className={cn(
                "relative z-10 mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full border bg-[var(--star-bg-elevated)] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                nodeSizeClass,
                STATUS_NODE_RING[status],
              )}
            >
              {isActive && !isReduced ? (
                <span className="star-pulsar-wave pointer-events-none absolute inset-0 rounded-full border border-[var(--star-accent)] forced-colors:hidden" />
              ) : null}
              {item.icon ? (
                <span className="inline-flex h-3.5 w-3.5 items-center justify-center">
                  {item.icon}
                </span>
              ) : (
                <span
                  className={cn(
                    "rounded-full forced-colors:bg-[Highlight]",
                    compact ? "h-1.5 w-1.5" : "h-2 w-2",
                    STATUS_DOT_STYLES[status],
                  )}
                />
              )}
            </span>

            {/* Content */}
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h4
                  className={cn(
                    "m-0 font-medium text-[var(--star-text)]",
                    compact ? "text-[13px] leading-snug" : "text-sm leading-snug",
                    isActive && "text-[var(--star-spark)]",
                  )}
                >
                  {item.title}
                </h4>
                {item.timestamp ? (
                  <span className="font-star-mono shrink-0 text-[11px] text-[var(--star-text-faint)]">
                    {item.timestamp}
                  </span>
                ) : null}
              </div>

              {item.description ? (
                <p
                  className={cn(
                    "m-0 text-[var(--star-text-muted)]",
                    compact ? "mt-0.5 text-[12px] leading-relaxed" : "mt-1 text-[13px] leading-relaxed",
                  )}
                >
                  {item.description}
                </p>
              ) : null}

              {item.meta ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--star-text-faint)]">
                  {item.meta}
                </div>
              ) : null}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
