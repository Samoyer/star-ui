import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type PulsarStatusType =
  | "operational"
  | "degraded"
  | "outage"
  | "maintenance"
  | "syncing"
  | "offline";

export type PulsarStatusVariant = "inline" | "pill" | "coordinate";
export type PulsarStatusSize = "xs" | "sm" | "md";

export interface PulsarStatusProps {
  status: PulsarStatusType;
  label?: string;
  hideLabel?: boolean;
  variant?: PulsarStatusVariant;
  size?: PulsarStatusSize;
  pulse?: boolean;
  latencyMs?: number;
  className?: string;
}

export interface SignalStrengthProps {
  level?: 0 | 1 | 2 | 3 | 4;
  snrDb?: number;
  label?: string;
  showValue?: boolean;
  size?: "sm" | "md";
  className?: string;
}

interface StatusMeta {
  label: string;
  color: string;
  textClass: string;
  pillClass: string;
  coordinateClass: string;
}

const STATUS_META: Record<PulsarStatusType, StatusMeta> = {
  operational: {
    label: "运行正常",
    color: "var(--star-success)",
    textClass: "text-[var(--star-success)] forced-colors:text-[CanvasText]",
    pillClass:
      "border-[color-mix(in_oklab,var(--star-success)_36%,transparent)] bg-[color-mix(in_oklab,var(--star-success)_10%,transparent)]",
    coordinateClass:
      "border-[color-mix(in_oklab,var(--star-success)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-success)_8%,transparent)]",
  },
  degraded: {
    label: "性能降级",
    color: "var(--star-warning)",
    textClass: "text-[var(--star-warning)] forced-colors:text-[CanvasText]",
    pillClass:
      "border-[color-mix(in_oklab,var(--star-warning)_38%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_10%,transparent)]",
    coordinateClass:
      "border-[color-mix(in_oklab,var(--star-warning)_36%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_8%,transparent)]",
  },
  outage: {
    label: "服务中断",
    color: "var(--star-danger)",
    textClass: "text-[var(--star-danger)] forced-colors:text-[CanvasText]",
    pillClass:
      "border-[color-mix(in_oklab,var(--star-danger)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_12%,transparent)]",
    coordinateClass:
      "border-[color-mix(in_oklab,var(--star-danger)_38%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_10%,transparent)]",
  },
  maintenance: {
    label: "维护中",
    color: "var(--star-accent-2)",
    textClass: "text-[var(--star-accent-2)] forced-colors:text-[CanvasText]",
    pillClass:
      "border-[color-mix(in_oklab,var(--star-accent-2)_36%,transparent)] bg-[color-mix(in_oklab,var(--star-accent-2)_10%,transparent)]",
    coordinateClass:
      "border-[color-mix(in_oklab,var(--star-accent-2)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-accent-2)_8%,transparent)]",
  },
  syncing: {
    label: "同步中",
    color: "var(--star-accent)",
    textClass: "text-[var(--star-accent)] forced-colors:text-[CanvasText]",
    pillClass:
      "border-[color-mix(in_oklab,var(--star-accent)_38%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_10%,transparent)]",
    coordinateClass:
      "border-[color-mix(in_oklab,var(--star-accent)_36%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_8%,transparent)]",
  },
  offline: {
    label: "已离线",
    color: "var(--star-text-faint)",
    textClass: "text-[var(--star-text-muted)] forced-colors:text-[GrayText]",
    pillClass:
      "border-[color-mix(in_oklab,var(--star-text-faint)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-text-faint)_8%,transparent)]",
    coordinateClass:
      "border-[color-mix(in_oklab,var(--star-text-faint)_30%,transparent)] bg-[color-mix(in_oklab,var(--star-text-faint)_6%,transparent)]",
  },
};

const SIZE_STYLES: Record<
  PulsarStatusSize,
  {
    root: string;
    pill: string;
    coordinate: string;
    glyph: string;
    latency: string;
  }
