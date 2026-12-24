import { useId, useMemo } from "react";
import { cn } from "@/lib/cn";
import { PulsarStatus, type PulsarStatusType } from "./pulsar-status";
import { type StarSurfaceStyle, useStarMotion, useStarSurface } from "./star-provider";

export interface GpuTelemetryMetrics {
  name: string;
  utilization: number;
  vramUsedGb: number;
  vramTotalGb: number;
  temperatureC: number;
  tempThresholdC?: number;
  powerWatts?: number;
  powerLimitWatts?: number;
  clockMhz?: number;
  fanRpm?: number;
  history?: number[];
}

export interface GpuReactorGaugeProps {
  gpu: GpuTelemetryMetrics;
  slotLabel?: string;
  surface?: StarSurfaceStyle;
  compact?: boolean;
  className?: string;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const sweep = endAngle - startAngle;
  if (sweep <= 0.1) return "";
  const clampedSweep = Math.min(359.9, sweep);
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle + clampedSweep);
  const largeArcFlag = clampedSweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const CX = 120;
const CY = 114;
const START_ANGLE = 135;
const TOTAL_SWEEP = 270;
const OUTER_R = 88;
const INNER_R = 66;
const GUIDE_R = 77;
const TICK_COUNT = 20;

const SPARK_W = 280;
const SPARK_H = 38;
const SPARK_PAD = 3;

