import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Focus, Folder, RefreshCw } from "lucide-react";
import { StarCometTrail } from "./star-node-canvas";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";
import {
  getStarNodeToneColor,
  StarGlyph,
  StarNodeCard,
  type StarNodeCardProps,
  StarNodeMetricField,
  type StarNodePortDef,
  StarNodeSliderField,
  StarNodeToggleField,
  type StarNodeTone,
  stopNodePointer,
  useStarNodeAppearance,
} from "./star-node-card";

/* -------------------------------------------------------------------------- */
/*                 1. StarImageSourceNode — sequence catalogue                */
/* -------------------------------------------------------------------------- */

export interface StarImageSourceBucket {
  label: string;
  count: number;
  tone?: StarNodeTone;
}

export interface StarImageSourceNodeProps extends Omit<StarNodeCardProps, "children"> {
  folderName: string;
  folderPath?: string;
  buckets?: StarImageSourceBucket[];
  summaryLeft?: string;
  summaryRight?: string;
  filterLabel?: string;
  filterEnabled?: boolean;
  onFilterChange?: (enabled: boolean) => void;
  children?: React.ReactNode;
}

export function StarImageSourceNode({
  folderName,
  folderPath,
  buckets = [],
  summaryLeft,
  summaryRight,
  filterLabel,
  filterEnabled = true,
  onFilterChange,
  tone = "info",
  badge = "Catalog",
  ports,
  children,
  ...rest
}: StarImageSourceNodeProps) {
  const defaultPorts: StarNodePortDef[] = ports ?? [
    { id: "seq-out", side: "right", label: "序列输出", offsetPercent: 50, tone: "info" },
    { id: "meta-out", side: "bottom", label: "路径索引输出", offsetPercent: 50, tone: "info" },
  ];

  return (
    <StarNodeCard tone={tone} badge={badge} ports={defaultPorts} {...rest}>
      <div className="flex items-center gap-2.5 rounded-[var(--star-radius-sm)] border border-[var(--star-node-line)] bg-[rgba(3,5,11,0.55)] px-2.5 py-2">
        <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--star-node-c-info)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-star-mono text-[11.5px] text-[var(--star-node-ink)]">{folderName}</p>
          {folderPath ? (
            <p className="truncate font-star-mono text-[10px] text-[var(--star-node-ink-faint)]">{folderPath}</p>
          ) : null}
        </div>
        <StarGlyph color="var(--star-node-c-success)" size={9} />
      </div>

      {buckets.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          {buckets.map((bucket) => {
            const c = getStarNodeToneColor(bucket.tone ?? "info");
            return (
              <span key={bucket.label} className="inline-flex items-center gap-1.5 font-star-mono text-[10.5px]">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c, boxShadow: `0 0 5px ${c}` }} />
                <span className="text-[var(--star-node-ink-muted)]">{bucket.label}</span>
                <span className="text-[var(--star-node-ink)]">{bucket.count}</span>
              </span>
            );
          })}
        </div>
      ) : null}

      {summaryLeft || summaryRight ? (
        <div className="flex items-center justify-between gap-2 font-star-mono text-[10.5px]">
          <span className="truncate text-[var(--star-node-ink-faint)]">{summaryLeft}</span>
          {summaryRight ? <span className="shrink-0 text-[var(--star-node-c-success)]">{summaryRight}</span> : null}
        </div>
      ) : null}

      {filterLabel && onFilterChange ? (
        <StarNodeToggleField label={filterLabel} checked={filterEnabled} onChange={onFilterChange} tone="warning" />
      ) : null}

      {children}
    </StarNodeCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                  2. StarImageProcessNode — processing plate                */
/* -------------------------------------------------------------------------- */

