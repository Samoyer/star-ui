import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Clock, GripVertical, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { OrbitSelect, type OrbitSelectOption } from "./orbit-select";
import { StarBadge, type StarBadgeTone } from "./star-badge";
import { type StarSurfaceStyle, useStarMotion, useStarSurface } from "./star-provider";

export type MissionKanbanPriority = "low" | "normal" | "high" | "critical";

export interface MissionKanbanColumn {
  id: string;
  title: string;
  description?: string;
  wipLimit?: number;
  tone?: "accent" | "emerald" | "amber" | "rose" | "neutral";
}

export interface MissionKanbanCard {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  priority?: MissionKanbanPriority;
  tags?: string[];
  assignee?: string;
  dueLabel?: string;
}

export interface MissionKanbanProps {
  columns: MissionKanbanColumn[];
  cards: MissionKanbanCard[];
  onCardsChange: (cards: MissionKanbanCard[]) => void;
  onAddCard?: (columnId: string, title: string) => void;
  allowQuickAdd?: boolean;
  showWipLimit?: boolean;
  surface?: StarSurfaceStyle;
  ariaLabel?: string;
  className?: string;
}

interface KanbanPointerDrag {
  cardId: string;
  fromColumnId: string;
  fromIndex: number;
  targetColumnId: string;
  /** Insertion slot inside target column card list [0..colCards.length] */
  insertSlot: number;
  indicatorTop: number;
  clientX: number;
  clientY: number;
}

interface KanbanKeyboardGrab {
  cardId: string;
  originalCards: MissionKanbanCard[];
  originalColumnId: string;
  originalIndex: number;
}

const DRAGGING_CURSOR_CLASS = "star-dragging-cursor";
const AUTOSCROLL_EDGE_PX = 48;
const AUTOSCROLL_MAX_SPEED = 12;

const PRIORITY_META: Record<MissionKanbanPriority, { label: string; tone: StarBadgeTone }> = {
  low: { label: "低", tone: "neutral" },
  normal: { label: "常规", tone: "accent" },
  high: { label: "高", tone: "amber" },
  critical: { label: "紧急", tone: "rose" },
};

const COLUMN_TONE_DOT: Record<NonNullable<MissionKanbanColumn["tone"]>, string> = {
  accent: "bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)]",
  emerald: "bg-[var(--star-success)] shadow-[0_0_8px_var(--star-success)]",
  amber: "bg-[var(--star-warning)] shadow-[0_0_8px_var(--star-warning)]",
  rose: "bg-[var(--star-danger)] shadow-[0_0_8px_var(--star-danger)]",
  neutral: "bg-[var(--star-text-muted)]",
};

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  const hasCjk = /[\u4e00-\u9fff]/.test(trimmed);
  if (hasCjk) {
    return trimmed.length >= 2 ? trimmed.slice(-2) : trimmed;
  }
  return trimmed.slice(0, 2).toUpperCase();
}

function safeSetPointerCapture(el: Element | null, pointerId: number) {
  if (!el) return;
  try {
    if (typeof (el as HTMLElement).setPointerCapture === "function") {
      (el as HTMLElement).setPointerCapture(pointerId);
    }
  } catch {
    // Ignore unsupported or synthetic pointer capture errors
  }
}

function safeReleasePointerCapture(el: Element | null, pointerId: number) {
  if (!el) return;
  try {
    const htmlEl = el as HTMLElement;
    if (
      typeof htmlEl.hasPointerCapture === "function" &&
      typeof htmlEl.releasePointerCapture === "function" &&
      htmlEl.hasPointerCapture(pointerId)
    ) {
      htmlEl.releasePointerCapture(pointerId);
    }
  } catch {
    // Ignore unsupported or synthetic pointer capture errors
  }
}

function safeFocusNoScroll(el: HTMLElement | null) {
  if (!el || typeof el.focus !== "function") return;
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
}

function safeScrollIntoView(el: HTMLElement | null) {
  if (!el || typeof el.scrollIntoView !== "function") return;
  try {
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  } catch {
    // Ignore jsdom or unsupported options
  }
}

function moveCardInBoard(
  cards: MissionKanbanCard[],
  columns: MissionKanbanColumn[],
  cardId: string,
  targetColumnId: string,
  targetIndexInDest: number,
): MissionKanbanCard[] {
  const moving = cards.find((c) => c.id === cardId);
  if (!moving) return cards;

  const byCol = new Map<string, MissionKanbanCard[]>();
  const extraColIds: string[] = [];
  for (const col of columns) {
    byCol.set(col.id, []);
  }
  for (const card of cards) {
    if (card.id === cardId) continue;
    let bucket = byCol.get(card.columnId);
    if (!bucket) {
      bucket = [];
      byCol.set(card.columnId, bucket);
      extraColIds.push(card.columnId);
    }
    bucket.push(card);
  }

  let destBucket = byCol.get(targetColumnId);
  if (!destBucket) {
    destBucket = [];
    byCol.set(targetColumnId, destBucket);
    extraColIds.push(targetColumnId);
  }

  const clamped = Math.max(0, Math.min(targetIndexInDest, destBucket.length));
  const nextCard: MissionKanbanCard =
    moving.columnId === targetColumnId ? moving : { ...moving, columnId: targetColumnId };
  destBucket.splice(clamped, 0, nextCard);

  const result: MissionKanbanCard[] = [];
  for (const col of columns) {
    const bucket = byCol.get(col.id);
    if (bucket) result.push(...bucket);
  }
  for (const extraId of extraColIds) {
    const bucket = byCol.get(extraId);
    if (bucket) result.push(...bucket);
  }
  return result;
}