export function GpuReactorGauge({
  gpu,
  slotLabel,
  surface,
  compact = false,
  className,
}: GpuReactorGaugeProps) {
  const { isReduced } = useStarMotion();
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;
  const uid = useId().replace(/:/g, "");
  const glowFilterId = `gpu-glow-${uid}`;
  const sparkGradId = `gpu-spark-${uid}`;

  const metrics = useMemo(() => {
    const threshold =
      typeof gpu.tempThresholdC === "number" && Number.isFinite(gpu.tempThresholdC)
        ? gpu.tempThresholdC
        : 80;
    const temp = Number.isFinite(gpu.temperatureC) ? gpu.temperatureC : 0;
    const isHot = temp >= threshold;
    const isCritical = temp >= threshold + 8;
    const utilization = clamp(gpu.utilization, 0, 100);
    const vramTotal = Math.max(0.01, Number.isFinite(gpu.vramTotalGb) ? gpu.vramTotalGb : 0.01);
    const vramUsed = Math.max(0, Number.isFinite(gpu.vramUsedGb) ? gpu.vramUsedGb : 0);
    const vramPct = clamp((vramUsed / vramTotal) * 100, 0, 100);
    const isVramHigh = vramPct >= 90;

    let status: PulsarStatusType = "operational";
    let statusLabel = "引力稳定";
    if (isCritical) {
      status = "outage";
      statusLabel = "红巨星过热";
    } else if (isHot) {
      status = "degraded";
      statusLabel = "热阈值告警";
    } else if (utilization >= 95) {
      status = "degraded";
      statusLabel = "满载运转";
    }

    const tempScaleMax = Math.max(100, threshold + 15, temp + 5);
    const tempPct = clamp((temp / tempScaleMax) * 100, 0, 100);
    const thresholdPct = clamp((threshold / tempScaleMax) * 100, 0, 100);

    return {
      threshold,
      temp,
      isHot,
      isCritical,
      utilization,
      vramTotal,
      vramUsed,
      vramPct,
      isVramHigh,
      status,
      statusLabel,
      tempPct,
      thresholdPct,
    };
  }, [gpu.temperatureC, gpu.tempThresholdC, gpu.utilization, gpu.vramTotalGb, gpu.vramUsedGb]);

  const outerColor = metrics.isHot ? "var(--star-danger)" : "var(--star-accent)";
  const innerColor = metrics.isVramHigh ? "var(--star-warning)" : "var(--star-accent-2)";

  const outerTrackPath = describeArc(CX, CY, OUTER_R, START_ANGLE, START_ANGLE + TOTAL_SWEEP);
  const outerActiveEnd = START_ANGLE + (metrics.utilization / 100) * TOTAL_SWEEP;
  const outerActivePath =
    metrics.utilization > 0 ? describeArc(CX, CY, OUTER_R, START_ANGLE, outerActiveEnd) : "";
  const outerTip =
    metrics.utilization > 0 ? polarToCartesian(CX, CY, OUTER_R, outerActiveEnd) : null;

  const innerTrackPath = describeArc(CX, CY, INNER_R, START_ANGLE, START_ANGLE + TOTAL_SWEEP);
  const innerActiveEnd = START_ANGLE + (metrics.vramPct / 100) * TOTAL_SWEEP;
  const innerActivePath =
    metrics.vramPct > 0 ? describeArc(CX, CY, INNER_R, START_ANGLE, innerActiveEnd) : "";
  const innerTip =
    metrics.vramPct > 0 ? polarToCartesian(CX, CY, INNER_R, innerActiveEnd) : null;

  const guidePath = describeArc(CX, CY, GUIDE_R, START_ANGLE, START_ANGLE + TOTAL_SWEEP);

  const ticks = useMemo(() => {
    const items: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    for (let i = 0; i <= TICK_COUNT; i += 1) {
      const major = i % 5 === 0;
      const angle = START_ANGLE + (i / TICK_COUNT) * TOTAL_SWEEP;
      const p1 = polarToCartesian(CX, CY, OUTER_R + 9, angle);
      const p2 = polarToCartesian(CX, CY, OUTER_R + (major ? 16 : 13), angle);
      items.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, major });
    }
    return items;
  }, []);

  const hasPower = typeof gpu.powerWatts === "number" && Number.isFinite(gpu.powerWatts);
  const hasPowerLimit =
    typeof gpu.powerLimitWatts === "number" &&
    Number.isFinite(gpu.powerLimitWatts) &&
    gpu.powerLimitWatts > 0;
  const powerPct = hasPower && hasPowerLimit ? clamp((gpu.powerWatts! / gpu.powerLimitWatts!) * 100, 0, 100) : null;
  const hasClock = typeof gpu.clockMhz === "number" && Number.isFinite(gpu.clockMhz);
  const hasFan = typeof gpu.fanRpm === "number" && Number.isFinite(gpu.fanRpm);

  const sparkline = useMemo(() => {
    if (!gpu.history || gpu.history.length < 2) return null;
    const usableH = SPARK_H - SPARK_PAD * 2;
    const maxIdx = Math.max(1, gpu.history.length - 1);
    const pts = gpu.history.map((raw, i) => {
      const v = clamp(raw, 0, 100);
      return {
        x: (i / maxIdx) * SPARK_W,
        y: SPARK_PAD + (1 - v / 100) * usableH,
        v,
      };
    });
    const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const area = `M${pts[0].x.toFixed(1)},${SPARK_H - 1} ${pts
      .map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ")} L${pts[pts.length - 1].x.toFixed(1)},${SPARK_H - 1} Z`;
    const latest = Math.round(pts[pts.length - 1].v);
    const peak = Math.round(Math.max(...pts.map((p) => p.v)));
    return {
      polyline,
      area,
      latestPt: pts[pts.length - 1],
      latest,
      peak,
      count: gpu.history.length,
    };
  }, [gpu.history]);

  const gaugeAriaLabel = `${gpu.name} GPU 反应堆仪表：核心算力 ${Math.round(
    metrics.utilization,
  )}%，显存 ${metrics.vramUsed.toFixed(1)} / ${gpu.vramTotalGb} GB（${Math.round(
    metrics.vramPct,
  )}%），核心温度 ${Math.round(metrics.temp)}°C（阈值 ${Math.round(metrics.threshold)}°C），状态${
    metrics.statusLabel
  }`;

  return (
    <section
      data-surface={surface}
      data-star-surface-effective={effectiveSurface}
      data-thermal-state={metrics.isCritical ? "critical" : metrics.isHot ? "hot" : "nominal"}
      className={cn(
        "star-surface-panel relative w-full min-w-0 overflow-hidden rounded-2xl",
        compact ? "p-3.5 sm:p-4" : "p-4 sm:p-5",
        className,
      )}
    >
      {/* Header */}
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3
            className={cn(
              "min-w-0 truncate font-semibold tracking-tight text-[var(--star-text)]",
              compact ? "text-[13px] sm:text-[14px]" : "text-[14px] sm:text-[15px]",
            )}
          >
            {gpu.name}
          </h3>
          {slotLabel ? (
            <span className="font-star-mono min-w-0 truncate text-[10px] tracking-[0.1em] text-[var(--star-text-faint)] uppercase">
              {slotLabel}
            </span>
          ) : null}
        </div>

        <PulsarStatus
          status={metrics.status}
          label={metrics.statusLabel}
          variant="pill"
          size="xs"
        />
      </div>

      {/* Dual-Ring Astrolabe Reactor Gauge */}
      <div className={cn("flex w-full min-w-0 justify-center", compact ? "mt-2" : "mt-3")}>
        <svg
          viewBox="0 0 240 222"
          role="img"
          aria-label={gaugeAriaLabel}
          className={cn(
            "h-auto w-full select-none",
            compact ? "max-w-[196px]" : "max-w-[236px]",
          )}
        >
          <defs>
            <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle slow red-giant corona halo when hot (reduced-motion safe) */}
          {metrics.isHot && !isReduced ? (
            <path
              d={outerTrackPath}
              fill="none"
              stroke="var(--star-danger)"
              strokeWidth="22"
              strokeLinecap="round"
              opacity="0.16"
              className="star-pulsar-dot forced-colors:hidden"
              style={{
                filter: `url(#${glowFilterId})`,
              }}
            />
          ) : null}

          {/* Fine vernier scale ticks */}
          <g aria-hidden="true">
            {ticks.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.major ? "var(--star-text-faint)" : "var(--star-hairline-strong)"}
                strokeWidth={t.major ? "1.3" : "0.8"}
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Outer compute track */}
          <path
            d={outerTrackPath}
            fill="none"
            stroke="color-mix(in oklab, var(--star-text-faint) 18%, transparent)"
            strokeWidth="9"
            strokeLinecap="round"
            className="forced-colors:stroke-[GrayText]"
          />

          {/* Outer compute active arc */}
          {outerActivePath ? (
            <path
              d={outerActivePath}
              fill="none"
              stroke={outerColor}
              strokeWidth="9"
              strokeLinecap="round"
              style={{
                transition: isReduced ? undefined : "stroke 240ms var(--star-ease)",
              }}
              className="forced-colors:stroke-[Highlight]"
            />
          ) : null}

          {/* Cassini gap whisper-thin astrolabe guide */}
          <path
            d={guidePath}
            fill="none"
            stroke="var(--star-hairline)"
            strokeWidth="0.75"
            strokeDasharray="1.5 4.5"
            className="forced-colors:hidden"
          />

          {/* Inner VRAM track */}
          <path
            d={innerTrackPath}
            fill="none"
            stroke="color-mix(in oklab, var(--star-text-faint) 16%, transparent)"
            strokeWidth="5.5"
            strokeLinecap="round"
            className="forced-colors:stroke-[GrayText]"
          />

          {/* Inner VRAM active arc */}
          {innerActivePath ? (
            <path
              d={innerActivePath}
              fill="none"
              stroke={innerColor}
              strokeWidth="5.5"
              strokeLinecap="round"
              style={{
                transition: isReduced ? undefined : "stroke 240ms var(--star-ease)",
              }}
              className="forced-colors:stroke-[CanvasText]"
            />
          ) : null}

          {/* Terminal star-node on outer compute arc */}
          {outerTip ? (
            <g
              aria-hidden="true"
              transform={`translate(${outerTip.x.toFixed(2)}, ${outerTip.y.toFixed(2)})`}
            >
              {!isReduced ? (
                <circle
                  r={metrics.isHot ? 9 : 7}
                  fill={`color-mix(in oklab, ${outerColor} 28%, transparent)`}
                  className={cn("forced-colors:hidden", metrics.isHot && "star-pulsar-dot")}
                />
              ) : null}
              {metrics.isHot ? (
                <path
                  d="M0 -6.5L1.7 -1.7L6.5 0L1.7 1.7L0 6.5L-1.7 1.7L-6.5 0L-1.7 -1.7L0 -6.5Z"
                  fill="var(--star-spark)"
                  stroke={outerColor}
                  strokeWidth="0.8"
                  className="forced-colors:fill-[CanvasText]"
                />
              ) : (
                <circle
                  r="3.2"
                  fill="var(--star-spark)"
                  stroke={outerColor}
                  strokeWidth="1.2"
                  className="forced-colors:fill-[Highlight]"
                />
              )}
            </g>
          ) : null}

          {/* Terminal node on inner VRAM arc */}
          {innerTip ? (
            <circle
              aria-hidden="true"
              cx={innerTip.x}
              cy={innerTip.y}
              r="2.4"
              fill="var(--star-spark)"
              stroke={innerColor}
              strokeWidth="1"
              className="forced-colors:fill-[CanvasText]"
            />
          ) : null}

          {/* Center readout */}
          <text
            x={CX}
            y={CY - 4}
            textAnchor="middle"
            className="font-star-mono fill-[var(--star-text)] text-[34px] font-semibold tabular-nums forced-colors:fill-[CanvasText]"
          >
            {`${Math.round(metrics.utilization)}%`}
          </text>
          <text
            x={CX}
            y={CY + 16}
            textAnchor="middle"
            className="fill-[var(--star-text-faint)] text-[10px] tracking-[0.14em] forced-colors:fill-[GrayText]"
          >
            核心算力
          </text>

          {/* Bottom aperture VRAM readout */}
          <text
            x={CX}
            y={192}
            textAnchor="middle"
            className="font-star-mono fill-[var(--star-text-muted)] text-[10.5px] font-medium tabular-nums forced-colors:fill-[CanvasText]"
          >
            {`VRAM ${metrics.vramUsed.toFixed(1)} / ${gpu.vramTotalGb} GB`}
          </text>
          <text
            x={CX}
            y={207}
            textAnchor="middle"
            className="font-star-mono text-[9px] tabular-nums forced-colors:fill-[GrayText]"
            style={{ fill: innerColor }}
          >
            {`${Math.round(metrics.vramPct)}% 已分配`}
          </text>
        </svg>
      </div>

      {/* Ring Legend (minimal, de-boxed) */}
      <div className="mt-1 flex items-center justify-center gap-4 text-[10px] text-[var(--star-text-faint)]">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            aria-hidden="true"
            className="inline-block h-[3px] w-3 rounded-full forced-colors:bg-[Highlight]"
            style={{ backgroundColor: outerColor }}
          />
          <span>核心算力</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            aria-hidden="true"
            className="inline-block h-[3px] w-3 rounded-full forced-colors:bg-[CanvasText]"
            style={{ backgroundColor: innerColor }}
          />
          <span>显存环</span>
        </span>
      </div>

      <div className={cn("star-fading-hairline", compact ? "my-3" : "my-3.5")} aria-hidden="true" />

      {/* De-boxed Telemetry Strip */}
      <div className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 sm:gap-x-5">
        {/* Temperature with threshold tick & dual-channel warning */}
        <div className="col-span-2 flex min-w-0 flex-col gap-1.5">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--star-text-faint)]">核心温度</span>
            <div className="flex items-center gap-1.5">
              {metrics.isHot ? (
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--star-danger)] forced-colors:text-[CanvasText]"
                >
                  <svg
                    viewBox="0 0 12 12"
                    className="h-3 w-3 shrink-0"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M6 1.2L11 10.2H1L6 1.2Z"
                      fill="color-mix(in oklab, var(--star-danger) 24%, transparent)"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M6 4.4V7.1"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                    <circle cx="6" cy="8.7" r="0.7" fill="currentColor" />
                  </svg>
                  <span>{metrics.isCritical ? "超温临界" : "超出阈值"}</span>
                </span>
              ) : null}
              <span
                className={cn(
                  "font-star-mono text-[13px] font-semibold tabular-nums forced-colors:text-[CanvasText]",
                  metrics.isHot ? "text-[var(--star-danger)]" : "text-[var(--star-text)]",
                )}
              >
                {`${Math.round(metrics.temp)}°C`}
              </span>
            </div>
          </div>

          {/* Thermal micro-bar with threshold tick */}
          <div
            aria-hidden="true"
            className="relative h-1.5 w-full rounded-full bg-[color-mix(in_oklab,var(--star-text-faint)_16%,transparent)] forced-colors:border forced-colors:border-[GrayText]"
          >
            <div
              className={cn(
                "h-full rounded-full",
                !isReduced && "transition-[width,background-color] duration-300 ease-[var(--star-ease)]",
                metrics.isHot ? "forced-colors:bg-[CanvasText]" : "forced-colors:bg-[Highlight]",
              )}
              style={{
                width: `${metrics.tempPct}%`,
                background: metrics.isHot
                  ? "linear-gradient(90deg, var(--star-warning), var(--star-danger))"
                  : "linear-gradient(90deg, var(--star-accent), var(--star-warning))",
              }}
            />
            <span
              className="absolute -top-0.5 h-2.5 w-[1.5px] rounded-full bg-[var(--star-text)] opacity-80 forced-colors:bg-[CanvasText]"
              style={{ left: `${metrics.thresholdPct}%` }}
              title={`热阈值 ${Math.round(metrics.threshold)}°C`}
            />
          </div>
          <div className="font-star-mono flex justify-between text-[10px] text-[var(--star-text-faint)] tabular-nums">
            <span>0°C</span>
            <span>{`阈值 ${Math.round(metrics.threshold)}°C`}</span>
          </div>
        </div>

        {/* Power */}
        {hasPower ? (
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-[var(--star-text-faint)]">功耗</span>
            <span className="font-star-mono min-w-0 truncate text-[13px] font-medium text-[var(--star-text)] tabular-nums forced-colors:text-[CanvasText]">
              {`${Math.round(gpu.powerWatts!)} W`}
              {hasPowerLimit ? (
                <span className="text-[11px] font-normal text-[var(--star-text-faint)]">
                  {` / ${Math.round(gpu.powerLimitWatts!)} W`}
                </span>
              ) : null}
            </span>
            {powerPct !== null ? (
              <div
                aria-hidden="true"
                className="h-1 w-full overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--star-text-faint)_16%,transparent)] forced-colors:border forced-colors:border-[GrayText]"
              >
                <div
                  className={cn(
                    "h-full rounded-full forced-colors:bg-[Highlight]",
                    !isReduced && "transition-[width] duration-300 ease-[var(--star-ease)]",
                  )}
                  style={{
                    width: `${powerPct}%`,
                    backgroundColor: powerPct >= 92 ? "var(--star-warning)" : "var(--star-accent)",
                  }}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Clock */}
        {hasClock ? (
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-[var(--star-text-faint)]">核心频率</span>
            <span className="font-star-mono min-w-0 truncate text-[13px] font-medium text-[var(--star-text)] tabular-nums forced-colors:text-[CanvasText]">
              {`${Math.round(gpu.clockMhz!)} MHz`}
            </span>
          </div>
        ) : null}

        {/* Fan */}
        {hasFan ? (
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] text-[var(--star-text-faint)]">散热风扇</span>
            <span className="font-star-mono min-w-0 truncate text-[13px] font-medium text-[var(--star-text)] tabular-nums forced-colors:text-[CanvasText]">
              {`${Math.round(gpu.fanRpm!)} RPM`}
            </span>
          </div>
        ) : null}
      </div>

      {/* Optional mini sparkline */}
      {sparkline ? (
        <>
          <div className="star-fading-hairline mt-3 mb-2.5" aria-hidden="true" />
          <div className="mb-1 flex items-center justify-between gap-2 text-[10px] text-[var(--star-text-faint)]">
            <span>算力趋势</span>
            <span className="font-star-mono tabular-nums">
              {`当前 ${sparkline.latest}% · 峰值 ${sparkline.peak}%`}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={`${gpu.name} 算力趋势图，共 ${sparkline.count} 个采样点，当前 ${sparkline.latest}%，峰值 ${sparkline.peak}%`}
            className="block h-[36px] w-full overflow-visible"
          >
            <defs>
              <linearGradient id={sparkGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={outerColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={outerColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>
            <path d={sparkline.area} fill={`url(#${sparkGradId})`} className="forced-colors:hidden" />
            <polyline
              points={sparkline.polyline}
              fill="none"
              stroke={outerColor}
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
              fill={outerColor}
              className="forced-colors:fill-[Highlight]"
            />
          </svg>
        </>
      ) : null}
    </section>
  );
}
