import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { GripHorizontal, GripVertical } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface OrbitalSortableItem {
  id: string;
  label?: string;
}

export interface OrbitalSortableProps<T extends OrbitalSortableItem = OrbitalSortableItem> {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (
    item: T,
    index: number,
    meta: { isDragging: boolean; isKeyboardGrabbed: boolean },
  ) => React.ReactNode;
  orientation?: "vertical" | "horizontal";
  ariaLabel?: string;
  className?: string;
  itemClassName?: string;
  disabled?: boolean;
}

interface PointerDragState {
  itemId: string;
  fromIndex: number;
  /** Insertion slot in [0..items.length] relative to current unshuffled list */
  insertSlot: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  indicatorOffset: number;
  indicatorCrossSize: number;
  indicatorCrossOffset: number;
}

interface KeyboardGrabState {
  itemId: string;
  originalItems: OrbitalSortableItem[];
  originalIndex: number;
}

const DRAGGING_CURSOR_CLASS = "star-dragging-cursor";
const AUTOSCROLL_EDGE_PX = 48;
const AUTOSCROLL_MAX_SPEED = 14;

function getItemLabel(item: OrbitalSortableItem): string {
  if (typeof item.label === "string" && item.label.trim().length > 0) {
    return item.label.trim();
  }
  const maybeTitle = (item as { title?: unknown }).title;
  if (typeof maybeTitle === "string" && maybeTitle.trim().length > 0) {
    return maybeTitle.trim();
  }
  return item.id;
}

