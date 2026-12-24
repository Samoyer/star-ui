import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, ChevronDown, Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { OrbitalLayer, useOrbitalFloating } from "@/lib/orbital-floating";
import { DeepVoidEmpty } from "./deep-void-empty";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface ComboboxOption {
  value: string;
  label: string;
  subtitle?: string;
  group?: string;
  keywords?: string[];
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface StarfieldComboboxBaseProps {
  options: ComboboxOption[];
  placeholder?: string;
  emptyText?: string;
  creatable?: boolean;
  onCreateOption?: (query: string) => void;
  clearable?: boolean;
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

export interface StarfieldComboboxSingleProps extends StarfieldComboboxBaseProps {
  multiple?: false;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface StarfieldComboboxMultipleProps extends StarfieldComboboxBaseProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type StarfieldComboboxProps =
  | StarfieldComboboxSingleProps
  | StarfieldComboboxMultipleProps;

interface DisplayEntry {
  kind: "option" | "create";
  key: string;
  option?: ComboboxOption;
  createQuery?: string;
  group: string | null;
  disabled: boolean;
}

interface GroupedEntries {
  group: string | null;
  items: Array<{ entry: DisplayEntry; flatIndex: number }>;
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (!needle) return true;
  let ni = 0;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) ni++;
  }
  return ni === needle.length;
}

function matchScore(option: ComboboxOption, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const label = option.label.toLowerCase();
  const subtitle = (option.subtitle ?? "").toLowerCase();
  const group = (option.group ?? "").toLowerCase();
  const keywords = (option.keywords ?? []).map((kw) => kw.toLowerCase());

  if (label === q) return 100;
  if (label.startsWith(q)) return 90;
  if (label.includes(q)) return 80;
  if (keywords.some((kw) => kw.startsWith(q))) return 70;
  if (keywords.some((kw) => kw.includes(q))) return 60;
  if (subtitle.includes(q)) return 50;
  if (group.includes(q)) return 40;
  if (isSubsequence(q, label)) return 25;
  if (keywords.some((kw) => isSubsequence(q, kw))) return 15;
  return 0;
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + trimmed.length);
  const after = text.slice(idx + trimmed.length);

  return (
    <>
      {before}
      <mark className="rounded-[2px] bg-[color-mix(in_oklab,var(--star-accent)_28%,transparent)] px-0.5 text-[var(--star-text)]">
        {match}
      </mark>
      {after}
    </>
  );
}

function groupEntries(entries: DisplayEntry[]): GroupedEntries[] {
  const result: GroupedEntries[] = [];
  const groupMap = new Map<string, GroupedEntries>();

  entries.forEach((entry, flatIndex) => {
    const key = entry.group;
    if (key === null) {
      const last = result[result.length - 1];
      if (last && last.group === null) {
        last.items.push({ entry, flatIndex });
      } else {
        result.push({ group: null, items: [{ entry, flatIndex }] });
      }
      return;
    }

    let bucket = groupMap.get(key);
    if (!bucket) {
      bucket = { group: key, items: [] };
      groupMap.set(key, bucket);
      result.push(bucket);
    }
    bucket.items.push({ entry, flatIndex });
  });

  return result;
}

function findNextEnabled(entries: DisplayEntry[], start: number, dir: 1 | -1): number {
  const len = entries.length;
  if (len === 0) return -1;
  for (let step = 1; step <= len; step++) {
    const idx = (start + dir * step + len) % len;
    if (!entries[idx].disabled) return idx;
  }
  return -1;
}

function findFirstEnabled(entries: DisplayEntry[]): number {
  return entries.findIndex((item) => !item.disabled);
}

function findLastEnabled(entries: DisplayEntry[]): number {
  for (let i = entries.length - 1; i >= 0; i--) {
    if (!entries[i].disabled) return i;
  }
  return -1;
}

