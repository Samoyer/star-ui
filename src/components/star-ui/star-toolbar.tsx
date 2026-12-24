import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronDown, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";
import { StarMenu, type StarMenuEntry } from "./star-menu";

type ToolbarOrientation = "horizontal" | "vertical";

interface StarToolbarContextValue {
  orientation: ToolbarOrientation;
  announce: (message: string) => void;
  setActiveItem: (el: HTMLElement) => void;
}

const StarToolbarContext = createContext<StarToolbarContextValue | null>(null);

function getToolbarItems(toolbar: HTMLElement | null): HTMLElement[] {
  if (!toolbar) return [];
  return Array.from(toolbar.querySelectorAll<HTMLElement>('[data-star-toolbar-item="true"]'));
}

function syncRovingTabIndex(toolbar: HTMLElement | null, activeEl: HTMLElement | null) {
  const items = getToolbarItems(toolbar);
  if (items.length === 0) return;
  const target = activeEl && items.includes(activeEl) ? activeEl : items[0];
  for (const item of items) {
    item.tabIndex = item === target ? 0 : -1;
  }
}

export interface StarToolbarProps {
  orientation?: ToolbarOrientation;
  ariaLabel?: string;
  overflowItems?: StarMenuEntry[];
  overflowLabel?: string;
  statusMessage?: string;
  className?: string;
  children: React.ReactNode;
}

export function StarToolbar({
  orientation = "horizontal",
  ariaLabel = "工具栏",
  overflowItems,
  overflowLabel = "更多工具",
  statusMessage,
  className,
  children,
}: StarToolbarProps) {
  const { isVivid } = useStarMotion();
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [liveText, setLiveText] = useState("");
  const announceSeqRef = useRef(0);
  const activeElRef = useRef<HTMLElement | null>(null);

  const announce = useCallback((message: string) => {
    if (!message) return;
    announceSeqRef.current += 1;
    // Flip a trailing zero-width space only when identical text repeats back-to-back
    const suffix = announceSeqRef.current % 2 === 0 ? "" : "\u200b";
    setLiveText(`${message}${suffix}`);
  }, []);

  useEffect(() => {
    if (statusMessage) {
      announce(statusMessage);
    }
  }, [statusMessage, announce]);

  useEffect(() => {
    syncRovingTabIndex(toolbarRef.current, activeElRef.current);
  });

  const setActiveItem = useCallback((el: HTMLElement) => {
    activeElRef.current = el;
    syncRovingTabIndex(toolbarRef.current, el);
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const toolbar = toolbarRef.current;
      if (!toolbar) return;
      const target = event.target as HTMLElement | null;
      if (!target || target.dataset.starToolbarItem !== "true") return;

      const items = getToolbarItems(toolbar);
      if (items.length === 0) return;
      const currentIdx = items.indexOf(target);
      if (currentIdx === -1) return;

      const prevKey = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
      const nextKey = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";

      let nextIdx: number | null = null;
      if (event.key === nextKey) {
        nextIdx = (currentIdx + 1) % items.length;
      } else if (event.key === prevKey) {
        nextIdx = (currentIdx - 1 + items.length) % items.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = items.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        const nextEl = items[nextIdx];
        setActiveItem(nextEl);
        nextEl.focus();
      }
    },
    [orientation, setActiveItem],
  );

  const ctxValue = useMemo<StarToolbarContextValue>(
    () => ({ orientation, announce, setActiveItem }),
    [orientation, announce, setActiveItem],
  );

  const childArray = React.Children.toArray(children);
  const renderedChildren: React.ReactNode[] = [];
  childArray.forEach((child, index) => {
    if (index > 0) {
      const prev = childArray[index - 1];
      const isPrevGroup = React.isValidElement(prev) && prev.type === StarToolbarGroup;
      const isCurrGroup = React.isValidElement(child) && child.type === StarToolbarGroup;
      if (isPrevGroup && isCurrGroup) {
        renderedChildren.push(
          <span
            key={`toolbar-sep-${index}`}
            role="separator"
            aria-orientation={orientation === "horizontal" ? "vertical" : "horizontal"}
            className={cn(
              "shrink-0 bg-[var(--star-border-strong)] forced-colors:bg-[CanvasText]",
              orientation === "horizontal" ? "mx-1 h-5 w-px" : "my-1 h-px w-5",
            )}
          />,
        );
      }
    }
    renderedChildren.push(child);
  });

  const hasOverflow = overflowItems !== undefined && overflowItems.length > 0;

  return (
    <StarToolbarContext.Provider value={ctxValue}>
      <div className="relative inline-flex max-w-full flex-col">
        <div
          ref={toolbarRef}
          role="toolbar"
          aria-label={ariaLabel}
          aria-orientation={orientation}
          onKeyDown={handleKeyDown}
          className={cn(
            "inline-flex items-center gap-1 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_88%,transparent)] p-1.5 backdrop-blur-md",
            orientation === "vertical" ? "flex-col items-stretch" : "flex-row flex-wrap",
            isVivid &&
              "border-[var(--star-border-strong)] shadow-[0_10px_30px_-14px_color-mix(in_oklab,var(--star-accent)_28%,transparent)]",
            "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
            className,
          )}
        >
          {renderedChildren}

          {hasOverflow ? (
            <>
              <span
                role="separator"
                aria-orientation={orientation === "horizontal" ? "vertical" : "horizontal"}
                className={cn(
                  "shrink-0 bg-[var(--star-border-strong)] forced-colors:bg-[CanvasText]",
                  orientation === "horizontal" ? "mx-1 h-5 w-px" : "my-1 h-px w-5 self-center",
                )}
              />
              <StarMenu
                items={overflowItems}
                ariaLabel={overflowLabel}
                side={orientation === "horizontal" ? "bottom" : "right"}
                align="end"
                trigger={
                  <button
                    type="button"
                    data-star-toolbar-item="true"
                    tabIndex={-1}
                    aria-label={overflowLabel}
                    onFocus={(e) => setActiveItem(e.currentTarget)}
                    className={cn(
                      "inline-flex h-7 w-7 min-h-[24px] min-w-[24px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-transparent text-[var(--star-text-muted)] transition-colors outline-none",
                      "hover:bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] hover:text-[var(--star-text)]",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                      "aria-expanded:border-[var(--star-accent)] aria-expanded:bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] aria-expanded:text-[var(--star-text)]",
                      "forced-colors:text-[CanvasText]",
                    )}
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  </button>
                }
              />
            </>
          ) : null}
        </div>

        {/* External live region announcing toolbar actions */}
        <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {liveText}
        </span>
      </div>
    </StarToolbarContext.Provider>
  );
}

