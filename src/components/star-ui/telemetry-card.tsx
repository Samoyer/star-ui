import { useId, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import { OdometerEpoch } from "./odometer-epoch";
import { StarCard } from "./star-card";
import { useStarMotion } from "./star-provider";

export interface TelemetryCardProps {
  label: string;
  value: string;
  unit?: string;
  trend?: string;
  trendDirection?: "up" | "down" | "flat";
  coordinates?: string;
  series?: number[];
  animateValue?: boolean;
  interactiveSparkline?: boolean;
  className?: string;
}

const DEFAULT_SERIES = [22, 34, 28, 46, 40, 58, 52, 69, 64, 82, 76, 88];

interface ParsedNumericValue {
  num: number;
  decimals: number;
  prefix: string;
  suffix: string;
  separator: string;
}

function parseNumericTelemetryValue(raw: string): ParsedNumericValue | null {
  const match = /^([^0-9+-]*)([+-]?\d[\d,]*(?:\.\d+)?)(.*)$/.exec(raw.trim());
  if (!match) return null;
  const [, prefix, numToken, suffix] = match;
  const normalized = numToken.replace(/,/g, "");
  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  const dotIdx = normalized.indexOf(".");
  const decimals = dotIdx >= 0 ? normalized.length - dotIdx - 1 : 0;
  return {
    num,
    decimals,
    prefix,
    suffix,
    separator: numToken.includes(",") ? "," : "",
  };
}

function GuidingStarMarker({
  xPct,
  yPct,
  isReduced,
}: {
  xPct: number;
  yPct: number;
  isReduced: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 forced-colors:hidden"
      style={{ left: `${xPct}%`, top: `${yPct}%` }}
    >
      <span
        className={cn("block h-4 w-4 rounded-full", !isReduced && "star-breathe")}
        style={{
          background:
            "radial-gradient(circle, color-mix(in oklab, var(--star-spark) 42%, transparent) 0%, color-mix(in oklab, var(--star-accent) 22%, transparent) 46%, transparent 72%)",
        }}
      />
      <svg
        viewBox="-8 -8 16 16"
        className="absolute inset-0 h-4 w-4 overflow-visible"
        style={{ filter: "drop-shadow(0 0 4px var(--star-accent))" }}
      >
        <path
          d="M 0 -5.5 L 1.05 -1.05 L 5.5 0 L 1.05 1.05 L 0 5.5 L -1.05 1.05 L -5.5 0 L -1.05 -1.05 Z"
          fill="var(--star-spark)"
        />
        <circle cx={0} cy={0} r={1.25} fill="white" />
      </svg>
    </span>
  );
}

export function TelemetryCard({
  label,
  value,
  unit,
  trend,
  trendDirection = "up",
  coordinates,
  series = DEFAULT_SERIES,
  animateValue = false,
  interactiveSparkline = false,
  className,
}: TelemetryCardProps) {
  const { isReduced } = useStarMotion();
  const gradId = useId();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const safeSeries = series.filter((v) => Number.isFinite(v));
  const hasSparkline = safeSeries.length > 0;
  const min = hasSparkline ? Math.min(...safeSeries) : 0;
  const max = hasSparkline ? Math.max(...safeSeries) : 0;
  const range = Math.max(1, max - min);

  const points = hasSparkline
    ? safeSeries.map((v, i) => {
        const x = (i / Math.max(1, safeSeries.length - 1)) * 100;
        const y = 34 - ((v - min) / range) * 26;
        return { x, y, raw: v };
      })
    : [];

  const linePath =
    points.length >= 2
      ? points
          .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
          .join(" ")
      : "";
  const areaPath = points.length >= 2 ? `${linePath} L 100 38 L 0 38 Z` : "";

  const parsedValue = animateValue ? parseNumericTelemetryValue(value) : null;
  const safeActiveIndex =
    activeIndex !== null && points.length > 0
      ? Math.max(0, Math.min(activeIndex, points.length - 1))
      : null;
  const activePoint =
    interactiveSparkline && safeActiveIndex !== null && points[safeActiveIndex]
      ? points[safeActiveIndex]
      : null;

  const handleSparkPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveSparkline || points.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (points.length - 1));
    setActiveIndex(idx);
  };

  const handleSparkKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactiveSparkline || points.length === 0) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setActiveIndex((prev) => {
        if (prev === null) return points.length - 1;
        const clamped = Math.max(0, Math.min(prev, points.length - 1));
        return Math.max(0, clamped - 1);
      });
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setActiveIndex((prev) => {
        if (prev === null) return 0;
        const clamped = Math.max(0, Math.min(prev, points.length - 1));
        return Math.min(points.length - 1, clamped + 1);
      });
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(points.length - 1);
    } else if (event.key === "Escape") {
      setActiveIndex(null);
    }
  };

  const readoutAlignClass = activePoint
    ? activePoint.x < 20
      ? "left-0 translate-x-0"
      : activePoint.x > 80
        ? "right-0 translate-x-0"
        : "-translate-x-1/2"
    : "";

  return (
    <StarCard
      interactive
      orbitalBorder
      padding="none"
      className={cn("flex flex-col gap-4 p-[var(--star-panel-pad,20px)]", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-[var(--star-text-muted)]">{label}</p>
          <div className="flex items-baseline gap-1.5">
            {parsedValue ? (
              <OdometerEpoch
                value={parsedValue.num}
                decimals={parsedValue.decimals}
                prefix={parsedValue.prefix}
                suffix={parsedValue.suffix}
                separator={parsedValue.separator}
                className="font-star-mono text-3xl font-medium tracking-tight text-[var(--star-text)]"
              />
            ) : (
              <span className="font-star-mono text-3xl font-medium tracking-tight text-[var(--star-text)]">
                {value}
              </span>
            )}
            {unit ? (
              <span className="text-sm text-[var(--star-text-muted)]">{unit}</span>
            ) : null}
          </div>
        </div>

        {trend ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[13px] font-medium",
              trendDirection === "up" &&
                "border-[color-mix(in_oklab,var(--star-success)_38%,transparent)] bg-[color-mix(in_oklab,var(--star-success)_10%,transparent)] text-[var(--star-success)] forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
              trendDirection === "down" &&
                "border-[color-mix(in_oklab,var(--star-danger)_38%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_10%,transparent)] text-[var(--star-danger)] forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
              trendDirection === "flat" &&
                "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
            )}
          >
            {trendDirection === "up" ? (
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : trendDirection === "down" ? (
              <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{trend}</span>
          </span>
        ) : null}
      </div>

      {/* Lightweight pulsar SVG sparkline */}
      {hasSparkline ? (
        interactiveSparkline ? (
          <div
            role="group"
            tabIndex={0}
            aria-label={`${label} 趋势图`}
            onPointerMove={handleSparkPointerMove}
            onPointerLeave={() => setActiveIndex(null)}
            onFocus={() => {
              if (safeActiveIndex === null && points.length > 0) {
                setActiveIndex(points.length - 1);
              }
            }}
            onBlur={() => setActiveIndex(null)}
            onKeyDown={handleSparkKeyDown}
            className="relative cursor-crosshair rounded-[calc(var(--star-radius-control)-2px)] pt-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]"
          >
            {activePoint ? (
              <span
                className={cn(
                  "font-star-mono pointer-events-none absolute top-0 z-10 rounded-[calc(var(--star-radius-control)-3px)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-1.5 py-0.5 text-[11px] leading-none text-[var(--star-text)] tabular-nums",
                  readoutAlignClass,
                  "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                )}
                style={
                  activePoint.x >= 20 && activePoint.x <= 80
                    ? { left: `${activePoint.x}%` }
                    : undefined
                }
              >
                {activePoint.raw}
                {unit ? ` ${unit}` : ""}
              </span>
            ) : null}

            <div className="relative h-10 w-full">
              <svg
                aria-hidden="true"
                viewBox="0 0 100 38"
                preserveAspectRatio="none"
                className="h-10 w-full overflow-visible"
              >
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {areaPath ? (
                  <>
                    <path d={areaPath} fill={`url(#${gradId})`} />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="var(--star-accent)"
                      strokeWidth="1.6"
                      pathLength={100}
                      strokeDasharray={isReduced ? undefined : "100"}
                      vectorEffect="non-scaling-stroke"
                      className={
                        !isReduced
                          ? "star-line-draw forced-colors:stroke-[Highlight]"
                          : "forced-colors:stroke-[Highlight]"
                      }
                    />
                  </>
                ) : null}
                {activePoint ? (
                  <>
                    <line
                      x1={activePoint.x}
                      y1={0}
                      x2={activePoint.x}
                      y2={38}
                      stroke="var(--star-border-strong)"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r="3.2"
                      fill="var(--star-spark)"
                      stroke="var(--star-accent)"
                      strokeWidth="1.2"
                      vectorEffect="non-scaling-stroke"
                      style={{ filter: "drop-shadow(0 0 6px var(--star-accent))" }}
                    />
                  </>
                ) : null}
              </svg>
              {!activePoint && points.length > 0 ? (
                <GuidingStarMarker
                  xPct={points[points.length - 1].x}
                  yPct={(points[points.length - 1].y / 38) * 100}
                  isReduced={isReduced}
                />
              ) : null}
            </div>
          </div>
        ) : (
          <div className="relative h-10 w-full">
            <svg
              aria-hidden="true"
              viewBox="0 0 100 38"
              preserveAspectRatio="none"
              className="h-10 w-full overflow-visible"
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {areaPath ? (
                <>
                  <path d={areaPath} fill={`url(#${gradId})`} />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="var(--star-accent)"
                    strokeWidth="1.6"
                    pathLength={100}
                    strokeDasharray={isReduced ? undefined : "100"}
                    vectorEffect="non-scaling-stroke"
                    className={
                      !isReduced
                        ? "star-line-draw forced-colors:stroke-[Highlight]"
                        : "forced-colors:stroke-[Highlight]"
                    }
                  />
                </>
              ) : null}
            </svg>
            {points.length > 0 ? (
              <GuidingStarMarker
                xPct={points[points.length - 1].x}
                yPct={(points[points.length - 1].y / 38) * 100}
                isReduced={isReduced}
              />
            ) : null}
          </div>
        )
      ) : null}

      {coordinates ? (
        <p className="font-star-mono border-t border-[var(--star-border)] pt-3 text-[13px] text-[var(--star-text-muted)]">
          {coordinates}
        </p>
      ) : null}
    </StarCard>
  );
}
