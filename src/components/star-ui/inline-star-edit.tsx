import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Check, Pencil, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface InlineStarEditProps {
  value?: string;
  defaultValue?: string;
  onSave: (value: string) => void;
  triggerMode?: "click" | "dblclick";
  multiline?: boolean;
  placeholder?: string;
  saveOnBlur?: boolean;
  validate?: (val: string) => string | null;
  disabled?: boolean;
  showControls?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function InlineStarEdit({
  value: controlledValue,
  defaultValue = "",
  onSave,
  triggerMode = "click",
  multiline = false,
  placeholder = "点击编辑",
  saveOnBlur = true,
  validate,
  disabled = false,
  showControls = true,
  ariaLabel = "编辑内容",
  className,
}: InlineStarEditProps) {
  const errorId = useId();
  const { isReduced } = useStarMotion();
  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const committedValue = isControlled ? controlledValue : uncontrolledValue;

  const [editing, setEditing] = useState(false);
  const [hasSwitched, setHasSwitched] = useState(false);
  const [draft, setDraft] = useState(committedValue);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const composingRef = useRef(false);
  const shouldRestoreFocusRef = useRef(false);
  const skipBlurRef = useRef(false);
  const skipBlurTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (skipBlurTimerRef.current !== null) {
        window.clearTimeout(skipBlurTimerRef.current);
      }
    };
  }, []);

  // Focus & select draft when entering edit mode
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    } else if (!editing && shouldRestoreFocusRef.current) {
      shouldRestoreFocusRef.current = false;
      triggerRef.current?.focus();
    }
  }, [editing]);

  const startEditing = useCallback(() => {
    if (disabled) return;
    setDraft(committedValue);
    setErrorMsg(null);
    setHasSwitched(true);
    setEditing(true);
  }, [disabled, committedValue]);

  const cancelEditing = useCallback(
    (restoreFocus = true) => {
      skipBlurRef.current = true;
      setDraft(committedValue);
      setErrorMsg(null);
      shouldRestoreFocusRef.current = restoreFocus;
      setEditing(false);
      // Reset flag after current event tick
      if (skipBlurTimerRef.current !== null) {
        window.clearTimeout(skipBlurTimerRef.current);
      }
      skipBlurTimerRef.current = window.setTimeout(() => {
        skipBlurRef.current = false;
        skipBlurTimerRef.current = null;
      }, 0);
    },
    [committedValue],
  );

  const commitEditing = useCallback(
    (restoreFocus = true): boolean => {
      if (validate) {
        const msg = validate(draft);
        if (msg) {
          setErrorMsg(msg);
          return false;
        }
      }
      setErrorMsg(null);
      if (!isControlled) {
        setUncontrolledValue(draft);
      }
      if (draft !== committedValue) {
        onSave(draft);
      }
      shouldRestoreFocusRef.current = restoreFocus;
      setEditing(false);
      return true;
    },
    [validate, draft, isControlled, committedValue, onSave],
  );

  const isImeComposing = (
    event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ): boolean => composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229;

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    if (isImeComposing(event)) return;

    if (event.key === "Escape") {
      event.preventDefault();
      cancelEditing(true);
      return;
    }

    if (event.key === "Enter") {
      if (multiline && event.shiftKey) {
        return;
      }
      event.preventDefault();
      commitEditing(true);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!saveOnBlur || skipBlurRef.current) return;
    const related = event.relatedTarget as Node | null;
    if (related && wrapperRef.current?.contains(related)) {
      return;
    }
    commitEditing(false);
  };

  if (!editing) {
    const isEmpty = committedValue.length === 0;
    return (
      <div
        key="view"
        className={cn(
          "inline-flex max-w-full flex-col",
          hasSwitched && !isReduced && "star-aperture-in",
          className,
        )}
      >
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-label={`${ariaLabel}：${isEmpty ? placeholder : committedValue}`}
          onClick={triggerMode === "click" ? startEditing : undefined}
          onDoubleClick={triggerMode === "dblclick" ? startEditing : undefined}
          className={cn(
            "group inline-flex max-w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] border border-transparent px-2.5 py-1.5 text-left text-sm transition-colors",
            "hover:border-[var(--star-border)] hover:bg-[var(--star-surface)]",
            "focus-visible:border-[var(--star-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
            "disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-transparent disabled:hover:bg-transparent",
            multiline && "items-start whitespace-pre-wrap",
          )}
        >
          <span
            className={cn(
              "min-w-0 break-words",
              isEmpty ? "text-[var(--star-text-faint)] italic" : "text-[var(--star-text)]",
            )}
          >
            {isEmpty ? placeholder : committedValue}
          </span>
          {!disabled ? (
            <Pencil
              aria-hidden="true"
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-[var(--star-text-faint)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                isReduced
                  ? "transition-opacity"
                  : "transition-[opacity,transform] duration-150 ease-[var(--star-ease)] group-hover:-rotate-12 group-focus-visible:-rotate-12",
              )}
            />
          ) : null}
        </button>
      </div>
    );
  }

  return (
    <div
      key="edit"
      ref={wrapperRef}
      onBlur={handleBlur}
      className={cn(
        "flex w-full max-w-full flex-col gap-1.5",
        !isReduced && "star-aperture-in",
        className,
      )}
    >
      <div className={cn("flex gap-1.5", multiline ? "items-start" : "items-center")}>
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement | null>}
            value={draft}
            rows={3}
            aria-label={ariaLabel}
            aria-invalid={errorMsg ? true : undefined}
            aria-describedby={errorMsg ? errorId : undefined}
            placeholder={placeholder}
            onChange={(event) => {
              setDraft(event.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
            className={cn(
              "min-h-[4.5rem] w-full flex-1 resize-y rounded-[var(--star-radius-control)] border bg-[var(--star-surface-elevated)] px-2.5 py-1.5 text-sm text-[var(--star-text)] focus-visible:outline-none",
              errorMsg
                ? "border-[var(--star-danger)] shadow-[0_0_0_2px_color-mix(in_oklab,var(--star-danger)_20%,transparent)]"
                : "border-[var(--star-accent)] shadow-[0_0_0_2px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
            )}
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement | null>}
            type="text"
            value={draft}
            aria-label={ariaLabel}
            aria-invalid={errorMsg ? true : undefined}
            aria-describedby={errorMsg ? errorId : undefined}
            placeholder={placeholder}
            onChange={(event) => {
              setDraft(event.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
            className={cn(
              "h-9 w-full flex-1 rounded-[var(--star-radius-control)] border bg-[var(--star-surface-elevated)] px-2.5 text-sm text-[var(--star-text)] focus-visible:outline-none",
              errorMsg
                ? "border-[var(--star-danger)] shadow-[0_0_0_2px_color-mix(in_oklab,var(--star-danger)_20%,transparent)]"
                : "border-[var(--star-accent)] shadow-[0_0_0_2px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
            )}
          />
        )}

        {showControls ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="保存"
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => commitEditing(true)}
              className={cn(
                "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[color-mix(in_oklab,var(--star-accent)_50%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] text-[var(--star-text)] hover:bg-[var(--star-accent)] hover:text-[var(--star-accent-fg)] focus-visible:outline-2 focus-visible:outline-[var(--star-accent)]",
                isReduced
                  ? "transition-colors"
                  : "transition-[color,background-color,border-color,transform] duration-150 active:scale-95",
              )}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="取消"
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => cancelEditing(true)}
              className={cn(
                "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-[var(--star-accent)]",
                isReduced
                  ? "transition-colors"
                  : "transition-[color,background-color,border-color,transform] duration-150 active:scale-95",
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {errorMsg ? (
        <p
          key={errorMsg}
          id={errorId}
          role="alert"
          className={cn(
            "flex items-center gap-1.5 text-xs text-[var(--star-danger)]",
            !isReduced && "star-alert-shake",
          )}
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </p>
      ) : null}
    </div>
  );
}
