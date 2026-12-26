import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  type StarDensity,
  type StarSurfaceStyle,
  useStarDensity,
  useStarMotion,
} from "./star-provider";

/* -------------------------------------------------------------------------- */
/*                Star-Chart Darkroom — shared types & contexts               */
/* -------------------------------------------------------------------------- */

export type StarNodeAppearance = "observatory" | "constellation";

export type StarNodeTone = "accent" | "info" | "success" | "warning" | "danger" | "nebula";

export type StarNodeStatus = "idle" | "running" | "success" | "warning" | "error" | "paused";

export type StarNodePortSide = "left" | "right" | "top" | "bottom";

export interface StarNodePortDef {
  id: string;
  side: StarNodePortSide;
  /** Accessible label (also used as tooltip). */
  label: string;
  /** Offset percentage along the side edge (0–100, default 50). */
  offsetPercent?: number;
  /** Fixed pixel offset from the top/left edge (overrides offsetPercent). */
  offsetPx?: number;
  tone?: StarNodeTone;
  connected?: boolean;
  showLabel?: boolean;
}

export const StarNodeAppearanceContext = createContext<StarNodeAppearance>("observatory");
export const StarNodeScaleContext = createContext<number>(1);

export function useStarNodeAppearance(override?: StarNodeAppearance): StarNodeAppearance {
  const inherited = useContext(StarNodeAppearanceContext);
  return override ?? inherited;
}

/** Independent deep-space star-colour palette (stellar temperature inspired). */
const TONE_COLOR_MAP: Record<StarNodeTone, string> = {
  accent: "var(--star-node-c-accent)",
  info: "var(--star-node-c-info)",
  success: "var(--star-node-c-success)",
  warning: "var(--star-node-c-warning)",
  danger: "var(--star-node-c-danger)",
  nebula: "var(--star-node-c-nebula)",
};

export function getStarNodeToneColor(tone: StarNodeTone = "info"): string {
  return TONE_COLOR_MAP[tone] ?? "var(--star-node-c-info)";
}

/** Prevents inner control interaction from panning the canvas or dragging the node. */
export function stopNodePointer(e: React.SyntheticEvent) {
  e.stopPropagation();
}

/** Four-point diffraction star path in a 16×16 box. */
export const STAR_GLYPH_PATH =
  "M8 0.6C8.45 5.7 10.3 7.55 15.4 8C10.3 8.45 8.45 10.3 8 15.4C7.55 10.3 5.7 8.45 0.6 8C5.7 7.55 7.55 5.7 8 0.6Z";

export interface StarGlyphProps {
  color: string;
  size?: number;
  glow?: boolean;
  twinkle?: boolean;
  className?: string;
}

