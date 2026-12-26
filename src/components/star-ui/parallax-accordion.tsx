import React, { useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export interface ParallaxAccordionItem {
  id: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface ParallaxAccordionProps {
  items: ParallaxAccordionItem[];
  type?: "single" | "multiple";
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  collapsible?: boolean;
  variant?: "separated" | "bordered" | "flush";
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface StarCollapsibleProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: React.ReactNode;
  children: React.ReactNode;
  disabled?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

function FourPointStarMarker({
  open,
  isReduced,
  disabled,
}: {
  open: boolean;
  isReduced: boolean;
  disabled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn(
        "h-3.5 w-3.5 shrink-0",
        disabled
          ? "text-[var(--star-text-faint)]"
          : open
            ? "rotate-45 text-[var(--star-accent)]"
            : "rotate-0 text-[var(--star-text-muted)] group-hover/summary:text-[var(--star-accent)]",
        !isReduced && "transition-[transform,color] duration-200 ease-[var(--star-ease)]",
      )}
    >
      <path
        d="M8 1.5L9.55 6.45L14.5 8L9.55 9.55L8 14.5L6.45 9.55L1.5 8L6.45 6.45Z"
        fill="currentColor"
      />
    </svg>
  );
}

function normalizeOpenIds(val: string | string[] | undefined, type: "single" | "multiple"): string[] {
  if (val === undefined) return [];
  if (Array.isArray(val)) {
    return type === "single" ? val.slice(0, 1) : val;
  }
  return val ? [val] : [];
}

export function ParallaxAccordion({
  items,
  type = "single",
  value,
  defaultValue,
  onValueChange,
  collapsible = true,
  variant = "separated",
  surface,
  className,
}: ParallaxAccordionProps) {
  const { isReduced } = useStarMotion();
  const isControlled = value !== undefined;
  const [internalIds, setInternalIds] = useState<string[]>(() =>
    normalizeOpenIds(defaultValue, type),
  );

  const openIds = isControlled ? normalizeOpenIds(value, type) : internalIds;
  const openSet = new Set(openIds);

  const commitIds = (nextIds: string[]) => {
    if (!isControlled) {
      setInternalIds(nextIds);
    }
    if (onValueChange) {
      onValueChange(type === "single" ? (nextIds[0] ?? "") : nextIds);
    }
  };

  const toggleItem = (id: string, shouldOpen: boolean, disabled?: boolean) => {
    if (disabled) return;
    if (type === "single") {
      if (shouldOpen) {
        commitIds([id]);
      } else if (collapsible) {
        commitIds([]);
      }
      return;
    }

    if (shouldOpen) {
      if (!openSet.has(id)) {
        commitIds([...openIds, id]);
      }
    } else {
      commitIds(openIds.filter((itemId) => itemId !== id));
    }
  };

  return (
    <div
      data-variant={variant}
      data-type={type}
      data-surface={surface}
      className={cn(
        "flex w-full flex-col",
        variant === "separated" && "gap-2.5",
        variant === "bordered" &&
          "star-surface-panel divide-y divide-[var(--star-hairline)] overflow-hidden rounded-[var(--star-radius)] forced-colors:border-[CanvasText]",
        variant === "flush" &&
          "divide-y divide-[var(--star-hairline)] border-y border-[var(--star-hairline)] forced-colors:border-[CanvasText]",
        className,
      )}
    >
      {items.map((item) => {
        const isOpen = openSet.has(item.id);
        return (
          <details
            key={item.id}
            open={isOpen}
            data-disabled={item.disabled ? "true" : undefined}
            data-surface={variant === "separated" ? surface : undefined}
            onToggle={(event) => {
              const domOpen = event.currentTarget.open;
              if (item.disabled) {
                if (domOpen) {
                  event.currentTarget.open = false;
                }
                return;
              }
              if (domOpen !== isOpen) {
                toggleItem(item.id, domOpen, item.disabled);
              }
            }}
            className={cn(
              "star-accordion-details group/details w-full",
              variant === "separated" &&
                "star-surface-panel overflow-hidden rounded-[var(--star-radius)] open:border-[color-mix(in_oklab,var(--star-accent)_32%,var(--star-border-strong))]! forced-colors:border-[CanvasText]!",
              variant === "bordered" &&
                "bg-transparent transition-colors duration-200 open:bg-[color-mix(in_oklab,var(--star-surface-elevated)_42%,transparent)]",
              variant === "flush" && "bg-transparent",
              item.disabled && "opacity-55",
            )}
          >
            <summary
              aria-disabled={item.disabled ? "true" : undefined}
              tabIndex={item.disabled ? -1 : undefined}
              onClick={(event) => {
                event.preventDefault();
                if (item.disabled) return;
                toggleItem(item.id, !isOpen, item.disabled);
              }}
              className={cn(
                "group/summary flex w-full list-none items-center gap-3 px-4 py-3.5 text-left select-none [&::-webkit-details-marker]:hidden",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                item.disabled
                  ? "cursor-not-allowed"
                  : "cursor-pointer hover:bg-[color-mix(in_oklab,var(--star-accent)_5%,transparent)]",
              )}
            >
              <FourPointStarMarker open={isOpen} isReduced={isReduced} disabled={item.disabled} />

              {item.icon ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "shrink-0 text-[var(--star-text-muted)]",
                    isOpen && !item.disabled && "text-[var(--star-accent)]",
                  )}
                >
                  {item.icon}
                </span>
              ) : null}

              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium leading-snug text-[var(--star-text)]">
                  {item.title}
                </span>
                {item.subtitle ? (
                  <span className="text-xs leading-snug text-[var(--star-text-muted)]">
                    {item.subtitle}
                  </span>
                ) : null}
              </span>
            </summary>

            <div className="px-4 pt-0 pb-4 pl-[2.625rem] text-sm leading-relaxed text-[var(--star-text-muted)]">
              {item.content}
            </div>
          </details>
        );
      })}
    </div>
  );
}

