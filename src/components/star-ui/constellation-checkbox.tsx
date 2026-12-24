import React, { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

interface CheckboxGroupContextValue {
  name?: string;
  values: string[];
  toggleValue: (itemValue: string, nextChecked: boolean) => void;
  disabled: boolean;
  invalid: boolean;
  describedBy?: string;
}

const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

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

export interface ConstellationCheckboxProps {
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  name?: string;
  value?: string;
  size?: "sm" | "md";
  id?: string;
  className?: string;
  required?: boolean;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
  ref?: React.Ref<HTMLInputElement>;
}

const CHECK_PATH = "M 3.5 9 L 7 12.5 L 13 4.8";
const INDETERMINATE_PATH = "M 3.8 8 H 12.2";

const CHECK_NODES = [
  { cx: 3.5, cy: 9 },
  { cx: 7, cy: 12.5 },
  { cx: 13, cy: 4.8 },
];

const INDETERMINATE_NODES = [
  { cx: 3.8, cy: 8 },
  { cx: 12.2, cy: 8 },
];

export function ConstellationCheckbox({
  checked: controlledChecked,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  disabled,
  name,
  value,
  size = "md",
  id,
  className,
  required,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ref,
}: ConstellationCheckboxProps) {
  const autoId = useId();
  const group = useContext(CheckboxGroupContext);
  const field = useStarField();
  const { isReduced, isVivid } = useStarMotion();
  const inputLocalRef = useRef<HTMLInputElement | null>(null);

  const [uncontrolledState, setUncontrolledState] = useState<boolean | "indeterminate">(defaultChecked);

  const isInGroup = group !== null && value !== undefined;
  const resolvedState: boolean | "indeterminate" = isInGroup
    ? group.values.includes(value)
    : controlledChecked !== undefined
      ? controlledChecked
      : uncontrolledState;

  const isIndeterminate = resolvedState === "indeterminate";
  const isChecked = resolvedState === true;

  const inputId = id ?? (!group ? field?.id : undefined) ?? autoId;
  const descriptionId = description ? `${inputId}-desc` : undefined;
  const resolvedDisabled = disabled ?? group?.disabled ?? field?.disabled ?? false;
  const resolvedRequired = required ?? (!group ? field?.required : undefined);
  const resolvedName = name ?? group?.name;
  const isInvalid =
    ariaInvalid !== undefined
      ? ariaInvalid
      : group?.invalid || (!group && field?.invalid)
        ? true
        : undefined;
  const mergedDescribedBy = mergeDescribedBy(
    ariaDescribedBy,
    descriptionId,
    group?.describedBy,
    !group ? field?.describedBy : undefined,
  );

  useEffect(() => {
    if (inputLocalRef.current) {
      inputLocalRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  const setInputRef = (node: HTMLInputElement | null) => {
    inputLocalRef.current = node;
    if (node) {
      node.indeterminate = isIndeterminate;
    }
    if (typeof ref === "function") {
      ref(node);
    } else if (ref && "current" in ref) {
      (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (resolvedDisabled) return;
    const nextChecked = isIndeterminate ? true : event.target.checked;
    if (isInGroup) {
      group.toggleValue(value, nextChecked);
    } else if (controlledChecked === undefined) {
      setUncontrolledState(nextChecked);
    }
    onCheckedChange?.(nextChecked);
  };

  const isActive = isChecked || isIndeterminate;
  const boxSizeClass = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";
  const svgSizeClass = size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5";
  const pathDuration = isReduced ? 0 : isVivid ? 0.24 : 0.2;

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "group relative inline-flex items-start gap-2.5 select-none",
        resolvedDisabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
        className,
      )}
    >
      <input
        ref={setInputRef}
        id={inputId}
        type="checkbox"
        className="peer sr-only"
        name={resolvedName}
        value={value}
        checked={isChecked}
        disabled={resolvedDisabled}
        required={resolvedRequired}
        aria-checked={isIndeterminate ? "mixed" : isChecked}
        aria-label={ariaLabel}
        aria-invalid={isInvalid}
        aria-describedby={mergedDescribedBy}
        onChange={handleChange}
      />

      <span
        aria-hidden="true"
        className={cn(
          "relative mt-0.5 flex shrink-0 items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] border",
          "transition-[background-color,border-color,box-shadow] duration-200 ease-[var(--star-ease)]",
          "peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--star-accent)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--star-bg)]",
          boxSizeClass,
          isActive
            ? cn(
                "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-bg-elevated))] text-[var(--star-spark)]",
                "shadow-[0_0_16px_-4px_var(--star-accent)]",
                "forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
              )
            : isInvalid
              ? "border-[color-mix(in_oklab,var(--star-danger)_76%,transparent)] bg-[var(--star-surface)] forced-colors:border-[CanvasText]"
              : "border-[var(--star-border-strong)] bg-[var(--star-surface)] group-hover:border-[var(--star-accent)] forced-colors:border-[ButtonText]",
        )}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          className={cn(svgSizeClass, "overflow-visible")}
          aria-hidden="true"
        >
          {isChecked ? (
            <>
              <motion.path
                key="check"
                d={CHECK_PATH}
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={isReduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: pathDuration, ease: [0.22, 1, 0.36, 1] }}
              />
              {CHECK_NODES.map((node, index) => (
                <motion.circle
                  key={`cn-${index}`}
                  cx={node.cx}
                  cy={node.cy}
                  r={1.15}
                  fill="currentColor"
                  initial={isReduced ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: isReduced ? 0 : 0.16,
                    delay: isReduced ? 0 : index * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              ))}
            </>
          ) : isIndeterminate ? (
            <>
              <motion.path
                key="indeterminate"
                d={INDETERMINATE_PATH}
                stroke="currentColor"
                strokeWidth="1.85"
                strokeLinecap="round"
                initial={isReduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: pathDuration, ease: [0.22, 1, 0.36, 1] }}
              />
              {INDETERMINATE_NODES.map((node, index) => (
                <motion.circle
                  key={`in-${index}`}
                  cx={node.cx}
                  cy={node.cy}
                  r={1.1}
                  fill="currentColor"
                  initial={isReduced ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: isReduced ? 0 : 0.14,
                    delay: isReduced ? 0 : index * 0.05,
                  }}
                />
              ))}
            </>
          ) : null}
        </svg>
      </span>

      {label || description ? (
        <span className="flex min-w-0 flex-col gap-0.5">
          {label ? (
            <span
              className={cn(
                "font-medium leading-snug text-[var(--star-text)]",
                size === "sm" ? "text-[13px]" : "text-sm",
              )}
            >
              {label}
            </span>
          ) : null}
          {description ? (
            <span
              id={descriptionId}
              className="text-[13px] leading-snug text-[var(--star-text-muted)]"
            >
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
}

export interface ConstellationCheckboxGroupOption {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
}

export interface ConstellationCheckboxGroupProps {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: React.ReactNode;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (values: string[]) => void;
  options?: ConstellationCheckboxGroupOption[];
  orientation?: "vertical" | "horizontal";
  disabled?: boolean;
  name?: string;
  className?: string;
  children?: React.ReactNode;
}

export function ConstellationCheckboxGroup({
  label,
  description,
  error,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  options,
  orientation = "vertical",
  disabled,
  name,
  className,
  children,
}: ConstellationCheckboxGroupProps) {
  const autoId = useId();
  const field = useStarField();
  const [uncontrolledValues, setUncontrolledValues] = useState<string[]>(defaultValue);

  const isControlled = controlledValue !== undefined;
  const currentValues = isControlled ? controlledValue : uncontrolledValues;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const hasError = Boolean(error);
  const errorId = hasError ? `${autoId}-error` : undefined;
  const descriptionId = !hasError && description ? `${autoId}-description` : undefined;
  const mergedDescribedBy = mergeDescribedBy(errorId, descriptionId, field?.describedBy);
  const isInvalid = hasError || Boolean(field?.invalid);

  const ctx = useMemo<CheckboxGroupContextValue>(
    () => ({
      name,
      values: currentValues,
      disabled: resolvedDisabled,
      invalid: isInvalid,
      describedBy: mergedDescribedBy,
      toggleValue: (itemValue: string, nextChecked: boolean) => {
        const nextValues = nextChecked
          ? currentValues.includes(itemValue)
            ? currentValues
            : [...currentValues, itemValue]
          : currentValues.filter((val) => val !== itemValue);
        if (!isControlled) {
          setUncontrolledValues(nextValues);
        }
        onValueChange?.(nextValues);
      },
    }),
    [name, currentValues, resolvedDisabled, isInvalid, mergedDescribedBy, isControlled, onValueChange],
  );

  return (
    <CheckboxGroupContext.Provider value={ctx}>
      <fieldset
        disabled={resolvedDisabled}
        aria-invalid={isInvalid || undefined}
        aria-describedby={mergedDescribedBy}
        className={cn("m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0", className)}
      >
        {label ? (
          <legend className="mb-1 text-sm font-medium leading-snug text-[var(--star-text)]">
            {label}
          </legend>
        ) : null}

        <div
          className={cn(
            "flex",
            orientation === "horizontal" ? "flex-row flex-wrap gap-x-5 gap-y-2.5" : "flex-col gap-2.5",
          )}
        >
          {options
            ? options.map((option) => (
                <ConstellationCheckbox
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  description={option.description}
                  disabled={option.disabled}
                />
              ))
            : children}
        </div>

        {hasError ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1.5 text-[13px] leading-snug text-[var(--star-danger)]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : description ? (
          <p
            id={descriptionId}
            className="text-[13px] leading-snug text-[var(--star-text-muted)]"
          >
            {description}
          </p>
        ) : null}
      </fieldset>
    </CheckboxGroupContext.Provider>
  );
}