> = {
  xs: {
    root: "text-[11px] leading-none gap-1",
    pill: "px-1.5 py-0.5 text-[11px] leading-none gap-1",
    coordinate: "px-1.5 py-0.5 text-[10px] leading-none gap-1",
    glyph: "h-3 w-3",
    latency: "text-[10px]",
  },
  sm: {
    root: "text-[12px] leading-none gap-1.5",
    pill: "px-2 py-0.5 text-[12px] leading-none gap-1.5",
    coordinate: "px-2 py-0.5 text-[11px] leading-none gap-1.5",
    glyph: "h-3.5 w-3.5",
    latency: "text-[11px]",
  },
  md: {
    root: "text-[13px] leading-none gap-1.5",
    pill: "px-2.5 py-1 text-[13px] leading-none gap-1.5",
    coordinate: "px-2.5 py-1 text-[12px] leading-none gap-1.5",
    glyph: "h-4 w-4",
    latency: "text-[11px]",
  },
};

function StatusGlyph({
  status,
  animate,
  sizeClass,
}: {
  status: PulsarStatusType;
  animate: boolean;
  sizeClass: string;
}) {
  const meta = STATUS_META[status];

  switch (status) {
    case "operational":
      return (
        <span
          aria-hidden="true"
          className={cn("relative inline-flex shrink-0 items-center justify-center", sizeClass)}
        >
          {animate ? (
            <span
              className="star-pulsar-wave pointer-events-none absolute inset-0 rounded-full forced-colors:hidden"
              style={{
                backgroundColor: "color-mix(in oklab, var(--star-success) 38%, transparent)",
              }}
            />
          ) : null}
          <svg
            viewBox="0 0 16 16"
            className="relative h-full w-full forced-colors:text-[Highlight]"
            fill="none"
            aria-hidden="true"
          >
            {/* 4-point star core for dual-channel recognition */}
            <path
              d="M8 1.5L9.75 6.25L14.5 8L9.75 9.75L8 14.5L6.25 9.75L1.5 8L6.25 6.25L8 1.5Z"
              fill={meta.color}
              className="forced-colors:fill-[Highlight]"
            />
          </svg>
        </span>
      );

    case "degraded":
      return (
        <span
          aria-hidden="true"
          className={cn("relative inline-flex shrink-0 items-center justify-center", sizeClass)}
        >
          <svg
            viewBox="0 0 16 16"
            className="h-full w-full forced-colors:text-[CanvasText]"
            fill="none"
            aria-hidden="true"
          >
            {/* Amber diamond warning glyph */}
            <path
              d="M8 1.75L14.25 8L8 14.25L1.75 8L8 1.75Z"
              fill="color-mix(in oklab, var(--star-warning) 20%, transparent)"
              stroke={meta.color}
              strokeWidth="1.4"
              strokeLinejoin="round"
              className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
            />
            <path
              d="M8 5.2V8.6"
              stroke={meta.color}
              strokeWidth="1.5"
              strokeLinecap="round"
              className="forced-colors:stroke-[CanvasText]"
            />
            <circle
              cx="8"
              cy="11.1"
              r="0.95"
              fill={meta.color}
              className="forced-colors:fill-[CanvasText]"
            />
          </svg>
        </span>
      );

    case "outage":
      return (
        <span
          aria-hidden="true"
          className={cn("relative inline-flex shrink-0 items-center justify-center", sizeClass)}
        >
          {animate ? (
            <span
              className="star-pulsar-dot pointer-events-none absolute inset-[-1px] rounded-full opacity-55 forced-colors:hidden"
              style={{
                border: "1px solid color-mix(in oklab, var(--star-danger) 55%, transparent)",
              }}
            />
          ) : null}
          <svg
            viewBox="0 0 16 16"
            className="relative h-full w-full forced-colors:text-[CanvasText]"
            fill="none"
            aria-hidden="true"
          >
            {/* Fractured ring + central fracture cross */}
            <path
              d="M4.2 3.1A6 6 0 0 1 11.8 3.1"
              stroke={meta.color}
              strokeWidth="1.6"
              strokeLinecap="round"
              className="forced-colors:stroke-[CanvasText]"
            />
            <path
              d="M13.6 6.2A6 6 0 0 1 11.6 12.8"
              stroke={meta.color}
              strokeWidth="1.6"
              strokeLinecap="round"
              className="forced-colors:stroke-[CanvasText]"
            />
            <path
              d="M4.4 12.8A6 6 0 0 1 2.4 6.2"
              stroke={meta.color}
              strokeWidth="1.6"
              strokeLinecap="round"
              className="forced-colors:stroke-[CanvasText]"
            />
            <path
              d="M6.2 6.2L9.8 9.8M9.8 6.2L6.2 9.8"
              stroke={meta.color}
              strokeWidth="1.5"
              strokeLinecap="round"
              className="forced-colors:stroke-[CanvasText]"
            />
          </svg>
        </span>
      );

    case "maintenance":
      return (
        <span
          aria-hidden="true"
          className={cn("relative inline-flex shrink-0 items-center justify-center", sizeClass)}
        >
          <svg
            viewBox="0 0 16 16"
            className="h-full w-full forced-colors:text-[CanvasText]"
            fill="none"
            aria-hidden="true"
          >
            {/* Crescent-shield glyph */}
            <path
              d="M8 1.8L13 3.8V7.9C13 11.1 10.8 13.3 8 14.3C5.2 13.3 3 11.1 3 7.9V3.8L8 1.8Z"
              fill="color-mix(in oklab, var(--star-accent-2) 18%, transparent)"
              stroke={meta.color}
              strokeWidth="1.35"
              strokeLinejoin="round"
              className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
            />
            <path
              d="M9.4 5.2A3 3 0 1 0 9.4 10.8A2.3 2.3 0 1 1 9.4 5.2Z"
              fill={meta.color}
              className="forced-colors:fill-[CanvasText]"
            />
          </svg>
        </span>
      );

    case "syncing":
      return (
        <span
          aria-hidden="true"
          className={cn("relative inline-flex shrink-0 items-center justify-center", sizeClass)}
        >
          <svg
            viewBox="0 0 16 16"
            className={cn(
              "h-full w-full forced-colors:text-[Highlight]",
              animate && "star-spin-slow",
            )}
            fill="none"
            aria-hidden="true"
          >
            {/* Orbiting arc ring + satellite dot */}
            <circle
              cx="8"
              cy="8"
              r="5.5"
              stroke="color-mix(in oklab, var(--star-accent) 26%, transparent)"
              strokeWidth="1.4"
              className="forced-colors:stroke-[GrayText]"
            />
            <path
              d="M8 2.5A5.5 5.5 0 0 1 13.5 8"
              stroke={meta.color}
              strokeWidth="1.65"
              strokeLinecap="round"
              className="forced-colors:stroke-[Highlight]"
            />
            <circle
              cx="13.5"
              cy="8"
              r="1.45"
              fill={meta.color}
              className="forced-colors:fill-[Highlight]"
            />
          </svg>
        </span>
      );

    case "offline":
      return (
        <span
          aria-hidden="true"
          className={cn("relative inline-flex shrink-0 items-center justify-center", sizeClass)}
        >
          <svg
            viewBox="0 0 16 16"
            className="h-full w-full forced-colors:text-[GrayText]"
            fill="none"
            aria-hidden="true"
          >
            {/* Hollow white-dwarf ring */}
            <circle
              cx="8"
              cy="8"
              r="5.25"
              stroke={meta.color}
              strokeWidth="1.4"
              strokeDasharray="2.4 2"
              className="forced-colors:stroke-[GrayText]"
            />
            <circle
              cx="8"
              cy="8"
              r="2.1"
              stroke={meta.color}
              strokeWidth="1.2"
              className="forced-colors:stroke-[GrayText]"
            />
          </svg>
        </span>
      );
  }
}

