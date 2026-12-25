import React, { useCallback, useId, useMemo, useState } from "react";
import { ArrowUp, ArrowUpDown, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { ConstellationCheckbox } from "./constellation-checkbox";
import { DeepVoidEmpty } from "./deep-void-empty";
import { NebulaSkeletonRow } from "./nebula-skeleton";
import { OrbitPagination } from "./orbit-pagination";
import { useStarMotion, useStarSurface, type StarSurfaceStyle } from "./star-provider";

export interface CatalogSortState {
  key: string;
  direction: "ascending" | "descending";
}

export interface CatalogColumn<T> {
  key: string;
  header: React.ReactNode;
  cell?: (row: T, index: number) => React.ReactNode;
  sortValue?: (row: T) => string | number | Date | null | undefined;
  sortable?: boolean;
  align?: "left" | "right" | "center";
  mono?: boolean;
  width?: string | number;
  headerLabel?: string;
}

export interface CatalogTablePaginationConfig {
  pageSize?: number;
  pageSizeOptions?: number[];
  showTotal?: boolean;
  showQuickJumper?: boolean;
  siblingCount?: number;
  compact?: boolean;
}

export interface CatalogTableProps<T> {
  columns: CatalogColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  caption: string;
  captionHidden?: boolean;
  selectable?: boolean;
  selectedKeys?: string[];
  defaultSelectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  loading?: boolean;
  loadingRows?: number;
  emptyState?: React.ReactNode;
  pagination?: boolean | CatalogTablePaginationConfig;
  stickyHeader?: boolean;
  dense?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

const ALIGN_CLASSES: Record<"left" | "right" | "center", string> = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
};

const JUSTIFY_CLASSES: Record<"left" | "right" | "center", string> = {
  left: "justify-start",
  right: "justify-end",
  center: "justify-center",
};

function readRowField<T>(row: T, key: string): unknown {
  if (typeof row === "object" && row !== null && key in row) {
    return (row as Record<string, unknown>)[key];
  }
  return undefined;
}

function defaultSearchText<T>(row: T, columns: CatalogColumn<T>[]): string {
  return columns
    .map((col) => {
      const value = col.sortValue ? col.sortValue(row) : readRowField(row, col.key);
      if (value === null || value === undefined) return "";
      if (value instanceof Date) return value.toISOString();
      return String(value);
    })
    .join(" ");
}

function compareSortValues(
  a: string | number | Date | null | undefined,
  b: string | number | Date | null | undefined,
  collator: Intl.Collator,
): number {
  const aMissing = a === null || a === undefined || (typeof a === "number" && Number.isNaN(a));
  const bMissing = b === null || b === undefined || (typeof b === "number" && Number.isNaN(b));
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;

  if (a instanceof Date || b instanceof Date) {
    const aTime = a instanceof Date ? a.getTime() : Number(a);
    const bTime = b instanceof Date ? b.getTime() : Number(b);
    if (Number.isFinite(aTime) && Number.isFinite(bTime)) {
      return aTime - bTime;
    }
  }

  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }

  return collator.compare(String(a), String(b));
}

function toColumnLabel<T>(col: CatalogColumn<T>): string {
  if (col.headerLabel) return col.headerLabel;
  if (typeof col.header === "string" || typeof col.header === "number") {
    return String(col.header);
  }
  return col.key;
}

