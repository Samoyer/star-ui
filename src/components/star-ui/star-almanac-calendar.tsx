import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export type AlmanacEventTone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

export interface AlmanacEvent {
  id: string;
  date: string | Date;
  title: string;
  tone?: AlmanacEventTone;
  time?: string;
  description?: string;
}

export interface StarAlmanacCalendarProps {
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  selectedDate?: Date | null;
  defaultSelectedDate?: Date | null;
  onSelectDate?: (date: Date) => void;
  events?: AlmanacEvent[];
  onSelectEvent?: (event: AlmanacEvent) => void;
  showLunarPhase?: boolean;
  showCelestialEvents?: boolean;
  showJulianFooter?: boolean;
  locale?: string;
  surface?: StarSurfaceStyle;
  className?: string;
}

const SYNODIC_MONTH = 29.530588;
const J2000_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const MS_PER_DAY = 86_400_000;
const UNIX_EPOCH_JD = 2_440_587.5;
const J2000_JD = 2_451_545.0;

function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Computes exact astronomical Julian Date (JD) from a JavaScript Date timestamp.
 * At J2000.0 (2000-01-01T12:00:00Z), returns 2451545.0 exactly.
 */
export function getJulianDate(date: Date): number {
  return date.getTime() / MS_PER_DAY + UNIX_EPOCH_JD;
}

/**
 * Computes Meeus low-accuracy solar ecliptic longitude λ☉ in [0, 360) degrees
 * (accurate to better than ~0.05° across modern epochs).
 */
export function getSolarLongitude(date: Date): number {
  const n = getJulianDate(date) - J2000_JD;
  const meanLongitude = normalizeDegrees(280.46 + 0.9856474 * n);
  const meanAnomalyRad = (normalizeDegrees(357.528 + 0.9856003 * n) * Math.PI) / 180;
  const eclipticLongitude =
    meanLongitude +
    1.915 * Math.sin(meanAnomalyRad) +
    0.02 * Math.sin(2 * meanAnomalyRad);
  return normalizeDegrees(eclipticLongitude);
}

interface CelestialMarker {
  label: string;
  glyph: string;
  kind: "solstice" | "meteor";
}

function getCelestialMarkersForDay(date: Date): CelestialMarker[] {
  const markers: CelestialMarker[] = [];
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();

  const lonStart = getSolarLongitude(new Date(Date.UTC(y, m, d, 0, 0, 0)));
  const lonEnd = getSolarLongitude(new Date(Date.UTC(y, m, d + 1, 0, 0, 0)));

  if (lonStart > 350 && lonEnd < 10) {
    markers.push({ label: "春分", glyph: "♈", kind: "solstice" });
  } else if (lonStart < 90 && lonEnd >= 90) {
    markers.push({ label: "夏至", glyph: "♋", kind: "solstice" });
  } else if (lonStart < 180 && lonEnd >= 180) {
    markers.push({ label: "秋分", glyph: "♎", kind: "solstice" });
  } else if (lonStart < 270 && lonEnd >= 270) {
    markers.push({ label: "冬至", glyph: "♑", kind: "solstice" });
  }

  if (m === 0 && d === 4) {
    markers.push({ label: "象限仪座", glyph: "☄", kind: "meteor" });
  } else if (m === 7 && d === 12) {
    markers.push({ label: "英仙座", glyph: "☄", kind: "meteor" });
  } else if (m === 11 && d === 14) {
    markers.push({ label: "双子座", glyph: "☄", kind: "meteor" });
  }

  return markers;
}

function toLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toValidLocalDay(d: Date | null | undefined, fallback?: Date): Date | undefined {
  if (d instanceof Date && Number.isFinite(d.getTime())) {
    return toLocalDay(d);
  }
  if (fallback instanceof Date && Number.isFinite(fallback.getTime())) {
    return toLocalDay(fallback);
  }
  return undefined;
}

function parseLocalDate(value: string | Date): Date {
  if (value instanceof Date) return toValidLocalDay(value, new Date())!;
  if (typeof value !== "string") return toLocalDay(new Date());
  const match = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return toValidLocalDay(parsed, new Date())!;
  }
  const d = new Date(value);
  return toValidLocalDay(d, new Date())!;
}

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  if (!a || !b) return false;
  if (!Number.isFinite(a.getTime()) || !Number.isFinite(b.getTime())) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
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