export interface StarImageSliderParam {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export interface StarImageProcessNodeProps extends Omit<StarNodeCardProps, "children"> {
  engine?: string;
  sliders?: StarImageSliderParam[];
  onSliderChange?: (paramId: string, value: number) => void;
  progressLabel?: string;
  durationLabel?: string;
  progress?: number;
  children?: React.ReactNode;
}

export function StarImageProcessNode({
  engine = "GPU 32F",
  sliders = [],
  onSliderChange,
  progressLabel = "处理进度 64/64",
  durationLabel,
  progress = 100,
  tone = "success",
  badge,
  ports,
  children,
  ...rest
}: StarImageProcessNodeProps) {
  const defaultPorts: StarNodePortDef[] = ports ?? [
    { id: "in", side: "left", label: "图像输入", offsetPercent: 50, tone },
    { id: "out", side: "right", label: "图像输出", offsetPercent: 50, tone },
  ];

  return (
    <StarNodeCard tone={tone} badge={badge ?? engine} ports={defaultPorts} {...rest}>
      {sliders.map((param) => (
        <StarNodeSliderField
          key={param.id}
          label={param.label}
          value={param.value}
          min={param.min}
          max={param.max}
          step={param.step}
          unit={param.unit}
          tone="warning"
          onChange={(next) => onSliderChange?.(param.id, next)}
        />
      ))}
      {children}
      {progressLabel || durationLabel ? (
        <StarNodeMetricField
          label={progressLabel}
          value={durationLabel ?? `${Math.round(progress)}%`}
          percent={progress}
          tone={tone}
        />
      ) : null}
    </StarNodeCard>
  );
}

/* -------------------------------------------------------------------------- */
/*            3. StarImageSequenceNode — orbit track batch container          */
/* -------------------------------------------------------------------------- */

export interface StarImageSequenceNodeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  loopTag?: string;
  title: string;
  frameCounter?: string;
  /** Number of processed frames (lights up stars on the frame rail). */
  frameIndex?: number;
  frameTotal?: number;
  /** 0–100 batch progress (derived from frameIndex when omitted). */
  progress?: number;
  modeLabel?: string;
  onModeClick?: () => void;
  /** Animate the comet orbiting the track (default true). */
  running?: boolean;
  tone?: StarNodeTone;
  appearance?: StarNodeCardProps["appearance"];
  x?: number;
  y?: number;
  width?: number | string;
  height?: number | string;
}

function roundedTrackPath(w: number, h: number, r: number) {
  const i = 0.75;
  const rr = Math.max(4, Math.min(r, w / 2 - i, h / 2 - i));
  return [
    `M ${rr} ${i}`,
    `H ${w - rr}`,
    `A ${rr - i} ${rr - i} 0 0 1 ${w - i} ${rr}`,
    `V ${h - rr}`,
    `A ${rr - i} ${rr - i} 0 0 1 ${w - rr} ${h - i}`,
    `H ${rr}`,
    `A ${rr - i} ${rr - i} 0 0 1 ${i} ${h - rr}`,
    `V ${rr}`,
    `A ${rr - i} ${rr - i} 0 0 1 ${rr} ${i}`,
    "Z",
  ].join(" ");
}

