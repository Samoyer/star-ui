import React from "react";
import { Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type StarBadgeVariant = "pulsar" | "spark" | "coordinate";
export type StarBadgeTone = "accent" | "emerald" | "amber" | "rose" | "neutral";
export type StarBadgeSize = "sm" | "md" | "lg";

export interface StarBadgeProps extends React.HTMLAttributes<HTMLElement> {
  variant?: StarBadgeVariant;
  tone?: StarBadgeTone;
  size?: StarBadgeSize;
  removable?: boolean;
  onRemove?: () => void;
  removeLabel?: string;
  selectable?: boolean;
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
}

const TONE_MAP: Record<StarBadgeTone, { box: string; dot: string; solid: string }> = {
  accent: {
    box: "border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] text-[var(--star-text)]",
    dot: "bg-[var(--star-accent)]",
    solid: "bg-[var(--star-accent)] text-[var(--star-bg)] border-[var(--star-bg)]",
  },
  emerald: {
    box: "border-[color-mix(in_oklab,var(--star-success)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-success)_14%,transparent)] text-[color-mix(in_oklab,var(--star-success)_78%,var(--star-text))]",
    dot: "bg-[var(--star-success)]",
    solid: "bg-[var(--star-success)] text-[var(--star-bg)] border-[var(--star-bg)]",
  },
  amber: {
    box: "border-[color-mix(in_oklab,var(--star-warning)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_14%,transparent)] text-[color-mix(in_oklab,var(--star-warning)_78%,var(--star-text))]",
    dot: "bg-[var(--star-warning)]",
    solid: "bg-[var(--star-warning)] text-[var(--star-bg)] border-[var(--star-bg)]",
  },
  rose: {
    box: "border-[color-mix(in_oklab,var(--star-danger)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)] text-[color-mix(in_oklab,var(--star-danger)_78%,var(--star-text))]",
    dot: "bg-[var(--star-danger)]",
    solid: "bg-[var(--star-danger)] text-[var(--star-text)] border-[var(--star-bg)]",
  },
  neutral: {
    box: "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
    dot: "bg-[var(--star-text-muted)]",
    solid: "bg-[var(--star-surface-elevated)] text-[var(--star-text)] border-[var(--star-border-strong)]",
  },
};

const SIZE_MAP: Record<StarBadgeSize, string> = {
  sm: "px-2 py-0.5 text-[11px] gap-1",
  md: "px-2.5 py-1 text-[13px] gap-1.5",
  lg: "px-3 py-1.5 text-sm gap-2",
};

export function StarBadge({
  className,
  variant = "pulsar",
  tone = "accent",
  size = "md",
  removable = false,
  onRemove,
  removeLabel = "移除标签",
  selectable = false,
  selected = false,
  onSelectedChange,
  onClick,
  children,
  ...rest
}: StarBadgeProps) {
  const styles = TONE_MAP[tone];

  const baseClass = cn(
    "inline-flex shrink-0 items-center rounded-full border leading-none font-medium whitespace-nowrap",
    SIZE_MAP[size],
    variant === "coordinate" && "font-star-mono rounded-[var(--star-radius-sm)] tracking-tight",
    styles.box,
    selectable &&
      "transition-[border-color,background-color,box-shadow] duration-150 ease-[var(--star-ease)]",
    selectable &&
      selected &&
      "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)] text-[var(--star-text)] shadow-[0_0_0_1px_color-mix(in_oklab,var(--star-accent)_32%,transparent)] forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
    className,
  );

  const indicator = (
    <>
      {variant === "pulsar" ? (
        <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
          <span
            className={cn(
              "star-pulsar-wave absolute h-full w-full rounded-full opacity-75",
              styles.dot,
            )}
          />
          <span className={cn("relative h-1.5 w-1.5 rounded-full", styles.dot)} />
        </span>
      ) : null}

      {variant === "spark" ? (
        <Sparkles className="h-3 w-3 shrink-0 opacity-90" aria-hidden="true" />
      ) : null}
    </>
  );

  const removeButton = removable ? (
    <button
      type="button"
      aria-label={removeLabel}
      onClick={(event) => {
        event.stopPropagation();
        onRemove?.();
      }}
      className={cn(
        "ml-0.5 -mr-1 inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full",
        "opacity-75 transition-opacity hover:bg-[color-mix(in_oklab,var(--star-text)_14%,transparent)] hover:opacity-100",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
      )}
    >
      <X className="h-2.5 w-2.5" aria-hidden="true" />
    </button>
  ) : null;

  if (selectable && removable) {
    return (
      <span className={baseClass} {...rest}>
        <button
          type="button"
          aria-pressed={Boolean(selected)}
          onClick={(event) => {
            onClick?.(event);
            onSelectedChange?.(!selected);
          }}
          className="inline-flex cursor-pointer items-center gap-[inherit] rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]"
        >
          {indicator}
          <span>{children}</span>
        </button>
        {removeButton}
      </span>
    );
  }

  if (selectable) {
    return (
      <button
        type="button"
        aria-pressed={Boolean(selected)}
        onClick={(event) => {
          onClick?.(event);
          onSelectedChange?.(!selected);
        }}
        className={cn(
          baseClass,
          "cursor-pointer hover:border-[var(--star-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
        )}
        {...rest}
      >
        {indicator}
        <span>{children}</span>
      </button>
    );
  }

  return (
    <span className={baseClass} onClick={onClick} {...rest}>
      {indicator}
      <span>{children}</span>
      {removeButton}
    </span>
  );
}

export interface StarCountBadgeProps {
  count?: number;
  max?: number;
  dot?: boolean;
  showZero?: boolean;
  tone?: StarBadgeTone;
  className?: string;
  children?: React.ReactNode;
}

export function StarCountBadge({
  count,
  max = 99,
  dot = false,
  showZero = false,
  tone = "accent",
  className,
  children,
}: StarCountBadgeProps) {
  const styles = TONE_MAP[tone];
  const shouldShow =
    dot || (count !== undefined && Number.isFinite(count) && (count > 0 || showZero));
  const formatted =
    count !== undefined && Number.isFinite(count)
      ? count > max
        ? `${max}+`
        : `${Math.max(0, Math.floor(count))}`
      : "";

  const indicator = shouldShow ? (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full border font-medium leading-none",
        dot
          ? "h-2.5 w-2.5"
          : "font-star-mono min-w-[1.25rem] px-1.5 py-0.5 text-[10px] tabular-nums",
        styles.solid,
        children &&
          (dot
            ? "absolute -top-0.5 -right-0.5"
            : "absolute -top-1.5 -right-1.5"),
        "forced-colors:border-[CanvasText] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
        className,
      )}
    >
      {dot ? null : formatted}
    </span>
  ) : null;

  if (!children) {
    return indicator;
  }

  return (
    <span className="relative inline-flex shrink-0">
      {children}
      {indicator}
    </span>
  );
}
