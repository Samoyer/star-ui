import React, { useId, useState } from "react";
import { AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface OrbitalRadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  badge?: React.ReactNode;
}

export interface OrbitalRadioGroupProps {
  options: OrbitalRadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: "vertical" | "horizontal";
  variant?: "default" | "card";
  name?: string;
  label?: string;
  description?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export function OrbitalRadioGroup({
  options,
  value: controlledValue,
  defaultValue,
  onValueChange,
  orientation = "vertical",
  variant = "default",
  name,
  label,
  description,
  error,
  disabled,
  className,
}: OrbitalRadioGroupProps) {
  const instanceId = useId();
  const field = useStarField();
  const { isReduced, isVivid } = useStarMotion();
  const [uncontrolledValue, setUncontrolledValue] = useState<string>(defaultValue ?? "");

  const isControlled = controlledValue !== undefined;
  const activeValue = isControlled ? controlledValue : uncontrolledValue;
  const groupName = name ?? `${instanceId}-radio`;
  const labelId = label ? `${instanceId}-label` : undefined;
  const hasError = Boolean(error);
  const errorId = hasError ? `${instanceId}-error` : undefined;
  const descriptionId = !hasError && description ? `${instanceId}-description` : undefined;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const isInvalid = hasError || Boolean(field?.invalid);

  const describedBy = Array.from(
    new Set(
      [errorId, descriptionId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");

  const handleSelect = (nextValue: string) => {
    if (resolvedDisabled) return;
    if (!isControlled) {
      setUncontrolledValue(nextValue);
    }
    onValueChange?.(nextValue);
  };

  return (
    <fieldset
      role="radiogroup"
      aria-labelledby={labelId ?? field?.labelId}
      aria-describedby={describedBy || undefined}
      aria-invalid={isInvalid || undefined}
      disabled={resolvedDisabled}
      className={cn("m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0", className)}
    >
      {label ? (
        <legend
          id={labelId}
          className="mb-1 text-sm font-medium leading-snug text-[var(--star-text)]"
        >
          {label}
        </legend>
      ) : null}

      <div
        className={cn(
          variant === "card"
            ? orientation === "horizontal"
              ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
              : "flex flex-col gap-2.5"
            : orientation === "horizontal"
              ? "flex flex-row flex-wrap gap-x-5 gap-y-2.5"
              : "flex flex-col gap-2.5",
        )}
      >
        {options.map((option) => {
          const isSelected = activeValue === option.value;
          const isDisabled = resolvedDisabled || Boolean(option.disabled);
          const optId = `${instanceId}-${option.value}`;
          const optDescId = option.description ? `${optId}-desc` : undefined;

          return (
            <label
              key={option.value}
              htmlFor={optId}
              data-state={isSelected ? "checked" : "unchecked"}
              className={cn(
                "group relative flex items-start gap-3 select-none",
                isDisabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
                variant === "card" &&
                  cn(
                    "rounded-[var(--star-radius)] border p-3.5 transition-[background-color,border-color,box-shadow] duration-200 ease-[var(--star-ease)]",
                    isSelected
                      ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_10%,var(--star-surface-elevated))] shadow-[0_0_24px_-12px_var(--star-accent)] forced-colors:border-[Highlight]"
                      : isInvalid
                        ? "border-[color-mix(in_oklab,var(--star-danger)_60%,transparent)] bg-[var(--star-surface)] hover:border-[var(--star-danger)] forced-colors:border-[CanvasText]"
                        : "border-[var(--star-border)] bg-[var(--star-surface)] hover:border-[var(--star-border-strong)] hover:bg-[color-mix(in_oklab,var(--star-surface-elevated)_60%,transparent)] forced-colors:border-[ButtonText]",
                  ),
              )}
            >
              <input
                id={optId}
                type="radio"
                className="peer sr-only"
                name={groupName}
                value={option.value}
                checked={isSelected}
                disabled={isDisabled}
                aria-describedby={optDescId}
                onChange={() => handleSelect(option.value)}
              />

              {/* Concentric orbital ring + layoutId core star dot */}
              <span
                aria-hidden="true"
                className={cn(
                  "relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border",
                  "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
                  "peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--star-accent)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--star-bg)]",
                  isSelected
                    ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-bg-elevated))] shadow-[0_0_14px_-3px_var(--star-accent)] forced-colors:border-[Highlight]"
                    : isInvalid
                      ? "border-[color-mix(in_oklab,var(--star-danger)_76%,transparent)] bg-[var(--star-surface)] forced-colors:border-[CanvasText]"
                      : "border-[var(--star-border-strong)] bg-[var(--star-surface)] group-hover:border-[var(--star-accent)] forced-colors:border-[ButtonText]",
                )}
              >
                {isSelected ? (
                  <>
                    <span
                      className={cn(
                        "pointer-events-none absolute -inset-[3px] rounded-full border border-[color-mix(in_oklab,var(--star-accent)_35%,transparent)] forced-colors:border-[Highlight]",
                        isVivid && !isReduced && "star-pulsar-wave",
                      )}
                    />
                    <motion.span
                      layoutId={`${instanceId}-orbital-core`}
                      transition={
                        isReduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 520, damping: 32, bounce: isVivid ? 0.25 : 0 }
                      }
                      className="h-2 w-2 rounded-full bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-spark)] forced-colors:bg-[Highlight]"
                    />
                  </>
                ) : null}
              </span>

              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium leading-snug text-[var(--star-text)]">
                    {option.label}
                  </span>
                  {option.badge ? (
                    <span className="shrink-0">{option.badge}</span>
                  ) : null}
                </span>
                {option.description ? (
                  <span
                    id={optDescId}
                    className="text-[13px] leading-snug text-[var(--star-text-muted)]"
                  >
                    {option.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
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
  );
}
