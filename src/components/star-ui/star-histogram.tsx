import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { RotateCcw, Table2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { OrbitalLayer, useOrbitalFloating } from "@/lib/orbital-floating";
import { DeepVoidEmpty } from "./deep-void-empty";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

/* -------------------------------------------------------------------------- */
/*                                Public Types                                */
/* -------------------------------------------------------------------------- */

export type StarHistogramBinMethod = "auto" | "sturges" | "scott" | "fd";
export type StarHistogramMetric = "count" | "percentage" | "density";
export type StarHistogramColorMode = "accent" | "spectral";

export interface StarHistogramBinInput {
  x0: number;
  x1: number;
  count: number;
  label?: string;
}

export interface StarHistogramBin {
  index: number;
  x0: number;
  x1: number;
  mid: number;
  count: number;
  percentage: number;
  density: number;
  cumulativeCount: number;
  cumulativePct: number;
  label?: string;
}

export interface StarHistogramStats {
  count: number;
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  p90: number;
  p95: number;
  p99: number;
}

export interface StarHistogramBinOptions {
  binCount?: number;
  binSize?: number;
  method?: StarHistogramBinMethod;
  domain?: [number, number];
}

export interface StarHistogramProps {
  /** Raw continuous numerical samples to automatically bin. */
  values?: number[];
  /** Optional pre-binned intervals (takes precedence over `values` when provided). */
  bins?: StarHistogramBinInput[];
  /** Explicit bin count (clamped to 2..64). Overrides statistical binning rule. */
  binCount?: number;
  /** Explicit uniform bin width. Overrides `binCount` and `method`. */
  binSize?: number;
  /** Automatic binning rule when `binCount` and `binSize` are omitted. */
  binMethod?: StarHistogramBinMethod;
  /** Optional explicit X-axis domain `[min, max]`. */
  domain?: [number, number];
  /** Y-axis measurement unit: frequency count, share percentage, or probability density. */
  metric?: StarHistogramMetric;
  /** Bar palette mode: theme accent gradient or blackbody stellar spectral ramp. */
  colorMode?: StarHistogramColorMode;
  /** Overlay smooth Silverman-bandwidth Gaussian KDE density curve. */
  showDensityCurve?: boolean;
  /** Overlay secondary right-axis cumulative distribution (CDF 0%–100%) curve. */
  showCumulative?: boolean;
  /** Draw vertical reference hairline for sample mean (μ). */
  showMean?: boolean;
  /** Draw vertical reference hairline for sample median (Med). */
  showMedian?: boolean;
  /** Draw additional percentile reference hairlines (e.g. `[95]` or `[90, 99]`). */
  percentiles?: number[];
  /** Show compact statistical telemetry header pills (N / μ / Med / σ / P95). */
  showStats?: boolean;
  /** Show horizontal hairline reference grid. */
  showGrid?: boolean;
  /** Enable click-and-drag continuous interval brushing across bins. */
  brushable?: boolean;
  /** Show accessible data table toggle button. */
  showDataTableToggle?: boolean;
  /** Optional X-axis unit suffix (e.g. `"mag"`, `"ms"`, `"keV"`). */
  unit?: string;
  /** Optional X-axis title label. */
  xAxisLabel?: string;
  /** Optional Y-axis title label (auto-derived from `metric` when omitted). */
  yAxisLabel?: string;
  /** Chart title. */
  title?: string;
  /** Chart subtitle. */
  subtitle?: string;
  /** Plot SVG height in pixels. */
  height?: number;
  /** Accessible label for the histogram figure. */
  ariaLabel?: string;
  /** Format continuous X values. */
  xFormatter?: (value: number) => string;
  /** Format Y metric values. */
  valueFormatter?: (value: number, metric: StarHistogramMetric) => string;
  /** Controlled or callback bin selection. */
  selectedBinIndex?: number | null;
  onBinSelect?: (bin: StarHistogramBin | null) => void;
  /** Fired when user drags or clears a continuous interval brush. */
  onRangeSelect?: (range: [number, number] | null, matchingBins: StarHistogramBin[]) => void;
  /** Optional P5 surface material override. */
  surface?: StarSurfaceStyle;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/*                       Pure Statistical & Binning Math                      */
/* -------------------------------------------------------------------------- */

const DEFAULT_FALLBACK_WIDTH = 540;

const SPECTRAL_STOPS = [
  "var(--star-info)",
  "var(--star-accent)",
  "var(--star-accent-2)",
  "var(--star-success)",
  "var(--star-warning)",
  "var(--star-danger)",
] as const;

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "");
}

function percentileFromSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const rank = clamp(p / 100, 0, 1) * (sorted.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  const weight = rank - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

export function computeHistogramStats(values: number[]): StarHistogramStats | null {
  const clean = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  const n = clean.length;
  if (n === 0) return null;

  const sorted = [...clean].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += sorted[i];
  const mean = sum / n;

  let varSum = 0;
  for (let i = 0; i < n; i += 1) {
    const d = sorted[i] - mean;
    varSum += d * d;
  }
  const stdDev = Math.sqrt(varSum / n);

  return {
    count: n,
    min: sorted[0],
    max: sorted[n - 1],
    mean,
    median: percentileFromSorted(sorted, 50),
    stdDev,
    p90: percentileFromSorted(sorted, 90),
    p95: percentileFromSorted(sorted, 95),
    p99: percentileFromSorted(sorted, 99),
  };
}

function statsFromBins(bins: StarHistogramBin[]): StarHistogramStats | null {
  const total = bins.reduce((acc, b) => acc + b.count, 0);
  if (total <= 0 || bins.length === 0) return null;

  let weightedSum = 0;
  for (const b of bins) weightedSum += b.mid * b.count;
  const mean = weightedSum / total;

  let weightedVar = 0;
  for (const b of bins) {
    const d = b.mid - mean;
    weightedVar += d * d * b.count;
  }
  const stdDev = Math.sqrt(weightedVar / total);

  const quantileFromBins = (targetPct: number): number => {
    const targetCount = (targetPct / 100) * total;
    let prevCum = 0;
    for (const b of bins) {
      if (b.cumulativeCount >= targetCount && b.count > 0) {
        const frac = clamp((targetCount - prevCum) / b.count, 0, 1);
        return b.x0 + frac * (b.x1 - b.x0);
      }
      prevCum = b.cumulativeCount;
    }
    return bins[bins.length - 1].x1;
  };

  return {
    count: total,
    min: bins[0].x0,
    max: bins[bins.length - 1].x1,
    mean,
    median: quantileFromBins(50),
    stdDev,
    p90: quantileFromBins(90),
    p95: quantileFromBins(95),
    p99: quantileFromBins(99),
  };
}

export function computeHistogramBins(
  values: number[],
  options: StarHistogramBinOptions = {},
): StarHistogramBin[] {
  const clean = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (clean.length === 0) return [];

  const sorted = [...clean].sort((a, b) => a - b);
  const n = sorted.length;
  const rawMin = options.domain ? Math.min(options.domain[0], options.domain[1]) : sorted[0];
  const rawMax = options.domain ? Math.max(options.domain[0], options.domain[1]) : sorted[n - 1];

  const minVal = rawMin;
  const maxVal = rawMax > rawMin ? rawMax : rawMin + 1;
  const span = maxVal - minVal;

  let resolvedCount: number;
  if (typeof options.binSize === "number" && Number.isFinite(options.binSize) && options.binSize > 0) {
    resolvedCount = clamp(Math.ceil(span / options.binSize), 2, 64);
  } else if (typeof options.binCount === "number" && Number.isFinite(options.binCount)) {
    resolvedCount = clamp(Math.round(options.binCount), 2, 64);
  } else {
    const method = options.method ?? "auto";
    const sturges = Math.ceil(Math.log2(n) + 1);
    if (method === "sturges") {
      resolvedCount = clamp(sturges, 4, 32);
    } else if (method === "scott") {
      const stats = computeHistogramStats(sorted);
      const sd = stats?.stdDev ?? 0;
      const h = sd > 0 ? (3.49 * sd) / Math.cbrt(n) : 0;
      resolvedCount = h > 0 ? clamp(Math.ceil(span / h), 4, 32) : clamp(sturges, 4, 24);
    } else {
      // "fd" or "auto" (Freedman–Diaconis with Sturges fallback when IQR === 0)
      const q1 = percentileFromSorted(sorted, 25);
      const q3 = percentileFromSorted(sorted, 75);
      const iqr = q3 - q1;
      const h = iqr > 0 ? (2 * iqr) / Math.cbrt(n) : 0;
      resolvedCount = h > 0 ? clamp(Math.ceil(span / h), 5, 28) : clamp(sturges, 5, 24);
    }
  }

  const width =
    typeof options.binSize === "number" && Number.isFinite(options.binSize) && options.binSize > 0
      ? options.binSize
      : span / resolvedCount;

  const counts = new Array<number>(resolvedCount).fill(0);
  for (let i = 0; i < n; i += 1) {
    const v = sorted[i];
    if (v < minVal || v > minVal + width * resolvedCount + 1e-9) continue;
    const rawIdx = Math.floor((v - minVal) / width);
    const idx = clamp(rawIdx, 0, resolvedCount - 1);
    counts[idx] += 1;
  }

  const totalCount = counts.reduce((a, b) => a + b, 0);
  let cum = 0;

  return counts.map((count, index) => {
    const x0 = Number((minVal + index * width).toFixed(6));
    const x1 = Number((minVal + (index + 1) * width).toFixed(6));
    const mid = (x0 + x1) * 0.5;
    cum += count;
    const percentage = totalCount > 0 ? (count / totalCount) * 100 : 0;
    const binW = Math.max(x1 - x0, 1e-9);
    const density = totalCount > 0 ? count / (totalCount * binW) : 0;
    return {
      index,
      x0,
      x1,
      mid,
      count,
      percentage,
      density,
      cumulativeCount: cum,
      cumulativePct: totalCount > 0 ? (cum / totalCount) * 100 : 0,
    };
  });
}

function normalizePreBinned(inputs: StarHistogramBinInput[]): StarHistogramBin[] {
  const valid = inputs
    .filter(
      (b) =>
        Number.isFinite(b.x0) &&
        Number.isFinite(b.x1) &&
        b.x1 > b.x0 &&
        Number.isFinite(b.count) &&
        b.count >= 0,
    )
    .sort((a, b) => a.x0 - b.x0);

  const totalCount = valid.reduce((acc, b) => acc + b.count, 0);
  let cum = 0;

  return valid.map((b, index) => {
    cum += b.count;
    const percentage = totalCount > 0 ? (b.count / totalCount) * 100 : 0;
    const density = totalCount > 0 ? b.count / (totalCount * Math.max(b.x1 - b.x0, 1e-9)) : 0;
    return {
      index,
      x0: b.x0,
      x1: b.x1,
      mid: (b.x0 + b.x1) * 0.5,
      count: b.count,
      percentage,
      density,
      cumulativeCount: cum,
      cumulativePct: totalCount > 0 ? (cum / totalCount) * 100 : 0,
      label: b.label,
    };
  });
}

function computeGaussianKdePoints(
  samples: Array<{ x: number; weight: number }>,
  xMin: number,
  xMax: number,
  stdDev: number,
  sampleCount: number,
  steps = 60,
): Array<{ x: number; density: number }> {
  if (samples.length === 0 || xMax <= xMin || sampleCount <= 0) return [];
  const span = xMax - xMin;
  const effectiveStd = stdDev > 1e-6 ? stdDev : span * 0.14;
  // Silverman's rule of thumb bandwidth
  const bandwidth = Math.max(
    span * 0.035,
    1.06 * effectiveStd * Math.pow(sampleCount, -0.2),
  );
  const normFactor = 1 / (sampleCount * bandwidth * Math.sqrt(2 * Math.PI));

  const pts: Array<{ x: number; density: number }> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = xMin + (span * i) / steps;
    let sum = 0;
    for (let j = 0; j < samples.length; j += 1) {
      const u = (x - samples[j].x) / bandwidth;
      if (Math.abs(u) <= 4.5) {
        sum += samples[j].weight * Math.exp(-0.5 * u * u);
      }
    }
    pts.push({ x, density: sum * normFactor });
  }
  return pts;
}

function buildSmoothCurvePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function computeNiceScale(maxVal: number, tickCount = 4): { max: number; ticks: number[] } {
  if (!Number.isFinite(maxVal) || maxVal <= 0) {
    return { max: 4, ticks: [0, 1, 2, 3, 4] };
  }
  const rough = maxVal / Math.max(1, tickCount);
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const residual = rough / mag;
  const niceNorm =
    residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 2.5 ? 2.5 : residual <= 5 ? 5 : 10;
  const step = niceNorm * mag;
  const niceMax = Math.ceil(maxVal / step) * step;
  const steps = Math.max(1, Math.round(niceMax / step));
  const ticks: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    ticks.push(Number((i * step).toFixed(8)));
  }
  return { max: niceMax, ticks };
}

