import React, { useState } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/cn";
import { AirlockDrawer } from "./airlock-drawer";
import { CoronaPopover } from "./corona-popover";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";
import { StarTooltip } from "./star-tooltip";

export interface BridgeNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  href?: string;
  badge?: React.ReactNode;
  disabled?: boolean;
  children?: BridgeNavItem[];
}

export interface BridgeNavGroup {
  id: string;
  title?: string;
  items: BridgeNavItem[];
}

export interface BridgeSidebarProps {
  groups: BridgeNavGroup[];
  activeId?: string;
  onSelect?: (item: BridgeNavItem) => void;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  collapsible?: boolean;
  ariaLabel?: string;
  surface?: StarSurfaceStyle;
  className?: string;
}

export interface StarNavMenuItem {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  description?: string;
  icon?: React.ReactNode;
  children?: StarNavMenuItem[];
}

export interface StarNavMenuProps {
  items: StarNavMenuItem[];
  ariaLabel?: string;
  className?: string;
}

interface SidebarNavContentProps {
  groups: BridgeNavGroup[];
  activeId?: string;
  collapsed: boolean;
  expandedIds: Set<string>;
  isReduced: boolean;
  onToggleExpand: (id: string) => void;
  onItemSelect: (item: BridgeNavItem) => void;
}

