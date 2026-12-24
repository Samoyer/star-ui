import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

const DEFAULT_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+#*:";

export interface TelemetryCipherProps {
  text: string;
  trigger?: "mount" | "inView" | "hover" | "manual";
  active?: boolean;
  charset?: string;
  speedMs?: number;
  revealStep?: number;
  as?: "span" | "p" | "div" | "h2" | "h3";
  className?: string;
}

function scrambleText(target: string, revealedCount: number, pool: string): string {
  const chars = Array.from(target);
  const poolChars = Array.from(pool);
  const poolLength = poolChars.length;
  let result = "";

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (i < revealedCount || /\s/.test(ch)) {
      result += ch;
    } else {
      result += poolChars[Math.floor(Math.random() * poolLength)] ?? ch;
    }
  }

  return result;
}

export function TelemetryCipher({
  text,
  trigger = "mount",
  active = true,
  charset = DEFAULT_CHARSET,
  speedMs = 32,
  revealStep = 0.45,
  as = "span",
  className,
}: TelemetryCipherProps) {
  const { isReduced, isVivid } = useStarMotion();
  const [displayed, setDisplayed] = useState<string>(text);
  const [isDecoding, setIsDecoding] = useState<boolean>(false);
  const [inView, setInView] = useState<boolean>(() => trigger !== "inView");
  const [replayToken, setReplayToken] = useState<number>(0);

  const nodeRef = useRef<HTMLElement | null>(null);
  const intervalRef = useRef<number | null>(null);

  const setRef = useCallback((node: HTMLElement | null) => {
    nodeRef.current = node;
  }, []);

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Track intersection when trigger="inView"
  useEffect(() => {
    if (trigger !== "inView") {
      setInView(true);
      return;
    }
    if (isReduced) {
      setInView(true);
      return;
    }
    const el = nodeRef.current;
    if (!el || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [trigger, isReduced]);

  // Run scramble-decode cycle
  useEffect(() => {
    clearTimer();

    if (isReduced || text.length === 0) {
      setDisplayed(text);
      setIsDecoding(false);
      return;
    }

    const shouldRun =
      trigger === "mount"
        ? active
        : trigger === "inView"
          ? active && inView
          : trigger === "manual"
            ? active
            : replayToken > 0 && active;

    if (!shouldRun) {
      setDisplayed(text);
      setIsDecoding(false);
      return;
    }

    const pool = charset.length > 0 ? charset : DEFAULT_CHARSET;
    const totalLength = Array.from(text).length;
    const step = Math.max(0.05, revealStep);
    const delay = Math.max(12, speedMs);

    let progress = 0;
    setIsDecoding(true);
    setDisplayed(scrambleText(text, 0, pool));

    intervalRef.current = window.setInterval(() => {
      progress += step;
      if (progress >= totalLength) {
        clearTimer();
        setDisplayed(text);
        setIsDecoding(false);
        return;
      }
      setDisplayed(scrambleText(text, Math.floor(progress), pool));
    }, delay);

    return clearTimer;
  }, [text, trigger, active, inView, replayToken, charset, speedMs, revealStep, isReduced, clearTimer]);

  const handleReplay = useCallback(() => {
    if (trigger !== "hover" || isReduced || !active) return;
    setReplayToken((prev) => prev + 1);
  }, [trigger, isReduced, active]);

  const Tag = as;
  const output = isReduced ? text : displayed;

  return (
    <Tag
      ref={setRef}
      aria-label={text}
      data-decoding={isDecoding ? "true" : "false"}
      onPointerEnter={trigger === "hover" ? handleReplay : undefined}
      onFocus={trigger === "hover" ? handleReplay : undefined}
      className={cn(
        isDecoding && "text-[var(--star-spark)] forced-colors:text-[CanvasText]",
        isDecoding &&
          isVivid &&
          "[text-shadow:0_0_14px_color-mix(in_oklab,var(--star-accent)_50%,transparent)] forced-colors:[text-shadow:none]",
        className,
      )}
    >
      <span aria-hidden="true">{output}</span>
    </Tag>
  );
}