function defaultFormatX(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1000) return `${Number((value / 1000).toFixed(1))}k`;
  if (Math.abs(value - Math.round(value)) < 1e-6) return String(Math.round(value));
  if (abs >= 10) return Number(value.toFixed(1)).toString();
  return Number(value.toFixed(2)).toString();
}

function defaultFormatMetric(value: number, metric: StarHistogramMetric): string {
  if (!Number.isFinite(value)) return "—";
  if (metric === "percentage") return `${value.toFixed(1)}%`;
  if (metric === "density") {
    if (value >= 1) return value.toFixed(2);
    if (value >= 0.01) return value.toFixed(3);
    return value.toExponential(1);
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function getBinMetricValue(bin: StarHistogramBin, metric: StarHistogramMetric): number {
  if (metric === "percentage") return bin.percentage;
  if (metric === "density") return bin.density;
  return bin.count;
}

function getBinColor(index: number, total: number, colorMode: StarHistogramColorMode): string {
  if (colorMode === "accent") return "var(--star-accent)";
  if (total <= 1) return SPECTRAL_STOPS[1];
  const t = index / (total - 1);
  const stopIdx = Math.min(SPECTRAL_STOPS.length - 1, Math.floor(t * SPECTRAL_STOPS.length));
  return SPECTRAL_STOPS[stopIdx];
}

function createVirtualRect(x: number, y: number): DOMRect {
  return {
    x,
    y,
    left: x,
    top: y,
    right: x,
    bottom: y,
    width: 0,
    height: 0,
    toJSON: () => ({ x, y, left: x, top: y, right: x, bottom: y, width: 0, height: 0 }),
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
  return createVirtualRect(box.left + svgX * scaleX, box.top + svgY * scaleY);
}

/* -------------------------------------------------------------------------- */
/*                           StarHistogram Component                          */
/* -------------------------------------------------------------------------- */

export function StarHistogram({
  values,
  bins: preBinned,
  binCount,
  binSize,
  binMethod = "auto",
  domain,
  metric = "count",
  colorMode = "accent",
  showDensityCurve = true,
  showCumulative = false,
  showMean = true,
  showMedian = false,
  percentiles,
  showStats = true,
  showGrid = true,
  brushable = false,
  showDataTableToggle = true,
  unit,
  xAxisLabel,
  yAxisLabel,
  title,
  subtitle,
  height = 240,
  ariaLabel,
  xFormatter = defaultFormatX,
  valueFormatter = defaultFormatMetric,
  selectedBinIndex: controlledSelectedIdx,
  onBinSelect,
  onRangeSelect,
  surface,
  className,
}: StarHistogramProps) {
  const { isReduced, isVivid } = useStarMotion();
  const rawId = useId();
  const uid = sanitizeId(rawId);
  const tableId = `${uid}-table`;
  const tooltipId = `${uid}-tooltip`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const barRefs = useRef<Array<SVGRectElement | null>>([]);
  const anchorRectRef = useRef<DOMRect | null>(null);

  const [containerWidth, setContainerWidth] = useState(DEFAULT_FALLBACK_WIDTH);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [internalSelectedIdx, setInternalSelectedIdx] = useState<number | null>(null);
  const [tableOpen, setTableOpen] = useState(false);

  // Brush drag state (in bin indices) + synchronous ref for rapid pointer drags
  const [brushDrag, setBrushDrag] = useState<{ startIdx: number; endIdx: number } | null>(null);
  const [brushSelection, setBrushSelection] = useState<[number, number] | null>(null);
  const brushDragRef = useRef<{ startIdx: number; endIdx: number } | null>(null);

  const isSelectedControlled = controlledSelectedIdx !== undefined;
  const selectedIdx = isSelectedControlled ? controlledSelectedIdx : internalSelectedIdx;

  // Measure responsive container width
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth || el.getBoundingClientRect().width;
      if (w > 0) setContainerWidth(Math.max(240, Math.round(w)));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute bins & stats
  const bins = useMemo(() => {
    if (preBinned && preBinned.length > 0) {
      return normalizePreBinned(preBinned);
    }
    if (values && values.length > 0) {
      return computeHistogramBins(values, {
        binCount,
        binSize,
        method: binMethod,
        domain,
      });
    }
    return [];
  }, [binCount, binMethod, binSize, domain, preBinned, values]);

  const stats = useMemo(() => {
    if (values && values.length > 0 && (!preBinned || preBinned.length === 0)) {
      return computeHistogramStats(values);
    }
    return statsFromBins(bins);
  }, [bins, preBinned, values]);

  // Clear stale brush/selection when bin topology changes
  useEffect(() => {
    setHoveredIdx(null);
    setBrushSelection(null);
    setBrushDrag(null);
    if (!isSelectedControlled) {
      setInternalSelectedIdx(null);
    }
  }, [bins.length, isSelectedControlled]);

  const xMin = bins.length > 0 ? bins[0].x0 : 0;
  const xMax = bins.length > 0 ? bins[bins.length - 1].x1 : 1;
  const xSpan = Math.max(xMax - xMin, 1e-9);
  const totalSamples = stats?.count ?? 0;

  // Average bin width used to scale PDF density onto count / percentage Y-axis
  const avgBinWidth = bins.length > 0 ? xSpan / bins.length : 1;

  // Compute KDE curve points in current metric's Y space
  const kdeCurve = useMemo(() => {
    if (!showDensityCurve || bins.length < 2 || totalSamples <= 0) return [];
    const kdeSamples =
      values && values.length > 0 && (!preBinned || preBinned.length === 0)
        ? values
            .filter((v) => typeof v === "number" && Number.isFinite(v))
            .map((x) => ({ x, weight: 1 }))
        : bins.filter((b) => b.count > 0).map((b) => ({ x: b.mid, weight: b.count }));

    const rawKde = computeGaussianKdePoints(
      kdeSamples,
      xMin,
      xMax,
      stats?.stdDev ?? xSpan * 0.16,
      totalSamples,
      56,
    );

    const scaleFactor =
      metric === "density"
        ? 1
        : metric === "percentage"
          ? 100 * avgBinWidth
          : totalSamples * avgBinWidth;

    return rawKde.map((pt) => ({ x: pt.x, yVal: pt.density * scaleFactor }));
  }, [
    avgBinWidth,
    bins,
    metric,
    preBinned,
    showDensityCurve,
    stats?.stdDev,
    totalSamples,
    values,
    xMax,
    xMin,
    xSpan,
  ]);

  // Y scale
  const maxBarY = useMemo(
    () => bins.reduce((m, b) => Math.max(m, getBinMetricValue(b, metric)), 0),
    [bins, metric],
  );
  const maxKdeY = useMemo(
    () => kdeCurve.reduce((m, p) => Math.max(m, p.yVal), 0),
    [kdeCurve],
  );
  const yScale = useMemo(
    () => computeNiceScale(Math.max(maxBarY, maxKdeY * 1.04), 4),
    [maxBarY, maxKdeY],
  );

  // Reference markers (Mean / Median / Percentiles)
  const referenceLines = useMemo(() => {
    if (!stats || bins.length === 0) return [];
    const items: Array<{ id: string; label: string; value: number; color: string }> = [];
    if (showMean) {
      items.push({ id: "mean", label: `μ ${xFormatter(stats.mean)}`, value: stats.mean, color: "var(--star-spark)" });
    }
    if (showMedian) {
      items.push({ id: "median", label: `Med ${xFormatter(stats.median)}`, value: stats.median, color: "var(--star-accent-2)" });
    }
    if (percentiles && percentiles.length > 0) {
      const cleanSorted =
        values && values.length > 0 && (!preBinned || preBinned.length === 0)
          ? values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b)
          : null;
      for (const p of percentiles) {
        if (!Number.isFinite(p) || p <= 0 || p >= 100) continue;
        const val = cleanSorted
          ? percentileFromSorted(cleanSorted, p)
          : p === 90
            ? stats.p90
            : p === 95
              ? stats.p95
              : p === 99
                ? stats.p99
                : stats.median;
        items.push({
          id: `p${p}`,
          label: `P${p} ${xFormatter(val)}`,
          value: val,
          color: "var(--star-warning)",
        });
      }
    }
    return items.filter((item) => item.value >= xMin && item.value <= xMax);
  }, [bins.length, percentiles, preBinned, showMean, showMedian, stats, values, xFormatter, xMax, xMin]);

  // SVG Layout geometry
  const marginTop = referenceLines.length > 0 ? 28 : 14;
  const marginBottom = xAxisLabel ? 42 : 28;
  const marginLeft = 46;
  const marginRight = showCumulative ? 42 : 14;
  const vbWidth = containerWidth;
  const vbHeight = Math.max(160, height);
  const plotWidth = Math.max(80, vbWidth - marginLeft - marginRight);
  const plotHeight = Math.max(60, vbHeight - marginTop - marginBottom);

  const mapX = useCallback(
    (xVal: number) => marginLeft + ((xVal - xMin) / xSpan) * plotWidth,
    [marginLeft, plotWidth, xMin, xSpan],
  );
  const mapY = useCallback(
    (yVal: number) => marginTop + plotHeight - (clamp(yVal, 0, yScale.max) / yScale.max) * plotHeight,
    [marginTop, plotHeight, yScale.max],
  );
  const mapCdfY = useCallback(
    (pct: number) => marginTop + plotHeight - (clamp(pct, 0, 100) / 100) * plotHeight,
    [marginTop, plotHeight],
  );

  // KDE SVG paths
  const { kdeStrokePath, kdeAreaPath } = useMemo(() => {
    if (kdeCurve.length < 2) return { kdeStrokePath: "", kdeAreaPath: "" };
    const pts = kdeCurve.map((pt) => ({ x: mapX(pt.x), y: mapY(pt.yVal) }));
    const stroke = buildSmoothCurvePath(pts);
    const baseline = marginTop + plotHeight;
    const area = `${stroke} L ${pts[pts.length - 1].x.toFixed(2)} ${baseline.toFixed(2)} L ${pts[0].x.toFixed(2)} ${baseline.toFixed(2)} Z`;
    return { kdeStrokePath: stroke, kdeAreaPath: area };
  }, [kdeCurve, mapX, mapY, marginTop, plotHeight]);

  // Cumulative (CDF) polyline path
  const cdfPath = useMemo(() => {
    if (!showCumulative || bins.length === 0) return "";
    const pts: Array<{ x: number; y: number }> = [
      { x: mapX(bins[0].x0), y: mapCdfY(0) },
      ...bins.map((b) => ({ x: mapX(b.x1), y: mapCdfY(b.cumulativePct) })),
    ];
    return pts
      .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
      .join(" ");
  }, [bins, mapCdfY, mapX, showCumulative]);

  // X-axis boundary ticks (stride automatically to avoid crowding)
  const xTickIndices = useMemo(() => {
    if (bins.length === 0) return [];
    const maxLabels = Math.max(3, Math.floor(plotWidth / 64));
    const totalEdges = bins.length + 1;
    const stride = Math.max(1, Math.ceil((totalEdges - 1) / (maxLabels - 1)));
    const idxs: number[] = [];
    for (let i = 0; i < totalEdges; i += stride) {
      idxs.push(i);
    }
    if (idxs[idxs.length - 1] !== totalEdges - 1) {
      if (totalEdges - 1 - idxs[idxs.length - 1] < stride * 0.45 && idxs.length > 1) {
        idxs[idxs.length - 1] = totalEdges - 1;
      } else {
        idxs.push(totalEdges - 1);
      }
    }
    return idxs;
  }, [bins.length, plotWidth]);

  // Collision-guarded horizontal pill positions for reference markers
  const placedRefLines = useMemo(() => {
    const sorted = referenceLines
      .map((item) => ({ ...item, x: mapX(item.value) }))
      .sort((a, b) => a.x - b.x);
    let lastLabelRight = -Infinity;
    return sorted.map((item) => {
      const estW = Math.max(46, item.label.length * 6.4 + 14);
      const halfW = estW * 0.5;
      let pillX = clamp(item.x, marginLeft + halfW, marginLeft + plotWidth - halfW);
      if (pillX - halfW < lastLabelRight + 6) {
        pillX = Math.min(marginLeft + plotWidth - halfW, lastLabelRight + 6 + halfW);
      }
      lastLabelRight = pillX + halfW;
      return { ...item, pillX, pillW: estW };
    });
  }, [mapX, marginLeft, plotWidth, referenceLines]);

  // Active brush index bounds
  const activeBrushBounds = useMemo<[number, number] | null>(() => {
    if (brushDrag) {
      return [
        Math.min(brushDrag.startIdx, brushDrag.endIdx),
        Math.max(brushDrag.startIdx, brushDrag.endIdx),
      ];
    }
    return brushSelection;
  }, [brushDrag, brushSelection]);

  const brushSummary = useMemo(() => {
    if (!activeBrushBounds || bins.length === 0) return null;
    const [lo, hi] = activeBrushBounds;
    const slice = bins.slice(lo, hi + 1);
    if (slice.length === 0) return null;
    const count = slice.reduce((acc, b) => acc + b.count, 0);
    const pct = totalSamples > 0 ? (count / totalSamples) * 100 : 0;
    return {
      lo,
      hi,
      x0: slice[0].x0,
      x1: slice[slice.length - 1].x1,
      count,
      pct,
      bins: slice,
    };
  }, [activeBrushBounds, bins, totalSamples]);

  // Floating Top-Layer tooltip for hovered/focused bin
  const activeBin = hoveredIdx !== null ? bins[hoveredIdx] ?? null : null;

  const getAnchorRect = useCallback(() => anchorRectRef.current, []);
  const handleTooltipOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen) {
      setHoveredIdx(null);
      anchorRectRef.current = null;
    }
  }, []);

  const floating = useOrbitalFloating({
    open: activeBin !== null,
    onOpenChange: handleTooltipOpenChange,
    getAnchorRect,
    placement: "top",
    align: "center",
    offset: 8,
    closeOnOutsideClick: false,
    closeOnEscape: true,
    restoreFocus: false,
  });

  const { updatePosition } = floating;

  useEffect(() => {
    if (activeBin !== null) {
      updatePosition();
    }
  }, [activeBin, updatePosition]);

  const activateBinTooltip = useCallback(
    (index: number) => {
      const bin = bins[index];
      if (!bin) return;
      const sx = mapX(bin.mid);
      const sy = mapY(getBinMetricValue(bin, metric));
      anchorRectRef.current = rectFromSvgCoords(svgRef.current, sx, sy, vbWidth, vbHeight);
      setHoveredIdx(index);
    },
    [bins, mapX, mapY, metric, vbHeight, vbWidth],
  );

  const clearTooltip = useCallback(() => {
    setHoveredIdx(null);
    anchorRectRef.current = null;
  }, []);

  const handleBinClick = useCallback(
    (bin: StarHistogramBin) => {
      const next = selectedIdx === bin.index ? null : bin.index;
      if (!isSelectedControlled) {
        setInternalSelectedIdx(next);
      }
      onBinSelect?.(next === null ? null : bin);
    },
    [isSelectedControlled, onBinSelect, selectedIdx],
  );

  const handleBarKeyDown = useCallback(
    (event: React.KeyboardEvent<SVGRectElement>, index: number) => {
      if (bins.length === 0) return;
      let nextIdx = -1;
      if (event.key === "ArrowRight") nextIdx = (index + 1) % bins.length;
      else if (event.key === "ArrowLeft") nextIdx = (index - 1 + bins.length) % bins.length;
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = bins.length - 1;
      else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleBinClick(bins[index]);
        return;
      } else if (event.key === "Escape") {
        clearTooltip();
        return;
      } else {
        return;
      }
      event.preventDefault();
      barRefs.current[nextIdx]?.focus();
      activateBinTooltip(nextIdx);
    },
    [activateBinTooltip, bins, clearTooltip, handleBinClick],
  );

  // Brush pointer handlers
  const commitBrush = useCallback(
    (drag: { startIdx: number; endIdx: number }) => {
      const lo = Math.min(drag.startIdx, drag.endIdx);
      const hi = Math.max(drag.startIdx, drag.endIdx);
      if (lo === hi) {
        setBrushDrag(null);
        return;
      }
      const nextBounds: [number, number] = [lo, hi];
      setBrushSelection(nextBounds);
      setBrushDrag(null);
      const matched = bins.slice(lo, hi + 1);
      if (matched.length > 0) {
        onRangeSelect?.([matched[0].x0, matched[matched.length - 1].x1], matched);
      }
    },
    [bins, onRangeSelect],
  );

  const clearBrush = useCallback(() => {
    brushDragRef.current = null;
    setBrushSelection(null);
    setBrushDrag(null);
    onRangeSelect?.(null, []);
  }, [onRangeSelect]);

  useEffect(() => {
    if (!brushable) return;
    const onWindowPointerUp = () => {
      const current = brushDragRef.current;
      if (!current) return;
      brushDragRef.current = null;
      commitBrush(current);
    };
    window.addEventListener("pointerup", onWindowPointerUp);
    return () => window.removeEventListener("pointerup", onWindowPointerUp);
  }, [brushable, commitBrush]);

  const resolvedYAxisLabel =
    yAxisLabel ?? (metric === "percentage" ? "占比 (%)" : metric === "density" ? "概率密度" : "频数");
  const resolvedAriaLabel = ariaLabel ?? title ?? "分布直方图";
  const unitSuffix = unit ? ` ${unit}` : "";

  return (
    <figure
      data-surface={surface}
      className={cn(
        "star-surface-panel flex min-w-0 w-full flex-col gap-3 rounded-[var(--star-radius)] p-[calc(1rem*var(--star-density-scale))] sm:p-[calc(1.25rem*var(--star-density-scale))]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {/* Header */}
      {(title || subtitle || showDataTableToggle || brushSummary) ? (
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            {title ? (
              <figcaption className="text-[14px] font-medium text-[var(--star-text)]">
                {title}
              </figcaption>
            ) : null}
            {subtitle ? (
              <p className="mt-0.5 text-[12px] text-[var(--star-text-muted)]">{subtitle}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {brushSummary ? (
              <div
                data-brush-summary="true"
                className="inline-flex items-center gap-1.5 rounded-[var(--star-radius-control)] border border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] px-2 py-1 text-[11px] text-[var(--star-text)]"
              >
                <span className="font-star-mono tabular-nums">
                  [{xFormatter(brushSummary.x0)}, {xFormatter(brushSummary.x1)}){unitSuffix} ·{" "}
                  {brushSummary.count} ({brushSummary.pct.toFixed(1)}%)
                </span>
                <button
                  type="button"
                  onClick={clearBrush}
                  aria-label="清除刷选区间"
                  className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-muted)] transition-colors hover:text-[var(--star-text)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            {showDataTableToggle && bins.length > 0 ? (
              <button
                type="button"
                aria-expanded={tableOpen}
                aria-controls={tableId}
                onClick={() => setTableOpen((prev) => !prev)}
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--star-radius-control)] border px-2.5 text-[11.5px] font-medium transition-colors",
                  tableOpen
                    ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] text-[var(--star-text)]"
                    : "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text)_3%,transparent)] text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                )}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>数据表</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Compact Statistical Telemetry Strip */}
      {showStats && stats ? (
        <div
          data-histogram-stats="true"
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-[var(--star-hairline)] py-2 text-[11.5px]"
        >
          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[var(--star-text-faint)]">样本 N</span>
            <span className="font-star-mono font-medium text-[var(--star-text)] tabular-nums">
              {stats.count}
            </span>
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[var(--star-text-faint)]">均值 μ</span>
            <span className="font-star-mono font-medium text-[var(--star-spark)] tabular-nums">
              {xFormatter(stats.mean)}
              {unitSuffix}
            </span>
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[var(--star-text-faint)]">中位 Med</span>
            <span className="font-star-mono font-medium text-[var(--star-text)] tabular-nums">
              {xFormatter(stats.median)}
              {unitSuffix}
            </span>
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[var(--star-text-faint)]">标准差 σ</span>
            <span className="font-star-mono font-medium text-[var(--star-text-muted)] tabular-nums">
              {xFormatter(stats.stdDev)}
              {unitSuffix}
            </span>
          </span>
          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[var(--star-text-faint)]">P95</span>
            <span className="font-star-mono font-medium text-[var(--star-warning)] tabular-nums">
              {xFormatter(stats.p95)}
              {unitSuffix}
            </span>
          </span>
          <span className="font-star-mono ml-auto text-[10.5px] uppercase tracking-[0.12em] text-[var(--star-text-faint)] tabular-nums">
            {bins.length} BINS{brushable ? " · 拖拽刷选" : ""}
          </span>
        </div>
      ) : null}

      {/* Main Plot Area */}
      <div ref={containerRef} className="relative min-w-0 w-full select-none">
        {bins.length === 0 ? (
          <DeepVoidEmpty
            preset="empty"
            size="sm"
            title="暂无分布样本"
            description="传入连续数值数组 values 或分箱数据 bins 即可生成星域分布直方图。"
            className="py-8"
          />
        ) : (
          <svg
            ref={svgRef}
            role="img"
            aria-label={resolvedAriaLabel}
            viewBox={`0 0 ${vbWidth} ${vbHeight}`}
            className="block h-auto w-full overflow-visible"
            onPointerLeave={clearTooltip}
          >
            <defs>
              {/* Default theme accent vertical bar gradient */}
              <linearGradient id={`${uid}-bar-accent`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="var(--star-spark)" stopOpacity="0.92" />
                <stop offset="28%" stopColor="var(--star-accent)" stopOpacity="0.72" />
                <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0.16" />
              </linearGradient>

              {/* Spectral palette gradients */}
              {SPECTRAL_STOPS.map((stopColor, idx) => (
                <linearGradient
                  key={idx}
                  id={`${uid}-bar-spec-${idx}`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="var(--star-spark)" stopOpacity="0.9" />
                  <stop offset="26%" stopColor={stopColor} stopOpacity="0.78" />
                  <stop offset="100%" stopColor={stopColor} stopOpacity="0.16" />
                </linearGradient>
              ))}

              {/* KDE nebula underglow */}
              <linearGradient id={`${uid}-kde-fill`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="var(--star-accent-2)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--star-accent-2)" stopOpacity="0" />
              </linearGradient>

              {/* Active brush range wash */}
              <linearGradient id={`${uid}-brush-fill`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0.06" />
              </linearGradient>
            </defs>

            {/* Horizontal gridlines + Left Y ticks */}
            {yScale.ticks.map((tick, idx) => {
              const y = mapY(tick);
              return (
                <g key={`y-${idx}`}>
                  {showGrid ? (
                    <line
                      x1={marginLeft}
                      y1={y}
                      x2={marginLeft + plotWidth}
                      y2={y}
                      stroke={idx === 0 ? "var(--star-hairline-strong)" : "var(--star-hairline)"}
                      strokeDasharray={idx === 0 ? undefined : "2 4"}
                      strokeWidth={1}
                    />
                  ) : null}
                  <text
                    x={marginLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="font-star-mono fill-[var(--star-text-faint)] text-[10px] tabular-nums"
                  >
                    {metric === "percentage"
                      ? `${Number(tick.toFixed(1))}%`
                      : metric === "density"
                        ? tick >= 1
                          ? tick.toFixed(1)
                          : tick.toFixed(2)
                        : defaultFormatX(tick)}
                  </text>
                </g>
              );
            })}

            {/* Optional Right Y ticks for CDF (0%..100%) */}
            {showCumulative
              ? [0, 50, 100].map((pct) => {
                  const y = mapCdfY(pct);
                  return (
                    <text
                      key={`cdf-y-${pct}`}
                      x={marginLeft + plotWidth + 7}
                      y={y + 3.5}
                      textAnchor="start"
                      className="font-star-mono fill-[var(--star-accent-2)] text-[9.5px] tabular-nums opacity-85"
                    >
                      {pct}%
                    </text>
                  );
                })
              : null}

            {/* Y-axis label */}
            <text
              x={marginLeft - 8}
              y={marginTop - 10}
              textAnchor="end"
              className="font-star-mono fill-[var(--star-text-faint)] text-[9.5px]"
            >
              {resolvedYAxisLabel}
            </text>

            {/* Active Brush Selection Band */}
            {brushSummary ? (
              <rect
                data-brush-band="true"
                x={mapX(brushSummary.x0)}
                y={marginTop}
                width={Math.max(2, mapX(brushSummary.x1) - mapX(brushSummary.x0))}
                height={plotHeight}
                fill={`url(#${uid}-brush-fill)`}
                stroke="color-mix(in oklab, var(--star-accent) 62%, transparent)"
                strokeWidth={1}
                rx={4}
                className="pointer-events-none forced-colors:stroke-[Highlight]"
              />
            ) : null}

            {/* Contiguous Histogram Columns */}
            {bins.map((bin, idx) => {
              const x0Px = mapX(bin.x0);
              const x1Px = mapX(bin.x1);
              const rawW = Math.max(2, x1Px - x0Px);
              // Contiguous 1px hairline seam between adjacent bins (true histogram look)
              const gap = rawW > 5 ? 1 : 0.4;
              const barX = x0Px + gap * 0.5;
              const barW = Math.max(1.5, rawW - gap);
              const yVal = getBinMetricValue(bin, metric);
              const barTop = mapY(yVal);
              const barH = Math.max(0, marginTop + plotHeight - barTop);

              const isHovered = hoveredIdx === idx;
              const isSelected = selectedIdx === idx;
              const inBrush =
                activeBrushBounds !== null &&
                idx >= activeBrushBounds[0] &&
                idx <= activeBrushBounds[1];
              const isDimmed =
                (hoveredIdx !== null && !isHovered) ||
                (activeBrushBounds !== null && !inBrush && !isHovered);

              const spectralIdx =
                bins.length <= 1
                  ? 1
                  : Math.min(SPECTRAL_STOPS.length - 1, Math.floor((idx / (bins.length - 1)) * SPECTRAL_STOPS.length));
              const fillId =
                colorMode === "spectral" ? `${uid}-bar-spec-${spectralIdx}` : `${uid}-bar-accent`;
              const barTone = getBinColor(idx, bins.length, colorMode);

              return (
                <g key={`bin-${idx}`}>
                  {/* Luminous Column */}
                  {barH > 0 ? (
                    <motion.rect
                      data-histogram-bar="true"
                      data-selected={isSelected || inBrush ? "true" : undefined}
                      x={barX}
                      width={barW}
                      rx={Math.min(2.5, barW * 0.25)}
                      fill={`url(#${fillId})`}
                      stroke={
                        isHovered || isSelected || inBrush
                          ? "var(--star-spark)"
                          : "color-mix(in oklab, var(--star-border-strong) 45%, transparent)"
                      }
                      strokeWidth={isHovered || isSelected ? 1.2 : 0.5}
                      initial={
                        isReduced
                          ? { y: barTop, height: barH, opacity: 1 }
                          : { y: marginTop + plotHeight, height: 0, opacity: 0.4 }
                      }
                      animate={{
                        y: barTop,
                        height: barH,
                        opacity: isDimmed ? 0.36 : 1,
                      }}
                      transition={
                        isReduced
                          ? { duration: 0 }
                          : {
                              duration: 0.34,
                              delay: Math.min(idx * 0.014, 0.2),
                              ease: [0.16, 1, 0.3, 1],
                              opacity: { duration: 0.14 },
                            }
                      }
                      className="pointer-events-none forced-colors:fill-[Highlight] forced-colors:stroke-[CanvasText]"
                    />
                  ) : null}

                  {/* Glowing Starlight Crest Cap on Populated Bins */}
                  {barH > 2 ? (
                    <line
                      x1={barX + 0.5}
                      y1={barTop + 0.75}
                      x2={barX + barW - 0.5}
                      y2={barTop + 0.75}
                      stroke={isHovered || isSelected ? "var(--star-spark)" : barTone}
                      strokeWidth={isHovered || isSelected ? 2.2 : 1.4}
                      strokeLinecap="round"
                      opacity={isDimmed ? 0.32 : isHovered || isSelected ? 1 : 0.9}
                      className="pointer-events-none forced-colors:hidden"
                    />
                  ) : null}

                  {/* Full-Height Interactive Hit & Keyboard Focus Target */}
                  <rect
                    ref={(el) => {
                      barRefs.current[idx] = el;
                    }}
                    role="button"
                    tabIndex={
                      (hoveredIdx ?? selectedIdx ?? 0) === idx ? 0 : -1
                    }
                    aria-label={`区间 ${xFormatter(bin.x0)} 至 ${xFormatter(bin.x1)}${unitSuffix}，频数 ${bin.count}，占比 ${bin.percentage.toFixed(1)}%`}
                    aria-describedby={isHovered ? tooltipId : undefined}
                    aria-pressed={isSelected || inBrush || undefined}
                    x={x0Px}
                    y={marginTop}
                    width={rawW}
                    height={plotHeight}
                    fill="transparent"
                    className={cn(
                      "cursor-pointer outline-none focus-visible:stroke-[var(--star-accent)] focus-visible:stroke-2",
                      brushable && "cursor-crosshair",
                    )}
                    onPointerEnter={() => {
                      activateBinTooltip(idx);
                      if (brushable && brushDragRef.current) {
                        const next = { ...brushDragRef.current, endIdx: idx };
                        brushDragRef.current = next;
                        setBrushDrag(next);
                      }
                    }}
                    onPointerMove={() => {
                      if (brushable && brushDragRef.current && brushDragRef.current.endIdx !== idx) {
                        const next = { ...brushDragRef.current, endIdx: idx };
                        brushDragRef.current = next;
                        setBrushDrag(next);
                      }
                    }}
                    onPointerDown={(e) => {
                      if (!brushable || (typeof e.button === "number" && e.button !== 0)) return;
                      const next = { startIdx: idx, endIdx: idx };
                      brushDragRef.current = next;
                      setBrushDrag(next);
                    }}
                    onPointerUp={() => {
                      const current = brushDragRef.current;
                      if (brushable && current) {
                        brushDragRef.current = null;
                        commitBrush(current);
                      }
                    }}
                    onClick={() => handleBinClick(bin)}
                    onFocus={() => activateBinTooltip(idx)}
                    onBlur={clearTooltip}
                    onKeyDown={(e) => handleBarKeyDown(e, idx)}
                  />
                </g>
              );
            })}

            {/* Hover vertical optical reticle */}
            {activeBin ? (
              <line
                x1={mapX(activeBin.mid)}
                y1={marginTop}
                x2={mapX(activeBin.mid)}
                y2={marginTop + plotHeight}
                stroke="color-mix(in oklab, var(--star-spark) 45%, transparent)"
                strokeDasharray="2 3"
                strokeWidth={1}
                className="pointer-events-none forced-colors:hidden"
              />
            ) : null}

            {/* Smooth Gaussian KDE Spectral Density Curve */}
            {showDensityCurve && kdeStrokePath ? (
              <g data-kde-curve="true" className="pointer-events-none">
                <path
                  d={kdeAreaPath}
                  fill={`url(#${uid}-kde-fill)`}
                  className="forced-colors:hidden"
                />
                <motion.path
                  d={kdeStrokePath}
                  fill="none"
                  stroke="color-mix(in oklab, var(--star-accent-2) 55%, transparent)"
                  strokeWidth={isVivid ? 5 : 3.5}
                  strokeLinecap="round"
                  initial={isReduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.72 }}
                  transition={
                    isReduced
                      ? { duration: 0 }
                      : { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="forced-colors:hidden"
                />
                <motion.path
                  d={kdeStrokePath}
                  fill="none"
                  stroke="var(--star-spark)"
                  strokeWidth={1.65}
                  strokeLinecap="round"
                  initial={isReduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.96 }}
                  transition={
                    isReduced
                      ? { duration: 0 }
                      : { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="forced-colors:stroke-[Highlight]"
                />
              </g>
            ) : null}

            {/* Optional Cumulative Distribution (CDF) Curve */}
            {showCumulative && cdfPath ? (
              <motion.path
                data-cdf-curve="true"
                d={cdfPath}
                fill="none"
                stroke="var(--star-accent-2)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                strokeLinecap="round"
                initial={isReduced ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.9 }}
                transition={
                  isReduced
                    ? { duration: 0 }
                    : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
                }
                className="pointer-events-none forced-colors:stroke-[CanvasText]"
              />
            ) : null}

            {/* Reference Statistical Hairlines (Mean / Median / Percentiles) */}
            {placedRefLines.map((refLine) => (
              <g
                key={refLine.id}
                data-ref-line={refLine.id}
                className="pointer-events-none"
              >
                <line
                  x1={refLine.x}
                  y1={marginTop - 4}
                  x2={refLine.x}
                  y2={marginTop + plotHeight}
                  stroke={refLine.color}
                  strokeWidth={1.15}
                  strokeDasharray={refLine.id === "mean" ? "3 3" : "2 3"}
                  opacity={0.82}
                />
                <rect
                  x={refLine.pillX - refLine.pillW * 0.5}
                  y={marginTop - 23}
                  width={refLine.pillW}
                  height={16}
                  rx={4}
                  fill="color-mix(in oklab, var(--star-bg-elevated) 92%, black 8%)"
                  stroke="color-mix(in oklab, var(--star-border-strong) 80%, transparent)"
                  strokeWidth={0.75}
                />
                <text
                  x={refLine.pillX}
                  y={marginTop - 12}
                  textAnchor="middle"
                  fill={refLine.color}
                  className="font-star-mono text-[9.5px] font-medium tabular-nums"
                >
                  {refLine.label}
                </text>
              </g>
            ))}

            {/* Continuous X-Axis Boundary Ticks */}
            {xTickIndices.map((edgeIdx) => {
              const edgeVal =
                edgeIdx < bins.length ? bins[edgeIdx].x0 : bins[bins.length - 1].x1;
              const x = mapX(edgeVal);
              const anchor =
                edgeIdx === 0 ? "start" : edgeIdx === bins.length ? "end" : "middle";
              return (
                <g key={`x-edge-${edgeIdx}`}>
                  <line
                    x1={x}
                    y1={marginTop + plotHeight}
                    x2={x}
                    y2={marginTop + plotHeight + 4}
                    stroke="var(--star-hairline-strong)"
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={marginTop + plotHeight + 16}
                    textAnchor={anchor}
                    className="font-star-mono fill-[var(--star-text-faint)] text-[10px] tabular-nums"
                  >
                    {xFormatter(edgeVal)}
                  </text>
                </g>
              );
            })}

            {/* Optional X-Axis Label */}
            {xAxisLabel ? (
              <text
                x={marginLeft + plotWidth * 0.5}
                y={vbHeight - 4}
                textAnchor="middle"
                className="font-star-mono fill-[var(--star-text-muted)] text-[10.5px]"
              >
                {xAxisLabel}
              </text>
            ) : null}
          </svg>
        )}
      </div>

      {/* Top-Layer Floating Telemetry Tooltip */}
      <OrbitalLayer
        open={activeBin !== null}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={{
          ...floating.floatingStyle,
          pointerEvents: "none",
        }}
        dataState={activeBin ? "open" : "closed"}
        className="pointer-events-none"
      >
        {activeBin ? (
          <div
            id={tooltipId}
            role="tooltip"
            data-side={floating.resolvedSide}
            className={cn(
              "pointer-events-none min-w-[164px] max-w-[260px] rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-2 text-xs leading-snug text-[var(--star-text)] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.88)] backdrop-blur-md",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            )}
          >
            <div className="font-star-mono mb-1.5 border-b border-[var(--star-hairline)] pb-1 font-medium text-[var(--star-text)] tabular-nums">
              [{xFormatter(activeBin.x0)}, {xFormatter(activeBin.x1)}){unitSuffix}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--star-text-muted)]">频数</span>
                <span className="font-star-mono font-medium text-[var(--star-text)] tabular-nums">
                  {activeBin.count}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--star-text-muted)]">占比</span>
                <span className="font-star-mono font-medium text-[var(--star-spark)] tabular-nums">
                  {activeBin.percentage.toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--star-text-muted)]">累计占比</span>
                <span className="font-star-mono font-medium text-[var(--star-accent-2)] tabular-nums">
                  {activeBin.cumulativePct.toFixed(1)}%
                </span>
              </div>
              {metric === "density" ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[var(--star-text-muted)]">概率密度</span>
                  <span className="font-star-mono font-medium text-[var(--star-text)] tabular-nums">
                    {valueFormatter(activeBin.density, "density")}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </OrbitalLayer>

      {/* Accessible Data Table */}
      {tableOpen && bins.length > 0 ? (
        <div
          id={tableId}
          className="overflow-x-auto rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_55%,transparent)]"
        >
          <table className="w-full border-collapse text-left text-[12px]">
            <caption className="sr-only">{resolvedAriaLabel}分箱明细数据表</caption>
            <thead>
              <tr className="border-b border-[var(--star-hairline)] text-[var(--star-text-faint)]">
                <th scope="col" className="px-3 py-2 font-medium">
                  区间{unit ? ` (${unit})` : ""}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  频数
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  占比
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  累计占比
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  密度
                </th>
              </tr>
            </thead>
            <tbody>
              {bins.map((bin) => (
                <tr
                  key={bin.index}
                  className="border-b border-[var(--star-hairline)] last:border-b-0"
                >
                  <th
                    scope="row"
                    className="font-star-mono px-3 py-1.5 font-normal text-[var(--star-text)] tabular-nums"
                  >
                    [{xFormatter(bin.x0)}, {xFormatter(bin.x1)})
                  </th>
                  <td className="font-star-mono px-3 py-1.5 text-right text-[var(--star-text)] tabular-nums">
                    {bin.count}
                  </td>
                  <td className="font-star-mono px-3 py-1.5 text-right text-[var(--star-text-muted)] tabular-nums">
                    {bin.percentage.toFixed(1)}%
                  </td>
                  <td className="font-star-mono px-3 py-1.5 text-right text-[var(--star-text-muted)] tabular-nums">
                    {bin.cumulativePct.toFixed(1)}%
                  </td>
                  <td className="font-star-mono px-3 py-1.5 text-right text-[var(--star-text-faint)] tabular-nums">
                    {valueFormatter(bin.density, "density")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </figure>
  );
}
