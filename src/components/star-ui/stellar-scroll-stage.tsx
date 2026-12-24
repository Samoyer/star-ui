import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "../../lib/cn";
import { useStarMotion } from "./star-provider";

export interface StellarChapter {
  id: string;
  index?: string;
  title: string;
  description: string;
  visual: React.ReactNode;
}

export interface StellarScrollStageProps {
  chapters: StellarChapter[];
  activeId?: string;
  onActiveChange?: (id: string) => void;
  height?: number | string;
  className?: string;
}

export function StellarScrollStage({
  chapters,
  activeId,
  onActiveChange,
  height,
  className,
}: StellarScrollStageProps) {
  const { isReduced } = useStarMotion();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const lockTimerRef = useRef<number | null>(null);
  const clickLockedRef = useRef(false);

  const [internalId, setInternalId] = useState<string>(() => chapters[0]?.id ?? "");

  const currentId = activeId !== undefined ? activeId : internalId;
  const currentIdRef = useRef(currentId);
  currentIdRef.current = currentId;
  const activeChapter =
    chapters.find((chapter) => chapter.id === currentId) ?? chapters[0] ?? null;

  const commitActive = useCallback(
    (id: string) => {
      if (activeId === undefined) {
        setInternalId(id);
      }
      onActiveChange?.(id);
    },
    [activeId, onActiveChange],
  );

  useEffect(() => {
    return () => {
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (
      chapters.length === 0 ||
      typeof window === "undefined" ||
      typeof window.IntersectionObserver === "undefined"
    ) {
      return;
    }

    const rootEl = height !== undefined ? scrollContainerRef.current : null;
    const ratios = new Map<string, number>();

    const observer = new window.IntersectionObserver(
      (entries) => {
        if (clickLockedRef.current) return;

        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.chapterId;
          if (!id) continue;
          if (entry.isIntersecting) {
            ratios.set(id, entry.intersectionRatio);
          } else {
            ratios.delete(id);
          }
        }

        let bestId: string | null = null;
        let bestRatio = -1;
        for (const [id, ratio] of ratios.entries()) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }

        if (bestId && bestId !== currentIdRef.current) {
          commitActive(bestId);
        }
      },
      {
        root: rootEl,
        rootMargin: "-22% 0px -42% 0px",
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    for (const chapter of chapters) {
      const node = itemRefs.current.get(chapter.id);
      if (node) {
        observer.observe(node);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [chapters, commitActive, height]);

  const handleSelect = useCallback(
    (id: string) => {
      commitActive(id);

      const node = itemRefs.current.get(id);
      if (!node) return;

      clickLockedRef.current = true;
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
      }
      lockTimerRef.current = window.setTimeout(() => {
        clickLockedRef.current = false;
        lockTimerRef.current = null;
      }, isReduced ? 60 : 520);

      const container = height !== undefined ? scrollContainerRef.current : null;
      if (container) {
        const containerRect = container.getBoundingClientRect();
        const nodeRect = node.getBoundingClientRect();
        const targetTop =
          container.scrollTop + (nodeRect.top - containerRect.top) - container.clientHeight * 0.2;
        const nextTop = Math.max(0, targetTop);
        if (typeof container.scrollTo === "function") {
          container.scrollTo({
            top: nextTop,
            behavior: isReduced ? "auto" : "smooth",
          });
        } else {
          container.scrollTop = nextTop;
        }
      } else if (typeof node.scrollIntoView === "function") {
        node.scrollIntoView({
          behavior: isReduced ? "auto" : "smooth",
          block: "center",
        });
      }
    },
    [commitActive, height, isReduced],
  );

  if (!activeChapter) {
    return null;
  }

  const boundedStyle: React.CSSProperties | undefined =
    height !== undefined
      ? {
          height: typeof height === "number" ? `${height}px` : height,
        }
      : undefined;

  return (
    <div
      ref={scrollContainerRef}
      style={boundedStyle}
      className={cn(
        "relative w-full rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)]",
        height !== undefined && "overflow-y-auto overscroll-contain",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      <div className="grid grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Visual stage: shown first on mobile, sticky right column on desktop */}
        <div
          className={cn(
            "order-1 lg:order-2 lg:col-span-7 lg:sticky",
            height !== undefined ? "lg:top-6" : "lg:top-20",
          )}
        >
          <div className="relative overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[var(--star-plate)] p-5 shadow-[0_20px_50px_-28px_rgba(0,0,0,0.9)] sm:p-6 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 75% 65% at 18% 12%, color-mix(in oklab, var(--star-accent) 14%, transparent), transparent 64%), radial-gradient(ellipse 60% 55% at 88% 92%, color-mix(in oklab, var(--star-accent-2) 12%, transparent), transparent 62%)",
              }}
            />

            <div className="relative z-10 min-h-[220px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeChapter.id}
                  initial={isReduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={isReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
                  transition={
                    isReduced
                      ? { duration: 0 }
                      : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="flex h-full w-full flex-col justify-center"
                >
                  {activeChapter.visual}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Narrative chapter list */}
        <div className="order-2 flex flex-col gap-3 lg:order-1 lg:col-span-5">
          {chapters.map((chapter, idx) => {
            const isActive = chapter.id === activeChapter.id;
            const indexLabel = chapter.index ?? String(idx + 1).padStart(2, "0");

            return (
              <button
                key={chapter.id}
                ref={(el) => {
                  if (el) {
                    itemRefs.current.set(chapter.id, el);
                  } else {
                    itemRefs.current.delete(chapter.id);
                  }
                }}
                type="button"
                data-chapter-id={chapter.id}
                aria-current={isActive ? "step" : undefined}
                onClick={() => handleSelect(chapter.id)}
                className={cn(
                  "group relative flex w-full cursor-pointer flex-col gap-1.5 rounded-[var(--star-radius)] border p-4 text-left transition-colors duration-200",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                  height !== undefined && "lg:min-h-[120px] lg:justify-center",
                  isActive
                    ? "border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-accent)_10%,var(--star-surface-elevated))] shadow-[0_0_0_1px_color-mix(in_oklab,var(--star-accent)_24%,transparent)]"
                    : "border-[var(--star-border)] bg-[var(--star-surface)] opacity-75 hover:border-[var(--star-border-strong)] hover:opacity-100",
                  "forced-colors:border-[CanvasText] forced-colors:opacity-100",
                )}
              >
                {/* Left active indicator rail */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-3 left-0 w-[3px] rounded-r-full transition-opacity duration-200",
                    isActive
                      ? "bg-[var(--star-accent)] opacity-100 shadow-[0_0_8px_var(--star-accent)]"
                      : "bg-transparent opacity-0",
                  )}
                />

                <div className="flex items-center gap-2 pl-1">
                  <span
                    className={cn(
                      "font-star-mono text-[11px] font-medium tracking-[0.16em]",
                      isActive ? "text-[var(--star-accent)]" : "text-[var(--star-text-faint)]",
                    )}
                  >
                    {indexLabel}
                  </span>
                  <span className="text-sm font-semibold text-[var(--star-text)]">
                    {chapter.title}
                  </span>
                </div>
                <p className="pl-1 text-xs leading-relaxed text-[var(--star-text-muted)] sm:text-sm">
                  {chapter.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
