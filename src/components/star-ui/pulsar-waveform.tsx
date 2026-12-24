import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type PulsarWaveformVariant = "bars" | "mirror" | "line";
export type PulsarWaveformStatus = "idle" | "listening" | "speaking" | "thinking";

export interface PulsarWaveformProps {
  analyser?: AnalyserNode | null;
  levels?: number[];
  status?: PulsarWaveformStatus;
  bars?: number;
  height?: number;
  variant?: PulsarWaveformVariant;
  label?: string;
  className?: string;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0.06, Math.min(1, value));
}

function sampleLevels(levels: number[], count: number): number[] {
  if (levels.length === 0) return Array.from({ length: count }, () => 0.12);
  if (levels.length === count) return levels.map(clamp01);
  return Array.from({ length: count }, (_, idx) => {
    const pos = (idx / Math.max(1, count - 1)) * (levels.length - 1);
    const low = Math.floor(pos);
    const high = Math.min(levels.length - 1, Math.ceil(pos));
    const frac = pos - low;
    const interpolated = levels[low] * (1 - frac) + levels[high] * frac;
    return clamp01(interpolated);
  });
}

function computeHarmonicFrame(
  count: number,
  timeSec: number,
  status: PulsarWaveformStatus,
): number[] {
  return Array.from({ length: count }, (_, idx) => {
    const u = count > 1 ? idx / (count - 1) : 0.5;
    const envelope = Math.sin(u * Math.PI);
    const bell = 0.25 + 0.75 * envelope * envelope;

    if (status === "idle") {
      const wave = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 + timeSec * 1.15);
      return clamp01(0.09 + wave * 0.12 * bell);
    }
    if (status === "listening") {
      const w1 = Math.sin(u * Math.PI * 4 - timeSec * 2.8);
      const w2 = Math.cos(u * Math.PI * 2 + timeSec * 1.7);
      return clamp01(0.16 + (0.5 + 0.5 * (w1 * 0.65 + w2 * 0.35)) * 0.52 * bell);
    }
    if (status === "thinking") {
      const center = (timeSec * 0.55) % 1;
      const dist = Math.min(Math.abs(u - center), 1 - Math.abs(u - center));
      const pulse = Math.exp(-dist * dist * 26);
      const ripple = 0.5 + 0.5 * Math.sin(u * Math.PI * 5 - timeSec * 4.2);
      return clamp01(0.12 + pulse * 0.62 + ripple * 0.14 * bell);
    }
    // speaking
    const v1 = Math.sin(u * Math.PI * 6 - timeSec * 6.4);
    const v2 = Math.sin(u * Math.PI * 11 + timeSec * 4.3);
    const v3 = Math.cos(u * Math.PI * 3 - timeSec * 2.9);
    const energy = 0.5 + 0.5 * (v1 * 0.45 + v2 * 0.3 + v3 * 0.25);
    return clamp01(0.14 + energy * 0.82 * bell);
  });
}

function buildBaselineFrame(count: number, status: PulsarWaveformStatus): number[] {
  const amp = status === "speaking" ? 0.52 : status === "listening" ? 0.34 : status === "thinking" ? 0.4 : 0.16;
  return Array.from({ length: count }, (_, idx) => {
    const u = count > 1 ? idx / (count - 1) : 0.5;
    const envelope = Math.sin(u * Math.PI);
    return clamp01(0.08 + envelope * envelope * amp);
  });
}

function buildSmoothLinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = (prev.x + curr.x) / 2;
    const midY = (prev.y + curr.y) / 2;
    d += ` Q ${prev.x.toFixed(2)} ${prev.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

export function PulsarWaveform({
  analyser = null,
  levels,
  status = "idle",
  bars = 28,
  height = 48,
  variant = "mirror",
  label = "音频波形",
  className,
}: PulsarWaveformProps) {
  const { isReduced } = useStarMotion();
  const gradId = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const count = Math.max(4, Math.min(96, Math.round(bars)));

  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(() =>
    typeof document !== "undefined" ? document.visibilityState !== "hidden" : true,
  );
  const [animatedFrame, setAnimatedFrame] = useState<number[]>(() =>
    buildBaselineFrame(count, status),
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => {
      setPageVisible(document.visibilityState !== "hidden");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hasExternalLevels = levels !== undefined && levels.length > 0;
  const shouldRunLoop = !isReduced && inView && pageVisible && (!hasExternalLevels || analyser !== null);

  useEffect(() => {
    if (isReduced) {
      setAnimatedFrame(
        hasExternalLevels ? sampleLevels(levels, count) : buildBaselineFrame(count, status),
      );
      return;
    }

    if (!shouldRunLoop) return;

    let rafId: number | null = null;
    const freqBuffer = analyser
      ? new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))
      : null;

    const tick = (nowMs: number) => {
      if (analyser && freqBuffer) {
        analyser.getByteFrequencyData(freqBuffer);
        const binCount = freqBuffer.length;
        const step = binCount / count;
        const next = Array.from({ length: count }, (_, idx) => {
          const start = Math.floor(idx * step);
          const end = Math.max(start + 1, Math.min(binCount, Math.floor((idx + 1) * step)));
          let sum = 0;
          for (let i = start; i < end; i++) {
            sum += freqBuffer[i];
          }
          const avg = sum / ((end - start) * 255);
          return clamp01(avg);
        });
        setAnimatedFrame(next);
      } else {
        setAnimatedFrame(computeHarmonicFrame(count, nowMs * 0.001, status));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [analyser, count, hasExternalLevels, isReduced, levels, shouldRunLoop, status]);

  const frame = useMemo(() => {
    if (analyser) return animatedFrame;
    if (hasExternalLevels) return sampleLevels(levels, count);
    if (isReduced) return buildBaselineFrame(count, status);
    return animatedFrame;
  }, [analyser, animatedFrame, count, hasExternalLevels, isReduced, levels, status]);

  const viewWidth = 280;
  const viewHeight = Math.max(24, height);
  const midY = viewHeight / 2;
  const slotWidth = viewWidth / count;
  const barWidth = Math.max(2, slotWidth * 0.56);

  const linePoints = useMemo(() => {
    if (variant !== "line") return [];
    const padY = 4;
    const usable = viewHeight - padY * 2;
    return frame.map((val, idx) => ({
      x: count > 1 ? (idx / (count - 1)) * viewWidth : viewWidth / 2,
      y: viewHeight - padY - val * usable,
    }));
  }, [count, frame, variant, viewHeight]);

  const linePath = variant === "line" ? buildSmoothLinePath(linePoints) : "";
  const areaPath =
    variant === "line" && linePath
      ? `${linePath} L ${viewWidth} ${viewHeight} L 0 ${viewHeight} Z`
      : "";

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={label}
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden rounded-[var(--star-radius-control)]",
        className,
      )}
      style={{ height: `${viewHeight}px` }}
    >
      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={`pulsar-bar-${gradId}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--star-spark)" />
            <stop offset="50%" stopColor="var(--star-accent)" />
            <stop offset="100%" stopColor="var(--star-accent-2)" />
          </linearGradient>
          <linearGradient id={`pulsar-line-${gradId}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--star-accent-2)" />
            <stop offset="50%" stopColor="var(--star-spark)" />
            <stop offset="100%" stopColor="var(--star-accent)" />
          </linearGradient>
          <linearGradient id={`pulsar-area-${gradId}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {variant === "line" ? (
          <>
            <path
              d={areaPath}
              fill={`url(#pulsar-area-${gradId})`}
              className="forced-colors:hidden"
            />
            <path
              d={linePath}
              fill="none"
              stroke={`url(#pulsar-line-${gradId})`}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="forced-colors:stroke-[Highlight]"
            />
          </>
        ) : variant === "bars" ? (
          frame.map((val, idx) => {
            const h = Math.max(2, val * (viewHeight - 4));
            const x = idx * slotWidth + (slotWidth - barWidth) / 2;
            const y = viewHeight - h - 2;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={barWidth}
                height={h}
                rx={barWidth / 2}
                fill={`url(#pulsar-bar-${gradId})`}
                className="forced-colors:fill-[Highlight]"
              />
            );
          })
        ) : (
          frame.map((val, idx) => {
            const h = Math.max(3, val * (viewHeight - 4));
            const x = idx * slotWidth + (slotWidth - barWidth) / 2;
            const y = midY - h / 2;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={barWidth}
                height={h}
                rx={barWidth / 2}
                fill={`url(#pulsar-bar-${gradId})`}
                className="forced-colors:fill-[Highlight]"
              />
            );
          })
        )}
      </svg>
    </div>
  );
}
