import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { OrbitalLayer, useOrbitalFloating } from "@/lib/orbital-floating";
import { PulsarStatus, type PulsarStatusType } from "./pulsar-status";
import { type StarSurfaceStyle, useStarMotion, useStarSurface } from "./star-provider";

export interface CpuCoreEntry {
  id: string;
  label?: string;
  load: number;
  kind?: "P" | "E";
  freqGhz?: number;
}

export interface CoreLoadMatrixProps {
  cores: CpuCoreEntry[];
  title?: string;
  modelName?: string;
  totalLoad?: number;
  systemLoad?: number;
  clockGhz?: number;
  processCount?: number;
  history?: number[];
  systemHistory?: number[];
  columns?: number;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface ThermalSpectralInfo {
  level: "cool" | "warm" | "hot" | "overload";
  label: string;
  color: string;
  glow: string;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

function formatLoadValue(pct: number): string {
  const clamped = clampPct(pct);
  return Number.isInteger(clamped) ? String(clamped) : clamped.toFixed(1);
}

export function getThermalSpectralColor(pct: number): ThermalSpectralInfo {
  const safe = clampPct(pct);
  if (safe < 45) {
    return {
      level: "cool",
      label: "低温巡航",
      color: "var(--star-accent)",
      glow: "color-mix(in oklab, var(--star-accent) 45%, transparent)",
    };
  }
  if (safe < 75) {
    return {
      level: "warm",
      label: "标准负载",
      color: "color-mix(in oklab, var(--star-warning) 62%, var(--star-starlight, var(--star-spark)) 38%)",
      glow: "color-mix(in oklab, var(--star-warning) 38%, transparent)",
    };
  }
  if (safe < 90) {
    return {
      level: "hot",
      label: "高热逼近",
      color: "var(--star-warning)",
      glow: "color-mix(in oklab, var(--star-warning) 52%, transparent)",
    };
  }
  return {
    level: "overload",
    label: "超新星过载",
    color: "var(--star-danger)",
    glow: "color-mix(in oklab, var(--star-danger) 62%, transparent)",
  };
}

function getSafeBoundingClientRect(node: HTMLElement | null): DOMRect | null {
  if (!node || typeof node.getBoundingClientRect !== "function") return null;
  try {
    return node.getBoundingClientRect();
  } catch {
    return null;
  }
}

function buildCoreAriaLabel(core: CpuCoreEntry, index: number, thermal: ThermalSpectralInfo): string {
  const label = core.label ?? `C${index}`;
  const parts: string[] = [label];
  if (core.kind === "P") parts.push("P核");
  if (core.kind === "E") parts.push("E核");
  parts.push(`负载 ${Math.round(clampPct(core.load))}%`);
  if (typeof core.freqGhz === "number" && Number.isFinite(core.freqGhz)) {
    parts.push(`${core.freqGhz.toFixed(2)} GHz`);
  }
  parts.push(thermal.label);
  return parts.join("，");
}

function ThermalGlyph({ level, color }: { level: ThermalSpectralInfo["level"]; color: string }) {
  if (level === "overload") {
    return (
      <svg
        viewBox="0 0 12 12"
        className="h-2.5 w-2.5 shrink-0 forced-colors:text-[CanvasText]"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 0.6L7.35 4.65L11.4 6L7.35 7.35L6 11.4L4.65 7.35L0.6 6L4.65 4.65L6 0.6Z"
          fill={color}
          className="forced-colors:fill-[CanvasText]"
        />
      </svg>
    );
  }
  if (level === "hot") {
    return (
      <svg
        viewBox="0 0 12 12"
        className="h-2.5 w-2.5 shrink-0 forced-colors:text-[CanvasText]"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 1.2L10.8 10.2H1.2L6 1.2Z"
          fill="color-mix(in oklab, var(--star-warning) 28%, transparent)"
          stroke={color}
          strokeWidth="1.2"
          strokeLinejoin="round"
          className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
        />
      </svg>
    );
  }
  if (level === "warm") {
    return (
      <svg
        viewBox="0 0 12 12"
        className="h-2.5 w-2.5 shrink-0 forced-colors:text-[CanvasText]"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 1.4L10.6 6L6 10.6L1.4 6L6 1.4Z"
          fill={color}
          className="forced-colors:fill-[CanvasText]"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 12 12"
      className="h-2.5 w-2.5 shrink-0 forced-colors:text-[Highlight]"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="6"
        cy="6"
        r="3.2"
        fill={color}
        className="forced-colors:fill-[Highlight]"
      />
    </svg>
  );
}

function SupernovaSpike({ color, isReduced }: { color: string; isReduced: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={cn(
        "pointer-events-none h-3 w-3 shrink-0 forced-colors:text-[CanvasText]",
        !isReduced && "star-pulsar-dot",
      )}
      fill="none"
    >
      <path
        d="M8 0.5L9.45 6.55L15.5 8L9.45 9.45L8 15.5L6.55 9.45L0.5 8L6.55 6.55L8 0.5Z"
        fill={color}
        className="forced-colors:fill-[CanvasText]"
      />
      <circle
        cx="8"
        cy="8"
        r="1.75"
        fill="var(--star-spark)"
        className="forced-colors:fill-[Canvas]"
      />
    </svg>
  );
}

interface WaveformSeriesPoint {
  x: number;
  y: number;
  v: number;
}

const WAVE_W = 400;
const WAVE_H = 72;
const WAVE_PAD_Y = 6;

function buildSeriesPoints(values: number[]): WaveformSeriesPoint[] {
  const usableH = WAVE_H - WAVE_PAD_Y * 2;
  const maxIdx = Math.max(1, values.length - 1);
  return values.map((raw, i) => {
    const v = clampPct(raw);
    const x = (i / maxIdx) * WAVE_W;
    const y = WAVE_PAD_Y + (1 - v / 100) * usableH;
    return { x, y, v };
  });
}

function toPolylineString(points: WaveformSeriesPoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function toAreaPath(points: WaveformSeriesPoint[]): string {
  if (points.length === 0) return "";
  const first = points[0];
  const last = points[points.length - 1];
  const baseY = WAVE_H - 1;
  const line = points.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return `M${first.x.toFixed(1)},${baseY} ${line} L${last.x.toFixed(1)},${baseY} Z`;
}

export function CoreLoadMatrix({
  cores,
  title = "恒星集群核心负载矩阵",
  modelName,
  totalLoad,
  systemLoad,
  clockGhz,
  processCount,
  history,
  systemHistory,
  columns,
  surface,
  className,
}: CoreLoadMatrixProps) {
  const { isReduced } = useStarMotion();
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;
  const tooltipId = useId();
  const gradientId = useId();

  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [rovingIndex, setRovingIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const safeColumns = useMemo(() => {
    if (typeof columns === "number" && Number.isFinite(columns) && columns >= 1) {
      return Math.floor(columns);
    }
    return null;
  }, [columns]);

  const safeRovingIndex =
    cores.length === 0 ? 0 : Math.min(Math.max(0, rovingIndex), cores.length - 1);

  const activeTooltipIndex = hoveredIndex ?? focusedIndex;
  const activeCore =
    activeTooltipIndex !== null && activeTooltipIndex >= 0 && activeTooltipIndex < cores.length
      ? cores[activeTooltipIndex]
      : null;
  const activeThermal = activeCore ? getThermalSpectralColor(activeCore.load) : null;
  const tooltipOpen = activeCore !== null;

  const stats = useMemo(() => {
    if (cores.length === 0) {
      return {
        avgLoad: 0,
        peakLoad: 0,
        peakThermal: getThermalSpectralColor(0),
        resolvedTotal:
          typeof totalLoad === "number" && Number.isFinite(totalLoad)
            ? Math.round(clampPct(totalLoad))
            : 0,
      };
    }
    let sum = 0;
    let peak = 0;
    for (const core of cores) {
      const clamped = clampPct(core.load);
      sum += clamped;
      if (clamped > peak) peak = clamped;
    }
    const avg = sum / cores.length;
    const resolvedTotal =
      typeof totalLoad === "number" && Number.isFinite(totalLoad)
        ? Math.round(clampPct(totalLoad))
        : Math.round(avg);
    return {
      avgLoad: Math.round(avg),
      peakLoad: Math.round(peak),
      peakThermal: getThermalSpectralColor(peak),
      resolvedTotal,
    };
  }, [cores, totalLoad]);

  const statusBadge: { status: PulsarStatusType; label: string } = useMemo(() => {
    if (stats.peakThermal.level === "overload") {
      return { status: "outage", label: "核心过载" };
    }
    if (stats.peakThermal.level === "hot") {
      return { status: "degraded", label: "高热负载" };
    }
    return { status: "operational", label: "巡航稳定" };
  }, [stats.peakThermal.level]);

  const getAnchorRect = useCallback(() => {
    if (activeTooltipIndex === null) return null;
    return getSafeBoundingClientRect(buttonRefs.current[activeTooltipIndex]);
  }, [activeTooltipIndex]);

  const floating = useOrbitalFloating({
    open: tooltipOpen,
    onOpenChange: (next) => {
      if (!next) {
        setHoveredIndex(null);
        setFocusedIndex(null);
      }
    },
    placement: "top",
    align: "center",
    offset: 8,
    restoreFocus: false,
    closeOnOutsideClick: false,
    closeOnEscape: true,
    getAnchorRect,
  });

  useEffect(() => {
    if (tooltipOpen) {
      floating.updatePosition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tooltipOpen, activeTooltipIndex]);

  const handleCellKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (cores.length === 0) return;
      const stride =
        safeColumns ?? (typeof window !== "undefined" && window.innerWidth < 640 ? 4 : 8);
      let nextIndex: number | null = null;

      switch (event.key) {
        case "ArrowRight":
          nextIndex = Math.min(cores.length - 1, index + 1);
          break;
        case "ArrowLeft":
          nextIndex = Math.max(0, index - 1);
          break;
        case "ArrowDown":
          nextIndex = Math.min(cores.length - 1, index + stride);
          break;
        case "ArrowUp":
          nextIndex = Math.max(0, index - stride);
          break;
        case "Home":
          nextIndex = 0;
          break;
        case "End":
          nextIndex = cores.length - 1;
          break;
        case "Escape":
          setHoveredIndex(null);
          setFocusedIndex(null);
          return;
        default:
          return;
      }

      event.preventDefault();
      setRovingIndex(nextIndex);
      setFocusedIndex(nextIndex);
      buttonRefs.current[nextIndex]?.focus();
    },
    [cores.length, safeColumns],
  );

  const hasHistory = Boolean(history && history.length >= 2);
  const hasSystemHistory = Boolean(systemHistory && systemHistory.length >= 2);

  const waveformData = useMemo(() => {
    if (!hasHistory || !history) return null;
    const totalPts = buildSeriesPoints(history);
    const sysPts = hasSystemHistory && systemHistory ? buildSeriesPoints(systemHistory) : null;
    const latestTotal = Math.round(totalPts[totalPts.length - 1].v);
    const peakTotal = Math.round(Math.max(...totalPts.map((p) => p.v)));
    const latestSys = sysPts ? Math.round(sysPts[sysPts.length - 1].v) : null;
    const strokeColor = getThermalSpectralColor(latestTotal).color;
    return {
      totalPts,
      sysPts,
      totalPolyline: toPolylineString(totalPts),
      totalArea: toAreaPath(totalPts),
      sysPolyline: sysPts ? toPolylineString(sysPts) : null,
      latestPt: totalPts[totalPts.length - 1],
      latestTotal,
      peakTotal,
      latestSys,
      strokeColor,
      sampleCount: history.length,
    };
  }, [hasHistory, hasSystemHistory, history, systemHistory]);

  const hasClock = typeof clockGhz === "number" && Number.isFinite(clockGhz);
  const hasProcesses = typeof processCount === "number" && Number.isFinite(processCount);
  const hasSystemLoad = typeof systemLoad === "number" && Number.isFinite(systemLoad);

  const safeGradientId = gradientId.replace(/:/g, "");

  return (
    <section
      data-surface={surface}
      data-star-surface-effective={effectiveSurface}
      className={cn(
        "star-surface-panel relative w-full min-w-0 overflow-hidden rounded-2xl p-4 sm:p-5",
        className,
      )}
    >
      {/* Header */}
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="min-w-0 truncate text-[14px] font-semibold tracking-tight text-[var(--star-text)] sm:text-[15px]">
              {title}
            </h3>
            <PulsarStatus
              status={statusBadge.status}
              label={statusBadge.label}
              variant="pill"
              size="xs"
            />
          </div>
          {modelName ? (
            <p className="font-star-mono min-w-0 truncate text-[11px] tracking-tight text-[var(--star-text-faint)]">
              {modelName}
            </p>
          ) : null}
        </div>

        <div className="flex min-w-0 shrink-0 items-baseline gap-2.5">
          <span
            className="font-star-mono text-[24px] leading-none font-semibold tracking-tight text-[var(--star-text)] tabular-nums sm:text-[28px] forced-colors:text-[CanvasText]"
            style={{
              textShadow:
                stats.peakThermal.level === "overload" && !isReduced
                  ? `0 0 18px ${stats.peakThermal.glow}`
                  : undefined,
            }}
          >
            {stats.resolvedTotal}
            <span className="ml-0.5 text-[13px] font-normal text-[var(--star-text-muted)]">%</span>
          </span>
        </div>
      </div>

      {/* Telemetry summary strip (de-boxed) */}
      <div className="font-star-mono mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-none text-[var(--star-text-muted)] tabular-nums">
        <span>{`峰值 ${stats.peakLoad}% · 均值 ${stats.avgLoad}%`}</span>
        {hasSystemLoad ? (
          <span className="text-[var(--star-text-faint)]">{`系统 ${Math.round(clampPct(systemLoad!))}%`}</span>
        ) : null}
        {hasClock ? (
          <span className="text-[var(--star-text-faint)]">{`${clockGhz!.toFixed(2)} GHz`}</span>
        ) : null}
        {hasProcesses ? (
          <span className="text-[var(--star-text-faint)]">{`${Math.round(processCount!)} 线程/进程`}</span>
        ) : null}
      </div>

      <div className="star-fading-hairline my-3.5" aria-hidden="true" />

      {/* Core Matrix Grid */}
      <div
        role="group"
        aria-label={`${title}，共 ${cores.length} 个逻辑核心，峰值 ${stats.peakLoad}%，均值 ${stats.avgLoad}%`}
        onPointerLeave={() => setHoveredIndex(null)}
        style={
          safeColumns
            ? { gridTemplateColumns: `repeat(${safeColumns}, minmax(0, 1fr))` }
            : undefined
        }
        className={cn(
          "grid w-full min-w-0 gap-1.5 sm:gap-2",
          !safeColumns && "grid-cols-4 sm:grid-cols-8",
        )}
      >
        {cores.map((core, index) => {
          const clampedLoad = clampPct(core.load);
          const thermal = getThermalSpectralColor(clampedLoad);
          const fillPct = clampedLoad > 0 ? Math.max(4, clampedLoad) : 0;
          const isOverload = thermal.level === "overload";
          const isHot = thermal.level === "hot";
          const isActive = activeTooltipIndex === index;
          const isTabTarget = index === safeRovingIndex;
          const displayLabel = core.label ?? `C${index}`;

          return (
            <button
              key={core.id}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              type="button"
              tabIndex={isTabTarget ? 0 : -1}
              data-core-id={core.id}
              data-thermal-level={thermal.level}
              aria-label={buildCoreAriaLabel(core, index, thermal)}
              aria-describedby={isActive && tooltipOpen ? tooltipId : undefined}
              onPointerEnter={() => setHoveredIndex(index)}
              onPointerMove={() => {
                if (hoveredIndex !== index) setHoveredIndex(index);
              }}
              onFocus={() => {
                setRovingIndex(index);
                setFocusedIndex(index);
              }}
              onBlur={() => {
                setFocusedIndex((prev) => (prev === index ? null : prev));
              }}
              onKeyDown={(event) => handleCellKeyDown(event, index)}
              className={cn(
                "group/core relative flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-lg px-0.5 py-1.5 outline-none sm:px-1 sm:py-2",
                "bg-[color-mix(in_oklab,var(--star-text-faint)_4%,transparent)] hover:bg-[color-mix(in_oklab,var(--star-text-faint)_10%,transparent)]",
                !isReduced && "transition-[background-color,transform] duration-150 ease-[var(--star-ease)]",
                !isReduced && isActive && "-translate-y-px",
                isActive && "bg-[color-mix(in_oklab,var(--star-text-faint)_12%,transparent)]",
                isOverload
                  ? "forced-colors:border-2 forced-colors:border-[CanvasText]"
                  : "forced-colors:border forced-colors:border-[GrayText]",
                "focus-visible:ring-1 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--star-bg)]",
                "forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-[Highlight]",
              )}
            >
              {/* Top thermal dual-channel marker slot */}
              <span
                aria-hidden="true"
                className="flex h-3 w-full items-center justify-center"
              >
                {isOverload ? (
                  <SupernovaSpike color={thermal.color} isReduced={isReduced} />
                ) : isHot ? (
                  <span
                    className="font-star-mono text-[9px] leading-none font-bold text-[var(--star-warning)] forced-colors:text-[CanvasText]"
                    title="高热逼近"
                  >
                    ▲
                  </span>
                ) : core.kind ? (
                  <span
                    className={cn(
                      "font-star-mono text-[8px] leading-none font-medium tracking-tighter uppercase sm:text-[9px]",
                      core.kind === "P"
                        ? "text-[var(--star-accent)] forced-colors:text-[CanvasText]"
                        : "text-[var(--star-text-faint)] forced-colors:text-[GrayText]",
                    )}
                  >
                    {core.kind}
                  </span>
                ) : null}
              </span>

              {/* Vertical energy bar track */}
              <span
                aria-hidden="true"
                className={cn(
                  "relative flex h-11 w-full max-w-[14px] items-end overflow-hidden rounded-[3px] sm:h-14",
                  "bg-[color-mix(in_oklab,var(--star-text-faint)_14%,transparent)]",
                  "forced-colors:border forced-colors:border-[GrayText] forced-colors:bg-[Canvas]",
                )}
              >
                {/* Faint mid calibration tick */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[color-mix(in_oklab,var(--star-hairline-strong)_55%,transparent)]"
                />

                {fillPct > 0 ? (
                  <span
                    className={cn(
                      "relative block w-full rounded-t-[2px]",
                      !isReduced && "transition-[height,background-color] duration-300 ease-[var(--star-ease)]",
                      isOverload
                        ? "forced-colors:bg-[CanvasText]"
                        : "forced-colors:bg-[Highlight]",
                    )}
                    style={{
                      height: `${fillPct}%`,
                      background: `linear-gradient(180deg, ${thermal.color}, color-mix(in oklab, ${thermal.color} 58%, transparent))`,
                      boxShadow: !isReduced && (isHot || isOverload) ? `0 0 10px ${thermal.glow}` : undefined,
                    }}
                  >
                    {/* Luminous star-core top cap */}
                    <span
                      className="block h-[2px] w-full"
                      style={{
                        backgroundColor: `color-mix(in oklab, var(--star-spark) 72%, ${thermal.color})`,
                      }}
                    />
                  </span>
                ) : null}
              </span>

              {/* Core label + P/E compact hint when top slot occupied by warning */}
              <span className="flex w-full min-w-0 items-center justify-center gap-0.5 px-0.5">
                <span className="font-star-mono min-w-0 truncate text-[9px] leading-none text-[var(--star-text-muted)] tabular-nums sm:text-[10px] forced-colors:text-[CanvasText]">
                  {displayLabel}
                </span>
                {(isOverload || isHot) && core.kind ? (
                  <span className="font-star-mono hidden shrink-0 text-[8px] leading-none text-[var(--star-text-faint)] sm:inline forced-colors:text-[CanvasText]">
                    {core.kind}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom dual-track waveform */}
      {waveformData ? (
        <>
          <div className="star-fading-hairline mt-3.5 mb-3" aria-hidden="true" />

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 pb-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--star-text-muted)]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="inline-block h-[2px] w-3.5 rounded-full forced-colors:bg-[Highlight]"
                  style={{ backgroundColor: waveformData.strokeColor }}
                />
                <span>总负载</span>
              </span>
              {waveformData.sysPolyline ? (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="inline-block h-0 w-3.5 border-t border-dashed border-[var(--star-accent-2)] forced-colors:border-[CanvasText]"
                  />
                  <span>系统态</span>
                </span>
              ) : null}
            </div>
            <span className="font-star-mono text-[10px] text-[var(--star-text-faint)] tabular-nums">
              {waveformData.latestSys !== null
                ? `总 ${waveformData.latestTotal}% · 系统 ${waveformData.latestSys}% · 峰值 ${waveformData.peakTotal}%`
                : `当前 ${waveformData.latestTotal}% · 峰值 ${waveformData.peakTotal}%`}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${WAVE_W} ${WAVE_H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={
              waveformData.latestSys !== null
                ? `CPU 负载双轨波形图，共 ${waveformData.sampleCount} 个采样点，当前总负载 ${waveformData.latestTotal}%，系统态 ${waveformData.latestSys}%，峰值 ${waveformData.peakTotal}%`
                : `CPU 负载波形图，共 ${waveformData.sampleCount} 个采样点，当前总负载 ${waveformData.latestTotal}%，峰值 ${waveformData.peakTotal}%`
            }
            className="block h-[68px] w-full overflow-visible"
          >
            <defs>
              <linearGradient id={safeGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={waveformData.strokeColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={waveformData.strokeColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Reference horizontal gridlines at 25 / 50 / 75% */}
            {[25, 50, 75].map((tick) => {
              const y = WAVE_PAD_Y + (1 - tick / 100) * (WAVE_H - WAVE_PAD_Y * 2);
              return (
                <line
                  key={tick}
                  x1={0}
                  x2={WAVE_W}
                  y1={y}
                  y2={y}
                  stroke="var(--star-hairline)"
                  strokeWidth="1"
                  strokeDasharray={tick === 50 ? "2 4" : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            {/* Area fill under total load */}
            <path
              d={waveformData.totalArea}
              fill={`url(#${safeGradientId})`}
              className="forced-colors:hidden"
            />

            {/* Optional system load dashed curve */}
            {waveformData.sysPolyline ? (
              <polyline
                points={waveformData.sysPolyline}
                fill="none"
                stroke="var(--star-accent-2)"
                strokeWidth="1.4"
                strokeDasharray="3 3"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="forced-colors:stroke-[GrayText]"
              />
            ) : null}

            {/* Primary total load curve */}
            <polyline
              points={waveformData.totalPolyline}
              fill="none"
              stroke={waveformData.strokeColor}
              strokeWidth="1.8"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="forced-colors:stroke-[Highlight]"
            />

            {/* Latest point indicator */}
            <circle
              cx={waveformData.latestPt.x}
              cy={waveformData.latestPt.y}
              r="3"
              fill={waveformData.strokeColor}
              className="forced-colors:fill-[Highlight]"
            />
          </svg>
        </>
      ) : null}

      {/* Top-Layer Floating Tooltip */}
      <OrbitalLayer
        open={tooltipOpen}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={{
          ...floating.floatingStyle,
          pointerEvents: "none",
        }}
        dataState={tooltipOpen ? "open" : "closed"}
      >
        {activeCore && activeThermal ? (
          <div
            id={tooltipId}
            role="tooltip"
            style={{
              WebkitBackdropFilter: "blur(12px)",
              backdropFilter: "blur(12px)",
            }}
            className={cn(
              "w-max max-w-[220px] rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-2 text-[12px] leading-snug text-[var(--star-text)] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.85)]",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            )}
          >
            <div className="mb-1 flex items-center justify-between gap-3">
              <span className="font-star-mono text-[11px] font-medium text-[var(--star-text)]">
                {activeCore.label ?? `C${activeTooltipIndex ?? 0}`}
              </span>
              {activeCore.kind ? (
                <span className="font-star-mono text-[10px] text-[var(--star-text-faint)]">
                  {activeCore.kind === "P" ? "性能核 · P" : "能效核 · E"}
                </span>
              ) : null}
            </div>

            <div className="flex items-baseline justify-between gap-4 text-[11px]">
              <span className="text-[var(--star-text-faint)]">实时负载</span>
              <span className="font-star-mono font-semibold text-[var(--star-text)] tabular-nums">
                {`${formatLoadValue(activeCore.load)}%`}
              </span>
            </div>

            {typeof activeCore.freqGhz === "number" && Number.isFinite(activeCore.freqGhz) ? (
              <div className="mt-0.5 flex items-baseline justify-between gap-4 text-[11px]">
                <span className="text-[var(--star-text-faint)]">运行频率</span>
                <span className="font-star-mono text-[var(--star-text-muted)] tabular-nums">
                  {`${activeCore.freqGhz.toFixed(2)} GHz`}
                </span>
              </div>
            ) : null}

            <div className="mt-1.5 flex items-center gap-1.5 border-t border-[var(--star-hairline)] pt-1.5 text-[11px]">
              <ThermalGlyph level={activeThermal.level} color={activeThermal.color} />
              <span style={{ color: activeThermal.color }} className="forced-colors:text-[CanvasText]">
                {activeThermal.label}
              </span>
            </div>
          </div>
        ) : null}
      </OrbitalLayer>
    </section>
  );
}
