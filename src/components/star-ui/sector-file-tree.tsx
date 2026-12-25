import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, FileCode2, Folder, FolderOpen, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { type StarSurfaceStyle, useStarMotion } from "./star-provider";

export interface SectorTreeNode {
  id: string;
  label: string;
  type?: "folder" | "file";
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  meta?: string;
  disabled?: boolean;
  children?: SectorTreeNode[];
}

export interface SectorFileTreeProps {
  nodes: SectorTreeNode[];
  selectedId?: string;
  defaultSelectedId?: string;
  onSelect?: (node: SectorTreeNode) => void;
  expandedIds?: string[];
  defaultExpandedIds?: string[];
  onExpandedChange?: (expandedIds: string[]) => void;
  searchable?: boolean;
  surface?: StarSurfaceStyle;
  ariaLabel?: string;
  className?: string;
}

interface FlatTreeItem {
  node: SectorTreeNode;
  level: number;
  parentId: string | null;
  isFolder: boolean;
  hasChildren: boolean;
  isExpanded: boolean;
}

function nodeIsFolder(node: SectorTreeNode): boolean {
  return node.type === "folder" || (Array.isArray(node.children) && node.children.length > 0);
}

function filterTree(
  nodes: SectorTreeNode[],
  query: string,
  expandedMatches: Set<string>,
): SectorTreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;

  const result: SectorTreeNode[] = [];
  for (const node of nodes) {
    const labelMatch = node.label.toLowerCase().includes(q);
    const metaMatch = node.meta ? node.meta.toLowerCase().includes(q) : false;
    const filteredChildren = node.children
      ? filterTree(node.children, q, expandedMatches)
      : undefined;
    const hasMatchedChild = Boolean(filteredChildren && filteredChildren.length > 0);

    if (hasMatchedChild) {
      expandedMatches.add(node.id);
    }

    if (labelMatch || metaMatch || hasMatchedChild) {
      result.push({
        ...node,
        children: hasMatchedChild ? filteredChildren : labelMatch ? node.children : undefined,
      });
    }
  }
  return result;
}

function flattenVisible(
  nodes: SectorTreeNode[],
  expandedSet: Set<string>,
  level = 1,
  parentId: string | null = null,
  acc: FlatTreeItem[] = [],
): FlatTreeItem[] {
  for (const node of nodes) {
    const isFolder = nodeIsFolder(node);
    const children = node.children ?? [];
    const hasChildren = children.length > 0;
    const isExpanded = isFolder && expandedSet.has(node.id);

    acc.push({ node, level, parentId, isFolder, hasChildren, isExpanded });

    if (isExpanded && hasChildren) {
      flattenVisible(children, expandedSet, level + 1, node.id, acc);
    }
  }
  return acc;
}