export interface StarToolbarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  ariaLabel?: string;
}

export function StarToolbarGroup({
  ariaLabel,
  className,
  children,
  ...rest
}: StarToolbarGroupProps) {
  const ctx = useContext(StarToolbarContext);
  const orientation = ctx?.orientation ?? "horizontal";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "flex items-center gap-0.5",
        orientation === "vertical" && "flex-col items-stretch",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface StarToolbarItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> {
  label?: string;
  icon?: React.ReactNode;
  pressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean;
  announcement?: string;
  variant?: "ghost" | "accent" | "danger";
  size?: "sm" | "md";
  shortcut?: string;
}

export function StarToolbarItem({
  label,
  icon,
  pressed,
  onPressedChange,
  disabled = false,
  announcement,
  variant = "ghost",
  size = "sm",
  shortcut,
  className,
  children,
  onClick,
  onFocus,
  onKeyDown,
  title,
  "aria-label": ariaLabelProp,
  ...rest
}: StarToolbarItemProps) {
  const ctx = useContext(StarToolbarContext);
  const isToggle = pressed !== undefined;
  const labelText =
    label ??
    ariaLabelProp ??
    (typeof children === "string" ? children : typeof title === "string" ? title : "");

  const activate = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      if (isToggle) {
        const next = !pressed;
        onPressedChange?.(next);
        ctx?.announce(
          announcement ?? (labelText ? `${labelText} ${next ? "已开启" : "已关闭"}` : ""),
        );
      } else {
        ctx?.announce(announcement ?? (labelText ? `已执行：${labelText}` : ""));
      }
      onClick?.(event);
    },
    [announcement, ctx, disabled, isToggle, labelText, onClick, onPressedChange, pressed],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (disabled && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
      }
    },
    [disabled, onKeyDown],
  );

  const hasVisibleText = children !== undefined && children !== null && children !== false;
  const computedAriaLabel = ariaLabelProp ?? (!hasVisibleText ? label : undefined);
  const tooltip = title ?? (shortcut && labelText ? `${labelText} (${shortcut})` : labelText || undefined);

  return (
    <button
      type="button"
      data-star-toolbar-item="true"
      aria-label={computedAriaLabel}
      aria-disabled={disabled || undefined}
      aria-pressed={isToggle ? pressed : undefined}
      tabIndex={-1}
      title={tooltip}
      onFocus={(event) => {
        ctx?.setActiveItem(event.currentTarget);
        onFocus?.(event);
      }}
      onClick={activate}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative inline-flex min-h-[24px] min-w-[24px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--star-radius-control)] border border-transparent text-[13px] font-medium whitespace-nowrap transition-colors outline-none select-none",
        size === "sm"
          ? hasVisibleText
            ? "h-7 px-2.5 text-[12px]"
            : "h-7 w-7 px-0"
          : hasVisibleText
            ? "h-8 px-3 text-[13px]"
            : "h-8 w-8 px-0",
        variant === "ghost" &&
          "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] hover:text-[var(--star-text)]",
        variant === "accent" &&
          "text-[var(--star-accent)] hover:bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)]",
        variant === "danger" &&
          "text-[var(--star-danger)] hover:bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)]",
        isToggle &&
          pressed &&
          "border-[color-mix(in_oklab,var(--star-accent)_55%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] font-semibold text-[var(--star-text)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--star-accent)_20%,transparent)] forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
        disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
        className,
      )}
      {...rest}
    >
      {icon ? (
        <span aria-hidden="true" className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
          {icon}
        </span>
      ) : null}
      {hasVisibleText ? <span>{children}</span> : null}
      {isToggle && pressed ? (
        <span
          aria-hidden="true"
          className="absolute bottom-0.5 left-1/2 h-[2px] w-2.5 -translate-x-1/2 rounded-full bg-[var(--star-accent)] forced-colors:bg-[HighlightText]"
        />
      ) : null}
    </button>
  );
}