export function CatalogTable<T>({
  columns,
  data,
  rowKey,
  caption,
  captionHidden = false,
  selectable = false,
  selectedKeys: controlledSelectedKeys,
  defaultSelectedKeys = [],
  onSelectionChange,
  searchable = false,
  searchPlaceholder = "检索星表记录…",
  searchKeys,
  loading = false,
  loadingRows = 5,
  emptyState,
  pagination = false,
  stickyHeader = false,
  dense = false,
  surface,
  className,
}: CatalogTableProps<T>) {
  const { surface: globalSurface } = useStarSurface();
  const { isReduced } = useStarMotion();
  const effectiveSurface = surface ?? globalSurface;
  const isVoid = effectiveSurface === "void";
  const captionId = useId();
  const [query, setQuery] = useState("");
  const [sortState, setSortState] = useState<CatalogSortState | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [uncontrolledSelected, setUncontrolledSelected] = useState<string[]>(defaultSelectedKeys);
  const [hasInteracted, setHasInteracted] = useState(false);

  const paginationConfig: CatalogTablePaginationConfig | null = useMemo(() => {
    if (!pagination) return null;
    return pagination === true ? {} : pagination;
  }, [pagination]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => paginationConfig?.pageSize ?? 10);

  const isSelectionControlled = controlledSelectedKeys !== undefined;
  const activeSelectedKeys = isSelectionControlled ? controlledSelectedKeys : uncontrolledSelected;
  const selectedSet = useMemo(() => new Set(activeSelectedKeys), [activeSelectedKeys]);

  const collator = useMemo(
    () => new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }),
    [],
  );

  const updateSelection = useCallback(
    (nextKeys: string[]) => {
      if (!isSelectionControlled) {
        setUncontrolledSelected(nextKeys);
      }
      onSelectionChange?.(nextKeys);
    },
    [isSelectionControlled, onSelectionChange],
  );

  const filteredData = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!searchable || !trimmed) return data;
    return data.filter((row) => {
      const haystack = (searchKeys ? searchKeys(row) : defaultSearchText(row, columns)).toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [columns, data, query, searchKeys, searchable]);

  const sortedData = useMemo(() => {
    if (!sortState) return filteredData;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col || !col.sortable) return filteredData;

    const getVal = (row: T): string | number | Date | null | undefined => {
      if (col.sortValue) return col.sortValue(row);
      const raw = readRowField(row, col.key);
      if (
        raw === null ||
        raw === undefined ||
        typeof raw === "string" ||
        typeof raw === "number" ||
        raw instanceof Date
      ) {
        return raw;
      }
      return String(raw);
    };

    const copy = [...filteredData];
    copy.sort((a, b) => {
      const va = getVal(a);
      const vb = getVal(b);
      const base = compareSortValues(va, vb, collator);
      const aMissing =
        va === null || va === undefined || (typeof va === "number" && Number.isNaN(va));
      const bMissing =
        vb === null || vb === undefined || (typeof vb === "number" && Number.isNaN(vb));
      if (aMissing || bMissing) return base;
      return sortState.direction === "descending" ? -base : base;
    });
    return copy;
  }, [collator, columns, filteredData, sortState]);

  const totalPages = paginationConfig
    ? Math.max(1, Math.ceil(sortedData.length / Math.max(1, pageSize)))
    : 1;
  const currentPage = paginationConfig ? Math.min(Math.max(1, page), totalPages) : 1;

  const visibleRows = useMemo(() => {
    if (!paginationConfig) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [currentPage, pageSize, paginationConfig, sortedData]);

  const visibleKeys = useMemo(() => visibleRows.map((row) => rowKey(row)), [rowKey, visibleRows]);

  const selectedVisibleCount = useMemo(
    () => visibleKeys.filter((k) => selectedSet.has(k)).length,
    [selectedSet, visibleKeys],
  );

  const headerCheckState: boolean | "indeterminate" =
    visibleKeys.length === 0 || selectedVisibleCount === 0
      ? false
      : selectedVisibleCount === visibleKeys.length
        ? true
        : "indeterminate";

  const handleToggleAllVisible = () => {
    if (visibleKeys.length === 0) return;
    const next = new Set(activeSelectedKeys);
    if (selectedVisibleCount === visibleKeys.length) {
      visibleKeys.forEach((k) => next.delete(k));
    } else {
      visibleKeys.forEach((k) => next.add(k));
    }
    updateSelection(Array.from(next));
  };

  const handleToggleRow = (key: string, checked: boolean) => {
    const next = new Set(activeSelectedKeys);
    if (checked) {
      next.add(key);
    } else {
      next.delete(key);
    }
    updateSelection(Array.from(next));
  };

  const handleSortClick = (col: CatalogColumn<T>) => {
    if (!col.sortable) return;
    setHasInteracted(true);
    const colLabel = toColumnLabel(col);

    if (!sortState || sortState.key !== col.key) {
      setSortState({ key: col.key, direction: "ascending" });
      setAnnouncement(`已按${colLabel}升序排列，共 ${filteredData.length} 条记录`);
      return;
    }

    if (sortState.direction === "ascending") {
      setSortState({ key: col.key, direction: "descending" });
      setAnnouncement(`已按${colLabel}降序排列，共 ${filteredData.length} 条记录`);
      return;
    }

    setSortState(null);
    setAnnouncement(`已取消${colLabel}排序，共 ${filteredData.length} 条记录`);
  };

  const handleSearchChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setPage(1);
    const trimmed = nextQuery.trim().toLowerCase();
    if (!trimmed) {
      setAnnouncement(`已清空检索，显示 ${data.length} 条记录`);
      return;
    }
    const count = data.filter((row) => {
      const haystack = (searchKeys ? searchKeys(row) : defaultSearchText(row, columns)).toLowerCase();
      return haystack.includes(trimmed);
    }).length;
    setAnnouncement(`检索“${nextQuery.trim()}”，找到 ${count} 条匹配记录`);
  };

  const totalColCount = Math.max(1, columns.length + (selectable ? 1 : 0));
  const cellPadClass = dense
    ? "px-3 py-2"
    : "px-[var(--star-cell-px,14px)] py-[var(--star-cell-py,10px)]";
  const headerPadClass = dense
    ? "px-3 py-2.5"
    : "px-[var(--star-cell-px,14px)] py-[var(--star-cell-py,10px)]";
  const viewTransitionKey = `${currentPage}-${pageSize}-${sortState?.key ?? "none"}-${sortState?.direction ?? "none"}`;

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
      {/* Single live region for sort/filter announcements (never on <table>) */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {searchable || (selectable && selectedSet.size > 0) ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {searchable ? (
            <search className="relative w-full max-w-xs">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--star-text-faint)]"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 w-full rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] pr-8 pl-8.5 text-[13px] text-[var(--star-text)] transition-colors outline-none placeholder:text-[var(--star-text-faint)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--star-accent)_20%,transparent)]"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="清空检索"
                  onClick={() => handleSearchChange("")}
                  className="absolute top-1/2 right-2 inline-flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-faint)] transition-colors hover:bg-[var(--star-surface-elevated)] hover:text-[var(--star-text)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </search>
          ) : (
            <span />
          )}

          {selectable && selectedSet.size > 0 ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_38%,var(--star-border))] bg-[color-mix(in_oklab,var(--star-accent)_10%,var(--star-surface))] px-3 py-1 text-xs text-[var(--star-text)]">
              <span className="font-star-mono tabular-nums">已选 {selectedSet.size} 项</span>
              <button
                type="button"
                onClick={() => updateSelection([])}
                className="cursor-pointer text-[var(--star-accent)] transition-opacity hover:opacity-80"
              >
                清除
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        data-surface={surface}
        className={cn(
          "star-surface-panel w-full min-w-0 overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-accent)] forced-colors:border-[CanvasText]",
          isVoid ? "rounded-none border-x-0!" : "rounded-[var(--star-radius)]",
        )}
      >
        <table className="w-full min-w-full border-collapse text-left text-[13px] text-[var(--star-text)]">
          <caption
            id={captionId}
            className={cn(
              captionHidden
                ? "sr-only"
                : "caption-top border-b border-[var(--star-border)] px-4 py-3 text-left text-xs font-medium tracking-wider text-[var(--star-text-muted)] uppercase",
            )}
          >
            {caption}
          </caption>

          <thead
            className={cn(
              isVoid
                ? stickyHeader
                  ? "border-b border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-bg)_72%,transparent)]"
                  : "border-b border-[var(--star-hairline-strong)] bg-transparent"
                : "border-b border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_94%,var(--star-bg))]",
              stickyHeader && "sticky top-0 z-10 backdrop-blur-md",
            )}
          >
            <tr>
              {selectable ? (
                <th scope="col" className={cn("w-10", headerPadClass)}>
                  <div className="flex items-center justify-center">
                    <ConstellationCheckbox
                      size="sm"
                      checked={headerCheckState}
                      disabled={loading || visibleRows.length === 0}
                      onCheckedChange={handleToggleAllVisible}
                      aria-label="全选当前页"
                    />
                  </div>
                </th>
              ) : null}

              {columns.map((col) => {
                const isSorted = sortState?.key === col.key;
                const align = col.align ?? "left";
                const widthStyle =
                  col.width !== undefined
                    ? {
                        width:
                          typeof col.width === "number" ? `${col.width}px` : col.width,
                      }
                    : undefined;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    style={widthStyle}
                    aria-sort={isSorted ? sortState.direction : undefined}
                    className={cn(
                      headerPadClass,
                      ALIGN_CLASSES[align],
                      "text-[11px] font-medium tracking-wider whitespace-nowrap text-[var(--star-text-muted)] uppercase",
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        aria-description="可排序"
                        onClick={() => handleSortClick(col)}
                        className={cn(
                          "group inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--star-radius-control)] py-0.5 text-inherit uppercase transition-colors hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-[var(--star-accent)]",
                          JUSTIFY_CLASSES[align],
                          isSorted &&
                            "text-[var(--star-accent)] [text-shadow:0_0_12px_color-mix(in_oklab,var(--star-accent)_45%,transparent)]",
                        )}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          <ArrowUp
                            className={cn(
                              "h-3.5 w-3.5 shrink-0 drop-shadow-[0_0_6px_color-mix(in_oklab,var(--star-accent)_55%,transparent)]",
                              !isReduced && "transition-transform duration-150 ease-[var(--star-ease)]",
                              sortState.direction === "descending" && "rotate-180",
                            )}
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowUpDown
                            className={cn(
                              "h-3.5 w-3.5 shrink-0 opacity-45 group-hover:opacity-80",
                              !isReduced && "transition-opacity duration-150",
                            )}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      <span>{col.header}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody
            key={hasInteracted ? viewTransitionKey : "initial"}
            className={cn(
              "divide-y divide-[var(--star-hairline)]",
              hasInteracted && !isReduced && "star-aperture-in",
            )}
          >
            {loading ? (
              Array.from({ length: Math.max(1, loadingRows) }).map((_, idx) => (
                <NebulaSkeletonRow key={`skeleton-${idx}`} columns={totalColCount} />
              ))
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={totalColCount} className="px-4 py-8">
                  {emptyState ?? (
                    <DeepVoidEmpty
                      size="sm"
                      preset={query.trim() ? "search" : "empty"}
                    />
                  )}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, rowIndex) => {
                const key = rowKey(row);
                const isSelected = selectedSet.has(key);
                const globalIndex = (currentPage - 1) * pageSize + rowIndex;

                return (
                  <tr
                    key={key}
                    data-selected={isSelected ? "true" : undefined}
                    className={cn(
                      !isReduced &&
                        "transition-[background-color,box-shadow] duration-150 ease-[var(--star-ease)]",
                      isSelected
                        ? "bg-[color-mix(in_oklab,var(--star-accent)_9%,transparent)] shadow-[inset_2px_0_0_var(--star-accent)]"
                        : "hover:bg-[var(--star-surface)] hover:shadow-[inset_2px_0_0_color-mix(in_oklab,var(--star-accent)_60%,transparent)]",
                    )}
                  >
                    {selectable ? (
                      <td className={cn("w-10", cellPadClass)}>
                        <div className="flex items-center justify-center">
                          <ConstellationCheckbox
                            size="sm"
                            checked={isSelected}
                            onCheckedChange={(checked) => handleToggleRow(key, checked)}
                            aria-label={`选择第 ${globalIndex + 1} 行`}
                          />
                        </div>
                      </td>
                    ) : null}

                    {columns.map((col) => {
                      const align = col.align ?? "left";
                      const rawValue = col.cell
                        ? col.cell(row, globalIndex)
                        : readRowField(row, col.key);
                      const content: React.ReactNode =
                        col.cell
                          ? (rawValue as React.ReactNode)
                          : rawValue === null || rawValue === undefined
                            ? "—"
                            : rawValue instanceof Date
                              ? rawValue.toLocaleDateString("zh-CN")
                              : String(rawValue);

                      return (
                        <td
                          key={col.key}
                          className={cn(
                            cellPadClass,
                            ALIGN_CLASSES[align],
                            col.mono && "font-star-mono tabular-nums",
                            "whitespace-nowrap text-[var(--star-text)]",
                          )}
                        >
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {paginationConfig && sortedData.length > 0 ? (
        <OrbitPagination
          page={currentPage}
          total={sortedData.length}
          pageSize={pageSize}
          onPageChange={(nextPage) => {
            setHasInteracted(true);
            setPage(nextPage);
          }}
          siblingCount={paginationConfig.siblingCount}
          showTotal={paginationConfig.showTotal ?? true}
          showQuickJumper={paginationConfig.showQuickJumper}
          pageSizeOptions={paginationConfig.pageSizeOptions}
          compact={paginationConfig.compact}
          onPageSizeChange={
            paginationConfig.pageSizeOptions
              ? (nextSize) => {
                  setHasInteracted(true);
                  setPageSize(nextSize);
                  setPage(1);
                }
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
