import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckSquare, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface SelectionDockProps {
  count: number;
  totalCount?: number;
  onSelectAll?: () => void;
  onClear: () => void;
  actions: React.ReactNode;
  position?: "fixed" | "sticky" | "inline";
  ariaLabel?: string;
  className?: string;
}

export function SelectionDock({
  count,
  totalCount,
  onSelectAll,
  onClear,
  actions,
  position = "fixed",
  ariaLabel = "批量操作栏",
  className,
}: SelectionDockProps) {
  const { isReduced, isVivid } = useStarMotion();
  const hasInteractedRef = useRef(false);
  const [liveMessage, setLiveMessage] = useState("");

  useEffect(() => {
    if (count > 0) {
      hasInteractedRef.current = true;
      setLiveMessage(
        totalCount !== undefined ? `已选择 ${count} / ${totalCount} 项` : `已选择 ${count} 项`,
      );
    } else if (hasInteractedRef.current) {
      setLiveMessage("已清空选择");
    }
  }, [count, totalCount]);

  const showSelectAll =
    onSelectAll !== undefined && (totalCount === undefined || count < totalCount);

  const wrapperClass =
    position === "fixed"
      ? "pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
      : position === "sticky"
        ? "pointer-events-none sticky bottom-4 z-30 flex justify-center px-2"
        : "flex justify-center";

  const wrapperStyle: React.CSSProperties | undefined =
    position === "fixed"
      ? {
          bottom: "max(1.5rem, calc(1rem + var(--star-safe-bottom)))",
          paddingLeft: "max(1rem, var(--star-safe-left))",
          paddingRight: "max(1rem, var(--star-safe-right))",
        }
      : undefined;

  return (
    <>
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveMessage}
      </span>

      <div className={cn(wrapperClass, position === "inline" && className)} style={wrapperStyle}>
        <AnimatePresence>
          {count > 0 ? (
            <motion.div
              key="star-selection-dock"
              role="region"
              aria-label={ariaLabel}
              initial={isReduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={isReduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: isReduced ? 0.1 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "pointer-events-auto relative inline-flex max-w-full flex-wrap items-center gap-2 rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_95%,black_5%)] px-3 py-2 text-sm text-[var(--star-text)] shadow-[0_20px_54px_-16px_rgba(0,0,0,0.86),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_16%,transparent)] backdrop-blur-xl",
                isVivid &&
                  "shadow-[0_22px_60px_-14px_rgba(0,0,0,0.9),0_0_0_1px_color-mix(in_oklab,var(--star-accent)_28%,transparent),0_0_32px_-10px_color-mix(in_oklab,var(--star-accent)_40%,transparent)]",
                "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:shadow-none",
                position !== "inline" && className,
              )}
            >
              {/* Top spectral hairline */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[var(--star-accent)] to-transparent opacity-75 forced-colors:hidden"
              />

              {/* Count badge */}
              <div className="flex items-center gap-2 pr-1">
                <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-[calc(var(--star-radius-control)-2px)] border border-[color-mix(in_oklab,var(--star-accent)_45%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] px-1.5 font-star-mono text-[12px] font-semibold text-[var(--star-accent)] forced-colors:border-[Highlight] forced-colors:text-[Highlight]">
                  {count}
                </span>
                <span className="text-[13px] font-medium whitespace-nowrap text-[var(--star-text)]">
                  {totalCount !== undefined ? `已选 / 共 ${totalCount} 项` : "项已选中"}
                </span>
              </div>

              {showSelectAll ? (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className={cn(
                    "inline-flex h-7 min-h-[24px] cursor-pointer items-center gap-1 rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-transparent px-2.5 text-[12px] font-medium whitespace-nowrap text-[var(--star-text-muted)] transition-colors outline-none",
                    "hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                    "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                  )}
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>全选</span>
                </button>
              ) : null}

              <span
                aria-hidden="true"
                className="h-5 w-px shrink-0 bg-[var(--star-border-strong)] forced-colors:bg-[CanvasText]"
              />

              <div className="flex flex-wrap items-center gap-1.5">{actions}</div>

              <span
                aria-hidden="true"
                className="h-5 w-px shrink-0 bg-[var(--star-border-strong)] forced-colors:bg-[CanvasText]"
              />

              <button
                type="button"
                aria-label="清空选择"
                onClick={onClear}
                className={cn(
                  "inline-flex h-7 min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center gap-1 rounded-[var(--star-radius-control)] px-2 text-[12px] font-medium whitespace-nowrap text-[var(--star-text-muted)] transition-colors outline-none",
                  "hover:bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] hover:text-[var(--star-text)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                  "forced-colors:text-[CanvasText]",
                )}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>清空</span>
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
