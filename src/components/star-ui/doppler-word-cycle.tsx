import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

const DOPPLER_EASE = [0.22, 1, 0.36, 1] as const;

export interface DopplerWordCycleProps {
  words: string[];
  intervalMs?: number;
  className?: string;
}

export function DopplerWordCycle({
  words,
  intervalMs = 2800,
  className,
}: DopplerWordCycleProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [index, setIndex] = useState<number>(0);

  const count = words.length;
  const shouldCycle = !isReduced && count > 1;

  useEffect(() => {
    if (!shouldCycle) {
      setIndex(0);
      return;
    }

    const delay = Math.max(400, intervalMs);
    const intervalId = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, delay);

    return () => window.clearInterval(intervalId);
  }, [shouldCycle, intervalMs, count]);

  if (count === 0) {
    return null;
  }

  const currentWord = words[index % count] ?? words[0];

  if (!shouldCycle) {
    return (
      <span aria-live="off" className={cn("inline-block align-baseline", className)}>
        {words[0]}
      </span>
    );
  }

  const blurPx = isVivid ? "3px" : "1.5px";
  const glowSpread = isVivid ? "16px" : "10px";

  return (
    <span
      aria-live="off"
      className={cn("relative inline-grid overflow-hidden align-baseline py-[0.06em]", className)}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${index % count}-${currentWord}`}
          initial={{
            opacity: 0,
            y: "0.42em",
            filter: `blur(${blurPx})`,
            textShadow: `0 0 ${glowSpread} rgba(56, 189, 248, 0.6)`,
          }}
          animate={{
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            textShadow: "0 0 0px rgba(56, 189, 248, 0)",
          }}
          exit={{
            opacity: 0,
            y: "-0.42em",
            filter: `blur(${blurPx})`,
            textShadow: `0 0 ${glowSpread} rgba(251, 113, 133, 0.6)`,
          }}
          transition={{ duration: 0.36, ease: DOPPLER_EASE }}
          className="col-start-1 row-start-1 inline-block will-change-[transform,opacity,filter] forced-colors:[filter:none] forced-colors:[text-shadow:none]"
        >
          {currentWord}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export interface StarlightShimmerProps {
  children: React.ReactNode;
  as?: "span" | "p" | "div" | "h2" | "h3";
  durationSec?: number;
  className?: string;
}

export function StarlightShimmer({
  children,
  as = "span",
  durationSec = 3.4,
  className,
}: StarlightShimmerProps) {
  const Tag = as;
  const style: React.CSSProperties & { "--star-shimmer-duration": string } = {
    "--star-shimmer-duration": `${Math.max(0.4, durationSec)}s`,
  };

  return (
    <Tag style={style} className={cn("star-shimmer-text", className)}>
      {children}
    </Tag>
  );
}
