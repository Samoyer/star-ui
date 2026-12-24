import React, { useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";

export interface OrbitTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  content?: React.ReactNode;
}

export interface OrbitTabsProps {
  items: OrbitTabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  ariaLabel?: string;
  className?: string;
  listClassName?: string;
  panelClassName?: string;
}

export function OrbitTabs({
  items,
  value,
  defaultValue,
  onChange,
  ariaLabel = "星轨标签切换",
  className,
  listClassName,
  panelClassName,
}: OrbitTabsProps) {
  const instanceId = useId();
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.id ?? "");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeId = value ?? internal;

  const selectTab = (id: string) => {
    if (value === undefined) setInternal(id);
    onChange?.(id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length === 0) return;
    let nextIndex = index;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % items.length;
    else if (e.key === "ArrowLeft") nextIndex = (index - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = items.length - 1;
    else return;

    e.preventDefault();
    const nextItem = items[nextIndex];
    selectTab(nextItem.id);
    tabRefs.current[nextIndex]?.focus();
  };

  const activeItem = items.find((item) => item.id === activeId) ?? items[0];
  const hasContent = items.some((item) => item.content !== undefined);

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          "relative inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] p-1 backdrop-blur-md",
          listClassName,
        )}
      >
        {items.map((item, index) => {
          const isActive = item.id === activeItem?.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${instanceId}-tab-${item.id}`}
              aria-selected={isActive}
              aria-controls={hasContent ? `${instanceId}-panel-${item.id}` : undefined}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectTab(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                "relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap",
                "transition-colors duration-200 ease-[var(--star-ease)]",
                isActive
                  ? "text-[var(--star-text)]"
                  : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
              )}
            >
              {isActive ? (
                <motion.span
                  layoutId={`${instanceId}-orbit-pill`}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_60%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_18%,var(--star-surface-elevated))]"
                  style={{
                    boxShadow:
                      "0 0 18px -6px color-mix(in oklab, var(--star-accent) 70%, transparent)",
                  }}
                />
              ) : null}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {hasContent && activeItem ? (
        <motion.div
          key={activeItem.id}
          role="tabpanel"
          id={`${instanceId}-panel-${activeItem.id}`}
          aria-labelledby={`${instanceId}-tab-${activeItem.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={panelClassName}
        >
          {activeItem.content}
        </motion.div>
      ) : null}
    </div>
  );
}
