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
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  mergeRefs,
  OrbitalLayer,
  useOrbitalFloating,
  type OrbitalAlign,
  type OrbitalSide,
} from "@/lib/orbital-floating";
import { useStarMotion } from "./star-provider";

export interface StarMenuItemEntry {
  type: "item";
  id: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface StarMenuCheckboxEntry {
  type: "checkbox";
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  icon?: React.ReactNode;
  shortcut?: string;
  disabled?: boolean;
}

export interface StarMenuRadioGroupEntry {
  type: "radio-group";
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
}

export interface StarMenuSubmenuEntry {
  type: "submenu";
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  items: StarMenuEntry[];
}

export type StarMenuEntry =
  | StarMenuItemEntry
  | StarMenuCheckboxEntry
  | StarMenuRadioGroupEntry
  | { type: "separator" }
  | { type: "label"; label: string }
  | StarMenuSubmenuEntry;

export interface StarMenuProps {
  trigger: React.ReactElement;
  items: StarMenuEntry[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: OrbitalSide;
  align?: OrbitalAlign;
  offset?: number;
  ariaLabel?: string;
  className?: string;
  contentClassName?: string;
}

type TriggerProps = {
  ref?: React.Ref<HTMLElement>;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLElement>) => void;
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
  "aria-haspopup"?: React.AriaAttributes["aria-haspopup"];
};

interface MenuTreeContextValue {
  closeAll: (options?: { restoreFocus?: boolean }) => void;
  registerPanel: (node: HTMLElement) => () => void;
}

const MenuTreeContext = createContext<MenuTreeContextValue | null>(null);

const INITIAL_OFFSETS: Record<OrbitalSide, { x: number; y: number }> = {
  bottom: { x: 0, y: -5 },
  top: { x: 0, y: 5 },
  right: { x: -5, y: 0 },
  left: { x: 5, y: 0 },
};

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

interface MenuPanelProps {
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

function StarMenuPanel({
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
}: MenuPanelProps) {
  const { isReduced } = useStarMotion();
  const tree = useContext(MenuTreeContext);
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
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      if (typeaheadRef.current.timer !== null) {
        window.clearTimeout(typeaheadRef.current.timer);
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
      // Ignore events bubbled from a nested submenu portal/panel if any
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
        "relative min-w-[208px] rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_95%,black_5%)] p-[calc(0.375rem*var(--star-density-scale))] text-sm text-[var(--star-text)] shadow-[0_20px_54px_-16px_rgba(0,0,0,0.84),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_12%,transparent)] backdrop-blur-xl outline-none",
        contentClassName,
      )}
    >
      {/* Top spectral hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_55%,transparent)] to-transparent"
      />

      <div className="relative z-10 flex flex-col gap-0.5">
        {items.map((entry, idx) => {
          if (entry.type === "separator") {
            return (
              <hr
                key={`sep-${idx}`}
                aria-hidden="true"
                className="my-[calc(0.25rem*var(--star-density-scale))] border-0 border-t border-[var(--star-border)]"
              />
            );
          }

          if (entry.type === "label") {
            return (
              <div
                key={`label-${idx}-${entry.label}`}
                role="presentation"
                className="px-[calc(0.625rem*var(--star-density-scale))] py-[calc(0.375rem*var(--star-density-scale))] text-[11px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase select-none"
              >
                {entry.label}
              </div>
            );
          }

          if (entry.type === "item") {
            const commonClass = cn(
              "flex w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-[calc(0.625rem*var(--star-density-scale))] py-[calc(0.5rem*var(--star-density-scale))] text-left text-[13px] transition-colors duration-120 outline-none select-none",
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
                  "flex w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-[calc(0.625rem*var(--star-density-scale))] py-[calc(0.5rem*var(--star-density-scale))] text-left text-[13px] text-[var(--star-text)] transition-colors duration-120 outline-none select-none",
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
              <div key={entry.id} role="group" aria-labelledby={groupLabelId} className="flex flex-col gap-0.5">
                <div
                  id={groupLabelId}
                  className="px-[calc(0.625rem*var(--star-density-scale))] py-[calc(0.25rem*var(--star-density-scale))] text-[11px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase select-none"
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
                        "flex w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-[calc(0.625rem*var(--star-density-scale))] py-[calc(0.5rem*var(--star-density-scale))] text-left text-[13px] text-[var(--star-text)] transition-colors duration-120 outline-none select-none",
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
                              ? "scale-100 bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)]"
                              : "scale-75 border border-[var(--star-border-strong)] bg-transparent",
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

          // entry.type === "submenu"
          const isSubOpen = openSubId === entry.id;
          return (
            <StarSubmenuItem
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

interface SubmenuItemProps {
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

function StarSubmenuItem({
  entry,
  open,
  initialFocusEdge,
  onInitialFocusHandled,
  onRequestOpen,
  onRequestClose,
  onHoverEnter,
  onHoverCancel,
  contentClassName,
}: SubmenuItemProps) {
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
        const btn = triggerRef.current;
        if (btn && typeof btn.focus === "function") {
          btn.focus();
        }
      }
    },
    [onRequestClose],
  );

  const floating = useOrbitalFloating({
    open,
    onOpenChange: (next) => {
      if (!next) {
        onRequestClose();
      }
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
          "flex w-full cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-[calc(0.625rem*var(--star-density-scale))] py-[calc(0.5rem*var(--star-density-scale))] text-left text-[13px] text-[var(--star-text)] transition-colors duration-120 outline-none select-none",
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
            <StarMenuPanel
              key={`submenu-${entry.id}`}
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

export function StarMenu({
  trigger,
  items,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  side = "bottom",
  align = "start",
  offset = 6,
  ariaLabel,
  className,
  contentClassName,
}: StarMenuProps) {
  const menuId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const [present, setPresent] = useState(isOpen);
  const [initialFocusEdge, setInitialFocusEdge] = useState<"first" | "last" | null>(null);
  const panelsRef = useRef<Set<HTMLElement>>(new Set());

  useEffect(() => {
    if (isOpen) setPresent(true);
  }, [isOpen]);

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const floating = useOrbitalFloating({
    open: isOpen,
    onOpenChange: (next) => {
      if (!next) {
        setInitialFocusEdge(null);
      }
      setOpen(next);
    },
    placement: side,
    align,
    offset,
    flip: true,
    // Handled across the full menu tree (root + open submenu panels) below
    closeOnOutsideClick: false,
    closeOnEscape: true,
    restoreFocus: true,
  });

  const closeAll = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      setInitialFocusEdge(null);
      setOpen(false);
      if (options?.restoreFocus) {
        const anchor = floating.anchorRef.current;
        if (anchor && typeof anchor.focus === "function") {
          anchor.focus();
        }
      }
    },
    [floating.anchorRef, setOpen],
  );

  const registerPanel = useCallback((node: HTMLElement) => {
    panelsRef.current.add(node);
    return () => {
      panelsRef.current.delete(node);
    };
  }, []);

  // Tree-aware outside pointerdown dismissal (keeps root open when clicking submenu items)
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const path = typeof event.composedPath === "function" ? event.composedPath() : [];
      const anchor = floating.anchorRef.current;

      const insideAnchor =
        anchor != null && (path.includes(anchor) || (target != null && anchor.contains(target)));
      if (insideAnchor) return;

      for (const panel of panelsRef.current) {
        if (path.includes(panel) || (target != null && panel.contains(target))) {
          return;
        }
      }

      closeAll({ restoreFocus: false });
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [closeAll, floating.anchorRef, isOpen]);

  const treeValue = useMemo<MenuTreeContextValue>(
    () => ({ closeAll, registerPanel }),
    [closeAll, registerPanel],
  );

  const triggerEl = trigger as React.ReactElement<TriggerProps>;
  const triggerProps = triggerEl.props ?? {};
  const existingRef = triggerProps.ref;

  const clonedTrigger = React.cloneElement(triggerEl, {
    ref: mergeRefs<HTMLElement>(existingRef, floating.setAnchorRef),
    "aria-haspopup": "menu",
    "aria-expanded": isOpen,
    "aria-controls": isOpen ? menuId : triggerProps["aria-controls"],
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      triggerProps.onKeyDown?.(event);
      if (event.defaultPrevented) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (isOpen) {
          const rootPanel = document.getElementById(menuId);
          focusEdgeItem(rootPanel, "first");
        } else {
          setInitialFocusEdge("first");
          setOpen(true);
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (isOpen) {
          const rootPanel = document.getElementById(menuId);
          focusEdgeItem(rootPanel, "last");
        } else {
          setInitialFocusEdge("last");
          setOpen(true);
        }
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (isOpen) {
          closeAll({ restoreFocus: true });
        } else {
          setInitialFocusEdge("first");
          setOpen(true);
        }
      }
    },
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      triggerProps.onClick?.(event);
      if (event.defaultPrevented) return;
      if (isOpen) {
        closeAll({ restoreFocus: false });
      } else {
        // Pointer click keeps focus on trigger; keyboard ArrowDown then enters menu
        setInitialFocusEdge(null);
        setOpen(true);
      }
    },
  });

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
    <MenuTreeContext.Provider value={treeValue}>
      {clonedTrigger}
      <OrbitalLayer
        open={isOpen || present}
        floatingRef={floating.setFloatingRef}
        resolvedSide={floating.resolvedSide}
        style={floating.floatingStyle}
        dataState={isOpen ? "open" : "closed"}
        className={className}
      >
        <AnimatePresence
          onExitComplete={() => {
            if (!isOpen) setPresent(false);
          }}
        >
          {isOpen ? (
            <StarMenuPanel
              key="star-menu-root"
              id={menuId}
              items={items}
              ariaLabel={ariaLabel}
              isRoot={true}
              open={isOpen}
              initialFocusEdge={initialFocusEdge}
              onInitialFocusHandled={handleInitialFocusHandled}
              onCloseLevel={handleCloseRoot}
              resolvedSide={floating.resolvedSide}
              contentClassName={contentClassName}
            />
          ) : null}
        </AnimatePresence>
      </OrbitalLayer>
    </MenuTreeContext.Provider>
  );
}
