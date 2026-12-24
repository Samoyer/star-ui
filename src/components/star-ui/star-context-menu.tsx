import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  mergeRefs,
  OrbitalLayer,
  useOrbitalFloating,
  type OrbitalSide,
} from "@/lib/orbital-floating";
import { useStarMotion } from "./star-provider";
import type { StarMenuEntry, StarMenuSubmenuEntry } from "./star-menu";

export interface StarContextMenuProps {
  items: StarMenuEntry[];
  children: React.ReactNode;
  ariaLabel?: string;
  showTriggerButton?: boolean;
  triggerLabel?: string;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  onOpenChange?: (open: boolean) => void;
}

interface ContextMenuTreeValue {
  closeAll: (options?: { restoreFocus?: boolean }) => void;
  registerPanel: (node: HTMLElement) => () => void;
}

const ContextMenuTreeContext = createContext<ContextMenuTreeValue | null>(null);

const INITIAL_OFFSETS: Record<OrbitalSide, { x: number; y: number }> = {
  bottom: { x: 0, y: -5 },
  top: { x: 0, y: 5 },
  right: { x: -5, y: 0 },
  left: { x: 5, y: 0 },
};

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function getEnabledMenuItems(panel: HTMLElement | null): HTMLElement[] {
  if (!panel) return [];
  const candidates = panel.querySelectorAll<HTMLElement>(
    '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
  );
  return Array.from(candidates).filter((el) => {
    if (el.closest('[role="menu"]') !== panel) return false;
    if (el.hasAttribute("disabled")) return false;
    if (el.getAttribute("aria-disabled") === "true") return false;
    return true;
  });
}

function focusEdgeItem(panel: HTMLElement | null, edge: "first" | "last") {
  const enabled = getEnabledMenuItems(panel);
  if (enabled.length === 0) return;
  const target = edge === "first" ? enabled[0] : enabled[enabled.length - 1];
  target.focus();
}

