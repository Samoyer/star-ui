import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play, Radio } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

const DECK_EASE = [0.22, 1, 0.36, 1] as const;

export interface TransmissionItem {
  id: string;
  frequency: string;
  callsign: string;
  timestamp: string;
  signalStrength: number;
  title: string;
  body: string;
  tone?: "info" | "success" | "warning" | "danger";
}

export interface TransmissionDeckProps {
  transmissions: TransmissionItem[];
  activeIndex?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  autoRotate?: boolean;
  intervalMs?: number;
  className?: string;
}

type ToneKey = NonNullable<TransmissionItem["tone"]>;

const TONE_COLOR_VAR: Record<ToneKey, string> = {
  info: "var(--star-info)",
  success: "var(--star-success)",
  warning: "var(--star-warning)",
  danger: "var(--star-danger)",
};

const TONE_LABEL: Record<ToneKey, string> = {
  info: "常规信道",
  success: "链路稳定",
  warning: "弱信号告警",
  danger: "紧急电报",
};

function clampSignal(strength: number): number {
  if (Number.isNaN(strength)) return 0;
  return Math.max(0, Math.min(100, Math.round(strength)));
}

function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

function SignalMeter({ strength, colorVar }: { strength: number; colorVar: string }) {
  const clamped = clampSignal(strength);
  const activeBars = clamped === 0 ? 0 : Math.max(1, Math.min(5, Math.round((clamped / 100) * 5)));

  return (
    <span
      role="img"
      aria-label={`信号强度 ${clamped}%`}
      className="inline-flex items-end gap-[2.5px] forced-colors:text-[CanvasText]"
      title={`信号强度 ${clamped}%`}
    >
      {[0, 1, 2, 3, 4].map((bar) => {
        const isLit = bar < activeBars;
        const heightPx = 5 + bar * 2.5;
        return (
          <span
            key={bar}
            aria-hidden="true"
            className="w-[3px] rounded-[1px] transition-opacity duration-200 forced-colors:border forced-colors:border-[CanvasText]"
            style={{
              height: `${heightPx}px`,
              backgroundColor: isLit ? colorVar : "var(--star-border-strong)",
              opacity: isLit ? 1 : 0.45,
            }}
          />
        );
      })}
      <span className="ml-1.5 font-star-mono text-[11px] text-[var(--star-text-muted)]">
        {clamped}%
      </span>
    </span>
  );
}

