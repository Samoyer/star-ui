import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { CornerDownLeft, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface StarCommandItem {
  id: string;
  label: string;
  subtitle?: string;
  group: string;
  keywords?: string[];
  icon?: React.ReactNode;
  shortcut?: string;
  onSelect: () => void;
}

export interface StarCommandProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: StarCommandItem[];
  placeholder?: string;
  enableShortcut?: boolean;
  className?: string;
}

export function StarCommand({
  open,
  onOpenChange,
  items,
  placeholder = "搜索组件、切换星域或执行跃迁...",
  enableShortcut = true,
  className,
}: StarCommandProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listId = useId();
  const titleId = useId();
  const pillId = useId();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    if (!enableShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableShortcut, onOpenChange, open]);

  // Sync native <dialog> top-layer modal state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setQuery("");
      setActiveIndex(0);
      if (!dialog.open) {
        dialog.showModal();
      }
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Native close event sync + Safari bounding-rect backdrop dismissal
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onOpenChange(false);
    };
    dialog.addEventListener("close", handleClose);

    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener("close", handleClose);
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) dialog.close();
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [onOpenChange]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = [item.label, item.subtitle, item.group, ...(item.keywords ?? [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, Array<{ item: StarCommandItem; flatIndex: number }>>();
    filtered.forEach((item, flatIndex) => {
      const list = map.get(item.group) ?? [];
      list.push({ item, flatIndex });
      map.set(item.group, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const safeActive = filtered.length === 0 ? -1 : Math.min(activeIndex, filtered.length - 1);
  const activeItem = safeActive >= 0 ? filtered[safeActive] : null;

  const execute = (item: StarCommandItem) => {
    setQuery("");
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    onOpenChange(false);
    window.requestAnimationFrame(() => {
      item.onSelect();
    });
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
    if (filtered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(filtered.length - 1);
    } else if (e.key === "Enter" && activeItem) {
      e.preventDefault();
      execute(activeItem);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className={cn("star-warp-dialog max-w-[600px] overflow-hidden", className)}
    >
      <h2 id={titleId} className="sr-only">
        星表命令面板
      </h2>

      <div className="flex items-center gap-3 border-b border-[var(--star-border)] px-4 py-3.5">
        <Search className="h-4.5 w-4.5 shrink-0 text-[var(--star-accent)]" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={placeholder || "搜索命令"}
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeItem ? `${listId}-opt-${activeItem.id}` : undefined}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          className="h-8 flex-1 bg-transparent text-sm text-[var(--star-text)] placeholder:text-[var(--star-text-muted)] focus:outline-none"
        />
        <button
          type="button"
          aria-label="关闭命令面板"
          onClick={() => onOpenChange(false)}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] text-[var(--star-text-muted)] transition-colors hover:text-[var(--star-text)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div
        id={listId}
        role="listbox"
        aria-label="可用命令"
        className="max-h-[360px] overflow-y-auto p-2"
      >
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--star-text-muted)]">
            未找到匹配「{query}」的星表指令
          </p>
        ) : (
          grouped.map(([group, entries]) => (
            <div key={group} role="group" aria-label={group} className="mb-2 last:mb-0">
              <p className="px-3 pt-2 pb-1.5 text-[12px] font-medium text-[var(--star-text-muted)]">
                {group}
              </p>
              {entries.map(({ item, flatIndex }) => {
                const isSelected = flatIndex === safeActive;
                return (
                  <button
                    key={item.id}
                    id={`${listId}-opt-${item.id}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    onPointerEnter={() => setActiveIndex(flatIndex)}
                    onClick={() => execute(item)}
                    className={cn(
                      "relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--star-radius-control)] px-3 py-2.5 text-left text-sm transition-colors",
                      isSelected ? "text-[var(--star-text)]" : "text-[var(--star-text-muted)]",
                    )}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId={pillId}
                        transition={{ type: "spring", stiffness: 520, damping: 40, bounce: 0 }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[var(--star-radius-control)] border border-[color-mix(in_oklab,var(--star-accent)_48%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface-elevated))]"
                      />
                    ) : null}

                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      {item.icon ? (
                        <span className="shrink-0 text-[var(--star-accent)]" aria-hidden="true">
                          {item.icon}
                        </span>
                      ) : null}
                      <span className="truncate font-medium text-[var(--star-text)]">
                        {item.label}
                      </span>
                      {item.subtitle ? (
                        <span className="truncate text-[13px] text-[var(--star-text-muted)]">
                          {item.subtitle}
                        </span>
                      ) : null}
                    </span>

                    <span className="relative z-10 inline-flex shrink-0 items-center gap-1.5 text-[12px] text-[var(--star-text-muted)]">
                      {item.shortcut ? (
                        <kbd className="font-star-mono rounded border border-[var(--star-border)] px-1.5 py-0.5">
                          {item.shortcut}
                        </kbd>
                      ) : isSelected ? (
                        <CornerDownLeft className="h-3.5 w-3.5 text-[var(--star-accent)]" aria-hidden="true" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--star-border)] px-4 py-2 text-[12px] text-[var(--star-text-muted)]">
        <span>↑ ↓ 选择 · Enter 执行 · Esc 关闭</span>
        <span className="font-star-mono">{filtered.length} 条结果</span>
      </div>
    </dialog>
  );
}
