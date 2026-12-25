import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { StarBadge } from "./star-badge";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface ConstellationTagsInputProps {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (tags: string[]) => void;
  placeholder?: string;
  maxTags?: number;
  allowDuplicates?: boolean;
  delimiters?: string[];
  validateTag?: (tag: string) => string | null;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
}

const DEFAULT_DELIMITERS = [",", "，"];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function ConstellationTagsInput({
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  placeholder = "输入标签后回车…",
  maxTags,
  allowDuplicates = false,
  delimiters = DEFAULT_DELIMITERS,
  validateTag,
  label,
  helperText,
  error,
  disabled,
  name,
  id,
  className,
}: ConstellationTagsInputProps) {
  const autoId = useId();
  const field = useStarField();
  const { isReduced } = useStarMotion();
  const controlId = id ?? field?.id ?? autoId;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledTags, setUncontrolledTags] = useState<string[]>(defaultValue);
  const tags = isControlled ? controlledValue : uncontrolledTags;

  const tagKeyCounterRef = useRef(0);
  const [tagKeys, setTagKeys] = useState<string[]>(() =>
    tags.map(() => {
      tagKeyCounterRef.current += 1;
      return `tag-${tagKeyCounterRef.current}`;
    }),
  );

  useEffect(() => {
    if (tagKeys.length !== tags.length) {
      setTagKeys((prev) => {
        if (tags.length > prev.length) {
          const added = Array.from({ length: tags.length - prev.length }, () => {
            tagKeyCounterRef.current += 1;
            return `tag-${tagKeyCounterRef.current}`;
          });
          return [...prev, ...added];
        }
        return prev.slice(0, tags.length);
      });
    }
  }, [tagKeys.length, tags.length]);

  const [inputValue, setInputValue] = useState("");
  const [inlineError, setInlineError] = useState<string | null>(null);
  const composingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedRequired = field?.required ?? false;
  const displayedError = inlineError ?? error;
  const isInvalid = Boolean(displayedError || field?.invalid);

  const ownDescId = displayedError
    ? `${controlId}-error`
    : helperText
      ? `${controlId}-helper`
      : undefined;

  const mergedDescribedBy = Array.from(
    new Set(
      [ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");

  const updateTags = useCallback(
    (next: string[]) => {
      if (!isControlled) {
        setUncontrolledTags(next);
      }
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const splitRegex = delimiters.length > 0
    ? new RegExp(`(?:${delimiters.map(escapeRegExp).join("|")}|\\r?\\n)+`)
    : /\r?\n+/;

  const tryAddBatch = useCallback(
    (rawCandidates: string[]): boolean => {
      let nextTags = [...tags];
      let firstError: string | null = null;
      let addedAny = false;

      for (const raw of rawCandidates) {
        const cleaned = raw.trim();
        if (!cleaned) continue;

        if (maxTags !== undefined && nextTags.length >= maxTags) {
          firstError = firstError ?? `最多添加 ${maxTags} 个标签`;
          break;
        }

        if (!allowDuplicates && nextTags.includes(cleaned)) {
          firstError = firstError ?? `标签「${cleaned}」已存在`;
          continue;
        }

        if (validateTag) {
          const msg = validateTag(cleaned);
          if (msg) {
            firstError = firstError ?? msg;
            continue;
          }
        }

        nextTags = [...nextTags, cleaned];
        addedAny = true;
      }

      setInlineError(firstError);
      if (addedAny) {
        const addedCount = nextTags.length - tags.length;
        if (addedCount > 0) {
          const newKeys = Array.from({ length: addedCount }, () => {
            tagKeyCounterRef.current += 1;
            return `tag-${tagKeyCounterRef.current}`;
          });
          setTagKeys((prev) => [...prev.slice(0, tags.length), ...newKeys]);
        }
        updateTags(nextTags);
      }
      return addedAny;
    },
    [allowDuplicates, maxTags, tags, updateTags, validateTag],
  );

  const removeTagAt = useCallback(
    (index: number) => {
      if (resolvedDisabled) return;
      const next = tags.filter((_, idx) => idx !== index);
      setTagKeys((prev) => prev.filter((_, idx) => idx !== index));
      setInlineError(null);
      updateTags(next);
    },
    [resolvedDisabled, tags, updateTags],
  );

  const isImeComposing = (event: React.KeyboardEvent<HTMLInputElement>): boolean =>
    composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (resolvedDisabled) return;
    if (isImeComposing(event)) return;

    if (event.key === "Enter" || delimiters.includes(event.key)) {
      event.preventDefault();
      if (!inputValue.trim()) return;
      const added = tryAddBatch([inputValue]);
      if (added) {
        setInputValue("");
      }
      return;
    }

    if (event.key === "Backspace" && inputValue.length === 0 && tags.length > 0) {
      event.preventDefault();
      removeTagAt(tags.length - 1);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (inlineError) setInlineError(null);

    if (!composingRef.current && delimiters.some((d) => raw.includes(d))) {
      const parts = raw.split(splitRegex);
      const trailing = parts.pop() ?? "";
      if (parts.length > 0) {
        tryAddBatch(parts);
      }
      setInputValue(trailing);
      return;
    }

    setInputValue(raw);
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    if (resolvedDisabled) return;
    const text = event.clipboardData.getData("text");
    if (!text) return;
    const shouldSplit =
      text.includes("\n") || delimiters.some((d) => text.includes(d));
    if (!shouldSplit) return;

    event.preventDefault();
    const parts = text.split(splitRegex);
    tryAddBatch(parts);
    setInputValue("");
  };

  const handleBlur = () => {
    if (resolvedDisabled) return;
    if (inputValue.trim()) {
      const added = tryAddBatch([inputValue]);
      if (added) {
        setInputValue("");
      }
    }
  };

  const atLimit = maxTags !== undefined && tags.length >= maxTags;

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label ? (
        <label htmlFor={controlId} className="text-sm font-medium text-[var(--star-text)]">
          {label}
          {resolvedRequired ? (
            <>
              <span aria-hidden="true" className="ml-1 text-[11px] text-[var(--star-accent)]">
                ✦
              </span>
              <span className="sr-only">（必填）</span>
            </>
          ) : null}
        </label>
      ) : null}

      <div
        onClick={() => {
          if (!resolvedDisabled) inputRef.current?.focus();
        }}
        className={cn(
          "flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] px-2.5 py-1.5 backdrop-blur-md",
          "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          resolvedDisabled && "cursor-not-allowed opacity-55",
          isInvalid
            ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-within:border-[var(--star-danger)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
            : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-within:border-[var(--star-accent)] focus-within:bg-[var(--star-surface-elevated)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
        )}
      >
        <AnimatePresence initial={false}>
          {tags.map((tag, index) => {
            const stableKey = tagKeys[index] ?? `${tag}-${index}`;
            return (
              <motion.span
                key={stableKey}
                layout={!isReduced}
                initial={isReduced ? false : { opacity: 0, scale: 0.86 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={
                  isReduced
                    ? { opacity: 0, pointerEvents: "none", transition: { duration: 0 } }
                    : { opacity: 0, scale: 0.85, pointerEvents: "none", transition: { duration: 0.14 } }
                }
                transition={
                  isReduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 460, damping: 28 }
                }
                className="inline-flex"
              >
                <StarBadge
                  variant="coordinate"
                  tone="accent"
                  size="sm"
                  removable={!resolvedDisabled}
                  removeLabel={`移除标签 ${tag}`}
                  onRemove={() => removeTagAt(index)}
                >
                  {tag}
                </StarBadge>
              </motion.span>
            );
          })}
        </AnimatePresence>

        <input
          ref={inputRef}
          id={controlId}
          type="text"
          value={inputValue}
          disabled={resolvedDisabled}
          placeholder={tags.length === 0 ? placeholder : atLimit ? `已达上限 ${maxTags}` : ""}
          aria-invalid={isInvalid ? true : undefined}
          aria-required={resolvedRequired ? true : undefined}
          aria-describedby={mergedDescribedBy || undefined}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={handleBlur}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={(event) => {
            composingRef.current = false;
            const raw = event.currentTarget.value;
            if (delimiters.some((d) => raw.includes(d))) {
              const parts = raw.split(splitRegex);
              const trailing = parts.pop() ?? "";
              if (parts.length > 0) tryAddBatch(parts);
              setInputValue(trailing);
            }
          }}
          className="h-7 min-w-[7rem] flex-1 border-0 bg-transparent px-1 text-sm text-[var(--star-text)] placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_76%,transparent)] focus:outline-none disabled:cursor-not-allowed"
        />

        {name ? <input type="hidden" name={name} value={tags.join(",")} /> : null}
      </div>

      {displayedError ? (
        <p
          key={displayedError}
          id={ownDescId}
          role="alert"
          className={cn(
            "flex items-center gap-1.5 text-[13px] text-[var(--star-danger)]",
            !isReduced && "star-alert-shake",
          )}
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{displayedError}</span>
        </p>
      ) : helperText ? (
        <p id={ownDescId} className="text-[13px] text-[var(--star-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
