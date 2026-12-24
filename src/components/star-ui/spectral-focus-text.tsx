import React, { useCallback, useEffect, useId, useMemo, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

const RETICLE_EASE = [0.22, 1, 0.36, 1] as const;

export interface SpectralFocusTextProps {
  words?: string[];
  text?: string;
  autoCycle?: boolean;
  intervalMs?: number;
  blurAmount?: number;
  className?: string;
}

export function SpectralFocusText({
  words,
  text,
  autoCycle = true,
  intervalMs = 2200,
  blurAmount = 3,
  className,
}: SpectralFocusTextProps) {
  const { isReduced, isVivid } = useStarMotion();
  const groupId = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const wordList = useMemo(() => {
    if (words && words.length > 0) return words;
    if (text) return text.trim().split(/\s+/).filter(Boolean);
    return [];
  }, [words, text]);

  const fullText = useMemo(() => {
    if (text && (!words || words.length === 0)) return text;
    return wordList.join(" ");
  }, [text, words, wordList]);

  const count = wordList.length;
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isFocused, setIsFocused] = useState<boolean>(false);

  const safeIndex = count > 0 ? (hoveredIndex ?? activeIndex) % count : 0;
  const shouldCycle = autoCycle && !isReduced && !isFocused && hoveredIndex === null && count > 1;

  useEffect(() => {
    if (!shouldCycle) return;
    const delay = Math.max(600, intervalMs);
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, delay);
    return () => window.clearInterval(timer);
  }, [shouldCycle, intervalMs, count]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLSpanElement>) => {
      if (isReduced || count <= 1) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % count);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + count) % count);
      }
    },
    [count, isReduced],
  );

  if (count === 0) {
    return null;
  }

  const clampedBlur = Math.max(0, Math.min(12, blurAmount));
  const reticleGlow = isVivid
    ? "0 0 10px color-mix(in oklab, var(--star-accent) 70%, transparent)"
    : undefined;

  return (
    <span
      tabIndex={isReduced ? undefined : 0}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative inline-flex flex-wrap items-center gap-x-[0.38em] gap-y-[0.2em] rounded-[var(--star-radius-control)] outline-none",
        !isReduced && "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--star-accent)]",
        className,
      )}
    >
      <span className="sr-only">{fullText}</span>

      <LayoutGroup id={`spectral-focus-${groupId}`}>
        <span aria-hidden="true" className="contents">
          {wordList.map((word, idx) => {
            const isActive = !isReduced && idx === safeIndex;

            return (
              <span
                key={`${idx}-${word}`}
                onMouseEnter={isReduced ? undefined : () => {
                  setHoveredIndex(idx);
                  setActiveIndex(idx);
                }}
                onMouseLeave={isReduced ? undefined : () => setHoveredIndex(null)}
                onClick={isReduced ? undefined : () => setActiveIndex(idx)}
                className={cn(
                  "relative inline-block px-[0.14em] py-[0.04em] transition-[filter,opacity,color] duration-300 ease-[var(--star-ease)]",
                  !isReduced && "cursor-pointer select-none",
                  isReduced
                    ? "text-[var(--star-text)]"
                    : isActive
                      ? "text-[var(--star-text)] opacity-100"
                      : "text-[var(--star-text-muted)] opacity-55",
                  "forced-colors:[filter:none] forced-colors:opacity-100 forced-colors:text-[CanvasText]",
                )}
                style={
                  isReduced
                    ? undefined
                    : {
                        filter: isActive ? "blur(0px)" : `blur(${clampedBlur}px)`,
                      }
                }
              >
                {word}

                {isActive ? (
                  <motion.span
                    layoutId="reticle"
                    transition={{ duration: isVivid ? 0.32 : 0.24, ease: RETICLE_EASE }}
                    className="pointer-events-none absolute -inset-[0.08em]"
                    style={{ filter: "none" }}
                  >
                    {/* Observatory corner reticle brackets */}
                    <span
                      className="absolute top-0 left-0 h-[0.34em] w-[0.34em] border-t-[1.5px] border-l-[1.5px] border-[var(--star-accent)] forced-colors:border-[Highlight]"
                      style={{ boxShadow: reticleGlow }}
                    />
                    <span
                      className="absolute top-0 right-0 h-[0.34em] w-[0.34em] border-t-[1.5px] border-r-[1.5px] border-[var(--star-accent)] forced-colors:border-[Highlight]"
                      style={{ boxShadow: reticleGlow }}
                    />
                    <span
                      className="absolute bottom-0 left-0 h-[0.34em] w-[0.34em] border-b-[1.5px] border-l-[1.5px] border-[var(--star-accent)] forced-colors:border-[Highlight]"
                      style={{ boxShadow: reticleGlow }}
                    />
                    <span
                      className="absolute right-0 bottom-0 h-[0.34em] w-[0.34em] border-r-[1.5px] border-b-[1.5px] border-[var(--star-accent)] forced-colors:border-[Highlight]"
                      style={{ boxShadow: reticleGlow }}
                    />
                  </motion.span>
                ) : null}
              </span>
            );
          })}
        </span>
      </LayoutGroup>
    </span>
  );
}
