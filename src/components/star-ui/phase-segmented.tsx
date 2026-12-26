import React, { useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface PhaseSegmentedItem {
  value: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
}

export type PhaseSegmentedSize = "xs" | "sm" | "md" | "lg";

interface PhaseSegmentedBaseProps {
  items: PhaseSegmentedItem[];
  size?: PhaseSegmentedSize;
  fullWidth?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export interface PhaseSegmentedSingleProps extends PhaseSegmentedBaseProps {
  type?: "single";
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface PhaseSegmentedMultipleProps extends PhaseSegmentedBaseProps {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type PhaseSegmentedProps = PhaseSegmentedSingleProps | PhaseSegmentedMultipleProps;

const SEGMENT_SIZE_CLASSES: Record<PhaseSegmentedSize, string> = {
  xs: "h-6 px-2 text-[12px] gap-1",
  sm: "h-[calc(1.75rem*var(--star-density-scale))] px-2.5 text-[12px] gap-1.5",
  md: "h-[var(--star-control-h-sm)] px-3.5 text-[13px] gap-1.5",
  lg: "h-[var(--star-control-h-md)] px-4 text-sm gap-2",
};

function findNextEnabled(items: PhaseSegmentedItem[], start: number, dir: 1 | -1): number {
  const len = items.length;
  for (let step = 1; step <= len; step++) {
    const idx = (start + dir * step + len) % len;
    if (!items[idx].disabled) return idx;
  }
  return -1;
}

export function PhaseSegmented(props: PhaseSegmentedProps) {
  const {
    items,
    size = "md",
    fullWidth = false,
    ariaLabel = "分段切换",
    disabled = false,
    className,
  } = props;

  const instanceId = useId();
  const { isReduced, isVivid } = useStarMotion();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const isMultiple = props.type === "multiple";

  const [internalSingle, setInternalSingle] = useState<string>(() => {
    if (!isMultiple && props.defaultValue !== undefined) return props.defaultValue;
    return items.find((item) => !item.disabled)?.value ?? items[0]?.value ?? "";
  });

  const [internalMultiple, setInternalMultiple] = useState<string[]>(() => {
    if (isMultiple && props.defaultValue !== undefined) return props.defaultValue;
    return [];
  });

  const singleValue = !isMultiple
    ? props.value !== undefined
      ? props.value
      : internalSingle
    : "";

  const multipleValues = isMultiple
    ? props.value !== undefined
      ? props.value
      : internalMultiple
    : [];

  const firstEnabledIndex = items.findIndex((item) => !item.disabled);

  const selectSingle = (nextValue: string) => {
    if (isMultiple) return;
    if (props.value === undefined) {
      setInternalSingle(nextValue);
    }
    props.onValueChange?.(nextValue);
  };

  const toggleMultiple = (itemValue: string) => {
    if (!isMultiple) return;
    const exists = multipleValues.includes(itemValue);
    const next = exists
      ? multipleValues.filter((val) => val !== itemValue)
      : [...multipleValues, itemValue];
    if (props.value === undefined) {
      setInternalMultiple(next);
    }
    props.onValueChange?.(next);
  };

  const handleSingleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (disabled || items.length === 0) return;
    let nextIndex = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = findNextEnabled(items, index, 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = findNextEnabled(items, index, -1);
    } else if (event.key === "Home") {
      nextIndex = firstEnabledIndex;
    } else if (event.key === "End") {
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i].disabled) {
          nextIndex = i;
          break;
        }
      }
    } else {
      return;
    }

    if (nextIndex < 0) return;
    event.preventDefault();
    selectSingle(items[nextIndex].value);
    buttonRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      role={isMultiple ? "group" : "radiogroup"}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)] bg-[var(--star-surface)] backdrop-blur-md",
        size === "xs" ? "p-0.5" : "p-1",
        fullWidth ? "flex w-full" : "w-fit",
        disabled && "opacity-55",
        "forced-colors:border-[ButtonText]",
        className,
      )}
    >
      {items.map((item, index) => {
        const isDisabled = disabled || Boolean(item.disabled);
        const isSelected = isMultiple
          ? multipleValues.includes(item.value)
          : singleValue === item.value;

        const hasSelectedEnabled =
          !isMultiple && items.some((it) => it.value === singleValue && !it.disabled);
        const tabIndex = isMultiple
          ? undefined
          : isSelected || (!hasSelectedEnabled && index === firstEnabledIndex)
            ? 0
            : -1;

        return (
          <button
            key={item.value}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role={isMultiple ? undefined : "radio"}
            aria-checked={isMultiple ? undefined : isSelected}
            aria-pressed={isMultiple ? isSelected : undefined}
            aria-label={item.ariaLabel}
            title={item.title}
            tabIndex={tabIndex}
            disabled={isDisabled}
            data-state={isSelected ? "on" : "off"}
            onClick={() => {
              if (isDisabled) return;
              if (isMultiple) toggleMultiple(item.value);
              else selectSingle(item.value);
            }}
            onKeyDown={!isMultiple ? (e) => handleSingleKeyDown(e, index) : undefined}
            className={cn(
              "relative inline-flex items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] font-medium whitespace-nowrap",
              "transition-colors duration-200 ease-[var(--star-ease)]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--star-bg)]",
              isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
              SEGMENT_SIZE_CLASSES[size],
              fullWidth && "flex-1",
              isSelected
                ? "text-[var(--star-text)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
            )}
          >
            {!isMultiple && isSelected ? (
              <motion.span
                layoutId={`${instanceId}-phase-pill`}
                transition={
                  isReduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 520, damping: 38, bounce: isVivid ? 0.18 : 0 }
                }
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[calc(var(--star-radius-control)-2px)] bg-[color-mix(in_oklab,var(--star-accent)_20%,var(--star-surface-elevated))] ring-1 ring-inset ring-[color-mix(in_oklab,var(--star-accent)_38%,var(--star-hairline-strong))] shadow-[0_0_16px_-6px_var(--star-accent)] forced-colors:bg-[Highlight]"
              />
            ) : null}

            {isMultiple && isSelected ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[calc(var(--star-radius-control)-2px)] bg-[color-mix(in_oklab,var(--star-accent)_20%,var(--star-surface-elevated))] ring-1 ring-inset ring-[color-mix(in_oklab,var(--star-accent)_38%,var(--star-hairline-strong))] forced-colors:bg-[Highlight]"
              />
            ) : null}

            <span className={cn("relative z-10 inline-flex items-center", size === "xs" ? "gap-1" : "gap-1.5")}>
              {item.icon ? <span aria-hidden="true">{item.icon}</span> : null}
              <span>{item.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export interface StarToggleProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  ref?: React.Ref<HTMLButtonElement>;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  variant?: "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

const TOGGLE_SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-8 px-2.5 text-[13px] gap-1.5",
  md: "h-10 px-3.5 text-sm gap-2",
  lg: "h-11 px-4 text-[15px] gap-2",
};

export function StarToggle({
  ref,
  pressed: controlledPressed,
  defaultPressed = false,
  onPressedChange,
  variant = "outline",
  size = "md",
  disabled = false,
  className,
  onClick,
  children,
  ...rest
}: StarToggleProps) {
  const [uncontrolledPressed, setUncontrolledPressed] = useState(defaultPressed);
  const isControlled = controlledPressed !== undefined;
  const isPressed = isControlled ? controlledPressed : uncontrolledPressed;

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || disabled) return;
    const next = !isPressed;
    if (!isControlled) {
      setUncontrolledPressed(next);
    }
    onPressedChange?.(next);
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={isPressed}
      data-state={isPressed ? "on" : "off"}
      disabled={disabled}
      onClick={handleClick}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] font-medium whitespace-nowrap",
        "transition-[background-color,border-color,color,box-shadow] duration-200 ease-[var(--star-ease)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--star-bg)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        TOGGLE_SIZE_CLASSES[size],
        variant === "outline"
          ? isPressed
            ? "border border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_20%,var(--star-surface-elevated))] text-[var(--star-text)] shadow-[0_0_18px_-6px_var(--star-accent)]"
            : "border border-[var(--star-border-strong)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)] hover:text-[var(--star-text)]"
          : isPressed
            ? "border border-transparent bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] text-[var(--star-accent)]"
            : "border border-transparent bg-transparent text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)]",
        "forced-colors:border-[ButtonText] forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
