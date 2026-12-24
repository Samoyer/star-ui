import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { CoronaPopover } from "./corona-popover";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface EphemerisRange {
  start: Date | null;
  end: Date | null;
}

export interface EphemerisPreset {
  label: string;
  value: Date | EphemerisRange | (() => Date | EphemerisRange);
}

interface EphemerisBaseProps {
  minDate?: Date;
  maxDate?: Date;
  disabledDate?: (date: Date) => boolean;
  presets?: EphemerisPreset[];
  locale?: string;
  showLunarPhase?: boolean;
  label?: string;
  helperText?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  id?: string;
  name?: string;
  className?: string;
}

export interface EphemerisSingleProps extends EphemerisBaseProps {
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date | null) => void;
}

export interface EphemerisRangeProps extends EphemerisBaseProps {
  mode: "range";
  value?: EphemerisRange;
  defaultValue?: EphemerisRange;
  onValueChange?: (range: EphemerisRange) => void;
}

export type EphemerisPickerProps = EphemerisSingleProps | EphemerisRangeProps;

const SYNODIC_MONTH = 29.530588;
const J2000_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const MS_PER_DAY = 86_400_000;

function toLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function compareDays(a: Date, b: Date): number {
  const diff = toLocalDay(a).getTime() - toLocalDay(b).getTime();
  return diff === 0 ? 0 : diff < 0 ? -1 : 1;
}

function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

function startOfWeekMonday(date: Date): Date {
  const offset = (date.getDay() + 6) % 7;
  return addDays(date, -offset);
}

function endOfWeekSunday(date: Date): Date {
  return addDays(startOfWeekMonday(date), 6);
}

function getMonthGrid(year: number, month: number): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const offset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

function isRangeValue(val: Date | EphemerisRange): val is EphemerisRange {
  return !(val instanceof Date);
}