function LunarMicroIcon({
  date,
  compact = false,
  breathe = false,
}: {
  date: Date;
  compact?: boolean;
  breathe?: boolean;
}) {
  const { phase, label } = useMemo(() => getLunarPhaseInfo(date), [date]);
  const r = 5.5;
  const cx = 7;
  const cy = 7;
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
      className={cn(
        "inline-flex items-center gap-1 text-[11px] text-[var(--star-text-muted)]",
        !compact && "rounded-full border border-[var(--star-hairline)] bg-[var(--star-surface)] px-2 py-0.5",
      )}
    >
      <svg
        viewBox="0 0 14 14"
        className={cn("h-3 w-3 shrink-0", breathe && "star-breathe")}
        aria-hidden="true"
      >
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
      {compact ? null : <span>{label}</span>}
    </span>
  );
}

const EVENT_TONE_CLASSES: Record<AlmanacEventTone, string> = {
  accent:
    "border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)]",
  success:
    "border-[color-mix(in_oklab,var(--star-success)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-success)_14%,transparent)] text-[var(--star-text)]",
  warning:
    "border-[color-mix(in_oklab,var(--star-warning)_45%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_16%,transparent)] text-[var(--star-text)]",
  danger:
    "border-[color-mix(in_oklab,var(--star-danger)_45%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_15%,transparent)] text-[var(--star-text)]",
  info:
    "border-[color-mix(in_oklab,var(--star-info)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-info)_15%,transparent)] text-[var(--star-text)]",
  neutral:
    "border-[var(--star-border)] bg-[var(--star-surface-elevated)] text-[var(--star-text-muted)]",
};

const EVENT_DOT_CLASSES: Record<AlmanacEventTone, string> = {
  accent: "bg-[var(--star-accent)]",
  success: "bg-[var(--star-success)]",
  warning: "bg-[var(--star-warning)]",
  danger: "bg-[var(--star-danger)]",
  info: "bg-[var(--star-info)]",
  neutral: "bg-[var(--star-text-muted)]",
};