/** Small four-point star used as status marker, port core and decoration. */
export function StarGlyph({ color, size = 10, glow = true, twinkle = false, className }: StarGlyphProps) {
  const { isReduced } = useStarMotion();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width={size}
      height={size}
      className={cn("shrink-0", twinkle && !isReduced && "star-node-running-pulse", className)}
      style={glow ? { filter: `drop-shadow(0 0 3px ${color})` } : undefined}
    >
      <path d={STAR_GLYPH_PATH} fill={color} />
      <circle cx="8" cy="8" r="1.3" fill="#ffffff" opacity="0.9" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*                         StarNodePort (star socket)                         */
/* -------------------------------------------------------------------------- */

export interface StarNodePortProps extends StarNodePortDef {
  onPortClick?: (portId: string, side: StarNodePortSide) => void;
  className?: string;
}

export function StarNodePort({
  id,
  side,
  label,
  offsetPercent = 50,
  offsetPx,
  tone = "info",
  connected = true,
  showLabel = false,
  onPortClick,
  className,
}: StarNodePortProps) {
  const color = getStarNodeToneColor(tone);
  const along = typeof offsetPx === "number" ? `${offsetPx}px` : `${offsetPercent}%`;

  const posStyle: React.CSSProperties =
    side === "left"
      ? { left: -6, top: along, transform: "translateY(-50%)" }
      : side === "right"
        ? { right: -6, top: along, transform: "translateY(-50%)" }
        : side === "top"
          ? { top: -6, left: along, transform: "translateX(-50%)" }
          : { bottom: -6, left: along, transform: "translateX(-50%)" };

  return (
    <button
      type="button"
      data-star-no-pan="true"
      data-port-id={id}
      data-port-side={side}
      data-port-connected={connected ? "true" : "false"}
      aria-label={label}
      title={label}
      style={posStyle}
      onPointerDown={stopNodePointer}
      onClick={(e) => {
        e.stopPropagation();
        onPortClick?.(id, side);
      }}
      className={cn(
        "group/port absolute z-20 flex h-3 w-3 cursor-crosshair items-center justify-center rounded-full",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-[11px] w-[11px] items-center justify-center rounded-full border transition-transform duration-150 group-hover/port:scale-125"
        style={{
          backgroundColor: "var(--star-node-space)",
          borderColor: `color-mix(in oklab, ${color} 55%, transparent)`,
        }}
      >
        <span
          className="h-[3.5px] w-[3.5px] rounded-full"
          style={{
            backgroundColor: connected ? color : "transparent",
            border: connected ? undefined : `1px solid ${color}`,
            boxShadow: connected ? `0 0 6px ${color}` : undefined,
          }}
        />
      </span>
      {showLabel ? (
        <span
          className={cn(
            "pointer-events-none absolute whitespace-nowrap font-star-mono text-[10px] text-[var(--star-node-ink-muted)]",
            side === "left" && "left-4",
            side === "right" && "right-4",
            side === "top" && "top-4",
            side === "bottom" && "bottom-4",
          )}
        >
          {label}
        </span>
      ) : null}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*                         StarNodeToolbar & Button                           */
/* -------------------------------------------------------------------------- */

export interface StarNodeToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  visible?: boolean;
  ariaLabel?: string;
}

export function StarNodeToolbar({
  visible,
  ariaLabel = "节点快捷操作",
  className,
  children,
  ...rest
}: StarNodeToolbarProps) {
  return (
    <div
      data-star-no-pan="true"
      data-visible={visible ? "true" : undefined}
      role="toolbar"
      aria-label={ariaLabel}
      onPointerDown={stopNodePointer}
      className={cn("star-node-toolbar-slot absolute -top-9 right-0 z-30", className)}
      {...rest}
    >
      <div className="star-node-toolbar flex items-center gap-0.5 rounded-full px-1 py-0.5">
        {children}
      </div>
    </div>
  );
}

export interface StarNodeToolbarButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tone?: StarNodeTone;
}

export function StarNodeToolbarButton({
  active = false,
  tone,
  className,
  onClick,
  children,
  ...rest
}: StarNodeToolbarButtonProps) {
  const toneColor = tone ? getStarNodeToneColor(tone) : "var(--star-node-gold)";
  return (
    <button
      type="button"
      data-star-no-pan="true"
      onPointerDown={stopNodePointer}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      style={active ? { color: toneColor, background: `color-mix(in oklab, ${toneColor} 14%, transparent)` } : undefined}
      className={cn(
        "inline-flex h-6 items-center justify-center gap-1 rounded-full px-2 text-[11px]",
        "text-[var(--star-node-ink-muted)] transition-colors hover:text-[var(--star-node-ink)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*                     StarNodeCard (observatory plate)                       */
/* -------------------------------------------------------------------------- */

export interface StarNodeCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onSelect"> {
  nodeId?: string;
  title: React.ReactNode;
  /** Quiet right-aligned mono engine tag (e.g. `CoreML`, `GPU 32F`). */
  badge?: React.ReactNode;
  appearance?: StarNodeAppearance;
  tone?: StarNodeTone;
  status?: StarNodeStatus;
  selected?: boolean;
  dimmed?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  x?: number;
  y?: number;
  width?: number | string;
  draggable?: boolean;
  onPositionChange?: (x: number, y: number) => void;
  onSelect?: () => void;
  ports?: StarNodePortDef[];
  onPortClick?: (portId: string, side: StarNodePortSide) => void;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  surface?: StarSurfaceStyle;
  density?: StarDensity;
  ariaLabel?: string;
}

export function StarNodeCard({
  nodeId,
  title,
  badge,
  appearance: appearanceProp,
  tone = "success",
  status = "idle",
  selected = false,
  dimmed = false,
  collapsed = false,
  onCollapsedChange,
  x,
  y,
  width = 256,
  draggable = false,
  onPositionChange,
  onSelect,
  ports,
  onPortClick,
  toolbar,
  footer,
  surface,
  density: densityProp,
  ariaLabel,
  className,
  style,
  children,
  onPointerMove,
  onPointerDown,
  onKeyDown,
  ...rest
}: StarNodeCardProps) {
  const appearance = useStarNodeAppearance(appearanceProp);
  const canvasScale = useContext(StarNodeScaleContext);
  const { density: globalDensity } = useStarDensity();
  const effectiveDensity = densityProp ?? globalDensity;

  const toneColor = getStarNodeToneColor(tone);
  const isPositioned = typeof x === "number" && typeof y === "number";

  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const handleCardPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragRef.current && onPositionChange && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        const dx = (e.clientX - dragRef.current.startClientX) / (canvasScale || 1);
        const dy = (e.clientY - dragRef.current.startClientY) / (canvasScale || 1);
        onPositionChange(
          Math.round(dragRef.current.originX + dx),
          Math.round(dragRef.current.originY + dy),
        );
      }
      onPointerMove?.(e);
    },
    [canvasScale, onPointerMove, onPositionChange],
  );

  const handleCardPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      onSelect?.();
      onPointerDown?.(e);
      if (!draggable || !onPositionChange || !isPositioned) return;
      if (typeof e.button === "number" && e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-star-no-pan="true"], button, input, textarea, select, a, [role="listbox"]')) {
        return;
      }
      e.stopPropagation();
      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: Number.isFinite(e.clientX) ? e.clientX : 0,
        startClientY: Number.isFinite(e.clientY) ? e.clientY : 0,
        originX: x,
        originY: y,
      };
      setDragging(true);
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // jsdom compatibility
      }
    },
    [draggable, isPositioned, onPointerDown, onPositionChange, onSelect, x, y],
  );

  const handleCardPointerEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    try {
      e.currentTarget.releasePointerCapture?.(dragRef.current.pointerId);
    } catch {
      // ignore
    }
    dragRef.current = null;
    setDragging(false);
  }, []);

  const handleCardKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.();
        } else if (
          draggable &&
          onPositionChange &&
          isPositioned &&
          (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown")
        ) {
          e.preventDefault();
          const step = e.shiftKey ? 48 : 16;
          const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
          const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
          onPositionChange(x + dx, y + dy);
        }
      }
      onKeyDown?.(e);
    },
    [draggable, isPositioned, onKeyDown, onPositionChange, onSelect, x, y],
  );

  const padX = effectiveDensity === "compact" ? "px-3" : effectiveDensity === "relaxed" ? "px-4" : "px-3.5";
  const resolvedAriaLabel = ariaLabel ?? (typeof title === "string" ? title : "星图节点");

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={resolvedAriaLabel}
      data-node-id={nodeId}
      data-node-appearance={appearance}
      data-node-tone={tone}
      data-node-status={status}
      data-selected={selected ? "true" : "false"}
      data-dragging={dragging ? "true" : "false"}
      data-surface={surface}
      data-density={densityProp}
      onPointerDown={handleCardPointerDown}
      onPointerMove={handleCardPointerMove}
      onPointerUp={handleCardPointerEnd}
      onPointerCancel={handleCardPointerEnd}
      onKeyDown={handleCardKeyDown}
      style={
        {
          "--node-tone": toneColor,
          width,
          ...(isPositioned ? { position: "absolute", left: x, top: y } : undefined),
          ...(status === "running" && !selected ? { borderColor: "var(--star-node-running-border)" } : undefined),
          ...style,
        } as React.CSSProperties
      }
      className={cn(
        "star-node-card rounded-[var(--star-radius)] outline-none",
        "focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]",
        draggable && isPositioned && (dragging ? "z-30 cursor-grabbing" : "cursor-grab"),
        selected && "z-20",
        dimmed && "opacity-45",
        className,
      )}
      {...rest}
    >
      {toolbar}

      {ports?.map((port) => (
        <StarNodePort key={port.id} {...port} tone={port.tone ?? tone} onPortClick={onPortClick} />
      ))}

      {/* Header: star marker + title + engine tag */}
      <div className={cn("flex items-center justify-between gap-2 py-2.5", padX)}>
        <div className="flex min-w-0 items-center gap-2">
          <StarGlyph color={toneColor} size={10} twinkle={status === "running"} />
          <h3 className="truncate text-[12.5px] font-medium tracking-[0.01em] text-[var(--star-node-ink)]">
            {title}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {badge ? (
            <span className="font-star-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--star-node-ink-faint)]">
              {badge}
            </span>
          ) : null}
          {onCollapsedChange ? (
            <button
              type="button"
              data-star-no-pan="true"
              aria-expanded={!collapsed}
              aria-label={collapsed ? "展开节点内容" : "折叠节点内容"}
              onPointerDown={stopNodePointer}
              onClick={(e) => {
                e.stopPropagation();
                onCollapsedChange(!collapsed);
              }}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--star-node-ink-faint)] transition-colors hover:text-[var(--star-node-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
            >
              {collapsed ? <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          ) : null}
        </div>
      </div>

      {(!collapsed && children) || footer ? (
        <div
          aria-hidden="true"
          className="h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, var(--star-node-line-strong) 18%, var(--star-node-line-strong) 82%, transparent 100%)",
          }}
        />
      ) : null}

      {!collapsed && children ? <div className={cn("flex flex-col gap-3 py-3", padX)}>{children}</div> : null}

      {footer ? (
        <div className={cn("flex items-center justify-between gap-2 border-t border-[var(--star-node-line)] py-2 text-[11px]", padX)}>
          {footer}
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                    Instrument-grade pointer-safe controls                  */
/* -------------------------------------------------------------------------- */

export interface StarNodeParamRowProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
}

export function StarNodeParamRow({ label, className, children, ...rest }: StarNodeParamRowProps) {
  return (
    <div
      data-star-no-pan="true"
      onPointerDown={stopNodePointer}
      className={cn("flex items-center justify-between gap-2 text-[11.5px]", className)}
      {...rest}
    >
      <span className="truncate text-[var(--star-node-ink-muted)]">{label}</span>
      <div className="shrink-0 font-star-mono text-[var(--star-node-ink)]">{children}</div>
    </div>
  );
}

export interface StarNodeSliderFieldProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  tone?: StarNodeTone;
  disabled?: boolean;
  onChange: (value: number) => void;
  className?: string;
}

