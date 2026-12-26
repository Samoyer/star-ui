import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { CoronaPopover } from "./corona-popover";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface QuadrantCascaderOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  children?: QuadrantCascaderOption[];
}

export interface QuadrantCascaderProps {
  options: QuadrantCascaderOption[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (path: string[], selectedOptions: QuadrantCascaderOption[]) => void;
  expandTrigger?: "click" | "hover";
  changeOnSelect?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  separator?: string;
  placeholder?: string;
  clearable?: boolean;
  emptyText?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

interface FlattenedPath {
  values: string[];
  options: QuadrantCascaderOption[];
  labels: string[];
  disabled: boolean;
}

const TRIGGER_SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-11 px-3.5 text-sm",
  lg: "h-12 px-4 text-[15px]",
};

function mergeDescribedBy(...parts: Array<string | undefined>): string | undefined {
  const unique = Array.from(
    new Set(
      parts
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  );
  return unique.length > 0 ? unique.join(" ") : undefined;
}

function resolveOptionsFromPath(
  options: QuadrantCascaderOption[],
  path: string[],
): QuadrantCascaderOption[] {
  const resolved: QuadrantCascaderOption[] = [];
  let level = options;
  for (const val of path) {
    const match = level.find((opt) => opt.value === val);
    if (!match) break;
    resolved.push(match);
    level = match.children ?? [];
  }
  return resolved;
}

function flattenPaths(
  options: QuadrantCascaderOption[],
  includeParents: boolean,
  prefixValues: string[] = [],
  prefixOptions: QuadrantCascaderOption[] = [],
  anyDisabled = false,
  acc: FlattenedPath[] = [],
): FlattenedPath[] {
  for (const opt of options) {
    const nextValues = [...prefixValues, opt.value];
    const nextOptions = [...prefixOptions, opt];
    const isDisabled = anyDisabled || Boolean(opt.disabled);
    const hasChildren = Boolean(opt.children && opt.children.length > 0);

    if (!hasChildren || includeParents) {
      acc.push({
        values: nextValues,
        options: nextOptions,
        labels: nextOptions.map((item) => item.label),
        disabled: isDisabled,
      });
    }

    if (hasChildren && opt.children) {
      flattenPaths(opt.children, includeParents, nextValues, nextOptions, isDisabled, acc);
    }
  }
  return acc;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-[var(--star-radius-xs)] bg-[color-mix(in_oklab,var(--star-accent)_28%,transparent)] px-0.5 text-[var(--star-text)]">
        {text.slice(idx, idx + q.length)}
      </mark>
      {highlightMatch(text.slice(idx + q.length), q)}
    </>
  );
}

function findFirstEnabledOption(list: QuadrantCascaderOption[]): number {
  return list.findIndex((item) => !item.disabled);
}

function findNextEnabledOption(
  list: QuadrantCascaderOption[],
  current: number,
  direction: 1 | -1,
): number {
  const len = list.length;
  if (len === 0) return -1;
  for (let step = 1; step <= len; step++) {
    const idx = (current + direction * step + len) % len;
    if (!list[idx].disabled) return idx;
  }
  return -1;
}

export function QuadrantCascader({
  options,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  expandTrigger = "click",
  changeOnSelect = false,
  searchable = false,
  searchPlaceholder = "搜索星区路径...",
  separator = " / ",
  placeholder = "请选择星区路径…",
  clearable = false,
  emptyText = "未找到匹配路径",
  size = "md",
  label,
  helperText,
  error,
  disabled,
  required,
  name,
  id,
  className,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: QuadrantCascaderProps) {
  const autoId = useId();
  const field = useStarField();
  const { isReduced } = useStarMotion();

  const cascaderId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${cascaderId}-error` : helperText ? `${cascaderId}-helper` : undefined;
  const mergedDescribedBy = mergeDescribedBy(ariaDescribedBy, ownDescId, field?.describedBy);
  const isInvalid =
    ariaInvalid !== undefined ? ariaInvalid : error || field?.invalid ? true : undefined;
  const resolvedRequired = required ?? field?.required;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string[]>(defaultValue);
  const selectedPath = isControlled ? controlledValue : uncontrolledValue;
  const selectedOptions = useMemo(
    () => resolveOptionsFromPath(options, selectedPath),
    [options, selectedPath],
  );

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activePath, setActivePath] = useState<string[]>(selectedPath);
  const [focusedCol, setFocusedCol] = useState(0);
  const [focusedRow, setFocusedRow] = useState(0);
  const [searchActiveIndex, setSearchActiveIndex] = useState(0);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const colRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const columnsTrackRef = useRef<HTMLDivElement | null>(null);
  const [trailPaths, setTrailPaths] = useState<
    Array<{ key: string; d: string; x1: number; y1: number; x2: number; y2: number }>
  >([]);

  const columns = useMemo<QuadrantCascaderOption[][]>(() => {
    const cols: QuadrantCascaderOption[][] = [options];
    let current = options;
    for (const val of activePath) {
      const found = current.find((opt) => opt.value === val);
      if (found?.children && found.children.length > 0) {
        cols.push(found.children);
        current = found.children;
      } else {
        break;
      }
    }
    return cols;
  }, [activePath, options]);

  const flattened = useMemo(
    () => (searchable ? flattenPaths(options, changeOnSelect) : []),
    [changeOnSelect, options, searchable],
  );

  const filteredPaths = useMemo(() => {
    if (!searchable) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return flattened;
    return flattened.filter((entry) =>
      entry.options.some(
        (opt) =>
          opt.label.toLowerCase().includes(q) ||
          (opt.description ? opt.description.toLowerCase().includes(q) : false),
      ),
    );
  }, [flattened, searchQuery, searchable]);

  const isSearchMode = searchable && searchQuery.trim().length > 0;

  const measureTrails = useCallback(() => {
    const track = columnsTrackRef.current;
    if (!open || isSearchMode || !track || columns.length < 2) {
      setTrailPaths([]);
      return;
    }

    const trackRect = track.getBoundingClientRect();
    if (trackRect.width === 0 && trackRect.height === 0) {
      setTrailPaths([]);
      return;
    }

    const next: Array<{ key: string; d: string; x1: number; y1: number; x2: number; y2: number }> =
      [];

    for (let colIdx = 0; colIdx < columns.length - 1; colIdx += 1) {
      const parentVal = activePath[colIdx];
      if (!parentVal) continue;
      const parentRowIdx = columns[colIdx].findIndex((opt) => opt.value === parentVal);
      if (parentRowIdx < 0) continue;

      const parentEl = optionRefs.current.get(`${colIdx}:${parentRowIdx}`);
      const parentColEl = colRefs.current.get(colIdx);
      const nextColEl = colRefs.current.get(colIdx + 1);
      if (!parentEl || !nextColEl) continue;

      const parentRect = parentEl.getBoundingClientRect();
      const nextColRect = nextColEl.getBoundingClientRect();
      if (
        (parentRect.width === 0 && parentRect.height === 0) ||
        (nextColRect.width === 0 && nextColRect.height === 0)
      ) {
        continue;
      }

      const pColRect = parentColEl?.getBoundingClientRect() ?? trackRect;
      const rawY1 = parentRect.top + parentRect.height / 2;
      const clampedY1 = Math.max(
        pColRect.top + 8,
        Math.min(pColRect.bottom - 8, rawY1),
      );

      // Anchor target onto the child column rail at its expanded/first row center
      let rawY2 = rawY1;
      const nextVal = activePath[colIdx + 1];
      const nextRowIdx = nextVal
        ? columns[colIdx + 1].findIndex((opt) => opt.value === nextVal)
        : 0;
      const targetRowEl = optionRefs.current.get(`${colIdx + 1}:${Math.max(0, nextRowIdx)}`);
      if (targetRowEl) {
        const targetRect = targetRowEl.getBoundingClientRect();
        if (targetRect.height > 0) {
          rawY2 = targetRect.top + targetRect.height / 2;
        }
      }
      const clampedY2 = Math.max(
        nextColRect.top + 12,
        Math.min(nextColRect.bottom - 12, rawY2),
      );

      const x1 = parentRect.right - trackRect.left;
      const y1 = clampedY1 - trackRect.top;
      const x2 = nextColRect.left - trackRect.left;
      const y2 = clampedY2 - trackRect.top;
      const cpOffset = Math.max(10, (x2 - x1) * 0.55);
      const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + cpOffset).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - cpOffset).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

      next.push({
        key: `${colIdx}:${parentVal}`,
        d,
        x1,
        y1,
        x2,
        y2,
      });
    }

    setTrailPaths(next);
  }, [activePath, columns, isSearchMode, open]);

  useLayoutEffect(() => {
    measureTrails();
  }, [measureTrails]);

  useEffect(() => {
    if (!open || isSearchMode) return;
    const track = columnsTrackRef.current;
    if (!track) return;

    const handleScroll = () => measureTrails();
    const scrollTargets: HTMLElement[] = [track];
    colRefs.current.forEach((colEl) => scrollTargets.push(colEl));
    scrollTargets.forEach((el) =>
      el.addEventListener("scroll", handleScroll, { passive: true }),
    );

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleScroll) : null;
    if (ro) {
      ro.observe(track);
      colRefs.current.forEach((colEl) => ro.observe(colEl));
    }

    return () => {
      scrollTargets.forEach((el) => el.removeEventListener("scroll", handleScroll));
      ro?.disconnect();
    };
  }, [open, isSearchMode, columns.length, measureTrails]);

  const commitPath = useCallback(
    (nextPath: string[], nextOptions: QuadrantCascaderOption[], closeAfter: boolean) => {
      if (!isControlled) {
        setUncontrolledValue(nextPath);
      }
      onValueChange?.(nextPath, nextOptions);
      if (closeAfter) {
        setOpen(false);
        setSearchQuery("");
        triggerRef.current?.focus?.();
      }
    },
    [isControlled, onValueChange],
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (resolvedDisabled) return;
      setOpen(nextOpen);
      if (nextOpen) {
        setActivePath(selectedPath);
        const targetCol = selectedPath.length > 0 ? Math.max(0, selectedPath.length - 1) : 0;
        setFocusedCol(targetCol);
        const levelOpts = resolveOptionsFromPath(options, selectedPath.slice(0, targetCol));
        const currentLevel =
          targetCol === 0 ? options : (levelOpts[levelOpts.length - 1]?.children ?? options);
        const matchIdx = currentLevel.findIndex((opt) => opt.value === selectedPath[targetCol]);
        setFocusedRow(matchIdx >= 0 ? matchIdx : Math.max(0, findFirstEnabledOption(currentLevel)));
      } else {
        setSearchQuery("");
      }
    },
    [options, resolvedDisabled, selectedPath],
  );

  const focusOption = useCallback((colIdx: number, rowIdx: number) => {
    setFocusedCol(colIdx);
    setFocusedRow(rowIdx);
    const key = `${colIdx}:${rowIdx}`;
    const el = optionRefs.current.get(key);
    if (el) {
      if (typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest" });
      if (typeof el.focus === "function") el.focus();
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const raf =
      typeof window !== "undefined" && typeof window.requestAnimationFrame === "function"
        ? window.requestAnimationFrame(() => {
            if (searchable && searchInputRef.current) {
              searchInputRef.current.focus();
            } else {
              focusOption(focusedCol, focusedRow);
            }
          })
        : 0;
    return () => {
      if (raf && typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(raf);
      }
    };
  }, [open, searchable]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOptionActivate = useCallback(
    (colIdx: number, option: QuadrantCascaderOption, fromHover = false) => {
      if (option.disabled) return;
      const nextPath = [...activePath.slice(0, colIdx), option.value];
      setActivePath(nextPath);

      if (fromHover) return;

      const hasChildren = Boolean(option.children && option.children.length > 0);
      const nextOptions = resolveOptionsFromPath(options, nextPath);

      if (hasChildren) {
        if (changeOnSelect) {
          commitPath(nextPath, nextOptions, false);
        }
      } else {
        commitPath(nextPath, nextOptions, true);
      }
    },
    [activePath, changeOnSelect, commitPath, options],
  );

  const handleColumnKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    colIdx: number,
    rowIdx: number,
    option: QuadrantCascaderOption,
  ) => {
    const colOptions = columns[colIdx] ?? [];

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        const nextRow = findNextEnabledOption(colOptions, rowIdx, 1);
        if (nextRow >= 0) focusOption(colIdx, nextRow);
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        const prevRow = findNextEnabledOption(colOptions, rowIdx, -1);
        if (prevRow >= 0) focusOption(colIdx, prevRow);
        break;
      }
      case "ArrowRight": {
        event.preventDefault();
        if (option.disabled) return;
        const hasChildren = Boolean(option.children && option.children.length > 0);
        if (hasChildren && option.children) {
          const nextPath = [...activePath.slice(0, colIdx), option.value];
          setActivePath(nextPath);
          const firstChild = Math.max(0, findFirstEnabledOption(option.children));
          setFocusedCol(colIdx + 1);
          setFocusedRow(firstChild);
          if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
            window.requestAnimationFrame(() => focusOption(colIdx + 1, firstChild));
          } else {
            focusOption(colIdx + 1, firstChild);
          }
        }
        break;
      }
      case "ArrowLeft": {
        event.preventDefault();
        if (colIdx > 0) {
          const parentCol = columns[colIdx - 1] ?? [];
          const parentVal = activePath[colIdx - 1];
          const parentRow = Math.max(
            0,
            parentCol.findIndex((item) => item.value === parentVal),
          );
          focusOption(colIdx - 1, parentRow);
        }
        break;
      }
      case "Enter":
      case " ": {
        event.preventDefault();
        if (option.disabled) return;
        const hasChildren = Boolean(option.children && option.children.length > 0);
        const nextPath = [...activePath.slice(0, colIdx), option.value];
        const nextOptions = resolveOptionsFromPath(options, nextPath);
        if (hasChildren) {
          setActivePath(nextPath);
          if (changeOnSelect) {
            commitPath(nextPath, nextOptions, false);
          } else if (option.children) {
            const firstChild = Math.max(0, findFirstEnabledOption(option.children));
            if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
              window.requestAnimationFrame(() => focusOption(colIdx + 1, firstChild));
            } else {
              focusOption(colIdx + 1, firstChild);
            }
          }
        } else {
          commitPath(nextPath, nextOptions, true);
        }
        break;
      }
      case "Escape": {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        setSearchQuery("");
        triggerRef.current?.focus?.();
        break;
      }
    }
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const isComposing = event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229;
    if (isComposing) return;

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setSearchQuery("");
      triggerRef.current?.focus?.();
      return;
    }

    if (isSearchMode) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSearchActiveIndex((prev) =>
          filteredPaths.length === 0 ? 0 : (prev + 1) % filteredPaths.length,
        );
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSearchActiveIndex((prev) =>
          filteredPaths.length === 0
            ? 0
            : (prev - 1 + filteredPaths.length) % filteredPaths.length,
        );
      } else if (event.key === "Enter") {
        event.preventDefault();
        const entry = filteredPaths[searchActiveIndex];
        if (entry && !entry.disabled) {
          commitPath(entry.values, entry.options, true);
        }
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const firstRow = Math.max(0, findFirstEnabledOption(columns[0] ?? []));
      focusOption(0, firstRow);
    }
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (resolvedDisabled) return;
    if (event.key === "ArrowDown" && !open) {
      event.preventDefault();
      handleOpenChange(true);
    }
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled) return;
    setActivePath([]);
    commitPath([], [], false);
    triggerRef.current?.focus?.();
  };

  const displayLabel =
    selectedOptions.length > 0
      ? selectedOptions.map((opt) => opt.label).join(separator)
      : "";
  const showClear = clearable && selectedPath.length > 0 && !resolvedDisabled;
  const resolvedAriaLabel =
    ariaLabel ?? (typeof label === "string" ? label : undefined) ?? placeholder;

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-1.5", className)}>
      {label ? (
        <label htmlFor={cascaderId} className="text-sm font-medium text-[var(--star-text)]">
          {label}
        </label>
      ) : null}

      {name ? <input type="hidden" name={name} value={selectedPath.join("/")} /> : null}

      <div className="relative flex w-full min-w-0 items-center">
        <CoronaPopover
          open={open}
          onOpenChange={handleOpenChange}
          side="bottom"
          align="start"
          offset={6}
          matchTriggerWidth={false}
          role="dialog"
          ariaLabel={resolvedAriaLabel}
          contentClassName="flex max-w-[calc(100vw-16px)] flex-col gap-2 overflow-hidden p-2"
          trigger={
            <button
              ref={triggerRef}
              id={cascaderId}
              type="button"
              role="combobox"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-required={resolvedRequired || undefined}
              aria-invalid={isInvalid}
              aria-describedby={mergedDescribedBy}
              aria-label={label ? undefined : ariaLabel}
              disabled={resolvedDisabled}
              onKeyDown={handleTriggerKeyDown}
              className={cn(
                "flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] text-left backdrop-blur-md",
                !isReduced &&
                  "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
                "focus:outline-none disabled:cursor-not-allowed disabled:opacity-55",
                TRIGGER_SIZE_CLASSES[size],
                showClear ? "pr-14" : "pr-9",
                isInvalid
                  ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-visible:border-[var(--star-danger)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
                  : open
                    ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]"
                    : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
                "forced-colors:border-[ButtonText]",
              )}
            >
              <span
                className={cn(
                  "min-w-0 flex-1 truncate",
                  displayLabel
                    ? "text-[var(--star-text)]"
                    : "text-[color-mix(in_oklab,var(--star-text-muted)_80%,transparent)]",
                )}
              >
                {displayLabel || placeholder}
              </span>
            </button>
          }
        >
          {searchable ? (
            <div className="relative shrink-0">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--star-text-faint)]"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchActiveIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 w-full min-w-[200px] rounded-[calc(var(--star-radius-control)-2px)] border border-[var(--star-border)] bg-[var(--star-surface)] pr-7 pl-8 text-[12.5px] text-[var(--star-text)] placeholder:text-[var(--star-text-faint)] focus-visible:border-[var(--star-accent)] focus-visible:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="清除搜索"
                  className="absolute top-1/2 right-1.5 inline-flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[var(--star-text-faint)] hover:text-[var(--star-text)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

          {isSearchMode ? (
            <div
              role="listbox"
              aria-label="搜索结果"
              className="flex max-h-64 min-w-[220px] flex-col gap-0.5 overflow-y-auto"
            >
              {filteredPaths.length > 0 ? (
                filteredPaths.map((entry, idx) => {
                  const isSelected =
                    entry.values.length === selectedPath.length &&
                    entry.values.every((val, i) => val === selectedPath[i]);
                  const isActive = idx === searchActiveIndex;
                  return (
                    <div
                      key={entry.values.join(">")}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={entry.disabled || undefined}
                      onMouseEnter={() => {
                        if (!entry.disabled) setSearchActiveIndex(idx);
                      }}
                      onClick={() => {
                        if (entry.disabled) return;
                        commitPath(entry.values, entry.options, true);
                      }}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-2 rounded-[calc(var(--star-radius-control)-2px)] px-2.5 py-2 text-[13px] select-none",
                        isActive
                          ? "bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)]"
                          : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)]",
                        entry.disabled && "cursor-not-allowed opacity-45",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {entry.labels.map((lbl, i) => (
                          <React.Fragment key={entry.values[i]}>
                            {i > 0 ? (
                              <span className="mx-1 text-[var(--star-text-faint)]">
                                {separator.trim() || "/"}
                              </span>
                            ) : null}
                            <span>{highlightMatch(lbl, searchQuery)}</span>
                          </React.Fragment>
                        ))}
                      </span>
                      {isSelected ? (
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[var(--star-accent)]"
                        />
                      ) : null}
                    </div>
                  );
                })
              ) : (
                <div className="px-3 py-6 text-center text-[12.5px] text-[var(--star-text-faint)]">
                  {emptyText}
                </div>
              )}
            </div>
          ) : (
            <div className="max-h-64 min-w-0 overflow-x-auto">
              <div ref={columnsTrackRef} className="relative flex min-w-max">
                <svg
                  data-cascader-trail="true"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible forced-colors:hidden"
                >
                  {trailPaths.map((seg) => (
                    <g key={seg.key}>
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="var(--star-accent)"
                        strokeWidth={3}
                        strokeLinecap="round"
                        opacity={0.18}
                      />
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="var(--star-accent)"
                        strokeWidth={1.35}
                        strokeLinecap="round"
                        opacity={0.78}
                      />
                      <circle cx={seg.x1} cy={seg.y1} r={2} fill="var(--star-spark)" opacity={0.9} />
                      <circle cx={seg.x2} cy={seg.y2} r={1.8} fill="var(--star-accent)" opacity={0.85} />
                    </g>
                  ))}
                </svg>
                {options.length === 0 ? (
                  <div className="min-w-[200px] px-3 py-6 text-center text-[12.5px] text-[var(--star-text-faint)]">
                    {emptyText}
                  </div>
                ) : (
                  columns.map((colOptions, colIdx) => (
                    <div
                      key={colIdx}
                      ref={(el) => {
                        if (el) colRefs.current.set(colIdx, el);
                        else colRefs.current.delete(colIdx);
                      }}
                      role="listbox"
                      aria-label={`第 ${colIdx + 1} 级星区`}
                      className={cn(
                        "flex max-h-64 min-w-[168px] shrink-0 flex-col gap-0.5 overflow-y-auto px-1",
                        colIdx > 0 && "border-l border-[var(--star-hairline)] pl-1.5",
                      )}
                    >
                    {colOptions.map((option, rowIdx) => {
                      const hasChildren = Boolean(option.children && option.children.length > 0);
                      const isExpanded = activePath[colIdx] === option.value;
                      const isCommitted =
                        selectedPath[colIdx] === option.value &&
                        (selectedPath.length === colIdx + 1 || isExpanded);
                      const isFocused = focusedCol === colIdx && focusedRow === rowIdx;

                      return (
                        <div
                          key={option.value}
                          ref={(el) => {
                            const key = `${colIdx}:${rowIdx}`;
                            if (el) optionRefs.current.set(key, el);
                            else optionRefs.current.delete(key);
                          }}
                          role="option"
                          aria-selected={isExpanded || isCommitted}
                          aria-disabled={option.disabled || undefined}
                          tabIndex={isFocused ? 0 : -1}
                          onFocus={() => {
                            setFocusedCol(colIdx);
                            setFocusedRow(rowIdx);
                          }}
                          onMouseEnter={() => {
                            if (option.disabled) return;
                            setFocusedCol(colIdx);
                            setFocusedRow(rowIdx);
                            if (expandTrigger === "hover") {
                              handleOptionActivate(colIdx, option, true);
                            }
                          }}
                          onClick={() => handleOptionActivate(colIdx, option, false)}
                          onKeyDown={(e) => handleColumnKeyDown(e, colIdx, rowIdx, option)}
                          className={cn(
                            "flex cursor-pointer items-center justify-between gap-2 rounded-[calc(var(--star-radius-control)-2px)] px-2.5 py-2 text-[13px] outline-none select-none",
                            !isReduced && "transition-colors duration-150",
                            isExpanded
                              ? "bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)] shadow-[inset_2px_0_0_var(--star-accent)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                              : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)]",
                            option.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
                            "focus-visible:ring-1 focus-visible:ring-[var(--star-accent)] focus-visible:ring-inset",
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{option.label}</div>
                            {option.description ? (
                              <div className="truncate text-[11px] text-[var(--star-text-faint)]">
                                {option.description}
                              </div>
                            ) : null}
                          </div>
                          {hasChildren ? (
                            <ChevronRight
                              aria-hidden="true"
                              className={cn(
                                "h-3.5 w-3.5 shrink-0",
                                isExpanded
                                  ? "text-[var(--star-accent)]"
                                  : "text-[var(--star-text-faint)]",
                              )}
                            />
                          ) : isCommitted ? (
                            <Check
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-[var(--star-accent)]"
                            />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
              </div>
            </div>
          )}
        </CoronaPopover>

        <div className="pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
          {showClear ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="清空选择"
              className="pointer-events-auto inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-4 w-4 text-[var(--star-text-muted)]",
              !isReduced && "transition-transform duration-200 ease-[var(--star-ease)]",
              open && "rotate-180 text-[var(--star-accent)]",
            )}
          />
        </div>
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
