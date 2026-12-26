import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, ChevronDown, X } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { CoronaPopover } from "./corona-popover";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface OrbitSelectOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface OrbitSelectProps {
  options: OrbitSelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  clearable?: boolean;
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

const TRIGGER_SIZE_CLASSES: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-[calc(1.75rem*var(--star-density-scale))] pl-[calc(0.5rem*var(--star-density-scale))] text-[11.5px]",
  sm: "h-[var(--star-control-h-sm)] pl-[calc(0.75rem*var(--star-density-scale))] text-[13px]",
  md: "h-[var(--star-control-h-md)] pl-[calc(0.875rem*var(--star-density-scale))] text-sm",
  lg: "h-[var(--star-control-h-lg)] pl-[calc(1rem*var(--star-density-scale))] text-[15px]",
};

interface GroupedOptions {
  group: string | null;
  items: Array<{ option: OrbitSelectOption; flatIndex: number }>;
}

function groupOptions(options: OrbitSelectOption[]): GroupedOptions[] {
  const result: GroupedOptions[] = [];
  const groupMap = new Map<string, GroupedOptions>();

  options.forEach((option, flatIndex) => {
    const key = option.group ?? null;
    if (key === null) {
      const last = result[result.length - 1];
      if (last && last.group === null) {
        last.items.push({ option, flatIndex });
      } else {
        result.push({ group: null, items: [{ option, flatIndex }] });
      }
      return;
    }

    let bucket = groupMap.get(key);
    if (!bucket) {
      bucket = { group: key, items: [] };
      groupMap.set(key, bucket);
      result.push(bucket);
    }
    bucket.items.push({ option, flatIndex });
  });

  return result;
}

function findNextEnabledIndex(
  options: OrbitSelectOption[],
  startIndex: number,
  direction: 1 | -1,
): number {
  const len = options.length;
  if (len === 0) return -1;
  for (let step = 1; step <= len; step++) {
    const idx = (startIndex + direction * step + len) % len;
    if (!options[idx].disabled) return idx;
  }
  return -1;
}

function findFirstEnabledIndex(options: OrbitSelectOption[]): number {
  return options.findIndex((opt) => !opt.disabled);
}

function findLastEnabledIndex(options: OrbitSelectOption[]): number {
  for (let i = options.length - 1; i >= 0; i--) {
    if (!options[i].disabled) return i;
  }
  return -1;
}

