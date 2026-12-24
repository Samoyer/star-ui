import React, { useId, useMemo, useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { OrbitSelect, type OrbitSelectOption } from "./orbit-select";
import { useStarMotion } from "./star-provider";

export interface OrbitPaginationProps {
  page: number;
  totalPages?: number;
  total?: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  showTotal?: boolean;
  showQuickJumper?: boolean;
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
}

type PaginationToken = number | "ellipsis-left" | "ellipsis-right";

function buildPageWindow(
  current: number,
  totalPages: number,
  siblingCount: number,
): PaginationToken[] {
  const safeSiblings = Math.max(0, siblingCount);
  const maxVisible = safeSiblings * 2 + 5;

  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(current - safeSiblings, 1);
  const rightSibling = Math.min(current + safeSiblings, totalPages);

  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < totalPages - 1;

  const tokens: PaginationToken[] = [];

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + safeSiblings * 2;
    for (let p = 1; p <= leftCount; p++) tokens.push(p);
    tokens.push("ellipsis-right", totalPages);
    return tokens;
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    tokens.push(1, "ellipsis-left");
    const rightStart = totalPages - (2 + safeSiblings * 2);
    for (let p = rightStart; p <= totalPages; p++) tokens.push(p);
    return tokens;
  }

  tokens.push(1, "ellipsis-left");
  for (let p = leftSibling; p <= rightSibling; p++) tokens.push(p);
  tokens.push("ellipsis-right", totalPages);
  return tokens;
}

function ConstellationEllipsis() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 min-w-8 items-center justify-center gap-1 px-1 text-[var(--star-text-faint)] select-none"
    >
      <span className="h-1 w-1 rounded-full bg-current opacity-65" />
      <span className="h-1 w-1 rounded-full bg-current opacity-95" />
      <span className="h-1 w-1 rounded-full bg-current opacity-65" />
    </span>
  );
}

