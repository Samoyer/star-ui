import React, { createContext, useCallback, useContext, useId, useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface StarFieldContextValue {
  id: string;
  labelId?: string;
  descriptionId?: string;
  errorId?: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  registerComposite?: () => () => void;
}

const StarFieldContext = createContext<StarFieldContextValue | null>(null);

export function useStarField(): StarFieldContextValue | null {
  return useContext(StarFieldContext);
}

const STAR_LABEL_BASE_CLASS =
  "inline-flex items-center gap-1.5 text-sm font-medium leading-snug text-[var(--star-text)] select-none";

export interface StarLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  disabled?: boolean;
}

export function StarLabel({
  className,
  required = false,
  disabled = false,
  children,
  ...rest
}: StarLabelProps) {
  return (
    <label
      className={cn(
        STAR_LABEL_BASE_CLASS,
        disabled && "cursor-not-allowed text-[var(--star-text-faint)]",
        className,
      )}
      {...rest}
    >
      <span>{children}</span>
      {required ? (
        <>
          <span
            aria-hidden="true"
            className="text-[11px] leading-none text-[var(--star-accent)]"
          >
            ✦
          </span>
          <span className="sr-only">（必填）</span>
        </>
      ) : null}
    </label>
  );
}

export interface StarFieldProps {
  id?: string;
  label?: React.ReactNode;
  labelAs?: "label" | "span";
  description?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  orientation?: "vertical" | "horizontal";
  className?: string;
  children: React.ReactNode;
}

export function StarField({
  id,
  label,
  labelAs,
  description,
  error,
  required = false,
  disabled = false,
  orientation = "vertical",
  className,
  children,
}: StarFieldProps) {
  const { isReduced } = useStarMotion();
  const autoId = useId();
  const fieldId = id ?? autoId;
  const labelId = label ? `${fieldId}-label` : undefined;
  const hasError = Boolean(error);
  const errorId = hasError ? `${fieldId}-error` : undefined;
  const descriptionId = !hasError && description ? `${fieldId}-description` : undefined;
  const describedBy = errorId ?? descriptionId;
  const errorKey =
    typeof error === "string" || typeof error === "number"
      ? String(error)
      : hasError
        ? "error"
        : "";
  const [compositeCount, setCompositeCount] = useState(0);

  const registerComposite = useCallback(() => {
    setCompositeCount((c) => c + 1);
    return () => {
      setCompositeCount((c) => Math.max(0, c - 1));
    };
  }, []);

  const resolvedLabelAs = labelAs ?? (compositeCount > 0 ? "span" : "label");

  const ctx = useMemo<StarFieldContextValue>(
    () => ({
      id: fieldId,
      labelId,
      descriptionId,
      errorId,
      describedBy,
      invalid: hasError,
      required,
      disabled,
      registerComposite,
    }),
    [
      fieldId,
      labelId,
      descriptionId,
      errorId,
      describedBy,
      hasError,
      required,
      disabled,
      registerComposite,
    ],
  );

  const feedback = hasError ? (
    <p
      key={errorKey}
      id={errorId}
      role="alert"
      className={cn(
        "flex items-center gap-1.5 text-[13px] leading-snug text-[var(--star-danger)]",
        !isReduced && "star-alert-shake",
      )}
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
  ) : null;

  return (
    <StarFieldContext.Provider value={ctx}>
      <div
        data-invalid={hasError ? "true" : undefined}
        data-disabled={disabled ? "true" : undefined}
        data-orientation={orientation}
        className={cn(
          orientation === "horizontal"
            ? "grid w-full grid-cols-1 gap-1.5 sm:grid-cols-[minmax(8rem,12rem)_1fr] sm:items-start sm:gap-4"
            : "flex w-full flex-col gap-1.5",
          className,
        )}
      >
        {label ? (
          resolvedLabelAs === "span" ? (
            <span
              id={labelId}
              className={cn(
                STAR_LABEL_BASE_CLASS,
                disabled && "cursor-not-allowed text-[var(--star-text-faint)]",
                orientation === "horizontal" ? "sm:pt-2.5" : undefined,
              )}
            >
              <span>{label}</span>
              {required ? (
                <>
                  <span
                    aria-hidden="true"
                    className="text-[11px] leading-none text-[var(--star-accent)]"
                  >
                    ✦
                  </span>
                  <span className="sr-only">（必填）</span>
                </>
              ) : null}
            </span>
          ) : (
            <StarLabel
              id={labelId}
              htmlFor={fieldId}
              required={required}
              disabled={disabled}
              className={orientation === "horizontal" ? "sm:pt-2.5" : undefined}
            >
              {label}
            </StarLabel>
          )
        ) : null}

        {orientation === "horizontal" ? (
          <div className="flex min-w-0 flex-col gap-1.5">
            {children}
            {feedback}
          </div>
        ) : (
          <>
            {children}
            {feedback}
          </>
        )}
      </div>
    </StarFieldContext.Provider>
  );
}

