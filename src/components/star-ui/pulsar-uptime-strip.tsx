import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { OrbitalLayer, useOrbitalFloating } from "@/lib/orbital-floating";
import { PulsarStatus, type PulsarStatusType, SignalStrength } from "./pulsar-status";
import { type StarSurfaceStyle, useStarMotion, useStarSurface } from "./star-provider";

export type UptimeDayStatus =
  | "operational"
  | "degraded"
  | "outage"
  | "maintenance"
  | "empty";

export interface UptimeDayEntry {
  date: string;
  status: UptimeDayStatus;
  uptimePct?: number;
  downtimeMinutes?: number;
  incident?: string;
}

export interface UptimeServiceItem {
  id: string;
  name: string;
  region?: string;
  status?: PulsarStatusType;
  latencyMs?: number;
  days: UptimeDayEntry[];
}

export interface PulsarUptimeStripProps {
  name?: string;
  region?: string;
  status?: PulsarStatusType;
  latencyMs?: number;
  days: UptimeDayEntry[];
  startLabel?: string;
  endLabel?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  className?: string;
}

export interface ObservatoryStatusBoardProps {
  title?: string;
  services: UptimeServiceItem[];
  updatedAt?: string;
  snrDb?: number;
  showLegend?: boolean;
  embedded?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

const DEFAULT_UPTIME_BY_STATUS: Record<Exclude<UptimeDayStatus, "empty">, number> = {
  operational: 100,
  maintenance: 100,
  degraded: 98.5,
  outage: 0,
};

const DAY_STATUS_LABELS: Record<UptimeDayStatus, string> = {
  operational: "运行正常",
  degraded: "性能降级",
  outage: "服务中断",
  maintenance: "维护中",
  empty: "无采样",
};

const DAY_STATUS_TO_PULSAR: Record<UptimeDayStatus, PulsarStatusType> = {
  operational: "operational",
  degraded: "degraded",
  outage: "outage",
  maintenance: "maintenance",
  empty: "offline",
};

type ArrayHealth = "all-operational" | "maintenance" | "partial-degraded" | "major-outage";

const ARRAY_HEALTH_META: Record<
  ArrayHealth,
  { status: PulsarStatusType; headline: string; tint: string }
> = {
  "all-operational": {
    status: "operational",
    headline: "所有观测节点运行正常",
    tint: "var(--star-success)",
  },
  maintenance: {
    status: "maintenance",
    headline: "部分节点正在执行计划维护",
    tint: "var(--star-accent-2)",
  },
  "partial-degraded": {
    status: "degraded",
    headline: "部分观测节点性能降级",
    tint: "var(--star-warning)",
  },
  "major-outage": {
    status: "outage",
    headline: "检测到节点服务中断",
    tint: "var(--star-danger)",
  },
};

export function computeSlaPercentage(days: UptimeDayEntry[]): number | null {
  let sum = 0;
  let count = 0;
  for (const entry of days) {
    if (entry.status === "empty") continue;
    const pct =
      typeof entry.uptimePct === "number" && Number.isFinite(entry.uptimePct)
        ? entry.uptimePct
        : DEFAULT_UPTIME_BY_STATUS[entry.status];
    sum += pct;
    count += 1;
  }
  if (count === 0) return null;
  const avg = sum / count;
  return Math.round(avg * 100) / 100;
}

function deriveServiceStatus(days: UptimeDayEntry[], explicit?: PulsarStatusType): PulsarStatusType {
  if (explicit) return explicit;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].status !== "empty") {
      return DAY_STATUS_TO_PULSAR[days[i].status];
    }
  }
  return "offline";
}