const WEEKDAY_LABELS_ZH = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export function StarAlmanacCalendar({
  month: controlledMonth,
  defaultMonth,
  onMonthChange,
  selectedDate: controlledSelectedDate,
  defaultSelectedDate = null,
  onSelectDate,
  events = [],
  onSelectEvent,
  showLunarPhase = true,
  showCelestialEvents = true,
  showJulianFooter = true,
  locale = "zh-CN",
  surface,
  className,
}: StarAlmanacCalendarProps) {
  const { isReduced } = useStarMotion();
  const today = useMemo(() => toLocalDay(new Date()), []);

  const safeControlledMonth = toValidLocalDay(controlledMonth);
  const safeDefaultMonth = toValidLocalDay(defaultMonth, today)!;
  const isMonthControlled = controlledMonth !== undefined;
  const [uncontrolledMonth, setUncontrolledMonth] = useState<Date>(() =>
    startOfMonth(safeDefaultMonth),
  );
  const safeViewSource = isMonthControlled
    ? toValidLocalDay(safeControlledMonth, uncontrolledMonth)
    : toValidLocalDay(uncontrolledMonth, today);
  const viewMonthDate = startOfMonth(safeViewSource ?? toLocalDay(new Date()));
  const viewYear = viewMonthDate.getFullYear();
  const viewMonth = viewMonthDate.getMonth();

  const isSelectedControlled = controlledSelectedDate !== undefined;
  const [uncontrolledSelected, setUncontrolledSelected] = useState<Date | null>(() =>
    toValidLocalDay(defaultSelectedDate) ?? null,
  );
  const selected = isSelectedControlled
    ? toValidLocalDay(controlledSelectedDate) ?? null
    : toValidLocalDay(uncontrolledSelected) ?? null;

  const [focusedDate, setFocusedDate] = useState<Date>(() => selected ?? today);
  const [monthDir, setMonthDir] = useState<"next" | "prev" | "jump" | null>(null);
  const cellRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const pendingFocusKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocusKeyRef.current) return;
    const key = pendingFocusKeyRef.current;
    const el = cellRefs.current.get(key);
    if (el) {
      el.focus();
      pendingFocusKeyRef.current = null;
    }
  }, [viewYear, viewMonth, focusedDate]);

  const changeMonth = useCallback(
    (next: Date, forceJump = false) => {
      const valid = toValidLocalDay(next);
      if (!valid) return;
      const normalized = startOfMonth(valid);
      const nextOrd = normalized.getFullYear() * 12 + normalized.getMonth();
      const curOrd = viewYear * 12 + viewMonth;
      if (forceJump || nextOrd === curOrd) {
        setMonthDir("jump");
      } else if (nextOrd > curOrd) {
        setMonthDir("next");
      } else {
        setMonthDir("prev");
      }
      if (!isMonthControlled) {
        setUncontrolledMonth(normalized);
      }
      onMonthChange?.(normalized);
    },
    [isMonthControlled, onMonthChange, viewYear, viewMonth],
  );

  const selectDay = useCallback(
    (date: Date) => {
      const clean = toValidLocalDay(date);
      if (!clean) return;
      if (!isSelectedControlled) {
        setUncontrolledSelected(clean);
      }
      setFocusedDate(clean);
      if (clean.getFullYear() !== viewYear || clean.getMonth() !== viewMonth) {
        changeMonth(clean);
      }
      onSelectDate?.(clean);
    },
    [isSelectedControlled, viewYear, viewMonth, changeMonth, onSelectDate],
  );

  const shiftFocusTo = useCallback(
    (nextDate: Date) => {
      const clean = toValidLocalDay(nextDate);
      if (!clean) return;
      setFocusedDate(clean);
      if (clean.getFullYear() !== viewYear || clean.getMonth() !== viewMonth) {
        changeMonth(clean);
      }
      pendingFocusKeyRef.current = dayKey(clean);
    },
    [viewYear, viewMonth, changeMonth],
  );

  const handleGoToday = () => {
    changeMonth(today, true);
    selectDay(today);
    setMonthDir("jump");
    pendingFocusKeyRef.current = dayKey(today);
  };

  const handleGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, date: Date) => {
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
        const prev = new Date(
          date.getFullYear(),
          date.getMonth() - (event.shiftKey ? 12 : 1),
          Math.min(date.getDate(), 28),
        );
        shiftFocusTo(prev);
        break;
      }
      case "PageDown": {
        event.preventDefault();
        const next = new Date(
          date.getFullYear(),
          date.getMonth() + (event.shiftKey ? 12 : 1),
          Math.min(date.getDate(), 28),
        );
        shiftFocusTo(next);
        break;
      }
      case "Enter":
      case " ":
        event.preventDefault();
        selectDay(date);
        break;
      default:
        break;
    }
  };

  const eventsByDay = useMemo(() => {
    const map = new Map<string, AlmanacEvent[]>();
    for (const evt of events) {
      const k = dayKey(parseLocalDate(evt.date));
      const existing = map.get(k);
      if (existing) {
        existing.push(evt);
      } else {
        map.set(k, [evt]);
      }
    }
    return map;
  }, [events]);

  const weekdayLabels = useMemo(() => {
    if (locale.toLowerCase().startsWith("zh")) return WEEKDAY_LABELS_ZH;
    const fmt = new Intl.DateTimeFormat(locale, { weekday: "short" });
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)));
  }, [locale]);

  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "long",
      }).format(viewMonthDate),
    [locale, viewMonthDate],
  );

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
    [locale],
  );

  const gridDays = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const weeks = useMemo(
    () => Array.from({ length: 6 }, (_, i) => gridDays.slice(i * 7, i * 7 + 7)),
    [gridDays],
  );

  const lunarRef = toValidLocalDay(selected ?? focusedDate, today)!;

  const ephemeris = useMemo(() => {
    const utcNoon = new Date(
      Date.UTC(lunarRef.getFullYear(), lunarRef.getMonth(), lunarRef.getDate(), 12, 0, 0),
    );
    const jd = getJulianDate(utcNoon);
    const solarLon = getSolarLongitude(utcNoon);
    const lunarInfo = getLunarPhaseInfo(lunarRef);
    const illuminationPct = Math.round(((1 - Math.cos(lunarInfo.phase * Math.PI * 2)) / 2) * 100);
    return { jd, solarLon, lunarLabel: lunarInfo.label, illuminationPct };
  }, [lunarRef]);

  return (
    <div
      data-surface={surface}
      className={cn(
        "star-surface-panel flex w-full min-w-0 flex-col overflow-hidden rounded-[var(--star-radius)]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_42%,transparent)] px-4 py-3">
        <div className="flex items-center gap-3">
          <h3 className="m-0 text-base font-semibold text-[var(--star-text)]">
            {monthTitle}
          </h3>
          {showLunarPhase ? <LunarMicroIcon date={lunarRef} breathe={!isReduced} /> : null}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleGoToday}
            className="cursor-pointer rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--star-text-muted)] transition-colors hover:border-[var(--star-accent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
          >
            回到今日
          </button>
          <button
            type="button"
            aria-label="上个月"
            onClick={() => changeMonth(new Date(viewYear, viewMonth - 1, 1))}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] transition-colors hover:border-[var(--star-accent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="下个月"
            onClick={() => changeMonth(new Date(viewYear, viewMonth + 1, 1))}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] transition-colors hover:border-[var(--star-accent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div role="grid" aria-label={monthTitle} className="w-full">
        <div
          role="row"
          className="grid grid-cols-7 border-b border-[color-mix(in_oklab,var(--star-hairline)_75%,transparent)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_32%,transparent)]"
        >
          {weekdayLabels.map((wd, idx) => (
            <div
              key={`${wd}-${idx}`}
              role="columnheader"
              className="py-2 text-center text-xs font-medium text-[var(--star-text-faint)]"
            >
              {wd}
            </div>
          ))}
        </div>

        <div
          key={`${viewYear}-${viewMonth}`}
          className={cn(
            "flex flex-col divide-y divide-[color-mix(in_oklab,var(--star-hairline)_62%,transparent)]",
            !isReduced && monthDir === "next" && "star-month-slide-next",
            !isReduced && monthDir === "prev" && "star-month-slide-prev",
            !isReduced && monthDir === "jump" && "star-aperture-in",
          )}
        >
          {weeks.map((week, wi) => (
            <div key={wi} role="row" className="grid grid-cols-7 divide-x divide-[color-mix(in_oklab,var(--star-hairline)_62%,transparent)]">
              {week.map((date) => {
                const key = dayKey(date);
                const inCurrentMonth = date.getMonth() === viewMonth;
                const isToday = isSameDay(date, today);
                const isSelected = isSameDay(date, selected);
                const isFocusedDay = isSameDay(date, focusedDate);
                const dayEvents = eventsByDay.get(key) ?? [];

                const showCellLunar =
                  showLunarPhase &&
                  (date.getDate() === 1 || isToday || isSelected);
                const celestialMarkers = showCelestialEvents
                  ? getCelestialMarkersForDay(date)
                  : [];

                return (
                  <div
                    key={key}
                    ref={(node) => {
                      if (node) {
                        cellRefs.current.set(key, node);
                      } else {
                        cellRefs.current.delete(key);
                      }
                    }}
                    role="gridcell"
                    tabIndex={isFocusedDay ? 0 : -1}
                    aria-selected={isSelected}
                    aria-current={isToday ? "date" : undefined}
                    aria-label={dateFormatter.format(date)}
                    onClick={() => selectDay(date)}
                    onFocus={() => setFocusedDate(date)}
                    onKeyDown={(event) => handleGridKeyDown(event, date)}
                    className={cn(
                      "flex min-h-[96px] cursor-pointer flex-col gap-1 p-1.5 sm:p-2",
                      !isReduced && "transition-colors duration-150",
                      "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--star-accent)]",
                      inCurrentMonth
                        ? "bg-transparent hover:bg-[color-mix(in_oklab,var(--star-accent)_6%,transparent)]"
                        : "bg-[color-mix(in_oklab,var(--star-bg)_32%,transparent)] opacity-55 hover:opacity-80",
                      isSelected &&
                        "bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] ring-1 ring-[var(--star-accent)] ring-inset forced-colors:bg-[Highlight]/20 forced-colors:ring-[Highlight]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "font-star-mono relative inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full px-1 text-xs",
                          isSelected
                            ? "bg-[var(--star-accent)] font-semibold text-[var(--star-accent-fg)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                            : isToday
                              ? "ring-1 ring-[var(--star-accent)] font-semibold text-[var(--star-accent)] ring-inset forced-colors:ring-[Highlight]"
                              : inCurrentMonth
                                ? "text-[var(--star-text)]"
                                : "text-[var(--star-text-faint)]",
                        )}
                      >
                        {isToday && !isSelected && !isReduced ? (
                          <span
                            aria-hidden="true"
                            className="star-breathe pointer-events-none absolute inset-0 rounded-full ring-1 ring-[var(--star-accent)] shadow-[0_0_8px_color-mix(in_oklab,var(--star-accent)_45%,transparent)] forced-colors:hidden"
                          />
                        ) : null}
                        {date.getDate()}
                      </span>
                      {showCellLunar ? <LunarMicroIcon date={date} compact /> : null}
                    </div>

                    {celestialMarkers.length > 0 ? (
                      <div aria-hidden="true" className="pointer-events-none flex flex-wrap gap-1">
                        {celestialMarkers.map((marker) => (
                          <span
                            key={marker.label}
                            title={marker.label}
                            className={cn(
                              "inline-flex items-center gap-0.5 rounded-full border px-1.5 py-px text-[10px] leading-tight",
                              marker.kind === "solstice"
                                ? "border-[color-mix(in_oklab,var(--star-accent-2)_42%,transparent)] bg-[color-mix(in_oklab,var(--star-accent-2)_14%,transparent)] text-[var(--star-accent-2)]"
                                : "border-[color-mix(in_oklab,var(--star-warning)_42%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_12%,transparent)] text-[var(--star-warning)]",
                              "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                            )}
                          >
                            <span className={cn(!isReduced && "star-breathe")}>{marker.glyph}</span>
                            <span className="hidden sm:inline">{marker.label}</span>
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {dayEvents.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {dayEvents.map((evt) => {
                          const tone: AlmanacEventTone = evt.tone ?? "accent";
                          return (
                            <button
                              key={evt.id}
                              type="button"
                              title={evt.description ?? evt.title}
                              onClick={(event) => {
                                event.stopPropagation();
                                onSelectEvent?.(evt);
                              }}
                              className={cn(
                                "flex w-full cursor-pointer items-center gap-1 rounded-[calc(var(--star-radius-control)-3px)] border px-1.5 py-0.5 text-left text-[11px] leading-tight transition-opacity hover:opacity-90",
                                "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)] forced-colors:border-[CanvasText]",
                                EVENT_TONE_CLASSES[tone],
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", EVENT_DOT_CLASSES[tone])}
                              />
                              {evt.time ? (
                                <span className="font-star-mono shrink-0 text-[10px] opacity-75">
                                  {evt.time}
                                </span>
                              ) : null}
                              <span className="min-w-0 truncate">{evt.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Ephemeris Footer Strip */}
      {showJulianFooter ? (
        <div
          data-ephemeris-footer="true"
          className="font-star-mono flex flex-wrap items-center justify-between gap-2 border-t border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_42%,transparent)] px-4 py-2 text-[11px] text-[var(--star-text-muted)]"
        >
          <span className="text-[var(--star-text-faint)]">
            {dateFormatter.format(lunarRef)}
          </span>
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span>
              <span className="text-[var(--star-text-faint)]">JD </span>
              <span className="text-[var(--star-text)]">{ephemeris.jd.toFixed(1)}</span>
            </span>
            <span aria-hidden="true" className="text-[var(--star-hairline-strong)]">
              │
            </span>
            <span>
              <span className="text-[var(--star-text-faint)]">λ☉ </span>
              <span className="text-[var(--star-accent)]">{ephemeris.solarLon.toFixed(1)}°</span>
            </span>
            <span aria-hidden="true" className="text-[var(--star-hairline-strong)]">
              │
            </span>
            <span>
              <span className="text-[var(--star-text-faint)]">{ephemeris.lunarLabel} </span>
              <span className="text-[var(--star-spark)]">{ephemeris.illuminationPct}%</span>
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
