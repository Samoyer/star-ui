import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUp,
  ChevronUp,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { ConstellationCheckbox } from "./constellation-checkbox";
import { DeepScrollArea } from "./deep-scroll-area";
import { DeepVoidEmpty } from "./deep-void-empty";
import { StarButton } from "./star-button";
import { useStarField } from "./star-form-field";
import { type StarSurfaceStyle, useStarMotion } from "./star-provider";

export interface FleetAssignerItem {
  id: string;
  label: string;
  description?: string;
  meta?: string;
  badge?: React.ReactNode;
  disabled?: boolean;
}

export interface FleetAssignerProps {
  items: FleetAssignerItem[];
  targetKeys?: string[];
  defaultTargetKeys?: string[];
  onChange?: (
    nextTargetKeys: string[],
    direction: "right" | "left",
    movedKeys: string[],
  ) => void;
  sourceTitle?: string;
  targetTitle?: string;
  sourcePlaceholder?: string;
  targetPlaceholder?: string;
  searchable?: boolean;
  showMoveAll?: boolean;
  disabled?: boolean;
  height?: number | string;
  surface?: StarSurfaceStyle;
  ariaLabel?: string;
  className?: string;
}

function matchesQuery(item: FleetAssignerItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (item.label.toLowerCase().includes(q)) return true;
  if (item.description?.toLowerCase().includes(q)) return true;
  if (item.meta?.toLowerCase().includes(q)) return true;
  return false;
}

interface PaneProps {
  paneId: string;
  headingId: string;
  title: string;
  items: FleetAssignerItem[];
  selectedKeys: Set<string>;
  onToggleItem: (id: string, checked: boolean) => void;
  onToggleAll: (visibleEnabledIds: string[], checked: boolean) => void;
  query: string;
  onQueryChange: (value: string) => void;
  placeholder: string;
  searchable: boolean;
  disabled: boolean;
  heightValue: string;
  isReduced: boolean;
  isReceiving?: boolean;
  surface?: StarSurfaceStyle;
}