function formatDowntime(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 60) return `${rounded} 分钟`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hrs} 小时 ${mins} 分钟` : `${hrs} 小时`;
}

function getEffectiveEntryUptime(entry: UptimeDayEntry): number | null {
  if (entry.status === "empty") return null;
  return typeof entry.uptimePct === "number" && Number.isFinite(entry.uptimePct)
    ? entry.uptimePct
    : DEFAULT_UPTIME_BY_STATUS[entry.status];
}

function buildBarAriaLabel(entry: UptimeDayEntry): string {
  const statusLabel = DAY_STATUS_LABELS[entry.status];
  const parts: string[] = [`${entry.date}：${statusLabel}`];
  const pct = getEffectiveEntryUptime(entry);
  if (pct !== null) {
    parts.push(`可用率 ${pct.toFixed(2)}%`);
  }
  if (
    typeof entry.downtimeMinutes === "number" &&
    Number.isFinite(entry.downtimeMinutes) &&
    entry.downtimeMinutes > 0
  ) {
    parts.push(`中断 ${formatDowntime(entry.downtimeMinutes)}`);
  }
  if (entry.incident) {
    parts.push(entry.incident);
  }
  return parts.join("，");
}

function DayBarVisual({ status, active }: { status: UptimeDayStatus; active: boolean }) {
  switch (status) {
    case "operational":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "block w-full rounded-[2px] transition-[opacity,transform,box-shadow] duration-150",
            "h-7",
            active ? "opacity-100" : "opacity-85 group-hover/bar:opacity-100",
            "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]",
          )}
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklab, var(--star-success) 96%, white 4%), color-mix(in oklab, var(--star-success) 72%, transparent))",
            boxShadow: active
              ? "0 -2px 8px color-mix(in oklab, var(--star-success) 55%, transparent)"
              : undefined,
          }}
        />
      );

    case "degraded":
      return (
        <span
          aria-hidden="true"
          className="flex h-7 w-full flex-col items-center justify-end gap-[2px]"
        >
          {/* Detached top warning pip for dual-channel encoding */}
          <span
            className={cn(
              "block h-[3px] w-full max-w-[6px] rounded-full forced-colors:bg-[CanvasText]",
              active ? "opacity-100" : "opacity-90",
            )}
            style={{
              backgroundColor: "var(--star-warning)",
              boxShadow: active
                ? "0 -1px 6px color-mix(in oklab, var(--star-warning) 60%, transparent)"
                : undefined,
            }}
          />
          <span
            className={cn(
              "block h-5 w-full rounded-[2px] transition-[opacity,box-shadow] duration-150",
              active ? "opacity-100" : "opacity-88",
              "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
            )}
            style={{
              background:
                "linear-gradient(180deg, var(--star-warning), color-mix(in oklab, var(--star-warning) 68%, transparent))",
              boxShadow: active
                ? "0 -2px 8px color-mix(in oklab, var(--star-warning) 48%, transparent)"
                : undefined,
            }}
          />
        </span>
      );

    case "outage":
      return (
        <span
          aria-hidden="true"
          className="flex h-7 w-full flex-col justify-between"
        >
          {/* Fractured two-segment crimson bar for unmistakable silhouette */}
          <span
            className={cn(
              "block h-[11px] w-full rounded-[2px]",
              active ? "opacity-100" : "opacity-95",
              "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[CanvasText]",
            )}
            style={{
              background:
                "linear-gradient(180deg, var(--star-danger), color-mix(in oklab, var(--star-danger) 78%, transparent))",
              boxShadow: active
                ? "0 -2px 8px color-mix(in oklab, var(--star-danger) 55%, transparent)"
                : undefined,
            }}
          />
          <span
            className={cn(
              "block h-[11px] w-full rounded-[2px]",
              active ? "opacity-100" : "opacity-90",
              "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[CanvasText]",
            )}
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--star-danger) 82%, transparent), color-mix(in oklab, var(--star-danger) 56%, transparent))",
            }}
          />
        </span>
      );

    case "maintenance":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "block h-[18px] w-full rounded-[2px] transition-[opacity,box-shadow] duration-150",
            active ? "opacity-100" : "opacity-85",
            "forced-colors:border forced-colors:border-dashed forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          )}
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, color-mix(in oklab, var(--star-accent-2) 86%, transparent) 0px, color-mix(in oklab, var(--star-accent-2) 86%, transparent) 2px, color-mix(in oklab, var(--star-accent-2) 26%, transparent) 2px, color-mix(in oklab, var(--star-accent-2) 26%, transparent) 4px)",
            boxShadow: active
              ? "0 -2px 8px color-mix(in oklab, var(--star-accent-2) 55%, transparent)"
              : undefined,
          }}
        />
      );

    case "empty":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "block h-1.5 w-full rounded-[1px]",
            "forced-colors:border forced-colors:border-[GrayText] forced-colors:bg-[Canvas]",
          )}
          style={{
            backgroundColor: "color-mix(in oklab, var(--star-text-faint) 30%, transparent)",
          }}
        />
      );
  }
}

export function PulsarUptimeStrip({
  name,
  region,
  status,
  latencyMs,
  days,
  startLabel,
  endLabel,
  showHeader = true,
  showFooter = true,
  className,
}: PulsarUptimeStripProps) {
  const { isReduced } = useStarMotion();
  const tooltipId = useId();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [rovingIndex, setRovingIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const safeRovingIndex =
    days.length === 0 ? 0 : Math.min(Math.max(0, rovingIndex), days.length - 1);

  const activeTooltipIndex = hoveredIndex ?? focusedIndex;
  const activeEntry =
    activeTooltipIndex !== null && activeTooltipIndex >= 0 && activeTooltipIndex < days.length
      ? days[activeTooltipIndex]
      : null;
  const tooltipOpen = activeEntry !== null;

  const sla = useMemo(() => computeSlaPercentage(days), [days]);
  const derivedStatus = useMemo(() => deriveServiceStatus(days, status), [days, status]);

  const firstDate = days[0]?.date ?? "";
  const lastDate = days[days.length - 1]?.date ?? "";
  const resolvedStart = startLabel ?? firstDate;
  const resolvedEnd = endLabel ?? lastDate;

  const getAnchorRect = useCallback(() => {
    if (activeTooltipIndex === null) return null;
    const node = buttonRefs.current[activeTooltipIndex];
    return node ? node.getBoundingClientRect() : null;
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

  // Reposition tooltip smoothly as hovered/focused bar changes
  useEffect(() => {
    if (tooltipOpen) {
      floating.updatePosition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tooltipOpen, activeTooltipIndex]);

  const handleBarKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (days.length === 0) return;
      let nextIndex: number | null = null;

      switch (event.key) {
        case "ArrowRight":
          nextIndex = Math.min(days.length - 1, index + 1);
          break;
        case "ArrowLeft":
          nextIndex = Math.max(0, index - 1);
          break;
        case "Home":
          nextIndex = 0;
          break;
        case "End":
          nextIndex = days.length - 1;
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
      const nextEl = buttonRefs.current[nextIndex];
      nextEl?.focus();
    },
    [days.length],
  );

  const shouldRenderHeader = showHeader && (name || region || status || days.length > 0);
  const shouldRenderFooter = showFooter && (resolvedStart || resolvedEnd || sla !== null);
  const groupAriaLabel = `${name ?? "服务"}${days.length > 0 ? ` ${days.length} 天` : ""}可用率时间线${
    sla !== null ? `，SLA ${sla.toFixed(2)}%` : ""
  }`;
  const isDense = days.length > 60;

  return (
    <div className={cn("w-full min-w-0", className)}>
      {shouldRenderHeader ? (
        <div className="mb-2.5 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <div className="flex min-w-0 items-center gap-2">
            {name ? (
              <span className="min-w-0 truncate text-[13px] font-medium text-[var(--star-text)]">
                {name}
              </span>
            ) : null}
            {region ? (
              <span
                className={cn(
                  "font-star-mono shrink-0 rounded px-1.5 py-0.5 text-[10px] leading-none text-[var(--star-text-faint)]",
                  "bg-[color-mix(in_oklab,var(--star-text-faint)_10%,transparent)] forced-colors:border forced-colors:border-[GrayText]",
                )}
              >
                {region}
              </span>
            ) : null}
          </div>

          <div className="flex min-w-0 shrink-0 items-center gap-2.5">
            <PulsarStatus
              status={derivedStatus}
              variant="inline"
              size="xs"
              latencyMs={latencyMs}
            />
            <span className="font-star-mono shrink-0 text-[12px] font-medium text-[var(--star-text)] tabular-nums forced-colors:text-[CanvasText]">
              {sla !== null ? `${sla.toFixed(2)}% SLA` : "— SLA"}
            </span>
          </div>
        </div>
      ) : null}

      <div
        role="group"
        aria-label={groupAriaLabel}
        onPointerLeave={() => setHoveredIndex(null)}
        className={cn(
          "flex h-9 w-full min-w-0 items-end",
          isDense ? "gap-px" : "gap-[2px]",
        )}
      >
        {days.map((entry, index) => {
          const isActive = activeTooltipIndex === index;
          const isNeighbor =
            !isReduced &&
            activeTooltipIndex !== null &&
            Math.abs(index - activeTooltipIndex) === 1;
          const isTabTarget = index === safeRovingIndex;
          return (
            <button
              key={`${entry.date}-${index}`}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              type="button"
              tabIndex={isTabTarget ? 0 : -1}
              aria-label={buildBarAriaLabel(entry)}
              aria-describedby={isActive && tooltipOpen ? tooltipId : undefined}
              data-day-status={entry.status}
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
              onKeyDown={(event) => handleBarKeyDown(event, index)}
              className={cn(
                "group/bar relative flex h-full min-w-0 flex-1 cursor-pointer items-end rounded-[2px] p-0 outline-none",
                !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
                !isReduced && isActive && "-translate-y-[2.5px]",
                !isReduced && isNeighbor && "-translate-y-[1px]",
                "focus-visible:ring-1 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--star-bg)]",
                "forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-[Highlight]",
              )}
            >
              <DayBarVisual status={entry.status} active={isActive} />
            </button>
          );
        })}
      </div>

      {shouldRenderFooter ? (
        <div className="font-star-mono mt-2 flex min-w-0 items-center justify-between gap-2 text-[11px] leading-none text-[var(--star-text-faint)] tabular-nums">
          <span className="min-w-0 truncate">{resolvedStart}</span>
          <span
            aria-hidden="true"
            className="hidden h-px flex-1 sm:block"
            style={{
              background:
                "linear-gradient(90deg, transparent, color-mix(in oklab, var(--star-hairline-strong) 80%, transparent))",
            }}
          />
          <span className="shrink-0 text-[var(--star-text-muted)]">
            {sla !== null ? `${sla.toFixed(2)}%` : "无采样"}
          </span>
          <span
            aria-hidden="true"
            className="hidden h-px flex-1 sm:block"
            style={{
              background:
                "linear-gradient(90deg, color-mix(in oklab, var(--star-hairline-strong) 80%, transparent), transparent)",
            }}
          />
          <span className="min-w-0 truncate text-right">{resolvedEnd}</span>
        </div>
      ) : null}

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
        {activeEntry ? (
          <div
            id={tooltipId}
            role="tooltip"
            className={cn(
              "w-max max-w-[240px] rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-2 text-[12px] leading-snug text-[var(--star-text)] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.85)] backdrop-blur-md",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            )}
          >
            <div className="mb-1 flex items-center justify-between gap-3">
              <span className="font-star-mono text-[11px] text-[var(--star-text-muted)] tabular-nums">
                {activeEntry.date}
              </span>
              <PulsarStatus
                status={DAY_STATUS_TO_PULSAR[activeEntry.status]}
                label={DAY_STATUS_LABELS[activeEntry.status]}
                variant="inline"
                size="xs"
                pulse={false}
              />
            </div>

            {(() => {
              const pct = getEffectiveEntryUptime(activeEntry);
              return (
                <div className="flex items-baseline justify-between gap-3 text-[11px]">
                  <span className="text-[var(--star-text-faint)]">可用率</span>
                  <span className="font-star-mono font-medium text-[var(--star-text)] tabular-nums">
                    {pct !== null ? `${pct.toFixed(2)}%` : "暂无采样"}
                  </span>
                </div>
              );
            })()}

            {typeof activeEntry.downtimeMinutes === "number" &&
            Number.isFinite(activeEntry.downtimeMinutes) &&
            activeEntry.downtimeMinutes > 0 ? (
              <div className="mt-0.5 flex items-baseline justify-between gap-3 text-[11px]">
                <span className="text-[var(--star-text-faint)]">中断时长</span>
                <span className="font-star-mono text-[var(--star-text)] tabular-nums">
                  {formatDowntime(activeEntry.downtimeMinutes)}
                </span>
              </div>
            ) : null}

            {activeEntry.incident ? (
              <p className="mt-1.5 border-t border-[var(--star-hairline)] pt-1.5 text-[11px] break-words text-[var(--star-text-muted)]">
                {activeEntry.incident}
              </p>
            ) : null}
          </div>
        ) : null}
      </OrbitalLayer>
    </div>
  );
}

const LEGEND_ITEMS: Array<{ status: UptimeDayStatus; label: string }> = [
  { status: "operational", label: "运行正常" },
  { status: "degraded", label: "性能降级" },
  { status: "outage", label: "服务中断" },
  { status: "maintenance", label: "维护中" },
  { status: "empty", label: "无采样" },
];

function computeArrayHealth(services: UptimeServiceItem[]): ArrayHealth {
  let hasMaintenance = false;
  let hasDegraded = false;
  for (const service of services) {
    const resolved = deriveServiceStatus(service.days, service.status);
    if (resolved === "outage") return "major-outage";
    if (resolved === "degraded") hasDegraded = true;
    if (resolved === "maintenance") hasMaintenance = true;
  }
  if (hasDegraded) return "partial-degraded";
  if (hasMaintenance) return "maintenance";
  return "all-operational";
}

function LegendSwatch({ status }: { status: UptimeDayStatus }) {
  switch (status) {
    case "operational":
      return (
        <span
          aria-hidden="true"
          className="inline-block h-3 w-1.5 rounded-[1.5px] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]"
          style={{ backgroundColor: "var(--star-success)" }}
        />
      );
    case "degraded":
      return (
        <span
          aria-hidden="true"
          className="inline-flex h-3 w-1.5 flex-col items-center justify-end gap-[1px]"
        >
          <span
            className="block h-[2px] w-[4px] rounded-full forced-colors:bg-[CanvasText]"
            style={{ backgroundColor: "var(--star-warning)" }}
          />
          <span
            className="block h-[8px] w-full rounded-[1px] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
            style={{ backgroundColor: "var(--star-warning)" }}
          />
        </span>
      );
    case "outage":
      return (
        <span aria-hidden="true" className="inline-flex h-3 w-1.5 flex-col justify-between">
          <span
            className="block h-[5px] w-full rounded-[1px] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[CanvasText]"
            style={{ backgroundColor: "var(--star-danger)" }}
          />
          <span
            className="block h-[5px] w-full rounded-[1px] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[CanvasText]"
            style={{ backgroundColor: "var(--star-danger)" }}
          />
        </span>
      );
    case "maintenance":
      return (
        <span
          aria-hidden="true"
          className="inline-block h-2.5 w-1.5 rounded-[1px] forced-colors:border forced-colors:border-dashed forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, color-mix(in oklab, var(--star-accent-2) 86%, transparent) 0px, color-mix(in oklab, var(--star-accent-2) 86%, transparent) 1.5px, color-mix(in oklab, var(--star-accent-2) 26%, transparent) 1.5px, color-mix(in oklab, var(--star-accent-2) 26%, transparent) 3px)",
          }}
        />
      );
    case "empty":
      return (
        <span
          aria-hidden="true"
          className="inline-block h-1 w-1.5 rounded-[1px] forced-colors:border forced-colors:border-[GrayText] forced-colors:bg-[Canvas]"
          style={{
            backgroundColor: "color-mix(in oklab, var(--star-text-faint) 34%, transparent)",
          }}
        />
      );
  }
}

export function ObservatoryStatusBoard({
  title,
  services,
  updatedAt,
  snrDb,
  showLegend = true,
  embedded = false,
  surface,
  className,
}: ObservatoryStatusBoardProps) {
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;
  const health = useMemo(() => computeArrayHealth(services), [services]);
  const healthMeta = ARRAY_HEALTH_META[health];
  const hasSnr = typeof snrDb === "number" && Number.isFinite(snrDb);

  return (
    <section
      data-surface={surface}
      data-star-surface-effective={effectiveSurface}
      data-embedded={embedded ? "true" : undefined}
      className={cn(
        embedded
          ? "relative w-full min-w-0 p-0"
          : "star-surface-panel relative w-full min-w-0 overflow-hidden rounded-[var(--star-radius)]",
        className,
      )}
    >
      {/* Observatory array health banner */}
      <div
        data-array-health={health}
        className={cn(
          "relative flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2.5 py-4",
          embedded ? "px-0" : "px-4 sm:px-5",
        )}
        style={{
          background: `linear-gradient(180deg, color-mix(in oklab, ${healthMeta.tint} 11%, transparent), transparent 95%)`,
        }}
      >
        <div className="flex min-w-0 flex-col gap-1">
          {title ? (
            <span className="font-star-mono text-[10px] tracking-[0.14em] text-[var(--star-text-faint)] uppercase">
              {title}
            </span>
          ) : null}
          <div className="flex min-w-0 items-center gap-2">
            <PulsarStatus
              status={healthMeta.status}
              label={healthMeta.headline}
              variant="inline"
              size="md"
              className="font-medium"
            />
          </div>
        </div>

        {hasSnr || updatedAt ? (
          <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
            {hasSnr ? <SignalStrength snrDb={snrDb} showValue size="sm" /> : null}
            {updatedAt ? (
              <span className="font-star-mono text-[11px] leading-none text-[var(--star-text-faint)] tabular-nums">
                {updatedAt}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="star-fading-hairline" aria-hidden="true" />

      {/* Stacked service uptime strips separated by fading hairlines */}
      <div className={embedded ? "px-0" : "px-4 sm:px-5"}>
        {services.map((service, idx) => (
          <React.Fragment key={service.id}>
            {idx > 0 ? <div className="star-fading-hairline" aria-hidden="true" /> : null}
            <div className="py-4">
              <PulsarUptimeStrip
                name={service.name}
                region={service.region}
                status={service.status}
                latencyMs={service.latencyMs}
                days={service.days}
              />
            </div>
          </React.Fragment>
        ))}
      </div>

      {showLegend ? (
        <>
          <div className="star-fading-hairline" aria-hidden="true" />
          <div
            className={cn(
              "flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 py-3 text-[11px] text-[var(--star-text-muted)]",
              embedded ? "px-0" : "px-4 sm:px-5",
            )}
            aria-label="状态图例"
          >
            {LEGEND_ITEMS.map((item) => (
              <span key={item.status} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <LegendSwatch status={item.status} />
                <span>{item.label}</span>
              </span>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
