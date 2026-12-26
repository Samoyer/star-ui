import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { OrbitalLayer, useOrbitalFloating } from "@/lib/orbital-floating";
import { StarBadge, type StarBadgeTone } from "./star-badge";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export interface OrbitalMentionOption {
  id: string;
  label: string;
  handle: string;
  meta?: string;
  avatarText?: string;
  tone?: "accent" | "emerald" | "amber" | "rose" | "neutral";
  disabled?: boolean;
}

export interface OrbitalMentionTrigger {
  char: string;
  label?: string;
  options: OrbitalMentionOption[];
}

export interface OrbitalMentionEntry {
  trigger: string;
  id: string;
  handle: string;
  label: string;
}

export interface OrbitalMentionProps {
  triggers: OrbitalMentionTrigger[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onMentionsChange?: (mentions: OrbitalMentionEntry[]) => void;
  onSubmit?: (value: string, mentions: OrbitalMentionEntry[]) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  showMentionsStrip?: boolean;
  maxLength?: number;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  inputClassName?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

interface ActiveTriggerMatch {
  trigger: OrbitalMentionTrigger;
  start: number;
  end: number;
  query: string;
}

const MIRROR_STYLE_PROPS: Array<keyof CSSStyleDeclaration> = [
  "boxSizing",
  "width",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "letterSpacing",
  "lineHeight",
  "textTransform",
  "wordSpacing",
  "textIndent",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
];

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

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function detectActiveTrigger(
  text: string,
  caret: number,
  triggers: OrbitalMentionTrigger[],
): ActiveTriggerMatch | null {
  if (caret < 0 || triggers.length === 0) return null;
  const before = text.slice(0, caret);

  let best: ActiveTriggerMatch | null = null;
  for (const trigger of triggers) {
    if (!trigger.char) continue;
    const idx = before.lastIndexOf(trigger.char);
    if (idx === -1) continue;

    // Must be at start of input or preceded by whitespace / opening bracket
    if (idx > 0 && !/[\s([{（【]/.test(before[idx - 1])) continue;

    const query = before.slice(idx + trigger.char.length);
    if (/\s/.test(query)) continue;

    if (!best || idx > best.start) {
      best = { trigger, start: idx, end: caret, query };
    }
  }
  return best;
}

function parseMentions(
  text: string,
  triggers: OrbitalMentionTrigger[],
): OrbitalMentionEntry[] {
  const found: OrbitalMentionEntry[] = [];
  const seen = new Set<string>();

  for (const trigger of triggers) {
    if (!trigger.char) continue;
    for (const opt of trigger.options) {
      const token = `${trigger.char}${opt.handle}`;
      const regex = new RegExp(`(^|[\\s([{（【])${escapeRegExp(token)}(?=$|[\\s.,;:!?)\\]}）】])`);
      if (regex.test(text)) {
        const key = `${trigger.char}:${opt.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          found.push({
            trigger: trigger.char,
            id: opt.id,
            handle: opt.handle,
            label: opt.label,
          });
        }
      }
    }
  }
  return found;
}

function measureCaretRect(
  el: HTMLInputElement | HTMLTextAreaElement,
  caretPos: number,
  multiline: boolean,
): DOMRect | null {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  const baseRect = el.getBoundingClientRect();
  if (baseRect.width === 0 && baseRect.height === 0) return baseRect;

  try {
    const style = window.getComputedStyle(el);
    const mirror = document.createElement("div");
    mirror.setAttribute("aria-hidden", "true");
    mirror.style.position = "fixed";
    mirror.style.visibility = "hidden";
    mirror.style.pointerEvents = "none";
    mirror.style.top = `${baseRect.top}px`;
    mirror.style.left = `${baseRect.left}px`;
    mirror.style.overflow = "hidden";
    mirror.style.whiteSpace = multiline ? "pre-wrap" : "pre";
    mirror.style.wordWrap = multiline ? "break-word" : "normal";

    for (const prop of MIRROR_STYLE_PROPS) {
      const key = prop as string;
      const val = style.getPropertyValue(
        key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`),
      );
      if (val) mirror.style.setProperty(key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`), val);
    }

    const beforeText = el.value.slice(0, caretPos);
    mirror.textContent = beforeText;

    const marker = document.createElement("span");
    marker.textContent = "\u200b";
    mirror.appendChild(marker);

    document.body.appendChild(mirror);
    const markerRect = marker.getBoundingClientRect();
    const mirrorRect = mirror.getBoundingClientRect();
    document.body.removeChild(mirror);

    const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4 || 20;
    const relLeft = markerRect.left - mirrorRect.left - el.scrollLeft;
    const relTop = markerRect.top - mirrorRect.top - el.scrollTop;

    const left = Math.max(baseRect.left, Math.min(baseRect.left + relLeft, baseRect.right));
    const top = Math.max(baseRect.top, Math.min(baseRect.top + relTop, baseRect.bottom));

    if (typeof DOMRect === "function") {
      return new DOMRect(left, top, 2, lineHeight);
    }
    return {
      left,
      top,
      right: left + 2,
      bottom: top + lineHeight,
      width: 2,
      height: lineHeight,
      x: left,
      y: top,
      toJSON: () => ({ left, top, width: 2, height: lineHeight }),
    } as DOMRect;
  } catch {
    return baseRect;
  }
}

const AVATAR_TONE_CLASSES: Record<StarBadgeTone, string> = {
  accent:
    "bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)] text-[var(--star-accent)] border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)]",
  emerald:
    "bg-[color-mix(in_oklab,var(--star-success)_15%,transparent)] text-[color-mix(in_oklab,var(--star-success)_82%,var(--star-text))] border-[color-mix(in_oklab,var(--star-success)_35%,transparent)]",
  amber:
    "bg-[color-mix(in_oklab,var(--star-warning)_15%,transparent)] text-[color-mix(in_oklab,var(--star-warning)_80%,var(--star-text))] border-[color-mix(in_oklab,var(--star-warning)_35%,transparent)]",
  rose:
    "bg-[color-mix(in_oklab,var(--star-danger)_15%,transparent)] text-[color-mix(in_oklab,var(--star-danger)_80%,var(--star-text))] border-[color-mix(in_oklab,var(--star-danger)_35%,transparent)]",
  neutral:
    "bg-[var(--star-surface-elevated)] text-[var(--star-text-muted)] border-[var(--star-border)]",
};

export function OrbitalMention({
  triggers,
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  onMentionsChange,
  onSubmit,
  multiline = true,
  rows = 3,
  placeholder = "输入 @ 提及成员，# 关联任务…",
  showMentionsStrip = true,
  maxLength,
  label,
  helperText,
  error,
  disabled,
  required,
  name,
  id,
  className,
  inputClassName,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: OrbitalMentionProps) {
  const autoId = useId();
  const listboxId = useId();
  const highlightLayoutId = useId();
  const field = useStarField();
  const { isReduced } = useStarMotion();

  const inputId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined;
  const mergedDescribedBy = mergeDescribedBy(ariaDescribedBy, ownDescId, field?.describedBy);
  const isInvalid =
    ariaInvalid !== undefined ? ariaInvalid : error || field?.invalid ? true : undefined;
  const resolvedRequired = required ?? field?.required;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const textValue = isControlled ? controlledValue : uncontrolledValue;

  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pendingCaretRef = useRef<{ value: string; pos: number } | null>(null);
  const [caretPos, setCaretPos] = useState<number>(0);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const activeMatch = useMemo(
    () => (resolvedDisabled ? null : detectActiveTrigger(textValue, caretPos, triggers)),
    [caretPos, resolvedDisabled, textValue, triggers],
  );

  const filteredOptions = useMemo(() => {
    if (!activeMatch) return [];
    const q = activeMatch.query.trim().toLowerCase();
    if (!q) return activeMatch.trigger.options;
    return activeMatch.trigger.options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.handle.toLowerCase().includes(q) ||
        (opt.meta ? opt.meta.toLowerCase().includes(q) : false),
    );
  }, [activeMatch]);

  const isDismissed =
    dismissedAt !== null && activeMatch !== null && activeMatch.start === dismissedAt;
  const menuOpen = Boolean(activeMatch && !isDismissed && filteredOptions.length > 0);
  const [present, setPresent] = useState(menuOpen);

  useEffect(() => {
    if (menuOpen) setPresent(true);
  }, [menuOpen]);

  const parsedMentions = useMemo(
    () => parseMentions(textValue, triggers),
    [textValue, triggers],
  );

  const prevMentionsKeyRef = useRef<string>("");
  useEffect(() => {
    const key = parsedMentions.map((m) => `${m.trigger}:${m.id}`).join("|");
    if (key !== prevMentionsKeyRef.current) {
      prevMentionsKeyRef.current = key;
      onMentionsChange?.(parsedMentions);
    }
  }, [onMentionsChange, parsedMentions]);

  useEffect(() => {
    if (!menuOpen) return;
    const firstEnabled = filteredOptions.findIndex((opt) => !opt.disabled);
    setActiveIndex(firstEnabled >= 0 ? firstEnabled : 0);
  }, [activeMatch?.start, activeMatch?.query, menuOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const getAnchorRect = useCallback((): DOMRect | null => {
    const el = inputRef.current;
    if (!el) return null;
    const pos = el.selectionStart ?? caretPos;
    return measureCaretRect(el, pos, multiline);
  }, [caretPos, multiline]);

  const floating = useOrbitalFloating({
    open: menuOpen,
    onOpenChange: (nextOpen) => {
      if (!nextOpen && activeMatch) {
        setDismissedAt(activeMatch.start);
      }
    },
    getAnchorRect,
    placement: "bottom",
    align: "start",
    offset: 6,
    restoreFocus: false,
  });

  const { updatePosition, setAnchorRef } = floating;

  useEffect(() => {
    if (menuOpen) {
      updatePosition();
    }
  }, [caretPos, menuOpen, textValue, updatePosition]);

  const setInputRef = useCallback(
    (node: HTMLInputElement | HTMLTextAreaElement | null) => {
      inputRef.current = node;
      setAnchorRef(node);
    },
    [setAnchorRef],
  );

  const commitValue = useCallback(
    (next: string) => {
      if (!isControlled) setUncontrolledValue(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  useEffect(() => {
    const pending = pendingCaretRef.current;
    if (!pending || pending.value !== textValue) return;
    pendingCaretRef.current = null;
    const el = inputRef.current;
    if (!el) return;
    el.focus?.();
    if (typeof el.setSelectionRange === "function") {
      try {
        el.setSelectionRange(pending.pos, pending.pos);
      } catch {
        // ignore unsupported input types
      }
    }
  }, [textValue]);

  const insertOption = useCallback(
    (option: OrbitalMentionOption) => {
      if (!activeMatch || option.disabled) return;
      const inserted = `${activeMatch.trigger.char}${option.handle} `;
      const next =
        textValue.slice(0, activeMatch.start) + inserted + textValue.slice(activeMatch.end);
      const nextCaret = activeMatch.start + inserted.length;

      pendingCaretRef.current = { value: next, pos: nextCaret };
      commitValue(next);
      setDismissedAt(null);
      setCaretPos(nextCaret);
    },
    [activeMatch, commitValue, textValue],
  );

  const removeMention = useCallback(
    (entry: OrbitalMentionEntry) => {
      if (resolvedDisabled) return;
      const token = `${entry.trigger}${entry.handle}`;
      const regex = new RegExp(`(^|[\\s([{（【])${escapeRegExp(token)}\\s?`, "g");
      const next = textValue.replace(regex, "$1").replace(/\s{2,}/g, " ");
      commitValue(next);
      inputRef.current?.focus?.();
    },
    [commitValue, resolvedDisabled, textValue],
  );

  const syncCaret = (target: HTMLInputElement | HTMLTextAreaElement) => {
    const pos = target.selectionStart ?? target.value.length;
    setCaretPos(pos);
    if (dismissedAt !== null) {
      const nextMatch = detectActiveTrigger(target.value, pos, triggers);
      if (!nextMatch || nextMatch.start !== dismissedAt) {
        setDismissedAt(null);
      }
    }
  };

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const nextVal = event.target.value;
    commitValue(nextVal);
    syncCaret(event.target);
  };

  const moveActive = (direction: 1 | -1) => {
    const len = filteredOptions.length;
    if (len === 0) return;
    for (let step = 1; step <= len; step++) {
      const idx = (activeIndex + direction * step + len) % len;
      if (!filteredOptions[idx].disabled) {
        setActiveIndex(idx);
        const optEl = optionRefs.current[idx];
        if (optEl && typeof optEl.scrollIntoView === "function") {
          optEl.scrollIntoView({ block: "nearest" });
        }
        return;
      }
    }
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    // Strict IME guard before intercepting Enter, Tab, or navigation keys
    const isComposing =
      event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229;
    if (isComposing) return;

    if (menuOpen) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        moveActive(1);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        moveActive(-1);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        const option = filteredOptions[activeIndex];
        if (option && !option.disabled) {
          event.preventDefault();
          insertOption(option);
          return;
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (activeMatch) setDismissedAt(activeMatch.start);
        return;
      }
    }

    if (event.key === "Enter") {
      if (multiline && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        onSubmit?.(textValue, parsedMentions);
      } else if (!multiline && onSubmit) {
        event.preventDefault();
        onSubmit(textValue, parsedMentions);
      }
    }
  };

  const getOptionId = (index: number) => `${listboxId}-opt-${index}`;

  const sharedProps = {
    id: inputId,
    name,
    value: textValue,
    placeholder,
    maxLength,
    disabled: resolvedDisabled,
    required: resolvedRequired,
    role: "combobox" as const,
    "aria-expanded": menuOpen,
    "aria-controls": menuOpen ? listboxId : undefined,
    "aria-activedescendant":
      menuOpen && activeIndex >= 0 && filteredOptions[activeIndex]
        ? getOptionId(activeIndex)
        : undefined,
    "aria-autocomplete": "list" as const,
    "aria-label": label ? undefined : ariaLabel,
    "aria-invalid": isInvalid,
    "aria-describedby": mergedDescribedBy,
    onChange: handleChange,
    onKeyDown: handleKeyDown,
    onClick: (e: React.MouseEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      syncCaret(e.currentTarget),
    onSelect: (e: React.SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      syncCaret(e.currentTarget),
    className: cn(
      "w-full min-w-0 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] px-3.5 text-sm text-[var(--star-text)] backdrop-blur-md",
      multiline ? "resize-y py-2.5 leading-relaxed" : "h-11",
      "placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_75%,transparent)]",
      !isReduced &&
        "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
      "focus:bg-[var(--star-surface-elevated)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55",
      isInvalid
        ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus:border-[var(--star-danger)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
        : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus:border-[var(--star-accent)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]",
      "forced-colors:border-[ButtonText]",
      inputClassName,
    ),
  };

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-1.5", className)}>
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--star-text)]">
          {label}
        </label>
      ) : null}

      <div className="relative w-full min-w-0">
        {multiline ? (
          <textarea
            ref={setInputRef as React.Ref<HTMLTextAreaElement>}
            rows={rows}
            {...sharedProps}
          />
        ) : (
          <input
            ref={setInputRef as React.Ref<HTMLInputElement>}
            type="text"
            {...sharedProps}
          />
        )}
      </div>

      <OrbitalLayer
        open={menuOpen || present}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={floating.floatingStyle}
        dataState={menuOpen ? "open" : "closed"}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!menuOpen) setPresent(false);
          }}
        >
          {menuOpen ? (
            <motion.div
              key="orbital-mention-listbox"
              id={listboxId}
              role="listbox"
              aria-label={activeMatch?.trigger.label ?? "提及候选列表"}
              initial={isReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                isReduced
                  ? { opacity: 0, pointerEvents: "none", transition: { duration: 0 } }
                  : { opacity: 0, y: -6, scale: 0.98, pointerEvents: "none", transition: { duration: 0.14 } }
              }
              transition={
                isReduced
                  ? { duration: 0 }
                  : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }
              }
              className="relative max-h-60 w-[min(18rem,calc(100vw-16px))] overflow-y-auto rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_96%,black_4%)] p-1.5 text-sm text-[var(--star-text)] shadow-[0_20px_54px_-16px_rgba(0,0,0,0.82),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_12%,transparent)] backdrop-blur-xl"
            >
              {activeMatch?.trigger.label ? (
                <div className="px-2 py-1 text-[11px] font-medium tracking-wide text-[var(--star-text-faint)]">
                  {activeMatch.trigger.label}
                </div>
              ) : null}
              {filteredOptions.map((option, idx) => {
                const isActive = idx === activeIndex;
                const tone: StarBadgeTone = option.tone ?? "accent";
                const initials = (option.avatarText ?? option.label.slice(0, 1)).toUpperCase();
                return (
                  <div
                    key={`${activeMatch?.trigger.char}-${option.id}`}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    id={getOptionId(idx)}
                    role="option"
                    aria-selected={isActive}
                    aria-disabled={option.disabled || undefined}
                    onMouseEnter={() => {
                      if (!option.disabled) setActiveIndex(idx);
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                    }}
                    onClick={() => insertOption(option)}
                    className={cn(
                      "relative flex cursor-pointer items-center gap-2.5 rounded-[calc(var(--star-radius-control)-2px)] px-2 py-1.5 select-none",
                      isActive
                        ? isReduced
                          ? "bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] text-[var(--star-text)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                          : "text-[var(--star-text)] forced-colors:text-[HighlightText]"
                        : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)]",
                      option.disabled && "cursor-not-allowed opacity-45",
                    )}
                  >
                    {isActive && !isReduced ? (
                      <motion.span
                        layoutId={highlightLayoutId}
                        aria-hidden="true"
                        transition={{ type: "spring", stiffness: 500, damping: 36 }}
                        className="pointer-events-none absolute inset-0 rounded-[calc(var(--star-radius-control)-2px)] bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] forced-colors:bg-[Highlight]"
                      />
                    ) : null}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "relative z-10 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                        AVATAR_TONE_CLASSES[tone],
                      )}
                    >
                      {initials}
                    </span>
                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium text-[var(--star-text)]">
                        {option.label}
                      </div>
                      <div className="font-star-mono truncate text-[11px] text-[var(--star-text-faint)]">
                        {activeMatch?.trigger.char}
                        {option.handle}
                      </div>
                    </div>
                    {option.meta ? (
                      <span className="font-star-mono relative z-10 shrink-0 text-[11px] text-[var(--star-text-faint)]">
                        {option.meta}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </OrbitalLayer>

      {showMentionsStrip && parsedMentions.length > 0 ? (
        <div
          className="flex min-w-0 flex-wrap items-center gap-1.5"
          aria-label="已引用标记"
        >
          <AnimatePresence initial={false}>
            {parsedMentions.map((entry) => {
              const trig = triggers.find((t) => t.char === entry.trigger);
              const opt = trig?.options.find((o) => o.id === entry.id);
              const tone: StarBadgeTone = opt?.tone ?? "accent";
              return (
                <motion.span
                  key={`${entry.trigger}:${entry.id}`}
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
                    size="sm"
                    variant="coordinate"
                    tone={tone}
                    removable={!resolvedDisabled}
                    removeLabel={`移除 ${entry.trigger}${entry.handle}`}
                    onRemove={() => removeMention(entry)}
                  >
                    {entry.trigger}
                    {entry.handle}
                  </StarBadge>
                </motion.span>
              );
            })}
          </AnimatePresence>
        </div>
      ) : null}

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