export function PulsarStatus({
  status,
  label,
  hideLabel = false,
  variant = "inline",
  size = "sm",
  pulse = true,
  latencyMs,
  className,
}: PulsarStatusProps) {
  const { isReduced } = useStarMotion();
  const meta = STATUS_META[status];
  const sizeStyle = SIZE_STYLES[size];
  const resolvedLabel = label ?? meta.label;
  const shouldAnimate = pulse && !isReduced;
  const hasLatency = typeof latencyMs === "number" && Number.isFinite(latencyMs);

  return (
    <span
      data-status={status}
      data-variant={variant}
      title={hideLabel ? resolvedLabel : undefined}
      className={cn(
        "inline-flex max-w-full min-w-0 shrink-0 items-center whitespace-nowrap align-middle",
        variant === "inline" && sizeStyle.root,
        variant === "pill" && [
          "rounded-full border font-medium",
          sizeStyle.pill,
          meta.pillClass,
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        ],
        variant === "coordinate" && [
          "font-star-mono rounded-[var(--star-radius-sm)] border font-medium tracking-tight",
          sizeStyle.coordinate,
          meta.coordinateClass,
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        ],
        meta.textClass,
        className,
      )}
    >
      <StatusGlyph status={status} animate={shouldAnimate} sizeClass={sizeStyle.glyph} />

      {hideLabel ? (
        <span className="sr-only">{resolvedLabel}</span>
      ) : (
        <span className="min-w-0 truncate">{resolvedLabel}</span>
      )}

      {hasLatency ? (
        <span
          className={cn(
            "font-star-mono shrink-0 text-[var(--star-text-faint)] tabular-nums forced-colors:text-[CanvasText]",
            !hideLabel && "pl-0.5 opacity-90",
            sizeStyle.latency,
          )}
        >
          {`${latencyMs}ms`}
        </span>
      ) : null}
    </span>
  );
}

