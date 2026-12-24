import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderOpen,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { ConstellationCheckbox } from "./constellation-checkbox";
import { CoronaPopover } from "./corona-popover";
import type { SectorTreeNode } from "./sector-file-tree";
import { StarBadge } from "./star-badge";
import { useStarField } from "./star-form-field";
import { useStarMotion } from "./star-provider";

export type SectorTreeCheckStrategy = "all" | "leaf";

export interface SectorTreeSelectProps {
  nodes: SectorTreeNode[];
  multiple?: boolean;
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  checkStrategy?: SectorTreeCheckStrategy;
  searchable?: boolean;
  searchPlaceholder?: string;
  placeholder?: string;
  maxTagCount?: number;
  clearable?: boolean;
  defaultExpandedIds?: string[];
  emptyText?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

interface FlatTreeItem {
  node: SectorTreeNode;
  level: number;
  parentId: string | null;
  isFolder: boolean;
  hasChildren: boolean;
  isExpanded: boolean;
}

const TRIGGER_SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "min-h-9 px-2.5 py-1 text-[13px]",
  md: "min-h-11 px-3 py-1.5 text-sm",
  lg: "min-h-12 px-3.5 py-2 text-[15px]",
};

function nodeIsFolder(node: SectorTreeNode): boolean {
  return node.type === "folder" || (Array.isArray(node.children) && node.children.length > 0);
}

function indexTreeNodes(nodes: SectorTreeNode[], map = new Map<string, SectorTreeNode>()) {
  for (const node of nodes) {
    map.set(node.id, node);
    if (node.children?.length) {
      indexTreeNodes(node.children, map);
    }
  }
  return map;
}

function collectEnabledSubtreeIds(node: SectorTreeNode, acc: string[] = []): string[] {
  if (!node.disabled) {
    acc.push(node.id);
  }
  if (node.children?.length) {
    for (const child of node.children) {
      collectEnabledSubtreeIds(child, acc);
    }
  }
  return acc;
}

