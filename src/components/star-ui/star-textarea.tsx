import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarField } from "./star-form-field";
import { useStarDensity } from "./star-provider";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface StarTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: React.Ref<HTMLTextAreaElement>;
  label?: string;
  helperText?: string;
  error?: string;
  maxLength?: number;
  showCount?: boolean;
  autoResize?: boolean;
  minRows?: number;
  maxRows?: number;
}

export function StarTextarea({
  ref,
  id,
  label,
  helperText,
  error,
  maxLength,
  showCount,
  autoResize = false,
  minRows = 3,
  maxRows = 10,
  className,
  value,
  defaultValue,
  onChange,
  required,
  disabled,
  rows,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: StarTextareaProps) {
  const autoId = useId();
  const field = useStarField();
  const { density } = useStarDensity();
  const innerRef = useRef<HTMLTextAreaElement | null>(null);
  const [uncontrolledLength, setUncontrolledLength] = useState<number>(() =>
    typeof defaultValue === "string"
      ? defaultValue.length
      : defaultValue != null
        ? String(defaultValue).length
        : 0,
  );
  const [overflowing, setOverflowing] = useState(false);

  const textareaId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined;
  const counterId = showCount || (showCount === undefined && maxLength !== undefined) ? `${textareaId}-count` : undefined;
  const shouldShowCount = Boolean(counterId);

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

  const isControlled = value !== undefined;
  const currentLength = isControlled
    ? typeof value === "string"
      ? value.length
      : Array.isArray(value)
        ? value.join("").length
        : String(value).length
    : uncontrolledLength;

  const ratio = maxLength && maxLength > 0 ? currentLength / maxLength : 0;
  const isAtLimit = maxLength !== undefined && currentLength >= maxLength;
  const isNearLimit = maxLength !== undefined && ratio >= 0.85 && !isAtLimit;

  const syncHeight = useCallback(() => {
    const el = innerRef.current;
    if (!el || !autoResize) return;

    el.style.height = "auto";
    const styles = typeof window !== "undefined" ? window.getComputedStyle(el) : null;
    const lineHeight = styles ? parseFloat(styles.lineHeight) || 22 : 22;
    const paddingTop = styles ? parseFloat(styles.paddingTop) || 0 : 0;
    const paddingBottom = styles ? parseFloat(styles.paddingBottom) || 0 : 0;
    const borderTop = styles ? parseFloat(styles.borderTopWidth) || 0 : 0;
    const borderBottom = styles ? parseFloat(styles.borderBottomWidth) || 0 : 0;
    const chrome = paddingTop + paddingBottom + borderTop + borderBottom;

    const minHeight = Math.ceil(lineHeight * minRows + chrome);
    const maxHeight = Math.ceil(lineHeight * maxRows + chrome);
    const desired = el.scrollHeight + borderTop + borderBottom;
    const clamped = Math.max(minHeight, Math.min(desired, maxHeight));

    el.style.height = `${clamped}px`;
    setOverflowing(desired > maxHeight);
  }, [autoResize, maxRows, minRows]);

  useIsomorphicLayoutEffect(() => {
    if (autoResize) {
      syncHeight();
    } else if (innerRef.current) {
      innerRef.current.style.height = "";
      setOverflowing(false);
    }
  }, [autoResize, value, density, syncHeight]);

  const setTextareaRef = (node: HTMLTextAreaElement | null) => {
    innerRef.current = node;
    if (typeof ref === "function") {
      ref(node);
    } else if (ref && "current" in ref) {
      (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!isControlled) {
      setUncontrolledLength(event.target.value.length);
    }
    if (autoResize) {
      syncHeight();
    }
    onChange?.(event);
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={textareaId}
          className="text-sm font-medium text-[var(--star-text)]"
        >
          {label}
        </label>
      ) : null}

      <div className="group relative flex w-full">
        <textarea
          ref={setTextareaRef}
          id={textareaId}
          rows={rows ?? minRows}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          required={resolvedRequired}
          disabled={resolvedDisabled}
          aria-invalid={isInvalid}
          aria-describedby={mergedDescribedBy || undefined}
          onChange={handleChange}
          className={cn(
            "w-full rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] px-[calc(0.875rem*var(--star-density-scale))] py-[calc(0.625rem*var(--star-density-scale))] text-sm leading-relaxed text-[var(--star-text)] backdrop-blur-md",
            "placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_75%,transparent)]",
            "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
            "focus:outline-none focus:bg-[var(--star-surface-elevated)] disabled:cursor-not-allowed disabled:opacity-55",
            isInvalid
              ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus:border-[var(--star-danger)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
              : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus:border-[var(--star-accent)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]",
            autoResize
              ? overflowing
                ? "resize-none overflow-y-auto"
                : "resize-none overflow-hidden"
              : "resize-y",
            shouldShowCount && "pb-7",
            "forced-colors:border-[ButtonText]",
            className,
          )}
          {...rest}
        />

        {/* Telemetry character counter */}
        {shouldShowCount ? (
          <span
            id={counterId}
            aria-live="polite"
            className={cn(
              "font-star-mono pointer-events-none absolute right-3 bottom-2 text-[11px] leading-none tracking-wide transition-colors duration-200",
              isAtLimit
                ? "text-[var(--star-danger)]"
                : isNearLimit
                  ? "text-[var(--star-warning)]"
                  : "text-[var(--star-text-faint)]",
            )}
          >
            {maxLength !== undefined ? `${currentLength} / ${maxLength}` : currentLength}
          </span>
        ) : null}

        {/* Animated bottom star rail */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute right-4 bottom-0 left-4 h-px origin-center scale-x-0 transition-transform duration-250 ease-[var(--star-ease)] group-focus-within:scale-x-100",
            isInvalid ? "bg-[var(--star-danger)]" : "bg-[var(--star-accent)]",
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
