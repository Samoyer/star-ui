import React, { useCallback, useId, useMemo, useRef, useState } from "react";
import { AlertCircle, Eye, EyeOff, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/orbital-floating";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export type StarInputSize = "sm" | "md" | "lg";

export interface StarInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  ref?: React.Ref<HTMLInputElement>;
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  size?: StarInputSize;
  clearable?: boolean;
  onClear?: () => void;
  passwordToggle?: boolean;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
}

const SIZE_HEIGHT_CLASSES: Record<StarInputSize, string> = {
  sm: "h-[var(--star-control-h-sm)] text-[13px]",
  md: "h-[var(--star-control-h-md)] text-sm",
  lg: "h-[var(--star-control-h-lg)] text-[15px]",
};

const ADDON_SIZE_CLASSES: Record<StarInputSize, string> = {
  sm: "h-[var(--star-control-h-sm)] px-[calc(0.625rem*var(--star-density-scale))] text-[12px]",
  md: "h-[var(--star-control-h-md)] px-[calc(0.75rem*var(--star-density-scale))] text-[13px]",
  lg: "h-[var(--star-control-h-lg)] px-[calc(0.875rem*var(--star-density-scale))] text-sm",
};

export function StarInput({
  ref,
  id,
  label,
  helperText,
  error,
  leftIcon,
  rightIcon,
  size = "md",
  clearable = false,
  onClear,
  passwordToggle = false,
  prefix,
  suffix,
  className,
  required,
  disabled,
  type,
  value,
  defaultValue,
  onChange,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: StarInputProps) {
  const { isReduced } = useStarMotion();
  const autoId = useId();
  const field = useStarField();
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const inputId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined;
  const mergedDescribedBy = Array.from(
    new Set(
      [ariaDescribedBy, ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");
  const isInvalid =
    ariaInvalid !== undefined ? ariaInvalid : error || field?.invalid ? true : undefined;
  const resolvedRequired = required ?? field?.required;
  const resolvedDisabled = disabled ?? field?.disabled;

  const isControlled = value !== undefined;
  const [uncontrolledHasValue, setUncontrolledHasValue] = useState(
    () => String(defaultValue ?? "").length > 0,
  );
  const [revealed, setRevealed] = useState(false);

  const hasValue = isControlled ? String(value).length > 0 : uncontrolledHasValue;
  const showClear = clearable && hasValue && !resolvedDisabled && !rest.readOnly;
  const showPasswordToggle = passwordToggle;
  const resolvedType = showPasswordToggle ? (revealed ? "text" : "password") : type;

  const combinedRef = useMemo(
    () => mergeRefs<HTMLInputElement>(ref, localInputRef),
    [ref],
  );

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) {
        setUncontrolledHasValue(event.target.value.length > 0);
      }
      onChange?.(event);
    },
    [isControlled, onChange],
  );

  const handleClear = useCallback(() => {
    if (resolvedDisabled || rest.readOnly) return;
    const inputEl = localInputRef.current;
    if (!isControlled && inputEl) {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
      )?.set;
      if (nativeSetter) {
        nativeSetter.call(inputEl, "");
      } else {
        inputEl.value = "";
      }
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      setUncontrolledHasValue(false);
    }
    onClear?.();
    inputEl?.focus();
  }, [isControlled, onClear, resolvedDisabled, rest.readOnly]);

  const rightSlotCount =
    (showClear ? 1 : 0) + (showPasswordToggle ? 1 : 0) + (rightIcon ? 1 : 0);
  const rightPaddingClass =
    rightSlotCount >= 3
      ? "pr-[6.25rem]"
      : rightSlotCount === 2
        ? "pr-[4.5rem]"
        : "pr-9";

  const hasPrefix = prefix !== undefined && prefix !== null && prefix !== false;
  const hasSuffix = suffix !== undefined && suffix !== null && suffix !== false;

  const inputField = (
    <div className={cn("group relative flex min-w-0 flex-1 items-center")}>
      {leftIcon ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-3.5 z-20 text-[var(--star-text-muted)] group-focus-within:text-[var(--star-accent)]",
            !isReduced && "transition-colors duration-200",
          )}
        >
          {leftIcon}
        </span>
      ) : null}

      <input
        ref={combinedRef}
        id={inputId}
        type={resolvedType}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        required={resolvedRequired}
        disabled={resolvedDisabled}
        aria-invalid={isInvalid}
        aria-describedby={mergedDescribedBy || undefined}
        className={cn(
          "w-full border bg-[var(--star-surface)] text-[var(--star-text)] backdrop-blur-md",
          SIZE_HEIGHT_CLASSES[size],
          hasPrefix && hasSuffix
            ? "rounded-none"
            : hasPrefix
              ? "rounded-l-none rounded-r-[var(--star-radius-control)]"
              : hasSuffix
                ? "rounded-l-[var(--star-radius-control)] rounded-r-none"
                : "rounded-[var(--star-radius-control)]",
          "placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_75%,transparent)]",
          !isReduced &&
            "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
          "focus:relative focus:z-10 focus:bg-[var(--star-surface-elevated)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55",
          isInvalid
            ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus:border-[var(--star-danger)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
            : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus:border-[var(--star-accent)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:focus:outline-2 forced-colors:focus:outline-[Highlight]",
          leftIcon ? "pl-10" : "pl-[calc(0.875rem*var(--star-density-scale))]",
          rightPaddingClass,
          className,
        )}
        {...rest}
      />

      {/* Right adornments (clear / password toggle / custom rightIcon / focus spark) */}
      {rightSlotCount > 0 ? (
        <div className="absolute right-2 z-20 flex items-center gap-0.5">
          {showClear ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="清空输入"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] text-[var(--star-text-muted)] transition-colors outline-none hover:bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)] forced-colors:text-[CanvasText]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {showPasswordToggle ? (
            <button
              type="button"
              disabled={resolvedDisabled}
              aria-pressed={revealed}
              aria-label={revealed ? "隐藏密码" : "显示密码"}
              onClick={() => setRevealed((prev) => !prev)}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] text-[var(--star-text-muted)] transition-colors outline-none hover:bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)] disabled:cursor-not-allowed disabled:opacity-45 forced-colors:text-[CanvasText]"
            >
              {revealed ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          ) : null}

          {rightIcon ? (
            <span
              aria-hidden="true"
              className="pointer-events-none inline-flex h-6 w-6 items-center justify-center text-[var(--star-text-muted)]"
            >
              {rightIcon}
            </span>
          ) : null}
        </div>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute right-3 z-20 scale-75 text-[var(--star-accent)] opacity-0 group-focus-within:scale-100 group-focus-within:opacity-100 forced-colors:hidden",
            !isReduced && "transition-[opacity,transform] duration-200",
          )}
        >
          <Sparkles className="h-3.5 w-3.5" />
        </span>
      )}

      {/* Animated bottom star rail */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-4 bottom-0 left-4 z-20 h-px origin-center scale-x-0 group-focus-within:scale-x-100 forced-colors:hidden",
          !isReduced && "transition-transform duration-250 ease-[var(--star-ease)]",
          isInvalid ? "bg-[var(--star-danger)]" : "bg-[var(--star-accent)]",
        )}
      />
    </div>
  );

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--star-text)]">
          {label}
        </label>
      ) : null}

      {hasPrefix || hasSuffix ? (
        <div className="flex w-full items-stretch">
          {hasPrefix ? (
            <span
              className={cn(
                "inline-flex shrink-0 items-center rounded-l-[var(--star-radius-control)] border border-r-0 border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_88%,transparent)] font-star-mono text-[var(--star-text-muted)] select-none forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                ADDON_SIZE_CLASSES[size],
              )}
            >
              {prefix}
            </span>
          ) : null}

          {inputField}

          {hasSuffix ? (
            <span
              className={cn(
                "inline-flex shrink-0 items-center rounded-r-[var(--star-radius-control)] border border-l-0 border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_88%,transparent)] font-star-mono text-[var(--star-text-muted)] select-none forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                ADDON_SIZE_CLASSES[size],
              )}
            >
              {suffix}
            </span>
          ) : null}
        </div>
      ) : (
        inputField
      )}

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