export interface StarMenubarMenu {
  id: string;
  label: string;
  items: StarMenuEntry[];
  disabled?: boolean;
}

export interface StarMenubarProps {
  menus: StarMenubarMenu[];
  ariaLabel?: string;
  className?: string;
  contentClassName?: string;
}

export function StarMenubar({
  menus,
  ariaLabel = "应用菜单栏",
  className,
  contentClassName,
}: StarMenubarProps) {
  const baseId = useId();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const focusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const enabledIndices = useMemo(
    () =>
      menus
        .map((m, idx) => (m.disabled ? -1 : idx))
        .filter((idx) => idx !== -1),
    [menus],
  );

  const findNextEnabledIndex = useCallback(
    (fromIdx: number, delta: 1 | -1): number => {
      if (menus.length === 0 || enabledIndices.length === 0) return fromIdx;
      let idx = fromIdx;
      for (let i = 0; i < menus.length; i++) {
        idx = (idx + delta + menus.length) % menus.length;
        if (!menus[idx].disabled) return idx;
      }
      return fromIdx;
    },
    [enabledIndices.length, menus],
  );

  const openAndFocusFirstItem = useCallback((idx: number) => {
    const menu = menus[idx];
    if (!menu || menu.disabled) return;
    setFocusedIndex(idx);
    setOpenMenuId(menu.id);
    const triggerEl = triggerRefs.current[idx];
    triggerEl?.focus();
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      const btn = triggerRefs.current[idx];
      const controlsId = btn?.getAttribute("aria-controls");
      const panel = controlsId ? document.getElementById(controlsId) : null;
      const firstItem = panel?.querySelector<HTMLElement>(
        '[role="menuitem"]:not([disabled]):not([aria-disabled="true"]), [role="menuitemcheckbox"]:not([disabled]):not([aria-disabled="true"]), [role="menuitemradio"]:not([disabled]):not([aria-disabled="true"])',
      );
      firstItem?.focus();
    }, 20);
  }, [menus]);

  const handleMenubarKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      // Switch between menus while inside an open root menu panel
      if (openMenuId !== null && target.closest('[role="menu"]')) {
        const isSubmenuTrigger = target.getAttribute("aria-haspopup") === "menu";
        if (event.key === "ArrowRight" && !isSubmenuTrigger) {
          event.preventDefault();
          event.stopPropagation();
          const curIdx = menus.findIndex((m) => m.id === openMenuId);
          const nextIdx = findNextEnabledIndex(curIdx === -1 ? 0 : curIdx, 1);
          openAndFocusFirstItem(nextIdx);
        } else if (event.key === "ArrowLeft") {
          const panel = target.closest('[role="menu"]');
          const isNestedSubmenu =
            panel &&
            Array.from(triggerRefs.current).every(
              (btn) => btn?.getAttribute("aria-controls") !== panel.id,
            );
          if (!isNestedSubmenu) {
            event.preventDefault();
            event.stopPropagation();
            const curIdx = menus.findIndex((m) => m.id === openMenuId);
            const prevIdx = findNextEnabledIndex(curIdx === -1 ? 0 : curIdx, -1);
            openAndFocusFirstItem(prevIdx);
          }
        }
      }
    },
    [findNextEnabledIndex, menus, openAndFocusFirstItem, openMenuId],
  );

  const handleTriggerKeyDown = useCallback(
    (idx: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
      const menu = menus[idx];
      if (!menu) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        const nextIdx = findNextEnabledIndex(idx, 1);
        setFocusedIndex(nextIdx);
        if (openMenuId !== null) {
          openAndFocusFirstItem(nextIdx);
        } else {
          triggerRefs.current[nextIdx]?.focus();
        }
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const prevIdx = findNextEnabledIndex(idx, -1);
        setFocusedIndex(prevIdx);
        if (openMenuId !== null) {
          openAndFocusFirstItem(prevIdx);
        } else {
          triggerRefs.current[prevIdx]?.focus();
        }
      } else if (event.key === "Home") {
        event.preventDefault();
        const firstIdx = enabledIndices[0];
        if (firstIdx !== undefined) {
          setFocusedIndex(firstIdx);
          triggerRefs.current[firstIdx]?.focus();
        }
      } else if (event.key === "End") {
        event.preventDefault();
        const lastIdx = enabledIndices[enabledIndices.length - 1];
        if (lastIdx !== undefined) {
          setFocusedIndex(lastIdx);
          triggerRefs.current[lastIdx]?.focus();
        }
      } else if (
        (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") &&
        menu.disabled
      ) {
        event.preventDefault();
      }
    },
    [enabledIndices, findNextEnabledIndex, menus, openAndFocusFirstItem, openMenuId],
  );

  return (
    <div
      role="menubar"
      aria-label={ariaLabel}
      aria-orientation="horizontal"
      onKeyDown={handleMenubarKeyDown}
      className={cn(
        "inline-flex flex-wrap items-center gap-0.5 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_88%,transparent)] p-1 backdrop-blur-md",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {menus.map((menu, idx) => {
        const isOpen = openMenuId === menu.id;
        const tabIndex =
          idx === focusedIndex || (focusedIndex >= menus.length && idx === 0) ? 0 : -1;

        return (
          <StarMenu
            key={`${baseId}-${menu.id}`}
            items={menu.items}
            open={isOpen}
            onOpenChange={(next) => {
              if (menu.disabled) return;
              if (next) {
                setFocusedIndex(idx);
                setOpenMenuId(menu.id);
              } else {
                setOpenMenuId((cur) => (cur === menu.id ? null : cur));
              }
            }}
            ariaLabel={menu.label}
            side="bottom"
            align="start"
            offset={6}
            contentClassName={contentClassName}
            trigger={
              <button
                ref={(node) => {
                  triggerRefs.current[idx] = node;
                }}
                type="button"
                role="menuitem"
                aria-disabled={menu.disabled || undefined}
                tabIndex={tabIndex}
                onFocus={() => setFocusedIndex(idx)}
                onMouseEnter={() => {
                  if (openMenuId !== null && openMenuId !== menu.id && !menu.disabled) {
                    setFocusedIndex(idx);
                    setOpenMenuId(menu.id);
                  }
                }}
                onKeyDown={(event) => handleTriggerKeyDown(idx, event)}
                onClick={(event) => {
                  if (menu.disabled) {
                    event.preventDefault();
                  }
                }}
                className={cn(
                  "inline-flex h-7 min-h-[24px] min-w-[24px] cursor-pointer items-center gap-1 rounded-[var(--star-radius-control)] px-2.5 text-[13px] font-medium whitespace-nowrap text-[var(--star-text-muted)] transition-colors outline-none select-none",
                  "hover:bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] hover:text-[var(--star-text)]",
                  isOpen &&
                    "bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)]",
                  menu.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                  "forced-colors:text-[CanvasText]",
                )}
              >
                <span>{menu.label}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-3 w-3 opacity-65 transition-transform duration-150",
                    isOpen && "rotate-180",
                  )}
                />
              </button>
            }
          />
        );
      })}
    </div>
  );
}
