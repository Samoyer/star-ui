import React, { useCallback, useId, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Archive,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Mail,
  MailOpen,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { AirlockDrawer, type AirlockDrawerReveal } from "./airlock-drawer";
import { CoronaPopover } from "./corona-popover";
import { DeepScrollArea } from "./deep-scroll-area";
import { DeepVoidEmpty } from "./deep-void-empty";
import { StarBadge, StarCountBadge } from "./star-badge";
import { StarButton } from "./star-button";
import { useStarMotion, useStarSurface, type StarSurfaceStyle } from "./star-provider";

export type DeepSpaceNotificationSeverity = "info" | "success" | "warning" | "danger";
export type DeepSpaceInboxFilter = "all" | "unread" | "alerts";
export type DeepSpaceInboxMode = "popover" | "drawer";

export interface DeepSpaceNotification {
  id: string;
  title: string;
  description?: string;
  timestamp?: string;
  severity?: DeepSpaceNotificationSeverity;
  read?: boolean;
  category?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface DeepSpaceInboxProps {
  notifications?: DeepSpaceNotification[];
  defaultNotifications?: DeepSpaceNotification[];
  onNotificationsChange?: (next: DeepSpaceNotification[]) => void;
  onMarkRead?: (id: string, read: boolean) => void;
  onMarkAllRead?: () => void;
  onDismiss?: (id: string) => void;
  onAction?: (notification: DeepSpaceNotification) => void;
  mode?: DeepSpaceInboxMode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  trigger?: React.ReactElement;
  triggerLabel?: string;
  maxCount?: number;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  drawerSize?: "sm" | "md" | "lg";
  /** Starry emergence mode when `mode="drawer"` ("rift" | "photon" | "eclipse" | "hologram"). */
  drawerReveal?: AirlockDrawerReveal;
  /** Floating star-cabin drawer geometry when `mode="drawer"` (default true). */
  drawerFloating?: boolean;
  emptyTitle?: string;
  telemetryStamp?: string | boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

const FILTER_OPTIONS: Array<{ id: DeepSpaceInboxFilter; label: string }> = [
  { id: "all", label: "全部" },
  { id: "unread", label: "未读" },
  { id: "alerts", label: "告警" },
];

const SEVERITY_META: Record<
  DeepSpaceNotificationSeverity,
  {
    icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
    iconClass: string;
    bgClass: string;
    badgeTone: "accent" | "emerald" | "amber" | "rose";
  }
> = {
  info: {
    icon: Info,
    iconClass: "text-[var(--star-info)]",
    bgClass: "bg-[color-mix(in_oklab,var(--star-info)_14%,transparent)] border-[color-mix(in_oklab,var(--star-info)_32%,transparent)]",
    badgeTone: "accent",
  },
  success: {
    icon: CheckCircle2,
    iconClass: "text-[var(--star-success)]",
    bgClass: "bg-[color-mix(in_oklab,var(--star-success)_14%,transparent)] border-[color-mix(in_oklab,var(--star-success)_32%,transparent)]",
    badgeTone: "emerald",
  },
  warning: {
    icon: AlertTriangle,
    iconClass: "text-[var(--star-warning)]",
    bgClass: "bg-[color-mix(in_oklab,var(--star-warning)_14%,transparent)] border-[color-mix(in_oklab,var(--star-warning)_32%,transparent)]",
    badgeTone: "amber",
  },
  danger: {
    icon: AlertOctagon,
    iconClass: "text-[var(--star-danger)]",
    bgClass: "bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)] border-[color-mix(in_oklab,var(--star-danger)_32%,transparent)]",
    badgeTone: "rose",
  },
};

export function DeepSpaceInbox({
  notifications: controlledNotifications,
  defaultNotifications = [],
  onNotificationsChange,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  onAction,
  mode = "popover",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  title = "深空收件箱",
  trigger,
  triggerLabel = "打开通知中心",
  maxCount = 99,
  side = "bottom",
  align = "end",
  drawerSize = "md",
  drawerReveal = "rift",
  drawerFloating = true,
  emptyTitle,
  telemetryStamp = true,
  surface,
  className,
}: DeepSpaceInboxProps) {
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;
  const resolvedTelemetryStamp =
    telemetryStamp === true
      ? "DSN · SNR 99.4%"
      : typeof telemetryStamp === "string" && telemetryStamp.length > 0
        ? telemetryStamp
        : null;
  const { isReduced } = useStarMotion();
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const drawerTriggerWrapRef = useRef<HTMLSpanElement | null>(null);

  const [internalNotifications, setInternalNotifications] = useState<DeepSpaceNotification[]>(
    defaultNotifications,
  );
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [filter, setFilter] = useState<DeepSpaceInboxFilter>("all");
  const [announcement, setAnnouncement] = useState("");

  const isNotificationsControlled = controlledNotifications !== undefined;
  const items = isNotificationsControlled ? controlledNotifications : internalNotifications;

  const isOpenControlled = controlledOpen !== undefined;
  const isOpen = isOpenControlled ? controlledOpen : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isOpenControlled) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [isOpenControlled, onOpenChange],
  );

  const commitNotifications = useCallback(
    (next: DeepSpaceNotification[]) => {
      if (!isNotificationsControlled) {
        setInternalNotifications(next);
      }
      onNotificationsChange?.(next);
    },
    [isNotificationsControlled, onNotificationsChange],
  );

  const counts = useMemo(() => {
    let unread = 0;
    let alerts = 0;
    let unreadAlerts = 0;
    for (const item of items) {
      const isUnread = !item.read;
      const isAlert = item.severity === "warning" || item.severity === "danger";
      if (isUnread) unread += 1;
      if (isAlert) alerts += 1;
      if (isUnread && isAlert) unreadAlerts += 1;
    }
    return { all: items.length, unread, alerts, unreadAlerts };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filter === "unread") {
      return items.filter((item) => !item.read);
    }
    if (filter === "alerts") {
      return items.filter((item) => item.severity === "warning" || item.severity === "danger");
    }
    return items;
  }, [filter, items]);

  const handleFilterChange = useCallback(
    (nextFilter: DeepSpaceInboxFilter) => {
      setFilter(nextFilter);
      const label = FILTER_OPTIONS.find((opt) => opt.id === nextFilter)?.label ?? nextFilter;
      const count =
        nextFilter === "unread"
          ? counts.unread
          : nextFilter === "alerts"
            ? counts.alerts
            : counts.all;
      setAnnouncement(`已切换至「${label}」，共 ${count} 条通知`);
    },
    [counts.alerts, counts.all, counts.unread],
  );

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx = idx;
    if (event.key === "ArrowRight") {
      nextIdx = (idx + 1) % FILTER_OPTIONS.length;
    } else if (event.key === "ArrowLeft") {
      nextIdx = (idx - 1 + FILTER_OPTIONS.length) % FILTER_OPTIONS.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = FILTER_OPTIONS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const targetFilter = FILTER_OPTIONS[nextIdx].id;
    handleFilterChange(targetFilter);
    tabRefs.current[nextIdx]?.focus();
  };

  const handleToggleRead = useCallback(
    (item: DeepSpaceNotification) => {
      const nextRead = !item.read;
      const nextList = items.map((entry) =>
        entry.id === item.id ? { ...entry, read: nextRead } : entry,
      );
      commitNotifications(nextList);
      onMarkRead?.(item.id, nextRead);
      setAnnouncement(nextRead ? `已将「${item.title}」标为已读` : `已将「${item.title}」标为未读`);
    },
    [commitNotifications, items, onMarkRead],
  );

  const handleMarkAllRead = useCallback(() => {
    if (counts.unread === 0) return;
    const prevUnread = counts.unread;
    const nextList = items.map((entry) => (entry.read ? entry : { ...entry, read: true }));
    commitNotifications(nextList);
    onMarkAllRead?.();
    setAnnouncement(`已将 ${prevUnread} 条通知全部标为已读`);
  }, [commitNotifications, counts.unread, items, onMarkAllRead]);

  const handleDismiss = useCallback(
    (item: DeepSpaceNotification) => {
      const nextList = items.filter((entry) => entry.id !== item.id);
      commitNotifications(nextList);
      onDismiss?.(item.id);
      setAnnouncement(`已归档「${item.title}」`);
    },
    [commitNotifications, items, onDismiss],
  );

  const handleItemAction = useCallback(
    (item: DeepSpaceNotification) => {
      item.onAction?.();
      onAction?.(item);
    },
    [onAction],
  );

  const computedTriggerLabel =
    counts.unread > 0
      ? `${triggerLabel}（${counts.unread} 条未读）`
      : `${triggerLabel}（暂无未读）`;

  const resolvedTrigger: React.ReactElement = trigger ? (
    React.cloneElement(trigger as React.ReactElement<Record<string, unknown>>, {
      "aria-label":
        (trigger.props as { "aria-label"?: string })["aria-label"] ?? computedTriggerLabel,
    })
  ) : (
    <StarButton
      variant="glass"
      size="sm"
      iconOnly
      aria-label={computedTriggerLabel}
      className="h-9 w-9"
    >
      <Bell className="h-4 w-4" aria-hidden="true" />
    </StarButton>
  );

  const drawerTrigger =
    mode === "drawer"
      ? React.cloneElement(resolvedTrigger as React.ReactElement<Record<string, unknown>>, {
          "aria-expanded": isOpen,
          "aria-haspopup": "dialog",
          onClick: (event: React.MouseEvent<HTMLElement>) => {
            const orig = (
              resolvedTrigger.props as { onClick?: (e: React.MouseEvent<HTMLElement>) => void }
            ).onClick;
            orig?.(event);
            if (!event.defaultPrevented) {
              setOpen(!isOpen);
            }
          },
        })
      : resolvedTrigger;

  const panelContent = (
    <div
      data-surface={surface}
      className={cn(
        "star-surface-panel flex min-w-0 flex-col gap-3 rounded-[var(--star-radius)] p-3.5",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
      )}
    >
      {/* Header (popover shows title + mark all read; drawer already has title) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {mode === "popover" ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="m-0 truncate text-sm font-semibold text-[var(--star-text)]">{title}</h3>
            {counts.unread > 0 ? (
              <StarBadge variant="coordinate" tone={counts.unreadAlerts > 0 ? "rose" : "accent"} size="sm">
                {counts.unread} 未读
              </StarBadge>
            ) : null}
            {resolvedTelemetryStamp ? (
              <span
                aria-hidden="true"
                className="font-star-mono truncate text-[10px] tracking-wider uppercase text-[var(--star-text-faint)] tabular-nums"
              >
                {resolvedTelemetryStamp}
              </span>
            ) : null}
          </div>
        ) : (
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-[var(--star-text-muted)]">
            <span className="font-star-mono tabular-nums">
              共 {counts.all} 条 · 未读 {counts.unread} 条
            </span>
            {resolvedTelemetryStamp ? (
              <span
                aria-hidden="true"
                className="font-star-mono truncate text-[10px] tracking-wider uppercase text-[var(--star-text-faint)] tabular-nums"
              >
                {resolvedTelemetryStamp}
              </span>
            ) : null}
          </div>
        )}

        <StarButton
          variant="celestial"
          size="sm"
          disabled={counts.unread === 0}
          onClick={handleMarkAllRead}
          leftIcon={<CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />}
          className="h-7 px-2 text-[12px]"
        >
          全部标为已读
        </StarButton>
      </div>

      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="通知筛选"
        className="flex items-center gap-1 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_82%,transparent)] p-1"
      >
        {FILTER_OPTIONS.map((opt, idx) => {
          const isSelected = filter === opt.id;
          const tabCount = counts[opt.id];
          return (
            <button
              key={opt.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${opt.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => handleFilterChange(opt.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[calc(var(--star-radius-control)-2px)] px-2.5 py-1.5 text-[12px] font-medium",
                !isReduced && "transition-colors duration-150",
                isSelected
                  ? "bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)] text-[var(--star-text)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--star-accent)_40%,transparent)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                  : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_5%,transparent)] hover:text-[var(--star-text)]",
              )}
            >
              <span>{opt.label}</span>
              <span
                className={cn(
                  "font-star-mono rounded-full px-1.5 py-px text-[10px] tabular-nums",
                  isSelected
                    ? "bg-[color-mix(in_oklab,var(--star-accent)_28%,transparent)] text-[var(--star-text)]"
                    : "bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] text-[var(--star-text-faint)]",
                )}
              >
                {tabCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Scrollable notification list */}
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${filter}`}
        className="min-w-0"
      >
        <DeepScrollArea
          maxHeight={mode === "popover" ? 340 : undefined}
          ariaLabel="通知列表"
          className="pr-1"
        >
          {filteredItems.length === 0 ? (
            <DeepVoidEmpty
              preset={filter === "all" ? "empty" : "search"}
              size="sm"
              title={
                emptyTitle ??
                (filter === "unread"
                  ? "所有通知均已阅读"
                  : filter === "alerts"
                    ? "当前星域无告警消息"
                    : "深空收件箱为空")
              }
              description={
                filter === "all"
                  ? "新的遥测告警与轨道事件将在此持久记录。"
                  : "可切换至「全部」查看历史通知记录。"
              }
              className="py-8"
            />
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {filteredItems.map((item) => {
                const severity = item.severity ?? "info";
                const meta = SEVERITY_META[severity];
                const Icon = meta.icon;
                const isUnread = !item.read;

                return (
                  <li
                    key={item.id}
                    data-read={isUnread ? "false" : "true"}
                    data-severity={severity}
                    className={cn(
                      "group relative rounded-[calc(var(--star-radius)-2px)] border p-3",
                      !isReduced && "transition-[border-color,background-color] duration-150",
                      isUnread
                        ? "border-[color-mix(in_oklab,var(--star-accent)_32%,var(--star-border))] bg-[color-mix(in_oklab,var(--star-accent)_7%,var(--star-card-inset-bg))]"
                        : "border-[var(--star-card-inset-border)] bg-[var(--star-card-inset-bg)] opacity-85 hover:opacity-100",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
                          meta.bgClass,
                          meta.iconClass,
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden={true} />
                      </span>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span
                              aria-label={isUnread ? "未读" : undefined}
                              aria-hidden={isUnread ? undefined : true}
                              className={cn(
                                "relative inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center",
                                !isReduced && "transition-[transform,opacity] duration-200 ease-[var(--star-ease)]",
                                isUnread ? "scale-100 opacity-100" : "scale-75 opacity-45",
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "absolute inset-0 rounded-full border forced-colors:border-[CanvasText]",
                                  isUnread
                                    ? cn(
                                        "border-[color-mix(in_oklab,var(--star-accent)_62%,transparent)]",
                                        !isReduced && "star-pulsar-wave",
                                      )
                                    : "border-[var(--star-hairline-strong)]",
                                )}
                              />
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "rounded-full forced-colors:bg-[Highlight]",
                                  !isReduced && "transition-[transform,opacity] duration-200 ease-[var(--star-ease)]",
                                  isUnread
                                    ? cn(
                                        "h-1.5 w-1.5 scale-100 bg-[var(--star-accent)] shadow-[0_0_6px_var(--star-accent)]",
                                        !isReduced && "star-pulsar-dot",
                                      )
                                    : "h-1.5 w-1.5 scale-0 opacity-0",
                                )}
                              />
                            </span>
                            <p
                              className={cn(
                                "m-0 truncate text-[13px] leading-snug",
                                isUnread
                                  ? "font-semibold text-[var(--star-text)]"
                                  : "font-medium text-[var(--star-text-muted)]",
                              )}
                            >
                              {item.title}
                            </p>
                            {item.category ? (
                              <StarBadge variant="coordinate" tone={meta.badgeTone} size="sm">
                                {item.category}
                              </StarBadge>
                            ) : null}
                          </div>

                          {item.timestamp ? (
                            <span className="font-star-mono shrink-0 text-[10.5px] text-[var(--star-text-faint)] tabular-nums">
                              {item.timestamp}
                            </span>
                          ) : null}
                        </div>

                        {item.description ? (
                          <p className="m-0 text-[12px] leading-relaxed text-[var(--star-text-muted)]">
                            {item.description}
                          </p>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div>
                            {item.actionLabel ? (
                              <StarButton
                                variant="glass"
                                size="sm"
                                onClick={() => handleItemAction(item)}
                                className="h-6 px-2 text-[11.5px]"
                              >
                                {item.actionLabel}
                              </StarButton>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={
                                isUnread
                                  ? `将「${item.title}」标为已读`
                                  : `将「${item.title}」标为未读`
                              }
                              title={isUnread ? "标为已读" : "标为未读"}
                              onClick={() => handleToggleRead(item)}
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] hover:text-[var(--star-text)]"
                            >
                              {isUnread ? (
                                <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>

                            <button
                              type="button"
                              aria-label={`归档通知「${item.title}」`}
                              title="归档"
                              onClick={() => handleDismiss(item)}
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)] hover:text-[var(--star-danger)]"
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </DeepScrollArea>
      </div>
    </div>
  );

  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      {mode === "popover" ? (
        <StarCountBadge
          count={counts.unread}
          max={maxCount}
          tone={counts.unreadAlerts > 0 ? "rose" : "accent"}
        >
          <CoronaPopover
            open={isOpen}
            onOpenChange={setOpen}
            trigger={resolvedTrigger}
            side={side}
            align={align}
            ariaLabel={title}
            contentClassName={cn(
              "w-[min(390px,calc(100vw-1.5rem))] border-0 p-0 shadow-none",
              effectiveSurface === "void"
                ? "bg-[color-mix(in_oklab,var(--star-bg)_84%,transparent)] shadow-[0_20px_54px_-18px_rgba(0,0,0,0.82)] backdrop-blur-md"
                : "bg-transparent backdrop-blur-none",
            )}
          >
            {panelContent}
          </CoronaPopover>
        </StarCountBadge>
      ) : (
        <>
          <span ref={drawerTriggerWrapRef} className="inline-flex">
            <StarCountBadge
              count={counts.unread}
              max={maxCount}
              tone={counts.unreadAlerts > 0 ? "rose" : "accent"}
            >
              {drawerTrigger}
            </StarCountBadge>
          </span>
          <AirlockDrawer
            open={isOpen}
            onOpenChange={setOpen}
            title={title}
            description={counts.unread > 0 ? `当前有 ${counts.unread} 条未读深空消息` : "所有通知均已阅览"}
            side="right"
            size={drawerSize}
            reveal={drawerReveal}
            floating={drawerFloating}
            triggerRef={drawerTriggerWrapRef}
            surface={surface}
          >
            {panelContent}
          </AirlockDrawer>
        </>
      )}

      {/* Single polite live region announcing filter/read/archive updates */}
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
