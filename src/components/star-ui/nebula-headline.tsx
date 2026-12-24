import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

const NEBULA_EASE = [0.22, 1, 0.36, 1] as const;

export interface NebulaHeadlineProps {
  text: string;
  by?: "char" | "word";
  as?: "h1" | "h2" | "h3" | "p" | "span";
  delayMs?: number;
  staggerMs?: number;
  once?: boolean;
  className?: string;
}

interface TextSegment {
  value: string;
  isWhitespace: boolean;
  startIndex: number;
  chars: string[];
}

function buildSegments(text: string): TextSegment[] {
  const parts = text.split(/(\s+)/);
  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const part of parts) {
    if (part.length === 0) continue;
    const isWhitespace = /^\s+$/.test(part);
    const chars = Array.from(part);
    segments.push({
      value: part,
      isWhitespace,
      startIndex: cursor,
      chars,
    });
    if (!isWhitespace) {
      cursor += chars.length;
    }
  }

  return segments;
}

export function NebulaHeadline({
  text,
  by = "word",
  as = "h2",
  delayMs = 0,
  staggerMs = 42,
  once = true,
  className,
}: NebulaHeadlineProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [isVisible, setIsVisible] = useState<boolean>(
    () => typeof window === "undefined" || typeof IntersectionObserver === "undefined",
  );
  const nodeRef = useRef<HTMLElement | null>(null);

  const setRef = useCallback((node: HTMLElement | null) => {
    nodeRef.current = node;
  }, []);

  useEffect(() => {
    if (isReduced) {
      setIsVisible(true);
      return;
    }
    const el = nodeRef.current;
    if (!el || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) {
            observer.disconnect();
          }
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, isReduced]);

  const segments = useMemo(() => buildSegments(text), [text]);

  const Tag = as;

  if (isReduced) {
    return (
      <Tag ref={setRef} className={className}>
        {text}
      </Tag>
    );
  }

  const baseDelaySec = Math.max(0, delayMs) / 1000;
  const stepSec = Math.max(0, staggerMs) / 1000;
  const durationSec = isVivid ? 0.68 : 0.56;
  const yOffset = isVivid ? 18 : 12;

  let wordIndex = 0;

  return (
    <Tag ref={setRef} className={cn("relative", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {segments.map((segment, segIdx) => {
          if (segment.isWhitespace) {
            return segment.value.includes("\n") ? (
              <span key={`ws-${segIdx}`}>
                {segment.value.split("\n").map((chunk, chunkIdx) => (
                  <span key={`nl-${chunkIdx}`}>
                    {chunkIdx > 0 && <br />}
                    {chunk}
                  </span>
                ))}
              </span>
            ) : (
              <span key={`ws-${segIdx}`}>{segment.value}</span>
            );
          }

          if (by === "word") {
            const currentIndex = wordIndex;
            wordIndex += 1;
            return (
              <motion.span
                key={`w-${segIdx}`}
                initial={{ opacity: 0, y: yOffset, filter: "blur(8px)" }}
                animate={
                  isVisible
                    ? { opacity: 1, y: 0, filter: "blur(0px)" }
                    : { opacity: 0, y: yOffset, filter: "blur(8px)" }
                }
                transition={{
                  duration: durationSec,
                  delay: baseDelaySec + currentIndex * stepSec,
                  ease: NEBULA_EASE,
                }}
                className="inline-block will-change-[transform,opacity,filter] forced-colors:[filter:none]"
              >
                {segment.value}
              </motion.span>
            );
          }

          return (
            <span key={`cw-${segIdx}`} className="inline-block whitespace-nowrap">
              {segment.chars.map((char, charIdx) => {
                const currentIndex = segment.startIndex + charIdx;
                return (
                  <motion.span
                    key={`c-${segIdx}-${charIdx}`}
                    initial={{ opacity: 0, y: yOffset, filter: "blur(8px)" }}
                    animate={
                      isVisible
                        ? { opacity: 1, y: 0, filter: "blur(0px)" }
                        : { opacity: 0, y: yOffset, filter: "blur(8px)" }
                    }
                    transition={{
                      duration: durationSec,
                      delay: baseDelaySec + currentIndex * stepSec,
                      ease: NEBULA_EASE,
                    }}
                    className="inline-block will-change-[transform,opacity,filter] forced-colors:[filter:none]"
                  >
                    {char}
                  </motion.span>
                );
              })}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}