function resolveSignalLevel(level?: 0 | 1 | 2 | 3 | 4, snrDb?: number): 0 | 1 | 2 | 3 | 4 {
  if (typeof level === "number" && Number.isFinite(level)) {
    const clamped = Math.min(4, Math.max(0, Math.round(level)));
    return clamped as 0 | 1 | 2 | 3 | 4;
  }
  if (typeof snrDb === "number" && Number.isFinite(snrDb)) {
    if (snrDb < 0) return 0;
    if (snrDb < 6) return 1;
    if (snrDb < 14) return 2;
    if (snrDb < 22) return 3;
    return 4;
  }
  return 0;
}

const SIGNAL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "var(--star-text-faint)",
  1: "var(--star-danger)",
  2: "var(--star-warning)",
  3: "var(--star-success)",
  4: "var(--star-success)",
};

const BAR_HEIGHT_CLASSES = ["h-[28%]", "h-[52%]", "h-[76%]", "h-[100%]"] as const;

export function SignalStrength({
  level,
  snrDb,
  label,
  showValue = false,
  size = "sm",
  className,
}: SignalStrengthProps) {
  const hasSnr = typeof snrDb === "number" && Number.isFinite(snrDb);
  const resolvedLevel = resolveSignalLevel(level, snrDb);
  const activeColor = SIGNAL_COLORS[resolvedLevel];
  const prefix = label ?? "射电信号强度";
  const ariaLabel = hasSnr
    ? `${prefix}：${resolvedLevel}/4 级，信噪比 ${snrDb} dB`
    : `${prefix}：${resolvedLevel}/4 级`;
  const valueText = hasSnr ? `${snrDb} dB` : `${resolvedLevel}/4`;

  return (
    <span
      role="img"
      aria-label={ariaLabel}
      data-signal-level={resolvedLevel}
      className={cn(
        "inline-flex max-w-full min-w-0 shrink-0 items-center whitespace-nowrap",
        size === "sm" ? "gap-1.5 text-[11px]" : "gap-2 text-[12px]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-end",
          size === "sm" ? "h-3.5 gap-[2px]" : "h-4 gap-[2.5px]",
        )}
      >
        {BAR_HEIGHT_CLASSES.map((heightClass, index) => {
          const isActive = index < resolvedLevel;
          return (
            <span
              key={index}
              className={cn(
                "relative inline-block rounded-[1.5px] transition-colors duration-200",
                size === "sm" ? "w-[3px]" : "w-[3.5px]",
                heightClass,
                isActive
                  ? "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]"
                  : "forced-colors:border forced-colors:border-[GrayText] forced-colors:bg-[Canvas]",
              )}
              style={{
                backgroundColor: isActive
                  ? activeColor
                  : "color-mix(in oklab, var(--star-text-faint) 28%, transparent)",
                boxShadow:
                  isActive && resolvedLevel === 4 && index === 3
                    ? "0 0 6px color-mix(in oklab, var(--star-success) 55%, transparent)"
                    : undefined,
              }}
            />
          );
        })}
      </span>

      {label ? (
        <span
          aria-hidden="true"
          className="min-w-0 truncate text-[var(--star-text-muted)] forced-colors:text-[CanvasText]"
        >
          {label}
        </span>
      ) : null}

      {showValue ? (
        <span
          aria-hidden="true"
          className="font-star-mono shrink-0 text-[var(--star-text-faint)] tabular-nums forced-colors:text-[CanvasText]"
        >
          {valueText}
        </span>
      ) : null}
    </span>
  );
}