function arrayMove<T>(list: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return list.slice();
  if (fromIndex >= list.length || toIndex >= list.length) return list.slice();
  const next = list.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function safeSetPointerCapture(el: Element | null, pointerId: number) {
  if (!el) return;
  try {
    if (typeof (el as HTMLElement).setPointerCapture === "function") {
      (el as HTMLElement).setPointerCapture(pointerId);
    }
  } catch {
    // Ignore unsupported or synthetic pointer capture errors (e.g. jsdom)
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

function findScrollableAncestor(el: HTMLElement | null, horizontal: boolean): HTMLElement | null {
  let node: HTMLElement | null = el;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = typeof window.getComputedStyle === "function" ? window.getComputedStyle(node) : null;
    if (style) {
      if (horizontal) {
        const overflowX = style.overflowX;
        if ((overflowX === "auto" || overflowX === "scroll") && node.scrollWidth > node.clientWidth + 1) {
          return node;
        }
      } else {
        const overflowY = style.overflowY;
        if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight + 1) {
          return node;
        }
      }
    }
    node = node.parentElement;
  }
  return null;
}

export function OrbitalSortable<T extends OrbitalSortableItem = OrbitalSortableItem>({
  items,
  onChange,
  renderItem,
  orientation = "vertical",
  ariaLabel = "可排序星轨列表",
  className,
  itemClassName,
  disabled = false,
}: OrbitalSortableProps<T>) {
  const { isReduced } = useStarMotion();
  const isHorizontal = orientation === "horizontal";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const handleRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const activePointerIdRef = useRef<number | null>(null);
  const activeCaptureElRef = useRef<HTMLElement | null>(null);
  const pointerStateRef = useRef<PointerDragState | null>(null);
  const latestPointerClientRef = useRef<{ x: number; y: number } | null>(null);
  const autoscrollRafRef = useRef<number | null>(null);
  const isKeyboardMovingRef = useRef<boolean>(false);
  const itemsRef = useRef<T[]>(items);
  itemsRef.current = items;

  // FLIP animation tracking
  const prevRectsRef = useRef<Map<string, DOMRect> | null>(null);

  const [dragState, setDragState] = useState<PointerDragState | null>(null);
  const [keyboardGrab, setKeyboardGrab] = useState<KeyboardGrabState | null>(null);
  const [focusedHandleId, setFocusedHandleId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string>("");

  const keyboardGrabRef = useRef<KeyboardGrabState | null>(null);
  keyboardGrabRef.current = keyboardGrab;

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

  const captureFlipRects = useCallback(() => {
    if (isReduced) {
      prevRectsRef.current = null;
      return;
    }
    const snapshot = new Map<string, DOMRect>();
    itemRefs.current.forEach((node, id) => {
      if (typeof node.getBoundingClientRect === "function") {
        snapshot.set(id, node.getBoundingClientRect());
      }
    });
    prevRectsRef.current = snapshot;
  }, [isReduced]);

  // Run FLIP animations after items reorder
  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    prevRectsRef.current = null;
    if (!prevRects || isReduced) return;

    itemRefs.current.forEach((node, id) => {
      const prev = prevRects.get(id);
      if (!prev || typeof node.getBoundingClientRect !== "function") return;
      const next = node.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      node.style.transition = "none";
      node.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      // Force layout flush so the transition picks up the inverted start transform
      void node.offsetHeight;
      node.style.transition = "transform 240ms var(--star-ease, cubic-bezier(0.22, 1, 0.36, 1))";
      node.style.transform = "translate3d(0, 0, 0)";

      const onEnd = () => {
        node.style.transition = "";
        node.style.transform = "";
      };
      node.addEventListener("transitionend", onEnd, { once: true });
      window.setTimeout(onEnd, 320);
    });
  }, [items, isReduced]);

  const computeDropSlot = useCallback(
    (clientX: number, clientY: number) => {
      const listEl = listRef.current;
      const currentItems = itemsRef.current;
      if (!listEl || currentItems.length === 0) {
        return { insertSlot: 0, indicatorOffset: 0, indicatorCrossSize: 0, indicatorCrossOffset: 0 };
      }

      const listRect = listEl.getBoundingClientRect();
      const pointerPos = isHorizontal
        ? clientX - listRect.left + listEl.scrollLeft
        : clientY - listRect.top + listEl.scrollTop;

      const entries: { el: HTMLLIElement; start: number; end: number; mid: number; crossOffset: number; crossSize: number }[] = [];
      for (const item of currentItems) {
        const el = itemRefs.current.get(item.id);
        if (!el) continue;
        if (isHorizontal) {
          const start = el.offsetLeft;
          const size = el.offsetWidth;
          entries.push({
            el,
            start,
            end: start + size,
            mid: start + size / 2,
            crossOffset: el.offsetTop,
            crossSize: el.offsetHeight,
          });
        } else {
          const start = el.offsetTop;
          const size = el.offsetHeight;
          entries.push({
            el,
            start,
            end: start + size,
            mid: start + size / 2,
            crossOffset: el.offsetLeft,
            crossSize: el.offsetWidth,
          });
        }
      }

      if (entries.length === 0) {
        return { insertSlot: 0, indicatorOffset: 0, indicatorCrossSize: 0, indicatorCrossOffset: 0 };
      }

      let insertSlot = entries.length;
      for (let i = 0; i < entries.length; i += 1) {
        if (pointerPos < entries[i].mid) {
          insertSlot = i;
          break;
        }
      }

      let indicatorOffset = 0;
      if (insertSlot === 0) {
        indicatorOffset = entries[0].start - 2;
      } else if (insertSlot >= entries.length) {
        indicatorOffset = entries[entries.length - 1].end + 2;
      } else {
        indicatorOffset = (entries[insertSlot - 1].end + entries[insertSlot].start) / 2;
      }

      const refEntry = entries[Math.min(insertSlot, entries.length - 1)];
      return {
        insertSlot,
        indicatorOffset,
        indicatorCrossSize: refEntry.crossSize,
        indicatorCrossOffset: refEntry.crossOffset,
      };
    },
    [isHorizontal],
  );

  const cleanupPointerDrag = useCallback(() => {
    stopAutoscroll();
    if (activePointerIdRef.current !== null) {
      safeReleasePointerCapture(activeCaptureElRef.current, activePointerIdRef.current);
      activePointerIdRef.current = null;
    }
    activeCaptureElRef.current = null;
    pointerStateRef.current = null;
    latestPointerClientRef.current = null;
    toggleDraggingCursor(false);
    setDragState(null);
  }, [stopAutoscroll, toggleDraggingCursor]);

  const cancelPointerDrag = useCallback(
    (announceCancel: boolean) => {
      const current = pointerStateRef.current;
      if (!current) return;
      const item = itemsRef.current.find((entry) => entry.id === current.itemId);
      cleanupPointerDrag();
      if (announceCancel && item) {
        setAnnouncement(`已取消拖拽，「${getItemLabel(item)}」保持在第 ${current.fromIndex + 1} 项。`);
      }
    },
    [cleanupPointerDrag],
  );

  const commitPointerDrag = useCallback(() => {
    const current = pointerStateRef.current;
    if (!current) return;
    const currentItems = itemsRef.current;
    const item = currentItems.find((entry) => entry.id === current.itemId);
    const fromIndex = currentItems.findIndex((entry) => entry.id === current.itemId);
    const rawSlot = current.insertSlot;
    const toIndex = rawSlot > fromIndex ? rawSlot - 1 : rawSlot;

    cleanupPointerDrag();

    if (fromIndex === -1 || toIndex === fromIndex) {
      if (item && fromIndex !== -1) {
        setAnnouncement(`「${getItemLabel(item)}」保持在第 ${fromIndex + 1} 项。`);
      }
      return;
    }

    const clampedTarget = Math.max(0, Math.min(toIndex, currentItems.length - 1));
    captureFlipRects();
    const nextItems = arrayMove(currentItems, fromIndex, clampedTarget);
    onChange(nextItems);
    if (item) {
      setAnnouncement(
        `已将「${getItemLabel(item)}」移动到第 ${clampedTarget + 1} 项，共 ${currentItems.length} 项。`,
      );
    }
  }, [captureFlipRects, cleanupPointerDrag, onChange]);

  const startAutoscrollLoop = useCallback(() => {
    if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
      return;
    }
    const tick = () => {
      const current = pointerStateRef.current;
      const pt = latestPointerClientRef.current;
      if (!current || !pt) {
        autoscrollRafRef.current = null;
        return;
      }

      const scroller = findScrollableAncestor(listRef.current, isHorizontal);
      if (scroller && typeof scroller.getBoundingClientRect === "function") {
        const rect = scroller.getBoundingClientRect();
        let delta = 0;
        if (isHorizontal) {
          const distStart = pt.x - rect.left;
          const distEnd = rect.right - pt.x;
          if (distStart < AUTOSCROLL_EDGE_PX) {
            delta = -Math.ceil(((AUTOSCROLL_EDGE_PX - Math.max(0, distStart)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED);
          } else if (distEnd < AUTOSCROLL_EDGE_PX) {
            delta = Math.ceil(((AUTOSCROLL_EDGE_PX - Math.max(0, distEnd)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED);
          }
          if (delta !== 0) {
            scroller.scrollLeft += delta;
          }
        } else {
          const distStart = pt.y - rect.top;
          const distEnd = rect.bottom - pt.y;
          if (distStart < AUTOSCROLL_EDGE_PX) {
            delta = -Math.ceil(((AUTOSCROLL_EDGE_PX - Math.max(0, distStart)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED);
          } else if (distEnd < AUTOSCROLL_EDGE_PX) {
            delta = Math.ceil(((AUTOSCROLL_EDGE_PX - Math.max(0, distEnd)) / AUTOSCROLL_EDGE_PX) * AUTOSCROLL_MAX_SPEED);
          }
          if (delta !== 0) {
            scroller.scrollTop += delta;
          }
        }

        if (delta !== 0) {
          const slot = computeDropSlot(pt.x, pt.y);
          const updated: PointerDragState = {
            ...current,
            ...slot,
            currentX: pt.x,
            currentY: pt.y,
          };
          pointerStateRef.current = updated;
          setDragState(updated);
        }
      }

      autoscrollRafRef.current = window.requestAnimationFrame(tick);
    };

    if (autoscrollRafRef.current === null) {
      autoscrollRafRef.current = window.requestAnimationFrame(tick);
    }
  }, [computeDropSlot, isHorizontal]);

  // Global listeners while pointer dragging
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (event: PointerEvent) => {
      if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) {
        return;
      }
      const current = pointerStateRef.current;
      if (!current) return;
      latestPointerClientRef.current = { x: event.clientX, y: event.clientY };
      const slot = computeDropSlot(event.clientX, event.clientY);
      const updated: PointerDragState = {
        ...current,
        ...slot,
        currentX: event.clientX,
        currentY: event.clientY,
      };
      pointerStateRef.current = updated;
      setDragState(updated);
    };

    const handleUp = (event: PointerEvent) => {
      if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) {
        return;
      }
      commitPointerDrag();
    };

    const handleCancel = (event: PointerEvent) => {
      if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) {
        return;
      }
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
  }, [dragState !== null, cancelPointerDrag, commitPointerDrag, computeDropSlot]);

  // Always clean up dragging cursor and rAF on unmount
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

  // Clear keyboard grab if item disappears externally
  useEffect(() => {
    if (!keyboardGrab) return;
    if (!items.some((entry) => entry.id === keyboardGrab.itemId)) {
      setKeyboardGrab(null);
    }
  }, [items, keyboardGrab]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, item: T, index: number) => {
      if (disabled) return;
      // Ignore secondary buttons on mouse
      if (event.pointerType === "mouse" && event.button !== 0) return;
      // Single-pointer tracking: ignore secondary touches
      if (activePointerIdRef.current !== null) return;

      // Cancel any keyboard grab session when switching to pointer
      if (keyboardGrabRef.current) {
        setKeyboardGrab(null);
      }

      event.preventDefault();
      activePointerIdRef.current = event.pointerId;
      activeCaptureElRef.current = event.currentTarget;
      safeSetPointerCapture(event.currentTarget, event.pointerId);
      toggleDraggingCursor(true);

      latestPointerClientRef.current = { x: event.clientX, y: event.clientY };
      const slot = computeDropSlot(event.clientX, event.clientY);
      const next: PointerDragState = {
        itemId: item.id,
        fromIndex: index,
        startX: event.clientX,
        startY: event.clientY,
        currentX: event.clientX,
        currentY: event.clientY,
        ...slot,
      };
      pointerStateRef.current = next;
      setDragState(next);
      setAnnouncement(`正在拖拽「${getItemLabel(item)}」，当前第 ${index + 1} 项，按 Esc 取消。`);
      startAutoscrollLoop();
    },
    [disabled, computeDropSlot, startAutoscrollLoop, toggleDraggingCursor],
  );

  const refocusHandleSoon = useCallback((itemId: string) => {
    const restore = () => {
      const handleEl = handleRefs.current.get(itemId);
      const itemEl = itemRefs.current.get(itemId);
      safeScrollIntoView(itemEl ?? null);
      safeFocusNoScroll(handleEl ?? null);
      isKeyboardMovingRef.current = false;
    };
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(restore);
    } else {
      window.setTimeout(restore, 0);
    }
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, item: T, index: number) => {
      if (disabled) return;
      const isGrabbed = keyboardGrab?.itemId === item.id;

      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (!isGrabbed) {
          setKeyboardGrab({
            itemId: item.id,
            originalItems: items.slice(),
            originalIndex: index,
          });
          setAnnouncement(
            `已抓取「${getItemLabel(item)}」，当前第 ${index + 1} 项，共 ${items.length} 项。使用方向键移动，按 Space 或 Enter 落位，按 Esc 取消。`,
          );
        } else {
          setKeyboardGrab(null);
          setAnnouncement(`已落位「${getItemLabel(item)}」于第 ${index + 1} 项，共 ${items.length} 项。`);
        }
        return;
      }

      if (!isGrabbed) return;

      const prevKey = isHorizontal ? "ArrowLeft" : "ArrowUp";
      const nextKey = isHorizontal ? "ArrowRight" : "ArrowDown";

      if (event.key === prevKey || event.key === nextKey || event.key === "Home" || event.key === "End") {
        event.preventDefault();
        let targetIndex = index;
        if (event.key === prevKey) targetIndex = Math.max(0, index - 1);
        else if (event.key === nextKey) targetIndex = Math.min(items.length - 1, index + 1);
        else if (event.key === "Home") targetIndex = 0;
        else if (event.key === "End") targetIndex = items.length - 1;

        if (targetIndex === index) {
          setAnnouncement(`「${getItemLabel(item)}」已处于${targetIndex === 0 ? "首位" : "末位"}。`);
          return;
        }

        isKeyboardMovingRef.current = true;
        captureFlipRects();
        const nextItems = arrayMove(items, index, targetIndex);
        onChange(nextItems);
        setAnnouncement(
          `已将「${getItemLabel(item)}」移动到第 ${targetIndex + 1} 项，共 ${items.length} 项。`,
        );
        refocusHandleSoon(item.id);
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        const original = keyboardGrab.originalItems as T[];
        const originalIdx = keyboardGrab.originalIndex;
        const orderChanged =
          original.length === items.length &&
          original.some((entry, idx) => entry.id !== items[idx]?.id);

        isKeyboardMovingRef.current = true;
        setKeyboardGrab(null);
        if (orderChanged) {
          captureFlipRects();
          onChange(original.slice());
        }
        setAnnouncement(`已取消重排，「${getItemLabel(item)}」已恢复至第 ${originalIdx + 1} 项。`);
        refocusHandleSoon(item.id);
      }
    },
    [disabled, keyboardGrab, items, isHorizontal, captureFlipRects, onChange, refocusHandleSoon],
  );

  const handleFocus = useCallback((itemId: string) => {
    setFocusedHandleId(itemId);
  }, []);

  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLButtonElement>, item: T, index: number) => {
      const nextTarget = event.relatedTarget as Node | null;
      if (isKeyboardMovingRef.current) return;
      if (nextTarget && containerRef.current?.contains(nextTarget)) {
        setFocusedHandleId(null);
        return;
      }
      setFocusedHandleId(null);
      if (keyboardGrabRef.current?.itemId === item.id) {
        setKeyboardGrab(null);
        setAnnouncement(`已落位「${getItemLabel(item)}」于第 ${index + 1} 项。`);
      }
    },
    [],
  );

  const activeHintText = keyboardGrab
    ? "方向键移动 · Space 落位 · Esc 取消"
    : focusedHandleId
      ? "Space 抓取重排"
      : null;

  const dragDeltaX = dragState ? dragState.currentX - dragState.startX : 0;
  const dragDeltaY = dragState ? dragState.currentY - dragState.startY : 0;

  return (
    <div
      ref={containerRef}
      data-orbital-sortable=""
      data-orientation={orientation}
      className={cn("relative min-w-0 w-full", className)}
    >
      {/* Polite live region for screen reader announcements */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {/* Visible keyboard hint strip when a drag handle is focused or grabbed */}
      {activeHintText ? (
        <div
          data-orbital-sortable-hint=""
          className={cn(
            "mb-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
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

      <ul
        ref={listRef}
        role="list"
        aria-label={ariaLabel}
        className={cn(
          "relative m-0 flex list-none p-0",
          isHorizontal ? "flex-row gap-3 overflow-x-auto pb-1" : "flex-col gap-2.5",
        )}
      >
        {items.map((item, index) => {
          const isDragging = dragState?.itemId === item.id;
          const isKeyboardGrabbed = keyboardGrab?.itemId === item.id;
          const label = getItemLabel(item);
          const GripIcon = isHorizontal ? GripHorizontal : GripVertical;

          return (
            <li
              key={item.id}
              data-sortable-id={item.id}
              data-dragging={isDragging ? "true" : undefined}
              data-keyboard-grabbed={isKeyboardGrabbed ? "true" : undefined}
              ref={(node) => {
                if (node) itemRefs.current.set(item.id, node);
                else itemRefs.current.delete(item.id);
              }}
              style={
                isDragging
                  ? {
                      transform: isHorizontal
                        ? `translate3d(${dragDeltaX}px, ${dragDeltaY * 0.25}px, 0)`
                        : `translate3d(${dragDeltaX * 0.25}px, ${dragDeltaY}px, 0)`,
                      zIndex: 20,
                    }
                  : undefined
              }
              className={cn(
                "group relative flex min-w-0 items-center gap-2.5 rounded-[var(--star-radius)] border p-2.5",
                "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)]",
                !isDragging && !isReduced && "transition-[border-color,background-color,box-shadow] duration-180 ease-[var(--star-ease)]",
                isDragging && [
                  "opacity-90 border-[var(--star-accent)] bg-[var(--star-surface-elevated)]",
                  "shadow-[0_14px_38px_-12px_rgba(0,0,0,0.75),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_45%,transparent)]",
                  "forced-colors:border-[Highlight]",
                ],
                isKeyboardGrabbed && [
                  "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_10%,var(--star-surface-elevated))]",
                  "shadow-[0_0_0_1px_var(--star-accent),0_0_24px_-8px_color-mix(in_oklab,var(--star-accent)_60%,transparent)]",
                  "forced-colors:border-[Highlight]",
                ],
                disabled && "opacity-60",
                itemClassName,
              )}
            >
              <button
                type="button"
                ref={(node) => {
                  if (node) handleRefs.current.set(item.id, node);
                  else handleRefs.current.delete(item.id);
                }}
                disabled={disabled}
                aria-pressed={isKeyboardGrabbed}
                aria-label={
                  isKeyboardGrabbed
                    ? `已抓取「${label}」，第 ${index + 1} 项，按方向键移动，Space 落位，Esc 取消`
                    : `拖拽或按 Space 排序「${label}」，当前第 ${index + 1} 项`
                }
                style={{
                  touchAction: "none",
                  WebkitUserSelect: "none",
                  userSelect: "none",
                }}
                onPointerDown={(e) => handlePointerDown(e, item, index)}
                onKeyDown={(e) => handleKeyDown(e, item, index)}
                onFocus={() => handleFocus(item.id)}
                onBlur={(e) => handleBlur(e, item, index)}
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--star-radius-control)] border border-transparent",
                  "text-[var(--star-text-faint)] transition-colors",
                  disabled
                    ? "cursor-not-allowed"
                    : "cursor-grab hover:border-[var(--star-border-strong)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)] active:cursor-grabbing",
                  (isDragging || isKeyboardGrabbed) &&
                    "border-[color-mix(in_oklab,var(--star-accent)_55%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-accent)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                )}
              >
                <GripIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <div className="min-w-0 flex-1">
                {renderItem(item, index, { isDragging, isKeyboardGrabbed })}
              </div>
            </li>
          );
        })}

        {/* Luminous star-rail drop indicator line during pointer drag */}
        {dragState ? (
          <li
            aria-hidden="true"
            data-orbital-drop-indicator=""
            className="pointer-events-none absolute z-30 list-none forced-colors:bg-[Highlight]"
            style={
              isHorizontal
                ? {
                    left: `${dragState.indicatorOffset}px`,
                    top: `${dragState.indicatorCrossOffset}px`,
                    height: `${Math.max(24, dragState.indicatorCrossSize)}px`,
                    width: "2px",
                    transform: "translateX(-1px)",
                    background: "var(--star-drop-marker, var(--star-accent))",
                    boxShadow:
                      "0 0 10px var(--star-drop-marker, var(--star-accent)), 0 0 2px var(--star-spark)",
                  }
                : {
                    top: `${dragState.indicatorOffset}px`,
                    left: `${dragState.indicatorCrossOffset}px`,
                    width: `${Math.max(24, dragState.indicatorCrossSize)}px`,
                    height: "2px",
                    transform: "translateY(-1px)",
                    background: "var(--star-drop-marker, var(--star-accent))",
                    boxShadow:
                      "0 0 10px var(--star-drop-marker, var(--star-accent)), 0 0 2px var(--star-spark)",
                  }
            }
          >
            <span
              className={cn(
                "absolute h-2 w-2 rounded-full bg-[var(--star-spark)] shadow-[0_0_8px_var(--star-drop-marker,var(--star-accent))] forced-colors:bg-[Highlight]",
                isHorizontal ? "-top-1 left-1/2 -translate-x-1/2" : "-left-1 top-1/2 -translate-y-1/2",
              )}
            />
            <span
              className={cn(
                "absolute h-2 w-2 rounded-full bg-[var(--star-spark)] shadow-[0_0_8px_var(--star-drop-marker,var(--star-accent))] forced-colors:bg-[Highlight]",
                isHorizontal ? "-bottom-1 left-1/2 -translate-x-1/2" : "-right-1 top-1/2 -translate-y-1/2",
              )}
            />
          </li>
        ) : null}
      </ul>
    </div>
  );
}