export function StarCollapsible({
  open,
  defaultOpen = false,
  onOpenChange,
  trigger,
  children,
  disabled = false,
  surface,
  className,
}: StarCollapsibleProps) {
  const { isReduced } = useStarMotion();
  const isControlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = isControlled ? open : internalOpen;

  const commitOpen = (nextOpen: boolean) => {
    if (disabled) return;
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  return (
    <details
      open={isOpen}
      data-disabled={disabled ? "true" : undefined}
      data-surface={surface}
      onToggle={(event) => {
        const domOpen = event.currentTarget.open;
        if (disabled) {
          if (domOpen) {
            event.currentTarget.open = false;
          }
          return;
        }
        if (domOpen !== isOpen) {
          commitOpen(domOpen);
        }
      }}
      className={cn(
        "star-surface-panel star-accordion-details w-full overflow-hidden rounded-[var(--star-radius)] forced-colors:border-[CanvasText]",
        disabled && "opacity-55",
        className,
      )}
    >
      <summary
        aria-disabled={disabled ? "true" : undefined}
        tabIndex={disabled ? -1 : undefined}
        onClick={(event) => {
          event.preventDefault();
          if (disabled) return;
          commitOpen(!isOpen);
        }}
        className={cn(
          "group/summary flex w-full list-none items-center gap-2.5 px-4 py-3 text-left text-sm font-medium text-[var(--star-text)] select-none [&::-webkit-details-marker]:hidden",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--star-accent)]",
          disabled
            ? "cursor-not-allowed"
            : "cursor-pointer hover:bg-[color-mix(in_oklab,var(--star-accent)_5%,transparent)]",
        )}
      >
        <FourPointStarMarker open={isOpen} isReduced={isReduced} disabled={disabled} />
        <span className="min-w-0 flex-1">{trigger}</span>
      </summary>

      <div className="px-4 pt-0 pb-3.5 pl-[2.5rem] text-sm leading-relaxed text-[var(--star-text-muted)]">
        {children}
      </div>
    </details>
  );
}
