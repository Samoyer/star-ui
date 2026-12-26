import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  arrivingMap?: ReadonlyMap<string, number>;
  arrivingFrom?: "left" | "right" | "top" | "bottom";
  registerItemEl?: (id: string, el: HTMLLIElement | null) => void;
  paneBodyRef?: React.RefObject<HTMLDivElement | null>;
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
  arrivingMap,
  arrivingFrom = "left",
  registerItemEl,
  paneBodyRef,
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
                  className="absolute right-1.5 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[var(--star-radius-xs)] text-[var(--star-text-faint)] hover:text-[var(--star-text)]"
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
      <div ref={paneBodyRef} className="flex min-h-0 flex-1 flex-col">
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
                  const arrivalDelay = !isReduced ? arrivingMap?.get(item.id) : undefined;
                  const isArriving = arrivalDelay !== undefined;
                  const initialX =
                    arrivingFrom === "left" ? -16 : arrivingFrom === "right" ? 16 : 0;
                  const initialY =
                    arrivingFrom === "top" ? -10 : arrivingFrom === "bottom" ? 10 : 0;
                  const origin =
                    arrivingFrom === "left"
                      ? "8% 50%"
                      : arrivingFrom === "right"
                        ? "92% 50%"
                        : arrivingFrom === "top"
                          ? "50% 12%"
                          : "50% 88%";
                  const totalItemDuration = isArriving
                    ? arrivalDelay + EXPAND_DURATION_S
                    : 0;
                  const arriveRatio =
                    isArriving && totalItemDuration > 0
                      ? Math.min(0.85, Math.max(0.05, arrivalDelay / totalItemDuration))
                      : 0.5;

                  return (
                    <motion.li
                      key={item.id}
                      ref={(el) => registerItemEl?.(item.id, el)}
                      data-selected={isChecked ? "true" : undefined}
                      data-disabled={isItemDisabled ? "true" : undefined}
                      data-arriving={isArriving ? "true" : undefined}
                      initial={false}
                      animate={
                        isArriving
                          ? {
                              opacity: [0, 0, 1],
                              scaleX: [0.18, 0.18, 1],
                              scaleY: [0.36, 0.36, 1],
                              x: [initialX, initialX, 0],
                              y: [initialY, initialY, 0],
                            }
                          : {
                              opacity: 1,
                              scaleX: 1,
                              scaleY: 1,
                              x: 0,
                              y: 0,
                            }
                      }
                      transition={
                        isArriving
                          ? {
                              duration: totalItemDuration,
                              times: [0, arriveRatio, 1],
                              ease: ["linear", [0.16, 1, 0.3, 1]],
                            }
                          : { duration: 0 }
                      }
                      style={{ transformOrigin: origin }}
                      className={cn(
                        "relative flex min-w-0 items-start justify-between gap-2 rounded-[calc(var(--star-radius-control)-1px)] border border-transparent px-2.5 py-2",
                        !isReduced && "transition-[background-color,border-color] duration-150",
                        isChecked
                          ? "border-[color-mix(in_oklab,var(--star-accent)_34%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_11%,transparent)]"
                          : !isItemDisabled &&
                              "hover:bg-[color-mix(in_oklab,var(--star-text)_4%,transparent)]",
                      )}
                    >
                      {isArriving ? (
                        <motion.span
                          aria-hidden="true"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0.9, 0] }}
                          transition={{
                            duration: 0.2,
                            delay: arrivalDelay,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="pointer-events-none absolute inset-0 rounded-[inherit] border border-[color-mix(in_oklab,var(--star-spark)_55%,var(--star-accent))] bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--star-accent)_26%,transparent),transparent_72%)] forced-colors:hidden"
                        />
                      ) : null}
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
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </div>
        </DeepScrollArea>
      </div>
    </section>
  );
}

interface CapturedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PhotonParticle {
  key: string;
  sLeft: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  ex: number;
  ey: number;
  angleDeg: number;
  tailLength: number;
  flightDelay: number;
  flightDuration: number;
  arrivalTime: number;
}

interface PendingFlight {
  id: number;
  direction: "right" | "left";
  movedKeys: string[];
  sourceRects: Map<string, CapturedRect>;
  sourceFallback: CapturedRect | null;
}

interface TransferBurstState {
  id: number;
  direction: "right" | "left";
  arrivingFrom: "left" | "right" | "top" | "bottom";
  particles: PhotonParticle[];
  arrivingMap: Map<string, number>;
  boxWidth: number;
  boxHeight: number;
}

const MAX_PHOTON_PARTICLES = 6;
const IMPLODE_DURATION_S = 0.065;
const FLIGHT_DURATION_S = 0.145;
const STAGGER_S = 0.016;
const EXPAND_DURATION_S = 0.14;