function AssignerPane({
  paneId,
  headingId,
  title,
  items,
  selectedKeys,
  onToggleItem,
  onToggleAll,
  query,
  onQueryChange,
  placeholder,
  searchable,
  disabled,
  heightValue,
  isReduced,
  isReceiving = false,
  surface,
}: PaneProps) {
  const filteredItems = useMemo(
    () => items.filter((item) => matchesQuery(item, query)),
    [items, query],
  );

  const visibleEnabledIds = useMemo(
    () => filteredItems.filter((item) => !item.disabled).map((item) => item.id),
    [filteredItems],
  );

  const visibleSelectedCount = useMemo(
    () => visibleEnabledIds.filter((id) => selectedKeys.has(id)).length,
    [selectedKeys, visibleEnabledIds],
  );

  const paneSelectedCount = useMemo(
    () => items.filter((item) => !item.disabled && selectedKeys.has(item.id)).length,
    [items, selectedKeys],
  );

  const allChecked: boolean | "indeterminate" =
    visibleEnabledIds.length === 0
      ? false
      : visibleSelectedCount === visibleEnabledIds.length
        ? true
        : visibleSelectedCount > 0
          ? "indeterminate"
          : false;

  return (
    <section
      aria-labelledby={headingId}
      data-surface={surface}
      data-receiving={isReceiving ? "true" : undefined}
      style={
        isReceiving
          ? {
              borderColor: "color-mix(in oklab, var(--star-accent) 62%, var(--star-border))",
              boxShadow:
                "0 0 0 1px color-mix(in oklab, var(--star-accent) 32%, transparent), 0 0 26px -8px color-mix(in oklab, var(--star-accent) 65%, transparent)",
            }
          : undefined
      }
      className={cn(
        "star-surface-panel relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[var(--star-radius)] forced-colors:border-[CanvasText]",
        !isReduced && "transition-[border-color,box-shadow] duration-300 ease-[var(--star-ease)]",
      )}
    >
      {isReceiving && !isReduced ? (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.22, 0] }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] bg-[radial-gradient(circle_at_center,color-mix(in_oklab,var(--star-accent)_40%,transparent),transparent_72%)] forced-colors:hidden"
        />
      ) : null}
      {/* Pane Header */}
      <div className="flex items-center justify-between gap-2 bg-[color-mix(in_oklab,var(--star-text)_2.5%,transparent)] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <ConstellationCheckbox
            id={`${paneId}-select-all`}
            size="sm"
            checked={allChecked}
            disabled={disabled || visibleEnabledIds.length === 0}
            aria-label={`全选${title}`}
            onCheckedChange={(nextChecked) => onToggleAll(visibleEnabledIds, nextChecked)}
          />
          <h3
            id={headingId}
            className="m-0 truncate text-[13.5px] font-semibold text-[var(--star-text)]"
          >
            {title}
          </h3>
        </div>
        <span className="font-star-mono shrink-0 text-[11.5px] text-[var(--star-text-muted)] tabular-nums">
          {paneSelectedCount} / {items.length}
        </span>
      </div>
      <div aria-hidden="true" className="star-fading-hairline w-full shrink-0" />

      {/* Pane Search */}
      {searchable ? (
        <>
          <div className="px-2.5 py-2">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--star-text-faint)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                disabled={disabled}
                placeholder={placeholder}
                aria-label={`搜索${title}`}
                onChange={(event) => onQueryChange(event.target.value)}
                className="h-8 w-full min-w-0 rounded-[calc(var(--star-radius-control)-2px)] border border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-bg)_60%,transparent)] pr-7 pl-8 text-[12.5px] text-[var(--star-text)] placeholder:text-[var(--star-text-faint)] focus:border-[var(--star-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]"
              />
              {query && !disabled ? (
                <button
                  type="button"
                  aria-label={`清空${title}搜索`}
                  onClick={() => onQueryChange("")}
                  className="absolute right-1.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm text-[var(--star-text-faint)] hover:text-[var(--star-text)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
          <div aria-hidden="true" className="star-fading-hairline w-full shrink-0" />
        </>
      ) : null}

      {/* Pane List */}
      <DeepScrollArea
        maxHeight={heightValue}
        ariaLabel={`${title}列表`}
        className="flex-1 rounded-none p-2"
        showFades
      >
        <div style={{ minHeight: "120px" }}>
          {filteredItems.length === 0 ? (
            <DeepVoidEmpty
              preset={query.trim() ? "search" : "empty"}
              size="sm"
              title={query.trim() ? "无匹配单元" : `${title}暂无单元`}
              description={query.trim() ? "请调整搜索关键词" : "可通过穿梭按钮分配单元"}
              className="py-6"
            />
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {filteredItems.map((item) => {
                const isItemDisabled = disabled || Boolean(item.disabled);
                const isChecked = !item.disabled && selectedKeys.has(item.id);
                return (
                  <li
                    key={item.id}
                    data-selected={isChecked ? "true" : undefined}
                    data-disabled={isItemDisabled ? "true" : undefined}
                    className={cn(
                      "flex min-w-0 items-start justify-between gap-2 rounded-[calc(var(--star-radius-control)-1px)] border border-transparent px-2.5 py-2",
                      !isReduced && "transition-[background-color,border-color] duration-150",
                      isChecked
                        ? "border-[color-mix(in_oklab,var(--star-accent)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_11%,transparent)]"
                        : !isItemDisabled &&
                            "hover:bg-[color-mix(in_oklab,var(--star-text)_4%,transparent)]",
                    )}
                  >
                    <ConstellationCheckbox
                      id={`${paneId}-item-${item.id}`}
                      size="sm"
                      checked={isChecked}
                      disabled={isItemDisabled}
                      label={item.label}
                      description={item.description}
                      onCheckedChange={(checked) => onToggleItem(item.id, checked)}
                      className="min-w-0 flex-1"
                    />
                    {(item.meta || item.badge) ? (
                      <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5">
                        {item.badge}
                        {item.meta ? (
                          <span className="font-star-mono text-[10.5px] text-[var(--star-text-faint)] tabular-nums">
                            {item.meta}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DeepScrollArea>
    </section>
  );
}

interface TransferBurstState {
  id: number;
  direction: "right" | "left";
  count: number;
}

function sampleQuadBezier(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  steps = 5,
): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const mt = 1 - t;
    xs.push(mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]);
    ys.push(mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]);
  }
  return { xs, ys };
}

const DESKTOP_PROGRADE = sampleQuadBezier([0, 56], [32, 8], [64, 56]);
const DESKTOP_RETROGRADE = sampleQuadBezier([64, 144], [32, 192], [0, 144]);
const MOBILE_PROGRADE = sampleQuadBezier([62, 0], [10, 24], [62, 48]);
const MOBILE_RETROGRADE = sampleQuadBezier([158, 48], [210, 24], [158, 0]);

export function FleetAssigner({
  items,
  targetKeys: controlledTargetKeys,
  defaultTargetKeys = [],
  onChange,
  sourceTitle = "待命舰队",
  targetTitle = "目标舰队",
  sourcePlaceholder = "筛选待命单元…",
  targetPlaceholder = "筛选目标单元…",
  searchable = true,
  showMoveAll = false,
  disabled,
  height = 280,
  surface,
  ariaLabel = "舰队穿梭分配器",
  className,
}: FleetAssignerProps) {
  const field = useStarField();
  const { isReduced } = useStarMotion();
  const baseId = useId();
  const sourceHeadingId = `${baseId}-source-heading`;
  const targetHeadingId = `${baseId}-target-heading`;

  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const registerComposite = field?.registerComposite;

  useEffect(() => registerComposite?.(), [registerComposite]);

  const [internalTargetKeys, setInternalTargetKeys] = useState<string[]>(defaultTargetKeys);
  const [sourceSelected, setSourceSelected] = useState<Set<string>>(() => new Set());
  const [targetSelected, setTargetSelected] = useState<Set<string>>(() => new Set());
  const [sourceQuery, setSourceQuery] = useState("");
  const [targetQuery, setTargetQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [transferBurst, setTransferBurst] = useState<TransferBurstState | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const burstIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(burstTimerRef.current);
        burstTimerRef.current = null;
      }
    };
  }, []);

  const isControlled = controlledTargetKeys !== undefined;
  const targetKeys = isControlled ? controlledTargetKeys : internalTargetKeys;

  const targetKeySet = useMemo(() => new Set(targetKeys), [targetKeys]);

  const { sourceItems, targetItems } = useMemo(() => {
    const src: FleetAssignerItem[] = [];
    const tgt: FleetAssignerItem[] = [];
    for (const item of items) {
      if (targetKeySet.has(item.id)) {
        tgt.push(item);
      } else {
        src.push(item);
      }
    }
    return { sourceItems: src, targetItems: tgt };
  }, [items, targetKeySet]);

  const movableRightIds = useMemo(
    () => sourceItems.filter((item) => !item.disabled && sourceSelected.has(item.id)).map((i) => i.id),
    [sourceItems, sourceSelected],
  );
  const movableLeftIds = useMemo(
    () => targetItems.filter((item) => !item.disabled && targetSelected.has(item.id)).map((i) => i.id),
    [targetItems, targetSelected],
  );
  const allRightIds = useMemo(
    () => sourceItems.filter((item) => !item.disabled).map((i) => i.id),
    [sourceItems],
  );
  const allLeftIds = useMemo(
    () => targetItems.filter((item) => !item.disabled).map((i) => i.id),
    [targetItems],
  );

  const commitMove = useCallback(
    (direction: "right" | "left", movedKeys: string[]) => {
      if (resolvedDisabled || movedKeys.length === 0) return;
      const movedSet = new Set(movedKeys);
      const nextTargetKeys =
        direction === "right"
          ? [...targetKeys, ...movedKeys.filter((key) => !targetKeySet.has(key))]
          : targetKeys.filter((key) => !movedSet.has(key));

      if (!isControlled) {
        setInternalTargetKeys(nextTargetKeys);
      }

      if (direction === "right") {
        setSourceSelected((prev) => {
          const next = new Set(prev);
          for (const key of movedKeys) next.delete(key);
          return next;
        });
        setAnnouncement(`已将 ${movedKeys.length} 项移入${targetTitle}`);
      } else {
        setTargetSelected((prev) => {
          const next = new Set(prev);
          for (const key of movedKeys) next.delete(key);
          return next;
        });
        setAnnouncement(`已将 ${movedKeys.length} 项移回${sourceTitle}`);
      }

      if (!isReduced && typeof window !== "undefined") {
        if (burstTimerRef.current !== null) {
          window.clearTimeout(burstTimerRef.current);
        }
        burstIdRef.current += 1;
        setTransferBurst({
          id: burstIdRef.current,
          direction,
          count: Math.min(4, Math.max(1, movedKeys.length)),
        });
        burstTimerRef.current = window.setTimeout(() => {
          setTransferBurst(null);
          burstTimerRef.current = null;
        }, 380);
      }

      onChange?.(nextTargetKeys, direction, movedKeys);
    },
    [
      isControlled,
      isReduced,
      onChange,
      resolvedDisabled,
      sourceTitle,
      targetKeySet,
      targetKeys,
      targetTitle,
    ],
  );

  const toggleSourceItem = useCallback((id: string, checked: boolean) => {
    setSourceSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const toggleTargetItem = useCallback((id: string, checked: boolean) => {
    setTargetSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const toggleAllSource = useCallback((ids: string[], checked: boolean) => {
    setSourceSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }, []);

  const toggleAllTarget = useCallback((ids: string[], checked: boolean) => {
    setTargetSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }, []);

  const heightValue = typeof height === "number" ? `${height}px` : height;

  return (
    <div
      id={field?.id}
      role="group"
      aria-label={field?.labelId ? undefined : ariaLabel}
      aria-labelledby={field?.labelId}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid || undefined}
      data-disabled={resolvedDisabled ? "true" : undefined}
      className={cn(
        "grid w-full min-w-0 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch",
        resolvedDisabled && "opacity-65",
        className,
      )}
    >
      <AssignerPane
        paneId={`${baseId}-source`}
        headingId={sourceHeadingId}
        title={sourceTitle}
        items={sourceItems}
        selectedKeys={sourceSelected}
        onToggleItem={toggleSourceItem}
        onToggleAll={toggleAllSource}
        query={sourceQuery}
        onQueryChange={setSourceQuery}
        placeholder={sourcePlaceholder}
        searchable={searchable}
        disabled={resolvedDisabled}
        heightValue={heightValue}
        isReduced={isReduced}
        isReceiving={!isReduced && transferBurst?.direction === "left"}
        surface={surface}
      />

      {/* Shuttle controls with Hohmann Transfer Orbit Bridge */}
      <div className="relative flex flex-row items-center justify-center gap-2 py-2 md:flex-col md:px-2 md:py-0">
        {/* Desktop horizontal Hohmann transfer arcs */}
        <svg
          aria-hidden="true"
          data-hohmann-bridge="desktop"
          viewBox="0 0 64 200"
          className="pointer-events-none absolute top-1/2 left-1/2 hidden h-[200px] w-16 -translate-x-1/2 -translate-y-1/2 overflow-visible forced-colors:hidden md:block"
        >
          <path
            d="M 0 100 L 64 100"
            fill="none"
            stroke="var(--star-hairline-strong)"
            strokeWidth="0.75"
            strokeDasharray="2 3"
            opacity="0.5"
          />
          <path
            d="M 0 56 Q 32 8 64 56"
            fill="none"
            stroke={
              transferBurst?.direction === "right"
                ? "var(--star-accent)"
                : "color-mix(in oklab, var(--star-accent) 42%, var(--star-border-strong))"
            }
            strokeWidth={transferBurst?.direction === "right" ? "1.35" : "1"}
            strokeDasharray="3.5 3"
            opacity={transferBurst?.direction === "right" ? "0.95" : "0.55"}
          />
          <path
            d="M 64 144 Q 32 192 0 144"
            fill="none"
            stroke={
              transferBurst?.direction === "left"
                ? "var(--star-accent)"
                : "color-mix(in oklab, var(--star-accent) 42%, var(--star-border-strong))"
            }
            strokeWidth={transferBurst?.direction === "left" ? "1.35" : "1"}
            strokeDasharray="3.5 3"
            opacity={transferBurst?.direction === "left" ? "0.95" : "0.55"}
          />
          <circle cx="32" cy="32" r="1.5" fill="var(--star-accent)" opacity="0.5" />
          <circle cx="32" cy="168" r="1.5" fill="var(--star-accent)" opacity="0.5" />

          {transferBurst && !isReduced
            ? Array.from({ length: transferBurst.count }).map((_, idx) => {
                const path =
                  transferBurst.direction === "right"
                    ? DESKTOP_PROGRADE
                    : DESKTOP_RETROGRADE;
                return (
                  <motion.g
                    key={`db-${transferBurst.id}-${idx}`}
                    initial={{ x: path.xs[0], y: path.ys[0], opacity: 0, scale: 0.6 }}
                    animate={{
                      x: path.xs,
                      y: path.ys,
                      opacity: [0, 1, 1, 0.9, 0],
                      scale: [0.6, 1.15, 1.25, 1, 0.5],
                    }}
                    transition={{
                      duration: 0.34,
                      delay: idx * 0.032,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <circle
                      r="5.5"
                      fill="color-mix(in oklab, var(--star-accent) 36%, transparent)"
                    />
                    <circle r="2.2" fill="var(--star-spark)" />
                  </motion.g>
                );
              })
            : null}
        </svg>

        {/* Mobile vertical Hohmann transfer arcs */}
        <svg
          aria-hidden="true"
          data-hohmann-bridge="mobile"
          viewBox="0 0 220 48"
          className="pointer-events-none absolute top-1/2 left-1/2 h-12 w-[220px] max-w-full -translate-x-1/2 -translate-y-1/2 overflow-visible forced-colors:hidden md:hidden"
        >
          <path
            d="M 62 0 Q 10 24 62 48"
            fill="none"
            stroke={
              transferBurst?.direction === "right"
                ? "var(--star-accent)"
                : "color-mix(in oklab, var(--star-accent) 42%, var(--star-border-strong))"
            }
            strokeWidth={transferBurst?.direction === "right" ? "1.35" : "1"}
            strokeDasharray="3.5 3"
            opacity={transferBurst?.direction === "right" ? "0.95" : "0.55"}
          />
          <path
            d="M 158 48 Q 210 24 158 0"
            fill="none"
            stroke={
              transferBurst?.direction === "left"
                ? "var(--star-accent)"
                : "color-mix(in oklab, var(--star-accent) 42%, var(--star-border-strong))"
            }
            strokeWidth={transferBurst?.direction === "left" ? "1.35" : "1"}
            strokeDasharray="3.5 3"
            opacity={transferBurst?.direction === "left" ? "0.95" : "0.55"}
          />
          <circle cx="36" cy="24" r="1.5" fill="var(--star-accent)" opacity="0.5" />
          <circle cx="184" cy="24" r="1.5" fill="var(--star-accent)" opacity="0.5" />

          {transferBurst && !isReduced
            ? Array.from({ length: transferBurst.count }).map((_, idx) => {
                const path =
                  transferBurst.direction === "right"
                    ? MOBILE_PROGRADE
                    : MOBILE_RETROGRADE;
                return (
                  <motion.g
                    key={`mb-${transferBurst.id}-${idx}`}
                    initial={{ x: path.xs[0], y: path.ys[0], opacity: 0, scale: 0.6 }}
                    animate={{
                      x: path.xs,
                      y: path.ys,
                      opacity: [0, 1, 1, 0.9, 0],
                      scale: [0.6, 1.15, 1.25, 1, 0.5],
                    }}
                    transition={{
                      duration: 0.34,
                      delay: idx * 0.032,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <circle
                      r="5.5"
                      fill="color-mix(in oklab, var(--star-accent) 36%, transparent)"
                    />
                    <circle r="2.2" fill="var(--star-spark)" />
                  </motion.g>
                );
              })
            : null}
        </svg>

        {showMoveAll ? (
          <StarButton
            variant="glass"
            size="sm"
            iconOnly
            aria-label="将全部移入目标舰队"
            disabled={resolvedDisabled || allRightIds.length === 0}
            onClick={() => commitMove("right", allRightIds)}
            className="relative z-10"
          >
            <ChevronsRight className="hidden h-4 w-4 md:block" aria-hidden="true" />
            <ChevronsDown className="h-4 w-4 md:hidden" aria-hidden="true" />
          </StarButton>
        ) : null}

        <StarButton
          variant={movableRightIds.length > 0 ? "nebula" : "glass"}
          size="sm"
          iconOnly
          aria-label="将已选移入目标舰队"
          disabled={resolvedDisabled || movableRightIds.length === 0}
          onClick={() => commitMove("right", movableRightIds)}
          className="relative z-10"
        >
          <ChevronRight className="hidden h-4 w-4 md:block" aria-hidden="true" />
          <ChevronDown className="h-4 w-4 md:hidden" aria-hidden="true" />
        </StarButton>

        <StarButton
          variant={movableLeftIds.length > 0 ? "nebula" : "glass"}
          size="sm"
          iconOnly
          aria-label="将已选移回待命舰队"
          disabled={resolvedDisabled || movableLeftIds.length === 0}
          onClick={() => commitMove("left", movableLeftIds)}
          className="relative z-10"
        >
          <ChevronLeft className="hidden h-4 w-4 md:block" aria-hidden="true" />
          <ChevronUp className="h-4 w-4 md:hidden" aria-hidden="true" />
        </StarButton>

        {showMoveAll ? (
          <StarButton
            variant="glass"
            size="sm"
            iconOnly
            aria-label="将全部移回待命舰队"
            disabled={resolvedDisabled || allLeftIds.length === 0}
            onClick={() => commitMove("left", allLeftIds)}
            className="relative z-10"
          >
            <ChevronsLeft className="hidden h-4 w-4 md:block" aria-hidden="true" />
            <ChevronsUp className="h-4 w-4 md:hidden" aria-hidden="true" />
          </StarButton>
        ) : null}
      </div>

      <AssignerPane
        paneId={`${baseId}-target`}
        headingId={targetHeadingId}
        title={targetTitle}
        items={targetItems}
        selectedKeys={targetSelected}
        onToggleItem={toggleTargetItem}
        onToggleAll={toggleAllTarget}
        query={targetQuery}
        onQueryChange={setTargetQuery}
        placeholder={targetPlaceholder}
        searchable={searchable}
        disabled={resolvedDisabled}
        heightValue={heightValue}
        isReduced={isReduced}
        isReceiving={!isReduced && transferBurst?.direction === "right"}
        surface={surface}
      />

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
