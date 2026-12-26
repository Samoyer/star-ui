import React from "react";
import { cn } from "@/lib/cn";
import { StarCopyButton } from "./star-button-group";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export interface EphemerisSpecItem {
  key?: string;
  label: React.ReactNode;
  value: React.ReactNode;
  copyValue?: string;
  unit?: string;
  mono?: boolean;
  copyable?: boolean;
  span?: 1 | 2 | 3;
}

export interface EphemerisSpecsProps {
  items: EphemerisSpecItem[];
  title?: React.ReactNode;
  columns?: 1 | 2 | 3;
  layout?: "horizontal" | "vertical";
  bordered?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

const COLUMN_CLASSES: Record<1 | 2 | 3, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
};

const SPAN_CLASSES: Record<1 | 2 | 3, string> = {
  1: "col-span-1",
  2: "col-span-1 sm:col-span-2",
  3: "col-span-1 sm:col-span-2 lg:col-span-3",
};

function resolveCopyText(item: EphemerisSpecItem): string {
  if (item.copyValue !== undefined) return item.copyValue;
  if (typeof item.value === "string" || typeof item.value === "number") {
    return String(item.value);
  }
  return "";
}

export function EphemerisSpecs({
  items,
  title,
  columns = 2,
  layout = "vertical",
  bordered = true,
  surface,
  className,
}: EphemerisSpecsProps) {
  const { isReduced } = useStarMotion();
  const isHorizontal = layout === "horizontal";

  return (
    <div
      data-surface={surface}
      className={cn(
        "relative w-full",
        bordered &&
          "star-surface-panel overflow-hidden rounded-[var(--star-radius)] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {bordered ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 z-10 h-px overflow-hidden bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--star-accent)_45%,transparent)] to-transparent forced-colors:hidden"
        >
          {!isReduced ? (
            <span
              aria-hidden="true"
              className="star-shimmer-rail block h-full w-1/3 bg-gradient-to-r from-transparent via-[var(--star-spark)] to-transparent forced-colors:hidden"
            />
          ) : null}
        </span>
      ) : null}

      {title ? (
        <div
          className={cn(
            "flex items-center justify-between gap-2 text-[12px] font-medium tracking-wide text-[var(--star-text-muted)] uppercase",
            bordered
              ? "border-b border-[var(--star-hairline)] bg-[var(--star-surface)] px-4 py-2.5 forced-colors:border-[CanvasText]"
              : "mb-2.5",
          )}
        >
          <span className="truncate text-[var(--star-text)] normal-case">{title}</span>
        </div>
      ) : null}

      <div className={bordered ? "overflow-hidden" : undefined}>
        <dl
          className={cn(
            "m-0 grid p-0",
            COLUMN_CLASSES[columns],
            bordered ? "-mt-px -ml-px" : "gap-x-6 gap-y-4",
          )}
        >
          {items.map((item, idx) => {
            const itemKey =
              item.key ?? (typeof item.label === "string" ? `${item.label}-${idx}` : `spec-${idx}`);
            const span = item.span ? (Math.min(item.span, columns) as 1 | 2 | 3) : 1;
            const copyText = item.copyable ? resolveCopyText(item) : "";
            const canCopy = Boolean(item.copyable && copyText.length > 0);
            const labelAria =
              typeof item.label === "string" ? `复制${item.label}` : "复制数值";

            return (
              <div
                key={itemKey}
                className={cn(
                  "group/spec relative min-w-0 hover:bg-[color-mix(in_oklab,var(--star-accent)_6%,transparent)]",
                  !isReduced && "transition-[opacity,background-color] duration-150",
                  SPAN_CLASSES[span],
                  bordered &&
                    "border-t border-l border-[var(--star-hairline)] bg-transparent px-[var(--star-cell-px,14px)] py-[var(--star-cell-py,10px)] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                  isHorizontal
                    ? "flex items-center justify-between gap-3"
                    : "flex flex-col gap-1",
                )}
              >
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-y-1.5 w-[2px] rounded-full bg-[var(--star-accent)] opacity-0 group-hover/spec:opacity-100 forced-colors:hidden",
                  bordered ? "left-0" : "-left-2",
                  !isReduced && "transition-[opacity,background-color] duration-150",
                )}
              />
              <dt
                className={cn(
                  "m-0 text-[12px] font-medium text-[var(--star-text-muted)]",
                  isHorizontal && "shrink-0",
                )}
              >
                {item.label}
              </dt>
              <dd
                className={cn(
                  "m-0 flex min-w-0 items-center gap-2 text-[13px] text-[var(--star-text)]",
                  isHorizontal && "justify-end text-right",
                )}
              >
                <span
                  className={cn(
                    "min-w-0 break-words",
                    item.mono && "font-star-mono text-[12.5px]",
                  )}
                >
                  {item.value}
                  {item.unit ? (
                    <span className="ml-1 text-[11px] font-normal text-[var(--star-text-faint)]">
                      {item.unit}
                    </span>
                  ) : null}
                </span>

                {canCopy ? (
                  <StarCopyButton
                    value={copyText}
                    iconOnly
                    size="sm"
                    variant="celestial"
                    label={labelAria}
                    className="h-6 w-6 shrink-0"
                  />
                ) : null}
              </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </div>
  );
}
