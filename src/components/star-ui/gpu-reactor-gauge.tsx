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

const CX = 132;
const CY = 122;
const START_ANGLE = 135;
const TOTAL_SWEEP = 270;
const OUTER_R = 90;
const INNER_R = 67;
const GUIDE_R = 78.5;
const TICK_COUNT = 24;

const SPARK_W = 280;
const SPARK_H = 38;
const SPARK_PAD = 3;

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildSpiralArmPath(
  cx: number,
  cy: number,
  angleOffsetDeg: number,
  turns = 1.12,
  steps = 34,
): string {
  const pts: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const radius = 14 + t * 84;
    const angleDeg = angleOffsetDeg + t * 360 * turns;
    const p = polarToCartesian(cx, cy, radius, angleDeg);
    pts.push(`${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join(" ");
}

const GALAXY_ARM_A = buildSpiralArmPath(CX, CY, 18, 1.08, 34);
const GALAXY_ARM_B = buildSpiralArmPath(CX, CY, 198, 1.08, 34);

const GALAXY_ARM_STARS = Array.from({ length: 16 }, (_, idx) => {
  const arm = idx % 2;
  const t = 0.22 + (Math.floor(idx / 2) / 8) * 0.72;
  const radius = 16 + t * 80 + (seededNoise(idx * 3.1 + 7) - 0.5) * 9;
  const angleDeg = arm * 180 + 18 + t * 360 * 1.08 + (seededNoise(idx * 5.7 + 1) - 0.5) * 14;
  const pt = polarToCartesian(CX, CY, radius, angleDeg);
  return {
    x: Number(pt.x.toFixed(1)),
    y: Number(pt.y.toFixed(1)),
    r: Number((0.65 + seededNoise(idx * 9.3 + 2) * 0.85).toFixed(2)),
    opacity: Number((0.28 + seededNoise(idx * 4.4 + 3) * 0.5).toFixed(2)),
    spark: idx % 5 === 0,
  };
});

const FIELD_MICRO_STARS = Array.from({ length: 34 }, (_, idx) => {
  const r = 12 + Math.sqrt(seededNoise(idx * 7.13 + 11)) * 84;
  const angle = seededNoise(idx * 13.7 + 5) * 360;
  const pt = polarToCartesian(CX, CY, r, angle);
  return {
    x: Number(pt.x.toFixed(1)),
    y: Number(pt.y.toFixed(1)),
    r: Number((0.42 + seededNoise(idx * 2.9 + 19) * 0.88).toFixed(2)),
    opacity: Number((0.18 + seededNoise(idx * 6.1 + 31) * 0.52).toFixed(2)),
    tint: idx % 4 === 0 ? "accent2" : idx % 3 === 0 ? "accent" : "spark",
  };
});

const FIELD_GLINTS = [
  { x: 74, y: 72, s: 3.4, tint: "spark" },
  { x: 194, y: 84, s: 2.8, tint: "accent2" },
  { x: 88, y: 162, s: 2.6, tint: "accent" },
  { x: 178, y: 158, s: 3.1, tint: "spark" },
] as const;

const OUTER_DUST_BEADS = Array.from({ length: 38 }, (_, idx) => {
  const frac = idx / 37;
  const angle = START_ANGLE + frac * TOTAL_SWEEP;
  const radialOffset = (seededNoise(idx * 8.17 + 3) - 0.5) * 6.6;
  const pt = polarToCartesian(CX, CY, OUTER_R + radialOffset, angle);
  return {
    frac,
    x: Number(pt.x.toFixed(1)),
    y: Number(pt.y.toFixed(1)),
    r: Number((0.55 + seededNoise(idx * 11.3 + 9) * 1.15).toFixed(2)),
    bright: idx % 3 === 0,
  };
});

const INNER_DUST_BEADS = Array.from({ length: 22 }, (_, idx) => {
  const frac = idx / 21;
  const angle = START_ANGLE + frac * TOTAL_SWEEP;
  const radialOffset = (seededNoise(idx * 6.41 + 21) - 0.5) * 4.2;
  const pt = polarToCartesian(CX, CY, INNER_R + radialOffset, angle);
  return {
    frac,
    x: Number(pt.x.toFixed(1)),
    y: Number(pt.y.toFixed(1)),
    r: Number((0.45 + seededNoise(idx * 5.23 + 17) * 0.8).toFixed(2)),
  };
});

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
  const nebulaFilterId = `gpu-nebula-${uid}`;
  const flareFilterId = `gpu-flare-${uid}`;
  const apertureClipId = `gpu-clip-${uid}`;
  const coreNebulaId = `gpu-core-neb-${uid}`;
  const centerMaskId = `gpu-center-mask-${uid}`;
  const outerRiverGradId = `gpu-outer-river-${uid}`;
  const innerRiverGradId = `gpu-inner-river-${uid}`;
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
        "star-surface-panel relative w-full min-w-0 overflow-hidden rounded-[var(--star-radius-xl)]",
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

      {/* Dual-Ring Milky Way Spiral Astrolabe Reactor Gauge */}
      <div className={cn("flex w-full min-w-0 justify-center", compact ? "mt-2" : "mt-3")}>
        <svg
          viewBox="0 0 264 246"
          role="img"
          aria-label={gaugeAriaLabel}
          className={cn(
            "h-auto w-full select-none",
            compact ? "max-w-[216px]" : "max-w-[260px]",
          )}
        >
          <defs>
            <filter id={glowFilterId} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={nebulaFilterId} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4.6" />
            </filter>
            <filter id={flareFilterId} x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <clipPath id={apertureClipId}>
              <circle cx={CX} cy={CY} r="99" />
            </clipPath>

            <radialGradient id={coreNebulaId} cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={metrics.isHot ? "var(--star-danger)" : "var(--star-spark)"}
                stopOpacity={metrics.isHot ? "0.24" : "0.14"}
              />
              <stop
                offset="38%"
                stopColor={metrics.isHot ? "var(--star-warning)" : "var(--star-accent)"}
                stopOpacity={metrics.isHot ? "0.16" : "0.12"}
              />
              <stop
                offset="70%"
                stopColor={metrics.isHot ? "var(--star-danger)" : "var(--star-accent-2)"}
                stopOpacity="0.08"
              />
              <stop offset="100%" stopColor="var(--star-bg)" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={centerMaskId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--star-bg)" stopOpacity="0.72" />
              <stop offset="68%" stopColor="var(--star-bg)" stopOpacity="0.46" />
              <stop offset="100%" stopColor="var(--star-bg)" stopOpacity="0" />
            </radialGradient>

            <linearGradient id={outerRiverGradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop
                offset="0%"
                stopColor={metrics.isHot ? "var(--star-warning)" : "var(--star-accent-2)"}
              />
              <stop
                offset="58%"
                stopColor={metrics.isHot ? "var(--star-danger)" : "var(--star-accent)"}
              />
              <stop offset="100%" stopColor="var(--star-spark)" />
            </linearGradient>

            <linearGradient id={innerRiverGradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop
                offset="0%"
                stopColor={metrics.isVramHigh ? "var(--star-warning)" : "var(--star-accent)"}
              />
              <stop
                offset="65%"
                stopColor={metrics.isVramHigh ? "var(--star-danger)" : "var(--star-accent-2)"}
              />
              <stop offset="100%" stopColor="var(--star-spark)" />
            </linearGradient>
          </defs>

          {/* Outer equatorial hairline orbit & 4 cardinal diamond fiducials */}
          <g aria-hidden="true" className="forced-colors:hidden">
            <circle
              cx={CX}
              cy={CY}
              r="112"
              fill="none"
              stroke="var(--star-hairline)"
              strokeWidth="0.7"
              opacity="0.45"
            />
            {[0, 90, 180, 270].map((deg) => {
              const p = polarToCartesian(CX, CY, 112, deg);
              return (
                <path
                  key={deg}
                  d={`M${p.x} ${p.y - 2.6}L${p.x + 2.6} ${p.y}L${p.x} ${p.y + 2.6}L${p.x - 2.6} ${p.y}Z`}
                  fill="var(--star-spark)"
                  opacity={deg === 270 ? "0.75" : "0.35"}
                />
              );
            })}
          </g>

          {/* Galactic Nebula, Spiral Arms, Ecliptic Orbit & Micro-Starfield */}
          <g clipPath={`url(#${apertureClipId})`} aria-hidden="true" className="forced-colors:hidden">
            <circle cx={CX} cy={CY} r="99" fill={`url(#${coreNebulaId})`} />

            {/* Tilted ecliptic orbital ring */}
            <ellipse
              cx={CX}
              cy={CY}
              rx="102"
              ry="34"
              fill="none"
              stroke={metrics.isHot ? "var(--star-warning)" : "var(--star-accent-2)"}
              strokeWidth="0.8"
              strokeDasharray="2 5"
              opacity="0.26"
              transform={`rotate(-22 ${CX} ${CY})`}
            />

            {/* Twin logarithmic spiral galaxy arms (slow gentle rotation unless reduced) */}
            <g
              className={!isReduced ? "star-spin-slower-rev" : undefined}
              style={{ transformOrigin: `${CX}px ${CY}px` }}
            >
              <path
                d={GALAXY_ARM_A}
                fill="none"
                stroke={metrics.isHot ? "var(--star-danger)" : "var(--star-accent)"}
                strokeWidth="15"
                strokeLinecap="round"
                opacity="0.16"
                filter={`url(#${nebulaFilterId})`}
              />
              <path
                d={GALAXY_ARM_B}
                fill="none"
                stroke={metrics.isHot ? "var(--star-warning)" : "var(--star-accent-2)"}
                strokeWidth="14"
                strokeLinecap="round"
                opacity="0.15"
                filter={`url(#${nebulaFilterId})`}
              />
              <path
                d={GALAXY_ARM_A}
                fill="none"
                stroke="var(--star-spark)"
                strokeWidth="0.9"
                strokeDasharray="1.5 6"
                opacity="0.28"
              />
              <path
                d={GALAXY_ARM_B}
                fill="none"
                stroke="var(--star-spark)"
                strokeWidth="0.85"
                strokeDasharray="1.5 7"
                opacity="0.24"
              />
              {GALAXY_ARM_STARS.map((st, idx) => (
                <g key={idx}>
                  <circle cx={st.x} cy={st.y} r={st.r} fill="var(--star-spark)" opacity={st.opacity} />
                  {st.spark ? (
                    <path
                      d={`M${st.x} ${st.y - 3}L${st.x + 0.8} ${st.y - 0.8}L${st.x + 3} ${st.y}L${st.x + 0.8} ${st.y + 0.8}L${st.x} ${st.y + 3}L${st.x - 0.8} ${st.y + 0.8}L${st.x - 3} ${st.y}L${st.x - 0.8} ${st.y - 0.8}Z`}
                      fill="var(--star-spark)"
                      opacity={Math.min(0.85, st.opacity + 0.15)}
                    />
                  ) : null}
                </g>
              ))}
            </g>

            {/* Seeded deep-space micro-starfield */}
            {FIELD_MICRO_STARS.map((st, idx) => (
              <circle
                key={idx}
                cx={st.x}
                cy={st.y}
                r={st.r}
                fill={
                  st.tint === "accent2"
                    ? "var(--star-accent-2)"
                    : st.tint === "accent"
                      ? "var(--star-accent)"
                      : "var(--star-spark)"
                }
                opacity={st.opacity}
              />
            ))}

            {/* 4 crisp miniature diffraction glints */}
            {FIELD_GLINTS.map((g, idx) => (
              <path
                key={idx}
                d={`M${g.x} ${g.y - g.s}L${g.x + g.s * 0.24} ${g.y - g.s * 0.24}L${g.x + g.s} ${g.y}L${g.x + g.s * 0.24} ${g.y + g.s * 0.24}L${g.x} ${g.y + g.s}L${g.x - g.s * 0.24} ${g.y + g.s * 0.24}L${g.x - g.s} ${g.y}L${g.x - g.s * 0.24} ${g.y - g.s * 0.24}Z`}
                fill={
                  g.tint === "accent2"
                    ? "var(--star-accent-2)"
                    : g.tint === "accent"
                      ? "var(--star-accent)"
                      : "var(--star-spark)"
                }
                opacity="0.52"
              />
            ))}

            {/* Subtle legibility vignette behind center utilization readout */}
            <circle cx={CX} cy={CY - 2} r="46" fill={`url(#${centerMaskId})`} />
          </g>

          {/* Subtle slow red-giant corona halo when hot (reduced-motion safe) */}
          {metrics.isHot && !isReduced ? (
            <path
              d={outerTrackPath}
              fill="none"
              stroke="var(--star-danger)"
              strokeWidth="22"
              strokeLinecap="round"
              opacity="0.2"
              className="star-pulsar-dot forced-colors:hidden"
              filter={`url(#${nebulaFilterId})`}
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
                strokeWidth={t.major ? "1.25" : "0.75"}
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Outer compute star-trench track */}
          <path
            d={outerTrackPath}
            fill="none"
            stroke="color-mix(in oklab, var(--star-text-faint) 15%, transparent)"
            strokeWidth="9.5"
            strokeLinecap="round"
            className="forced-colors:stroke-[GrayText]"
          />

          {/* Outer compute Star-River: 3-layer luminous stream + illuminated dust beads */}
          {outerActivePath ? (
            <>
              <path
                d={outerActivePath}
                fill="none"
                stroke={`url(#${outerRiverGradId})`}
                strokeWidth="17"
                strokeLinecap="round"
                opacity="0.24"
                filter={`url(#${nebulaFilterId})`}
                className="forced-colors:hidden"
              />
              <path
                d={outerActivePath}
                fill="none"
                stroke={`url(#${outerRiverGradId})`}
                strokeWidth="8.5"
                strokeLinecap="round"
                opacity="0.92"
                className="forced-colors:stroke-[Highlight]"
              />
              <path
                d={outerActivePath}
                fill="none"
                stroke="var(--star-spark)"
                strokeWidth="1.65"
                strokeLinecap="round"
                opacity="0.88"
                filter={`url(#${flareFilterId})`}
                className="forced-colors:hidden"
              />
            </>
          ) : null}

          <g aria-hidden="true" className="forced-colors:hidden">
            {OUTER_DUST_BEADS.map((b, idx) => {
              const lit = metrics.utilization > 0 && b.frac <= metrics.utilization / 100;
              return (
                <circle
                  key={idx}
                  cx={b.x}
                  cy={b.y}
                  r={lit ? b.r : Math.max(0.4, b.r * 0.65)}
                  fill={lit ? (b.bright ? "var(--star-spark)" : outerColor) : "var(--star-text-faint)"}
                  opacity={lit ? (b.bright ? 0.95 : 0.68) : 0.16}
                />
              );
            })}
          </g>

          {/* Cassini gap whisper-thin starlight astrolabe guide */}
          <path
            d={guidePath}
            fill="none"
            stroke="var(--star-hairline-strong)"
            strokeWidth="0.7"
            strokeDasharray="1.2 4.8"
            opacity="0.72"
            className="forced-colors:hidden"
          />

          {/* Inner VRAM nebula track */}
          <path
            d={innerTrackPath}
            fill="none"
            stroke="color-mix(in oklab, var(--star-text-faint) 13%, transparent)"
            strokeWidth="5.5"
            strokeLinecap="round"
            className="forced-colors:stroke-[GrayText]"
          />

          {/* Inner VRAM nebula active arc */}
          {innerActivePath ? (
            <>
              <path
                d={innerActivePath}
                fill="none"
                stroke={`url(#${innerRiverGradId})`}
                strokeWidth="11.5"
                strokeLinecap="round"
                opacity="0.2"
                filter={`url(#${nebulaFilterId})`}
                className="forced-colors:hidden"
              />
              <path
                d={innerActivePath}
                fill="none"
                stroke={`url(#${innerRiverGradId})`}
                strokeWidth="5.2"
                strokeLinecap="round"
                opacity="0.92"
                className="forced-colors:stroke-[CanvasText]"
              />
              <path
                d={innerActivePath}
                fill="none"
                stroke="var(--star-spark)"
                strokeWidth="1.05"
                strokeLinecap="round"
                opacity="0.74"
                className="forced-colors:hidden"
              />
            </>
          ) : null}

          <g aria-hidden="true" className="forced-colors:hidden">
            {INNER_DUST_BEADS.map((b, idx) => {
              const lit = metrics.vramPct > 0 && b.frac <= metrics.vramPct / 100;
              return (
                <circle
                  key={idx}
                  cx={b.x}
                  cy={b.y}
                  r={lit ? b.r : 0.45}
                  fill={lit ? "var(--star-spark)" : "var(--star-text-faint)"}
                  opacity={lit ? 0.8 : 0.14}
                />
              );
            })}
          </g>

          {/* Terminal 8-ray guiding star on outer compute arc */}
          {outerTip ? (
            <g
              aria-hidden="true"
              transform={`translate(${outerTip.x.toFixed(2)}, ${outerTip.y.toFixed(2)})`}
            >
              {!isReduced ? (
                <circle
                  r={metrics.isHot ? 14 : 11}
                  fill={`color-mix(in oklab, ${outerColor} 28%, transparent)`}
                  filter={`url(#${flareFilterId})`}
                  className={cn("forced-colors:hidden", metrics.isHot && "star-pulsar-dot")}
                />
              ) : null}
              <g filter={`url(#${flareFilterId})`} className="forced-colors:hidden">
                {/* Diagonal secondary diffraction rays */}
                <path
                  d="M0 -6.8L1.1 -1.1L6.8 0L1.1 1.1L0 6.8L-1.1 1.1L-6.8 0L-1.1 -1.1Z"
                  fill={outerColor}
                  opacity="0.82"
                  transform="rotate(45)"
                />
                {/* Primary long cardinal star rays */}
                <path
                  d={
                    metrics.isHot
                      ? "M0 -13L1.8 -1.8L13 0L1.8 1.8L0 13L-1.8 1.8L-13 0L-1.8 -1.8Z"
                      : "M0 -10.5L1.5 -1.5L10.5 0L1.5 1.5L0 10.5L-1.5 1.5L-10.5 0L-1.5 -1.5Z"
                  }
                  fill="var(--star-spark)"
                />
              </g>
              <circle
                r={metrics.isHot ? 3.2 : 2.6}
                fill="var(--star-spark)"
                stroke={outerColor}
                strokeWidth="0.9"
                className="forced-colors:fill-[Highlight]"
              />
            </g>
          ) : null}

          {/* Terminal 4-point guiding star on inner VRAM arc */}
          {innerTip ? (
            <g
              aria-hidden="true"
              transform={`translate(${innerTip.x.toFixed(2)}, ${innerTip.y.toFixed(2)})`}
            >
              <circle
                r="6.2"
                fill={`color-mix(in oklab, ${innerColor} 28%, transparent)`}
                className="forced-colors:hidden"
              />
              <path
                d="M0 -6.2L1.15 -1.15L6.2 0L1.15 1.15L0 6.2L-1.15 1.15L-6.2 0L-1.15 -1.15Z"
                fill="var(--star-spark)"
                className="forced-colors:hidden"
              />
              <circle
                r="1.9"
                fill="var(--star-spark)"
                stroke={innerColor}
                strokeWidth="0.8"
                className="forced-colors:fill-[CanvasText]"
              />
            </g>
          ) : null}

          {/* Center readout */}
          <text
            x={CX}
            y={CY - 2}
            textAnchor="middle"
            className="font-star-mono fill-[var(--star-text)] text-[34px] font-semibold tabular-nums forced-colors:fill-[CanvasText]"
            style={{
              filter: !isReduced ? `url(#${glowFilterId})` : undefined,
            }}
          >
            {`${Math.round(metrics.utilization)}%`}
          </text>
          <text
            x={CX}
            y={CY + 18}
            textAnchor="middle"
            className="fill-[var(--star-text-faint)] text-[10px] tracking-[0.16em] forced-colors:fill-[GrayText]"
          >
            核心算力
          </text>

          {/* Bottom aperture VRAM readout */}
          <text
            x={CX}
            y={210}
            textAnchor="middle"
            className="font-star-mono fill-[var(--star-text-muted)] text-[10.5px] font-medium tabular-nums forced-colors:fill-[CanvasText]"
          >
            {`VRAM ${metrics.vramUsed.toFixed(1)} / ${gpu.vramTotalGb} GB`}
          </text>
          <text
            x={CX}
            y={226}
            textAnchor="middle"
            className="font-star-mono text-[9.5px] tabular-nums forced-colors:fill-[GrayText]"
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

          {/* Thermal micro-bar with threshold tick & starlight tip */}
          <div
            aria-hidden="true"
            className="relative h-1.5 w-full rounded-full bg-[color-mix(in_oklab,var(--star-text-faint)_16%,transparent)] forced-colors:border forced-colors:border-[GrayText]"
          >
            <div
              className={cn(
                "relative h-full rounded-full",
                !isReduced && "transition-[width,background-color] duration-300 ease-[var(--star-ease)]",
                metrics.isHot ? "forced-colors:bg-[CanvasText]" : "forced-colors:bg-[Highlight]",
              )}
              style={{
                width: `${metrics.tempPct}%`,
                background: metrics.isHot
                  ? "linear-gradient(90deg, var(--star-warning), var(--star-danger) 76%, var(--star-spark))"
                  : "linear-gradient(90deg, color-mix(in oklab, var(--star-accent-2) 65%, transparent), var(--star-accent) 55%, var(--star-warning))",
                boxShadow:
                  !isReduced && metrics.tempPct > 0
                    ? metrics.isHot
                      ? "0 0 10px color-mix(in oklab, var(--star-danger) 55%, transparent)"
                      : "0 0 8px color-mix(in oklab, var(--star-warning) 35%, transparent)"
                    : undefined,
              }}
            >
              {metrics.tempPct > 2 ? (
                <span
                  className="pointer-events-none absolute top-1/2 -right-1 h-2 w-2 -translate-y-1/2 rounded-full forced-colors:hidden"
                  style={{
                    background:
                      "radial-gradient(circle, var(--star-spark) 0%, color-mix(in oklab, var(--star-warning) 60%, transparent) 48%, transparent 72%)",
                  }}
                />
              ) : null}
            </div>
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
              r="5"
              fill={`color-mix(in oklab, ${outerColor} 28%, transparent)`}
              className="forced-colors:hidden"
            />
            <path
              d={`M${sparkline.latestPt.x} ${sparkline.latestPt.y - 4.8}L${sparkline.latestPt.x + 1.05} ${sparkline.latestPt.y - 1.05}L${sparkline.latestPt.x + 4.8} ${sparkline.latestPt.y}L${sparkline.latestPt.x + 1.05} ${sparkline.latestPt.y + 1.05}L${sparkline.latestPt.x} ${sparkline.latestPt.y + 4.8}L${sparkline.latestPt.x - 1.05} ${sparkline.latestPt.y + 1.05}L${sparkline.latestPt.x - 4.8} ${sparkline.latestPt.y}L${sparkline.latestPt.x - 1.05} ${sparkline.latestPt.y - 1.05}Z`}
              fill="var(--star-spark)"
              className="forced-colors:hidden"
            />
            <circle
              cx={sparkline.latestPt.x}
              cy={sparkline.latestPt.y}
              r="1.9"
              fill="var(--star-spark)"
              stroke={outerColor}
              strokeWidth="0.9"
              className="forced-colors:fill-[Highlight]"
            />
          </svg>
        </>
      ) : null}
    </section>
  );
}