function getLunarPhaseInfo(date: Date): { phase: number; label: string } {
  const utcNoon = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const daysSince = (utcNoon - J2000_NEW_MOON_MS) / MS_PER_DAY;
  const raw = ((daysSince % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const phase = raw / SYNODIC_MONTH;

  if (phase < 0.0625 || phase >= 0.9375) return { phase, label: "新月" };
  if (phase < 0.1875) return { phase, label: "峨眉月" };
  if (phase < 0.3125) return { phase, label: "上弦月" };
  if (phase < 0.4375) return { phase, label: "盈凸月" };
  if (phase < 0.5625) return { phase, label: "满月" };
  if (phase < 0.6875) return { phase, label: "亏凸月" };
  if (phase < 0.8125) return { phase, label: "下弦月" };
  return { phase, label: "残月" };
}

function LunarPhaseIcon({ date }: { date: Date }) {
  const { phase, label } = useMemo(() => getLunarPhaseInfo(date), [date]);
  const r = 5.5;
  const cx = 7;
  const cy = 7;
  // Illumination terminator curvature rx
  const cosPhase = Math.cos(phase * Math.PI * 2);
  const rx = Math.abs(cosPhase) * r;
  const isWaxing = phase <= 0.5;
  const isGibbous = phase > 0.25 && phase < 0.75;

  const pathD =
    phase < 0.04 || phase > 0.96
      ? ""
      : isWaxing
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${isGibbous ? 1 : 0} ${cx} ${cy - r} Z`
        : `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${isGibbous ? 0 : 1} ${cx} ${cy - r} Z`;

  return (
    <span
      title={`月相：${label}`}
      className="inline-flex items-center gap-1 rounded-full border border-[var(--star-hairline)] bg-[var(--star-surface)] px-1.5 py-0.5 text-[11px] text-[var(--star-text-muted)]"
    >
      <svg viewBox="0 0 14 14" className="h-3 w-3 shrink-0" aria-hidden="true">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="var(--star-bg-elevated)"
          stroke="var(--star-border-strong)"
          strokeWidth="0.9"
        />
        {pathD ? <path d={pathD} fill="var(--star-spark)" opacity="0.92" /> : null}
      </svg>
      <span>{label}</span>
    </span>
  );
}

const WEEKDAY_LABELS_ZH = ["一", "二", "三", "四", "五", "六", "日"];

export function EphemerisPicker(props: EphemerisPickerProps) {
  const {
    minDate,
    maxDate,
    disabledDate,
    presets,
    locale = "zh-CN",
    showLunarPhase = true,
    label,
    helperText,
    error,
    placeholder,
    disabled,
    required,
    clearable = false,
    id,
    name,
    className,
  } = props;

  const isRange = props.mode === "range";
  const autoId = useId();
  const field = useStarField();
  const { isReduced } = useStarMotion();

  const controlId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${controlId}-error` : helperText ? `${controlId}-helper` : undefined;
  const mergedDescribedBy = Array.from(
    new Set(
      [ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");

  const isInvalid = Boolean(error || field?.invalid);
  const resolvedRequired = required ?? field?.required ?? false;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;

  const today = useMemo(() => toLocalDay(new Date()), []);

  const [open, setOpen] = useState(false);

  // Internal uncontrolled state
  const [uncontrolledSingle, setUncontrolledSingle] = useState<Date | null>(() =>
    props.mode !== "range" && props.defaultValue ? toLocalDay(props.defaultValue) : null,
  );
  const [uncontrolledRange, setUncontrolledRange] = useState<EphemerisRange>(() => {
    if (props.mode === "range" && props.defaultValue) {
      return {
        start: props.defaultValue.start ? toLocalDay(props.defaultValue.start) : null,
        end: props.defaultValue.end ? toLocalDay(props.defaultValue.end) : null,
      };
    }
    return { start: null, end: null };
  });

  const singleValue =
    props.mode !== "range"
      ? props.value !== undefined
        ? props.value
          ? toLocalDay(props.value)
          : null
        : uncontrolledSingle
      : null;

  const rangeValue: EphemerisRange =
    props.mode === "range"
      ? props.value !== undefined
        ? {
            start: props.value.start ? toLocalDay(props.value.start) : null,
            end: props.value.end ? toLocalDay(props.value.end) : null,
          }
        : uncontrolledRange
      : { start: null, end: null };

  const initialAnchor = useMemo(() => {
    if (isRange) return rangeValue.start ?? rangeValue.end ?? today;
    return singleValue ?? today;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [viewYear, setViewYear] = useState(() => initialAnchor.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => initialAnchor.getMonth());
  const [focusedDate, setFocusedDate] = useState<Date>(() => initialAnchor);
  const [hoverDate, setHoverDate] = useState<Date | null>(null);

  const dayRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const pendingFocusKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const anchor = isRange ? rangeValue.start ?? rangeValue.end ?? today : singleValue ?? today;
    setViewYear(anchor.getFullYear());
    setViewMonth(anchor.getMonth());
    setFocusedDate(anchor);
    setHoverDate(null);
    pendingFocusKeyRef.current = dayKey(anchor);
    // Sync view anchor only when popover transitions open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || !pendingFocusKeyRef.current) return;
    const key = pendingFocusKeyRef.current;
    const el = dayRefs.current.get(key);
    if (el) {
      el.focus();
      pendingFocusKeyRef.current = null;
    }
  }, [open, viewYear, viewMonth, focusedDate]);

  const weekdayLabels = useMemo(() => {
    if (locale.toLowerCase().startsWith("zh")) return WEEKDAY_LABELS_ZH;
    const fmt = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)));
  }, [locale]);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
    [locale],
  );

  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "long",
      }).format(new Date(viewYear, viewMonth, 1)),
    [locale, viewYear, viewMonth],
  );

  const isDateDisabled = useCallback(
    (date: Date) => {
      if (minDate && compareDays(date, minDate) < 0) return true;
      if (maxDate && compareDays(date, maxDate) > 0) return true;
      if (disabledDate?.(date)) return true;
      return false;
    },
    [minDate, maxDate, disabledDate],
  );

  const commitSingle = (next: Date | null) => {
    if (props.mode === "range") return;
    if (props.value === undefined) {
      setUncontrolledSingle(next);
    }
    props.onValueChange?.(next);
  };

  const commitRange = (next: EphemerisRange) => {
    if (props.mode !== "range") return;
    if (props.value === undefined) {
      setUncontrolledRange(next);
    }
    props.onValueChange?.(next);
  };

  const handleSelectDay = (date: Date) => {
    if (resolvedDisabled || isDateDisabled(date)) return;
    const clean = toLocalDay(date);

    if (props.mode === "range") {
      if (!rangeValue.start || (rangeValue.start && rangeValue.end)) {
        commitRange({ start: clean, end: null });
        setHoverDate(null);
      } else {
        const ordered: EphemerisRange =
          compareDays(clean, rangeValue.start) < 0
            ? { start: clean, end: rangeValue.start }
            : { start: rangeValue.start, end: clean };
        commitRange(ordered);
        setHoverDate(null);
        setOpen(false);
      }
      return;
    }

    commitSingle(clean);
    setOpen(false);
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled) return;
    if (props.mode === "range") {
      commitRange({ start: null, end: null });
    } else {
      commitSingle(null);
    }
    setHoverDate(null);
  };

  const handlePresetClick = (preset: EphemerisPreset) => {
    if (resolvedDisabled) return;
    const raw = typeof preset.value === "function" ? preset.value() : preset.value;
    if (props.mode === "range") {
      if (isRangeValue(raw)) {
        commitRange({
          start: raw.start ? toLocalDay(raw.start) : null,
          end: raw.end ? toLocalDay(raw.end) : null,
        });
      } else {
        const d = toLocalDay(raw);
        commitRange({ start: d, end: d });
      }
    } else {
      if (isRangeValue(raw)) {
        commitSingle(raw.start ? toLocalDay(raw.start) : null);
      } else {
        commitSingle(toLocalDay(raw));
      }
    }
    setOpen(false);
  };

  const shiftFocusTo = (nextDate: Date) => {
    const clean = toLocalDay(nextDate);
    setFocusedDate(clean);
    if (clean.getFullYear() !== viewYear || clean.getMonth() !== viewMonth) {
      setViewYear(clean.getFullYear());
      setViewMonth(clean.getMonth());
    }
    pendingFocusKeyRef.current = dayKey(clean);
  };

  const handleGridKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, date: Date) => {
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        shiftFocusTo(addDays(date, -1));
        break;
      case "ArrowRight":
        event.preventDefault();
        shiftFocusTo(addDays(date, 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        shiftFocusTo(addDays(date, -7));
        break;
      case "ArrowDown":
        event.preventDefault();
        shiftFocusTo(addDays(date, 7));
        break;
      case "Home":
        event.preventDefault();
        shiftFocusTo(startOfWeekMonday(date));
        break;
      case "End":
        event.preventDefault();
        shiftFocusTo(endOfWeekSunday(date));
        break;
      case "PageUp": {
        event.preventDefault();
        const prev = new Date(date.getFullYear(), date.getMonth() - (event.shiftKey ? 12 : 1), Math.min(date.getDate(), 28));
        shiftFocusTo(prev);
        break;
      }
      case "PageDown": {
        event.preventDefault();
        const next = new Date(date.getFullYear(), date.getMonth() + (event.shiftKey ? 12 : 1), Math.min(date.getDate(), 28));
        shiftFocusTo(next);
        break;
      }
      case "Enter":
      case " ":
        event.preventDefault();
        handleSelectDay(date);
        break;
      default:
        break;
    }
  };

  const gridDays = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const weeks = useMemo(
    () => Array.from({ length: 6 }, (_, i) => gridDays.slice(i * 7, i * 7 + 7)),
    [gridDays],
  );

  const hasValue = isRange ? Boolean(rangeValue.start || rangeValue.end) : Boolean(singleValue);

  const displayText = isRange
    ? rangeValue.start && rangeValue.end
      ? `${dateFormatter.format(rangeValue.start)} → ${dateFormatter.format(rangeValue.end)}`
      : rangeValue.start
        ? `${dateFormatter.format(rangeValue.start)} → …`
        : ""
    : singleValue
      ? dateFormatter.format(singleValue)
      : "";

  const resolvedPlaceholder =
    placeholder ?? (isRange ? "选择起止日期…" : "选择观测日期…");

  const previewStart =
    isRange && rangeValue.start && !rangeValue.end && hoverDate
      ? compareDays(hoverDate, rangeValue.start) < 0
        ? hoverDate
        : rangeValue.start
      : rangeValue.start;

  const previewEnd =
    isRange && rangeValue.start && !rangeValue.end && hoverDate
      ? compareDays(hoverDate, rangeValue.start) < 0
        ? rangeValue.start
        : hoverDate
      : rangeValue.end;

  const lunarReference = singleValue ?? rangeValue.start ?? today;

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label ? (
        <label htmlFor={controlId} className="text-sm font-medium text-[var(--star-text)]">
          {label}
          {resolvedRequired ? (
            <>
              <span aria-hidden="true" className="ml-1 text-[11px] text-[var(--star-accent)]">
                ✦
              </span>
              <span className="sr-only">（必填）</span>
            </>
          ) : null}
        </label>
      ) : null}

      <div className="relative flex w-full items-center">
        <CoronaPopover
          open={open}
          onOpenChange={(next) => {
            if (resolvedDisabled && next) return;
            setOpen(next);
          }}
          side="bottom"
          align="start"
          offset={6}
          role="dialog"
          ariaLabel={label ?? (isRange ? "日期范围选择器" : "日期选择器")}
          contentClassName="w-[308px] p-3"
          trigger={
            <button
              id={controlId}
              type="button"
              disabled={resolvedDisabled}
              aria-invalid={isInvalid ? true : undefined}
              aria-required={resolvedRequired ? true : undefined}
              aria-describedby={mergedDescribedBy || undefined}
              className={cn(
                "flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] px-3.5 text-left text-sm backdrop-blur-md",
                "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
                "focus-visible:outline-none focus-visible:bg-[var(--star-surface-elevated)] disabled:cursor-not-allowed disabled:opacity-55",
                isInvalid
                  ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-visible:border-[var(--star-danger)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
                  : open
                    ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]"
                    : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
                clearable && hasValue && !resolvedDisabled ? "pr-9" : "pr-3.5",
              )}
            >
              <CalendarIcon
                className={cn(
                  "h-4 w-4 shrink-0 text-[var(--star-text-muted)]",
                  open && "text-[var(--star-accent)]",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate",
                  hasValue
                    ? "font-star-mono text-[13px] text-[var(--star-text)]"
                    : "text-[color-mix(in_oklab,var(--star-text-muted)_78%,transparent)]",
                )}
              >
                {displayText || resolvedPlaceholder}
              </span>
            </button>
          }
        >
          {/* Calendar header */}
          <div className="mb-2.5 flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label="上一年"
                onClick={() => {
                  const next = addMonths(viewYear, viewMonth, -12);
                  setViewYear(next.year);
                  setViewMonth(next.month);
                }}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] text-[var(--star-text-muted)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]"
              >
                <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="上个月"
                onClick={() => {
                  const next = addMonths(viewYear, viewMonth, -1);
                  setViewYear(next.year);
                  setViewMonth(next.month);
                }}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] text-[var(--star-text-muted)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex min-w-0 flex-col items-center gap-1">
              <span className="text-sm font-medium text-[var(--star-text)]">{monthTitle}</span>
              {showLunarPhase ? <LunarPhaseIcon date={lunarReference} /> : null}
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label="下个月"
                onClick={() => {
                  const next = addMonths(viewYear, viewMonth, 1);
                  setViewYear(next.year);
                  setViewMonth(next.month);
                }}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] text-[var(--star-text-muted)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="下一年"
                onClick={() => {
                  const next = addMonths(viewYear, viewMonth, 12);
                  setViewYear(next.year);
                  setViewMonth(next.month);
                }}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] text-[var(--star-text-muted)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]"
              >
                <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Calendar grid */}
          <div role="grid" aria-label={monthTitle} className="w-full">
            <div role="row" className="mb-1 grid grid-cols-7 text-center">
              {weekdayLabels.map((wd, idx) => (
                <div
                  key={`${wd}-${idx}`}
                  role="columnheader"
                  className="py-1 text-[11px] font-medium text-[var(--star-text-faint)]"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-0.5">
              {weeks.map((week, wi) => (
                <div key={wi} role="row" className="grid grid-cols-7">
                  {week.map((date) => {
                    const key = dayKey(date);
                    const inCurrentMonth = date.getMonth() === viewMonth;
                    const dayDisabled = isDateDisabled(date);
                    const isToday = isSameDay(date, today);
                    const isFocusedDay = isSameDay(date, focusedDate);

                    const isSelectedSingle = !isRange && isSameDay(date, singleValue);
                    const isRangeStart = isRange && isSameDay(date, rangeValue.start);
                    const isRangeEnd = isRange && isSameDay(date, rangeValue.end);
                    const isEndpoint = isSelectedSingle || isRangeStart || isRangeEnd;

                    const inRangeBand =
                      isRange &&
                      previewStart !== null &&
                      previewEnd !== null &&
                      compareDays(date, previewStart) > 0 &&
                      compareDays(date, previewEnd) < 0;

                    return (
                      <div
                        key={key}
                        role="gridcell"
                        aria-selected={isEndpoint}
                        className={cn(
                          "relative flex items-center justify-center p-0.5",
                          inRangeBand &&
                            "bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)]",
                          isRangeStart &&
                            previewEnd &&
                            !isSameDay(previewStart, previewEnd) &&
                            "rounded-l-full bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] to-[color-mix(in_oklab,var(--star-accent)_14%,transparent)]",
                          isRangeEnd &&
                            previewStart &&
                            !isSameDay(previewStart, previewEnd) &&
                            "rounded-r-full bg-gradient-to-l from-transparent via-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] to-[color-mix(in_oklab,var(--star-accent)_14%,transparent)]",
                        )}
                      >
                        <button
                          ref={(node) => {
                            if (node) {
                              dayRefs.current.set(key, node);
                            } else {
                              dayRefs.current.delete(key);
                            }
                          }}
                          type="button"
                          tabIndex={isFocusedDay ? 0 : -1}
                          aria-disabled={dayDisabled ? "true" : undefined}
                          aria-label={dateFormatter.format(date)}
                          onClick={() => handleSelectDay(date)}
                          onKeyDown={(event) => handleGridKeyDown(event, date)}
                          onPointerEnter={() => {
                            if (isRange && rangeValue.start && !rangeValue.end) {
                              setHoverDate(date);
                            }
                          }}
                          onFocus={() => {
                            setFocusedDate(date);
                            if (isRange && rangeValue.start && !rangeValue.end) {
                              setHoverDate(date);
                            }
                          }}
                          className={cn(
                            "font-star-mono relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xs",
                            !isReduced && "transition-colors duration-150 ease-[var(--star-ease)]",
                            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
                            dayDisabled
                              ? "cursor-not-allowed text-[var(--star-text-faint)] opacity-40"
                              : isEndpoint
                                ? "bg-[var(--star-accent)] font-semibold text-[var(--star-accent-fg)] shadow-[0_0_12px_-2px_var(--star-accent)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                                : inCurrentMonth
                                  ? "text-[var(--star-text)] hover:bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)]"
                                  : "text-[var(--star-text-faint)] hover:bg-[var(--star-surface)]",
                            isToday &&
                              !isEndpoint &&
                              "ring-1 ring-[var(--star-accent)] ring-inset forced-colors:ring-[Highlight]",
                          )}
                        >
                          {date.getDate()}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Optional preset pills */}
          {presets && presets.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--star-hairline)] pt-2.5">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={cn(
                    "cursor-pointer rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--star-text-muted)]",
                    "hover:border-[var(--star-accent)] hover:text-[var(--star-text)]",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}
        </CoronaPopover>

        {/* Sibling clear button (never nested inside trigger button) */}
        {clearable && hasValue && !resolvedDisabled ? (
          <button
            type="button"
            aria-label="清除日期"
            onClick={handleClear}
            className="absolute right-2.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-muted)] hover:bg-[var(--star-surface-elevated)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-[var(--star-accent)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}

        {/* Hidden form inputs */}
        {name ? (
          isRange ? (
            <>
              <input
                type="hidden"
                name={`${name}_start`}
                value={rangeValue.start ? dayKey(rangeValue.start) : ""}
              />
              <input
                type="hidden"
                name={`${name}_end`}
                value={rangeValue.end ? dayKey(rangeValue.end) : ""}
              />
            </>
          ) : (
            <input
              type="hidden"
              name={name}
              value={singleValue ? dayKey(singleValue) : ""}
            />
          )
        ) : null}
      </div>

      {error ? (
        <p
          id={ownDescId}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] text-[var(--star-danger)]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={ownDescId} className="text-[13px] text-[var(--star-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