function isPrintableKey(event: React.KeyboardEvent): boolean {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

interface ContextMenuPanelProps {
  id: string;
  items: StarMenuEntry[];
  ariaLabel?: string;
  ariaLabelledBy?: string;
  isRoot: boolean;
  open: boolean;
  initialFocusEdge: "first" | "last" | null;
  onInitialFocusHandled: () => void;
  onCloseLevel: (options?: { restoreFocus?: boolean }) => void;
  resolvedSide: OrbitalSide;
  contentClassName?: string;
}

function ContextMenuPanel({
  id,
  items,
  ariaLabel,
  ariaLabelledBy,
  isRoot,
  open,
  initialFocusEdge,
  onInitialFocusHandled,
  onCloseLevel,
  resolvedSide,
  contentClassName,
}: ContextMenuPanelProps) {
  const { isReduced, isVivid } = useStarMotion();
  const tree = useContext(ContextMenuTreeContext);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [openSubId, setOpenSubId] = useState<string | null>(null);
  const [subFocusEdge, setSubFocusEdge] = useState<"first" | "last" | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const typeaheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: "",
    timer: null,
  });

  useEffect(() => {
    const node = panelRef.current;
    if (!open || !node || !tree) return;
    return tree.registerPanel(node);
  }, [open, tree]);

  useEffect(() => {
    if (!open) {
      setOpenSubId(null);
      setSubFocusEdge(null);
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      return;
    }
    if (initialFocusEdge && panelRef.current) {
      focusEdgeItem(panelRef.current, initialFocusEdge);
      onInitialFocusHandled();
    }
  }, [open, initialFocusEdge, onInitialFocusHandled]);

  useEffect(() => {
    const typeahead = typeaheadRef.current;
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      if (typeahead.timer !== null) {
        window.clearTimeout(typeahead.timer);
      }
    };
  }, []);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const scheduleSubmenuHoverOpen = useCallback(
    (submenuId: string) => {
      clearHoverTimer();
      hoverTimerRef.current = window.setTimeout(() => {
        setSubFocusEdge(null);
        setOpenSubId(submenuId);
      }, 120);
    },
    [clearHoverTimer],
  );

  const scheduleSubmenuHoverClose = useCallback(() => {
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      setOpenSubId(null);
      setSubFocusEdge(null);
    }, 120);
  }, [clearHoverTimer]);

  const handlePanelKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[role="menu"]') !== panel) return;

      const enabled = getEnabledMenuItems(panel);
      const activeIndex = enabled.indexOf(document.activeElement as HTMLElement);

      switch (event.key) {
        case "ArrowDown": {
          event.preventDefault();
          event.stopPropagation();
          if (enabled.length === 0) return;
          const next = activeIndex === -1 ? 0 : (activeIndex + 1) % enabled.length;
          enabled[next].focus();
          return;
        }
        case "ArrowUp": {
          event.preventDefault();
          event.stopPropagation();
          if (enabled.length === 0) return;
          const prev =
            activeIndex === -1
              ? enabled.length - 1
              : (activeIndex - 1 + enabled.length) % enabled.length;
          enabled[prev].focus();
          return;
        }
        case "Home": {
          event.preventDefault();
          event.stopPropagation();
          enabled[0]?.focus();
          return;
        }
        case "End": {
          event.preventDefault();
          event.stopPropagation();
          enabled[enabled.length - 1]?.focus();
          return;
        }
        case "ArrowLeft": {
          if (!isRoot) {
            event.preventDefault();
            event.stopPropagation();
            onCloseLevel({ restoreFocus: true });
          }
          return;
        }
        case "Escape": {
          event.preventDefault();
          event.stopPropagation();
          onCloseLevel({ restoreFocus: true });
          return;
        }
        case "Tab": {
          tree?.closeAll({ restoreFocus: false });
          return;
        }
        default: {
          if (!isPrintableKey(event) || event.key === " " || enabled.length === 0) return;
          const state = typeaheadRef.current;
          if (state.timer !== null) {
            window.clearTimeout(state.timer);
          }
          state.buffer += event.key.toLowerCase();
          state.timer = window.setTimeout(() => {
            state.buffer = "";
            state.timer = null;
          }, 500);

          const query = state.buffer;
          const isRepeatedSingleChar =
            query.length > 1 && query.split("").every((ch) => ch === query[0]);
          const matchQuery = isRepeatedSingleChar ? query[0] : query;
          const startIdx =
            activeIndex === -1
              ? 0
              : isRepeatedSingleChar || query.length === 1
                ? (activeIndex + 1) % enabled.length
                : activeIndex;

          for (let offset = 0; offset < enabled.length; offset++) {
            const idx = (startIdx + offset) % enabled.length;
            const candidate = enabled[idx];
            const label = (candidate.dataset.menuLabel ?? candidate.textContent ?? "")
              .trim()
              .toLowerCase();
            if (label.startsWith(matchQuery)) {
              event.preventDefault();
              candidate.focus();
              return;
            }
          }
        }
      }
    },
    [isRoot, onCloseLevel, tree],
  );

  const shift = INITIAL_OFFSETS[resolvedSide];
  const groupBaseId = useId();

  return (
    <motion.div
      ref={panelRef}
      id={id}
      role="menu"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : ariaLabelledBy}
      tabIndex={-1}
      data-side={resolvedSide}
      onKeyDown={handlePanelKeyDown}
      initial={
        isReduced ? { opacity: 0 } : { opacity: 0, x: shift.x, y: shift.y, scale: 0.96 }
      }
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={
        isReduced
          ? { opacity: 0 }
          : { opacity: 0, x: shift.x * 0.6, y: shift.y * 0.6, scale: 0.97 }
      }
      transition={{ duration: isReduced ? 0.1 : 0.16, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative min-w-[208px] rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_95%,black_5%)] p-1.5 text-sm text-[var(--star-text)] shadow-[0_20px_54px_-16px_rgba(0,0,0,0.84),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_12%,transparent)] backdrop-blur-xl outline-none",
        isVivid &&
          "shadow-[0_22px_60px_-14px_rgba(0,0,0,0.88),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_26%,transparent),0_0_32px_-12px_color-mix(in_oklab,var(--star-accent)_34%,transparent)]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:shadow-none",
        contentClassName,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_55%,transparent)] to-transparent forced-colors:hidden",
          isVivid && "via-[var(--star-accent)]",
        )}
      />

      <div className="relative z-10 flex flex-col gap-0.5">
        {items.map((entry, idx) => {
          if (entry.type === "separator") {
            return (
              <hr
                key={`sep-${idx}`}
                aria-hidden="true"
                className="my-1 border-0 border-t border-[var(--star-border)] forced-colors:border-[CanvasText]"
              />
            );
          }

          if (entry.type === "label") {
            return (
              <div
                key={`label-${idx}-${entry.label}`}
                role="presentation"
                className="px-2.5 py-1.5 text-[11px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase select-none"
              >
                {entry.label}
              </div>
            );
          }

          if (entry.type === "item") {
            const commonClass = cn(
              "flex min-h-[32px] w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-2.5 py-1.5 text-left text-[13px] transition-colors duration-120 outline-none select-none",
              entry.danger
                ? "text-[var(--star-danger)] hover:bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)] focus-visible:bg-[color-mix(in_oklab,var(--star-danger)_16%,transparent)] focus-visible:text-[var(--star-text)]"
                : "text-[var(--star-text)] hover:bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] focus-visible:bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)]",
              entry.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
            );

            const content = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex h-4 w-4 shrink-0 items-center justify-center",
                    entry.danger ? "text-[var(--star-danger)]" : "text-[var(--star-text-muted)]",
                  )}
                >
                  {entry.icon}
                </span>
                <span className="truncate">{entry.label}</span>
                {entry.shortcut ? (
                  <span
                    aria-hidden="true"
                    className="ml-auto pl-4 font-star-mono text-[11px] text-[var(--star-text-faint)]"
                  >
                    {entry.shortcut}
                  </span>
                ) : null}
              </>
            );

            const handleActivate = (event: React.MouseEvent<HTMLElement>) => {
              if (entry.disabled) {
                event.preventDefault();
                return;
              }
              tree?.closeAll({ restoreFocus: true });
              entry.onSelect?.();
            };

            if (entry.href) {
              return (
                <a
                  key={entry.id}
                  href={entry.disabled ? undefined : entry.href}
                  role="menuitem"
                  tabIndex={-1}
                  aria-disabled={entry.disabled || undefined}
                  data-menu-label={entry.label}
                  className={commonClass}
                  onMouseEnter={scheduleSubmenuHoverClose}
                  onClick={handleActivate}
                  onKeyDown={(event) => {
                    if (event.key === " " && !entry.disabled) {
                      event.preventDefault();
                      event.currentTarget.click();
                    }
                  }}
                >
                  {content}
                </a>
              );
            }

            return (
              <button
                key={entry.id}
                type="button"
                role="menuitem"
                tabIndex={-1}
                disabled={entry.disabled}
                data-menu-label={entry.label}
                className={commonClass}
                onMouseEnter={scheduleSubmenuHoverClose}
                onClick={handleActivate}
                onKeyDown={(event) => {
                  if ((event.key === "Enter" || event.key === " ") && !entry.disabled) {
                    event.preventDefault();
                    event.stopPropagation();
                    tree?.closeAll({ restoreFocus: true });
                    entry.onSelect?.();
                  }
                }}
              >
                {content}
              </button>
            );
          }

          if (entry.type === "checkbox") {
            return (
              <button
                key={entry.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={entry.checked}
                tabIndex={-1}
                disabled={entry.disabled}
                data-menu-label={entry.label}
                className={cn(
                  "flex min-h-[32px] w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-2.5 py-1.5 text-left text-[13px] text-[var(--star-text)] transition-colors duration-120 outline-none select-none",
                  "hover:bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] focus-visible:bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)]",
                  entry.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
                )}
                onMouseEnter={scheduleSubmenuHoverClose}
                onClick={() => {
                  if (entry.disabled) return;
                  entry.onCheckedChange(!entry.checked);
                }}
                onKeyDown={(event) => {
                  if (entry.disabled) return;
                  if (event.key === " ") {
                    event.preventDefault();
                    event.stopPropagation();
                    entry.onCheckedChange(!entry.checked);
                  } else if (event.key === "Enter") {
                    event.preventDefault();
                    event.stopPropagation();
                    entry.onCheckedChange(!entry.checked);
                    tree?.closeAll({ restoreFocus: true });
                  }
                }}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                    entry.checked
                      ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)] text-[var(--star-accent)]"
                      : entry.icon
                        ? "border-transparent bg-transparent text-[var(--star-text-muted)]"
                        : "border-[var(--star-border-strong)] bg-transparent text-transparent",
                  )}
                >
                  {entry.checked ? (
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  ) : (
                    entry.icon ?? <Check className="h-3 w-3" strokeWidth={2.5} />
                  )}
                </span>
                <span className="truncate">{entry.label}</span>
                {entry.shortcut ? (
                  <span
                    aria-hidden="true"
                    className="ml-auto pl-4 font-star-mono text-[11px] text-[var(--star-text-faint)]"
                  >
                    {entry.shortcut}
                  </span>
                ) : null}
              </button>
            );
          }

          if (entry.type === "radio-group") {
            const groupLabelId = `${groupBaseId}-rg-${entry.id}`;
            return (
              <div
                key={entry.id}
                role="group"
                aria-labelledby={groupLabelId}
                className="flex flex-col gap-0.5"
              >
                <div
                  id={groupLabelId}
                  className="px-2.5 py-1 text-[11px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase select-none"
                >
                  {entry.label}
                </div>
                {entry.options.map((opt) => {
                  const selected = opt.value === entry.value;
                  return (
                    <button
                      key={`${entry.id}-${opt.value}`}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      tabIndex={-1}
                      disabled={opt.disabled}
                      data-menu-label={opt.label}
                      className={cn(
                        "flex min-h-[32px] w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-2.5 py-1.5 text-left text-[13px] text-[var(--star-text)] transition-colors duration-120 outline-none select-none",
                        "hover:bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] focus-visible:bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)]",
                        opt.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
                      )}
                      onMouseEnter={scheduleSubmenuHoverClose}
                      onClick={() => {
                        if (opt.disabled) return;
                        entry.onValueChange(opt.value);
                        tree?.closeAll({ restoreFocus: true });
                      }}
                      onKeyDown={(event) => {
                        if (opt.disabled) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          entry.onValueChange(opt.value);
                          tree?.closeAll({ restoreFocus: true });
                        }
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
                      >
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full transition-all",
                            selected
                              ? "scale-100 bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)] forced-colors:bg-[Highlight]"
                              : "scale-75 border border-[var(--star-border-strong)] bg-transparent forced-colors:border-[CanvasText]",
                          )}
                        />
                      </span>
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            );
          }

          const isSubOpen = openSubId === entry.id;
          return (
            <ContextSubmenuItem
              key={entry.id}
              entry={entry}
              open={isSubOpen}
              initialFocusEdge={isSubOpen ? subFocusEdge : null}
              onInitialFocusHandled={() => setSubFocusEdge(null)}
              onRequestOpen={(edge) => {
                clearHoverTimer();
                setSubFocusEdge(edge);
                setOpenSubId(entry.id);
              }}
              onRequestClose={() => {
                clearHoverTimer();
                setSubFocusEdge(null);
                setOpenSubId(null);
              }}
              onHoverEnter={() => {
                if (!entry.disabled) {
                  scheduleSubmenuHoverOpen(entry.id);
                }
              }}
              onHoverCancel={clearHoverTimer}
              contentClassName={contentClassName}
            />
          );
        })}
      </div>
    </motion.div>
  );
}