export function StarImageSequenceNode({
  loopTag = "FOR-EACH",
  title,
  frameCounter,
  frameIndex,
  frameTotal = 18,
  progress,
  modeLabel,
  onModeClick,
  running = true,
  tone = "warning",
  appearance: appearanceProp,
  x,
  y,
  width = 580,
  height = 468,
  className,
  style,
  children,
  ...rest
}: StarImageSequenceNodeProps) {
  const appearance = useStarNodeAppearance(appearanceProp);
  const { isReduced } = useStarMotion();
  const uid = useId().replace(/:/g, "");
  const toneColor = getStarNodeToneColor(tone);
  const isPositioned = typeof x === "number" && typeof y === "number";

  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({
    w: typeof width === "number" ? width : 560,
    h: typeof height === "number" ? height : 320,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const done =
    typeof frameIndex === "number"
      ? Math.max(0, Math.min(frameTotal, frameIndex))
      : Math.round(((progress ?? 0) / 100) * frameTotal);
  const pct = typeof progress === "number" ? Math.max(0, Math.min(100, progress)) : (done / frameTotal) * 100;
  const track = roundedTrackPath(size.w, size.h, 30);
  const trackR = Math.min(30, size.w / 2, size.h / 2);
  const perimeter = 2 * (size.w - 2 * trackR) + 2 * (size.h - 2 * trackR) + 2 * Math.PI * trackR;

  return (
    <div
      ref={ref}
      role="region"
      aria-label={`图像序列容器：${title}`}
      data-node-appearance={appearance}
      data-node-kind="sequence"
      style={{
        width,
        height,
        ...(isPositioned ? { position: "absolute", left: x, top: y } : undefined),
        ...style,
      }}
      className={cn("relative", className)}
      {...rest}
    >
      {/* Orbit track, nebula wash & orbiting comet */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        viewBox={`0 0 ${size.w} ${size.h}`}
        preserveAspectRatio="none"
      >
        <defs>
          <radialGradient id={`seq-neb-${uid}`} cx="50%" cy="55%" r="62%">
            <stop offset="0%" stopColor="#8b7cf6" stopOpacity="0.09" />
            <stop offset="55%" stopColor="#4f6fd8" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={track} fill={`url(#seq-neb-${uid})`} />
        <path
          d={track}
          fill="none"
          stroke={toneColor}
          strokeOpacity={0.28}
          strokeWidth={1}
          strokeDasharray="1.5 7"
          strokeLinecap="round"
        />
        {running && !isReduced ? (
          <StarCometTrail d={track} length={perimeter} color={toneColor} durationSec={16} tailPx={70} />
        ) : null}
      </svg>

      {/* Header: loop tag · title · frame-star rail · mode */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="inline-flex shrink-0 items-center gap-1 font-star-mono text-[10px] tracking-[0.12em]"
            style={{ color: toneColor }}
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            {loopTag}
          </span>
          <span className="truncate text-[12.5px] font-medium text-[var(--star-node-ink)]">{title}</span>
          {frameCounter ? (
            <span className="shrink-0 font-star-mono text-[10.5px] text-[var(--star-node-ink-faint)]">{frameCounter}</span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div
            role="progressbar"
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="图像序列批处理进度"
            className="flex items-center gap-[3px]"
          >
            {Array.from({ length: frameTotal }, (_, i) => {
              const lit = i < done;
              const current = i === done && done < frameTotal;
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className={cn("h-[3px] w-[3px] rounded-full", current && !isReduced && "star-node-running-pulse")}
                  style={{
                    backgroundColor: lit ? toneColor : current ? "#ffffff" : "rgba(160,180,255,0.18)",
                    boxShadow: lit ? `0 0 4px ${toneColor}` : current ? "0 0 6px #ffffff" : undefined,
                  }}
                />
              );
            })}
          </div>
          {modeLabel ? (
            onModeClick ? (
              <button
                type="button"
                data-star-no-pan="true"
                onPointerDown={stopNodePointer}
                onClick={(e) => {
                  e.stopPropagation();
                  onModeClick();
                }}
                className="font-star-mono text-[10.5px] text-[var(--star-node-ink-muted)] transition-colors hover:text-[var(--star-node-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
              >
                {modeLabel}
              </button>
            ) : (
              <span className="font-star-mono text-[10.5px] text-[var(--star-node-ink-muted)]">{modeLabel}</span>
            )
          ) : null}
        </div>
      </div>

      {children ? <div className="relative z-10 px-5 pt-4 pb-5">{children}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*               4. StarImagePreviewNode — eyepiece field-of-view grid        */
/* -------------------------------------------------------------------------- */

export interface StarImagePreviewFrame {
  id: string;
  name: string;
  metric?: string;
  status: "rendered" | "raw";
  statusLabel?: string;
  imageSrc?: string;
  seed?: number;
}

export interface StarImagePreviewNodeProps extends Omit<StarNodeCardProps, "children"> {
  frames: StarImagePreviewFrame[];
  columns?: 2 | 3;
  selectedFrameId?: string | null;
  onSelectFrame?: (frameId: string) => void;
  onFocusFrame?: (frameId: string) => void;
  previewFilter?: string;
  footerSummary?: string;
  focusButtonLabel?: string;
  children?: React.ReactNode;
}

/** Procedural deep-sky thumbnail: linear raw frame vs. stretched colour nebula. */
function DeepSkyThumb({ rendered, seed = 0, filter }: { rendered: boolean; seed?: number; filter?: string }) {
  const uid = useId().replace(/:/g, "");
  const cx = 48 + ((seed * 7) % 9) - 4;
  const cy = 50 + ((seed * 5) % 9) - 4;
  const rot = -28 + seed * 11;
  const stars = Array.from({ length: 16 }, (_, i) => {
    const sx = (i * 37 + seed * 23) % 96 + 2;
    const sy = (i * 53 + seed * 31) % 96 + 2;
    const big = (i + seed) % 7 === 0;
    return { sx, sy, r: big ? 1.3 : 0.55 + ((i * 13) % 5) * 0.1, warm: (i + seed) % 4 === 0 };
  });

  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="h-full w-full" style={filter ? { filter } : undefined}>
      <defs>
        <filter id={`b6-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`b2-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>
      <rect width="100" height="100" fill={rendered ? "#05060d" : "#0b0c0e"} />
      {rendered ? (
        <g transform={`rotate(${rot} ${cx} ${cy})`}>
          <ellipse cx={cx} cy={cy} rx="34" ry="22" fill="#ff5d8f" opacity="0.38" filter={`url(#b6-${uid})`} />
          <ellipse cx={cx + 6} cy={cy - 3} rx="22" ry="14" fill="#a46bff" opacity="0.35" filter={`url(#b6-${uid})`} />
          <ellipse cx={cx - 2} cy={cy + 1} rx="14" ry="9" fill="#4fd8e8" opacity="0.55" filter={`url(#b2-${uid})`} />
          <ellipse cx={cx} cy={cy} rx="6" ry="4" fill="#fff4e6" opacity="0.9" filter={`url(#b2-${uid})`} />
          <path d={`M ${cx - 18} ${cy + 8} Q ${cx - 4} ${cy + 2} ${cx + 10} ${cy + 12}`} stroke="#05060d" strokeWidth="3.5" fill="none" opacity="0.55" filter={`url(#b2-${uid})`} />
        </g>
      ) : (
        <ellipse cx={cx} cy={cy} rx="18" ry="12" fill="#9a9ca3" opacity="0.26" filter={`url(#b6-${uid})`} transform={`rotate(${rot} ${cx} ${cy})`} />
      )}
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={s.sx}
          cy={s.sy}
          r={s.r}
          fill={rendered ? (s.warm ? "#ffe2b8" : "#eaf1ff") : "#c8cacf"}
          opacity={rendered ? 0.9 : 0.6}
        />
      ))}
    </svg>
  );
}

export function StarImagePreviewNode({
  frames,
  columns = 3,
  selectedFrameId,
  onSelectFrame,
  onFocusFrame,
  previewFilter,
  footerSummary,
  focusButtonLabel = "暗房聚焦",
  tone = "info",
  badge = "Live 3×2",
  ports,
  children,
  ...rest
}: StarImagePreviewNodeProps) {
  const renderedCount = frames.filter((f) => f.status === "rendered").length;
  const activeId = selectedFrameId ?? frames[0]?.id;
  const defaultPorts: StarNodePortDef[] = ports ?? [
    { id: "preview-in", side: "left", label: "预览输入", offsetPercent: 50, tone: "warning" },
  ];

  return (
    <StarNodeCard
      tone={tone}
      badge={badge}
      ports={defaultPorts}
      footer={
        <>
          <span className="truncate font-star-mono text-[10px] text-[var(--star-node-ink-faint)]">
            {footerSummary ?? `已渲染 ${renderedCount}/${frames.length} · 双击缩略图聚焦`}
          </span>
          {onFocusFrame && activeId ? (
            <button
              type="button"
              data-star-no-pan="true"
              onPointerDown={stopNodePointer}
              onClick={(e) => {
                e.stopPropagation();
                onFocusFrame(activeId);
              }}
              className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-[rgba(255,208,138,0.42)] bg-[rgba(255,208,138,0.08)] px-2.5 text-[11px] text-[var(--star-node-gold)] transition-colors hover:bg-[rgba(255,208,138,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
            >
              <Focus className="h-3 w-3" aria-hidden="true" />
              <span>{focusButtonLabel}</span>
            </button>
          ) : null}
        </>
      }
      {...rest}
    >
      <div className={cn("grid gap-2", columns === 2 ? "grid-cols-2" : "grid-cols-3")}>
        {frames.map((frame, idx) => {
          const isRendered = frame.status === "rendered";
          const isSelected = activeId === frame.id;
          const statusText = frame.statusLabel ?? (isRendered ? "成片" : "原片");
          return (
            <button
              key={frame.id}
              type="button"
              data-star-no-pan="true"
              aria-pressed={isSelected}
              aria-label={`预览帧 ${frame.name}（${statusText}）`}
              onPointerDown={stopNodePointer}
              onClick={(e) => {
                e.stopPropagation();
                onSelectFrame?.(frame.id);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onFocusFrame?.(frame.id);
              }}
              style={{
                borderColor: isSelected ? "rgba(255,208,138,0.7)" : "var(--star-node-line)",
                boxShadow: isSelected ? "0 0 0 2px rgba(255,208,138,0.1), 0 0 14px -4px rgba(255,208,138,0.4)" : undefined,
              }}
              className="group/tile relative flex min-w-0 flex-col overflow-hidden rounded-[var(--star-radius-sm)] border bg-[var(--star-node-space)] text-left transition-[border-color,box-shadow] duration-200 hover:border-[var(--star-node-line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
            >
              <span className="relative block aspect-[4/3] w-full overflow-hidden">
                {frame.imageSrc ? (
                  <img
                    src={frame.imageSrc}
                    alt=""
                    className="h-full w-full object-cover"
                    style={isRendered && previewFilter ? { filter: previewFilter } : undefined}
                  />
                ) : (
                  <DeepSkyThumb rendered={isRendered} seed={frame.seed ?? idx} filter={isRendered ? previewFilter : undefined} />
                )}
                <span
                  className="absolute top-1 right-1 inline-flex items-center gap-0.5 rounded-full px-1.5 py-px font-star-mono text-[9px] leading-tight"
                  style={
                    isRendered
                      ? { color: "var(--star-node-c-success)", background: "rgba(3,5,11,0.72)", border: "1px solid rgba(127,224,200,0.4)" }
                      : { color: "var(--star-node-ink-muted)", background: "rgba(3,5,11,0.72)", border: "1px solid var(--star-node-line)" }
                  }
                >
                  {isRendered ? <Check className="h-2 w-2" aria-hidden="true" /> : null}
                  {statusText}
                </span>
              </span>
              <span className="flex items-center justify-between gap-1 border-t border-[var(--star-node-line)] px-1.5 py-1 font-star-mono text-[9.5px] leading-none">
                <span className={isSelected ? "truncate text-[var(--star-node-ink)]" : "truncate text-[var(--star-node-ink-muted)]"}>{frame.name}</span>
                {frame.metric ? <span className="shrink-0 text-[var(--star-node-ink-faint)]">{frame.metric}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
      {children}
    </StarNodeCard>
  );
}

/* -------------------------------------------------------------------------- */
/*              5. StarImageBatchOutputNode — export dry-run manifest         */
/* -------------------------------------------------------------------------- */

export interface StarImageOutputEntry {
  id: string;
  sourcePattern: string;
  targetPath: string;
  count: number;
  tone?: "info" | "danger";
}

export interface StarImageBatchOutputNodeProps extends Omit<StarNodeCardProps, "children"> {
  subtitleLeft?: string;
  statusText?: string;
  entries: StarImageOutputEntry[];
  secondaryLabel?: string;
  primaryLabel?: string;
  undoLabel?: string;
  onSecondaryAction?: () => void;
  onPrimaryAction?: () => void;
  onUndoAction?: () => void;
  children?: React.ReactNode;
}

const GHOST_BTN =
  "h-7 rounded-full border border-[var(--star-node-line)] text-[11px] text-[var(--star-node-ink-muted)] transition-colors hover:border-[var(--star-node-line-strong)] hover:text-[var(--star-node-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]";

export function StarImageBatchOutputNode({
  subtitleLeft = "输出路径预览 (0 冲突)",
  statusText = "预演就绪",
  entries,
  secondaryLabel = "预演",
  primaryLabel = "执行导出",
  undoLabel = "撤销",
  onSecondaryAction,
  onPrimaryAction,
  onUndoAction,
  tone = "info",
  badge = "Export",
  ports,
  children,
  ...rest
}: StarImageBatchOutputNodeProps) {
  const defaultPorts: StarNodePortDef[] = ports ?? [
    { id: "in-top", side: "top", label: "源索引输入", offsetPercent: 50, tone: "info" },
  ];

  return (
    <StarNodeCard tone={tone} badge={badge} ports={defaultPorts} {...rest}>
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="truncate text-[var(--star-node-ink-muted)]">{subtitleLeft}</span>
        <span className="inline-flex shrink-0 items-center gap-1 font-star-mono text-[10.5px] text-[var(--star-node-c-info)]">
          <StarGlyph color="var(--star-node-c-info)" size={8} />
          {statusText}
        </span>
      </div>

      <div className="flex flex-col">
        {entries.map((entry) => {
          const pathColor = entry.tone === "danger" ? "var(--star-node-c-danger)" : "var(--star-node-c-info)";
          return (
            <div key={entry.id} className="flex flex-col gap-0.5 border-l border-[var(--star-node-line)] py-1 pl-2.5 font-star-mono">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="truncate text-[var(--star-node-ink)]">{entry.sourcePattern}</span>
                <span className="shrink-0 text-[var(--star-node-ink-faint)]">{entry.count}</span>
              </div>
              <span className="truncate text-[10px]" style={{ color: pathColor }}>
                → {entry.targetPath}
              </span>
            </div>
          );
        })}
      </div>

      {children}

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          data-star-no-pan="true"
          onPointerDown={stopNodePointer}
          onClick={(e) => {
            e.stopPropagation();
            onSecondaryAction?.();
          }}
          className={GHOST_BTN}
        >
          {secondaryLabel}
        </button>
        <button
          type="button"
          data-star-no-pan="true"
          onPointerDown={stopNodePointer}
          onClick={(e) => {
            e.stopPropagation();
            onPrimaryAction?.();
          }}
          className="h-7 rounded-full border border-[rgba(255,208,138,0.5)] bg-[rgba(255,208,138,0.12)] text-[11px] text-[var(--star-node-gold)] transition-colors hover:bg-[rgba(255,208,138,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
        >
          {primaryLabel}
        </button>
        <button
          type="button"
          data-star-no-pan="true"
          onPointerDown={stopNodePointer}
          onClick={(e) => {
            e.stopPropagation();
            onUndoAction?.();
          }}
          className={GHOST_BTN}
        >
          {undoLabel}
        </button>
      </div>
    </StarNodeCard>
  );
}