export function StarfieldCombobox(props: StarfieldComboboxProps) {
  const {
    options,
    placeholder = "搜索或选择…",
    emptyText,
    creatable = false,
    onCreateOption,
    clearable = false,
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
  } = props;

  const isMultiple = props.multiple === true;
  const autoId = useId();
  const listboxId = useId();
  const field = useStarField();
  const { isReduced, isVivid } = useStarMotion();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [uncontrolledSingle, setUncontrolledSingle] = useState<string>(
    !isMultiple ? (props.defaultValue ?? "") : "",
  );
  const [uncontrolledMultiple, setUncontrolledMultiple] = useState<string[]>(
    isMultiple ? (props.defaultValue ?? []) : [],
  );
  const [open, setOpen] = useState(false);
  const [present, setPresent] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (open) setPresent(true);
  }, [open]);

  const comboboxId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${comboboxId}-error` : helperText ? `${comboboxId}-helper` : undefined;
  const mergedDescribedBy = Array.from(
    new Set(
      [ariaDescribedBy, ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");

  const isInvalid = ariaInvalid !== undefined ? ariaInvalid : error || field?.invalid ? true : undefined;
  const resolvedRequired = required ?? field?.required;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;

  const singleValue = !isMultiple
    ? props.value !== undefined
      ? props.value
      : uncontrolledSingle
    : "";

  const multipleValues = isMultiple
    ? props.value !== undefined
      ? props.value
      : uncontrolledMultiple
    : [];

  const optionMap = useMemo(() => {
    const map = new Map<string, ComboboxOption>();
    for (const opt of options) {
      map.set(opt.value, opt);
    }
    return map;
  }, [options]);

  const selectedSingleOption = !isMultiple ? optionMap.get(singleValue) : undefined;
  const trimmedQuery = query.trim();

  const entries = useMemo<DisplayEntry[]>(() => {
    const scored = options
      .map((option, order) => ({
        option,
        order,
        score: matchScore(option, trimmedQuery),
      }))
      .filter((item) => item.score > 0);

    if (trimmedQuery) {
      scored.sort((a, b) => b.score - a.score || a.order - b.order);
    }

    const result: DisplayEntry[] = scored.map(({ option }) => ({
      kind: "option",
      key: `opt-${option.value}`,
      option,
      group: option.group ?? null,
      disabled: Boolean(option.disabled),
    }));

    if (creatable && trimmedQuery.length > 0) {
      const lower = trimmedQuery.toLowerCase();
      const exists = options.some(
        (opt) => opt.label.toLowerCase() === lower || opt.value.toLowerCase() === lower,
      );
      if (!exists) {
        result.push({
          kind: "create",
          key: `create-${lower}`,
          createQuery: trimmedQuery,
          group: null,
          disabled: false,
        });
      }
    }

    return result;
  }, [options, trimmedQuery, creatable]);

  const groups = useMemo(() => groupEntries(entries), [entries]);
  const getOptionId = (index: number) => `${comboboxId}-opt-${index}`;

  const commitSingle = (nextValue: string) => {
    if (isMultiple) return;
    if (props.value === undefined) {
      setUncontrolledSingle(nextValue);
    }
    props.onValueChange?.(nextValue);
  };

  const commitMultiple = (nextValues: string[]) => {
    if (!isMultiple) return;
    if (props.value === undefined) {
      setUncontrolledMultiple(nextValues);
    }
    props.onValueChange?.(nextValues);
  };

  const isSelectedValue = (val: string) =>
    isMultiple ? multipleValues.includes(val) : singleValue === val;

  const hasSelection = isMultiple ? multipleValues.length > 0 : singleValue !== "";

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const node = optionRefs.current[activeIndex];
    if (node && typeof node.scrollIntoView === "function") {
      node.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    if (entries.length === 0) {
      setActiveIndex(-1);
    } else if (activeIndex < 0 || activeIndex >= entries.length || entries[activeIndex]?.disabled) {
      setActiveIndex(findFirstEnabled(entries));
    }
  }, [entries, open, activeIndex]);

  const selectEntry = (index: number) => {
    const entry = entries[index];
    if (!entry || entry.disabled) return;

    if (entry.kind === "create" && entry.createQuery) {
      const created = entry.createQuery;
      onCreateOption?.(created);
      if (isMultiple) {
        if (!multipleValues.includes(created)) {
          commitMultiple([...multipleValues, created]);
        }
        setQuery("");
        inputRef.current?.focus();
      } else {
        commitSingle(created);
        setQuery("");
        setOpen(false);
        inputRef.current?.focus();
      }
      return;
    }

    const opt = entry.option;
    if (!opt) return;

    if (isMultiple) {
      const next = multipleValues.includes(opt.value)
        ? multipleValues.filter((val) => val !== opt.value)
        : [...multipleValues, opt.value];
      commitMultiple(next);
      setQuery("");
      inputRef.current?.focus();
    } else {
      commitSingle(opt.value);
      setQuery("");
      setOpen(false);
      inputRef.current?.focus();
    }
  };

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (resolvedDisabled && nextOpen) return;
      setOpen(nextOpen);
      if (nextOpen) {
        const selectedIdx = entries.findIndex(
          (entry) =>
            entry.kind === "option" &&
            entry.option &&
            (isMultiple
              ? multipleValues.includes(entry.option.value)
              : singleValue === entry.option.value) &&
            !entry.disabled,
        );
        setActiveIndex(selectedIdx >= 0 ? selectedIdx : findFirstEnabled(entries));
      } else {
        setQuery("");
      }
    },
    [entries, isMultiple, multipleValues, resolvedDisabled, singleValue],
  );

  const floating = useOrbitalFloating({
    open,
    onOpenChange: handleOpenChange,
    placement: "bottom",
    align: "start",
    offset: 6,
    matchAnchorWidth: true,
    closeOnOutsideClick: true,
    closeOnEscape: true,
    restoreFocus: false,
  });

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled) return;
    if (isMultiple) {
      commitMultiple([]);
    } else {
      commitSingle("");
    }
    setQuery("");
    inputRef.current?.focus();
  };

  const handleRemoveChip = (event: React.MouseEvent<HTMLButtonElement>, val: string) => {
    event.stopPropagation();
    if (resolvedDisabled || !isMultiple) return;
    commitMultiple(multipleValues.filter((item) => item !== val));
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (resolvedDisabled) return;
    const isImeComposing =
      event.nativeEvent.isComposing || event.keyCode === 229;

    if (event.key === "ArrowDown") {
      if (isImeComposing) return;
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(findFirstEnabled(entries));
      } else {
        setActiveIndex((prev) => findNextEnabled(entries, prev < 0 ? -1 : prev, 1));
      }
      return;
    }

    if (event.key === "ArrowUp") {
      if (isImeComposing) return;
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(findLastEnabled(entries));
      } else {
        setActiveIndex((prev) => findNextEnabled(entries, prev < 0 ? entries.length : prev, -1));
      }
      return;
    }

    if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(findFirstEnabled(entries));
      return;
    }

    if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(findLastEnabled(entries));
      return;
    }

    if (event.key === "Enter") {
      if (isImeComposing) return;
      if (open && activeIndex >= 0 && !entries[activeIndex]?.disabled) {
        event.preventDefault();
        selectEntry(activeIndex);
      } else if (!open) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "Backspace" && isMultiple && query === "" && multipleValues.length > 0) {
      commitMultiple(multipleValues.slice(0, -1));
      return;
    }

    if (event.key === "Tab" && open) {
      setOpen(false);
      setQuery("");
    }
  };

  const showClear = clearable && hasSelection && !resolvedDisabled;
  const resolvedAriaLabel =
    ariaLabel ?? (typeof label === "string" ? label : undefined) ?? placeholder;
  const inputPlaceholder = isMultiple
    ? multipleValues.length === 0
      ? placeholder
      : ""
    : selectedSingleOption
      ? selectedSingleOption.label
      : singleValue
        ? singleValue
        : placeholder;

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={comboboxId}
          className="text-sm font-medium text-[var(--star-text)]"
        >
          {label}
        </label>
      ) : null}

      {name ? (
        isMultiple ? (
          multipleValues.map((val) => (
            <input key={val} type="hidden" name={name} value={val} />
          ))
        ) : (
          <input type="hidden" name={name} value={singleValue} />
        )
      ) : null}

      <div ref={floating.setAnchorRef} className="relative flex w-full items-center">
        <div
          onClick={() => {
            if (resolvedDisabled) return;
            if (!open) handleOpenChange(true);
            inputRef.current?.focus();
          }}
          className={cn(
            "flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] px-3 py-1.5 backdrop-blur-md",
            "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
            showClear ? "pr-14" : "pr-9",
            resolvedDisabled ? "cursor-not-allowed opacity-55" : "cursor-text",
            isInvalid
              ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-within:border-[var(--star-danger)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
              : open
                ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]"
                : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-within:border-[var(--star-accent)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
            "forced-colors:border-[ButtonText]",
          )}
        >
          {isMultiple
            ? multipleValues.map((val) => {
                const chipOpt = optionMap.get(val);
                const chipLabel = chipOpt?.label ?? val;
                return (
                  <span
                    key={val}
                    className="inline-flex max-w-full items-center gap-1 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_35%,var(--star-hairline-strong))] bg-[color-mix(in_oklab,var(--star-accent)_14%,var(--star-surface-elevated))] py-0.5 pr-1 pl-2.5 text-[12px] leading-snug font-medium text-[var(--star-text)] forced-colors:border-[Highlight]"
                  >
                    <span className="truncate">{chipLabel}</span>
                    {!resolvedDisabled ? (
                      <button
                        type="button"
                        aria-label={`移除 ${chipLabel}`}
                        onClick={(event) => handleRemoveChip(event, val)}
                        className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-text)_12%,transparent)] hover:text-[var(--star-text)]"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : null}
                  </span>
                );
              })
            : null}

          {!isMultiple && selectedSingleOption?.icon && !query ? (
            <span aria-hidden="true" className="shrink-0 text-[var(--star-text-muted)]">
              {selectedSingleOption.icon}
            </span>
          ) : null}

          <input
            ref={inputRef}
            id={comboboxId}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listboxId : undefined}
            aria-activedescendant={open && activeIndex >= 0 ? getOptionId(activeIndex) : undefined}
            aria-required={resolvedRequired || undefined}
            aria-invalid={isInvalid}
            aria-describedby={mergedDescribedBy || undefined}
            aria-label={label ? undefined : resolvedAriaLabel}
            disabled={resolvedDisabled}
            value={query}
            placeholder={inputPlaceholder}
            onChange={(event) => {
              setQuery(event.target.value);
              if (!open) setOpen(true);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className={cn(
              "min-w-[6rem] flex-1 bg-transparent py-1 text-sm text-[var(--star-text)] focus:outline-none disabled:cursor-not-allowed",
              !isMultiple && selectedSingleOption && !query
                ? "placeholder:text-[var(--star-text)]"
                : "placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_80%,transparent)]",
            )}
          />
        </div>

        <OrbitalLayer
          open={open || present}
          floatingRef={floating.setFloatingRef}
          resolvedSide={floating.resolvedSide}
          style={floating.floatingStyle}
          dataState={open ? "open" : "closed"}
        >
          <AnimatePresence
            onExitComplete={() => {
              if (!open) setPresent(false);
            }}
          >
            {open ? (
              <motion.div
                key="starfield-combobox-layer"
                data-side={floating.resolvedSide}
                initial={
                  isReduced
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: floating.resolvedSide === "top" ? 6 : -6,
                        scale: 0.96,
                      }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  isReduced
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: floating.resolvedSide === "top" ? 4 : -4,
                        scale: 0.97,
                      }
                }
                transition={{ duration: isReduced ? 0.12 : 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="relative max-h-72 overflow-y-auto rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_94%,black_6%)] p-1.5 text-sm text-[var(--star-text)] shadow-[0_20px_54px_-16px_rgba(0,0,0,0.82),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_12%,transparent)] backdrop-blur-xl forced-colors:border-[CanvasText]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_60%,transparent)] to-transparent"
                />

                <div
                  id={listboxId}
                  role="listbox"
                  aria-label={resolvedAriaLabel}
                  aria-multiselectable={isMultiple ? true : undefined}
                  className="relative z-10"
                >
                  {entries.length === 0 ? (
                    <DeepVoidEmpty
                      preset="search"
                      size="sm"
                      title={emptyText ?? "未找到匹配项"}
                      description={trimmedQuery ? `没有与「${trimmedQuery}」匹配的选项` : undefined}
                    />
                  ) : (
                    groups.map((bucket, groupIdx) => {
                      const groupLabelId = bucket.group ? `${comboboxId}-group-${groupIdx}` : undefined;
                      const renderedItems = bucket.items.map(({ entry, flatIndex }) => {
                        const isActive = flatIndex === activeIndex;
                        const isSelected =
                          entry.kind === "option" && entry.option
                            ? isSelectedValue(entry.option.value)
                            : false;

                        if (entry.kind === "create") {
                          return (
                            <div
                              key={entry.key}
                              ref={(el) => {
                                optionRefs.current[flatIndex] = el;
                              }}
                              id={getOptionId(flatIndex)}
                              role="option"
                              aria-selected={false}
                              onMouseEnter={() => setActiveIndex(flatIndex)}
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => selectEntry(flatIndex)}
                              className="relative flex cursor-pointer items-center gap-2 rounded-[calc(var(--star-radius-control)-2px)] px-2.5 py-2 text-sm text-[var(--star-accent)] select-none"
                            >
                              {isActive ? (
                                <motion.span
                                  layoutId={`${comboboxId}-active-option`}
                                  transition={
                                    isReduced
                                      ? { duration: 0 }
                                      : { type: "spring", stiffness: 560, damping: 40, bounce: isVivid ? 0.16 : 0 }
                                  }
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 rounded-[calc(var(--star-radius-control)-2px)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] ring-1 ring-inset ring-[color-mix(in_oklab,var(--star-accent)_26%,transparent)] forced-colors:bg-[Highlight]"
                                />
                              ) : null}
                              <Plus className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                              <span className="relative z-10 truncate">
                                创建「{entry.createQuery}」
                              </span>
                            </div>
                          );
                        }

                        const opt = entry.option!;
                        return (
                          <div
                            key={entry.key}
                            ref={(el) => {
                              optionRefs.current[flatIndex] = el;
                            }}
                            id={getOptionId(flatIndex)}
                            role="option"
                            aria-selected={isSelected}
                            aria-disabled={opt.disabled || undefined}
                            onMouseEnter={() => {
                              if (!opt.disabled) setActiveIndex(flatIndex);
                            }}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => selectEntry(flatIndex)}
                            className={cn(
                              "relative flex items-center justify-between gap-2.5 rounded-[calc(var(--star-radius-control)-2px)] px-2.5 py-2 text-sm select-none",
                              "transition-colors duration-150",
                              opt.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer",
                              isSelected
                                ? "font-medium text-[var(--star-text)]"
                                : "text-[color-mix(in_oklab,var(--star-text)_88%,transparent)]",
                            )}
                          >
                            {isActive ? (
                              <motion.span
                                layoutId={`${comboboxId}-active-option`}
                                transition={
                                  isReduced
                                    ? { duration: 0 }
                                    : { type: "spring", stiffness: 560, damping: 40, bounce: isVivid ? 0.16 : 0 }
                                }
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 rounded-[calc(var(--star-radius-control)-2px)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] ring-1 ring-inset ring-[color-mix(in_oklab,var(--star-accent)_26%,transparent)] forced-colors:bg-[Highlight]"
                              />
                            ) : null}

                            <span className="relative z-10 flex min-w-0 flex-1 items-center gap-2">
                              {opt.icon ? (
                                <span aria-hidden="true" className="shrink-0 text-[var(--star-text-muted)]">
                                  {opt.icon}
                                </span>
                              ) : null}
                              <span className="flex min-w-0 flex-col">
                                <span className="truncate">
                                  {renderHighlightedText(opt.label, trimmedQuery)}
                                </span>
                                {opt.subtitle ? (
                                  <span className="truncate text-[12px] font-normal text-[var(--star-text-muted)]">
                                    {renderHighlightedText(opt.subtitle, trimmedQuery)}
                                  </span>
                                ) : null}
                              </span>
                            </span>

                            {isSelected ? (
                              <Check
                                aria-hidden="true"
                                className="relative z-10 h-4 w-4 shrink-0 text-[var(--star-accent)]"
                              />
                            ) : null}
                          </div>
                        );
                      });

                      if (!bucket.group) {
                        return <React.Fragment key={`ungrouped-${groupIdx}`}>{renderedItems}</React.Fragment>;
                      }

                      return (
                        <div
                          key={bucket.group}
                          role="group"
                          aria-labelledby={groupLabelId}
                          className={cn(
                            groupIdx > 0 && "mt-1.5 border-t border-[var(--star-hairline)] pt-1.5",
                          )}
                        >
                          <div
                            id={groupLabelId}
                            className="font-star-mono px-2.5 pt-1 pb-1.5 text-[11px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase"
                          >
                            {bucket.group}
                          </div>
                          {renderedItems}
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </OrbitalLayer>

        {showClear ? (
          <button
            type="button"
            aria-label="清除选择"
            onClick={handleClear}
            className="absolute right-8 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] hover:text-[var(--star-text)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}

        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? "收起选项" : "展开选项"}
          disabled={resolvedDisabled}
          onClick={(event) => {
            event.stopPropagation();
            if (resolvedDisabled) return;
            handleOpenChange(!open);
            inputRef.current?.focus();
          }}
          className="absolute right-2.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center text-[var(--star-text-muted)] transition-transform duration-200 ease-[var(--star-ease)] disabled:cursor-not-allowed"
        >
          <ChevronDown
            aria-hidden="true"
            className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180 text-[var(--star-accent)]")}
          />
        </button>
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