interface ContextSubmenuItemProps {
  entry: StarMenuSubmenuEntry;
  open: boolean;
  initialFocusEdge: "first" | "last" | null;
  onInitialFocusHandled: () => void;
  onRequestOpen: (edge: "first" | "last" | null) => void;
  onRequestClose: () => void;
  onHoverEnter: () => void;
  onHoverCancel: () => void;
  contentClassName?: string;
}

function ContextSubmenuItem({
  entry,
  open,
  initialFocusEdge,
  onInitialFocusHandled,
  onRequestOpen,
  onRequestClose,
  onHoverEnter,
  onHoverCancel,
  contentClassName,
}: ContextSubmenuItemProps) {
  const triggerId = useId();
  const subMenuId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [present, setPresent] = useState(open);

  useEffect(() => {
    if (open) setPresent(true);
  }, [open]);

  const closeLevel = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      onRequestClose();
      if (options?.restoreFocus !== false) {
        triggerRef.current?.focus();
      }
    },
    [onRequestClose],
  );

  const floating = useOrbitalFloating({
    open,
    onOpenChange: (next) => {
      if (!next) onRequestClose();
    },
    placement: "right",
    align: "start",
    offset: 4,
    flip: true,
    closeOnOutsideClick: false,
    closeOnEscape: true,
    restoreFocus: true,
  });

  const combinedRef = useMemo(
    () => mergeRefs<HTMLButtonElement>(triggerRef, floating.setAnchorRef),
    [floating.setAnchorRef],
  );

  return (
    <>
      <button
        ref={combinedRef}
        id={triggerId}
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? subMenuId : undefined}
        tabIndex={-1}
        disabled={entry.disabled}
        data-menu-label={entry.label}
        onMouseEnter={onHoverEnter}
        onClick={() => {
          if (entry.disabled) return;
          if (open) {
            onRequestClose();
          } else {
            onRequestOpen("first");
          }
        }}
        onKeyDown={(event) => {
          if (entry.disabled) return;
          if (event.key === "ArrowRight" || event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            onRequestOpen("first");
          }
        }}
        className={cn(
          "flex min-h-[32px] w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-2.5 py-1.5 text-left text-[13px] text-[var(--star-text)] transition-colors duration-120 outline-none select-none",
          "hover:bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] focus-visible:bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)]",
          open && "bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)]",
          entry.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
        )}
      >
        <span
          aria-hidden="true"
          className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-[var(--star-text-muted)]"
        >
          {entry.icon}
        </span>
        <span className="truncate">{entry.label}</span>
        <ChevronRight
          aria-hidden="true"
          className="ml-auto h-3.5 w-3.5 shrink-0 text-[var(--star-text-faint)]"
        />
      </button>

      <OrbitalLayer
        open={open || present}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={floating.floatingStyle}
        dataState={open ? "open" : "closed"}
        onMouseEnter={onHoverCancel}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!open) setPresent(false);
          }}
        >
          {open ? (
            <ContextMenuPanel
              key={`ctx-sub-${entry.id}`}
              id={subMenuId}
              items={entry.items}
              ariaLabelledBy={triggerId}
              isRoot={false}
              open={open}
              initialFocusEdge={initialFocusEdge}
              onInitialFocusHandled={onInitialFocusHandled}
              onCloseLevel={closeLevel}
              resolvedSide={floating.resolvedSide}
              contentClassName={contentClassName}
            />
          ) : null}
        </AnimatePresence>
      </OrbitalLayer>
    </>
  );
}