export function TransmissionDeck({
  transmissions,
  activeIndex,
  defaultIndex = 0,
  onIndexChange,
  autoRotate = false,
  intervalMs = 5000,
  className,
}: TransmissionDeckProps) {
  const { isReduced, isVivid } = useStarMotion();
  const count = transmissions.length;
  const isControlled = activeIndex !== undefined;

  const [internalIndex, setInternalIndex] = useState(() => wrapIndex(defaultIndex, count));
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoRotate);

  useEffect(() => {
    setIsPlaying(autoRotate);
  }, [autoRotate]);

  const currentIndex = wrapIndex(isControlled ? activeIndex : internalIndex, count);

  const goTo = useCallback(
    (nextRaw: number, dir: 1 | -1) => {
      if (count <= 0) return;
      const next = wrapIndex(nextRaw, count);
      setDirection(dir);
      if (!isControlled) {
        setInternalIndex(next);
      }
      onIndexChange?.(next);
    },
    [count, isControlled, onIndexChange],
  );

  const handlePrev = useCallback(() => {
    goTo(currentIndex - 1, -1);
  }, [currentIndex, goTo]);

  const handleNext = useCallback(() => {
    goTo(currentIndex + 1, 1);
  }, [currentIndex, goTo]);

  const effectiveAutoRotate = isPlaying && !isReduced && count > 1;

  useEffect(() => {
    if (!effectiveAutoRotate) return;
    const delay = Math.max(1200, intervalMs);
    const timer = window.setInterval(() => {
      goTo(currentIndex + 1, 1);
    }, delay);
    return () => window.clearInterval(timer);
  }, [effectiveAutoRotate, intervalMs, currentIndex, goTo]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (count <= 1) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }
    },
    [count, handleNext, handlePrev],
  );

  if (count === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-plate)] px-6 py-10 text-center text-[13px] text-[var(--star-text-muted)]",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          className,
        )}
      >
        <Radio className="h-5 w-5 opacity-60" aria-hidden="true" />
        <span>当前频段暂无深空电报</span>
      </div>
    );
  }

  const activeItem = transmissions[currentIndex] ?? transmissions[0]!;
  const tone: ToneKey = activeItem.tone ?? "info";
  const toneColor = TONE_COLOR_VAR[tone];
  const slideOffset = isVivid ? 26 : 16;

  const renderCardBody = (item: TransmissionItem) => {
    const itemTone: ToneKey = item.tone ?? "info";
    const itemColor = TONE_COLOR_VAR[itemTone];

    return (
      <article className="flex flex-col gap-3.5">
        {/* Mono header strip */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--star-hairline)] pb-3">
          <div className="flex flex-wrap items-center gap-2.5 font-star-mono text-[12px]">
            <span
              className="inline-flex items-center gap-1.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)] bg-[var(--star-surface)] px-2 py-0.5 text-[var(--star-text)] forced-colors:border-[CanvasText]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: itemColor,
                  boxShadow: isReduced ? undefined : `0 0 8px ${itemColor}`,
                }}
              />
              {item.frequency}
            </span>
            <span className="font-medium tracking-wider text-[var(--star-text)]">
              {item.callsign}
            </span>
            <span className="text-[var(--star-text-faint)]">·</span>
            <span className="text-[var(--star-text-muted)]">{item.timestamp}</span>
          </div>
          <SignalMeter strength={item.signalStrength} colorVar={itemColor} />
        </header>

        {/* Dispatch content */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span
              className="font-star-mono text-[11px] uppercase tracking-[0.12em]"
              style={{ color: itemColor }}
            >
              {TONE_LABEL[itemTone]}
            </span>
          </div>
          <h3 className="text-[16px] font-semibold tracking-tight text-[var(--star-text)]">
            {item.title}
          </h3>
          <p className="text-[13.5px] leading-relaxed text-[var(--star-text-muted)]">
            {item.body}
          </p>
        </div>
      </article>
    );
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="深空电报卡片堆叠"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative flex w-full flex-col gap-3 outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--star-accent)]",
        className,
      )}
    >
      {/* Stacked deck wrapper */}
      <div className="relative pt-1 pb-3">
        {count > 2 ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-3 bottom-0 rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-bg-elevated)] opacity-50 forced-colors:hidden"
          />
        ) : null}
        {count > 1 ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-2 bottom-1.5 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface-elevated)] opacity-75 forced-colors:hidden"
          />
        ) : null}

        {/* Active dispatch card */}
        <div
          className={cn(
            "relative overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[var(--star-plate)] p-5",
            "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          )}
          style={{
            boxShadow: isReduced
              ? undefined
              : `0 18px 42px -24px rgba(0,0,0,0.85), inset 0 1px 0 color-mix(in oklab, ${toneColor} 26%, transparent)`,
          }}
        >
          {/* Subtle top tone hairline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] forced-colors:hidden"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${toneColor} 50%, transparent 100%)`,
              opacity: isVivid ? 0.95 : 0.72,
            }}
          />

          <div aria-live={effectiveAutoRotate ? "off" : "polite"} aria-atomic="true">
            {isReduced ? (
              renderCardBody(activeItem)
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeItem.id}
                  initial={{
                    opacity: 0,
                    x: direction * slideOffset,
                    filter: "blur(2px)",
                  }}
                  animate={{
                    opacity: 1,
                    x: 0,
                    filter: "blur(0px)",
                  }}
                  exit={{
                    opacity: 0,
                    x: -direction * slideOffset,
                    filter: "blur(2px)",
                  }}
                  transition={{
                    duration: isVivid ? 0.34 : 0.24,
                    ease: DECK_EASE,
                  }}
                >
                  {renderCardBody(activeItem)}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>

      {/* Deck controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-star-mono text-[12px] text-[var(--star-text-muted)]">
            {String(currentIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          {count > 1 ? (
            <div className="flex items-center gap-1" role="group" aria-label="选择电报条目">
              {transmissions.map((item, idx) => {
                const selected = idx === currentIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    aria-label={`切换到第 ${idx + 1} 条电报：${item.title}`}
                    onClick={() => goTo(idx, idx >= currentIndex ? 1 : -1)}
                    className={cn(
                      "h-1.5 cursor-pointer rounded-full transition-all duration-200",
                      selected ? "w-5" : "w-1.5 opacity-45 hover:opacity-80",
                      "forced-colors:border forced-colors:border-[CanvasText]",
                    )}
                    style={{
                      backgroundColor: selected ? "var(--star-accent)" : "var(--star-text-muted)",
                    }}
                  />
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {count > 1 ? (
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              disabled={isReduced}
              aria-pressed={effectiveAutoRotate}
              aria-label={isReduced ? "减弱动态模式下已禁用自动轮播" : isPlaying ? "暂停自动轮播" : "开始自动轮播"}
              className={cn(
                "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)]",
                "border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
                "transition-colors hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
                "disabled:cursor-not-allowed disabled:opacity-40",
                "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
              )}
            >
              {isPlaying && !isReduced ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          ) : null}

          <button
            type="button"
            onClick={handlePrev}
            disabled={count <= 1}
            aria-label="上一条电报"
            className={cn(
              "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)]",
              "border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)]",
              "transition-colors hover:border-[var(--star-border-strong)] hover:bg-[var(--star-surface-elevated)]",
              "disabled:cursor-not-allowed disabled:opacity-40",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            )}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={count <= 1}
            aria-label="下一条电报"
            className={cn(
              "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)]",
              "border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)]",
              "transition-colors hover:border-[var(--star-border-strong)] hover:bg-[var(--star-surface-elevated)]",
              "disabled:cursor-not-allowed disabled:opacity-40",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            )}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