function collectEnabledLeafIds(node: SectorTreeNode, acc: string[] = []): string[] {
  const children = node.children ?? [];
  if (children.length === 0) {
    if (!node.disabled) acc.push(node.id);
    return acc;
  }
  for (const child of children) {
    collectEnabledLeafIds(child, acc);
  }
  return acc;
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

function normalizeMultiValue(val: string | string[] | undefined): string[] {
  if (Array.isArray(val)) return val;
  if (typeof val === "string" && val !== "") return [val];
  return [];
}

function normalizeSingleValue(val: string | string[] | undefined): string {
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return val[0] ?? "";
  return "";
}

function mergeDescribedBy(...parts: Array<string | undefined>): string | undefined {
  const unique = Array.from(
    new Set(
      parts
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  );
  return unique.length > 0 ? unique.join(" ") : undefined;
}

export function SectorTreeSelect({
  nodes,
  multiple = false,
  value: controlledValue,
  defaultValue,
  onValueChange,
  checkStrategy = "all",
  searchable = true,
  searchPlaceholder = "筛选星区节点...",
  placeholder = "请选择星区节点…",
  maxTagCount,
  clearable = false,
  defaultExpandedIds = [],
  emptyText = "未找到匹配节点",
  size = "md",
  label,
  helperText,
  error,
  disabled,
  required,
  name,
  id,
  className,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: SectorTreeSelectProps) {
  const autoId = useId();
  const field = useStarField();
  const { isReduced } = useStarMotion();

  const selectId = id ?? field?.id ?? autoId;
  const labelId = label ? `${selectId}-label` : undefined;
  const resolvedLabelledBy = label ? labelId : field?.labelId;
  const ownDescId = error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined;
  const mergedDescribedBy = mergeDescribedBy(ariaDescribedBy, ownDescId, field?.describedBy);
  const isInvalid =
    ariaInvalid !== undefined ? ariaInvalid : error || field?.invalid ? true : undefined;
  const resolvedRequired = required ?? field?.required;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledSingle, setUncontrolledSingle] = useState<string>(() =>
    !multiple ? normalizeSingleValue(defaultValue) : "",
  );
  const [uncontrolledMultiple, setUncontrolledMultiple] = useState<string[]>(() =>
    multiple ? normalizeMultiValue(defaultValue) : [],
  );

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<string[]>(defaultExpandedIds);
  const [focusedId, setFocusedId] = useState<string | undefined>(undefined);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const nodeMap = useMemo(() => indexTreeNodes(nodes), [nodes]);

  const singleValue = !multiple
    ? isControlled
      ? normalizeSingleValue(controlledValue)
      : uncontrolledSingle
    : "";
  const multipleValues = multiple
    ? isControlled
      ? normalizeMultiValue(controlledValue)
      : uncontrolledMultiple
    : [];

  const selectedSet = useMemo(
    () => new Set<string>(multiple ? multipleValues : singleValue ? [singleValue] : []),
    [multiple, multipleValues, singleValue],
  );

  const { filteredNodes, autoExpanded } = useMemo(() => {
    const auto = new Set<string>();
    const list = searchable && searchQuery.trim() ? filterTree(nodes, searchQuery, auto) : nodes;
    return { filteredNodes: list, autoExpanded: auto };
  }, [nodes, searchQuery, searchable]);

  const effectiveExpandedSet = useMemo(() => {
    const set = new Set<string>(expandedIds);
    for (const expandId of autoExpanded) set.add(expandId);
    return set;
  }, [autoExpanded, expandedIds]);

  const visibleItems = useMemo(
    () => flattenVisible(filteredNodes, effectiveExpandedSet),
    [effectiveExpandedSet, filteredNodes],
  );

  const flatMap = useMemo(() => {
    const map = new Map<string, FlatTreeItem>();
    for (const item of visibleItems) map.set(item.node.id, item);
    return map;
  }, [visibleItems]);

  const commitSingle = useCallback(
    (next: string) => {
      if (!isControlled) setUncontrolledSingle(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const commitMultiple = useCallback(
    (next: string[]) => {
      if (!isControlled) setUncontrolledMultiple(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const toggleExpand = useCallback((nodeId: string) => {
    setExpandedIds((prev) =>
      prev.includes(nodeId) ? prev.filter((item) => item !== nodeId) : [...prev, nodeId],
    );
  }, []);

  const setNodeExpanded = useCallback((nodeId: string, nextExpanded: boolean) => {
    setExpandedIds((prev) => {
      const has = prev.includes(nodeId);
      if (nextExpanded && !has) return [...prev, nodeId];
      if (!nextExpanded && has) return prev.filter((item) => item !== nodeId);
      return prev;
    });
  }, []);

  const getCheckState = useCallback(
    (node: SectorTreeNode): boolean | "indeterminate" => {
      if (!multiple) return selectedSet.has(node.id);
      const children = node.children ?? [];
      if (children.length === 0) return selectedSet.has(node.id);

      const relevantIds =
        checkStrategy === "leaf" ? collectEnabledLeafIds(node) : collectEnabledSubtreeIds(node);
      if (relevantIds.length === 0) return selectedSet.has(node.id);

      let checkedCount = 0;
      for (const candidateId of relevantIds) {
        if (selectedSet.has(candidateId)) checkedCount += 1;
      }

      if (checkedCount === 0) return false;
      if (checkedCount === relevantIds.length) return true;
      return "indeterminate";
    },
    [checkStrategy, multiple, selectedSet],
  );

  const toggleMultiNode = useCallback(
    (node: SectorTreeNode) => {
      if (node.disabled) return;
      const children = node.children ?? [];
      const next = new Set(multipleValues);

      if (children.length === 0) {
        if (next.has(node.id)) next.delete(node.id);
        else next.add(node.id);
        commitMultiple(Array.from(next));
        return;
      }

      if (checkStrategy === "leaf") {
        const leafIds = collectEnabledLeafIds(node);
        const allSelected = leafIds.length > 0 && leafIds.every((leafId) => next.has(leafId));
        if (allSelected) {
          for (const leafId of leafIds) next.delete(leafId);
        } else {
          for (const leafId of leafIds) next.add(leafId);
        }
        commitMultiple(Array.from(next));
        return;
      }

      const subtreeIds = collectEnabledSubtreeIds(node);
      const allSelected = subtreeIds.length > 0 && subtreeIds.every((subId) => next.has(subId));
      if (allSelected) {
        for (const subId of subtreeIds) next.delete(subId);
      } else {
        for (const subId of subtreeIds) next.add(subId);
      }
      commitMultiple(Array.from(next));
    },
    [checkStrategy, commitMultiple, multipleValues],
  );

  const handleSelectSingle = useCallback(
    (node: SectorTreeNode) => {
      if (node.disabled) return;
      const isFolder = nodeIsFolder(node);
      if (checkStrategy === "leaf" && isFolder) {
        toggleExpand(node.id);
        return;
      }
      commitSingle(node.id);
      setOpen(false);
      setSearchQuery("");
      if (triggerRef.current && typeof triggerRef.current.focus === "function") {
        triggerRef.current.focus();
      }
    },
    [checkStrategy, commitSingle, toggleExpand],
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (resolvedDisabled) return;
      setOpen(nextOpen);
      if (!nextOpen) {
        setSearchQuery("");
      }
    },
    [resolvedDisabled],
  );

  useEffect(() => {
    if (!open) return;
    if (visibleItems.length === 0) {
      setFocusedId(undefined);
      return;
    }
    const stillVisible = focusedId && visibleItems.some((item) => item.node.id === focusedId);
    if (!stillVisible) {
      const firstSelected = visibleItems.find((item) => selectedSet.has(item.node.id));
      setFocusedId(firstSelected ? firstSelected.node.id : visibleItems[0].node.id);
    }
  }, [focusedId, open, selectedSet, visibleItems]);

  useEffect(() => {
    if (!open) return;
    const raf =
      typeof window !== "undefined" && typeof window.requestAnimationFrame === "function"
        ? window.requestAnimationFrame(() => {
            if (searchable && searchInputRef.current) {
              searchInputRef.current.focus();
            } else if (focusedId) {
              const el = itemRefs.current.get(focusedId);
              el?.focus?.();
            }
          })
        : 0;
    return () => {
      if (raf && typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(raf);
      }
    };
  }, [open, searchable]); // eslint-disable-line react-hooks/exhaustive-deps

  const focusNode = useCallback((nodeId: string) => {
    setFocusedId(nodeId);
    const el = itemRefs.current.get(nodeId);
    if (el) {
      if (typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ block: "nearest" });
      }
      if (typeof el.focus === "function") {
        el.focus();
      }
    }
  }, []);

  const handleTreeKeyDown = useCallback(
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
          else if (searchable && searchInputRef.current) {
            searchInputRef.current.focus();
          }
          break;
        }
        case "ArrowRight": {
          event.preventDefault();
          if (flatItem.isFolder) {
            if (!flatItem.isExpanded) {
              setNodeExpanded(flatItem.node.id, true);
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
            setNodeExpanded(flatItem.node.id, false);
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
          if (multiple) {
            toggleMultiNode(flatItem.node);
          } else {
            handleSelectSingle(flatItem.node);
          }
          break;
        }
        case "Escape": {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          setSearchQuery("");
          triggerRef.current?.focus?.();
          break;
        }
      }
    },
    [
      focusNode,
      handleSelectSingle,
      multiple,
      searchable,
      setNodeExpanded,
      toggleMultiNode,
      visibleItems,
    ],
  );

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const isComposing = event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229;
    if (isComposing) return;

    if (event.key === "ArrowDown" && visibleItems.length > 0) {
      event.preventDefault();
      focusNode(visibleItems[0].node.id);
    } else if (event.key === "Enter" && visibleItems.length > 0) {
      event.preventDefault();
      const firstEnabled = visibleItems.find((item) => !item.node.disabled);
      if (firstEnabled) {
        if (multiple) toggleMultiNode(firstEnabled.node);
        else handleSelectSingle(firstEnabled.node);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setSearchQuery("");
      triggerRef.current?.focus?.();
    }
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (resolvedDisabled) return;
    if (event.target !== event.currentTarget) return;

    if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (resolvedDisabled) return;
    if (multiple) commitMultiple([]);
    else commitSingle("");
    setSearchQuery("");
    triggerRef.current?.focus?.();
  };

  const handleRemoveTag = (tagId: string) => {
    if (resolvedDisabled || !multiple) return;
    commitMultiple(multipleValues.filter((item) => item !== tagId));
  };

  const selectedNodes = useMemo(
    () =>
      multiple
        ? multipleValues
            .map((val) => nodeMap.get(val))
            .filter((node): node is SectorTreeNode => Boolean(node))
        : [],
    [multiple, multipleValues, nodeMap],
  );

  const selectedSingleNode = !multiple && singleValue ? nodeMap.get(singleValue) : undefined;
  const hasValue = multiple ? multipleValues.length > 0 : singleValue !== "";
  const showClear = clearable && hasValue && !resolvedDisabled;

  const visibleTags =
    maxTagCount !== undefined && maxTagCount >= 0
      ? selectedNodes.slice(0, maxTagCount)
      : selectedNodes;
  const overflowCount = selectedNodes.length - visibleTags.length;

  const resolvedAriaLabel =
    ariaLabel ?? (typeof label === "string" ? label : undefined) ?? placeholder;

  const renderNodes = (list: SectorTreeNode[], level: number): React.ReactNode =>
    list.map((node) => {
      const flatItem = flatMap.get(node.id);
      if (!flatItem) return null;

      const isFolder = flatItem.isFolder;
      const isExpanded = flatItem.isExpanded;
      const isFocused = focusedId === node.id;
      const checkState = getCheckState(node);
      const isSelected = checkState === true;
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
            if (el) itemRefs.current.set(node.id, el);
            else itemRefs.current.delete(node.id);
          }}
          onFocus={(e) => {
            e.stopPropagation();
            setFocusedId(node.id);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            handleTreeKeyDown(e, flatItem);
          }}
          className="group/item outline-none"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (node.disabled) return;
              setFocusedId(node.id);
              if (multiple) toggleMultiNode(node);
              else handleSelectSingle(node);
            }}
            className={cn(
              "group relative flex cursor-pointer items-center gap-2 rounded-[calc(var(--star-radius-control)-2px)] px-2 py-1.5 text-[13px] select-none",
              !isReduced &&
                "transition-[background-color,color,box-shadow] duration-150 ease-[var(--star-ease)]",
              isSelected
                ? "bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)] shadow-[inset_2px_0_0_var(--star-accent)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                : "text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)]",
              node.disabled && "cursor-not-allowed opacity-45 hover:bg-transparent",
              "group-focus-visible/item:ring-1 group-focus-visible/item:ring-[var(--star-accent)] group-focus-visible/item:ring-inset",
            )}
          >
            {isFolder ? (
              <button
                type="button"
                tabIndex={-1}
                aria-label={isExpanded ? `折叠 ${node.label}` : `展开 ${node.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(node.id);
                }}
                className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--star-text-faint)] hover:bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] hover:text-[var(--star-text)]"
              >
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    "h-3.5 w-3.5",
                    !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
                    isExpanded && "rotate-90 text-[var(--star-accent)]",
                  )}
                />
              </button>
            ) : (
              <span aria-hidden="true" className="h-5 w-5 shrink-0" />
            )}

            {multiple ? (
              <span
                inert
                className="pointer-events-none inline-flex shrink-0 items-center"
                aria-hidden="true"
              >
                <ConstellationCheckbox
                  size="sm"
                  checked={checkState}
                  disabled={node.disabled}
                  onCheckedChange={() => {}}
                />
              </span>
            ) : null}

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

            <span className="min-w-0 flex-1 truncate">{node.label}</span>

            {node.badge ? <span className="shrink-0">{node.badge}</span> : null}
            {node.meta ? (
              <span className="font-star-mono shrink-0 text-[11px] text-[var(--star-text-faint)]">
                {node.meta}
              </span>
            ) : null}
          </div>

          {isFolder && isExpanded && children.length > 0 ? (
            <div
              role="group"
              className="relative ml-4 flex flex-col gap-0.5 border-l border-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-hairline))] pl-2 pt-0.5 forced-colors:border-[CanvasText]"
            >
              {renderNodes(children, level + 1)}
            </div>
          ) : null}
        </div>
      );
    });

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-1.5", className)}>
      {label ? (
        <label
          id={labelId}
          htmlFor={selectId}
          onClick={() => triggerRef.current?.focus()}
          className="text-sm font-medium text-[var(--star-text)]"
        >
          {label}
        </label>
      ) : null}

      {name ? (
        <input
          type="hidden"
          name={name}
          value={multiple ? multipleValues.join(",") : singleValue}
        />
      ) : null}

      <div className="relative flex w-full min-w-0 items-center">
        <CoronaPopover
          open={open}
          onOpenChange={handleOpenChange}
          side="bottom"
          align="start"
          offset={6}
          matchTriggerWidth
          role="dialog"
          ariaLabel={resolvedAriaLabel}
          contentClassName="flex max-h-80 w-full min-w-0 flex-col gap-2 overflow-hidden p-2"
          trigger={
            <div
              ref={triggerRef}
              id={selectId}
              role="combobox"
              tabIndex={resolvedDisabled ? -1 : 0}
              aria-haspopup="tree"
              aria-expanded={open}
              aria-required={resolvedRequired || undefined}
              aria-invalid={isInvalid}
              aria-describedby={mergedDescribedBy}
              aria-disabled={resolvedDisabled || undefined}
              aria-labelledby={resolvedLabelledBy}
              aria-label={resolvedLabelledBy ? undefined : ariaLabel ?? placeholder}
              onKeyDown={handleTriggerKeyDown}
              className={cn(
                "flex w-full min-w-0 flex-wrap items-center gap-1.5 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] text-left backdrop-blur-md",
                !isReduced &&
                  "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
                "focus:outline-none",
                TRIGGER_SIZE_CLASSES[size],
                showClear ? "pr-14" : "pr-9",
                resolvedDisabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
                isInvalid
                  ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)] focus-visible:border-[var(--star-danger)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-danger)_22%,transparent)]"
                  : open
                    ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent),0_0_24px_-10px_var(--star-accent)]"
                    : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
                "forced-colors:border-[ButtonText]",
              )}
            >
              {multiple ? (
                selectedNodes.length > 0 ? (
                  <>
                    {visibleTags.map((node) => (
                      <StarBadge
                        key={node.id}
                        size="sm"
                        variant="coordinate"
                        tone="accent"
                        removable={!resolvedDisabled}
                        removeLabel={`移除 ${node.label}`}
                        onRemove={() => handleRemoveTag(node.id)}
                        className="max-w-full"
                      >
                        <span className="truncate">{node.label}</span>
                      </StarBadge>
                    ))}
                    {overflowCount > 0 ? (
                      <StarBadge size="sm" variant="coordinate" tone="neutral">
                        +{overflowCount}
                      </StarBadge>
                    ) : null}
                  </>
                ) : (
                  <span className="truncate text-[color-mix(in_oklab,var(--star-text-muted)_80%,transparent)]">
                    {placeholder}
                  </span>
                )
              ) : (
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    selectedSingleNode
                      ? "text-[var(--star-text)]"
                      : "text-[color-mix(in_oklab,var(--star-text-muted)_80%,transparent)]",
                  )}
                >
                  {selectedSingleNode ? selectedSingleNode.label : placeholder}
                </span>
              )}
            </div>
          }
        >
          {searchable ? (
            <div className="relative shrink-0">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--star-text-faint)]"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 w-full rounded-[calc(var(--star-radius-control)-2px)] border border-[var(--star-border)] bg-[var(--star-surface)] pr-7 pl-8 text-[12.5px] text-[var(--star-text)] placeholder:text-[var(--star-text-faint)] focus-visible:border-[var(--star-accent)] focus-visible:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="清除搜索"
                  className="absolute top-1/2 right-1.5 inline-flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[var(--star-text-faint)] hover:text-[var(--star-text)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

          <div
            role="tree"
            aria-multiselectable={multiple || undefined}
            aria-label={resolvedAriaLabel}
            className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pr-0.5"
          >
            {filteredNodes.length > 0 ? (
              renderNodes(filteredNodes, 1)
            ) : (
              <div className="px-3 py-6 text-center text-[12.5px] text-[var(--star-text-faint)]">
                {emptyText}
              </div>
            )}
          </div>
        </CoronaPopover>

        <div className="pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
          {showClear ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="清空选择"
              className="pointer-events-auto inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] text-[var(--star-text-muted)] transition-colors hover:bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-4 w-4 text-[var(--star-text-muted)]",
              !isReduced && "transition-transform duration-200 ease-[var(--star-ease)]",
              open && "rotate-180 text-[var(--star-accent)]",
            )}
          />
        </div>
      </div>

      {error ? (
        <p
          id={ownDescId}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] text-[var(--star-danger)]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={ownDescId} className="text-[13px] text-[var(--star-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