export function SectorFileTree({
  nodes,
  selectedId: controlledSelectedId,
  defaultSelectedId,
  onSelect,
  expandedIds: controlledExpandedIds,
  defaultExpandedIds = [],
  onExpandedChange,
  searchable = false,
  surface,
  ariaLabel = "文件目录树",
  className,
}: SectorFileTreeProps) {
  const { isReduced } = useStarMotion();
  const [searchQuery, setSearchQuery] = useState("");
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = useState<string | undefined>(
    defaultSelectedId,
  );
  const [uncontrolledExpandedIds, setUncontrolledExpandedIds] = useState<string[]>(
    defaultExpandedIds,
  );

  const isSelectedControlled = controlledSelectedId !== undefined;
  const isExpandedControlled = controlledExpandedIds !== undefined;

  const activeSelectedId = isSelectedControlled ? controlledSelectedId : uncontrolledSelectedId;
  const activeExpandedList = isExpandedControlled
    ? controlledExpandedIds
    : uncontrolledExpandedIds;

  const { filteredNodes, autoExpanded } = useMemo(() => {
    const auto = new Set<string>();
    const list = searchable && searchQuery.trim() ? filterTree(nodes, searchQuery, auto) : nodes;
    return { filteredNodes: list, autoExpanded: auto };
  }, [nodes, searchQuery, searchable]);

  const effectiveExpandedSet = useMemo(() => {
    const set = new Set<string>(activeExpandedList);
    for (const id of autoExpanded) {
      set.add(id);
    }
    return set;
  }, [activeExpandedList, autoExpanded]);

  const visibleItems = useMemo(
    () => flattenVisible(filteredNodes, effectiveExpandedSet),
    [effectiveExpandedSet, filteredNodes],
  );

  const [focusedId, setFocusedId] = useState<string | undefined>(() => {
    if (activeSelectedId) return activeSelectedId;
    return visibleItems[0]?.node.id;
  });

  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    if (visibleItems.length === 0) {
      setFocusedId(undefined);
      return;
    }
    const stillVisible = focusedId && visibleItems.some((item) => item.node.id === focusedId);
    if (!stillVisible) {
      const selectedVisible =
        activeSelectedId && visibleItems.some((item) => item.node.id === activeSelectedId);
      setFocusedId(selectedVisible ? activeSelectedId : visibleItems[0].node.id);
    }
  }, [activeSelectedId, focusedId, visibleItems]);

  const focusNode = useCallback((id: string) => {
    setFocusedId(id);
    const el = itemRefs.current.get(id);
    if (el && typeof el.focus === "function") {
      el.focus();
    }
  }, []);

  const setExpanded = useCallback(
    (nextSet: Set<string>) => {
      const nextArray = Array.from(nextSet);
      if (!isExpandedControlled) {
        setUncontrolledExpandedIds(nextArray);
      }
      onExpandedChange?.(nextArray);
    },
    [isExpandedControlled, onExpandedChange],
  );

  const toggleExpand = useCallback(
    (id: string) => {
      const next = new Set(activeExpandedList);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      setExpanded(next);
    },
    [activeExpandedList, setExpanded],
  );

  const selectNode = useCallback(
    (node: SectorTreeNode) => {
      if (node.disabled) return;
      if (!isSelectedControlled) {
        setUncontrolledSelectedId(node.id);
      }
      onSelect?.(node);
    },
    [isSelectedControlled, onSelect],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, flatItem: FlatTreeItem) => {
      const idx = visibleItems.findIndex((item) => item.node.id === flatItem.node.id);
      if (idx === -1) return;

      switch (event.key) {
        case "ArrowDown": {
          event.preventDefault();
          const next = visibleItems[idx + 1];
          if (next) focusNode(next.node.id);
          break;
        }
        case "ArrowUp": {
          event.preventDefault();
          const prev = visibleItems[idx - 1];
          if (prev) focusNode(prev.node.id);
          break;
        }
        case "ArrowRight": {
          event.preventDefault();
          if (flatItem.isFolder) {
            if (!flatItem.isExpanded) {
              const next = new Set(activeExpandedList);
              next.add(flatItem.node.id);
              setExpanded(next);
            } else if (flatItem.hasChildren) {
              const nextChild = visibleItems[idx + 1];
              if (nextChild && nextChild.parentId === flatItem.node.id) {
                focusNode(nextChild.node.id);
              }
            }
          }
          break;
        }
        case "ArrowLeft": {
          event.preventDefault();
          if (flatItem.isFolder && flatItem.isExpanded) {
            const next = new Set(activeExpandedList);
            next.delete(flatItem.node.id);
            setExpanded(next);
          } else if (flatItem.parentId) {
            focusNode(flatItem.parentId);
          }
          break;
        }
        case "Home": {
          event.preventDefault();
          if (visibleItems[0]) focusNode(visibleItems[0].node.id);
          break;
        }
        case "End": {
          event.preventDefault();
          const last = visibleItems[visibleItems.length - 1];
          if (last) focusNode(last.node.id);
          break;
        }
        case "Enter":
        case " ": {
          event.preventDefault();
          if (flatItem.node.disabled) return;
          selectNode(flatItem.node);
          if (flatItem.isFolder) {
            toggleExpand(flatItem.node.id);
          }
          break;
        }
      }
    },
    [activeExpandedList, focusNode, selectNode, setExpanded, toggleExpand, visibleItems],
  );

  const flatMap = useMemo(() => {
    const map = new Map<string, FlatTreeItem>();
    for (const item of visibleItems) {
      map.set(item.node.id, item);
    }
    return map;
  }, [visibleItems]);

  const renderNodes = (list: SectorTreeNode[], level: number): React.ReactNode =>
    list.map((node) => {
      const flatItem = flatMap.get(node.id);
      if (!flatItem) return null;

      const isSelected = activeSelectedId === node.id;
      const isFocused = focusedId === node.id;
      const isFolder = flatItem.isFolder;
      const isExpanded = flatItem.isExpanded;
      const children = node.children ?? [];

      return (
        <div
          key={node.id}
          role="treeitem"
          aria-level={level}
          aria-expanded={isFolder ? isExpanded : undefined}
          aria-selected={isSelected}
          aria-disabled={node.disabled || undefined}
          tabIndex={isFocused ? 0 : -1}
          ref={(el) => {
            if (el) {
              itemRefs.current.set(node.id, el);
            } else {
              itemRefs.current.delete(node.id);
            }
          }}
          onFocus={(e) => {
            e.stopPropagation();
            setFocusedId(node.id);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            handleKeyDown(e, flatItem);
          }}
          className="group/item outline-none"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (node.disabled) return;
              setFocusedId(node.id);
              selectNode(node);
              if (isFolder) {
                toggleExpand(node.id);
              }
            }}
            className={cn(
              "group relative flex cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] px-2 py-1.5 text-[13px] select-none",
              !isReduced && "transition-[background-color,color,box-shadow] duration-150 ease-[var(--star-ease)]",
              isSelected
                ? "bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)] shadow-[inset_2px_0_0_var(--star-accent)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_5%,transparent)] hover:text-[var(--star-text)]",
              node.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
              "group-focus-visible/item:ring-1 group-focus-visible/item:ring-[var(--star-accent)] group-focus-visible/item:ring-inset forced-colors:group-focus-visible/item:outline-2 forced-colors:group-focus-visible/item:outline-[Highlight]",
            )}
          >
            {/* Expand chevron for folders, spacer for files */}
            {isFolder ? (
              <ChevronRight
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-[var(--star-text-faint)]",
                  !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
                  isExpanded && "rotate-90 text-[var(--star-accent)]",
                )}
              />
            ) : (
              <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            )}

            {/* Icon */}
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex h-4 w-4 shrink-0 items-center justify-center",
                isFolder
                  ? isExpanded || isSelected
                    ? "text-[var(--star-accent)]"
                    : "text-[var(--star-text-muted)]"
                  : isSelected
                    ? "text-[var(--star-spark)]"
                    : "text-[var(--star-text-faint)]",
              )}
            >
              {node.icon ??
                (isFolder ? (
                  isExpanded ? (
                    <FolderOpen className="h-3.5 w-3.5" />
                  ) : (
                    <Folder className="h-3.5 w-3.5" />
                  )
                ) : (
                  <FileCode2 className="h-3.5 w-3.5" />
                ))}
            </span>

            {/* Label */}
            <span className="min-w-0 flex-1 truncate">{node.label}</span>

            {/* Optional badge / meta */}
            {node.badge ? <span className="shrink-0">{node.badge}</span> : null}
            {node.meta ? (
              <span className="font-star-mono shrink-0 text-[11px] text-[var(--star-text-faint)]">
                {node.meta}
              </span>
            ) : null}
          </div>

          {/* Nested children with glowing hairline indent guide */}
          <AnimatePresence initial={false}>
            {isFolder && isExpanded && children.length > 0 ? (
              <motion.div
                key={`${node.id}-group`}
                role="group"
                initial={isReduced ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={
                  isReduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { height: 0, opacity: 0, transition: { duration: 0.16 } }
                }
                transition={
                  isReduced ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
                }
                className="group/branch relative ml-3.5 flex flex-col gap-0.5 overflow-hidden border-l border-[color-mix(in_oklab,var(--star-accent)_20%,var(--star-hairline))] pl-2.5 pt-0.5 transition-colors hover:border-[color-mix(in_oklab,var(--star-accent)_50%,var(--star-hairline-strong))] forced-colors:border-[CanvasText]"
              >
                {renderNodes(children, level + 1)}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      );
    });

  return (
    <div
      data-surface={surface}
      className={cn(
        "star-surface-panel min-w-0 rounded-[var(--star-radius)] p-2 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {searchable ? (
        <div className="relative mb-2">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--star-text-faint)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="筛选文件或目录..."
            aria-label="筛选目录节点"
            className="h-8 w-full rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] pr-7 pl-8 text-[12.5px] text-[var(--star-text)] placeholder:text-[var(--star-text-faint)] focus-visible:border-[var(--star-accent)] focus-visible:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="清除筛选"
              className="absolute top-1/2 right-1.5 inline-flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[var(--star-text-faint)] hover:text-[var(--star-text)]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        role="tree"
        aria-label={ariaLabel}
        className="flex flex-col gap-0.5"
      >
        {filteredNodes.length > 0 ? (
          renderNodes(filteredNodes, 1)
        ) : (
          <div className="px-3 py-6 text-center text-[12px] text-[var(--star-text-faint)]">
            未找到匹配节点
          </div>
        )}
      </div>
    </div>
  );
}