export function MissionKanban({
  columns,
  cards,
  onCardsChange,
  onAddCard,
  allowQuickAdd = true,
  showWipLimit = true,
  surface,
  ariaLabel = "任务看板",
  className,
}: MissionKanbanProps) {
  const { isReduced } = useStarMotion();
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;
  const isPlateSurface = effectiveSurface === "plate";

  const boardRef = useRef<HTMLDivElement | null>(null);
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const columnRefs = useRef<Map<string, HTMLElement>>(new Map());
  const listRefs = useRef<Map<string, HTMLUListElement>>(new Map());
  const cardRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const handleRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const quickAddInputRef = useRef<HTMLInputElement | null>(null);

  const activePointerIdRef = useRef<number | null>(null);
  const activeCaptureElRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<KanbanPointerDrag | null>(null);
  const latestPointRef = useRef<{ x: number; y: number } | null>(null);
  const autoscrollRafRef = useRef<number | null>(null);
  const isKeyboardMovingRef = useRef<boolean>(false);

  const columnsRef = useRef(columns);
  columnsRef.current = columns;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const [dragState, setDragState] = useState<KanbanPointerDrag | null>(null);
  const [keyboardGrab, setKeyboardGrab] = useState<KanbanKeyboardGrab | null>(null);
  const [focusedHandleId, setFocusedHandleId] = useState<string | null>(null);
  const [addingColumnId, setAddingColumnId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState<string>("");
  const [announcement, setAnnouncement] = useState<string>("");

  const keyboardGrabRef = useRef<KanbanKeyboardGrab | null>(null);
  keyboardGrabRef.current = keyboardGrab;

  const columnOptions = useMemo<OrbitSelectOption[]>(
    () =>
      columns.map((dest) => ({
        value: dest.id,
        label: dest.title,
        icon: (
          <span
            aria-hidden="true"
            className={cn(
              "inline-block h-1.5 w-1.5 rounded-full",
              COLUMN_TONE_DOT[dest.tone ?? "neutral"],
            )}
          />
        ),
      })),
    [columns],
  );

  const cardsByColumn = useMemo(() => {
    const map = new Map<string, MissionKanbanCard[]>();
    for (const col of columns) {
      map.set(col.id, []);
    }
    for (const card of cards) {
      const bucket = map.get(card.columnId);
      if (bucket) bucket.push(card);
    }
    return map;
  }, [columns, cards]);

  const cardsByColumnRef = useRef(cardsByColumn);
  cardsByColumnRef.current = cardsByColumn;

  const columnTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const col of columns) map.set(col.id, col.title);
    return map;
  }, [columns]);

  const toggleDraggingCursor = useCallback((active: boolean) => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle(DRAGGING_CURSOR_CLASS, active);
  }, []);

  const stopAutoscroll = useCallback(() => {
    if (autoscrollRafRef.current !== null && typeof window !== "undefined") {
      if (typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(autoscrollRafRef.current);
      }
      autoscrollRafRef.current = null;
    }
  }, []);

  const findColumnAtPoint = useCallback((clientX: number, clientY: number): string | null => {
    if (typeof document !== "undefined" && typeof document.elementFromPoint === "function") {
      const hit = document.elementFromPoint(clientX, clientY);
      const colEl = hit?.closest?.("[data-kanban-column-id]") as HTMLElement | null;
      const colId = colEl?.getAttribute("data-kanban-column-id");
      if (colId) return colId;
    }

    // Fallback: hit-test column bounding rects directly
    let found: string | null = null;
    columnRefs.current.forEach((node, id) => {
      if (found || typeof node.getBoundingClientRect !== "function") return;
      const rect = node.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        found = id;
      }
    });
    return found;
  }, []);

  const computeColumnInsertSlot = useCallback((columnId: string, clientY: number) => {
    const listEl = listRefs.current.get(columnId);
    const colCards = cardsByColumnRef.current.get(columnId) ?? [];
    if (!listEl || colCards.length === 0) {
      return { insertSlot: 0, indicatorTop: 4 };
    }

    const listRect = listEl.getBoundingClientRect();
    const pointerY = clientY - listRect.top + listEl.scrollTop;

    const entries: { start: number; end: number; mid: number }[] = [];
    for (const card of colCards) {
      const el = cardRefs.current.get(card.id);
      if (!el) continue;
      const start = el.offsetTop;
      const size = el.offsetHeight;
      entries.push({ start, end: start + size, mid: start + size / 2 });
    }

    if (entries.length === 0) {
      return { insertSlot: 0, indicatorTop: 4 };
    }

    let insertSlot = entries.length;
    for (let i = 0; i < entries.length; i += 1) {
      if (pointerY < entries[i].mid) {
        insertSlot = i;
        break;
      }
    }

    let indicatorTop = 0;
    if (insertSlot === 0) {
      indicatorTop = entries[0].start - 2;
    } else if (insertSlot >= entries.length) {
      indicatorTop = entries[entries.length - 1].end + 2;
    } else {
      indicatorTop = (entries[insertSlot - 1].end + entries[insertSlot].start) / 2;
    }

    return { insertSlot, indicatorTop };
  }, []);

  const cleanupPointerDrag = useCallback(() => {
    stopAutoscroll();
    if (activePointerIdRef.current !== null) {
      safeReleasePointerCapture(activeCaptureElRef.current, activePointerIdRef.current);
      activePointerIdRef.current = null;
    }
    activeCaptureElRef.current = null;
    dragRef.current = null;
    latestPointRef.current = null;
    toggleDraggingCursor(false);
    setDragState(null);
  }, [stopAutoscroll, toggleDraggingCursor]);

  const cancelPointerDrag = useCallback(
    (announce: boolean) => {
      const current = dragRef.current;
      if (!current) return;
      const card = cardsRef.current.find((c) => c.id === current.cardId);
      cleanupPointerDrag();
      if (announce && card) {
        setAnnouncement(`已取消拖拽，「${card.title}」保持原位。`);
      }
    },
    [cleanupPointerDrag],
  );

  const commitPointerDrag = useCallback(() => {
    const current = dragRef.current;
    if (!current) return;
    const allCards = cardsRef.current;
    const allCols = columnsRef.current;
    const card = allCards.find((c) => c.id === current.cardId);
    const colTitle = allCols.find((col) => col.id === current.targetColumnId)?.title ?? current.targetColumnId;

    const sameColumn = current.fromColumnId === current.targetColumnId;
    const targetIndex =
      sameColumn && current.insertSlot > current.fromIndex
        ? current.insertSlot - 1
        : current.insertSlot;

    cleanupPointerDrag();

    if (!card) return;
    if (sameColumn && targetIndex === current.fromIndex) {
      setAnnouncement(`「${card.title}」保持在「${colTitle}」第 ${current.fromIndex + 1} 位。`);
      return;
    }

    const nextCards = moveCardInBoard(allCards, allCols, card.id, current.targetColumnId, targetIndex);
    onCardsChange(nextCards);

    if (sameColumn) {
      setAnnouncement(`已将「${card.title}」在「${colTitle}」内移动至第 ${targetIndex + 1} 位。`);
    } else {
      setAnnouncement(`已将「${card.title}」移动至「${colTitle}」第 ${targetIndex + 1} 位。`);
    }
  }, [cleanupPointerDrag, onCardsChange]);

  const startAutoscroll = useCallback(() => {
    if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") return;
    const tick = () => {
      const current = dragRef.current;
      const pt = latestPointRef.current;
      if (!current || !pt) {
        autoscrollRafRef.current = null;
        return;
      }

      const track = scrollTrackRef.current;
      if (track && track.scrollWidth > track.clientWidth + 1 && typeof track.getBoundingClientRect === "function") {
        const rect = track.getBoundingClientRect();
        if (pt.x - rect.left < AUTOSCROLL_EDGE_PX) {
          track.scrollLeft -= Math.ceil(
            ((AUTOSCROLL_EDGE_PX - Math.max(0, pt.x - rect.left)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED,
          );
        } else if (rect.right - pt.x < AUTOSCROLL_EDGE_PX) {
          track.scrollLeft += Math.ceil(
            ((AUTOSCROLL_EDGE_PX - Math.max(0, rect.right - pt.x)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED,
          );
        }
      }

      const colList = listRefs.current.get(current.targetColumnId);
      if (colList && colList.scrollHeight > colList.clientHeight + 1 && typeof colList.getBoundingClientRect === "function") {
        const rect = colList.getBoundingClientRect();
        if (pt.y - rect.top < AUTOSCROLL_EDGE_PX) {
          colList.scrollTop -= Math.ceil(
            ((AUTOSCROLL_EDGE_PX - Math.max(0, pt.y - rect.top)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED,
          );
        } else if (rect.bottom - pt.y < AUTOSCROLL_EDGE_PX) {
          colList.scrollTop += Math.ceil(
            ((AUTOSCROLL_EDGE_PX - Math.max(0, rect.bottom - pt.y)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED,
          );
        }
      }

      autoscrollRafRef.current = window.requestAnimationFrame(tick);
    };

    if (autoscrollRafRef.current === null) {
      autoscrollRafRef.current = window.requestAnimationFrame(tick);
    }
  }, []);

  // Global listeners during pointer drag
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (event: PointerEvent) => {
      if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) return;
      const current = dragRef.current;
      if (!current) return;
      latestPointRef.current = { x: event.clientX, y: event.clientY };

      const targetColumnId = findColumnAtPoint(event.clientX, event.clientY) ?? current.targetColumnId;
      const { insertSlot, indicatorTop } = computeColumnInsertSlot(targetColumnId, event.clientY);

      const updated: KanbanPointerDrag = {
        ...current,
        targetColumnId,
        insertSlot,
        indicatorTop,
        clientX: event.clientX,
        clientY: event.clientY,
      };
      dragRef.current = updated;
      setDragState(updated);
    };

    const handleUp = (event: PointerEvent) => {
      if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) return;
      commitPointerDrag();
    };

    const handleCancel = (event: PointerEvent) => {
      if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) return;
      cancelPointerDrag(true);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelPointerDrag(true);
      }
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dragState !== null, cancelPointerDrag, commitPointerDrag, computeColumnInsertSlot, findColumnAtPoint]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAutoscroll();
      if (activePointerIdRef.current !== null) {
        safeReleasePointerCapture(activeCaptureElRef.current, activePointerIdRef.current);
        activePointerIdRef.current = null;
      }
      if (typeof document !== "undefined") {
        document.documentElement.classList.remove(DRAGGING_CURSOR_CLASS);
      }
    };
  }, [stopAutoscroll]);

  // Focus inline quick-add input when opened
  useEffect(() => {
    if (addingColumnId) {
      safeFocusNoScroll(quickAddInputRef.current);
    }
  }, [addingColumnId]);

  const refocusHandleSoon = useCallback((cardId: string) => {
    const restore = () => {
      const cardEl = cardRefs.current.get(cardId);
      const handleEl = handleRefs.current.get(cardId);
      safeScrollIntoView(cardEl ?? null);
      safeFocusNoScroll(handleEl ?? null);
      isKeyboardMovingRef.current = false;
    };
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(restore);
    } else {
      window.setTimeout(restore, 0);
    }
  }, []);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, card: MissionKanbanCard, colIndex: number) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (activePointerIdRef.current !== null) return;

      if (keyboardGrabRef.current) {
        setKeyboardGrab(null);
      }

      event.preventDefault();
      activePointerIdRef.current = event.pointerId;
      activeCaptureElRef.current = event.currentTarget;
      safeSetPointerCapture(event.currentTarget, event.pointerId);
      toggleDraggingCursor(true);

      latestPointRef.current = { x: event.clientX, y: event.clientY };
      const { insertSlot, indicatorTop } = computeColumnInsertSlot(card.columnId, event.clientY);

      const next: KanbanPointerDrag = {
        cardId: card.id,
        fromColumnId: card.columnId,
        fromIndex: colIndex,
        targetColumnId: card.columnId,
        insertSlot,
        indicatorTop,
        clientX: event.clientX,
        clientY: event.clientY,
      };
      dragRef.current = next;
      setDragState(next);
      setAnnouncement(
        `正在拖拽「${card.title}」，当前位于「${columnTitleMap.get(card.columnId) ?? card.columnId}」。按 Esc 取消。`,
      );
      startAutoscroll();
    },
    [columnTitleMap, computeColumnInsertSlot, startAutoscroll, toggleDraggingCursor],
  );

  const handleKeyDown = useCallback(
    (
      event: React.KeyboardEvent<HTMLButtonElement>,
      card: MissionKanbanCard,
      colIndex: number,
      columnIdx: number,
    ) => {
      const isGrabbed = keyboardGrab?.cardId === card.id;
      const col = columns[columnIdx];
      const colCards = cardsByColumn.get(card.columnId) ?? [];

      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (!isGrabbed) {
          setKeyboardGrab({
            cardId: card.id,
            originalCards: cards.slice(),
            originalColumnId: card.columnId,
            originalIndex: colIndex,
          });
          setAnnouncement(
            `已抓取「${card.title}」，位于「${col.title}」第 ${colIndex + 1} 位。↑↓ 同列调序，←→ 跨列移动，Space 落位，Esc 取消。`,
          );
        } else {
          setKeyboardGrab(null);
          setAnnouncement(`已落位「${card.title}」于「${col.title}」第 ${colIndex + 1} 位。`);
        }
        return;
      }

      if (!isGrabbed) return;

      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const delta = event.key === "ArrowUp" ? -1 : 1;
        const targetIndex = Math.max(0, Math.min(colCards.length - 1, colIndex + delta));
        if (targetIndex === colIndex) {
          setAnnouncement(`「${card.title}」已处于「${col.title}」${targetIndex === 0 ? "顶部" : "底部"}。`);
          return;
        }
        isKeyboardMovingRef.current = true;
        const nextCards = moveCardInBoard(cards, columns, card.id, card.columnId, targetIndex);
        onCardsChange(nextCards);
        setAnnouncement(`已将「${card.title}」在「${col.title}」内移动至第 ${targetIndex + 1} 位。`);
        refocusHandleSoon(card.id);
        return;
      }

      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const delta = event.key === "ArrowLeft" ? -1 : 1;
        const nextColIdx = columnIdx + delta;
        if (nextColIdx < 0 || nextColIdx >= columns.length) {
          setAnnouncement(`已处于看板${delta < 0 ? "最左" : "最右"}列。`);
          return;
        }
        const targetCol = columns[nextColIdx];
        const targetColCards = cardsByColumn.get(targetCol.id) ?? [];
        const targetIndex = Math.min(colIndex, targetColCards.length);
        isKeyboardMovingRef.current = true;
        const nextCards = moveCardInBoard(cards, columns, card.id, targetCol.id, targetIndex);
        onCardsChange(nextCards);
        setAnnouncement(`已将「${card.title}」移至「${targetCol.title}」第 ${targetIndex + 1} 位。`);
        refocusHandleSoon(card.id);
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        const origTitle = columnTitleMap.get(keyboardGrab.originalColumnId) ?? keyboardGrab.originalColumnId;
        isKeyboardMovingRef.current = true;
        setKeyboardGrab(null);
        onCardsChange(keyboardGrab.originalCards.slice());
        setAnnouncement(`已取消移动，「${card.title}」已恢复至「${origTitle}」第 ${keyboardGrab.originalIndex + 1} 位。`);
        refocusHandleSoon(card.id);
      }
    },
    [cards, cardsByColumn, columnTitleMap, columns, keyboardGrab, onCardsChange, refocusHandleSoon],
  );

  const handleSelectMoveColumn = useCallback(
    (card: MissionKanbanCard, targetColumnId: string) => {
      if (targetColumnId === card.columnId) return;
      const targetCards = cardsByColumn.get(targetColumnId) ?? [];
      const nextCards = moveCardInBoard(cards, columns, card.id, targetColumnId, targetCards.length);
      onCardsChange(nextCards);
      const targetTitle = columnTitleMap.get(targetColumnId) ?? targetColumnId;
      setAnnouncement(`已将「${card.title}」移至「${targetTitle}」。`);
    },
    [cards, cardsByColumn, columnTitleMap, columns, onCardsChange],
  );

  const commitQuickAdd = useCallback(
    (columnId: string) => {
      const trimmed = draftTitle.trim();
      if (!trimmed) return;
      if (onAddCard) {
        onAddCard(columnId, trimmed);
      } else {
        const newCard: MissionKanbanCard = {
          id: `kanban-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          columnId,
          title: trimmed,
          priority: "normal",
        };
        onCardsChange([...cards, newCard]);
      }
      const colTitle = columnTitleMap.get(columnId) ?? columnId;
      setAnnouncement(`已在「${colTitle}」新增任务「${trimmed}」。`);
      setDraftTitle("");
      setAddingColumnId(null);
    },
    [cards, columnTitleMap, draftTitle, onAddCard, onCardsChange],
  );

  const draggingCard = dragState ? cards.find((c) => c.id === dragState.cardId) : null;
  const activeHintText = keyboardGrab
    ? "↑↓ 调序 · ←→ 跨列 · Space 落位 · Esc 取消"
    : focusedHandleId
      ? "Space 抓取移动"
      : null;

  return (
    <div
      ref={boardRef}
      role="region"
      aria-label={ariaLabel}
      data-mission-kanban=""
      data-surface={surface}
      className={cn("min-w-0 w-full", className)}
    >
      {/* Polite live region for screen reader announcements */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {/* Visible keyboard hint strip when a card handle is focused or grabbed */}
      {activeHintText ? (
        <div
          data-kanban-hint=""
          className={cn(
            "mb-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
            "border-[color-mix(in_oklab,var(--star-accent)_38%,var(--star-border))]",
            "bg-[color-mix(in_oklab,var(--star-accent)_10%,var(--star-surface-elevated))]",
            "text-[var(--star-text-muted)]",
            keyboardGrab && "text-[var(--star-text)] shadow-[0_0_16px_-6px_var(--star-accent)]",
            "forced-colors:border-[Highlight] forced-colors:text-[CanvasText]",
          )}
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[var(--star-accent)] forced-colors:bg-[Highlight]"
          />
          <span>{activeHintText}</span>
        </div>
      ) : null}

      {/* Contained horizontal scroll track so mobile 390px has 0px page overflow */}
      <div ref={scrollTrackRef} className="min-w-0 w-full overflow-x-auto pb-2">
        <div
          className={cn(
            "flex min-w-0 items-stretch",
            isPlateSurface ? "gap-3.5" : "gap-3.5 lg:gap-0",
          )}
        >
          {columns.map((column, columnIdx) => {
            const colCards = cardsByColumn.get(column.id) ?? [];
            const tone = column.tone ?? "neutral";
            const count = colCards.length;
            const hasLimit = showWipLimit && typeof column.wipLimit === "number" && column.wipLimit > 0;
            const isAtLimit = hasLimit && count === column.wipLimit;
            const isOverLimit = hasLimit && count > column.wipLimit!;
            const isDropTarget = dragState?.targetColumnId === column.id;
            const isAdding = addingColumnId === column.id;
            const isLastColumn = columnIdx === columns.length - 1;

            return (
              <section
                key={column.id}
                data-kanban-column-id={column.id}
                data-surface={surface}
                data-drop-target={isDropTarget ? "true" : undefined}
                aria-label={`${column.title} 列，${count} 项任务${hasLimit ? `，WIP 上限 ${column.wipLimit}` : ""}`}
                ref={(node) => {
                  if (node) columnRefs.current.set(column.id, node);
                  else columnRefs.current.delete(column.id);
                }}
                className={cn(
                  "relative flex min-h-[260px] w-[272px] shrink-0 flex-col sm:w-[292px] lg:flex-1 lg:min-w-[260px]",
                  !isReduced && "transition-[border-color,box-shadow,background-color] duration-180 ease-[var(--star-ease)]",
                  isPlateSurface
                    ? [
                        "rounded-[calc(var(--star-radius)+2px)] border p-3",
                        "border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_86%,var(--star-surface))]",
                        isOverLimit && "border-[color-mix(in_oklab,var(--star-danger)_52%,var(--star-border))]",
                        isAtLimit && !isDropTarget && "border-[color-mix(in_oklab,var(--star-warning)_44%,var(--star-border))]",
                        isDropTarget && [
                          "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_6%,var(--star-bg-elevated))]",
                          "shadow-[0_0_0_1px_color-mix(in_oklab,var(--star-accent)_40%,transparent),0_0_28px_-12px_var(--star-accent)]",
                          "forced-colors:border-[Highlight]",
                        ],
                      ]
                    : [
                        "p-3 lg:px-3.5",
                        !isLastColumn && "lg:border-r lg:border-dashed lg:border-[var(--star-hairline)]",
                        isDropTarget && [
                          "bg-[color-mix(in_oklab,var(--star-accent)_6%,transparent)]",
                          "forced-colors:outline forced-colors:outline-1 forced-colors:outline-[Highlight]",
                        ],
                      ],
                )}
              >
                {/* Open star-atlas top fading hairline (void / glass modes) */}
                {!isPlateSurface ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute inset-x-0 top-0 h-px forced-colors:bg-[CanvasText]",
                      !isDropTarget && !isOverLimit && !isAtLimit && "star-fading-hairline",
                    )}
                    style={
                      isDropTarget
                        ? {
                            background:
                              "linear-gradient(90deg, transparent, var(--star-accent) 20%, var(--star-spark) 50%, var(--star-accent) 80%, transparent)",
                            boxShadow: "0 0 12px color-mix(in oklab, var(--star-accent) 55%, transparent)",
                          }
                        : isOverLimit
                          ? {
                              background:
                                "linear-gradient(90deg, transparent, color-mix(in oklab, var(--star-danger) 75%, transparent) 22%, var(--star-danger) 50%, color-mix(in oklab, var(--star-danger) 75%, transparent) 78%, transparent)",
                            }
                          : isAtLimit
                            ? {
                                background:
                                  "linear-gradient(90deg, transparent, color-mix(in oklab, var(--star-warning) 68%, transparent) 22%, var(--star-warning) 50%, color-mix(in oklab, var(--star-warning) 68%, transparent) 78%, transparent)",
                              }
                            : undefined
                    }
                  />
                ) : null}

                {/* Column header */}
                <header
                  className={cn(
                    "relative flex items-start justify-between gap-2 pb-2.5",
                    isPlateSurface && "border-b border-[var(--star-hairline)]",
                    hasLimit ? "mb-1.5" : "mb-3",
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn("h-2 w-2 shrink-0 rounded-full", COLUMN_TONE_DOT[tone])}
                      />
                      <h3 className="truncate text-[13px] font-semibold text-[var(--star-text)]">
                        {column.title}
                      </h3>
                    </div>
                    {column.description ? (
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--star-text-faint)]">
                        {column.description}
                      </p>
                    ) : null}
                  </div>

                  <span
                    data-kanban-wip-status={
                      isOverLimit ? "exceeded" : isAtLimit ? "limit" : "ok"
                    }
                    className={cn(
                      "font-star-mono inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums",
                      isOverLimit
                        ? "border-[color-mix(in_oklab,var(--star-danger)_50%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_15%,transparent)] text-[color-mix(in_oklab,var(--star-danger)_78%,var(--star-text))]"
                        : isAtLimit
                          ? "border-[color-mix(in_oklab,var(--star-warning)_45%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_15%,transparent)] text-[color-mix(in_oklab,var(--star-warning)_78%,var(--star-text))]"
                          : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
                      "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                    )}
                    title={
                      isOverLimit
                        ? `已超出 WIP 上限（${count}/${column.wipLimit}）`
                        : isAtLimit
                          ? `已达 WIP 上限（${count}/${column.wipLimit}）`
                          : undefined
                    }
                  >
                    {hasLimit ? `${count}/${column.wipLimit}` : `${count}`}
                  </span>
                  {!isPlateSurface ? (
                    <span
                      aria-hidden="true"
                      className="star-fading-hairline pointer-events-none absolute inset-x-0 bottom-0"
                    />
                  ) : null}
                </header>

                {/* Kessler Orbital Congestion Gauge */}
                {hasLimit ? (() => {
                  const limit = column.wipLimit!;
                  const nominalSlots = Math.min(limit, 12);
                  const filledNominal =
                    limit <= 12
                      ? Math.min(count, nominalSlots)
                      : Math.min(nominalSlots, Math.round((count / limit) * nominalSlots));
                  const overflowTicks = isOverLimit ? Math.min(count - limit, 4) : 0;
                  const gaugeStatus = isOverLimit ? "exceeded" : isAtLimit ? "limit" : "ok";

                  return (
                    <div
                      aria-hidden="true"
                      data-kessler-gauge={gaugeStatus}
                      className="mb-2.5 flex items-center gap-[3px] px-0.5 forced-colors:hidden"
                    >
                      {Array.from({ length: nominalSlots }).map((_, idx) => {
                        const filled = idx < filledNominal;
                        return (
                          <span
                            key={idx}
                            className={cn(
                              "h-[3px] flex-1 rounded-full",
                              !isReduced && "transition-[background-color,opacity,box-shadow] duration-200",
                              filled
                                ? isOverLimit
                                  ? "bg-[var(--star-danger)] shadow-[0_0_6px_color-mix(in_oklab,var(--star-danger)_65%,transparent)]"
                                  : isAtLimit
                                    ? "bg-[var(--star-warning)] shadow-[0_0_6px_color-mix(in_oklab,var(--star-warning)_55%,transparent)]"
                                    : "bg-[var(--star-accent)] shadow-[0_0_5px_color-mix(in_oklab,var(--star-accent)_45%,transparent)]"
                                : "bg-[var(--star-hairline-strong)] opacity-55",
                            )}
                          />
                        );
                      })}
                      {overflowTicks > 0 ? (
                        <span className="ml-0.5 flex shrink-0 items-center gap-[2px]">
                          {Array.from({ length: overflowTicks }).map((_, idx) => (
                            <span
                              key={`ov-${idx}`}
                              className={cn(
                                "h-[5px] w-[3px] -skew-x-[20deg] rounded-[1px] bg-[var(--star-danger)] shadow-[0_0_6px_var(--star-danger)]",
                                !isReduced && "animate-pulse",
                              )}
                            />
                          ))}
                        </span>
                      ) : null}
                    </div>
                  );
                })() : null}

                {/* Cards list */}
                <ul
                  role="list"
                  ref={(node) => {
                    if (node) listRefs.current.set(column.id, node);
                    else listRefs.current.delete(column.id);
                  }}
                  className="relative m-0 flex flex-1 list-none flex-col gap-2.5 overflow-y-auto p-0"
                >
                  {colCards.length === 0 ? (
                    <li
                      className={cn(
                        "flex min-h-[76px] items-center justify-center rounded-[var(--star-radius)] border border-dashed px-3 py-4 text-center text-[12px] text-[var(--star-text-faint)]",
                        isDropTarget
                          ? "border-[var(--star-accent)] text-[var(--star-accent)]"
                          : "border-[var(--star-hairline-strong)]",
                      )}
                    >
                      {isDropTarget ? "松开以放入此列" : "暂无任务"}
                    </li>
                  ) : null}

                  {colCards.map((card, colIndex) => {
                    const isDragging = dragState?.cardId === card.id;
                    const isGrabbed = keyboardGrab?.cardId === card.id;
                    const priorityMeta = card.priority ? PRIORITY_META[card.priority] : null;

                    return (
                      <li
                        key={card.id}
                        data-kanban-card-id={card.id}
                        data-dragging={isDragging ? "true" : undefined}
                        data-keyboard-grabbed={isGrabbed ? "true" : undefined}
                        ref={(node) => {
                          if (node) cardRefs.current.set(card.id, node);
                          else cardRefs.current.delete(card.id);
                        }}
                        style={
                          isDragging
                            ? {
                                borderStyle: "dashed",
                                borderColor: "var(--star-accent)",
                              }
                            : isGrabbed
                              ? {
                                  borderColor: "var(--star-accent)",
                                  backgroundColor:
                                    "color-mix(in oklab, var(--star-accent) 10%, var(--star-surface-elevated))",
                                  boxShadow:
                                    "0 0 0 1px var(--star-accent), 0 0 22px -8px var(--star-accent)",
                                }
                              : undefined
                        }
                        className={cn(
                          "star-surface-card group relative rounded-[var(--star-radius)] p-3 text-[var(--star-text)]",
                          !isReduced && "transition-[border-color,background-color,box-shadow,opacity] duration-150 ease-[var(--star-ease)]",
                          isDragging && "opacity-35",
                          isGrabbed && "forced-colors:border-[Highlight]",
                        )}
                      >
                        {/* Card top row: drag handle + title + priority */}
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            ref={(node) => {
                              if (node) handleRefs.current.set(card.id, node);
                              else handleRefs.current.delete(card.id);
                            }}
                            aria-pressed={isGrabbed}
                            aria-label={
                              isGrabbed
                                ? `已抓取「${card.title}」，按方向键移动，Space 落位，Esc 取消`
                                : `拖拽或按 Space 移动「${card.title}」`
                            }
                            style={{
                              touchAction: "none",
                              WebkitUserSelect: "none",
                              userSelect: "none",
                            }}
                            onPointerDown={(e) => handlePointerDown(e, card, colIndex)}
                            onKeyDown={(e) => handleKeyDown(e, card, colIndex, columnIdx)}
                            onFocus={() => setFocusedHandleId(card.id)}
                            onBlur={(e) => {
                              if (isKeyboardMovingRef.current) return;
                              const nextTarget = e.relatedTarget as Node | null;
                              if (nextTarget && boardRef.current?.contains(nextTarget)) {
                                setFocusedHandleId(null);
                                return;
                              }
                              setFocusedHandleId(null);
                              if (keyboardGrabRef.current?.cardId === card.id) {
                                setKeyboardGrab(null);
                                setAnnouncement(`已落位「${card.title}」。`);
                              }
                            }}
                            className={cn(
                              "mt-0.5 flex h-6 w-6 shrink-0 cursor-grab items-center justify-center rounded-[var(--star-radius-sm)] border border-transparent text-[var(--star-text-faint)] active:cursor-grabbing",
                              "hover:border-[var(--star-border-strong)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)]",
                              (isDragging || isGrabbed) && "text-[var(--star-accent)]",
                              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
                            )}
                          >
                            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[13px] leading-snug font-medium text-[var(--star-text)]">
                                {card.title}
                              </span>
                              {priorityMeta ? (
                                <StarBadge
                                  variant="spark"
                                  tone={priorityMeta.tone}
                                  size="sm"
                                  className="shrink-0"
                                >
                                  {priorityMeta.label}
                                </StarBadge>
                              ) : null}
                            </div>

                            {card.description ? (
                              <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--star-text-muted)]">
                                {card.description}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {/* Tags */}
                        {card.tags && card.tags.length > 0 ? (
                          <div className="mt-2.5 flex flex-wrap gap-1.5 pl-8">
                            {card.tags.map((tag) => (
                              <StarBadge key={tag} variant="coordinate" tone="neutral" size="sm">
                                {tag}
                              </StarBadge>
                            ))}
                          </div>
                        ) : null}

                        {/* Footer meta + accessible column move action */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--star-hairline)] pt-2 pl-8">
                          <div className="flex min-w-0 items-center gap-2">
                            {card.assignee ? (
                              <span
                                title={card.assignee}
                                aria-label={`负责人 ${card.assignee}`}
                                className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_oklab,var(--star-accent)_35%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] px-1 text-[10px] font-semibold text-[var(--star-text)]"
                              >
                                {getInitials(card.assignee)}
                              </span>
                            ) : null}

                            {card.dueLabel ? (
                              <span className="font-star-mono inline-flex items-center gap-1 text-[11px] text-[var(--star-text-faint)]">
                                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>{card.dueLabel}</span>
                              </span>
                            ) : null}
                          </div>

                          {columns.length > 1 ? (
                            <OrbitSelect
                              size="xs"
                              aria-label={`移动「${card.title}」到列`}
                              value={card.columnId}
                              options={columnOptions}
                              onValueChange={(nextColId) => handleSelectMoveColumn(card, nextColId)}
                              className="w-auto max-w-[132px] min-w-[88px] shrink-0"
                            />
                          ) : null}
                        </div>
                      </li>
                    );
                  })}

                  {/* Drop indicator line with Lagrangian Gravitational Capture Brackets */}
                  {isDropTarget ? (
                    <li
                      aria-hidden="true"
                      data-kanban-drop-indicator=""
                      className="pointer-events-none absolute inset-x-0 z-20 h-[2px] list-none forced-colors:bg-[Highlight]"
                      style={{
                        top: `${dragState.indicatorTop}px`,
                        background: "var(--star-drop-marker, var(--star-accent))",
                        boxShadow:
                          "0 0 10px var(--star-drop-marker, var(--star-accent)), 0 0 2px var(--star-spark)",
                      }}
                    >
                      {/* Left inward-curving capture bracket */}
                      <svg
                        viewBox="0 0 12 24"
                        className="absolute -left-1.5 top-1/2 h-6 w-3 -translate-y-1/2 overflow-visible"
                      >
                        <path
                          d="M 9 1 Q 1 12 9 23"
                          fill="none"
                          stroke="var(--star-drop-marker, var(--star-accent))"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          className="forced-colors:stroke-[Highlight]"
                        />
                        <circle
                          cx="5"
                          cy="12"
                          r="2.2"
                          fill="var(--star-spark)"
                          className="forced-colors:fill-[Highlight]"
                        />
                      </svg>
                      {/* Center L0 star spark */}
                      <svg
                        viewBox="0 0 16 16"
                        className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 overflow-visible"
                        style={
                          isReduced
                            ? undefined
                            : {
                                filter:
                                  "drop-shadow(0 0 6px var(--star-drop-marker, var(--star-accent)))",
                              }
                        }
                      >
                        <path
                          d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
                          fill="var(--star-spark)"
                          className="forced-colors:fill-[Highlight]"
                        />
                      </svg>
                      {/* Right inward-curving capture bracket */}
                      <svg
                        viewBox="0 0 12 24"
                        className="absolute -right-1.5 top-1/2 h-6 w-3 -translate-y-1/2 overflow-visible"
                      >
                        <path
                          d="M 3 1 Q 11 12 3 23"
                          fill="none"
                          stroke="var(--star-drop-marker, var(--star-accent))"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          className="forced-colors:stroke-[Highlight]"
                        />
                        <circle
                          cx="7"
                          cy="12"
                          r="2.2"
                          fill="var(--star-spark)"
                          className="forced-colors:fill-[Highlight]"
                        />
                      </svg>
                    </li>
                  ) : null}
                </ul>

                {/* Inline quick-add per column */}
                {allowQuickAdd ? (
                  <div className="mt-3 pt-2 border-t border-[var(--star-hairline)]">
                    {isAdding ? (
                      <form
                        className="flex flex-col gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitQuickAdd(column.id);
                        }}
                      >
                        <input
                          ref={quickAddInputRef}
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              // Guard IME composition so confirming CJK text does not submit prematurely
                              if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) {
                                e.preventDefault();
                                return;
                              }
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              e.stopPropagation();
                              setAddingColumnId(null);
                              setDraftTitle("");
                            }
                          }}
                          placeholder="输入任务标题…"
                          aria-label={`在「${column.title}」新增任务`}
                          className={cn(
                            "w-full rounded-[var(--star-radius-control)] border px-2.5 py-1.5 text-[12px]",
                            "border-[var(--star-border-strong)] bg-[var(--star-bg)] text-[var(--star-text)] placeholder:text-[var(--star-text-faint)]",
                            "focus-visible:border-[var(--star-accent)] focus-visible:outline-none",
                          )}
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAddingColumnId(null);
                              setDraftTitle("");
                            }}
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[var(--star-radius-sm)] border border-[var(--star-border)] px-2 text-[11px] text-[var(--star-text-muted)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-[var(--star-accent)]"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                            <span>取消</span>
                          </button>
                          <button
                            type="submit"
                            disabled={!draftTitle.trim()}
                            className={cn(
                              "inline-flex h-7 cursor-pointer items-center rounded-[var(--star-radius-sm)] px-2.5 text-[11px] font-medium",
                              "bg-[var(--star-accent)] text-[var(--star-accent-fg)]",
                              "disabled:cursor-not-allowed disabled:opacity-45",
                              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
                            )}
                          >
                            添加
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingColumnId(column.id);
                          setDraftTitle("");
                        }}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[var(--star-radius-control)] border border-dashed border-[var(--star-hairline-strong)] py-1.5 text-[12px] text-[var(--star-text-muted)]",
                          "hover:border-[var(--star-accent)] hover:bg-[color-mix(in_oklab,var(--star-accent)_8%,transparent)] hover:text-[var(--star-text)]",
                          "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
                        )}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>新增任务</span>
                      </button>
                    )}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>

      {/* Floating drag preview following pointer */}
      {dragState && draggingCard ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none fixed z-50 w-[256px] rounded-[var(--star-radius)] border p-3",
            "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] text-[var(--star-text)]",
            "shadow-[0_22px_50px_-14px_rgba(0,0,0,0.85),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_48%,transparent)]",
            !isReduced && "scale-[1.02]",
            "forced-colors:border-[Highlight]",
          )}
          style={{
            left: `${dragState.clientX + 12}px`,
            top: `${dragState.clientY + 12}px`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[13px] leading-snug font-medium text-[var(--star-text)]">
              {draggingCard.title}
            </span>
            {draggingCard.priority ? (
              <StarBadge
                variant="spark"
                tone={PRIORITY_META[draggingCard.priority].tone}
                size="sm"
              >
                {PRIORITY_META[draggingCard.priority].label}
              </StarBadge>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