function toRelativeRect(el: HTMLElement, rootRect: DOMRect): CapturedRect {
  const r = el.getBoundingClientRect();
  return {
    x: r.left - rootRect.left,
    y: r.top - rootRect.top,
    w: r.width,
    h: r.height,
  };
}

function clampYToPane(y: number, paneRect: CapturedRect | null): number {
  if (!paneRect || paneRect.h <= 0) return y;
  const pad = Math.min(20, paneRect.h * 0.25);
  return Math.max(paneRect.y + pad, Math.min(paneRect.y + paneRect.h - pad, y));
}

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
  const { isReduced, isVivid } = useStarMotion();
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
  const rootRef = useRef<HTMLDivElement | null>(null);
  const sourcePaneBodyRef = useRef<HTMLDivElement | null>(null);
  const targetPaneBodyRef = useRef<HTMLDivElement | null>(null);
  const sourceItemElsRef = useRef<Map<string, HTMLLIElement>>(new Map());
  const targetItemElsRef = useRef<Map<string, HTMLLIElement>>(new Map());
  const pendingFlightRef = useRef<PendingFlight | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const burstIdRef = useRef(0);

  const registerSourceItemEl = useCallback((id: string, el: HTMLLIElement | null) => {
    if (el) sourceItemElsRef.current.set(id, el);
    else sourceItemElsRef.current.delete(id);
  }, []);

  const registerTargetItemEl = useCallback((id: string, el: HTMLLIElement | null) => {
    if (el) targetItemElsRef.current.set(id, el);
    else targetItemElsRef.current.delete(id);
  }, []);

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
        const rootEl = rootRef.current;
        const rootRect = rootEl?.getBoundingClientRect();
        const originEls =
          direction === "right" ? sourceItemElsRef.current : targetItemElsRef.current;
        const originPaneEl =
          direction === "right" ? sourcePaneBodyRef.current : targetPaneBodyRef.current;
        const sourceRects = new Map<string, CapturedRect>();
        let sourceFallback: CapturedRect | null = null;

        if (rootRect && rootRect.width > 0 && rootRect.height > 0) {
          if (originPaneEl) {
            sourceFallback = toRelativeRect(originPaneEl, rootRect);
          }
          for (const key of movedKeys.slice(0, MAX_PHOTON_PARTICLES)) {
            const el = originEls.get(key);
            if (el) {
              const rel = toRelativeRect(el, rootRect);
              if (rel.w > 0 && rel.h > 0) {
                sourceRects.set(key, rel);
              }
            }
          }
        }

        burstIdRef.current += 1;
        pendingFlightRef.current = {
          id: burstIdRef.current,
          direction,
          movedKeys,
          sourceRects,
          sourceFallback,
        };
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

  // Measure real destination row coordinates right after commit (before paint)
  // and launch the collapse -> photon flight -> arrival expand sequence.
  useLayoutEffect(() => {
    const pending = pendingFlightRef.current;
    if (!pending) return;
    pendingFlightRef.current = null;

    if (isReduced || typeof window === "undefined") return;

    const rootEl = rootRef.current;
    const rootRect = rootEl?.getBoundingClientRect();
    const boxWidth = rootRect && rootRect.width > 0 ? rootRect.width : 640;
    const boxHeight = rootRect && rootRect.height > 0 ? rootRect.height : 320;
    const hasLiveLayout = Boolean(rootRect && rootRect.width > 0 && rootRect.height > 0);

    const destEls =
      pending.direction === "right" ? targetItemElsRef.current : sourceItemElsRef.current;
    const destPaneEl =
      pending.direction === "right" ? targetPaneBodyRef.current : sourcePaneBodyRef.current;
    const destFallback =
      hasLiveLayout && rootRect && destPaneEl ? toRelativeRect(destPaneEl, rootRect) : null;

    const sourceCenterX = pending.sourceFallback
      ? pending.sourceFallback.x + pending.sourceFallback.w * 0.5
      : pending.direction === "right"
        ? boxWidth * 0.22
        : boxWidth * 0.78;
    const sourceCenterY = pending.sourceFallback
      ? pending.sourceFallback.y + pending.sourceFallback.h * 0.35
      : boxHeight * 0.4;
    const destCenterX = destFallback
      ? destFallback.x + destFallback.w * 0.5
      : pending.direction === "right"
        ? boxWidth * 0.78
        : boxWidth * 0.22;
    const destCenterY = destFallback
      ? destFallback.y + destFallback.h * 0.35
      : boxHeight * 0.4;

    const isHorizontal =
      Math.abs(destCenterX - sourceCenterX) >= Math.abs(destCenterY - sourceCenterY);
    const arrivingFrom: "left" | "right" | "top" | "bottom" = isHorizontal
      ? pending.direction === "right"
        ? "left"
        : "right"
      : pending.direction === "right"
        ? "top"
        : "bottom";

    const arrivingMap = new Map<string, number>();
    const particles: PhotonParticle[] = [];

    pending.movedKeys.forEach((key, idx) => {
      const particleIdx = Math.min(idx, MAX_PHOTON_PARTICLES - 1);
      const stagger = particleIdx * STAGGER_S;
      const flightDelay = 0.025 + stagger;
      // Start expanding right as the photon touches down (~85% of flight)
      const arrivalTime = flightDelay + FLIGHT_DURATION_S * 0.84;
      arrivingMap.set(key, arrivalTime);

      if (idx >= MAX_PHOTON_PARTICLES) return;

      const sRect = pending.sourceRects.get(key);
      const destEl = destEls.get(key);
      const dRect =
        hasLiveLayout && rootRect && destEl ? toRelativeRect(destEl, rootRect) : null;

      const sx = sRect
        ? sRect.x + (isHorizontal ? (pending.direction === "right" ? sRect.w * 0.58 : sRect.w * 0.42) : sRect.w * 0.5)
        : sourceCenterX;
      const sy = clampYToPane(
        sRect ? sRect.y + sRect.h * 0.5 : sourceCenterY + idx * 24,
        pending.sourceFallback,
      );
      const sw = sRect && sRect.w > 0 ? sRect.w : Math.min(240, boxWidth * 0.36);
      const sh = sRect && sRect.h > 0 ? sRect.h : 42;
      const sLeft = sRect ? sRect.x : sx - sw * 0.5;

      const ex =
        dRect && dRect.w > 0
          ? dRect.x + (isHorizontal ? (pending.direction === "right" ? dRect.w * 0.34 : dRect.w * 0.66) : dRect.w * 0.5)
          : destCenterX;
      const ey = clampYToPane(
        dRect && dRect.h > 0 ? dRect.y + dRect.h * 0.5 : destCenterY + idx * 24,
        destFallback,
      );

      const dx = ex - sx;
      const dy = ey - sy;
      const dist = Math.hypot(dx, dy);
      const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
      const tailLength = Math.min(72, Math.max(32, dist * 0.24));

      particles.push({
        key,
        sLeft,
        sx,
        sy,
        sw,
        sh,
        ex,
        ey,
        angleDeg,
        tailLength,
        flightDelay,
        flightDuration: FLIGHT_DURATION_S,
        arrivalTime,
      });
    });

    const maxArrival = Math.max(
      ...Array.from(arrivingMap.values()),
      FLIGHT_DURATION_S,
    );
    const totalMs = Math.ceil((maxArrival + EXPAND_DURATION_S + 0.08) * 1000);

    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }

    setTransferBurst({
      id: pending.id,
      direction: pending.direction,
      arrivingFrom,
      particles,
      arrivingMap,
      boxWidth,
      boxHeight,
    });

    burstTimerRef.current = window.setTimeout(() => {
      setTransferBurst(null);
      burstTimerRef.current = null;
    }, totalMs);
  }, [isReduced, targetKeys]);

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
      ref={rootRef}
      id={field?.id}
      role="group"
      aria-label={field?.labelId ? undefined : ariaLabel}
      aria-labelledby={field?.labelId}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid || undefined}
      data-disabled={resolvedDisabled ? "true" : undefined}
      className={cn(
        "relative grid w-full min-w-0 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch",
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
        arrivingMap={transferBurst?.direction === "left" ? transferBurst.arrivingMap : undefined}
        arrivingFrom={transferBurst?.arrivingFrom}
        registerItemEl={registerSourceItemEl}
        paneBodyRef={sourcePaneBodyRef}
        surface={surface}
      />

      {/* Clean shuttle controls (no static dashed bridge lines) */}
      <div className="relative flex flex-row items-center justify-center gap-2 py-2 md:flex-col md:px-1.5 md:py-0">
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
        arrivingMap={transferBurst?.direction === "right" ? transferBurst.arrivingMap : undefined}
        arrivingFrom={transferBurst?.arrivingFrom}
        registerItemEl={registerTargetItemEl}
        paneBodyRef={targetPaneBodyRef}
        surface={surface}
      />

      {/* Ephemeral spatial photon-warp overlay: implode -> rapid starlight streak -> arrival bloom */}
      {transferBurst && !isReduced ? (
        <svg
          aria-hidden="true"
          data-photon-flight="true"
          viewBox={`0 0 ${transferBurst.boxWidth} ${transferBurst.boxHeight}`}
          className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible forced-colors:hidden"
        >
          <defs>
            <radialGradient id={`${baseId}-photon-halo`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--star-spark)" stopOpacity="0.95" />
              <stop offset="38%" stopColor="var(--star-accent)" stopOpacity="0.58" />
              <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0" />
            </radialGradient>
            <linearGradient
              id={`${baseId}-tail-grad`}
              x1="0%"
              y1="50%"
              x2="100%"
              y2="50%"
            >
              <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0" />
              <stop offset="55%" stopColor="var(--star-accent)" stopOpacity="0.58" />
              <stop offset="100%" stopColor="var(--star-spark)" stopOpacity="0.98" />
            </linearGradient>
          </defs>

          {transferBurst.particles.map((p, idx) => {
            const tailLen = isVivid ? p.tailLength * 1.25 : p.tailLength;
            const tailHalfW = isVivid ? 3.4 : 2.6;
            return (
              <g key={`pw-${transferBurst.id}-${p.key}-${idx}`}>
                {/* Stage 1: Source card imploding rapidly into a pinpoint star */}
                <motion.rect
                  fill="color-mix(in oklab, var(--star-accent) 26%, transparent)"
                  stroke="color-mix(in oklab, var(--star-spark) 76%, var(--star-accent))"
                  strokeWidth={1}
                  initial={{
                    x: p.sLeft,
                    y: p.sy - p.sh * 0.5,
                    width: p.sw,
                    height: p.sh,
                    rx: 8,
                    opacity: 0.78,
                  }}
                  animate={{
                    x: p.sx - 3,
                    y: p.sy - 3,
                    width: 6,
                    height: 6,
                    rx: 3,
                    opacity: [0.78, 0.95, 0],
                  }}
                  transition={{
                    duration: IMPLODE_DURATION_S,
                    delay: Math.max(0, p.flightDelay - 0.025),
                    ease: [0.4, 0, 1, 1],
                  }}
                />

                {/* Stage 2: Luminous starlight photon with velocity-locked tapered comet tail */}
                <motion.g
                  initial={{ x: p.sx, y: p.sy, opacity: 0, scale: 0.5 }}
                  animate={{
                    x: p.ex,
                    y: p.ey,
                    opacity: [0, 1, 1, 0],
                    scale: [0.5, 1.18, 1.02, 0.45],
                  }}
                  transition={{
                    duration: p.flightDuration,
                    delay: p.flightDelay,
                    ease: [0.16, 1, 0.3, 1],
                    opacity: {
                      duration: p.flightDuration,
                      delay: p.flightDelay,
                      times: [0, 0.14, 0.84, 1],
                      ease: "linear",
                    },
                  }}
                >
                  <g transform={`rotate(${p.angleDeg.toFixed(1)})`}>
                    <motion.path
                      d={`M ${(-tailLen).toFixed(1)} 0 Q ${(-tailLen * 0.32).toFixed(1)} ${(-tailHalfW).toFixed(1)} 0 0 Q ${(-tailLen * 0.32).toFixed(1)} ${tailHalfW.toFixed(1)} ${(-tailLen).toFixed(1)} 0 Z`}
                      fill={`url(#${baseId}-tail-grad)`}
                      initial={{ scaleX: 0.2 }}
                      animate={{ scaleX: [0.25, 1.15, 0.3] }}
                      transition={{
                        duration: p.flightDuration,
                        delay: p.flightDelay,
                        times: [0, 0.45, 1],
                        ease: "easeOut",
                      }}
                    />
                    <circle r={isVivid ? 12 : 9.5} fill={`url(#${baseId}-photon-halo)`} />
                    <path
                      d="M 0 -5.5 L 1.2 -1.2 L 5.5 0 L 1.2 1.2 L 0 5.5 L -1.2 1.2 L -5.5 0 L -1.2 -1.2 Z"
                      fill="var(--star-spark)"
                    />
                    <circle r="2.1" fill="#ffffff" />
                  </g>
                </motion.g>

                {/* Stage 3: Arrival starlight flash blooming at touchdown as card unfolds */}
                <motion.circle
                  cx={p.ex}
                  cy={p.ey}
                  fill={`url(#${baseId}-photon-halo)`}
                  initial={{ r: 2, opacity: 0 }}
                  animate={{ r: [2, 16, 22], opacity: [0, 0.95, 0] }}
                  transition={{
                    duration: 0.15,
                    delay: p.arrivalTime,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              </g>
            );
          })}
        </svg>
      ) : null}

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
