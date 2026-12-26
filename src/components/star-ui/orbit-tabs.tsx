import React, { useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface OrbitTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  content?: React.ReactNode;
  disabled?: boolean;
  badge?: React.ReactNode;
  closable?: boolean;
}

export interface OrbitTabsProps {
  items: OrbitTabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  onCloseTab?: (id: string) => void;
  orientation?: "horizontal" | "vertical";
  ariaLabel?: string;
  variant?: "pill" | "underline";
  className?: string;
  listClassName?: string;
  panelClassName?: string;
}

export function OrbitTabs({
  items,
  value,
  defaultValue,
  onChange,
  onCloseTab,
  orientation = "horizontal",
  ariaLabel = "星轨标签切换",
  variant = "pill",
  className,
  listClassName,
  panelClassName,
}: OrbitTabsProps) {
  const { isReduced } = useStarMotion();
  const instanceId = useId();
  const [internal, setInternal] = useState(() => {
    if (defaultValue) return defaultValue;
    return items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? "";
  });
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeId = value ?? internal;
  const isVertical = orientation === "vertical";

  const selectTab = (id: string) => {
    const target = items.find((it) => it.id === id);
    if (!target || target.disabled) return;
    if (value === undefined) setInternal(id);
    onChange?.(id);
  };

  const findNextEnabled = (startIndex: number, step: 1 | -1): number => {
    if (items.length === 0) return -1;
    let idx = startIndex;
    for (let i = 0; i < items.length; i++) {
      idx = (idx + step + items.length) % items.length;
      if (!items[idx].disabled) return idx;
    }
    return -1;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length === 0) return;
    const prevKey = isVertical ? "ArrowUp" : "ArrowLeft";
    const nextKey = isVertical ? "ArrowDown" : "ArrowRight";

    let nextIndex = -1;
    if (e.key === nextKey) nextIndex = findNextEnabled(index, 1);
    else if (e.key === prevKey) nextIndex = findNextEnabled(index, -1);
    else if (e.key === "Home") nextIndex = items.findIndex((item) => !item.disabled);
    else if (e.key === "End") {
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i].disabled) {
          nextIndex = i;
          break;
        }
      }
    } else return;

    if (nextIndex === -1) return;
    e.preventDefault();
    const nextItem = items[nextIndex];
    selectTab(nextItem.id);
    tabRefs.current[nextIndex]?.focus();
  };

  const activeItem =
    items.find((item) => item.id === activeId && !item.disabled) ??
    items.find((item) => !item.disabled) ??
    items[0];
  const hasContent = items.some((item) => item.content !== undefined);

  const indicatorTransition = isReduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 500, damping: 40, bounce: 0 };

  return (
    <div
      data-orientation={orientation}
      className={cn(
        "flex gap-[calc(1rem*var(--star-density-scale))]",
        isVertical ? "flex-col sm:flex-row sm:items-start" : "flex-col",
        className,
      )}
    >
      <div
        className={cn(
          isVertical
            ? "shrink-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : "max-w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        <div
          role="tablist"
          aria-label={ariaLabel}
          aria-orientation={orientation}
          className={cn(
            isVertical
              ? variant === "underline"
                ? "relative inline-flex w-full min-w-[140px] flex-col items-stretch gap-1 border-r border-[var(--star-hairline)] pr-0 forced-colors:border-[CanvasText]"
                : "relative inline-flex w-full min-w-[140px] flex-col items-stretch gap-0.5 rounded-[var(--star-radius)] border border-[var(--star-hairline)] p-1 forced-colors:border-[CanvasText]"
              : variant === "underline"
                ? "relative inline-flex w-fit items-center gap-[calc(1.5rem*var(--star-density-scale))] overflow-hidden"
                : "relative inline-flex w-fit items-center gap-0.5 overflow-hidden rounded-full border border-[var(--star-hairline)] p-0.5 forced-colors:border-[CanvasText]",
            listClassName,
          )}
        >
          {items.map((item, index) => {
            const isActive = item.id === activeItem?.id;
            const isDisabled = Boolean(item.disabled);
            const hasClose = Boolean(item.closable);

            const pillIndicator = isActive ? (
              <motion.span
                layoutId={`${instanceId}-orbit-pill`}
                transition={indicatorTransition}
                aria-hidden="true"
                className={cn(
                  variant === "underline"
                    ? isVertical
                      ? "pointer-events-none absolute inset-y-1 right-0 w-[2px] rounded-full bg-[var(--star-accent)] forced-colors:bg-[Highlight]"
                      : "pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[var(--star-text)] forced-colors:bg-[Highlight]"
                    : isVertical
                      ? "pointer-events-none absolute inset-0 rounded-[var(--star-radius-control)] bg-[color-mix(in_oklab,var(--star-text)_9%,transparent)] ring-1 ring-inset ring-[var(--star-hairline-strong)] forced-colors:border forced-colors:border-[Highlight]"
                      : "pointer-events-none absolute inset-0 rounded-full bg-[color-mix(in_oklab,var(--star-text)_9%,transparent)] ring-1 ring-inset ring-[var(--star-hairline-strong)] forced-colors:border forced-colors:border-[Highlight]",
                )}
              />
            ) : null;

            const tabContent = (
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge !== null ? (
                  <span className="ml-0.5 inline-flex items-center">{item.badge}</span>
                ) : null}
              </span>
            );

            const tabButton = (
              <button
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`${instanceId}-tab-${item.id}`}
                disabled={isDisabled}
                aria-selected={isActive}
                aria-disabled={isDisabled || undefined}
                aria-controls={hasContent ? `${instanceId}-panel-${item.id}` : undefined}
                tabIndex={isActive && !isDisabled ? 0 : -1}
                onClick={() => selectTab(item.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={cn(
                  "relative inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium whitespace-nowrap outline-none",
                  isVertical
                    ? variant === "underline"
                      ? "flex-1 justify-start px-[calc(0.75rem*var(--star-density-scale))] py-[calc(0.5rem*var(--star-density-scale))] text-left"
                      : "flex-1 justify-start rounded-[var(--star-radius-control)] px-[calc(0.75rem*var(--star-density-scale))] py-[calc(0.375rem*var(--star-density-scale))] text-left"
                    : variant === "underline"
                      ? "pt-[calc(0.25rem*var(--star-density-scale))] pb-[calc(0.75rem*var(--star-density-scale))]"
                      : hasClose
                        ? "rounded-full py-[calc(0.375rem*var(--star-density-scale))] pr-1 pl-[calc(0.875rem*var(--star-density-scale))]"
                        : "rounded-full px-[calc(0.875rem*var(--star-density-scale))] py-[calc(0.375rem*var(--star-density-scale))]",
                  !isReduced && "transition-colors duration-200 ease-[var(--star-ease)]",
                  isActive
                    ? "text-[var(--star-text)]"
                    : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                  isDisabled && "cursor-not-allowed opacity-45 hover:text-[var(--star-text-muted)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--star-accent)]",
                )}
              >
                {!hasClose ? pillIndicator : null}
                {tabContent}
              </button>
            );

            if (!hasClose) {
              return <React.Fragment key={item.id}>{tabButton}</React.Fragment>;
            }

            // Sibling close button wrapper (NEVER nest <button> inside <button>)
            return (
              <div
                key={item.id}
                className={cn(
                  "relative inline-flex items-center",
                  isVertical
                    ? variant === "underline"
                      ? "w-full pr-1"
                      : "w-full rounded-[var(--star-radius-control)] pr-1"
                    : variant === "underline"
                      ? "gap-1"
                      : "rounded-full pr-1.5",
                )}
              >
                {pillIndicator}
                {tabButton}
                <button
                  type="button"
                  disabled={isDisabled}
                  aria-label={`关闭 ${item.label}`}
                  onClick={() => {
                    if (isDisabled) return;
                    onCloseTab?.(item.id);
                  }}
                  className={cn(
                    "relative z-10 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-faint)] transition-colors outline-none",
                    "hover:bg-[color-mix(in_oklab,var(--star-text)_12%,transparent)] hover:text-[var(--star-text)]",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
                    isDisabled && "cursor-not-allowed opacity-45",
                    variant === "underline" && !isVertical && "mb-[calc(0.5rem*var(--star-density-scale))]",
                  )}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {hasContent && activeItem ? (
        <motion.div
          key={activeItem.id}
          role="tabpanel"
          id={`${instanceId}-panel-${activeItem.id}`}
          aria-labelledby={`${instanceId}-tab-${activeItem.id}`}
          initial={isReduced ? { opacity: 0 } : { opacity: 0, y: isVertical ? 0 : 6, x: isVertical ? 6 : 0 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: isReduced ? 0.1 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={cn("min-w-0 flex-1", panelClassName)}
        >
          {activeItem.content}
        </motion.div>
      ) : null}
    </div>
  );
}
