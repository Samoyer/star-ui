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
  ariaLabel = "星轨标签切换",
  variant = "pill",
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
      <div className="max-w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          role="tablist"
          aria-label={ariaLabel}
          className={cn(
            variant === "underline"
              ? "relative inline-flex w-fit items-center gap-6 overflow-hidden"
              : "relative inline-flex w-fit items-center gap-0.5 overflow-hidden rounded-full border border-[var(--star-hairline)] p-0.5",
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
                  "relative inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium whitespace-nowrap",
                  variant === "underline" ? "pt-1 pb-3" : "rounded-full px-3.5 py-1.5",
                  "transition-colors duration-200 ease-[var(--star-ease)]",
                  isActive
                    ? "text-[var(--star-text)]"
                    : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId={`${instanceId}-orbit-pill`}
                    transition={{ type: "spring", stiffness: 500, damping: 40, bounce: 0 }}
                    aria-hidden="true"
                    className={
                      variant === "underline"
                        ? "pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[var(--star-text)]"
                        : "pointer-events-none absolute inset-0 rounded-full bg-[color-mix(in_oklab,var(--star-text)_9%,transparent)] ring-1 ring-inset ring-[var(--star-hairline-strong)]"
                    }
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