export function StarNodeSliderField({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  tone = "warning",
  disabled = false,
  onChange,
  className,
}: StarNodeSliderFieldProps) {
  const inputId = useId();
  const thumbColor = getStarNodeToneColor(tone);
  const formatted = Number.isInteger(step) ? String(value) : value.toFixed(2).replace(/\.?0+$/, "");

  return (
    <div data-star-no-pan="true" onPointerDown={stopNodePointer} className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-baseline justify-between gap-2 text-[11.5px]">
        <label htmlFor={inputId} className="truncate text-[var(--star-node-ink-muted)]">
          {label}
        </label>
        <span className="font-star-mono text-[11px] tabular-nums text-[var(--star-node-ink)]">
          {formatted}
          <span className="text-[var(--star-node-ink-faint)]">{unit}</span>
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onPointerDown={stopNodePointer}
        onChange={(e) => onChange(Number(e.target.value))}
        className="star-node-range"
        style={
          {
            "--control-value": value,
            "--attr-min": min,
            "--attr-max": max,
            "--node-range-accent": thumbColor,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

export interface StarNodeToggleFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  checkedLabel?: string;
  uncheckedLabel?: string;
  tone?: StarNodeTone;
  disabled?: boolean;
  className?: string;
}

export function StarNodeToggleField({
  label,
  checked,
  onChange,
  checkedLabel = "已开启",
  uncheckedLabel = "已关闭",
  tone = "warning",
  disabled = false,
  className,
}: StarNodeToggleFieldProps) {
  const toneColor = getStarNodeToneColor(tone);
  return (
    <div data-star-no-pan="true" onPointerDown={stopNodePointer} className={cn("flex items-center justify-between gap-2 text-[11px]", className)}>
      <span className="truncate text-[var(--star-node-ink-muted)]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onPointerDown={stopNodePointer}
        onClick={(e) => {
          e.stopPropagation();
          onChange(!checked);
        }}
        style={
          checked
            ? {
                color: toneColor,
                borderColor: `color-mix(in oklab, ${toneColor} 45%, transparent)`,
                background: `color-mix(in oklab, ${toneColor} 10%, transparent)`,
              }
            : undefined
        }
        className={cn(
          "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 font-star-mono text-[10.5px] transition-colors",
          !checked && "border-[var(--star-node-line)] text-[var(--star-node-ink-faint)] hover:text-[var(--star-node-ink-muted)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]",
          disabled && "cursor-not-allowed opacity-45",
        )}
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: checked ? toneColor : "transparent",
            border: checked ? undefined : "1px solid var(--star-node-ink-faint)",
            boxShadow: checked ? `0 0 6px ${toneColor}` : undefined,
          }}
        />
        {checked ? checkedLabel : uncheckedLabel}
      </button>
    </div>
  );
}

export interface StarNodeSelectOption {
  value: string;
  label: string;
}

export interface StarNodeSelectFieldProps {
  label: string;
  value: string;
  options: StarNodeSelectOption[];
  onChange: (value: string) => void;
  tone?: StarNodeTone;
  disabled?: boolean;
  className?: string;
}

export function StarNodeSelectField({
  label,
  value,
  options,
  onChange,
  tone = "warning",
  disabled = false,
  className,
}: StarNodeSelectFieldProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();
  const toneColor = getStarNodeToneColor(tone);
  const current = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handleDocDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const handleDocKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handleDocDown);
    document.addEventListener("keydown", handleDocKey);
    return () => {
      document.removeEventListener("pointerdown", handleDocDown);
      document.removeEventListener("keydown", handleDocKey);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      data-star-no-pan="true"
      onPointerDown={stopNodePointer}
      className={cn("relative flex items-center justify-between gap-2 text-[11.5px]", className)}
    >
      <span className="truncate text-[var(--star-node-ink-muted)]">{label}</span>
      <div className="relative">
        <button
          type="button"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listboxId}
          disabled={disabled}
          onPointerDown={stopNodePointer}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((prev) => !prev);
          }}
          className={cn(
            "inline-flex h-6 max-w-[140px] items-center gap-1 rounded-full border border-[var(--star-node-line)] px-2.5 font-star-mono text-[10.5px] text-[var(--star-node-ink)]",
            "transition-colors hover:border-[var(--star-node-line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]",
            disabled && "cursor-not-allowed opacity-45",
          )}
        >
          <span className="truncate">{current?.label ?? value}</span>
          <ChevronDown className="h-3 w-3 shrink-0 text-[var(--star-node-ink-faint)]" aria-hidden="true" />
        </button>
        {open ? (
          <div
            id={listboxId}
            role="listbox"
            aria-label={label}
            data-star-no-pan="true"
            onPointerDown={stopNodePointer}
            className="star-node-toolbar absolute top-[calc(100%+4px)] right-0 z-40 min-w-[132px] rounded-[var(--star-radius-sm)] p-1"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onPointerDown={stopNodePointer}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-[var(--star-radius-xs)] px-2 py-1 text-left font-star-mono text-[11px] text-[var(--star-node-ink-muted)] transition-colors hover:bg-[rgba(160,180,255,0.08)] hover:text-[var(--star-node-ink)]"
                  style={isSelected ? { color: "var(--star-node-ink)" } : undefined}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected ? <Check className="h-3 w-3 shrink-0" style={{ color: toneColor }} aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export interface StarNodeMetricFieldProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  /** Optional 0–100 fill percent → hairline track with a glowing star head. */
  percent?: number;
  tone?: StarNodeTone;
  className?: string;
}

export function StarNodeMetricField({
  label,
  value,
  unit,
  percent,
  tone = "success",
  className,
}: StarNodeMetricFieldProps) {
  const toneColor = getStarNodeToneColor(tone);
  const clamped = typeof percent === "number" ? Math.max(0, Math.min(100, percent)) : undefined;

  return (
    <div data-star-no-pan="true" onPointerDown={stopNodePointer} className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2 font-star-mono text-[10.5px]">
        <span className="truncate text-[var(--star-node-ink-faint)]">{label}</span>
        <span className="tabular-nums text-[var(--star-node-ink-muted)]">
          {value}
          {unit ? <span className="ml-0.5">{unit}</span> : null}
        </span>
      </div>
      {clamped !== undefined ? (
        <div
          role="progressbar"
          aria-valuenow={Math.round(clamped)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
          className="relative h-px w-full bg-[var(--star-node-line)]"
        >
          <div
            className="absolute inset-y-0 left-0 transition-[width] duration-300"
            style={{
              width: `${clamped}%`,
              background: `linear-gradient(90deg, transparent 0%, color-mix(in oklab, ${toneColor} 70%, transparent) 100%)`,
            }}
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left] duration-300"
            style={{ left: `${clamped}%`, backgroundColor: "#ffffff", boxShadow: `0 0 6px 1px ${toneColor}` }}
          />
        </div>
      ) : null}
    </div>
  );
}
