import React, { useCallback, useId, useState } from "react";
import { cn } from "../../lib/cn";
import { useStarMotion } from "./star-provider";

export interface HorizonCardItem {
  id: string;
  title: string;
  eyebrow?: string;
  description: string;
  badge?: string;
  content?: React.ReactNode;
}

export interface HorizonExpandCardProps {
  items: HorizonCardItem[];
  activeId?: string;
  defaultActiveId?: string;
  onActiveChange?: (id: string) => void;
  expandOnHover?: boolean;
  height?: number;
  className?: string;
}

export function HorizonExpandCard({
  items,
  activeId,
  defaultActiveId,
  onActiveChange,
  expandOnHover = false,
  height = 320,
  className,
}: HorizonExpandCardProps) {
  const { isReduced, isVivid } = useStarMotion();
  const baseId = useId();
  const [internalId, setInternalId] = useState<string>(
    () => defaultActiveId ?? items[0]?.id ?? "",
  );

  const currentId = activeId !== undefined ? activeId : internalId;
  const resolvedActiveId = items.some((item) => item.id === currentId)
    ? currentId
    : (items[0]?.id ?? "");

  const selectItem = useCallback(
    (id: string) => {
      if (activeId === undefined) {
        setInternalId(id);
      }
      onActiveChange?.(id);
    },
    [activeId, onActiveChange],
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <div
      style={
        {
          "--horizon-height": `${Math.max(180, height)}px`,
        } as React.CSSProperties
      }
      className={cn(
        "flex w-full flex-col gap-2.5 md:h-[var(--horizon-height)] md:flex-row md:gap-3",
        className,
      )}
    >
      {items.map((item, idx) => {
        const isActive = item.id === resolvedActiveId;
        const buttonId = `${baseId}-trigger-${idx}`;
        const panelId = `${baseId}-panel-${idx}`;
        const indexLabel = String(idx + 1).padStart(2, "0");

        return (
          <div
            key={item.id}
            data-active={isActive ? "true" : "false"}
            onPointerEnter={
              expandOnHover
                ? (event) => {
                    if (event.pointerType === "mouse") {
                      selectItem(item.id);
                    }
                  }
                : undefined
            }
            style={{
              transitionProperty: isReduced ? "none" : "flex-grow, border-color, box-shadow, background-color",
              transitionDuration: isReduced ? "0ms" : isVivid ? "460ms" : "380ms",
              transitionTimingFunction: "var(--star-ease)",
            }}
            className={cn(
              "group relative flex flex-col overflow-hidden rounded-[var(--star-radius)] border bg-[var(--star-plate)]",
              "md:min-w-[74px] md:basis-0",
              isActive
                ? "border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_88%,var(--star-plate))] shadow-[0_18px_48px_-28px_rgba(0,0,0,0.9),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_22%,transparent)] md:flex-[4_1_0%]"
                : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] md:flex-[1_1_0%]",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
            )}
          >
            {/* Ambient accent wash on active card */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 transition-opacity duration-300",
                isActive ? "opacity-100" : "opacity-0",
              )}
              style={{
                background:
                  "radial-gradient(ellipse 80% 70% at 15% 12%, color-mix(in oklab, var(--star-accent) 18%, transparent), transparent 65%), radial-gradient(ellipse 65% 60% at 92% 90%, color-mix(in oklab, var(--star-accent-2) 14%, transparent), transparent 62%)",
              }}
            />

            {/* Accessible toggle button (strictly phrasing/header trigger, never wraps panel content) */}
            <button
              id={buttonId}
              type="button"
              aria-expanded={isActive}
              aria-controls={panelId}
              onClick={() => selectItem(item.id)}
              className={cn(
                "relative z-10 flex w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--star-accent)]",
                isActive
                  ? "items-center justify-between gap-3 px-5 pt-5 pb-2 md:px-6 md:pt-6"
                  : "flex-row items-center justify-between gap-3 px-4 py-3.5 md:h-full md:flex-col md:items-center md:justify-between md:px-2 md:py-5",
              )}
            >
              {/* Index & title/badge */}
              <div
                className={cn(
                  "flex items-center gap-2.5",
                  isActive ? "w-full justify-between" : "md:flex-col",
                )}
              >
                <span
                  className={cn(
                    "font-star-mono text-[11px] font-medium tracking-[0.16em]",
                    isActive ? "text-[var(--star-accent)]" : "text-[var(--star-text-faint)]",
                  )}
                >
                  {indexLabel}
                </span>

                {item.badge && isActive && (
                  <span className="rounded-[calc(var(--star-radius-control)-2px)] border border-[color-mix(in_oklab,var(--star-accent)_35%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[var(--star-accent)] forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]">
                    {item.badge}
                  </span>
                )}

                {!isActive && (
                  <span className="text-sm font-medium text-[var(--star-text-muted)] transition-colors group-hover:text-[var(--star-text)] md:hidden">
                    {item.title}
                  </span>
                )}
              </div>

              {/* Vertical title indicator on collapsed desktop panel */}
              {!isActive && (
                <>
                  <span className="hidden [writing-mode:vertical-rl] text-xs font-medium tracking-[0.14em] text-[var(--star-text-muted)] transition-colors group-hover:text-[var(--star-text)] md:block">
                    {item.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--star-border-strong)] transition-colors group-hover:bg-[var(--star-accent)]"
                  />
                </>
              )}
            </button>

            {/* Expanded sibling panel region (safe for interactive content) */}
            {isActive && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className={cn(
                  "relative z-10 flex flex-1 flex-col justify-between gap-4 px-5 pb-5 pt-2 md:px-6 md:pb-6",
                  !isReduced && "transition-opacity duration-300",
                )}
              >
                <div className="space-y-2">
                  {item.eyebrow && (
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--star-text-faint)]">
                      {item.eyebrow}
                    </p>
                  )}
                  <h3 className="text-lg font-semibold leading-snug tracking-tight text-[var(--star-text)] md:text-xl">
                    {item.title}
                  </h3>
                  <p className="max-w-[52ch] text-sm leading-relaxed text-[var(--star-text-muted)]">
                    {item.description}
                  </p>
                </div>

                {item.content && <div className="mt-auto pt-1">{item.content}</div>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
