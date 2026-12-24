import { useId } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import { StarCard } from "./star-card";

export interface TelemetryCardProps {
  label: string;
  value: string;
  unit?: string;
  trend?: string;
  trendDirection?: "up" | "down" | "flat";
  coordinates?: string;
  series?: number[];
  className?: string;
}

const DEFAULT_SERIES = [22, 34, 28, 46, 40, 58, 52, 69, 64, 82, 76, 88];

export function TelemetryCard({
  label,
  value,
  unit,
  trend,
  trendDirection = "up",
  coordinates,
  series = DEFAULT_SERIES,
  className,
}: TelemetryCardProps) {
  const gradId = useId();
  const min = Math.min(...series);
  const max = Math.max(...series);
  const range = Math.max(1, max - min);

  const points = series.map((v, i) => {
    const x = (i / Math.max(1, series.length - 1)) * 100;
    const y = 34 - ((v - min) / range) * 26;
    return { x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L 100 38 L 0 38 Z`;

  return (
    <StarCard interactive orbitalBorder className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-[var(--star-text-muted)]">{label}</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-star-mono text-3xl font-medium tracking-tight text-[var(--star-text)]">
              {value}
            </span>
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
                "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
              trendDirection === "down" &&
                "border-rose-400/35 bg-rose-400/10 text-rose-200",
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
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke="var(--star-accent)"
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
        />
        {points.length > 0 ? (
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="2.4"
            fill="var(--star-spark)"
            style={{ filter: "drop-shadow(0 0 6px var(--star-accent))" }}
          />
        ) : null}
      </svg>

      {coordinates ? (
        <p className="font-star-mono border-t border-[var(--star-border)] pt-3 text-[13px] text-[var(--star-text-muted)]">
          {coordinates}
        </p>
      ) : null}
    </StarCard>
  );
}
