import { useCallback, useId, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { SpectralBar } from "./spectral-bar";
import { useStarMotion } from "./star-provider";

export interface HyperspaceTask {
  id: string;
  label: string;
  meta?: string;
  checked?: boolean;
  disabled?: boolean;
}

export interface HyperspaceChecklistProps {
  items: HyperspaceTask[];
  onToggle?: (id: string, checked: boolean) => void;
  showProgress?: boolean;
  title?: string;
  className?: string;
}

export function HyperspaceChecklist({
  items,
  onToggle,
  showProgress = true,
  title,
  className,
}: HyperspaceChecklistProps) {
  const { isReduced, isVivid } = useStarMotion();
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [internalChecked, setInternalChecked] = useState<Record<string, boolean>>({});

  const isItemChecked = useCallback(
    (item: HyperspaceTask) => {
      if (item.checked !== undefined) return item.checked;
      return Boolean(internalChecked[item.id]);
    },
    [internalChecked],
  );

  const handleToggle = useCallback(
    (item: HyperspaceTask, nextChecked: boolean) => {
      if (item.disabled) return;
      if (item.checked === undefined) {
        setInternalChecked((prev) => ({ ...prev, [item.id]: nextChecked }));
      }
      onToggle?.(item.id, nextChecked);
    },
    [onToggle],
  );

  const totalCount = items.length;
  const completedCount = items.reduce((acc, item) => acc + (isItemChecked(item) ? 1 : 0), 0);

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-4 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-plate)] p-5",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
        className,
      )}
    >
      {title || showProgress ? (
        <div className="flex flex-col gap-2.5">
          {title ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold tracking-tight text-[var(--star-text)]">
                {title}
              </h3>
              <span className="rounded-full border border-[var(--star-hairline-strong)] bg-[var(--star-surface)] px-2.5 py-0.5 font-star-mono text-[11px] text-[var(--star-text-muted)] forced-colors:border-[CanvasText]">
                {completedCount} / {totalCount}
              </span>
            </div>
          ) : null}

          {showProgress ? (
            <SpectralBar
              value={completedCount}
              max={Math.max(1, totalCount)}
              showFraunhofer={false}
              showScale={false}
              label={title ? "航前序列完成度" : `任务进度 (${completedCount}/${totalCount})`}
            />
          ) : null}
        </div>
      ) : null}

      <ul className="flex flex-col divide-y divide-[var(--star-hairline)]">
        {items.map((item) => {
          const checked = isItemChecked(item);
          const inputId = `hyperspace-task-${baseId}-${item.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;

          return (
            <li key={item.id} className="py-2.5 first:pt-1 last:pb-1">
              <label
                htmlFor={inputId}
                className={cn(
                  "group flex items-start gap-3 rounded-[var(--star-radius-control)] px-2 py-1.5 transition-colors",
                  item.disabled
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer hover:bg-[var(--star-surface)]",
                )}
              >
                <span className="relative mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center">
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    disabled={item.disabled}
                    onChange={(event) => handleToggle(item, event.target.checked)}
                    className={cn(
                      "peer h-4.5 w-4.5 cursor-pointer appearance-none rounded-[5px] border transition-colors",
                      "border-[var(--star-border-strong)] bg-[var(--star-surface)]",
                      "checked:border-[var(--star-accent)] checked:bg-[var(--star-accent)]",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                      "disabled:cursor-not-allowed",
                      "forced-colors:appearance-auto",
                    )}
                    style={{
                      boxShadow:
                        checked && !isReduced
                          ? isVivid
                            ? "0 0 14px color-mix(in oklab, var(--star-accent) 70%, transparent)"
                            : "0 0 8px color-mix(in oklab, var(--star-accent) 45%, transparent)"
                          : undefined,
                    }}
                  />
                  <Check
                    aria-hidden="true"
                    strokeWidth={2.75}
                    className={cn(
                      "pointer-events-none absolute h-3 w-3 text-[var(--star-accent-fg)] transition-opacity duration-150",
                      checked ? "opacity-100" : "opacity-0",
                      "forced-colors:hidden",
                    )}
                  />
                </span>

                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span
                    data-checked={checked ? "true" : "false"}
                    className={cn(
                      "star-hyperspace-strike text-[13.5px] leading-snug transition-colors duration-200",
                      checked ? "text-[var(--star-text-muted)]" : "text-[var(--star-text)]",
                    )}
                  >
                    {item.label}
                  </span>

                  {item.meta ? (
                    <span className="shrink-0 font-star-mono text-[11px] text-[var(--star-text-faint)]">
                      {item.meta}
                    </span>
                  ) : null}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
