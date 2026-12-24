import React, { useId } from "react";
import { AlertCircle, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export interface StarInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export function StarInput({
  id,
  label,
  helperText,
  error,
  leftIcon,
  className,
  ...rest
}: StarInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descId = error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[var(--star-text)]"
        >
          {label}
        </label>
      ) : null}

      <div className="group relative flex items-center">
        {leftIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-[var(--star-text-muted)] transition-colors duration-200 group-focus-within:text-[var(--star-accent)]"
          >
            {leftIcon}
          </span>
        ) : null}

        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={descId}
          className={cn(
            "h-11 w-full rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] px-3.5 text-sm text-[var(--star-text)] backdrop-blur-md",
            "placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_75%,transparent)]",
            "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
            "focus:outline-none focus:bg-[var(--star-surface-elevated)]",
            error
              ? "border-rose-400/75 focus:border-rose-400 focus:shadow-[0_0_0_3px_rgba(251,113,133,0.18)]"
              : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus:border-[var(--star-accent)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]",
            leftIcon ? "pl-10" : "",
            "pr-9",
            className,
          )}
          {...rest}
        />

        {/* Focus starlight indicator */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 scale-75 text-[var(--star-accent)] opacity-0 transition-[opacity,transform] duration-200 group-focus-within:scale-100 group-focus-within:opacity-100"
        >
          <Sparkles className="h-3.5 w-3.5" />
        </span>

        {/* Animated bottom star rail */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute right-4 bottom-0 left-4 h-px origin-center scale-x-0 transition-transform duration-250 ease-[var(--star-ease)] group-focus-within:scale-x-100",
            error ? "bg-rose-400" : "bg-[var(--star-accent)]",
          )}
        />
      </div>

      {error ? (
        <p
          id={descId}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] text-rose-300"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={descId} className="text-[13px] text-[var(--star-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
