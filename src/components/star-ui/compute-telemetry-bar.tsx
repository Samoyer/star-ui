import React, { useId, useMemo, useState } from "react";
import { ChevronDown, Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { CoronaPopover } from "./corona-popover";
import {
  CoreLoadMatrix,
  getThermalSpectralColor,
  type CoreLoadMatrixProps,
} from "./core-load-matrix";
import { GpuReactorGauge, type GpuTelemetryMetrics } from "./gpu-reactor-gauge";
import { PulsarStatus, type PulsarStatusType } from "./pulsar-status";
import { type StarSurfaceStyle, useStarMotion, useStarSurface } from "./star-provider";

export interface MemorySegment {
  id: string;
  label: string;
  valueGb: number;
  tone?: "accent" | "accent2" | "warning" | "danger" | "neutral";
}

export type MemoryPressure = "nominal" | "warning" | "critical";

export interface MemorySpectrumBarProps {
  totalGb: number;
  usedGb?: number;
  activeGb?: number;
  wiredGb?: number;
  cachedGb?: number;
  compressedGb?: number;
  segments?: MemorySegment[];
  swapUsedGb?: number;
  swapTotalGb?: number;
  pressure?: MemoryPressure;
  history?: number[];
  title?: string;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface ComputeTelemetryBarProps {
  cpuPct: number;
  gpuPct?: number;
  vramUsedGb?: number;
  vramTotalGb?: number;
  memUsedGb: number;
  memTotalGb: number;
  tempC?: number;
  cpuHistory?: number[];
  gpuHistory?: number[];
  memHistory?: number[];
  hostLabel?: string;
  expandable?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface SystemResourceMonitorProps {
  hostName?: string;
  subtitle?: string;
  cpu: Omit<CoreLoadMatrixProps, "surface">;
  gpu?: GpuTelemetryMetrics;
  gpus?: GpuTelemetryMetrics[];
  memory: Omit<MemorySpectrumBarProps, "surface">;
  showCompactBar?: boolean;
  paused?: boolean;
  onPauseToggle?: () => void;
  headerActions?: React.ReactNode;
  embedded?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

type SegmentTone = NonNullable<MemorySegment["tone"]>;

interface ResolvedMemorySegment {
  id: string;
  label: string;
  valueGb: number;
  tone: SegmentTone;
  widthPct: number;
  sharePct: number;
}

const DEBOXED_EMBED_CLASS =
  "!border-0 !bg-transparent !shadow-none !p-0 !rounded-none ![-webkit-backdrop-filter:none] ![backdrop-filter:none] before:hidden after:hidden forced-colors:!border-0";

const TONE_META: Record<
  SegmentTone,
  {
    color: string;
    glow: string;
    forcedFill: string;
    forcedBg: string;
  }
> = {
  accent: {
    color: "var(--star-accent)",
    glow: "color-mix(in oklab, var(--star-accent) 48%, transparent)",
    forcedFill: "forced-colors:fill-[Highlight]",
    forcedBg: "forced-colors:bg-[Highlight]",
  },
  accent2: {
    color: "var(--star-accent-2)",
    glow: "color-mix(in oklab, var(--star-accent-2) 48%, transparent)",
    forcedFill: "forced-colors:fill-[CanvasText]",
    forcedBg: "forced-colors:bg-[CanvasText]",
  },
  warning: {
    color: "var(--star-warning)",
    glow: "color-mix(in oklab, var(--star-warning) 50%, transparent)",
    forcedFill: "forced-colors:fill-[CanvasText]",
    forcedBg: "forced-colors:bg-[CanvasText]",
  },
  danger: {
    color: "var(--star-danger)",
    glow: "color-mix(in oklab, var(--star-danger) 56%, transparent)",
    forcedFill: "forced-colors:fill-[CanvasText]",
    forcedBg: "forced-colors:bg-[CanvasText]",
  },
  neutral: {
    color: "color-mix(in oklab, var(--star-text-muted) 68%, var(--star-text-faint) 32%)",
    glow: "color-mix(in oklab, var(--star-text-muted) 32%, transparent)",
    forcedFill: "forced-colors:fill-[GrayText]",
    forcedBg: "forced-colors:bg-[GrayText]",
  },
};

const PRESSURE_BADGE: Record<MemoryPressure, { status: PulsarStatusType; label: string }> = {
  nominal: { status: "operational", label: "内存充裕" },
  warning: { status: "degraded", label: "压力偏高" },
  critical: { status: "outage", label: "内存吃紧" },
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function clampPct(value: number): number {
  return clamp(value, 0, 100);
}

function nonNeg(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

function formatGb(value: number): string {
  return nonNeg(value).toFixed(1);
}

function formatTotalGb(value: number): string {
  const safe = nonNeg(value);
  return Number.isInteger(safe) ? String(safe) : safe.toFixed(1);
}

function resolveRawMemorySegments(input: {
  usedGb?: number;
  activeGb?: number;
  wiredGb?: number;
  cachedGb?: number;
  compressedGb?: number;
  segments?: MemorySegment[];
}): Array<{ id: string; label: string; valueGb: number; tone: SegmentTone }> {
  if (Array.isArray(input.segments)) {
    return input.segments.map((seg) => ({
      id: seg.id,
      label: seg.label,
      valueGb: nonNeg(seg.valueGb),
      tone: seg.tone ?? "accent",
    }));
  }

  const hasBreakdown =
    input.activeGb !== undefined ||
    input.wiredGb !== undefined ||
    input.compressedGb !== undefined ||
    input.cachedGb !== undefined;

  if (hasBreakdown) {
    const built: Array<{ id: string; label: string; valueGb: number; tone: SegmentTone }> = [];
    if (input.activeGb !== undefined) {
      built.push({ id: "active", label: "活跃内存", valueGb: nonNeg(input.activeGb), tone: "accent" });
    }
    if (input.wiredGb !== undefined) {
      built.push({ id: "wired", label: "内核锁定", valueGb: nonNeg(input.wiredGb), tone: "accent2" });
    }
    if (input.compressedGb !== undefined) {
      built.push({
        id: "compressed",
        label: "压缩内存",
        valueGb: nonNeg(input.compressedGb),
        tone: "warning",
      });
    }
    if (input.cachedGb !== undefined) {
      built.push({ id: "cached", label: "文件缓存", valueGb: nonNeg(input.cachedGb), tone: "neutral" });
    }
    return built;
  }

  return [
    {
      id: "used",
      label: "已用内存",
      valueGb: nonNeg(input.usedGb),
      tone: "accent",
    },
  ];
}

function resolveMemoryUsedGb(input: {
  usedGb?: number;
  activeGb?: number;
  wiredGb?: number;
  cachedGb?: number;
  compressedGb?: number;
  segments?: MemorySegment[];
}): number {
  if (typeof input.usedGb === "number" && Number.isFinite(input.usedGb)) {
    return Math.max(0, input.usedGb);
  }
  const rawSegments = resolveRawMemorySegments(input);
  let sum = 0;
  for (const seg of rawSegments) sum += seg.valueGb;
  return sum;
}

function resolveCpuAverage(cpu: Omit<CoreLoadMatrixProps, "surface">): number {
  if (typeof cpu.totalLoad === "number" && Number.isFinite(cpu.totalLoad)) {
    return clampPct(cpu.totalLoad);
  }
  if (!cpu.cores || cpu.cores.length === 0) return 0;
  let sum = 0;
  for (const core of cpu.cores) sum += clampPct(core.load);
  return clampPct(sum / cpu.cores.length);
}

/** Distinct geometric glyph per memory segment tone (WCAG 1.4.1 dual-channel encoding). */
function SegmentToneGlyph({ tone, size = 10 }: { tone: SegmentTone; size?: number }) {
  const meta = TONE_META[tone];
  const commonProps = {
    width: size,
    height: size,
    viewBox: "0 0 12 12",
    fill: "none",
    className: "shrink-0",
    "aria-hidden": true as const,
  };

  switch (tone) {
    case "accent2":
      return (
        <svg {...commonProps}>
          <path
            d="M6 1.2L10.8 6L6 10.8L1.2 6L6 1.2Z"
            fill={meta.color}
            className={meta.forcedFill}
          />
        </svg>
      );
    case "warning":
      return (
        <svg {...commonProps}>
          <path
            d="M6 1.4L10.8 10.2H1.2L6 1.4Z"
            fill="color-mix(in oklab, var(--star-warning) 32%, transparent)"
            stroke={meta.color}
            strokeWidth="1.25"
            strokeLinejoin="round"
            className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
          />
        </svg>
      );
    case "danger":
      return (
        <svg {...commonProps}>
          <path
            d="M6 0.8L7.4 4.6L11.2 6L7.4 7.4L6 11.2L4.6 7.4L0.8 6L4.6 4.6L6 0.8Z"
            fill={meta.color}
            className={meta.forcedFill}
          />
        </svg>
      );
    case "neutral":
      return (
        <svg {...commonProps}>
          <rect
            x="2.2"
            y="2.2"
            width="7.6"
            height="7.6"
            rx="1.2"
            fill="color-mix(in oklab, var(--star-text-muted) 28%, transparent)"
            stroke={meta.color}
            strokeWidth="1.2"
            className="forced-colors:fill-[Canvas] forced-colors:stroke-[GrayText]"
          />
        </svg>
      );
    case "accent":
    default:
      return (
        <svg {...commonProps}>
          <circle cx="6" cy="6" r="3.4" fill={meta.color} className={meta.forcedFill} />
        </svg>
      );
  }
}

function ThermalMarker({ tempC }: { tempC: number }) {
  if (tempC >= 80) {
    return (
      <svg
        viewBox="0 0 12 12"
        className="h-2.5 w-2.5 shrink-0 forced-colors:text-[CanvasText]"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 0.8L7.4 4.6L11.2 6L7.4 7.4L6 11.2L4.6 7.4L0.8 6L4.6 4.6L6 0.8Z"
          fill="var(--star-danger)"
          className="forced-colors:fill-[CanvasText]"
        />
      </svg>
    );
  }
  if (tempC >= 72) {
    return (
      <svg
        viewBox="0 0 12 12"
        className="h-2.5 w-2.5 shrink-0 forced-colors:text-[CanvasText]"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 1.4L10.8 10.2H1.2L6 1.4Z"
          fill="color-mix(in oklab, var(--star-warning) 28%, transparent)"
          stroke="var(--star-warning)"
          strokeWidth="1.25"
          strokeLinejoin="round"
          className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
        />
      </svg>
    );
  }
  return null;
}

function resolveTempAppearance(tempC: number): {
  color: string;
  label: string;
  level: "cool" | "warm" | "hot" | "overload";
} {
  if (tempC >= 80) {
    return { color: "var(--star-danger)", label: "高温告警", level: "overload" };
  }
  if (tempC >= 72) {
    return { color: "var(--star-warning)", label: "温度偏高", level: "hot" };
  }
  const thermal = getThermalSpectralColor(clampPct(tempC));
  return { color: thermal.color, label: "温控稳定", level: thermal.level };
}

function buildSparklineGeometry(values: number[], width: number, height: number, padY: number) {
  const usableH = height - padY * 2;
  const maxIdx = Math.max(1, values.length - 1);
  const points = values.map((raw, i) => {
    const v = clampPct(raw);
    return {
      x: (i / maxIdx) * width,
      y: padY + (1 - v / 100) * usableH,
      v,
    };
  });
  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `M${points[0].x.toFixed(1)},${height - 1} ${points
    .map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ")} L${points[points.length - 1].x.toFixed(1)},${height - 1} Z`;
  return {
    points,
    polyline,
    area,
    latestPt: points[points.length - 1],
    latest: Math.round(points[points.length - 1].v),
    peak: Math.round(Math.max(...points.map((p) => p.v))),
    count: values.length,
  };
}

function InlineMiniSparkline({
  values,
  color,
  className,
}: {
  values: number[];
  color: string;
  className?: string;
}) {
  const geom = useMemo(() => buildSparklineGeometry(values, 36, 14, 2), [values]);
  return (
    <svg
      viewBox="0 0 36 14"
      aria-hidden="true"
      className={cn("h-3 w-8 shrink-0 overflow-visible", className)}
    >
      <polyline
        points={geom.polyline}
        fill="none"
        stroke={color}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="forced-colors:stroke-[Highlight]"
      />
      <circle
        cx={geom.latestPt.x}
        cy={geom.latestPt.y}
        r="1.7"
        fill={color}
        className="forced-colors:fill-[Highlight]"
      />
    </svg>
  );
}

const MEM_SPARK_W = 360;
const MEM_SPARK_H = 44;

export function MemorySpectrumBar({
  totalGb,
  usedGb,
  activeGb,
  wiredGb,
  cachedGb,
  compressedGb,
  segments,
  swapUsedGb,
  swapTotalGb,
  pressure,
  history,
  title = "星际内存光谱分配",
  surface,
  className,
}: MemorySpectrumBarProps) {
  const { isReduced } = useStarMotion();
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;
  const sparkGradId = useId().replace(/:/g, "");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const computed = useMemo(() => {
    const displayTotal = nonNeg(totalGb);
    const safeTotal = displayTotal > 0 ? displayTotal : 1;
    const rawSegments = resolveRawMemorySegments({
      usedGb,
      activeGb,
      wiredGb,
      cachedGb,
      compressedGb,
      segments,
    });
    const segSum = rawSegments.reduce((acc, s) => acc + s.valueGb, 0);
    const scaleBase = segSum > safeTotal ? segSum : safeTotal;

    const resolvedSegments: ResolvedMemorySegment[] = rawSegments.map((seg) => ({
      ...seg,
      widthPct: displayTotal > 0 || segSum > 0 ? clampPct((seg.valueGb / scaleBase) * 100) : 0,
      sharePct: displayTotal > 0 ? clampPct((seg.valueGb / safeTotal) * 100) : 0,
    }));

    const resolvedUsed =
      typeof usedGb === "number" && Number.isFinite(usedGb) ? Math.max(0, usedGb) : segSum;
    const freeGb = Math.max(0, displayTotal - resolvedUsed);
    const usedPct = displayTotal > 0 ? clampPct((resolvedUsed / safeTotal) * 100) : 0;

    const resolvedPressure: MemoryPressure =
      pressure ?? (usedPct >= 90 ? "critical" : usedPct >= 75 ? "warning" : "nominal");

    return {
      displayTotal,
      resolvedSegments,
      resolvedUsed,
      freeGb,
      usedPct,
      resolvedPressure,
    };
  }, [activeGb, cachedGb, compressedGb, pressure, segments, totalGb, usedGb, wiredGb]);

  const activeId = hoveredId ?? selectedId;
  const activeSegment =
    activeId !== null ? computed.resolvedSegments.find((s) => s.id === activeId) ?? null : null;

  const badge = PRESSURE_BADGE[computed.resolvedPressure];

  const hasSwap =
    typeof swapTotalGb === "number" && Number.isFinite(swapTotalGb) && swapTotalGb > 0;
  const swapUsed = hasSwap ? nonNeg(swapUsedGb) : 0;
  const swapPct = hasSwap ? clampPct((swapUsed / swapTotalGb!) * 100) : 0;
  const swapTone: SegmentTone = swapPct >= 85 ? "danger" : swapPct >= 60 ? "warning" : "accent2";

  const sparkline = useMemo(() => {
    if (!history || history.length < 2) return null;
    return buildSparklineGeometry(history, MEM_SPARK_W, MEM_SPARK_H, 4);
  }, [history]);

  const sparkColor =
    computed.resolvedPressure === "critical"
      ? "var(--star-danger)"
      : computed.resolvedPressure === "warning"
        ? "var(--star-warning)"
        : "var(--star-accent)";

  const barAriaLabel = `${title}：已用 ${formatGb(computed.resolvedUsed)} / ${formatTotalGb(
    computed.displayTotal,
  )} GB（${Math.round(computed.usedPct)}%），可用 ${formatGb(computed.freeGb)} GB，状态${
    badge.label
  }；组成：${computed.resolvedSegments
    .map((s) => `${s.label} ${formatGb(s.valueGb)} GB`)
    .join("，")}`;

  return (
    <section
      data-surface={surface}
      data-star-surface-effective={effectiveSurface}
      data-memory-pressure={computed.resolvedPressure}
      className={cn(
        "star-surface-panel relative w-full min-w-0 overflow-hidden rounded-[var(--star-radius-xl)] p-4 sm:p-5",
        className,
      )}
    >
      {/* Header */}
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="min-w-0 truncate text-[14px] font-semibold tracking-tight text-[var(--star-text)] sm:text-[15px]">
              {title}
            </h3>
            <PulsarStatus status={badge.status} label={badge.label} variant="pill" size="xs" />
          </div>
          <div className="font-star-mono flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--star-text-muted)] tabular-nums">
            <span>{`可用 ${formatGb(computed.freeGb)} GB`}</span>
            {activeSegment ? (
              <span className="text-[var(--star-text)] forced-colors:text-[CanvasText]">
                {`· 聚焦 ${activeSegment.label} ${formatGb(activeSegment.valueGb)} GB (${Math.round(
                  activeSegment.sharePct,
                )}%)`}
              </span>
            ) : null}
          </div>
        </div>

        <div className="font-star-mono flex min-w-0 shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
          <span className="text-[20px] leading-none font-semibold tracking-tight text-[var(--star-text)] sm:text-[22px] forced-colors:text-[CanvasText]">
            {Math.round(computed.usedPct)}
            <span className="ml-0.5 text-[12px] font-normal text-[var(--star-text-muted)]">%</span>
          </span>
          <span className="text-[11px] text-[var(--star-text-faint)] forced-colors:text-[CanvasText]">
            {`${formatGb(computed.resolvedUsed)} / ${formatTotalGb(computed.displayTotal)} GB`}
          </span>
        </div>
      </div>

      {/* Segmented Milky Way Spectral Ribbon */}
      <div
        role="img"
        aria-label={barAriaLabel}
        onPointerLeave={() => setHoveredId(null)}
        className={cn(
          "relative mt-3.5 flex h-4 w-full min-w-0 gap-[2px] overflow-hidden rounded-full p-[2px]",
          "bg-[color-mix(in_oklab,var(--star-text-faint)_12%,transparent)]",
          "shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]",
          "forced-colors:border forced-colors:border-[GrayText] forced-colors:bg-[Canvas]",
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-[1px] h-px bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--star-spark)_22%,transparent)_35%,color-mix(in_oklab,var(--star-accent-2)_18%,transparent)_65%,transparent)] forced-colors:hidden"
        />
        {computed.resolvedSegments.map((seg, idx) => {
          if (seg.widthPct <= 0) return null;
          const meta = TONE_META[seg.tone];
          const isActive = activeId === seg.id;
          const isDimmed = activeId !== null && !isActive;

          return (
            <div
              key={seg.id}
              data-segment-id={seg.id}
              onPointerEnter={() => setHoveredId(seg.id)}
              onClick={() => setSelectedId((prev) => (prev === seg.id ? null : seg.id))}
              title={`${seg.label}: ${formatGb(seg.valueGb)} GB (${Math.round(seg.sharePct)}%)`}
              className={cn(
                "relative h-full min-w-[3px] cursor-pointer overflow-hidden rounded-full first:rounded-l-full last:rounded-r-full",
                !isReduced && "transition-[width,opacity,filter,box-shadow] duration-200 ease-[var(--star-ease)]",
                meta.forcedBg,
                isActive && "z-10 ring-1 ring-[var(--star-spark)] forced-colors:outline-2 forced-colors:outline-[Highlight]",
              )}
              style={{
                width: `${seg.widthPct}%`,
                backgroundImage: `linear-gradient(90deg, color-mix(in oklab, ${meta.color} 72%, transparent) 0%, ${meta.color} 55%, color-mix(in oklab, var(--star-spark) 42%, ${meta.color}) 100%)`,
                opacity: isDimmed ? 0.28 : 1,
                filter: isActive ? "brightness(1.22)" : undefined,
                boxShadow:
                  !isReduced
                    ? isActive
                      ? `0 0 14px ${meta.glow}`
                      : `0 0 8px color-mix(in oklab, ${meta.color} 28%, transparent)`
                    : undefined,
              }}
            >
              {/* Luminous top starlight filament */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--star-spark)_78%,transparent)_45%,var(--star-spark)_92%,transparent)] opacity-85 forced-colors:hidden"
              />
              {/* Subtle deterministic stardust specks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 forced-colors:hidden"
                style={{
                  backgroundImage: `radial-gradient(circle 1px at ${(18 + idx * 23) % 78}% 45%, color-mix(in oklab, var(--star-spark) 90%, transparent), transparent 100%), radial-gradient(circle 0.9px at ${(54 + idx * 19) % 86}% 68%, color-mix(in oklab, var(--star-spark) 72%, transparent), transparent 100%), radial-gradient(circle 0.8px at ${(82 - idx * 17 + 100) % 90}% 34%, color-mix(in oklab, var(--star-spark) 68%, transparent), transparent 100%)`,
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Interactive Legend Pills */}
      <div
        role="group"
        aria-label="内存分段图例筛选"
        className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2"
      >
        {computed.resolvedSegments.map((seg) => {
          const isSelected = selectedId === seg.id;
          const isActive = activeId === seg.id;
          const isDimmed = activeId !== null && !isActive;
          const meta = TONE_META[seg.tone];

          return (
            <button
              key={seg.id}
              type="button"
              aria-pressed={isSelected}
              onPointerEnter={() => setHoveredId(seg.id)}
              onPointerLeave={() => setHoveredId((prev) => (prev === seg.id ? null : prev))}
              onClick={() => setSelectedId((prev) => (prev === seg.id ? null : seg.id))}
              className={cn(
                "inline-flex max-w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-none outline-none",
                !isReduced && "transition-[background-color,border-color,opacity] duration-150 ease-[var(--star-ease)]",
                isActive
                  ? "border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-text-faint)_14%,transparent)] text-[var(--star-text)]"
                  : "border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-text-faint)_4%,transparent)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
                "focus-visible:ring-1 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--star-bg)]",
                "forced-colors:border-[GrayText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
                isSelected && "forced-colors:border-2 forced-colors:border-[Highlight]",
              )}
              style={{
                opacity: isDimmed ? 0.55 : 1,
                borderColor: isSelected ? `color-mix(in oklab, ${meta.color} 58%, transparent)` : undefined,
              }}
            >
              <SegmentToneGlyph tone={seg.tone} size={9} />
              <span className="truncate">{seg.label}</span>
              <span className="font-star-mono shrink-0 text-[var(--star-text)] tabular-nums forced-colors:text-[CanvasText]">
                {`${formatGb(seg.valueGb)}G`}
              </span>
              <span className="font-star-mono shrink-0 text-[10px] text-[var(--star-text-faint)] tabular-nums forced-colors:text-[GrayText]">
                {`${Math.round(seg.sharePct)}%`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Optional Swap Rail */}
      {hasSwap ? (
        <div className="mt-3.5 min-w-0">
          <div className="star-fading-hairline mb-3" aria-hidden="true" />
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-[var(--star-text-muted)]">
              <SegmentToneGlyph tone={swapTone} size={9} />
              <span className="truncate">交换区 Swap</span>
            </span>
            <span className="font-star-mono shrink-0 text-[var(--star-text-faint)] tabular-nums forced-colors:text-[CanvasText]">
              {`${formatGb(swapUsed)} / ${formatTotalGb(swapTotalGb!)} GB (${Math.round(swapPct)}%)`}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`交换区 Swap 使用率 ${Math.round(swapPct)}%`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(swapPct)}
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--star-text-faint)_14%,transparent)] forced-colors:border forced-colors:border-[GrayText] forced-colors:bg-[Canvas]"
          >
            <div
              className={cn(
                "h-full rounded-full",
                !isReduced && "transition-[width,background-color] duration-300 ease-[var(--star-ease)]",
                TONE_META[swapTone].forcedBg,
              )}
              style={{
                width: `${swapPct}%`,
                backgroundColor: TONE_META[swapTone].color,
              }}
            />
          </div>
        </div>
      ) : null}

      {/* Optional History Sparkline */}
      {sparkline ? (
        <div className="mt-3.5 min-w-0">
          <div className="star-fading-hairline mb-2.5" aria-hidden="true" />
          <div className="mb-1 flex min-w-0 items-center justify-between gap-2 text-[10px] text-[var(--star-text-faint)]">
            <span>内存占用趋势</span>
            <span className="font-star-mono tabular-nums">
              {`当前 ${sparkline.latest}% · 峰值 ${sparkline.peak}%`}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${MEM_SPARK_W} ${MEM_SPARK_H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={`内存占用趋势图，共 ${sparkline.count} 个采样点，当前 ${sparkline.latest}%，峰值 ${sparkline.peak}%`}
            className="block h-[42px] w-full overflow-visible"
          >
            <defs>
              <linearGradient id={`mem-spark-${sparkGradId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={sparkColor} stopOpacity="0.26" />
                <stop offset="100%" stopColor={sparkColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>
            <path
              d={sparkline.area}
              fill={`url(#mem-spark-${sparkGradId})`}
              className="forced-colors:hidden"
            />
            <polyline
              points={sparkline.polyline}
              fill="none"
              stroke={sparkColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="forced-colors:stroke-[Highlight]"
            />
            <circle
              cx={sparkline.latestPt.x}
              cy={sparkline.latestPt.y}
              r="2.4"
              fill={sparkColor}
              className="forced-colors:fill-[Highlight]"
            />
          </svg>
        </div>
      ) : null}
    </section>
  );
}

function PopoverMetricRow({
  label,
  valueText,
  pct,
  color,
  isReduced,
  tone,
}: {
  label: string;
  valueText: string;
  pct: number;
  color: string;
  isReduced: boolean;
  tone: SegmentTone;
}) {
  const safePct = clampPct(pct);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-[var(--star-text-muted)]">
          <SegmentToneGlyph tone={tone} size={8} />
          <span className="truncate">{label}</span>
        </span>
        <span className="font-star-mono shrink-0 text-[var(--star-text)] tabular-nums forced-colors:text-[CanvasText]">
          {valueText}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} ${Math.round(safePct)}%`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(safePct)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--star-text-faint)_16%,transparent)] forced-colors:border forced-colors:border-[GrayText] forced-colors:bg-[Canvas]"
      >
        <div
          className={cn(
            "h-full rounded-full",
            !isReduced && "transition-[width,background-color] duration-200 ease-[var(--star-ease)]",
            TONE_META[tone].forcedBg,
          )}
          style={{ width: `${safePct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function ComputeTelemetryBar({
  cpuPct,
  gpuPct,
  vramUsedGb,
  vramTotalGb,
  memUsedGb,
  memTotalGb,
  tempC,
  cpuHistory,
  gpuHistory,
  memHistory,
  hostLabel,
  expandable = false,
  surface,
  className,
}: ComputeTelemetryBarProps) {
  const { isReduced } = useStarMotion();
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;
  const [popoverOpen, setPopoverOpen] = useState(false);

  const metrics = useMemo(() => {
    const safeCpu = clampPct(cpuPct);
    const hasGpu = typeof gpuPct === "number" && Number.isFinite(gpuPct);
    const safeGpu = hasGpu ? clampPct(gpuPct!) : undefined;
    const hasVram =
      typeof vramTotalGb === "number" && Number.isFinite(vramTotalGb) && vramTotalGb > 0;
    const safeVramUsed = hasVram ? nonNeg(vramUsedGb) : 0;
    const vramPct = hasVram ? clampPct((safeVramUsed / vramTotalGb!) * 100) : 0;
    const safeMemTotal = nonNeg(memTotalGb);
    const safeMemUsed = nonNeg(memUsedGb);
    const memPct = safeMemTotal > 0 ? clampPct((safeMemUsed / safeMemTotal) * 100) : 0;
    const hasTemp = typeof tempC === "number" && Number.isFinite(tempC);
    const safeTemp = hasTemp ? tempC! : 0;

    let status: PulsarStatusType = "operational";
    let statusLabel = "运行平稳";
    if (
      (hasTemp && safeTemp >= 80) ||
      safeCpu >= 90 ||
      memPct >= 90 ||
      (safeGpu !== undefined && safeGpu >= 95)
    ) {
      status = "outage";
      statusLabel = "高载告警";
    } else if (
      (hasTemp && safeTemp >= 72) ||
      safeCpu >= 75 ||
      memPct >= 75 ||
      (safeGpu !== undefined && safeGpu >= 85)
    ) {
      status = "degraded";
      statusLabel = "负载偏高";
    }

    const cpuThermal = getThermalSpectralColor(safeCpu);
    const gpuThermal = safeGpu !== undefined ? getThermalSpectralColor(safeGpu) : null;
    const memColor =
      memPct >= 90 ? "var(--star-danger)" : memPct >= 75 ? "var(--star-warning)" : "var(--star-accent)";
    const tempMeta = hasTemp ? resolveTempAppearance(safeTemp) : null;

    return {
      safeCpu,
      hasGpu,
      safeGpu,
      hasVram,
      safeVramUsed,
      vramPct,
      safeMemTotal,
      safeMemUsed,
      memPct,
      hasTemp,
      safeTemp,
      status,
      statusLabel,
      cpuThermal,
      gpuThermal,
      memColor,
      tempMeta,
    };
  }, [cpuPct, gpuPct, memTotalGb, memUsedGb, tempC, vramTotalGb, vramUsedGb]);

  const cpuTone: SegmentTone =
    metrics.safeCpu >= 90 ? "danger" : metrics.safeCpu >= 75 ? "warning" : "accent";
  const gpuTone: SegmentTone =
    (metrics.safeGpu ?? 0) >= 90
      ? "danger"
      : (metrics.safeGpu ?? 0) >= 75
        ? "warning"
        : "accent2";
  const memTone: SegmentTone =
    metrics.memPct >= 90 ? "danger" : metrics.memPct >= 75 ? "warning" : "accent";

  const barItems = (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
      <div className="inline-flex min-w-0 items-center gap-1.5">
        <PulsarStatus
          status={metrics.status}
          label={metrics.statusLabel}
          hideLabel
          size="xs"
        />
        {hostLabel ? (
          <span className="font-star-mono min-w-0 truncate text-[11px] font-medium tracking-tight text-[var(--star-text)] forced-colors:text-[CanvasText]">
            {hostLabel}
          </span>
        ) : null}
      </div>

      {/* CPU */}
      <span className="font-star-mono inline-flex shrink-0 items-center gap-1.5 text-[11px] whitespace-nowrap tabular-nums">
        <span className="text-[var(--star-text-faint)]">CPU</span>
        <span
          className="font-semibold forced-colors:text-[CanvasText]"
          style={{
            color:
              metrics.safeCpu >= 75 ? metrics.cpuThermal.color : "var(--star-text)",
          }}
        >
          {`${Math.round(metrics.safeCpu)}%`}
        </span>
        {cpuHistory && cpuHistory.length >= 2 ? (
          <InlineMiniSparkline values={cpuHistory} color={metrics.cpuThermal.color} />
        ) : null}
      </span>

      {/* GPU */}
      {metrics.hasGpu && metrics.safeGpu !== undefined && metrics.gpuThermal ? (
        <span className="font-star-mono inline-flex shrink-0 items-center gap-1.5 text-[11px] whitespace-nowrap tabular-nums">
          <span className="text-[var(--star-text-faint)]">GPU</span>
          <span
            className="font-semibold forced-colors:text-[CanvasText]"
            style={{
              color:
                metrics.safeGpu >= 75 ? metrics.gpuThermal.color : "var(--star-text)",
            }}
          >
            {`${Math.round(metrics.safeGpu)}%`}
          </span>
          {gpuHistory && gpuHistory.length >= 2 ? (
            <InlineMiniSparkline values={gpuHistory} color={metrics.gpuThermal.color} />
          ) : null}
        </span>
      ) : null}

      {/* VRAM */}
      {metrics.hasVram ? (
        <span className="font-star-mono inline-flex shrink-0 items-center gap-1 text-[11px] whitespace-nowrap tabular-nums">
          <span className="text-[var(--star-text-faint)]">VRAM</span>
          <span className="text-[var(--star-text-muted)] forced-colors:text-[CanvasText]">
            {`${formatGb(metrics.safeVramUsed)}/${formatTotalGb(vramTotalGb!)}G`}
          </span>
        </span>
      ) : null}

      {/* MEM */}
      <span className="font-star-mono inline-flex shrink-0 items-center gap-1.5 text-[11px] whitespace-nowrap tabular-nums">
        <span className="text-[var(--star-text-faint)]">MEM</span>
        <span
          className="text-[var(--star-text-muted)] forced-colors:text-[CanvasText]"
          style={{
            color: metrics.memPct >= 75 ? metrics.memColor : undefined,
          }}
        >
          {`${formatGb(metrics.safeMemUsed)}/${formatTotalGb(metrics.safeMemTotal)}G`}
        </span>
        {memHistory && memHistory.length >= 2 ? (
          <InlineMiniSparkline values={memHistory} color={metrics.memColor} />
        ) : null}
      </span>

      {/* Temperature */}
      {metrics.hasTemp && metrics.tempMeta ? (
        <span className="font-star-mono inline-flex shrink-0 items-center gap-1 text-[11px] whitespace-nowrap tabular-nums">
          <ThermalMarker tempC={metrics.safeTemp} />
          <span
            className="font-semibold forced-colors:text-[CanvasText]"
            style={{ color: metrics.tempMeta.color }}
          >
            {`${Math.round(metrics.safeTemp)}°C`}
          </span>
        </span>
      ) : null}
    </div>
  );

  if (expandable) {
    return (
      <div
        data-surface={surface}
        data-star-surface-effective={effectiveSurface}
        className={cn(
          "star-surface-panel relative w-full min-w-0 overflow-hidden rounded-[var(--star-radius)] px-3 py-2",
          className,
        )}
      >
        <CoronaPopover
          open={popoverOpen}
          onOpenChange={setPopoverOpen}
          side="bottom"
          align="center"
          offset={8}
          ariaLabel="算力遥测详情"
          contentClassName="w-[min(320px,calc(100vw-24px))] p-3.5"
          trigger={
            <button
              type="button"
              className={cn(
                "flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[var(--star-radius-control)] text-left outline-none",
                "focus-visible:ring-1 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--star-bg)]",
                "forced-colors:text-[CanvasText]",
              )}
            >
              {barItems}
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-[var(--star-text-faint)]",
                  !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
                  popoverOpen && "rotate-180 text-[var(--star-text)]",
                )}
              />
            </button>
          }
        >
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="min-w-0 truncate text-[12px] font-semibold text-[var(--star-text)]">
                {hostLabel ?? "算力遥测摘要"}
              </span>
              <PulsarStatus
                status={metrics.status}
                label={metrics.statusLabel}
                variant="pill"
                size="xs"
              />
            </div>

            <div className="star-fading-hairline" aria-hidden="true" />

            <div className="flex min-w-0 flex-col gap-2.5">
              <PopoverMetricRow
                label="CPU 算力"
                valueText={`${Math.round(metrics.safeCpu)}%`}
                pct={metrics.safeCpu}
                color={metrics.cpuThermal.color}
                tone={cpuTone}
                isReduced={isReduced}
              />

              {metrics.hasGpu && metrics.safeGpu !== undefined && metrics.gpuThermal ? (
                <PopoverMetricRow
                  label="GPU 算力"
                  valueText={`${Math.round(metrics.safeGpu)}%`}
                  pct={metrics.safeGpu}
                  color={metrics.gpuThermal.color}
                  tone={gpuTone}
                  isReduced={isReduced}
                />
              ) : null}

              {metrics.hasVram ? (
                <PopoverMetricRow
                  label="VRAM 显存"
                  valueText={`${formatGb(metrics.safeVramUsed)} / ${formatTotalGb(vramTotalGb!)} GB`}
                  pct={metrics.vramPct}
                  color={metrics.vramPct >= 90 ? "var(--star-warning)" : "var(--star-accent-2)"}
                  tone={metrics.vramPct >= 90 ? "warning" : "accent2"}
                  isReduced={isReduced}
                />
              ) : null}

              <PopoverMetricRow
                label="系统内存"
                valueText={`${formatGb(metrics.safeMemUsed)} / ${formatTotalGb(metrics.safeMemTotal)} GB`}
                pct={metrics.memPct}
                color={metrics.memColor}
                tone={memTone}
                isReduced={isReduced}
              />
            </div>

            {metrics.hasTemp && metrics.tempMeta ? (
              <>
                <div className="star-fading-hairline" aria-hidden="true" />
                <div className="flex min-w-0 items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[var(--star-text-muted)]">
                    <ThermalMarker tempC={metrics.safeTemp} />
                    <span>核心温度</span>
                  </span>
                  <span className="font-star-mono inline-flex items-center gap-1.5 tabular-nums forced-colors:text-[CanvasText]">
                    <span className="text-[10px] text-[var(--star-text-faint)]">
                      {metrics.tempMeta.label}
                    </span>
                    <span className="font-semibold" style={{ color: metrics.tempMeta.color }}>
                      {`${Math.round(metrics.safeTemp)}°C`}
                    </span>
                  </span>
                </div>
              </>
            ) : null}
          </div>
        </CoronaPopover>
      </div>
    );
  }

  return (
    <div
      data-surface={surface}
      data-star-surface-effective={effectiveSurface}
      className={cn(
        "star-surface-panel relative flex w-full min-w-0 items-center overflow-hidden rounded-[var(--star-radius)] px-3 py-2",
        className,
      )}
    >
      {barItems}
    </div>
  );
}

export function SystemResourceMonitor({
  hostName = "深空算力主机 · ORION-GPU-01",
  subtitle,
  cpu,
  gpu,
  gpus,
  memory,
  showCompactBar = true,
  paused = false,
  onPauseToggle,
  headerActions,
  embedded = false,
  surface,
  className,
}: SystemResourceMonitorProps) {
  const { isReduced } = useStarMotion();
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;

  const gpuList = useMemo(() => {
    if (gpus && gpus.length > 0) return gpus;
    if (gpu) return [gpu];
    return [];
  }, [gpu, gpus]);

  const primaryGpu = gpuList[0];
  const compactCpuPct = useMemo(() => resolveCpuAverage(cpu), [cpu]);
  const compactMemUsed = useMemo(() => resolveMemoryUsedGb(memory), [memory]);

  return (
    <section
      data-surface={surface}
      data-star-surface-effective={effectiveSurface}
      data-telemetry-paused={paused ? "true" : "false"}
      data-embedded={embedded ? "true" : undefined}
      className={cn(
        embedded
          ? "relative w-full min-w-0 p-0"
          : "star-surface-panel relative w-full min-w-0 overflow-hidden rounded-[var(--star-radius-xl)] p-4 sm:p-5",
        className,
      )}
    >
      {/* Monitor Header */}
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-[var(--star-text)] sm:text-[16px]">
            {hostName}
          </h2>
          {subtitle ? (
            <p className="font-star-mono min-w-0 truncate text-[11px] tracking-tight text-[var(--star-text-faint)]">
              {subtitle}
            </p>
          ) : null}
        </div>

        <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">
          {headerActions}
          {onPauseToggle ? (
            <button
              type="button"
              aria-pressed={Boolean(paused)}
              onClick={onPauseToggle}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-none font-medium outline-none whitespace-nowrap",
                !isReduced && "transition-[background-color,border-color,color] duration-150 ease-[var(--star-ease)]",
                paused
                  ? "border-[color-mix(in_oklab,var(--star-warning)_48%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_12%,transparent)] text-[var(--star-warning)]"
                  : "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text-faint)_6%,transparent)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
                "focus-visible:ring-1 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--star-bg)]",
                "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
              )}
            >
              {paused ? (
                <Play aria-hidden="true" className="h-3 w-3 shrink-0" />
              ) : (
                <Pause aria-hidden="true" className="h-3 w-3 shrink-0" />
              )}
              <span>{paused ? "恢复实时采样" : "暂停采样"}</span>
            </button>
          ) : null}
        </div>
      </header>

      {/* Optional Embedded Compact Bar */}
      {showCompactBar ? (
        <>
          <div className="star-fading-hairline my-3.5" aria-hidden="true" />
          <ComputeTelemetryBar
            surface="void"
            className={DEBOXED_EMBED_CLASS}
            cpuPct={compactCpuPct}
            gpuPct={primaryGpu?.utilization}
            vramUsedGb={primaryGpu?.vramUsedGb}
            vramTotalGb={primaryGpu?.vramTotalGb}
            memUsedGb={compactMemUsed}
            memTotalGb={memory.totalGb}
            tempC={primaryGpu?.temperatureC}
            cpuHistory={cpu.history}
            gpuHistory={primaryGpu?.history}
            memHistory={memory.history}
          />
        </>
      ) : null}

      <div className="star-fading-hairline mt-3.5" aria-hidden="true" />

      {/* Main CPU + GPU Grid */}
      <div className="grid min-w-0 grid-cols-1 gap-5 pt-4 lg:grid-cols-12 lg:gap-6">
        <div className={cn("min-w-0", gpuList.length > 0 ? "lg:col-span-7" : "lg:col-span-12")}>
          <CoreLoadMatrix
            {...cpu}
            surface="void"
            className={cn(DEBOXED_EMBED_CLASS, cpu.className)}
          />
        </div>

        {gpuList.length > 0 ? (
          <div className="flex min-w-0 flex-col lg:col-span-5">
            {gpuList.map((entry, index) => (
              <div key={`${entry.name}-${index}`} className="min-w-0">
                {index > 0 ? (
                  <div className="star-fading-hairline my-4" aria-hidden="true" />
                ) : null}
                <GpuReactorGauge
                  gpu={entry}
                  slotLabel={gpuList.length > 1 ? `GPU ${index}` : undefined}
                  compact={gpuList.length > 1}
                  surface="void"
                  className={DEBOXED_EMBED_CLASS}
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Bottom Memory Spectrum */}
      <div className="star-fading-hairline my-4" aria-hidden="true" />
      <MemorySpectrumBar
        {...memory}
        surface="void"
        className={cn(DEBOXED_EMBED_CLASS, memory.className)}
      />
    </section>
  );
}