export interface StarFieldsetProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  legend?: React.ReactNode;
  description?: React.ReactNode;
}

export function StarFieldset({
  legend,
  description,
  className,
  children,
  ...rest
}: StarFieldsetProps) {
  return (
    <fieldset
      className={cn(
        "m-0 flex min-w-0 flex-col gap-4 rounded-[var(--star-radius)] border border-[var(--star-hairline-strong)] bg-[var(--star-surface)] px-4 pt-3 pb-4",
        rest.disabled && "opacity-65",
        className,
      )}
      {...rest}
    >
      {legend ? (
        <legend className="px-1.5 text-sm font-medium text-[var(--star-text)]">
          {legend}
        </legend>
      ) : null}
      {description ? (
        <p className="-mt-2 text-[13px] leading-snug text-[var(--star-text-muted)]">
          {description}
        </p>
      ) : null}
      {children}
    </fieldset>
  );
}

export interface StarFormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  onValidSubmit?: (formData: FormData, event: React.FormEvent<HTMLFormElement>) => void;
  errorSummary?: string | string[];
}

const INVALID_CONTROL_SELECTOR = [
  '[aria-invalid="true"]:not([disabled])',
  "input:invalid:not([disabled])",
  "select:invalid:not([disabled])",
  "textarea:invalid:not([disabled])",
].join(", ");

const FOCUSABLE_DESCENDANT_SELECTOR = [
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "button:not([disabled])",
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(", ");

function resolveFocusableTarget(el: HTMLElement): HTMLElement {
  const tag = el.tagName;
  const isNativeControl =
    tag === "INPUT" ||
    tag === "SELECT" ||
    tag === "TEXTAREA" ||
    tag === "BUTTON" ||
    (tag === "A" && el.hasAttribute("href"));
  const tabIndexAttr = el.getAttribute("tabindex");
  const hasNonNegativeTabIndex =
    tabIndexAttr !== null && Number.parseInt(tabIndexAttr, 10) >= 0;

  if (isNativeControl || hasNonNegativeTabIndex) {
    return el;
  }
  return el.querySelector<HTMLElement>(FOCUSABLE_DESCENDANT_SELECTOR) ?? el;
}

export function StarForm({
  onValidSubmit,
  errorSummary,
  onSubmit,
  noValidate = true,
  className,
  children,
  ...rest
}: StarFormProps) {
  const { isReduced } = useStarMotion();
  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    onSubmit?.(event);
    if (event.defaultPrevented) return;

    const form = event.currentTarget;
    const hasNativeInvalid =
      typeof form.checkValidity === "function" && !form.checkValidity();
    const firstInvalid = form.querySelector<HTMLElement>(INVALID_CONTROL_SELECTOR);

    if (hasNativeInvalid || firstInvalid) {
      event.preventDefault();
      if (firstInvalid) {
        const focusTarget = resolveFocusableTarget(firstInvalid);
        if (typeof focusTarget.focus === "function") {
          focusTarget.focus();
        }
      }
      return;
    }

    if (onValidSubmit) {
      event.preventDefault();
      const data = new FormData(form);
      onValidSubmit(data, event);
    }
  };

  const summaryItems = Array.isArray(errorSummary)
    ? errorSummary.filter(Boolean)
    : errorSummary
      ? [errorSummary]
      : [];
  const summaryKey = summaryItems.join("\0");

  return (
    <form
      noValidate={noValidate}
      onSubmit={handleSubmit}
      className={cn("flex w-full flex-col gap-5", className)}
      {...rest}
    >
      {summaryItems.length > 0 ? (
        <div
          key={summaryKey}
          role="alert"
          className={cn(
            "flex items-start gap-2.5 rounded-[var(--star-radius-control)] border border-[color-mix(in_oklab,var(--star-danger)_48%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_10%,var(--star-surface))] px-3.5 py-2.5 text-[13px] leading-snug text-[var(--star-danger)]",
            !isReduced && "star-alert-shake",
          )}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {summaryItems.length === 1 ? (
            <span>{summaryItems[0]}</span>
          ) : (
            <ul className="m-0 list-disc space-y-1 pl-4">
              {summaryItems.map((item, idx) => (
                <li key={`${idx}-${item}`}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
      {children}
    </form>
  );
}
