import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle, Clock, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { CoronaPopover } from "./corona-popover";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface SiderealTimePickerProps {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (time: string | null) => void;
  format?: "24h" | "12h";
  showSeconds?: boolean;
  minuteStep?: number;
  presets?: string[];
  clearable?: boolean;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
  name?: string;
  id?: string;
  className?: string;
}

interface TimeParts {
  hour: number; // 0-23
  minute: number; // 0-59
  second: number; // 0-59
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function parseTimeString(raw: string | null | undefined): TimeParts | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s*(AM|PM)$/i);
  if (ampmMatch) {
    let h = Number(ampmMatch[1]);
    const m = Number(ampmMatch[2]);
    const s = ampmMatch[3] ? Number(ampmMatch[3]) : 0;
    const period = ampmMatch[4].toUpperCase();
    if (h < 1 || h > 12 || m < 0 || m > 59 || s < 0 || s > 59) return null;
    if (period === "AM") {
      h = h === 12 ? 0 : h;
    } else {
      h = h === 12 ? 12 : h + 12;
    }
    return { hour: h, minute: m, second: s };
  }

  const h24Match = trimmed.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (h24Match) {
    const h = Number(h24Match[1]);
    const m = Number(h24Match[2]);
    const s = h24Match[3] ? Number(h24Match[3]) : 0;
    if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
    return { hour: h, minute: m, second: s };
  }

  return null;
}

function formatCanonical(parts: TimeParts, showSeconds: boolean): string {
  const base = `${pad2(parts.hour)}:${pad2(parts.minute)}`;
  return showSeconds ? `${base}:${pad2(parts.second)}` : base;
}

function formatDisplay(
  parts: TimeParts,
  format: "24h" | "12h",
  showSeconds: boolean,
): string {
  if (format === "12h") {
    const period = parts.hour >= 12 ? "PM" : "AM";
    const h12 = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
    const base = `${pad2(h12)}:${pad2(parts.minute)}`;
    return showSeconds ? `${base}:${pad2(parts.second)} ${period}` : `${base} ${period}`;
  }
  return formatCanonical(parts, showSeconds);
}

function wrapMod(n: number, mod: number): number {
  return ((n % mod) + mod) % mod;
}

interface TimeColumnProps {
  label: string;
  items: number[];
  selected: number;
  formatItem?: (val: number) => string;
  onSelect: (val: number) => void;
  onStep: (delta: number) => void;
  open: boolean;
}