export function OrbitPagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  siblingCount = 1,
  showTotal = false,
  showQuickJumper = false,
  pageSizeOptions,
  onPageSizeChange,
  compact = false,
  disabled = false,
  className,
}: OrbitPaginationProps) {
  const uid = useId();
  const { isReduced } = useStarMotion();
  const [jumpInput, setJumpInput] = useState("");

  const resolvedTotalPages = useMemo(() => {
    if (totalPages !== undefined) {
      return Math.max(1, Math.floor(totalPages));
    }
    if (total !== undefined && pageSize !== undefined && pageSize > 0) {
      return Math.max(1, Math.ceil(total / pageSize));
    }
    return 1;
  }, [pageSize, total, totalPages]);

  const currentPage = Math.min(Math.max(1, Math.floor(page)), resolvedTotalPages);

  const tokens = useMemo(
    () => buildPageWindow(currentPage, resolvedTotalPages, siblingCount),
    [currentPage, resolvedTotalPages, siblingCount],
  );

  const sizeOptions = useMemo<OrbitSelectOption[]>(() => {
    if (!pageSizeOptions || pageSizeOptions.length === 0) return [];
    return pageSizeOptions.map((n) => ({
      value: String(n),
      label: `${n} 条/页`,
    }));
  }, [pageSizeOptions]);

  const goTo = (next: number) => {
    if (disabled) return;
    const clamped = Math.min(Math.max(1, Math.floor(next)), resolvedTotalPages);
    if (clamped !== currentPage) {
      onPageChange(clamped);
    }
  };

  const handleJumpKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const parsed = Number.parseInt(jumpInput.trim(), 10);
    if (Number.isFinite(parsed)) {
      goTo(parsed);
    }
    setJumpInput("");
  };

  const isPrevDisabled = disabled || currentPage <= 1;
  const isNextDisabled = disabled || currentPage >= resolvedTotalPages;

  const navButtonClass =
    "relative inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] px-2 font-star-mono text-xs text-[var(--star-text-muted)] transition-[color,border-color,background-color] duration-150 hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[var(--star-border)] disabled:hover:text-[var(--star-text-muted)] forced-colors:border-[CanvasText]";

  return (
    <nav
      aria-label="分页导航"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--star-text-muted)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        {showTotal ? (
          <span className="font-star-mono text-xs text-[var(--star-text-faint)] tabular-nums">
            {total !== undefined
              ? `共 ${total.toLocaleString("zh-CN")} 条`
              : `第 ${currentPage} / ${resolvedTotalPages} 页`}
          </span>
        ) : null}

        {sizeOptions.length > 0 && onPageSizeChange ? (
          <div className="w-[116px]">
            <OrbitSelect
              size="sm"
              aria-label="每页条数"
              disabled={disabled}
              options={sizeOptions}
              value={String(pageSize ?? pageSizeOptions?.[0] ?? 10)}
              onValueChange={(val) => {
                const nextSize = Number.parseInt(val, 10);
                if (Number.isFinite(nextSize) && nextSize > 0) {
                  onPageSizeChange(nextSize);
                }
              }}
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-label="上一页"
          disabled={isPrevDisabled}
          onClick={() => goTo(currentPage - 1)}
          className={navButtonClass}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {compact ? (
          <span
            aria-current="page"
            className="inline-flex h-8 items-center gap-1 px-2.5 font-star-mono text-xs text-[var(--star-text)] tabular-nums"
          >
            <span className="font-semibold text-[var(--star-accent)]">{currentPage}</span>
            <span className="text-[var(--star-text-faint)]">/</span>
            <span className="text-[var(--star-text-muted)]">{resolvedTotalPages}</span>
          </span>
        ) : (
          <div className="relative flex items-center gap-1">
            {/* Ecliptic Star-Track Hairline */}
            <span
              aria-hidden="true"
              data-ecliptic-track="true"
              className="pointer-events-none absolute inset-x-2 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] via-[var(--star-hairline-strong)] to-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] forced-colors:hidden"
            />
            {tokens.map((token) => {
              if (token === "ellipsis-left" || token === "ellipsis-right") {
                return <ConstellationEllipsis key={token} />;
              }

              const isActive = token === currentPage;
              return (
                <button
                  key={token}
                  type="button"
                  disabled={disabled}
                  aria-current={isActive ? "page" : undefined}
                  aria-label={`第 ${token} 页`}
                  onClick={() => goTo(token)}
                  className={cn(
                    "relative inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border px-2 font-star-mono text-xs tabular-nums transition-[color,border-color,background-color] duration-150 outline-none disabled:cursor-not-allowed disabled:opacity-45",
                    isActive
                      ? "border-transparent font-semibold text-[var(--star-text)] forced-colors:border-[Highlight] forced-colors:text-[Highlight]"
                      : "border-transparent bg-transparent text-[var(--star-text-muted)] hover:border-[var(--star-border)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]",
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId={`${uid}-active-page`}
                      aria-hidden="true"
                      transition={
                        isReduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 32 }
                      }
                      className="pointer-events-none absolute inset-0 rounded-[var(--star-radius-control)] border border-[color-mix(in_oklab,var(--star-accent)_65%,var(--star-border-strong))] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface-elevated))] shadow-[0_0_16px_-4px_color-mix(in_oklab,var(--star-accent)_65%,transparent)]"
                    >
                      {/* Tilted elliptical orbit arc + companion satellite spark */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 40 40"
                        className="pointer-events-none absolute -inset-1 h-[calc(100%+8px)] w-[calc(100%+8px)] overflow-visible forced-colors:hidden"
                      >
                        <ellipse
                          cx="20"
                          cy="20"
                          rx="19"
                          ry="10.5"
                          transform="rotate(-18 20 20)"
                          fill="none"
                          stroke="color-mix(in oklab, var(--star-accent) 55%, transparent)"
                          strokeWidth="0.9"
                          strokeDasharray="2.5 2"
                        />
                        <g transform="rotate(-18 20 20)">
                          <circle
                            cx="39"
                            cy="20"
                            r="3.2"
                            fill="color-mix(in oklab, var(--star-accent) 34%, transparent)"
                          />
                          <circle cx="39" cy="20" r="1.55" fill="var(--star-spark)" />
                        </g>
                      </svg>
                    </motion.span>
                  ) : null}
                  <span className="relative z-10">{token}</span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          aria-label="下一页"
          disabled={isNextDisabled}
          onClick={() => goTo(currentPage + 1)}
          className={navButtonClass}
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {showQuickJumper ? (
          <div className="ml-2 inline-flex items-center gap-1.5 text-xs text-[var(--star-text-faint)]">
            <span>跳至</span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="跳转页码"
              disabled={disabled}
              value={jumpInput}
              placeholder={String(currentPage)}
              onChange={(event) => {
                const digitsOnly = event.target.value.replace(/[^\d]/g, "");
                setJumpInput(digitsOnly);
              }}
              onKeyDown={handleJumpKeyDown}
              className="h-8 w-12 rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] px-2 text-center font-star-mono text-xs text-[var(--star-text)] tabular-nums transition-colors outline-none placeholder:text-[var(--star-text-faint)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--star-accent)_22%,transparent)] disabled:cursor-not-allowed disabled:opacity-45"
            />
            <span>页</span>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
