import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Table2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { OrbitalLayer, useOrbitalFloating } from "@/lib/orbital-floating";
import { DeepVoidEmpty } from "./deep-void-empty";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

/* -------------------------------------------------------------------------- */
/*                                Public Types                                */
/* -------------------------------------------------------------------------- */

export interface StarChartDatum {
  label: string;
  value: number;
  color?: string;
  description?: string;
}

export interface StarChartSeries {
  id: string;
  label: string;
  data: number[];
  color?: string;
}

export interface StarChartRadarAxis {
  id: string;
  label: string;
  max?: number;
}

export interface StarBarChartProps {
  categories: string[];
  series: StarChartSeries[];
  stacked?: boolean;
  height?: number;
  title?: string;
  subtitle?: string;
  ariaLabel?: string;
  valueFormatter?: (value: number) => string;
  yTickCount?: number;
  showGrid?: boolean;
  showLegend?: boolean;
  showValues?: boolean;
  showDataTableToggle?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface StarChartTransitMarker {
  categoryIndex: number;
  label: string;
  tone?: "accent" | "warning" | "danger";
}

export interface StarLineChartProps {
  categories: string[];
  series: StarChartSeries[];
  smooth?: boolean;
  area?: boolean;
  showDots?: boolean;
  transitMarkers?: StarChartTransitMarker[];
  height?: number;
  title?: string;
  subtitle?: string;
  ariaLabel?: string;
  valueFormatter?: (value: number) => string;
  yTickCount?: number;
  showGrid?: boolean;
  showLegend?: boolean;
  showDataTableToggle?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface StarDonutChartProps {
  data: StarChartDatum[];
  innerRadiusRatio?: number;
  centerLabel?: string;
  centerValue?: string | number;
  size?: number;
  title?: string;
  subtitle?: string;
  ariaLabel?: string;
  valueFormatter?: (value: number) => string;
  showLegend?: boolean;
  showCoronaTicks?: boolean;
  showDataTableToggle?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface StarRadarChartProps {
  axes: StarChartRadarAxis[];
  series: StarChartSeries[];
  levels?: number;
  max?: number;
  shape?: "polygon" | "circle";
  size?: number;
  title?: string;
  subtitle?: string;
  ariaLabel?: string;
  valueFormatter?: (value: number) => string;
  showLegend?: boolean;
  showDegreeBezel?: boolean;
  showDataTableToggle?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface StarChartDataTableProps {
  caption: string;
  columns: string[];
  rows: Array<{ label: string; values: Array<string | number>; color?: string }>;
  rowHeaderLabel?: string;
  visible?: boolean;
  id?: string;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/*                         Shared Celestial Foundations                       */
/* -------------------------------------------------------------------------- */

const CELESTIAL_PALETTE = [
  "var(--star-accent)",
  "var(--star-accent-2)",
  "var(--star-success)",
  "var(--star-warning)",
  "var(--star-danger)",
] as const;

const DEFAULT_FALLBACK_WIDTH = 520;

const defaultNumberFormatter = new Intl.NumberFormat("zh-CN", {
  maximumFractionDigits: 1,
});

function defaultValueFormatter(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return defaultNumberFormatter.format(value);
}

function formatAxisTick(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${Number((value / 1_000_000).toFixed(1))}M`;
  if (abs >= 10_000) return `${Number((value / 1_000).toFixed(1))}k`;
  if (abs >= 1_000) return `${Number((value / 1_000).toFixed(2))}k`;
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(1)));
}

function getSeriesColor(index: number, explicit?: string): string {
  return explicit ?? CELESTIAL_PALETTE[index % CELESTIAL_PALETTE.length];
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function safeNumber(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function useContainerWidth(fallback = DEFAULT_FALLBACK_WIDTH) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const rectWidth = el.clientWidth || el.getBoundingClientRect().width;
      if (rectWidth > 0) {
        setWidth(Math.round(rectWidth));
      }
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver((entries) => {
      const entryWidth = entries[0]?.contentRect.width ?? 0;
      const next = entryWidth > 0 ? entryWidth : el.clientWidth;
      if (next > 0) {
        setWidth(Math.round(next));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { containerRef, width };
}

function computeNiceStep(range: number, tickCount: number): number {
  if (range <= 0 || !Number.isFinite(range)) return 1;
  const rough = range / Math.max(1, tickCount);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const residual = rough / magnitude;
  const niceResidual = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10;
  return niceResidual * magnitude;
}

function computeNiceDomain(
  minRaw: number,
  maxRaw: number,
  tickCount = 4,
): { min: number; max: number; ticks: number[] } {
  const count = Math.max(2, tickCount);
  let minVal = Number.isFinite(minRaw) ? minRaw : 0;
  let maxVal = Number.isFinite(maxRaw) ? maxRaw : 0;

  if (minVal >= 0) minVal = 0;
  if (maxVal <= 0 && minVal === 0) {
    return {
      min: 0,
      max: count,
      ticks: Array.from({ length: count + 1 }, (_, i) => i),
    };
  }
  if (maxVal < 0) maxVal = 0;

  const span = maxVal - minVal;
  const step = computeNiceStep(span, count);
  const niceMin = minVal < 0 ? Math.floor(minVal / step) * step : 0;
  const niceMax = maxVal > 0 ? Math.ceil(maxVal / step) * step : 0;

  const ticks: number[] = [];
  const totalSteps = Math.max(1, Math.round((niceMax - niceMin) / step));
  for (let i = 0; i <= totalSteps; i += 1) {
    ticks.push(Number((niceMin + i * step).toFixed(10)));
  }

  return {
    min: niceMin,
    max: niceMax === niceMin ? niceMin + 1 : niceMax,
    ticks,
  };
}

function createVirtualRect(x: number, y: number, width = 0, height = 0): DOMRect {
  return {
    x,
    y,
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    width,
    height,
    toJSON: () => ({
      x,
      y,
      left: x,
      top: y,
      right: x + width,
      bottom: y + height,
      width,
      height,
    }),
  } as DOMRect;
}

function rectFromSvgCoords(
  svg: SVGSVGElement | null,
  svgX: number,
  svgY: number,
  vbWidth: number,
  vbHeight: number,
): DOMRect | null {
  if (!svg) return null;
  const box = svg.getBoundingClientRect();
  const scaleX = vbWidth > 0 ? box.width / vbWidth : 1;
  const scaleY = vbHeight > 0 ? box.height / vbHeight : 1;
  return createVirtualRect(box.left + svgX * scaleX, box.top + svgY * scaleY, 0, 0);
}

/* -------------------------------------------------------------------------- */
/*                               Tooltip Layer                                */
/* -------------------------------------------------------------------------- */

interface ChartTooltipRow {
  label: string;
  value: string;
  color: string;
}

interface ChartTooltipState {
  key: string;
  title: string;
  rows: ChartTooltipRow[];
  note?: string;
}

function useChartTooltip() {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);
  const anchorRectRef = useRef<DOMRect | null>(null);
  const tooltipId = useId();

  const getAnchorRect = useCallback(() => anchorRectRef.current, []);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen) {
      setTooltip(null);
      anchorRectRef.current = null;
    }
  }, []);

  const floating = useOrbitalFloating({
    open: tooltip !== null,
    onOpenChange: handleOpenChange,
    getAnchorRect,
    placement: "top",
    align: "center",
    offset: 8,
    closeOnOutsideClick: false,
    closeOnEscape: true,
    restoreFocus: false,
  });

  const { updatePosition } = floating;

  const showTooltip = useCallback((next: ChartTooltipState, rect: DOMRect | null) => {
    anchorRectRef.current = rect;
    setTooltip(next);
  }, []);

  const hideTooltip = useCallback(() => {
    setTooltip(null);
    anchorRectRef.current = null;
  }, []);

  useEffect(() => {
    if (tooltip !== null) {
      updatePosition();
    }
  }, [tooltip, updatePosition]);

  return {
    tooltip,
    tooltipId,
    floating,
    showTooltip,
    hideTooltip,
  };
}

function ChartTooltipLayer({
  tooltip,
  tooltipId,
  floating,
}: {
  tooltip: ChartTooltipState | null;
  tooltipId: string;
  floating: ReturnType<typeof useOrbitalFloating>;
}) {
  return (
    <OrbitalLayer
      open={tooltip !== null}
      floatingRef={floating.setFloatingRef}
      resolvedSide={floating.resolvedSide}
      style={{
        ...floating.floatingStyle,
        pointerEvents: "none",
      }}
      dataState={tooltip ? "open" : "closed"}
      className="pointer-events-none"
    >
      {tooltip ? (
        <div
          id={tooltipId}
          role="tooltip"
          data-side={floating.resolvedSide}
          className={cn(
            "pointer-events-none min-w-[136px] max-w-[260px] rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-2 text-xs leading-snug text-[var(--star-text)] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.88)] backdrop-blur-md",
            "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          )}
        >
          <div className="mb-1.5 border-b border-[var(--star-hairline)] pb-1 font-medium text-[var(--star-text)]">
            {tooltip.title}
          </div>
          <div className="flex flex-col gap-1">
            {tooltip.rows.map((row, idx) => (
              <div key={`${row.label}-${idx}`} className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-1.5 text-[var(--star-text-muted)]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full forced-colors:border forced-colors:border-[CanvasText]"
                    style={{ backgroundColor: row.color }}
                  />
                  <span className="truncate">{row.label}</span>
                </span>
                <span className="font-star-mono shrink-0 font-medium text-[var(--star-text)]">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
          {tooltip.note ? (
            <div className="mt-1.5 border-t border-[var(--star-hairline)] pt-1 text-[11px] text-[var(--star-text-faint)]">
              {tooltip.note}
            </div>
          ) : null}
        </div>
      ) : null}
    </OrbitalLayer>
  );
}

/* -------------------------------------------------------------------------- */
/*                          Header, Legend & DataTable                        */
/* -------------------------------------------------------------------------- */

function ChartFrame({
  surface,
  className,
  children,
}: {
  surface?: StarSurfaceStyle;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <figure
      data-surface={surface}
      className={cn(
        "star-surface-panel flex min-w-0 w-full flex-col gap-3 rounded-[var(--star-radius)] p-4 sm:p-5",
        className,
      )}
    >
      {children}
    </figure>
  );
}

function ChartHeader({
  title,
  subtitle,
  showDataTableToggle,
  tableOpen,
  tableId,
  onToggleTable,
}: {
  title?: string;
  subtitle?: string;
  showDataTableToggle?: boolean;
  tableOpen: boolean;
  tableId: string;
  onToggleTable: () => void;
}) {
  if (!title && !subtitle && !showDataTableToggle) return null;

  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0 flex-1">
        {title ? (
          <figcaption className="truncate text-sm font-medium text-[var(--star-text)]">
            {title}
          </figcaption>
        ) : null}
        {subtitle ? (
          <p className="m-0 mt-0.5 text-xs text-[var(--star-text-muted)]">{subtitle}</p>
        ) : null}
      </div>

      {showDataTableToggle ? (
        <button
          type="button"
          aria-expanded={tableOpen}
          aria-controls={tableId}
          onClick={onToggleTable}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-plate)] px-2.5 py-1 text-xs font-medium text-[var(--star-text-muted)] transition-colors",
            "hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            tableOpen && "border-[var(--star-accent)] text-[var(--star-text)]",
            "forced-colors:border-[ButtonText] forced-colors:text-[ButtonText]",
          )}
        >
          <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>数据表</span>
        </button>
      ) : null}
    </div>
  );
}

interface LegendItem {
  id: string;
  label: string;
  color: string;
  active: boolean;
  meta?: string;
}

function ChartLegend({
  items,
  onToggle,
  ariaLabel = "图例序列切换",
  className,
}: {
  items: LegendItem[];
  onToggle: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.active}
          onClick={() => onToggle(item.id)}
          className={cn(
            "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-all",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            item.active
              ? "border-[var(--star-border-strong)] bg-[var(--star-plate)] text-[var(--star-text)] hover:border-[var(--star-accent)]"
              : "border-[var(--star-hairline)] bg-transparent text-[var(--star-text-faint)] opacity-60 hover:opacity-90",
            "forced-colors:border-[ButtonText]",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 shrink-0 rounded-full forced-colors:border forced-colors:border-[CanvasText]",
              !item.active && "opacity-40",
            )}
            style={{ backgroundColor: item.color }}
          />
          <span className={cn("truncate", !item.active && "line-through")}>{item.label}</span>
          {item.meta ? (
            <span className="font-star-mono shrink-0 text-[11px] text-[var(--star-text-muted)]">
              {item.meta}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

function ResetSeriesButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[var(--star-plate)] px-3 py-1.5 text-xs font-medium text-[var(--star-text)] transition-colors",
        "hover:border-[var(--star-accent)] hover:text-[var(--star-spark)]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
        "forced-colors:border-[ButtonText] forced-colors:text-[ButtonText]",
      )}
    >
      显示全部序列
    </button>
  );
}

export function StarChartDataTable({
  caption,
  columns,
  rows,
  rowHeaderLabel = "类别",
  visible = false,
  id,
  className,
}: StarChartDataTableProps) {
  if (!visible) {
    return (
      <table id={id} className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{rowHeaderLabel}</th>
            {columns.map((col, idx) => (
              <th key={`${col}-${idx}`} scope="col">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={`${row.label}-${rIdx}`}>
              <th scope="row">{row.label}</th>
              {row.values.map((val, cIdx) => (
                <td key={`${rIdx}-${cIdx}`}>{val}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <div
      id={id}
      className={cn(
        "mt-1 w-full min-w-0 overflow-x-auto rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-plate)]",
        className,
      )}
    >
      <table className="w-full border-collapse text-left text-xs text-[var(--star-text)]">
        <caption className="border-b border-[var(--star-hairline)] px-3 py-2 text-left font-medium text-[var(--star-text-muted)]">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-[var(--star-hairline)] bg-[var(--star-surface)]">
            <th
              scope="col"
              className="whitespace-nowrap px-3 py-2 font-medium text-[var(--star-text-muted)]"
            >
              {rowHeaderLabel}
            </th>
            {columns.map((col, idx) => (
              <th
                key={`${col}-${idx}`}
                scope="col"
                className="whitespace-nowrap px-3 py-2 text-right font-medium text-[var(--star-text-muted)]"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rIdx) => (
            <tr
              key={`${row.label}-${rIdx}`}
              className="border-b border-[var(--star-hairline)] last:border-b-0 hover:bg-[var(--star-surface)]"
            >
              <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium text-[var(--star-text)]">
                <span className="inline-flex items-center gap-2">
                  {row.color ? (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full forced-colors:border forced-colors:border-[CanvasText]"
                      style={{ backgroundColor: row.color }}
                    />
                  ) : null}
                  <span>{row.label}</span>
                </span>
              </th>
              {row.values.map((val, cIdx) => (
                <td
                  key={`${rIdx}-${cIdx}`}
                  className="font-star-mono whitespace-nowrap px-3 py-2 text-right text-[var(--star-text)]"
                >
                  {val}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               1. StarBarChart                              */
/* -------------------------------------------------------------------------- */

export function StarBarChart({
  categories,
  series,
  stacked = false,
  height = 260,
  title,
  subtitle,
  ariaLabel,
  valueFormatter = defaultValueFormatter,
  yTickCount = 4,
  showGrid = true,
  showLegend = true,
  showValues = false,
  showDataTableToggle = false,
  surface,
  className,
}: StarBarChartProps) {
  const { isReduced } = useStarMotion();
  const { containerRef, width } = useContainerWidth(DEFAULT_FALLBACK_WIDTH);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const rawId = useId();
  const uid = sanitizeId(rawId);
  const tableId = `${uid}-bar-table`;

  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [tableOpen, setTableOpen] = useState(false);
  const [activeBarKey, setActiveBarKey] = useState<string | null>(null);
  const { tooltip, tooltipId, floating, showTooltip, hideTooltip } = useChartTooltip();

  const coloredSeries = useMemo(
    () =>
      series.map((s, idx) => ({
        ...s,
        color: getSeriesColor(idx, s.color),
      })),
    [series],
  );

  const visibleSeries = useMemo(
    () => coloredSeries.filter((s) => !hiddenIds.has(s.id)),
    [coloredSeries, hiddenIds],
  );

  const toggleSeries = useCallback((id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setActiveBarKey(null);
    hideTooltip();
  }, [hideTooltip]);

  const resetSeries = useCallback(() => {
    setHiddenIds(new Set());
  }, []);

  const domain = useMemo(() => {
    if (visibleSeries.length === 0 || categories.length === 0) {
      return computeNiceDomain(0, 10, yTickCount);
    }
    let minVal = 0;
    let maxVal = 0;

    if (stacked) {
      for (let c = 0; c < categories.length; c += 1) {
        let posSum = 0;
        let negSum = 0;
        for (const s of visibleSeries) {
          const v = safeNumber(s.data[c]);
          if (v >= 0) posSum += v;
          else negSum += v;
        }
        if (posSum > maxVal) maxVal = posSum;
        if (negSum < minVal) minVal = negSum;
      }
    } else {
      for (const s of visibleSeries) {
        for (let c = 0; c < categories.length; c += 1) {
          const v = safeNumber(s.data[c]);
          if (v > maxVal) maxVal = v;
          if (v < minVal) minVal = v;
        }
      }
    }

    return computeNiceDomain(minVal, maxVal, yTickCount);
  }, [categories.length, stacked, visibleSeries, yTickCount]);

  const isCompact = width < 380;
  const padLeft = isCompact ? 38 : 48;
  const padRight = isCompact ? 10 : 16;
  const padTop = showValues ? 28 : 16;
  const padBottom = 34;
  const chartW = Math.max(120, width);
  const chartH = Math.max(180, height);
  const innerW = Math.max(40, chartW - padLeft - padRight);
  const innerH = Math.max(40, chartH - padTop - padBottom);

  const yScale = useCallback(
    (val: number) => {
      const ratio = (val - domain.min) / (domain.max - domain.min);
      return padTop + innerH - ratio * innerH;
    },
    [domain.max, domain.min, innerH, padTop],
  );

  const baselineY = yScale(0);
  const catCount = Math.max(1, categories.length);
  const slotW = innerW / catCount;
  const xLabelStep = Math.max(1, Math.ceil((catCount * (isCompact ? 46 : 56)) / innerW));

  const resolvedAriaLabel =
    ariaLabel ?? `${title ?? "柱状图"}，${categories.length} 个类别，${visibleSeries.length} 条可见序列`;

  const tableRows = useMemo(
    () =>
      categories.map((cat, cIdx) => ({
        label: cat,
        values: coloredSeries.map((s) => valueFormatter(safeNumber(s.data[cIdx]))),
      })),
    [categories, coloredSeries, valueFormatter],
  );

  const noData = categories.length === 0 || coloredSeries.length === 0;
  const allHidden = !noData && visibleSeries.length === 0;

  return (
    <ChartFrame surface={surface} className={className}>
      <ChartHeader
        title={title}
        subtitle={subtitle}
        showDataTableToggle={showDataTableToggle}
        tableOpen={tableOpen}
        tableId={tableId}
        onToggleTable={() => setTableOpen((prev) => !prev)}
      />

      {showLegend && coloredSeries.length > 0 ? (
        <ChartLegend
          items={coloredSeries.map((s) => ({
            id: s.id,
            label: s.label,
            color: s.color,
            active: !hiddenIds.has(s.id),
          }))}
          onToggle={toggleSeries}
        />
      ) : null}

      <div ref={containerRef} className="relative min-w-0 w-full">
        {noData ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="暂无柱状图数据"
            description="请提供至少一个类别与一条数据序列。"
          />
        ) : allHidden ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="未选择数据序列"
            description="点击上方图例可重新显示对应柱状序列。"
            action={<ResetSeriesButton onClick={resetSeries} />}
          />
        ) : (
          <svg
            ref={svgRef}
            role="img"
            aria-label={resolvedAriaLabel}
            viewBox={`0 0 ${chartW} ${chartH}`}
            width="100%"
            height={chartH}
            onPointerLeave={() => {
              setActiveBarKey(null);
              hideTooltip();
            }}
            className="block h-auto w-full select-none overflow-visible"
          >
            <title>{resolvedAriaLabel}</title>
            <defs>
              {visibleSeries.map((s) => (
                <linearGradient
                  key={s.id}
                  id={`${uid}-bar-${sanitizeId(s.id)}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={s.color} stopOpacity="0.92" />
                  <stop offset="100%" stopColor={s.color} stopOpacity="0.34" />
                </linearGradient>
              ))}
            </defs>

            {/* Gridlines & Y axis ticks */}
            {domain.ticks.map((tick) => {
              const y = yScale(tick);
              const isZero = Math.abs(tick) < 1e-9;
              return (
                <g key={tick}>
                  {showGrid ? (
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartW - padRight}
                      y2={y}
                      stroke={isZero ? "var(--star-hairline-strong)" : "var(--star-hairline)"}
                      strokeWidth={isZero ? 1.2 : 1}
                      strokeDasharray={isZero ? undefined : "3 4"}
                      className="forced-colors:stroke-[GrayText]"
                    />
                  ) : null}
                  <text
                    x={padLeft - 8}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="central"
                    fill="var(--star-text-faint)"
                    fontSize={11}
                    className="font-star-mono forced-colors:fill-[CanvasText]"
                  >
                    {formatAxisTick(tick)}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {categories.map((cat, cIdx) => {
              const groupX = padLeft + cIdx * slotW;
              const groupPad = Math.max(4, slotW * 0.16);
              const usableW = Math.max(6, slotW - groupPad * 2);

              if (stacked) {
                const barW = clamp(usableW, 6, 52);
                const barX = groupX + (slotW - barW) / 2;

                let posAcc = 0;
                let negAcc = 0;

                const positiveSeriesIds = visibleSeries
                  .filter((s) => safeNumber(s.data[cIdx]) > 0)
                  .map((s) => s.id);
                const topPosId = positiveSeriesIds[positiveSeriesIds.length - 1] ?? null;

                const negativeSeriesIds = visibleSeries
                  .filter((s) => safeNumber(s.data[cIdx]) < 0)
                  .map((s) => s.id);
                const bottomNegId = negativeSeriesIds[negativeSeriesIds.length - 1] ?? null;

                const stackRows = visibleSeries.map((s) => ({
                  label: s.label,
                  value: valueFormatter(safeNumber(s.data[cIdx])),
                  color: s.color,
                }));

                return (
                  <g key={`${cat}-${cIdx}`}>
                    {visibleSeries.map((s) => {
                      const val = safeNumber(s.data[cIdx]);
                      if (val === 0) return null;

                      const isPos = val > 0;
                      const startVal = isPos ? posAcc : negAcc;
                      const endVal = startVal + val;
                      if (isPos) posAcc = endVal;
                      else negAcc = endVal;

                      const y1 = yScale(startVal);
                      const y2 = yScale(endVal);
                      const rectY = Math.min(y1, y2);
                      const rectH = Math.max(1.5, Math.abs(y2 - y1));
                      const barKey = `${cIdx}-${s.id}`;
                      const isActive = activeBarKey === barKey;
                      const isTopCap = isPos && s.id === topPosId;
                      const isBottomCap = !isPos && s.id === bottomNegId;
                      const radius = isTopCap || isBottomCap ? Math.min(4, barW / 3, rectH / 2) : 0;
                      const anchorX = barX + barW / 2;
                      const anchorY = isPos ? rectY : rectY + rectH;
                      const ariaText = `${cat} · ${s.label}: ${valueFormatter(val)}`;

                      const activate = () => {
                        setActiveBarKey(barKey);
                        showTooltip(
                          {
                            key: barKey,
                            title: cat,
                            rows: stackRows,
                            note: `合计 ${valueFormatter(posAcc + negAcc)}`,
                          },
                          rectFromSvgCoords(svgRef.current, anchorX, anchorY, chartW, chartH),
                        );
                      };

                      return (
                        <g
                          key={barKey}
                          tabIndex={0}
                          role="graphics-symbol"
                          aria-label={ariaText}
                          aria-describedby={isActive ? tooltipId : undefined}
                          onPointerEnter={activate}
                          onFocus={activate}
                          onBlur={() => {
                            setActiveBarKey((curr) => (curr === barKey ? null : curr));
                            hideTooltip();
                          }}
                          className="cursor-pointer outline-none focus-visible:outline-none"
                          style={{
                            opacity: activeBarKey && !isActive ? 0.68 : 1,
                            transition: isReduced ? "none" : "opacity 180ms var(--star-ease)",
                          }}
                        >
                          <rect
                            x={barX}
                            y={rectY}
                            width={barW}
                            height={rectH}
                            rx={radius}
                            fill={`url(#${uid}-bar-${sanitizeId(s.id)})`}
                            stroke={isActive ? "var(--star-spark)" : "var(--star-plate)"}
                            strokeWidth={isActive ? 1.5 : 0.8}
                            className="forced-colors:fill-[Highlight] forced-colors:stroke-[CanvasText]"
                            style={{
                              transition: isReduced ? "none" : "all 240ms var(--star-ease)",
                              filter: isActive ? `drop-shadow(0 0 8px ${s.color})` : undefined,
                            }}
                          />
                          {isTopCap ? (
                            <g className="pointer-events-none">
                              <line
                                x1={barX + radius * 0.5}
                                y1={rectY + 0.75}
                                x2={barX + barW - radius * 0.5}
                                y2={rectY + 0.75}
                                stroke="var(--star-spark)"
                                strokeWidth={isActive ? 2.6 : 2}
                                strokeLinecap="round"
                                opacity={isActive ? 1 : 0.82}
                                className="forced-colors:stroke-[CanvasText]"
                                style={{
                                  filter: `drop-shadow(0 0 ${isActive ? 7 : 4}px ${s.color})`,
                                }}
                              />
                              {isActive ? (
                                <g className="forced-colors:hidden">
                                  <rect
                                    x={barX}
                                    y={rectY}
                                    width={barW}
                                    height={Math.min(10, rectH)}
                                    rx={radius}
                                    fill="var(--star-spark)"
                                    opacity={0.28}
                                  />
                                  <circle
                                    cx={anchorX}
                                    cy={rectY}
                                    r={2.8}
                                    fill="var(--star-spark)"
                                    style={{ filter: `drop-shadow(0 0 6px ${s.color})` }}
                                  />
                                  <line
                                    x1={anchorX - 6}
                                    y1={rectY}
                                    x2={anchorX + 6}
                                    y2={rectY}
                                    stroke="var(--star-spark)"
                                    strokeWidth={0.9}
                                    opacity={0.8}
                                  />
                                  <line
                                    x1={anchorX}
                                    y1={rectY - 5}
                                    x2={anchorX}
                                    y2={rectY + 4}
                                    stroke="var(--star-spark)"
                                    strokeWidth={0.9}
                                    opacity={0.8}
                                  />
                                </g>
                              ) : null}
                            </g>
                          ) : null}
                          {showValues && rectH >= 18 ? (
                            <text
                              x={barX + barW / 2}
                              y={rectY + rectH / 2}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="var(--star-text)"
                              fontSize={10}
                              className="font-star-mono pointer-events-none forced-colors:fill-[Canvas]"
                            >
                              {formatAxisTick(val)}
                            </text>
                          ) : null}
                        </g>
                      );
                    })}

                    {showValues && posAcc > 0 ? (
                      <text
                        x={barX + barW / 2}
                        y={yScale(posAcc) - 6}
                        textAnchor="middle"
                        fill="var(--star-text-muted)"
                        fontSize={10.5}
                        className="font-star-mono pointer-events-none forced-colors:fill-[CanvasText]"
                      >
                        {formatAxisTick(posAcc)}
                      </text>
                    ) : null}
                  </g>
                );
              }

              // Grouped bars
              const sCount = Math.max(1, visibleSeries.length);
              const gap = sCount > 1 ? 3 : 0;
              const barW = clamp((usableW - gap * (sCount - 1)) / sCount, 4, 40);
              const totalGroupW = barW * sCount + gap * (sCount - 1);
              const groupStartX = groupX + (slotW - totalGroupW) / 2;

              return (
                <g key={`${cat}-${cIdx}`}>
                  {visibleSeries.map((s, sIdx) => {
                    const val = safeNumber(s.data[cIdx]);
                    const barX = groupStartX + sIdx * (barW + gap);
                    const yVal = yScale(val);
                    const rectY = Math.min(yVal, baselineY);
                    const rectH = Math.max(1.5, Math.abs(baselineY - yVal));
                    const radius = Math.min(4, barW / 2.5, rectH / 2);
                    const barKey = `${cIdx}-${s.id}`;
                    const isActive = activeBarKey === barKey;
                    const anchorX = barX + barW / 2;
                    const anchorY = val >= 0 ? rectY : rectY + rectH;
                    const ariaText = `${cat} · ${s.label}: ${valueFormatter(val)}`;

                    const activate = () => {
                      setActiveBarKey(barKey);
                      showTooltip(
                        {
                          key: barKey,
                          title: cat,
                          rows: [
                            {
                              label: s.label,
                              value: valueFormatter(val),
                              color: s.color,
                            },
                          ],
                        },
                        rectFromSvgCoords(svgRef.current, anchorX, anchorY, chartW, chartH),
                      );
                    };

                    return (
                      <g
                        key={barKey}
                        tabIndex={0}
                        role="graphics-symbol"
                        aria-label={ariaText}
                        aria-describedby={isActive ? tooltipId : undefined}
                        onPointerEnter={activate}
                        onFocus={activate}
                        onBlur={() => {
                          setActiveBarKey((curr) => (curr === barKey ? null : curr));
                          hideTooltip();
                        }}
                        className="cursor-pointer outline-none focus-visible:outline-none"
                        style={{
                          opacity: activeBarKey && !isActive ? 0.65 : 1,
                          transition: isReduced ? "none" : "opacity 180ms var(--star-ease)",
                        }}
                      >
                        <rect
                          x={barX}
                          y={rectY}
                          width={barW}
                          height={rectH}
                          rx={radius}
                          fill={`url(#${uid}-bar-${sanitizeId(s.id)})`}
                          stroke={isActive ? "var(--star-spark)" : "transparent"}
                          strokeWidth={isActive ? 1.5 : 0}
                          className="forced-colors:fill-[Highlight] forced-colors:stroke-[CanvasText]"
                          style={{
                            transition: isReduced ? "none" : "all 240ms var(--star-ease)",
                            filter: isActive ? `drop-shadow(0 0 8px ${s.color})` : undefined,
                          }}
                        />
                        {/* Spectral emission crown highlight + zenith spark */}
                        {val >= 0 && barW >= 5 ? (
                          <g className="pointer-events-none">
                            <line
                              x1={barX + radius * 0.45}
                              y1={rectY + 0.75}
                              x2={barX + barW - radius * 0.45}
                              y2={rectY + 0.75}
                              stroke="var(--star-spark)"
                              strokeWidth={isActive ? 2.5 : 1.8}
                              strokeLinecap="round"
                              opacity={isActive ? 1 : 0.85}
                              className="forced-colors:stroke-[CanvasText]"
                              style={{
                                filter: `drop-shadow(0 0 ${isActive ? 7 : 3}px ${s.color})`,
                              }}
                            />
                            {isActive ? (
                              <g className="forced-colors:hidden">
                                <rect
                                  x={barX}
                                  y={rectY}
                                  width={barW}
                                  height={Math.min(12, rectH)}
                                  rx={radius}
                                  fill="var(--star-spark)"
                                  opacity={0.26}
                                />
                                <circle
                                  cx={anchorX}
                                  cy={rectY}
                                  r={2.8}
                                  fill="var(--star-spark)"
                                  style={{ filter: `drop-shadow(0 0 6px ${s.color})` }}
                                />
                                <line
                                  x1={anchorX - 6}
                                  y1={rectY}
                                  x2={anchorX + 6}
                                  y2={rectY}
                                  stroke="var(--star-spark)"
                                  strokeWidth={0.9}
                                  opacity={0.82}
                                />
                                <line
                                  x1={anchorX}
                                  y1={rectY - 5}
                                  x2={anchorX}
                                  y2={rectY + 4}
                                  stroke="var(--star-spark)"
                                  strokeWidth={0.9}
                                  opacity={0.82}
                                />
                              </g>
                            ) : null}
                          </g>
                        ) : null}
                        {showValues ? (
                          <text
                            x={barX + barW / 2}
                            y={val >= 0 ? rectY - 6 : rectY + rectH + 12}
                            textAnchor="middle"
                            fill="var(--star-text-muted)"
                            fontSize={10}
                            className="font-star-mono pointer-events-none forced-colors:fill-[CanvasText]"
                          >
                            {formatAxisTick(val)}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* X axis labels */}
            {categories.map((cat, cIdx) => {
              if (cIdx % xLabelStep !== 0 && cIdx !== categories.length - 1) return null;
              const x = padLeft + cIdx * slotW + slotW / 2;
              return (
                <text
                  key={`${cat}-label-${cIdx}`}
                  x={x}
                  y={chartH - 12}
                  textAnchor="middle"
                  fill="var(--star-text-muted)"
                  fontSize={11}
                  className="forced-colors:fill-[CanvasText]"
                >
                  {cat}
                </text>
              );
            })}
          </svg>
        )}
      </div>

      <ChartTooltipLayer tooltip={tooltip} tooltipId={tooltipId} floating={floating} />

      <StarChartDataTable
        id={tableId}
        caption={title ?? "柱状图数据表"}
        columns={coloredSeries.map((s) => s.label)}
        rows={tableRows}
        visible={tableOpen}
      />
    </ChartFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*                               2. StarLineChart                             */
/* -------------------------------------------------------------------------- */

interface Point2D {
  x: number;
  y: number;
}

/**
 * Fritsch–Carlson monotone cubic Hermite spline path builder.
 * Prevents unnatural overshoots while keeping smooth star-trail curves.
 */
function buildSmoothLinePath(points: Point2D[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
  }

  const n = points.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const slopes: number[] = [];

  for (let i = 0; i < n - 1; i += 1) {
    const dxi = points[i + 1].x - points[i].x;
    const dyi = points[i + 1].y - points[i].y;
    dx.push(dxi);
    dy.push(dyi);
    slopes.push(dxi === 0 ? 0 : dyi / dxi);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i += 1) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (Math.abs(slopes[i]) < 1e-12) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = tangents[i] / slopes[i];
    const b = tangents[i + 1] / slopes[i];
    const h = Math.hypot(a, b);
    if (h > 3) {
      const t = 3 / h;
      tangents[i] = t * a * slopes[i];
      tangents[i + 1] = t * b * slopes[i];
    }
  }

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const seg = dx[i] / 3;
    const cp1x = points[i].x + seg;
    const cp1y = points[i].y + tangents[i] * seg;
    const cp2x = points[i + 1].x - seg;
    const cp2y = points[i + 1].y - tangents[i + 1] * seg;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${points[i + 1].x.toFixed(2)} ${points[i + 1].y.toFixed(2)}`;
  }
  return d;
}

function buildLinearPath(points: Point2D[]): string {
  if (points.length === 0) return "";
  return points
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(" ");
}

export function StarLineChart({
  categories,
  series,
  smooth = true,
  area = false,
  showDots = true,
  transitMarkers,
  height = 260,
  title,
  subtitle,
  ariaLabel,
  valueFormatter = defaultValueFormatter,
  yTickCount = 4,
  showGrid = true,
  showLegend = true,
  showDataTableToggle = false,
  surface,
  className,
}: StarLineChartProps) {
  const { isReduced } = useStarMotion();
  const { containerRef, width } = useContainerWidth(DEFAULT_FALLBACK_WIDTH);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const bandRefs = useRef<Array<SVGRectElement | null>>([]);
  const rawId = useId();
  const uid = sanitizeId(rawId);
  const tableId = `${uid}-line-table`;

  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [tableOpen, setTableOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const { tooltip, tooltipId, floating, showTooltip, hideTooltip } = useChartTooltip();

  const coloredSeries = useMemo(
    () =>
      series.map((s, idx) => ({
        ...s,
        color: getSeriesColor(idx, s.color),
      })),
    [series],
  );

  const visibleSeries = useMemo(
    () => coloredSeries.filter((s) => !hiddenIds.has(s.id)),
    [coloredSeries, hiddenIds],
  );

  const toggleSeries = useCallback((id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setActiveIndex(null);
    hideTooltip();
  }, [hideTooltip]);

  const resetSeries = useCallback(() => {
    setHiddenIds(new Set());
  }, []);

  const domain = useMemo(() => {
    if (visibleSeries.length === 0 || categories.length === 0) {
      return computeNiceDomain(0, 10, yTickCount);
    }
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const s of visibleSeries) {
      for (let c = 0; c < categories.length; c += 1) {
        const v = safeNumber(s.data[c]);
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    }
    return computeNiceDomain(minVal, maxVal, yTickCount);
  }, [categories.length, visibleSeries, yTickCount]);

  const isCompact = width < 380;
  const padLeft = isCompact ? 38 : 48;
  const padRight = isCompact ? 14 : 20;
  const padTop = 18;
  const padBottom = 34;
  const chartW = Math.max(120, width);
  const chartH = Math.max(180, height);
  const innerW = Math.max(40, chartW - padLeft - padRight);
  const innerH = Math.max(40, chartH - padTop - padBottom);

  const xScale = useCallback(
    (idx: number) => {
      if (categories.length <= 1) return padLeft + innerW / 2;
      return padLeft + (idx / (categories.length - 1)) * innerW;
    },
    [categories.length, innerW, padLeft],
  );

  const yScale = useCallback(
    (val: number) => {
      const ratio = (val - domain.min) / (domain.max - domain.min);
      return padTop + innerH - ratio * innerH;
    },
    [domain.max, domain.min, innerH, padTop],
  );

  const baselineY = yScale(Math.max(domain.min, 0));
  const xLabelStep = Math.max(1, Math.ceil((categories.length * (isCompact ? 46 : 56)) / innerW));

  const seriesGeometry = useMemo(() => {
    return visibleSeries.map((s) => {
      const pts: Point2D[] = categories.map((_, idx) => ({
        x: xScale(idx),
        y: yScale(safeNumber(s.data[idx])),
      }));
      const linePath = smooth ? buildSmoothLinePath(pts) : buildLinearPath(pts);
      const areaPath =
        pts.length > 0
          ? `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${pts[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
          : "";
      return {
        ...s,
        pts,
        linePath,
        areaPath,
      };
    });
  }, [baselineY, categories, smooth, visibleSeries, xScale, yScale]);

  const activateIndex = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= categories.length) return;
      setActiveIndex(idx);
      const anchorX = xScale(idx);
      let topY = chartH;
      const rows: ChartTooltipRow[] = visibleSeries.map((s) => {
        const val = safeNumber(s.data[idx]);
        const py = yScale(val);
        if (py < topY) topY = py;
        return {
          label: s.label,
          value: valueFormatter(val),
          color: s.color,
        };
      });
      const anchorY = Number.isFinite(topY) && topY < chartH ? topY : padTop + innerH / 2;
      showTooltip(
        {
          key: `line-${idx}`,
          title: categories[idx],
          rows,
        },
        rectFromSvgCoords(svgRef.current, anchorX, anchorY, chartW, chartH),
      );
    },
    [categories, chartH, chartW, innerH, padTop, showTooltip, valueFormatter, visibleSeries, xScale, yScale],
  );

  const resolvedAriaLabel =
    ariaLabel ?? `${title ?? "折线图"}，${categories.length} 个节点，${visibleSeries.length} 条可见序列`;

  const tableRows = useMemo(
    () =>
      categories.map((cat, cIdx) => ({
        label: cat,
        values: coloredSeries.map((s) => valueFormatter(safeNumber(s.data[cIdx]))),
      })),
    [categories, coloredSeries, valueFormatter],
  );

  const noData = categories.length === 0 || coloredSeries.length === 0;
  const allHidden = !noData && visibleSeries.length === 0;

  return (
    <ChartFrame surface={surface} className={className}>
      <ChartHeader
        title={title}
        subtitle={subtitle}
        showDataTableToggle={showDataTableToggle}
        tableOpen={tableOpen}
        tableId={tableId}
        onToggleTable={() => setTableOpen((prev) => !prev)}
      />

      {showLegend && coloredSeries.length > 0 ? (
        <ChartLegend
          items={coloredSeries.map((s) => ({
            id: s.id,
            label: s.label,
            color: s.color,
            active: !hiddenIds.has(s.id),
          }))}
          onToggle={toggleSeries}
        />
      ) : null}

      <div ref={containerRef} className="relative min-w-0 w-full">
        {noData ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="暂无折线图数据"
            description="请提供至少一个时间/类别节点与一条序列。"
          />
        ) : allHidden ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="未选择数据序列"
            description="点击上方图例可重新显示对应折线序列。"
            action={<ResetSeriesButton onClick={resetSeries} />}
          />
        ) : (
          <svg
            ref={svgRef}
            role="img"
            aria-label={resolvedAriaLabel}
            viewBox={`0 0 ${chartW} ${chartH}`}
            width="100%"
            height={chartH}
            onPointerLeave={() => {
              setActiveIndex(null);
              hideTooltip();
            }}
            className="block h-auto w-full select-none overflow-visible"
          >
            <title>{resolvedAriaLabel}</title>
            <defs>
              {visibleSeries.map((s) => (
                <linearGradient
                  key={s.id}
                  id={`${uid}-area-${sanitizeId(s.id)}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={s.color} stopOpacity="0.30" />
                  <stop offset="65%" stopColor={s.color} stopOpacity="0.06" />
                  <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>

            {/* Horizontal gridlines & Y ticks */}
            {domain.ticks.map((tick) => {
              const y = yScale(tick);
              const isZero = Math.abs(tick) < 1e-9;
              return (
                <g key={tick}>
                  {showGrid ? (
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartW - padRight}
                      y2={y}
                      stroke={isZero ? "var(--star-hairline-strong)" : "var(--star-hairline)"}
                      strokeWidth={isZero ? 1.2 : 1}
                      strokeDasharray={isZero ? undefined : "3 4"}
                      className="forced-colors:stroke-[GrayText]"
                    />
                  ) : null}
                  <text
                    x={padLeft - 8}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="central"
                    fill="var(--star-text-faint)"
                    fontSize={11}
                    className="font-star-mono forced-colors:fill-[CanvasText]"
                  >
                    {formatAxisTick(tick)}
                  </text>
                </g>
              );
            })}

            {/* Nebula area fills */}
            {area
              ? seriesGeometry.map((s) => (
                  <path
                    key={`${s.id}-area`}
                    d={s.areaPath}
                    fill={`url(#${uid}-area-${sanitizeId(s.id)})`}
                    className="pointer-events-none forced-colors:hidden"
                    style={{
                      transition: isReduced ? "none" : "opacity 220ms var(--star-ease)",
                    }}
                  />
                ))
              : null}

            {/* Ephemeris transit markers */}
            {transitMarkers?.map((marker, mIdx) => {
              if (
                marker.categoryIndex < 0 ||
                marker.categoryIndex >= categories.length
              ) {
                return null;
              }
              const mx = xScale(marker.categoryIndex);
              const toneColor =
                marker.tone === "danger"
                  ? "var(--star-danger)"
                  : marker.tone === "warning"
                    ? "var(--star-warning)"
                    : "var(--star-accent)";
              const nearRight = mx > chartW - padRight - 56;
              return (
                <g
                  key={`transit-${marker.categoryIndex}-${mIdx}`}
                  data-transit-marker="true"
                  aria-hidden="true"
                  className="pointer-events-none forced-colors:hidden"
                >
                  <line
                    x1={mx}
                    y1={padTop}
                    x2={mx}
                    y2={padTop + innerH}
                    stroke={toneColor}
                    strokeWidth={1.15}
                    strokeDasharray="4 3"
                    opacity={0.72}
                  />
                  <polygon
                    points={`${mx},${padTop - 3.5} ${mx + 3.5},${padTop} ${mx},${padTop + 3.5} ${mx - 3.5},${padTop}`}
                    fill={toneColor}
                  />
                  <text
                    x={nearRight ? mx - 6 : mx + 6}
                    y={padTop + 4}
                    textAnchor={nearRight ? "end" : "start"}
                    dominantBaseline="hanging"
                    fill={toneColor}
                    fontSize={9.5}
                    className="font-star-mono"
                    opacity={0.92}
                  >
                    {marker.label}
                  </text>
                </g>
              );
            })}

            {/* Interactive crosshair line */}
            {activeIndex !== null ? (
              <line
                x1={xScale(activeIndex)}
                y1={padTop}
                x2={xScale(activeIndex)}
                y2={padTop + innerH}
                stroke="var(--star-accent)"
                strokeWidth={1}
                strokeDasharray="3 3"
                opacity={0.75}
                className="pointer-events-none forced-colors:stroke-[Highlight]"
              />
            ) : null}

            {/* Series lines */}
            {seriesGeometry.map((s) => (
              <motion.path
                key={s.id}
                d={s.linePath}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={isReduced ? false : { pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: isReduced ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none forced-colors:stroke-[CanvasText]"
                style={{
                  filter: `drop-shadow(0 0 5px color-mix(in oklab, ${s.color} 55%, transparent))`,
                }}
              />
            ))}

            {/* Persistent dots & finder-scope focus reticles */}
            {seriesGeometry.map((s) =>
              s.pts.map((pt, idx) => {
                const isActive = activeIndex === idx;
                if (!showDots && !isActive) return null;
                return (
                  <g key={`${s.id}-dot-${idx}`} className="pointer-events-none">
                    {isActive ? (
                      <g className="forced-colors:hidden" aria-hidden="true">
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={9}
                          fill={s.color}
                          opacity={0.18}
                        />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={10.5}
                          fill="none"
                          stroke={s.color}
                          strokeWidth={1}
                          strokeDasharray="3 2.5"
                          opacity={0.85}
                        />
                        <g stroke={s.color} strokeWidth={1} strokeLinecap="round" opacity={0.9}>
                          <line x1={pt.x} y1={pt.y - 13} x2={pt.x} y2={pt.y - 7} />
                          <line x1={pt.x} y1={pt.y + 7} x2={pt.x} y2={pt.y + 13} />
                          <line x1={pt.x - 13} y1={pt.y} x2={pt.x - 7} y2={pt.y} />
                          <line x1={pt.x + 7} y1={pt.y} x2={pt.x + 13} y2={pt.y} />
                        </g>
                      </g>
                    ) : null}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 4.5 : 2.6}
                      fill={isActive ? "var(--star-spark)" : "var(--star-plate)"}
                      stroke={s.color}
                      strokeWidth={isActive ? 2.2 : 1.7}
                      className="forced-colors:fill-[Highlight] forced-colors:stroke-[CanvasText]"
                      style={{
                        filter: isActive ? `drop-shadow(0 0 6px ${s.color})` : undefined,
                        transition: isReduced ? "none" : "r 140ms var(--star-ease)",
                      }}
                    />
                  </g>
                );
              }),
            )}

            {/* Keyboard & pointer hit bands (ArrowLeft/ArrowRight scrub) */}
            {categories.map((cat, idx) => {
              const stepW = categories.length > 1 ? innerW / (categories.length - 1) : innerW;
              const hitX =
                categories.length > 1 ? Math.max(padLeft, xScale(idx) - stepW / 2) : padLeft;
              const hitW =
                categories.length > 1
                  ? Math.min(chartW - padRight - hitX, stepW)
                  : innerW;
              const summary = visibleSeries
                .map((s) => `${s.label} ${valueFormatter(safeNumber(s.data[idx]))}`)
                .join("，");

              return (
                <rect
                  key={`band-${idx}`}
                  ref={(node) => {
                    bandRefs.current[idx] = node;
                  }}
                  x={hitX}
                  y={padTop}
                  width={Math.max(4, hitW)}
                  height={innerH}
                  fill="transparent"
                  tabIndex={0}
                  role="graphics-symbol"
                  aria-label={`${cat}: ${summary}`}
                  aria-describedby={activeIndex === idx ? tooltipId : undefined}
                  onPointerEnter={() => activateIndex(idx)}
                  onFocus={() => activateIndex(idx)}
                  onBlur={() => {
                    setActiveIndex((curr) => (curr === idx ? null : curr));
                    hideTooltip();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" && idx < categories.length - 1) {
                      e.preventDefault();
                      bandRefs.current[idx + 1]?.focus();
                    } else if (e.key === "ArrowLeft" && idx > 0) {
                      e.preventDefault();
                      bandRefs.current[idx - 1]?.focus();
                    }
                  }}
                  className="cursor-crosshair outline-none focus-visible:outline-none"
                />
              );
            })}

            {/* X axis labels */}
            {categories.map((cat, idx) => {
              if (idx % xLabelStep !== 0 && idx !== categories.length - 1) return null;
              return (
                <text
                  key={`${cat}-x-${idx}`}
                  x={xScale(idx)}
                  y={chartH - 12}
                  textAnchor="middle"
                  fill={activeIndex === idx ? "var(--star-text)" : "var(--star-text-muted)"}
                  fontSize={11}
                  className="forced-colors:fill-[CanvasText]"
                >
                  {cat}
                </text>
              );
            })}
          </svg>
        )}
      </div>

      <ChartTooltipLayer tooltip={tooltip} tooltipId={tooltipId} floating={floating} />

      <StarChartDataTable
        id={tableId}
        caption={title ?? "折线图数据表"}
        columns={coloredSeries.map((s) => s.label)}
        rows={tableRows}
        visible={tableOpen}
      />
    </ChartFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*                              3. StarDonutChart                             */
/* -------------------------------------------------------------------------- */

function polarToCartesian(cx: number, cy: number, radius: number, angleRad: number): Point2D {
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

function buildArcPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const sweep = endAngle - startAngle;
  if (sweep >= Math.PI * 2 - 1e-4) {
    // Full circle using two 180° arcs to prevent SVG collapse
    const midAngle = startAngle + Math.PI;
    const o1 = polarToCartesian(cx, cy, outerR, startAngle);
    const o2 = polarToCartesian(cx, cy, outerR, midAngle);
    if (innerR <= 0) {
      return [
        `M ${o1.x.toFixed(2)} ${o1.y.toFixed(2)}`,
        `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 1 1 ${o2.x.toFixed(2)} ${o2.y.toFixed(2)}`,
        `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 1 1 ${o1.x.toFixed(2)} ${o1.y.toFixed(2)}`,
        "Z",
      ].join(" ");
    }
    const i1 = polarToCartesian(cx, cy, innerR, startAngle);
    const i2 = polarToCartesian(cx, cy, innerR, midAngle);
    return [
      `M ${o1.x.toFixed(2)} ${o1.y.toFixed(2)}`,
      `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 1 1 ${o2.x.toFixed(2)} ${o2.y.toFixed(2)}`,
      `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 1 1 ${o1.x.toFixed(2)} ${o1.y.toFixed(2)}`,
      `M ${i1.x.toFixed(2)} ${i1.y.toFixed(2)}`,
      `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 1 0 ${i2.x.toFixed(2)} ${i2.y.toFixed(2)}`,
      `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 1 0 ${i1.x.toFixed(2)} ${i1.y.toFixed(2)}`,
      "Z",
    ].join(" ");
  }

  const largeArc = sweep > Math.PI ? 1 : 0;
  const oStart = polarToCartesian(cx, cy, outerR, startAngle);
  const oEnd = polarToCartesian(cx, cy, outerR, endAngle);

  if (innerR <= 0) {
    return [
      `M ${cx.toFixed(2)} ${cy.toFixed(2)}`,
      `L ${oStart.x.toFixed(2)} ${oStart.y.toFixed(2)}`,
      `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 ${largeArc} 1 ${oEnd.x.toFixed(2)} ${oEnd.y.toFixed(2)}`,
      "Z",
    ].join(" ");
  }

  const iStart = polarToCartesian(cx, cy, innerR, endAngle);
  const iEnd = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${oStart.x.toFixed(2)} ${oStart.y.toFixed(2)}`,
    `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 ${largeArc} 1 ${oEnd.x.toFixed(2)} ${oEnd.y.toFixed(2)}`,
    `L ${iStart.x.toFixed(2)} ${iStart.y.toFixed(2)}`,
    `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 ${largeArc} 0 ${iEnd.x.toFixed(2)} ${iEnd.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function StarDonutChart({
  data,
  innerRadiusRatio = 0.62,
  centerLabel,
  centerValue,
  size = 240,
  title,
  subtitle,
  ariaLabel,
  valueFormatter = defaultValueFormatter,
  showLegend = true,
  showCoronaTicks = true,
  showDataTableToggle = false,
  surface,
  className,
}: StarDonutChartProps) {
  const { isReduced } = useStarMotion();
  const { containerRef, width } = useContainerWidth(DEFAULT_FALLBACK_WIDTH);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const rawId = useId();
  const uid = sanitizeId(rawId);
  const tableId = `${uid}-donut-table`;

  const [hiddenLabels, setHiddenLabels] = useState<Set<string>>(() => new Set());
  const [tableOpen, setTableOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const { tooltip, tooltipId, floating, showTooltip, hideTooltip } = useChartTooltip();

  const items = useMemo(
    () =>
      data.map((d, idx) => ({
        ...d,
        id: `${d.label}-${idx}`,
        value: Math.max(0, safeNumber(d.value)),
        color: getSeriesColor(idx, d.color),
      })),
    [data],
  );

  const visibleItems = useMemo(
    () => items.filter((item) => !hiddenLabels.has(item.id)),
    [hiddenLabels, items],
  );

  const total = useMemo(
    () =>
      visibleItems.reduce((sum, item) => {
        const safeVal = Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
        return sum + safeVal;
      }, 0),
    [visibleItems],
  );
  const safeTotal = Number.isFinite(total) ? Math.max(0, total) : 0;

  const toggleItem = useCallback((id: string) => {
    setHiddenLabels((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setActiveKey(null);
    hideTooltip();
  }, [hideTooltip]);

  const resetItems = useCallback(() => {
    setHiddenLabels(new Set());
  }, []);

  const clampedRatio = clamp(innerRadiusRatio, 0, 0.9);
  const chartSize = clamp(Math.min(size, width - 8), 160, 360);
  const cx = chartSize / 2;
  const cy = chartSize / 2;
  const expandOffset = 6;
  const outerR = Math.max(30, chartSize / 2 - expandOffset - 10);
  const innerR = clampedRatio > 0 ? outerR * clampedRatio : 0;

  const slices = useMemo(() => {
    if (!Number.isFinite(total) || total <= 0) return [];
    const nonZero = visibleItems.filter((item) => {
      const safeVal = Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
      return safeVal > 0;
    });
    const gapRad = nonZero.length > 1 ? 0.025 : 0;
    let cursor = -Math.PI / 2;

    return nonZero.map((item) => {
      const safeVal = Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
      const ratio = clamp(safeVal / total, 0, 1);
      const fullAngle = ratio * Math.PI * 2;
      const effectiveGap = fullAngle > gapRad * 2 ? gapRad : 0;
      const startAngle = cursor + effectiveGap / 2;
      const endAngle = cursor + fullAngle - effectiveGap / 2;
      const midAngle = cursor + fullAngle / 2;
      cursor += fullAngle;

      return {
        ...item,
        value: safeVal,
        ratio,
        percentText: `${(ratio * 100).toFixed(1)}%`,
        startAngle,
        endAngle,
        midAngle,
      };
    });
  }, [total, visibleItems]);

  const activeSlice = useMemo(
    () => slices.find((s) => s.id === activeKey) ?? null,
    [activeKey, slices],
  );

  const displayCenterLabel = activeSlice
    ? activeSlice.label
    : (centerLabel ?? "总计");
  const displayCenterValue = activeSlice
    ? valueFormatter(activeSlice.value)
    : (centerValue !== undefined ? String(centerValue) : valueFormatter(safeTotal));
  const displayCenterMeta = activeSlice ? activeSlice.percentText : undefined;

  const resolvedAriaLabel =
    ariaLabel ?? `${title ?? (innerR > 0 ? "环形图" : "饼图")}，共 ${visibleItems.length} 项，总计 ${valueFormatter(safeTotal)}`;

  const fullTotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const safeVal = Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
        return sum + safeVal;
      }, 0),
    [items],
  );
  const safeFullTotal = Number.isFinite(fullTotal) ? Math.max(0, fullTotal) : 0;

  const tableRows = useMemo(
    () =>
      items.map((item) => {
        const safeVal = Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
        return {
          label: item.label,
          color: item.color,
          values: [
            valueFormatter(safeVal),
            safeFullTotal > 0 ? `${(clamp(safeVal / safeFullTotal, 0, 1) * 100).toFixed(1)}%` : "0%",
          ],
        };
      }),
    [items, safeFullTotal, valueFormatter],
  );

  const noData = items.length === 0;
  const allHidden = !noData && visibleItems.length === 0;

  return (
    <ChartFrame surface={surface} className={className}>
      <ChartHeader
        title={title}
        subtitle={subtitle}
        showDataTableToggle={showDataTableToggle}
        tableOpen={tableOpen}
        tableId={tableId}
        onToggleTable={() => setTableOpen((prev) => !prev)}
      />

      <div
        ref={containerRef}
        className={cn(
          "flex min-w-0 w-full flex-col items-center justify-center gap-5",
          showLegend && width >= 460 && "flex-row items-center justify-center gap-8",
        )}
      >
        {noData ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title={innerR > 0 ? "暂无环形图数据" : "暂无饼图数据"}
            description="请提供至少一条分布数据。"
          />
        ) : allHidden ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="未选择数据分片"
            description="点击图例可重新显示对应占比数据。"
            action={<ResetSeriesButton onClick={resetItems} />}
          />
        ) : (
          <>
            <div
              className="relative shrink-0"
              style={{ width: chartSize, height: chartSize }}
            >
              <svg
                ref={svgRef}
                role="img"
                aria-label={resolvedAriaLabel}
                viewBox={`0 0 ${chartSize} ${chartSize}`}
                width={chartSize}
                height={chartSize}
                onPointerLeave={() => {
                  setActiveKey(null);
                  hideTooltip();
                }}
                className="block h-full w-full select-none overflow-visible"
              >
                <title>{resolvedAriaLabel}</title>
                {/* Faint orbital guide track behind donut */}
                {innerR > 0 ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={(outerR + innerR) / 2}
                    fill="none"
                    stroke="var(--star-hairline)"
                    strokeWidth={Math.max(1, outerR - innerR)}
                    opacity={0.35}
                    className="forced-colors:hidden"
                  />
                ) : null}

                {/* 36 delicate inner solar-corona micro-ticks framing center readout */}
                {showCoronaTicks && innerR >= 24 ? (
                  <g
                    data-corona-ticks="true"
                    aria-hidden="true"
                    className="pointer-events-none forced-colors:hidden"
                  >
                    {Array.from({ length: 36 }, (_, idx) => {
                      const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 36;
                      const isMajor = idx % 9 === 0;
                      const isMedium = idx % 3 === 0;
                      const rOut = innerR - 3;
                      const tickLen = isMajor ? 7 : isMedium ? 4.5 : 2.8;
                      const rIn = Math.max(8, rOut - tickLen);
                      const p1 = polarToCartesian(cx, cy, rIn, angle);
                      const p2 = polarToCartesian(cx, cy, rOut, angle);
                      return (
                        <line
                          key={idx}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke={isMajor ? "var(--star-accent)" : "var(--star-hairline-strong)"}
                          strokeWidth={isMajor ? 1.15 : 0.75}
                          strokeLinecap="round"
                          opacity={isMajor ? 0.65 : isMedium ? 0.42 : 0.24}
                        />
                      );
                    })}
                  </g>
                ) : null}

                {slices.map((slice) => {
                  const isActive = activeKey === slice.id;
                  const targetOuterR = isActive ? outerR + expandOffset : outerR;
                  const pathD = buildArcPath(
                    cx,
                    cy,
                    innerR,
                    targetOuterR,
                    slice.startAngle,
                    slice.endAngle,
                  );
                  const anchorRadius = innerR > 0 ? (innerR + targetOuterR) / 2 : targetOuterR * 0.68;
                  const anchorPt = polarToCartesian(cx, cy, anchorRadius, slice.midAngle);
                  const ariaText = `${slice.label}: ${valueFormatter(slice.value)} (${slice.percentText})`;

                  const activate = () => {
                    setActiveKey(slice.id);
                    showTooltip(
                      {
                        key: slice.id,
                        title: slice.label,
                        rows: [
                          {
                            label: "数值",
                            value: valueFormatter(slice.value),
                            color: slice.color,
                          },
                          {
                            label: "占比",
                            value: slice.percentText,
                            color: slice.color,
                          },
                        ],
                        note: slice.description,
                      },
                      rectFromSvgCoords(svgRef.current, anchorPt.x, anchorPt.y, chartSize, chartSize),
                    );
                  };

                  return (
                    <path
                      key={slice.id}
                      d={pathD}
                      fill={slice.color}
                      stroke={isActive ? "var(--star-spark)" : "var(--star-plate)"}
                      strokeWidth={isActive ? 1.6 : 1}
                      tabIndex={0}
                      role="graphics-symbol"
                      aria-label={ariaText}
                      aria-describedby={isActive ? tooltipId : undefined}
                      onPointerEnter={activate}
                      onFocus={activate}
                      onBlur={() => {
                        setActiveKey((curr) => (curr === slice.id ? null : curr));
                        hideTooltip();
                      }}
                      className="cursor-pointer outline-none focus-visible:outline-none forced-colors:stroke-[CanvasText]"
                      style={{
                        opacity: activeKey && !isActive ? 0.58 : 0.94,
                        filter: isActive ? `drop-shadow(0 0 10px ${slice.color})` : undefined,
                        transition: isReduced
                          ? "none"
                          : "opacity 180ms var(--star-ease), filter 180ms var(--star-ease)",
                      }}
                    />
                  );
                })}
              </svg>

              {/* Center metric callout (donut mode only) */}
              {innerR > 0 ? (
                <div
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
                  aria-live="polite"
                >
                  <span className="max-w-full truncate text-[11px] text-[var(--star-text-muted)]">
                    {displayCenterLabel}
                  </span>
                  <span className="font-star-mono mt-0.5 text-xl font-semibold tracking-tight text-[var(--star-text)]">
                    {displayCenterValue}
                  </span>
                  {displayCenterMeta ? (
                    <span className="font-star-mono mt-0.5 text-[11px] text-[var(--star-accent)]">
                      {displayCenterMeta}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            {showLegend ? (
              <ChartLegend
                items={items.map((item) => {
                  const safeVal = Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
                  const pct =
                    safeTotal > 0 && !hiddenLabels.has(item.id)
                      ? `${(clamp(safeVal / safeTotal, 0, 1) * 100).toFixed(0)}%`
                      : undefined;
                  return {
                    id: item.id,
                    label: item.label,
                    color: item.color,
                    active: !hiddenLabels.has(item.id),
                    meta: pct,
                  };
                })}
                onToggle={toggleItem}
                ariaLabel="饼图/环形图图例切换"
                className={cn(
                  width >= 460 ? "max-w-[260px] flex-col items-stretch" : "justify-center",
                )}
              />
            ) : null}
          </>
        )}
      </div>

      <ChartTooltipLayer tooltip={tooltip} tooltipId={tooltipId} floating={floating} />

      <StarChartDataTable
        id={tableId}
        caption={title ?? (innerR > 0 ? "环形图数据表" : "饼图数据表")}
        columns={["数值", "占比"]}
        rows={tableRows}
        visible={tableOpen}
      />
    </ChartFrame>
  );
}

/* -------------------------------------------------------------------------- */
/*                              4. StarRadarChart                             */
/* -------------------------------------------------------------------------- */

export function StarRadarChart({
  axes,
  series,
  levels = 4,
  max,
  shape = "polygon",
  size = 300,
  title,
  subtitle,
  ariaLabel,
  valueFormatter = defaultValueFormatter,
  showLegend = true,
  showDegreeBezel = true,
  showDataTableToggle = false,
  surface,
  className,
}: StarRadarChartProps) {
  const { isReduced } = useStarMotion();
  const { containerRef, width } = useContainerWidth(DEFAULT_FALLBACK_WIDTH);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const rawId = useId();
  const uid = sanitizeId(rawId);
  const tableId = `${uid}-radar-table`;

  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [tableOpen, setTableOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [activeSeriesId, setActiveSeriesId] = useState<string | null>(null);
  const { tooltip, tooltipId, floating, showTooltip, hideTooltip } = useChartTooltip();

  const coloredSeries = useMemo(
    () =>
      series.map((s, idx) => ({
        ...s,
        color: getSeriesColor(idx, s.color),
      })),
    [series],
  );

  const visibleSeries = useMemo(
    () => coloredSeries.filter((s) => !hiddenIds.has(s.id)),
    [coloredSeries, hiddenIds],
  );

  const toggleSeries = useCallback((id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setActiveKey(null);
    setActiveSeriesId(null);
    hideTooltip();
  }, [hideTooltip]);

  const resetSeries = useCallback(() => {
    setHiddenIds(new Set());
  }, []);

  const globalMax = useMemo(() => {
    if (typeof max === "number" && Number.isFinite(max) && max > 0) return max;
    let peak = 0;
    for (const s of visibleSeries) {
      for (const v of s.data) {
        const n = safeNumber(v);
        if (n > peak) peak = n;
      }
    }
    return peak > 0 ? peak : 100;
  }, [max, visibleSeries]);

  const axisMaxes = useMemo(
    () => axes.map((axis) => (axis.max && axis.max > 0 ? axis.max : globalMax)),
    [axes, globalMax],
  );

  const chartSize = clamp(Math.min(size, width - 8), 220, 420);
  const cx = chartSize / 2;
  const cy = chartSize / 2;
  const labelPadding = showDegreeBezel
    ? width < 380
      ? 52
      : 64
    : width < 380
      ? 44
      : 54;
  const radius = Math.max(46, chartSize / 2 - labelPadding);
  const axisCount = axes.length;
  const ringCount = Math.max(2, levels);

  const angleForAxis = useCallback(
    (idx: number) => -Math.PI / 2 + (idx * Math.PI * 2) / Math.max(1, axisCount),
    [axisCount],
  );

  const ringPoints = useCallback(
    (levelRatio: number) =>
      Array.from({ length: axisCount }, (_, idx) =>
        polarToCartesian(cx, cy, radius * levelRatio, angleForAxis(idx)),
      ),
    [angleForAxis, axisCount, cx, cy, radius],
  );

  const seriesPolygons = useMemo(() => {
    return visibleSeries.map((s) => {
      const pts = axes.map((axis, idx) => {
        const raw = safeNumber(s.data[idx]);
        const normalized = clamp(raw / axisMaxes[idx], 0, 1);
        const pos = polarToCartesian(cx, cy, radius * normalized, angleForAxis(idx));
        return {
          ...pos,
          axis,
          axisIdx: idx,
          value: raw,
          axisMax: axisMaxes[idx],
        };
      });
      const polygonPoints = pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
      return {
        ...s,
        pts,
        polygonPoints,
      };
    });
  }, [angleForAxis, axes, axisMaxes, cx, cy, radius, visibleSeries]);

  const resolvedAriaLabel =
    ariaLabel ?? `${title ?? "星盘雷达图"}，${axes.length} 个维度，${visibleSeries.length} 条可见序列`;

  const tableRows = useMemo(
    () =>
      axes.map((axis, aIdx) => ({
        label: axis.label,
        values: coloredSeries.map((s) => valueFormatter(safeNumber(s.data[aIdx]))),
      })),
    [axes, coloredSeries, valueFormatter],
  );

  const noData = axes.length < 3 || coloredSeries.length === 0;
  const allHidden = !noData && visibleSeries.length === 0;

  return (
    <ChartFrame surface={surface} className={className}>
      <ChartHeader
        title={title}
        subtitle={subtitle}
        showDataTableToggle={showDataTableToggle}
        tableOpen={tableOpen}
        tableId={tableId}
        onToggleTable={() => setTableOpen((prev) => !prev)}
      />

      {showLegend && coloredSeries.length > 0 ? (
        <ChartLegend
          items={coloredSeries.map((s) => ({
            id: s.id,
            label: s.label,
            color: s.color,
            active: !hiddenIds.has(s.id),
          }))}
          onToggle={toggleSeries}
        />
      ) : null}

      <div ref={containerRef} className="relative flex min-w-0 w-full justify-center">
        {noData ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="雷达图维度不足"
            description="请提供至少 3 个坐标维度与一条数据序列。"
          />
        ) : allHidden ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="未选择数据序列"
            description="点击上方图例可重新显示对应星盘序列。"
            action={<ResetSeriesButton onClick={resetSeries} />}
          />
        ) : (
          <svg
            ref={svgRef}
            role="img"
            aria-label={resolvedAriaLabel}
            viewBox={`0 0 ${chartSize} ${chartSize}`}
            width={chartSize}
            height={chartSize}
            onPointerLeave={() => {
              setActiveKey(null);
              setActiveSeriesId(null);
              hideTooltip();
            }}
            className="block h-auto max-w-full select-none overflow-visible"
          >
            <title>{resolvedAriaLabel}</title>

            {/* Concentric astrolabe star-grid rings */}
            {Array.from({ length: ringCount }, (_, i) => {
              const levelRatio = (i + 1) / ringCount;
              const isOuter = i === ringCount - 1;
              if (shape === "circle") {
                return (
                  <circle
                    key={`ring-${i}`}
                    cx={cx}
                    cy={cy}
                    r={radius * levelRatio}
                    fill="none"
                    stroke={isOuter ? "var(--star-hairline-strong)" : "var(--star-hairline)"}
                    strokeWidth={isOuter ? 1.2 : 1}
                    strokeDasharray={isOuter ? undefined : "3 3"}
                    className="forced-colors:stroke-[GrayText]"
                  />
                );
              }
              const pts = ringPoints(levelRatio);
              return (
                <polygon
                  key={`ring-${i}`}
                  points={pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ")}
                  fill="none"
                  stroke={isOuter ? "var(--star-hairline-strong)" : "var(--star-hairline)"}
                  strokeWidth={isOuter ? 1.2 : 1}
                  strokeDasharray={isOuter ? undefined : "3 3"}
                  className="forced-colors:stroke-[GrayText]"
                />
              );
            })}

            {/* Astrolabe 0°–330° vernier degree bezel ring */}
            {showDegreeBezel ? (
              <g
                data-degree-bezel="true"
                aria-hidden="true"
                className="pointer-events-none forced-colors:hidden"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius + 8}
                  fill="none"
                  stroke="var(--star-hairline-strong)"
                  strokeWidth={0.9}
                  opacity={0.55}
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius + 10.5}
                  fill="none"
                  stroke="var(--star-hairline)"
                  strokeWidth={0.6}
                  strokeDasharray="2 3"
                  opacity={0.45}
                />
                {Array.from({ length: 36 }, (_, idx) => {
                  const deg = idx * 10;
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const isMajor = deg % 90 === 0;
                  const isMedium = deg % 30 === 0;
                  const r1 = isMajor ? radius + 3 : isMedium ? radius + 5 : radius + 6.5;
                  const r2 = radius + 8;
                  const p1 = polarToCartesian(cx, cy, r1, rad);
                  const p2 = polarToCartesian(cx, cy, r2, rad);
                  return (
                    <g key={deg}>
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={isMajor ? "var(--star-accent)" : "var(--star-hairline-strong)"}
                        strokeWidth={isMajor ? 1.2 : 0.75}
                        opacity={isMajor ? 0.7 : isMedium ? 0.52 : 0.3}
                      />
                      {isMedium ? (
                        (() => {
                          const lp = polarToCartesian(cx, cy, radius + 16, rad);
                          return (
                            <text
                              x={lp.x}
                              y={lp.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="var(--star-text-faint)"
                              fontSize={7.5}
                              opacity={isMajor ? 0.72 : 0.48}
                              className="font-star-mono"
                            >
                              {`${deg}°`}
                            </text>
                          );
                        })()
                      ) : null}
                    </g>
                  );
                })}
              </g>
            ) : null}

            {/* Astrolabe radial spokes & outer tick marks */}
            {axes.map((axis, idx) => {
              const angle = angleForAxis(idx);
              const outerPt = polarToCartesian(cx, cy, radius, angle);
              const tickEnd = polarToCartesian(cx, cy, radius + 5, angle);
              const labelPt = polarToCartesian(
                cx,
                cy,
                radius + (showDegreeBezel ? 27 : 16),
                angle,
              );
              const cos = Math.cos(angle);
              const sin = Math.sin(angle);
              const textAnchor = cos > 0.25 ? "start" : cos < -0.25 ? "end" : "middle";
              const dominantBaseline = sin > 0.35 ? "hanging" : sin < -0.35 ? "auto" : "central";

              return (
                <g key={axis.id}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outerPt.x}
                    y2={outerPt.y}
                    stroke="var(--star-hairline)"
                    strokeWidth={1}
                    className="forced-colors:stroke-[GrayText]"
                  />
                  <line
                    x1={outerPt.x}
                    y1={outerPt.y}
                    x2={tickEnd.x}
                    y2={tickEnd.y}
                    stroke="var(--star-hairline-strong)"
                    strokeWidth={1.2}
                    className="forced-colors:stroke-[CanvasText]"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor={textAnchor}
                    dominantBaseline={dominantBaseline}
                    fill="var(--star-text-muted)"
                    fontSize={11}
                    className="forced-colors:fill-[CanvasText]"
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}

            {/* Subtle astrolabe center reticle */}
            <circle cx={cx} cy={cy} r={2} fill="var(--star-hairline-strong)" aria-hidden="true" />

            {/* Translucent glowing series polygons */}
            {seriesPolygons.map((s) => {
              const isHighlighted = activeSeriesId === s.id;
              const isDimmed = activeSeriesId !== null && !isHighlighted;
              return (
                <g
                  key={s.id}
                  style={{
                    opacity: isDimmed ? 0.36 : 1,
                    transition: isReduced ? "none" : "opacity 180ms var(--star-ease)",
                  }}
                >
                  <polygon
                    points={s.polygonPoints}
                    fill={s.color}
                    fillOpacity={isHighlighted ? 0.28 : 0.16}
                    stroke={s.color}
                    strokeWidth={isHighlighted ? 2.4 : 1.8}
                    strokeLinejoin="round"
                    className="forced-colors:fill-none forced-colors:stroke-[CanvasText]"
                    style={{
                      filter: `drop-shadow(0 0 ${isHighlighted ? 9 : 5}px color-mix(in oklab, ${s.color} 50%, transparent))`,
                      transition: isReduced ? "none" : "fill-opacity 180ms var(--star-ease)",
                    }}
                  />

                  {/* Interactive glowing vertices */}
                  {s.pts.map((pt) => {
                    const vKey = `${s.id}-${pt.axis.id}`;
                    const isActive = activeKey === vKey;
                    const ariaText = `${s.label} · ${pt.axis.label}: ${valueFormatter(pt.value)} / ${valueFormatter(pt.axisMax)}`;

                    const activate = () => {
                      setActiveKey(vKey);
                      setActiveSeriesId(s.id);
                      showTooltip(
                        {
                          key: vKey,
                          title: pt.axis.label,
                          rows: [
                            {
                              label: s.label,
                              value: valueFormatter(pt.value),
                              color: s.color,
                            },
                          ],
                          note: `刻度上限 ${valueFormatter(pt.axisMax)}`,
                        },
                        rectFromSvgCoords(svgRef.current, pt.x, pt.y, chartSize, chartSize),
                      );
                    };

                    return (
                      <g
                        key={vKey}
                        tabIndex={0}
                        role="graphics-symbol"
                        aria-label={ariaText}
                        aria-describedby={isActive ? tooltipId : undefined}
                        onPointerEnter={activate}
                        onFocus={activate}
                        onBlur={() => {
                          setActiveKey((curr) => (curr === vKey ? null : curr));
                          setActiveSeriesId((curr) => (curr === s.id ? null : curr));
                          hideTooltip();
                        }}
                        className="cursor-pointer outline-none focus-visible:outline-none"
                      >
                        <circle cx={pt.x} cy={pt.y} r={10} fill="transparent" />
                        {isActive ? (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={8}
                            fill={s.color}
                            opacity={0.24}
                            className="pointer-events-none forced-colors:hidden"
                          />
                        ) : null}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 4.5 : 3}
                          fill={isActive ? "var(--star-spark)" : "var(--star-plate)"}
                          stroke={s.color}
                          strokeWidth={isActive ? 2.2 : 1.8}
                          className="pointer-events-none forced-colors:fill-[Highlight] forced-colors:stroke-[CanvasText]"
                          style={{
                            filter: isActive ? `drop-shadow(0 0 6px ${s.color})` : undefined,
                          }}
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        )}
      </div>

      <ChartTooltipLayer tooltip={tooltip} tooltipId={tooltipId} floating={floating} />

      <StarChartDataTable
        id={tableId}
        caption={title ?? "星盘雷达图数据表"}
        rowHeaderLabel="维度"
        columns={coloredSeries.map((s) => s.label)}
        rows={tableRows}
        visible={tableOpen}
      />
    </ChartFrame>
  );
}