export function StarContextMenu({
  items,
  children,
  ariaLabel = "上下文菜单",
  showTriggerButton = false,
  triggerLabel = "更多操作",
  disabled = false,
  className,
  contentClassName,
  onOpenChange,
}: StarContextMenuProps) {
  const menuId = useId();
  const [open, setOpenState] = useState(false);
  const [present, setPresent] = useState(false);
  const [point, setPoint] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialFocusEdge, setInitialFocusEdge] = useState<"first" | "last" | null>(null);

  const virtualAnchorRef = useRef<HTMLSpanElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const panelsRef = useRef<Set<HTMLElement>>(new Set());

  const setOpen = useCallback(
    (next: boolean) => {
      setOpenState(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  useEffect(() => {
    if (open) setPresent(true);
  }, [open]);

  const restoreFocusTarget = useCallback(() => {
    const target = prevFocusRef.current;
    if (target && typeof target.focus === "function" && target.isConnected) {
      target.focus();
    }
  }, []);

  const floating = useOrbitalFloating({
    open,
    onOpenChange: (next) => {
      if (!next) {
        // closeOnOutsideClick is false, so floating.onOpenChange(false) is
        // triggered exclusively by the LIFO Escape stack in useOrbitalFloating.
        setInitialFocusEdge(null);
        setOpen(false);
        restoreFocusTarget();
        return;
      }
      setOpen(true);
    },
    placement: "bottom",
    align: "start",
    offset: 2,
    margin: 8,
    flip: true,
    closeOnOutsideClick: false,
    closeOnEscape: true,
    restoreFocus: false,
  });

  // Always point floating anchor at the zero-size fixed virtual anchor
  useIsomorphicLayoutEffect(() => {
    if (virtualAnchorRef.current) {
      floating.setAnchorRef(virtualAnchorRef.current);
    }
  }, [floating.setAnchorRef]);

  useIsomorphicLayoutEffect(() => {
    if (open) {
      floating.updatePosition();
    }
  }, [open, point.x, point.y, floating.updatePosition]);

  const closeAll = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      setInitialFocusEdge(null);
      setOpen(false);
      if (options?.restoreFocus) {
        restoreFocusTarget();
      }
    },
    [restoreFocusTarget, setOpen],
  );

  const registerPanel = useCallback((node: HTMLElement) => {
    panelsRef.current.add(node);
    return () => {
      panelsRef.current.delete(node);
    };
  }, []);

  // Tree-aware outside pointerdown dismissal
  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const path = typeof event.composedPath === "function" ? event.composedPath() : [];
      const btn = triggerBtnRef.current;
      if (btn && (path.includes(btn) || (target != null && btn.contains(target)))) {
        return;
      }
      for (const panel of panelsRef.current) {
        if (path.includes(panel) || (target != null && panel.contains(target))) {
          return;
        }
      }
      closeAll({ restoreFocus: false });
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [closeAll, open]);

  const openAt = useCallback(
    (x: number, y: number, edge: "first" | "last" | null, focusReturnEl: HTMLElement | null) => {
      if (disabled) return;
      prevFocusRef.current = focusReturnEl;
      setPoint({ x, y });
      setInitialFocusEdge(edge);
      setOpen(true);
    },
    [disabled, setOpen],
  );

  const handleContextMenu = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (disabled) return;
      event.preventDefault();
      const active =
        document.activeElement instanceof HTMLElement ? document.activeElement : event.currentTarget;
      openAt(event.clientX, event.clientY, "first", active);
    },
    [disabled, openAt],
  );

  const handleWrapperKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
        event.preventDefault();
        const target =
          event.target instanceof HTMLElement ? event.target : event.currentTarget;
        const rect = target.getBoundingClientRect();
        openAt(
          rect.left + Math.min(rect.width / 2, 120),
          rect.top + Math.min(rect.height / 2, 60),
          "first",
          target,
        );
      }
    },
    [disabled, openAt],
  );

  const openFromTrigger = useCallback(
    (edge: "first" | "last" | null) => {
      const btn = triggerBtnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      openAt(rect.left, rect.bottom + 4, edge, btn);
    },
    [openAt],
  );

  const treeValue = useMemo<ContextMenuTreeValue>(
    () => ({ closeAll, registerPanel }),
    [closeAll, registerPanel],
  );

  const handleInitialFocusHandled = useCallback(() => {
    setInitialFocusEdge(null);
  }, []);

  const handleCloseRoot = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      closeAll(options);
    },
    [closeAll],
  );

  return (
    <ContextMenuTreeContext.Provider value={treeValue}>
      <div
        className={cn("relative", className)}
        onContextMenu={handleContextMenu}
        onKeyDown={handleWrapperKeyDown}
      >
        {children}

        {showTriggerButton ? (
          <button
            ref={triggerBtnRef}
            type="button"
            disabled={disabled}
            aria-label={triggerLabel}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            onClick={(event) => {
              event.stopPropagation();
              if (open) {
                closeAll({ restoreFocus: false });
              } else {
                openFromTrigger("first");
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.stopPropagation();
                openFromTrigger("first");
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                event.stopPropagation();
                openFromTrigger("last");
              }
            }}
            className={cn(
              "inline-flex h-7 w-7 min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_84%,transparent)] text-[var(--star-text-muted)] backdrop-blur-md transition-colors",
              "absolute top-2 right-2 z-10",
              "hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
              "disabled:cursor-not-allowed disabled:opacity-45",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            )}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Zero-size fixed virtual anchor tracking right-click / trigger coordinates */}
      <span
        ref={virtualAnchorRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          left: `${point.x}px`,
          top: `${point.y}px`,
          width: 0,
          height: 0,
          pointerEvents: "none",
          visibility: "hidden",
        }}
      />

      <OrbitalLayer
        open={open || present}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={floating.floatingStyle}
        dataState={open ? "open" : "closed"}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!open) setPresent(false);
          }}
        >
          {open ? (
            <ContextMenuPanel
              key="star-context-menu-root"
              id={menuId}
              items={items}
              ariaLabel={ariaLabel}
              isRoot={true}
              open={open}
              initialFocusEdge={initialFocusEdge}
              onInitialFocusHandled={handleInitialFocusHandled}
              onCloseLevel={handleCloseRoot}
              resolvedSide={floating.resolvedSide}
              contentClassName={contentClassName}
            />
          ) : null}
        </AnimatePresence>
      </OrbitalLayer>
    </ContextMenuTreeContext.Provider>
  );
}