export function OrbitSelect({
  options,
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  placeholder = "请选择…",
  label,
  helperText,
  error,
  disabled,
  required,
  size = "md",
  clearable = false,
  name,
  id,
  className,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: OrbitSelectProps) {
  const autoId = useId();
  const field = useStarField();
  const { isReduced, isVivid } = useStarMotion();
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const typeaheadRef = useRef<{ buffer: string; timer: ReturnType<typeof setTimeout> | null }>({
    buffer: "",
    timer: null,
  });

  const selectId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined;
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

  const isControlled = controlledValue !== undefined;
  const selectedValue = isControlled ? controlledValue : uncontrolledValue;
  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === selectedValue),
    [options, selectedValue],
  );
  const groups = useMemo(() => groupOptions(options), [options]);

  const getOptionId = (index: number) => `${selectId}-opt-${index}`;

  const commitValue = (nextValue: string) => {
    if (!isControlled) {
      setUncontrolledValue(nextValue);
    }
    onValueChange?.(nextValue);
  };

  const selectOptionAt = (index: number) => {
    const opt = options[index];
    if (!opt || opt.disabled) return;
    commitValue(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const openAndFocus = (mode: "selected" | "first" | "last" | number) => {
    if (resolvedDisabled) return;
    let target = -1;
    if (typeof mode === "number") {
      target = mode;
    } else if (mode === "first") {
      target = findFirstEnabledIndex(options);
    } else if (mode === "last") {
      target = findLastEnabledIndex(options);
    } else {
      const selectedIdx = options.findIndex(
        (opt) => opt.value === selectedValue && !opt.disabled,
      );
      target = selectedIdx >= 0 ? selectedIdx : findFirstEnabledIndex(options);
    }
    setActiveIndex(target);
    setOpen(true);
  };

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const node = optionRefs.current[activeIndex];
    if (node && typeof node.scrollIntoView === "function") {
      node.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeIndex]);

  useEffect(() => {
    return () => {
      if (typeaheadRef.current.timer) {
        clearTimeout(typeaheadRef.current.timer);
      }
    };
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    if (resolvedDisabled && nextOpen) return;
    if (nextOpen) {
      const selectedIdx = options.findIndex(
        (opt) => opt.value === selectedValue && !opt.disabled,
      );
      setActiveIndex(selectedIdx >= 0 ? selectedIdx : findFirstEnabledIndex(options));
    }
    setOpen(nextOpen);
  };

  const runTypeahead = (char: string) => {
    const state = typeaheadRef.current;
    if (state.timer) clearTimeout(state.timer);
    state.buffer += char.toLowerCase();
    state.timer = setTimeout(() => {
      state.buffer = "";
      state.timer = null;
    }, 500);

    const start = open && activeIndex >= 0 ? activeIndex + 1 : 0;
    const len = options.length;
    for (let offset = 0; offset < len; offset++) {
      const idx = state.buffer.length === 1 ? (start + offset) % len : offset;
      const opt = options[idx];
      if (!opt.disabled && opt.label.toLowerCase().startsWith(state.buffer)) {
        if (!open) {
          openAndFocus(idx);
        } else {
          setActiveIndex(idx);
        }
        return;
      }
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (resolvedDisabled) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openAndFocus("selected");
      } else {
        setActiveIndex((prev) => findNextEnabledIndex(options, prev < 0 ? -1 : prev, 1));
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openAndFocus("last");
      } else {
        setActiveIndex((prev) =>
          findNextEnabledIndex(options, prev < 0 ? options.length : prev, -1),
        );
      }
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      const first = findFirstEnabledIndex(options);
      if (!open) openAndFocus(first);
      else setActiveIndex(first);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      const last = findLastEnabledIndex(options);
      if (!open) openAndFocus(last);
      else setActiveIndex(last);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        openAndFocus("selected");
      } else if (activeIndex >= 0 && !options[activeIndex]?.disabled) {
        selectOptionAt(activeIndex);
      } else {
        setOpen(false);
      }
      return;
    }

    if (event.key === "Tab" && open) {
      setOpen(false);
      return;
    }

    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key !== " "
    ) {
      runTypeahead(event.key);
    }
  };

  const showClear = clearable && selectedValue !== "" && !resolvedDisabled;
  const resolvedAriaLabel =
    ariaLabel ?? (typeof label === "string" ? label : undefined) ?? placeholder;

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-[var(--star-text)]"
        >
          {label}
        </label>
      ) : null}

      {name ? <input type="hidden" name={name} value={selectedValue} /> : null}

      <div className="relative flex w-full items-center">
        <CoronaPopover
          open={open}
          onOpenChange={handleOpenChange}
          side="bottom"
          align={size === "xs" ? "end" : "start"}
          offset={6}
          matchTriggerWidth={size !== "xs"}
          role="listbox"
          ariaLabel={resolvedAriaLabel}
          contentClassName={cn(
            "max-h-72 overflow-y-auto p-[calc(0.375rem*var(--star-density-scale))]",
            size === "xs" && "min-w-[136px]",
          )}
          trigger={
            <button
              ref={triggerRef}
              id={selectId}
              type="button"
              role="combobox"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-activedescendant={open && activeIndex >= 0 ? getOptionId(activeIndex) : undefined}
              aria-required={resolvedRequired || undefined}
              aria-invalid={isInvalid}
              aria-describedby={mergedDescribedBy || undefined}
              aria-label={label ? undefined : ariaLabel}
              disabled={resolvedDisabled}
              onKeyDown={handleKeyDown}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] text-left backdrop-blur-md",
                "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
                "focus:outline-none disabled:cursor-not-allowed disabled:opacity-55",
                TRIGGER_SIZE_CLASSES[size],
                size === "xs"
                  ? showClear
                    ? "pr-11"
                    : "pr-6"
                  : showClear
                    ? "pr-14"
                    : "pr-9",
                isInvalid
                  ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-visible:border-[var(--star-danger)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
                  : open
                    ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]"
                    : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
                "forced-colors:border-[ButtonText]",
              )}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2 truncate">
                {selectedOption?.icon ? (
                  <span aria-hidden="true" className="shrink-0 text-[var(--star-text-muted)]">
                    {selectedOption.icon}
                  </span>
                ) : null}
                <span
                  className={cn(
                    "truncate",
                    selectedOption
                      ? "text-[var(--star-text)]"
                      : "text-[color-mix(in_oklab,var(--star-text-muted)_80%,transparent)]",
                  )}
                >
                  {selectedOption ? selectedOption.label : placeholder}
                </span>
              </span>
            </button>
          }
        >
          {options.length === 0 ? (
            <div className="px-3 py-4 text-center text-[13px] text-[var(--star-text-muted)]">
              暂无可选项
            </div>
          ) : (
            groups.map((bucket, groupIdx) => {
              const groupLabelId = bucket.group ? `${selectId}-group-${groupIdx}` : undefined;
              const renderedItems = bucket.items.map(({ option, flatIndex }) => {
                const isSelected = option.value === selectedValue;
                const isActive = flatIndex === activeIndex;
                return (
                  <div
                    key={option.value}
                    ref={(el) => {
                      optionRefs.current[flatIndex] = el;
                    }}
                    id={getOptionId(flatIndex)}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onMouseEnter={() => {
                      if (!option.disabled) setActiveIndex(flatIndex);
                    }}
                    onMouseDown={(event) => {
                      event.preventDefault();
                    }}
                    onClick={() => selectOptionAt(flatIndex)}
                    className={cn(
                      "relative flex items-center justify-between gap-2.5 rounded-[calc(var(--star-radius-control)-2px)] select-none",
                      size === "xs"
                        ? "px-[calc(0.5rem*var(--star-density-scale))] py-[calc(0.375rem*var(--star-density-scale))] text-[12.5px]"
                        : "px-[calc(0.625rem*var(--star-density-scale))] py-[calc(0.5rem*var(--star-density-scale))] text-sm",
                      "transition-colors duration-150",
                      option.disabled
                        ? "cursor-not-allowed opacity-45"
                        : "cursor-pointer",
                      isSelected
                        ? "font-medium text-[var(--star-text)]"
                        : "text-[color-mix(in_oklab,var(--star-text)_88%,transparent)]",
                    )}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId={`${selectId}-active-option`}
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
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 shrink-0 rounded-full transition-opacity duration-150",
                          isActive || isSelected
                            ? "bg-[var(--star-accent)] opacity-100 shadow-[0_0_8px_var(--star-accent)]"
                            : "opacity-0",
                          isVivid && isActive && !isReduced && "star-pulsar-dot",
                        )}
                      />
                      {option.icon ? (
                        <span aria-hidden="true" className="shrink-0 text-[var(--star-text-muted)]">
                          {option.icon}
                        </span>
                      ) : null}
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{option.label}</span>
                        {option.description ? (
                          <span className="truncate text-[12px] font-normal text-[var(--star-text-muted)]">
                            {option.description}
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
                  className={cn(groupIdx > 0 && "mt-1.5 border-t border-[var(--star-hairline)] pt-1.5")}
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
        </CoronaPopover>

        {showClear ? (
          <button
            type="button"
            aria-label="清除选择"
            onClick={() => {
              commitValue("");
              triggerRef.current?.focus();
            }}
            className={cn(
              "absolute inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] hover:text-[var(--star-text)]",
              size === "xs" ? "right-6" : "right-8",
            )}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}

        <ChevronDown
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute text-[var(--star-text-muted)] transition-transform duration-200 ease-[var(--star-ease)]",
            size === "xs" ? "right-2 h-3.5 w-3.5" : "right-3 h-4 w-4",
            open && "rotate-180 text-[var(--star-accent)]",
          )}
        />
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

export interface OrbitNativeSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  ref?: React.Ref<HTMLSelectElement>;
  label?: string;
  helperText?: string;
  error?: string;
  size?: "xs" | "sm" | "md" | "lg";
  options?: OrbitSelectOption[];
  placeholder?: string;
}

const NATIVE_SIZE_CLASSES: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-[calc(1.75rem*var(--star-density-scale))] text-[11.5px] leading-[calc(1.75rem*var(--star-density-scale))]",
  sm: "h-[var(--star-control-h-sm)] text-[13px] leading-[var(--star-control-h-sm)]",
  md: "h-[var(--star-control-h-md)] text-sm leading-[var(--star-control-h-md)]",
  lg: "h-[var(--star-control-h-lg)] text-[15px] leading-[var(--star-control-h-lg)]",
};

export function OrbitNativeSelect({
  ref,
  id,
  label,
  helperText,
  error,
  size = "md",
  options,
  placeholder,
  className,
  required,
  disabled,
  children,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: OrbitNativeSelectProps) {
  const autoId = useId();
  const field = useStarField();
  const selectId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined;
  const mergedDescribedBy = Array.from(
    new Set(
      [ariaDescribedBy, ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");
  const isInvalid = ariaInvalid !== undefined ? ariaInvalid : error || field?.invalid ? true : undefined;
  const resolvedRequired = required ?? field?.required;
  const resolvedDisabled = disabled ?? field?.disabled;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-[var(--star-text)]"
        >
          {label}
        </label>
      ) : null}

      <div className="star-select-wrap relative w-full">
        <select
          ref={ref}
          id={selectId}
          required={resolvedRequired}
          disabled={resolvedDisabled}
          aria-invalid={isInvalid}
          aria-describedby={mergedDescribedBy || undefined}
          className={cn(
            "star-select w-full disabled:cursor-not-allowed disabled:opacity-55",
            NATIVE_SIZE_CLASSES[size],
            isInvalid &&
              "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-visible:border-[var(--star-danger)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]",
            className,
          )}
          {...rest}
        >
          {placeholder !== undefined ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>

        <ChevronDown
          aria-hidden="true"
          className="star-select-fallback-icon pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[var(--star-text-muted)]"
        />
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
