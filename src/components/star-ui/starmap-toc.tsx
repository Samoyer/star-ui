import React, { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface StarMapTocItem {
  id: string;
  label: string;
  level?: 1 | 2 | 3;
}

export interface StarMapTocProps {
  items: StarMapTocItem[];
  containerRef?: React.RefObject<HTMLElement | null>;
  activeId?: string;
  onSelect?: (id: string, item: StarMapTocItem) => void;
  ariaLabel?: string;
  className?: string;
}

const LEVEL_INDENT_REM: Record<1 | 2 | 3, string> = {
  1: "0.75rem",
  2: "1.5rem",
  3: "2.25rem",
};

function resolveTargetElement(
  id: string,
  container?: HTMLElement | null,
): HTMLElement | null {
  if (typeof document === "undefined") return null;
  if (container) {
    const escaped =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(id)
        : id.replace(/([^\w-])/g, "\\$1");
    const inside = container.querySelector<HTMLElement>(`#${escaped}`);
    if (inside) return inside;
  }
  return document.getElementById(id);
}

export function StarMapToc({
  items,
  containerRef,
  activeId: controlledActiveId,
  onSelect,
  ariaLabel = "目录导航",
  className,
}: StarMapTocProps) {
  const { isReduced } = useStarMotion();
  const isControlled = controlledActiveId !== undefined;
  const [internalActiveId, setInternalActiveId] = useState<string | null>(
    () => items[0]?.id ?? null,
  );

  const currentId = isControlled ? controlledActiveId : internalActiveId;

  useEffect(() => {
    if (isControlled) return;
    if (items.length === 0) {
      setInternalActiveId(null);
      return;
    }
    setInternalActiveId((prev) =>
      prev && items.some((it) => it.id === prev) ? prev : items[0].id,
    );
  }, [isControlled, items]);

  // Progressive IntersectionObserver fallback alongside CSS scroll-target-group: auto
  useEffect(() => {
    if (isControlled || items.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }
    const root = containerRef?.current ?? null;
    const elements: HTMLElement[] = [];
    for (const item of items) {
      const el = resolveTargetElement(item.id, root);
      if (el) elements.push(el);
    }
    if (elements.length === 0) return;

    const visibleMap = new Map<string, IntersectionObserverEntry>();
    const orderMap = new Map<string, number>();
    items.forEach((item, index) => orderMap.set(item.id, index));

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).id;
          if (entry.isIntersecting) {
            visibleMap.set(id, entry);
          } else {
            visibleMap.delete(id);
          }
        }
        if (visibleMap.size === 0) return;

        // Pick the topmost intersecting section in document order
        const sorted = Array.from(visibleMap.values()).sort((a, b) => {
          const topDiff = a.boundingClientRect.top - b.boundingClientRect.top;
          if (Math.abs(topDiff) > 4) return topDiff;
          return (orderMap.get(a.target.id) ?? 0) - (orderMap.get(b.target.id) ?? 0);
        });
        const nextId = (sorted[0].target as HTMLElement).id;
        if (nextId) {
          setInternalActiveId(nextId);
        }
      },
      {
        root,
        rootMargin: "0px 0px -60% 0px",
        threshold: [0, 0.25, 0.5, 1],
      },
    );

    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [containerRef, isControlled, items]);

  const handleLinkClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, item: StarMapTocItem) => {
      const container = containerRef?.current ?? null;
      const targetEl = resolveTargetElement(item.id, container);

      if (!isControlled) {
        setInternalActiveId(item.id);
      }

      if (container && targetEl) {
        event.preventDefault();
        const containerRect = container.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const nextTop = container.scrollTop + (targetRect.top - containerRect.top) - 12;
        container.scrollTo({
          top: Math.max(0, nextTop),
          behavior: isReduced ? "auto" : "smooth",
        });
      } else if (targetEl && isReduced) {
        event.preventDefault();
        targetEl.scrollIntoView({ behavior: "auto", block: "start" });
      }

      onSelect?.(item.id, item);
    },
    [containerRef, isControlled, isReduced, onSelect],
  );

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "star-toc-nav relative flex flex-col border-s border-[var(--star-border)] forced-colors:border-[CanvasText]",
        className,
      )}
    >
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {items.map((item) => {
          const level: 1 | 2 | 3 = item.level ?? 1;
          const isCurrent = currentId === item.id;

          return (
            <li key={item.id} className="m-0 p-0">
              <a
                href={`#${item.id}`}
                aria-current={isCurrent ? "true" : undefined}
                onClick={(event) => handleLinkClick(event, item)}
                style={{ paddingInlineStart: LEVEL_INDENT_REM[level] }}
                className={cn(
                  "star-toc-link flex items-center gap-2 rounded-r-[var(--star-radius-control)] py-1.5 pe-2.5 text-[13px] leading-snug no-underline outline-none",
                  level === 2 && "text-[12.5px]",
                  level === 3 && "text-[12px]",
                  "hover:bg-[color-mix(in_oklab,var(--star-accent)_6%,transparent)] hover:text-[var(--star-text)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--star-accent)]",
                  isCurrent && "target-current",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-block h-1.5 w-1.5 shrink-0 rounded-full transition-all",
                    isReduced && "transition-none",
                    isCurrent
                      ? "scale-100 bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)] forced-colors:bg-[Highlight]"
                      : "scale-75 bg-[var(--star-border-strong)] opacity-55 forced-colors:bg-[CanvasText]",
                  )}
                />
                <span className="truncate">{item.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