function SidebarNavContent({
  groups,
  activeId,
  collapsed,
  expandedIds,
  isReduced,
  onToggleExpand,
  onItemSelect,
}: SidebarNavContentProps) {
  const renderItem = (item: BridgeNavItem, depth = 0) => {
    const isActive = activeId === item.id;
    const hasChildren = Boolean(item.children && item.children.length > 0);
    const isExpanded = expandedIds.has(item.id);

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
      if (item.disabled) {
        event.preventDefault();
        return;
      }
      if (hasChildren && !item.href && !collapsed) {
        onToggleExpand(item.id);
      }
      onItemSelect(item);
    };

    const inner = (
      <>
        {isActive ? (
          <span
            aria-hidden="true"
            className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)] forced-colors:bg-[Highlight]"
          />
        ) : null}

        {item.icon ? (
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex h-4 w-4 shrink-0 items-center justify-center",
              isActive
                ? "text-[var(--star-accent)]"
                : "text-[var(--star-text-muted)] group-hover/navitem:text-[var(--star-text)]",
            )}
          >
            {item.icon}
          </span>
        ) : collapsed ? (
          <span
            aria-hidden="true"
            className="font-star-mono text-xs font-medium text-[var(--star-text-muted)]"
          >
            {item.label.slice(0, 1)}
          </span>
        ) : null}

        {!collapsed ? (
          <>
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
            {hasChildren ? (
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-[var(--star-text-muted)]",
                  !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
                  isExpanded && "rotate-180 text-[var(--star-accent)]",
                )}
              />
            ) : null}
          </>
        ) : null}
      </>
    );

    const sharedClasses = cn(
      "group/navitem relative flex w-full items-center rounded-[var(--star-radius-control)] py-[calc(0.5rem*var(--star-density-scale))] text-sm font-medium leading-5",
      collapsed
        ? "min-h-[calc(2.5rem*var(--star-density-scale))] justify-center px-0"
        : "gap-2.5 px-3",
      depth > 0 && !collapsed && "pl-8 text-[13px]",
      !isReduced && "transition-colors duration-150 ease-[var(--star-ease)]",
      "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--star-accent)]",
      item.disabled
        ? "cursor-not-allowed opacity-45 text-[var(--star-text-faint)]"
        : isActive
          ? "bg-[color-mix(in_oklab,var(--star-accent)_12%,var(--star-surface))] text-[var(--star-text)]"
          : "cursor-pointer text-[var(--star-text-muted)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]",
    );

    const element =
      item.href && !item.disabled ? (
        <a
          href={item.href}
          aria-current={isActive ? "page" : undefined}
          aria-label={collapsed ? item.label : undefined}
          onClick={handleClick}
          className={sharedClasses}
        >
          {inner}
        </a>
      ) : (
        <button
          type="button"
          disabled={item.disabled}
          aria-current={isActive ? "page" : undefined}
          aria-expanded={hasChildren && !collapsed ? isExpanded : undefined}
          aria-label={collapsed ? item.label : undefined}
          onClick={handleClick}
          className={sharedClasses}
        >
          {inner}
        </button>
      );

    return (
      <li key={item.id} className="flex flex-col gap-[calc(0.125rem*var(--star-density-scale))]">
        {collapsed ? (
          <StarTooltip content={item.label} side="right">
            {element}
          </StarTooltip>
        ) : (
          element
        )}

        {hasChildren && !collapsed && isExpanded ? (
          <ul className="flex flex-col gap-[calc(0.125rem*var(--star-density-scale))]">
            {item.children!.map((child) => renderItem(child, depth + 1))}
          </ul>
        ) : null}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-[calc(1rem*var(--star-density-scale))]">
      {groups.map((group, groupIdx) => (
        <div key={group.id} className="flex flex-col gap-[calc(0.25rem*var(--star-density-scale))]">
          {groupIdx > 0 && collapsed ? (
            <hr
              aria-hidden="true"
              className="mx-2 my-[calc(0.25rem*var(--star-density-scale))] border-0 border-t border-[var(--star-hairline)]"
            />
          ) : group.title && !collapsed ? (
            <p className="m-0 px-3 pb-[calc(0.25rem*var(--star-density-scale))] text-[11px] font-medium tracking-[0.06em] text-[var(--star-text-faint)] uppercase">
              {group.title}
            </p>
          ) : null}
          <ul className="m-0 flex list-none flex-col gap-[calc(0.125rem*var(--star-density-scale))] p-0">
            {group.items.map((item) => renderItem(item))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function BridgeSidebar({
  groups,
  activeId,
  onSelect,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  header,
  footer,
  mobileOpen = false,
  onMobileOpenChange,
  collapsible = true,
  ariaLabel = "主导航",
  surface,
  className,
}: BridgeSidebarProps) {
  const { isReduced } = useStarMotion();
  const isControlled = collapsed !== undefined;
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
  const isCollapsed = isControlled ? collapsed : internalCollapsed;

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    if (!isControlled) {
      setInternalCollapsed(next);
    }
    onCollapsedChange?.(next);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDesktopSelect = (item: BridgeNavItem) => {
    onSelect?.(item);
  };

  const handleMobileSelect = (item: BridgeNavItem) => {
    onSelect?.(item);
    onMobileOpenChange?.(false);
  };

  return (
    <>
      <aside
        data-collapsed={isCollapsed ? "true" : "false"}
        data-surface={surface}
        className={cn(
          "star-surface-panel relative flex h-full shrink-0 flex-col border-y-0! border-l-0!",
          isCollapsed ? "w-16" : "w-64",
          !isReduced &&
            "transition-[width,background-color,border-color,box-shadow]! duration-200 ease-[var(--star-ease)]",
          "forced-colors:border-[CanvasText]! forced-colors:bg-[Canvas]",
          className,
        )}
      >
        {/* Subtle vertical divider hairline so void mode maintains a clean rail edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-3 right-0 w-px bg-gradient-to-b from-transparent via-[var(--star-hairline-strong)] to-transparent forced-colors:hidden"
        />

        {header || collapsible ? (
          <div
            className={cn(
              "flex shrink-0 items-center border-b border-[var(--star-hairline)] py-[calc(0.75rem*var(--star-density-scale))]",
              isCollapsed ? "justify-center px-2" : "justify-between gap-2 px-3",
            )}
          >
            {header && !isCollapsed ? (
              <div className="min-w-0 flex-1">{header}</div>
            ) : null}
            {collapsible ? (
              <button
                type="button"
                aria-label={isCollapsed ? "展开侧边栏" : "折叠侧边栏"}
                aria-expanded={!isCollapsed}
                onClick={toggleCollapsed}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]"
              >
                {isCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
        ) : null}

        <nav
          aria-label={ariaLabel}
          className={cn(
            "flex-1 overflow-y-auto py-[calc(0.75rem*var(--star-density-scale))]",
            isCollapsed ? "px-2" : "px-2.5",
          )}
        >
          <SidebarNavContent
            groups={groups}
            activeId={activeId}
            collapsed={isCollapsed}
            expandedIds={expandedIds}
            isReduced={isReduced}
            onToggleExpand={toggleExpand}
            onItemSelect={handleDesktopSelect}
          />
        </nav>

        {footer ? (
          <div
            className={cn(
              "shrink-0 border-t border-[var(--star-hairline)] py-[calc(0.75rem*var(--star-density-scale))]",
              isCollapsed ? "px-2 text-center" : "px-3",
            )}
          >
            {footer}
          </div>
        ) : null}
      </aside>

      {/* Mobile drawer bridge reusing AirlockDrawer */}
      <AirlockDrawer
        open={mobileOpen}
        onOpenChange={(next) => onMobileOpenChange?.(next)}
        side="left"
        size="sm"
        title={ariaLabel}
      >
        <nav aria-label={ariaLabel}>
          <SidebarNavContent
            groups={groups}
            activeId={activeId}
            collapsed={false}
            expandedIds={expandedIds}
            isReduced={isReduced}
            onToggleExpand={toggleExpand}
            onItemSelect={handleMobileSelect}
          />
        </nav>
        {footer ? (
          <div className="mt-6 border-t border-[var(--star-hairline)] pt-4">{footer}</div>
        ) : null}
      </AirlockDrawer>
    </>
  );
}

function StarNavDropdown({ item }: { item: StarNavMenuItem }) {
  const [open, setOpen] = useState(false);
  const { isReduced } = useStarMotion();

  return (
    <CoronaPopover
      open={open}
      onOpenChange={setOpen}
      side="bottom"
      align="start"
      offset={8}
      role="region"
      ariaLabel={item.label}
      contentClassName="min-w-[220px] p-1.5"
      trigger={
        <button
          type="button"
          className={cn(
            "relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--star-radius-control)] px-3 text-sm font-medium whitespace-nowrap",
            "text-[var(--star-text-muted)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            (item.active || open) && "text-[var(--star-text)]",
          )}
        >
          {item.icon ? (
            <span aria-hidden="true" className="h-4 w-4 shrink-0">
              {item.icon}
            </span>
          ) : null}
          <span>{item.label}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 shrink-0 opacity-75",
              !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
              open && "rotate-180 text-[var(--star-accent)]",
            )}
          />
          {item.active ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)]"
            />
          ) : null}
        </button>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {item.children!.map((child) => {
          const itemInner = (
            <>
              {child.icon ? (
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center text-[var(--star-accent)]"
                >
                  {child.icon}
                </span>
              ) : null}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium leading-snug text-[var(--star-text)]">
                  {child.label}
                </span>
                {child.description ? (
                  <span className="text-xs leading-snug text-[var(--star-text-muted)]">
                    {child.description}
                  </span>
                ) : null}
              </span>
            </>
          );

          const linkClasses = cn(
            "flex w-full items-start gap-2.5 rounded-[var(--star-radius-control)] px-2.5 py-2 text-left no-underline",
            "hover:bg-[color-mix(in_oklab,var(--star-accent)_10%,transparent)]",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            child.active && "bg-[color-mix(in_oklab,var(--star-accent)_12%,var(--star-surface))]",
          );

          return (
            <li key={child.id}>
              {child.href ? (
                <a
                  href={child.href}
                  aria-current={child.active ? "page" : undefined}
                  onClick={() => {
                    child.onClick?.();
                    setOpen(false);
                  }}
                  className={linkClasses}
                >
                  {itemInner}
                </a>
              ) : (
                <button
                  type="button"
                  aria-current={child.active ? "page" : undefined}
                  onClick={() => {
                    child.onClick?.();
                    setOpen(false);
                  }}
                  className={cn(linkClasses, "cursor-pointer")}
                >
                  {itemInner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </CoronaPopover>
  );
}

export function StarNavMenu({
  items,
  ariaLabel = "主导航",
  className,
}: StarNavMenuProps) {
  return (
    <nav aria-label={ariaLabel} className={cn("flex items-center", className)}>
      <ul className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
        {items.map((item) => {
          const hasChildren = Boolean(item.children && item.children.length > 0);
          if (hasChildren) {
            return (
              <li key={item.id}>
                <StarNavDropdown item={item} />
              </li>
            );
          }

          const classes = cn(
            "relative inline-flex h-9 items-center gap-1.5 rounded-[var(--star-radius-control)] px-3 text-sm font-medium whitespace-nowrap no-underline",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            item.active
              ? "text-[var(--star-text)]"
              : "text-[var(--star-text-muted)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]",
          );

          const indicator = item.active ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)]"
            />
          ) : null;

          return (
            <li key={item.id}>
              {item.href ? (
                <a
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  onClick={item.onClick}
                  className={classes}
                >
                  {item.icon ? (
                    <span aria-hidden="true" className="h-4 w-4 shrink-0">
                      {item.icon}
                    </span>
                  ) : null}
                  <span>{item.label}</span>
                  {indicator}
                </a>
              ) : (
                <button
                  type="button"
                  aria-current={item.active ? "page" : undefined}
                  onClick={item.onClick}
                  className={cn(classes, "cursor-pointer")}
                >
                  {item.icon ? (
                    <span aria-hidden="true" className="h-4 w-4 shrink-0">
                      {item.icon}
                    </span>
                  ) : null}
                  <span>{item.label}</span>
                  {indicator}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