function TimeColumn({
  label,
  items,
  selected,
  formatItem = pad2,
  onSelect,
  onStep,
  open,
}: TimeColumnProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pendingFocusRef = useRef(false);
  const { isReduced } = useStarMotion();

  const selectedIndex = items.indexOf(selected);
  const rovingIndex = selectedIndex >= 0 ? selectedIndex : 0;

  useEffect(() => {
    const el = selectedIndex >= 0 ? optionRefs.current[selectedIndex] : null;
    if (!open || !el || !listRef.current) return;
    const container = listRef.current;
    const targetTop = Math.max(0, el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2);
    if (typeof container.scrollTo === "function") {
      container.scrollTo({
        top: targetTop,
        behavior: isReduced ? "auto" : "smooth",
      });
    } else {
      container.scrollTop = targetTop;
    }
  }, [open, selected, selectedIndex, isReduced]);

  useEffect(() => {
    if (!open || !pendingFocusRef.current) return;
    pendingFocusRef.current = false;
    optionRefs.current[rovingIndex]?.focus();
  }, [open, selected, rovingIndex]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      pendingFocusRef.current = true;
      onStep(-1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      pendingFocusRef.current = true;
      onStep(1);
    } else if (event.key === "Home") {
      event.preventDefault();
      if (items.length > 0) {
        if (items[0] === selected) {
          optionRefs.current[0]?.focus();
        } else {
          pendingFocusRef.current = true;
          onSelect(items[0]);
        }
      }
    } else if (event.key === "End") {
      event.preventDefault();
      if (items.length > 0) {
        const lastIdx = items.length - 1;
        if (items[lastIdx] === selected) {
          optionRefs.current[lastIdx]?.focus();
        } else {
          pendingFocusRef.current = true;
          onSelect(items[lastIdx]);
        }
      }
    }
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="text-center text-[10px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase">
        {label}
      </div>
      <div
        ref={listRef}
        role="listbox"
        aria-label={label}
        className="star-scroll-area flex h-44 flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-1"
      >
        {items.map((item, idx) => {
          const isActive = item === selected;
          const isRoving = idx === rovingIndex;
          return (
            <button
              key={item}
              ref={(el) => {
                optionRefs.current[idx] = el;
              }}
              type="button"
              role="option"
              tabIndex={isRoving ? 0 : -1}
              aria-selected={isActive}
              onClick={() => onSelect(item)}
              onKeyDown={handleKeyDown}
              className={cn(
                "font-star-mono flex h-7 shrink-0 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] px-2 text-xs transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[var(--star-accent)]",
                isActive
                  ? "bg-[var(--star-accent)] font-semibold text-[var(--star-accent-fg)] shadow-[0_0_12px_-3px_var(--star-accent)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] hover:text-[var(--star-text)]",
              )}
            >
              {formatItem(item)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SiderealTimePicker({
  value: controlledValue,
  defaultValue = null,
  onValueChange,
  format = "24h",
  showSeconds = false,
  minuteStep = 1,
  presets,
  clearable = false,
  label,
  helperText,
  error,
  disabled,
  placeholder = "选择时刻",
  name,
  id,
  className,
}: SiderealTimePickerProps) {
  const autoId = useId();
  const field = useStarField();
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
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedRequired = field?.required ?? false;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string | null>(defaultValue);
  const currentRaw = isControlled ? controlledValue : uncontrolledValue;
  const parsedValue = useMemo(() => parseTimeString(currentRaw), [currentRaw]);

  const [open, setOpen] = useState(false);
  const [draftInput, setDraftInput] = useState("");
  const [draftError, setDraftError] = useState(false);
  const periodRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const safeMinuteStep = Math.max(1, Math.min(30, Math.floor(minuteStep)));

  const hoursList = useMemo(
    () =>
      format === "12h"
        ? Array.from({ length: 12 }, (_, i) => i + 1)
        : Array.from({ length: 24 }, (_, i) => i),
    [format],
  );

  const minutesList = useMemo(() => {
    const arr: number[] = [];
    for (let m = 0; m < 60; m += safeMinuteStep) arr.push(m);
    if (parsedValue && !arr.includes(parsedValue.minute)) {
      arr.push(parsedValue.minute);
      arr.sort((a, b) => a - b);
    }
    return arr;
  }, [safeMinuteStep, parsedValue]);

  const secondsList = useMemo(() => Array.from({ length: 60 }, (_, i) => i), []);

  const activeParts: TimeParts = parsedValue ?? { hour: 12, minute: 0, second: 0 };

  useEffect(() => {
    if (open) {
      setDraftInput(parsedValue ? formatDisplay(parsedValue, format, showSeconds) : "");
      setDraftError(false);
    }
  }, [open, parsedValue, format, showSeconds]);

  const commitParts = useCallback(
    (next: TimeParts | null) => {
      const canonical = next ? formatCanonical(next, showSeconds) : null;
      if (!isControlled) {
        setUncontrolledValue(canonical);
      }
      onValueChange?.(canonical);
    },
    [isControlled, onValueChange, showSeconds],
  );

  const handleSelectHour = (h: number) => {
    let nextHour24 = h;
    if (format === "12h") {
      const isPm = activeParts.hour >= 12;
      nextHour24 = isPm ? (h === 12 ? 12 : h + 12) : h === 12 ? 0 : h;
    }
    commitParts({ ...activeParts, hour: clamp(nextHour24, 0, 23) });
  };

  const handleSelectMinute = (m: number) => {
    commitParts({ ...activeParts, minute: clamp(m, 0, 59) });
  };

  const handleSelectSecond = (s: number) => {
    commitParts({ ...activeParts, second: clamp(s, 0, 59) });
  };

  const handleSelectPeriod = (period: "AM" | "PM") => {
    const isCurrentlyPm = activeParts.hour >= 12;
    if (period === "PM" && !isCurrentlyPm) {
      commitParts({ ...activeParts, hour: activeParts.hour + 12 });
    } else if (period === "AM" && isCurrentlyPm) {
      commitParts({ ...activeParts, hour: activeParts.hour - 12 });
    }
  };

  const stepHour = (delta: number) => {
    commitParts({ ...activeParts, hour: wrapMod(activeParts.hour + delta, 24) });
  };

  const stepMinute = (delta: number) => {
    commitParts({
      ...activeParts,
      minute: wrapMod(activeParts.minute + delta * safeMinuteStep, 60),
    });
  };

  const stepSecond = (delta: number) => {
    commitParts({ ...activeParts, second: wrapMod(activeParts.second + delta, 60) });
  };

  const handleDraftChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextText = event.target.value;
    setDraftInput(nextText);
    const trimmed = nextText.trim();
    if (!trimmed) {
      setDraftError(false);
      return;
    }
    const parsed = parseTimeString(trimmed);
    if (parsed) {
      setDraftError(false);
      commitParts(parsed);
    } else {
      setDraftError(true);
    }
  };

  const handleDraftKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const delta = event.key === "ArrowUp" ? 1 : -1;
      const input = event.currentTarget;
      const caret = input.selectionStart ?? 0;
      if (caret <= 2) {
        stepHour(delta);
      } else if (caret <= 5 || !showSeconds) {
        stepMinute(delta);
      } else {
        stepSecond(delta);
      }
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const parsed = parseTimeString(draftInput);
      if (parsed) {
        commitParts(parsed);
        setOpen(false);
      } else if (!draftInput.trim() && clearable) {
        commitParts(null);
        setOpen(false);
      } else {
        setDraftError(true);
      }
    }
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled) return;
    commitParts(null);
  };

  const selectedHourDisplay =
    format === "12h"
      ? activeParts.hour % 12 === 0
        ? 12
        : activeParts.hour % 12
      : activeParts.hour;
  const activePeriod: "AM" | "PM" = activeParts.hour >= 12 ? "PM" : "AM";

  const displayText = parsedValue ? formatDisplay(parsedValue, format, showSeconds) : "";
  const canonicalHiddenValue = parsedValue ? formatCanonical(parsedValue, showSeconds) : "";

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
          ariaLabel={label ?? "时刻选择器"}
          contentClassName={cn("p-3", showSeconds || format === "12h" ? "w-[292px]" : "w-[228px]")}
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
                clearable && parsedValue && !resolvedDisabled ? "pr-9" : "pr-3.5",
              )}
            >
              <Clock
                className={cn(
                  "h-4 w-4 shrink-0 text-[var(--star-text-muted)]",
                  open && "text-[var(--star-accent)]",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate",
                  parsedValue
                    ? "font-star-mono text-[13px] text-[var(--star-text)]"
                    : "text-[color-mix(in_oklab,var(--star-text-muted)_78%,transparent)]",
                )}
              >
                {displayText || placeholder}
              </span>
            </button>
          }
        >
          {/* Direct typing / ArrowUp-Down input */}
          <div className="mb-2.5 flex flex-col gap-1">
            <input
              type="text"
              value={draftInput}
              onChange={handleDraftChange}
              onKeyDown={handleDraftKeyDown}
              placeholder={
                format === "12h"
                  ? showSeconds
                    ? "hh:mm:ss AM"
                    : "hh:mm AM"
                  : showSeconds
                    ? "HH:mm:ss"
                    : "HH:mm"
              }
              aria-label="直接输入时刻"
              aria-invalid={draftError ? true : undefined}
              className={cn(
                "font-star-mono h-8 w-full rounded-[var(--star-radius-control)] border bg-[var(--star-bg-elevated)] px-2.5 text-center text-xs text-[var(--star-text)]",
                "placeholder:text-[var(--star-text-faint)] focus-visible:outline-none",
                draftError
                  ? "border-[var(--star-danger)]"
                  : "border-[var(--star-border)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
              )}
            />
          </div>

          {/* Scrollable columns */}
          <div className="flex items-start gap-1.5">
            <TimeColumn
              label="时"
              items={hoursList}
              selected={selectedHourDisplay}
              onSelect={handleSelectHour}
              onStep={stepHour}
              open={open}
            />
            <TimeColumn
              label="分"
              items={minutesList}
              selected={activeParts.minute}
              onSelect={handleSelectMinute}
              onStep={stepMinute}
              open={open}
            />
            {showSeconds ? (
              <TimeColumn
                label="秒"
                items={secondsList}
                selected={activeParts.second}
                onSelect={handleSelectSecond}
                onStep={stepSecond}
                open={open}
              />
            ) : null}
            {format === "12h" ? (
              <div className="flex w-14 shrink-0 flex-col gap-1">
                <div className="text-center text-[10px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase">
                  时段
                </div>
                <div
                  role="listbox"
                  aria-label="上午或下午"
                  className="flex flex-col gap-1 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-1"
                >
                  {(["AM", "PM"] as const).map((period, idx, arr) => {
                    const isActive = activePeriod === period;
                    return (
                      <button
                        key={period}
                        ref={(el) => {
                          periodRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        onClick={() => handleSelectPeriod(period)}
                        onKeyDown={(event) => {
                          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                            event.preventDefault();
                            const nextIdx = (idx + 1) % arr.length;
                            handleSelectPeriod(arr[nextIdx]);
                            periodRefs.current[nextIdx]?.focus();
                          } else if (event.key === "Home") {
                            event.preventDefault();
                            handleSelectPeriod(arr[0]);
                            periodRefs.current[0]?.focus();
                          } else if (event.key === "End") {
                            event.preventDefault();
                            const lastIdx = arr.length - 1;
                            handleSelectPeriod(arr[lastIdx]);
                            periodRefs.current[lastIdx]?.focus();
                          }
                        }}
                        className={cn(
                          "font-star-mono flex h-8 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] text-xs font-medium transition-colors",
                          "focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[var(--star-accent)]",
                          isActive
                            ? "bg-[var(--star-accent)] font-semibold text-[var(--star-accent-fg)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                            : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] hover:text-[var(--star-text)]",
                        )}
                      >
                        {period}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Preset chips */}
          {presets && presets.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[var(--star-hairline)] pt-2.5">
              {presets.map((preset) => {
                const p = parseTimeString(preset);
                if (!p) return null;
                const labelText = formatDisplay(p, format, showSeconds);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      commitParts(p);
                      setOpen(false);
                    }}
                    className="font-star-mono cursor-pointer rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] px-2.5 py-1 text-[11px] text-[var(--star-text-muted)] transition-colors hover:border-[var(--star-accent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
                  >
                    {labelText}
                  </button>
                );
              })}
            </div>
          ) : null}
        </CoronaPopover>

        {/* Sibling clear button (no nested buttons) */}
        {clearable && parsedValue && !resolvedDisabled ? (
          <button
            type="button"
            aria-label="清除时刻"
            onClick={handleClear}
            className="absolute right-2.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-muted)] hover:bg-[var(--star-surface-elevated)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-[var(--star-accent)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}

        {name ? (
          <input type="hidden" name={name} value={canonicalHiddenValue} />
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
