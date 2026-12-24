import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type ThoughtNebulaStatus = "thinking" | "done" | "error";

export interface ThoughtNebulaStep {
  id: string;
  label: string;
  detail?: string;
  status?: ThoughtNebulaStatus;
  durationMs?: number;
}

export interface ThoughtNebulaProps {
  status?: ThoughtNebulaStatus;
  title?: string;
  durationMs?: number;
  autoCollapseOnDone?: boolean;
  steps?: ThoughtNebulaStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
  className?: string;
}

const STATUS_META: Record<
  ThoughtNebulaStatus,
  { label: string; defaultTitle: string; liveMessage: string }
> = {
  thinking: {
    label: "思考中",
    defaultTitle: "星核推演中…",
    liveMessage: "正在思考推理过程",
  },
  done: {
    label: "已完成",
    defaultTitle: "思考完成",
    liveMessage: "思考推理已完成",
  },
  error: {
    label: "推演异常",
    defaultTitle: "思考过程异常中断",
    liveMessage: "思考推理发生异常",
  },
};

function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0.0s";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  return `${mins}m ${rem}s`;
}

function StepIcon({ status, isReduced }: { status: ThoughtNebulaStatus; isReduced: boolean }) {
  if (status === "error") {
    return (
      <AlertCircle
        className="h-3.5 w-3.5 shrink-0 text-[var(--star-danger)]"
        aria-hidden="true"
      />
    );
  }
  if (status === "done") {
    return (
      <CheckCircle2
        className="h-3.5 w-3.5 shrink-0 text-[var(--star-success)]"
        aria-hidden="true"
      />
    );
  }
  return (
    <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
      <span
        aria-hidden="true"
        className={cn(
          "h-2 w-2 rounded-full bg-[var(--star-accent)]",
          !isReduced && "star-pulsar-dot",
        )}
      />
    </span>
  );
}

export function ThoughtNebula({
  status = "thinking",
  title,
  durationMs,
  autoCollapseOnDone = false,
  steps,
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  children,
  className,
}: ThoughtNebulaProps) {
  const { isReduced } = useStarMotion();
  const isControlled = controlledOpen !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState<boolean>(() =>
    defaultOpen !== undefined ? defaultOpen : status === "thinking",
  );
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const prevStatusRef = useRef<ThoughtNebulaStatus>(status);
  const startedAtRef = useRef<number>(Date.now());
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  useEffect(() => {
    const prevStatus = prevStatusRef.current;
    prevStatusRef.current = status;

    if (prevStatus !== "thinking" && status === "thinking") {
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      if (!isControlled) {
        setUncontrolledOpen(true);
      } else {
        onOpenChange?.(true);
      }
      return;
    }

    if (prevStatus === "thinking" && status === "done" && autoCollapseOnDone) {
      if (!isControlled) {
        setUncontrolledOpen(false);
      } else {
        onOpenChange?.(false);
      }
    }
  }, [autoCollapseOnDone, isControlled, onOpenChange, status]);

  useEffect(() => {
    if (status !== "thinking") return;
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAtRef.current);
    }, 100);
    return () => {
      window.clearInterval(timer);
    };
  }, [status]);

  const meta = STATUS_META[status];
  const displayTitle = title ?? meta.defaultTitle;
  const displayDuration =
    status === "thinking" ? (durationMs ?? elapsedMs) : durationMs;

  const handleToggle = (event: React.SyntheticEvent<HTMLDetailsElement>) => {
    const nextOpen = event.currentTarget.open;
    if (nextOpen === isOpen) return;
    if (!isControlled) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  return (
    <div className={cn("w-full", className)}>
      <span role="status" aria-live="polite" className="sr-only">
        {meta.liveMessage}
        {displayDuration !== undefined ? `，用时 ${formatDuration(displayDuration)}` : ""}
      </span>

      <details
        open={isOpen}
        onToggle={handleToggle}
        className={cn(
          "star-accordion-details group overflow-hidden rounded-[var(--star-radius)] border bg-[var(--star-surface)] backdrop-blur-md",
          status === "error"
            ? "border-[color-mix(in_oklab,var(--star-danger)_46%,var(--star-border))]"
            : status === "thinking"
              ? "border-[color-mix(in_oklab,var(--star-accent)_42%,var(--star-border))]"
              : "border-[var(--star-border)]",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        )}
      >
        <summary
          className={cn(
            "flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm select-none",
            "transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--star-text)_4%,transparent)]",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <ChevronRight
              aria-hidden="true"
              className={cn(
                "h-4 w-4 shrink-0 text-[var(--star-text-muted)]",
                !isReduced && "transition-transform duration-200 ease-[var(--star-ease)]",
                isOpen && "rotate-90 text-[var(--star-accent)]",
              )}
            />

            {status === "thinking" ? (
              <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-2 w-2 rounded-full bg-[var(--star-accent)] shadow-[0_0_10px_var(--star-accent)]",
                    !isReduced && "star-pulsar-dot",
                  )}
                />
              </span>
            ) : status === "error" ? (
              <AlertCircle
                className="h-4 w-4 shrink-0 text-[var(--star-danger)]"
                aria-hidden="true"
              />
            ) : (
              <Sparkles
                className="h-4 w-4 shrink-0 text-[var(--star-accent)]"
                aria-hidden="true"
              />
            )}

            <span
              className={cn(
                "truncate font-medium",
                status === "thinking" && !isReduced
                  ? "star-shimmer-text"
                  : status === "error"
                    ? "text-[var(--star-danger)]"
                    : "text-[var(--star-text)]",
              )}
            >
              {displayTitle}
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-2">
            {displayDuration !== undefined ? (
              <span className="font-star-mono text-xs text-[var(--star-text-muted)] tabular-nums">
                {formatDuration(displayDuration)}
              </span>
            ) : null}

            <span
              className={cn(
                "inline-flex items-center rounded-[var(--star-radius-control)] border px-2 py-0.5 text-[11px] font-medium",
                status === "thinking"
                  ? "border-[color-mix(in_oklab,var(--star-accent)_35%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] text-[var(--star-accent)]"
                  : status === "error"
                    ? "border-[color-mix(in_oklab,var(--star-danger)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_12%,transparent)] text-[var(--star-danger)]"
                    : "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-success)_10%,transparent)] text-[var(--star-success)]",
                "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
              )}
            >
              {meta.label}
            </span>
          </span>
        </summary>

        <div className="border-t border-[var(--star-hairline)] px-4 py-3 text-[13px] leading-relaxed text-[var(--star-text-muted)]">
          {steps && steps.length > 0 ? (
            <ol className="relative flex flex-col gap-2.5">
              {steps.map((step, index) => {
                const stepStatus = step.status ?? (status === "error" ? "error" : "done");
                const isLast = index === steps.length - 1;
                return (
                  <li key={step.id} className="relative flex items-start gap-2.5">
                    {!isLast ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-5 bottom-[-10px] left-[6.5px] w-px bg-[var(--star-hairline-strong)]"
                      />
                    ) : null}
                    <span className="mt-0.5">
                      <StepIcon status={stepStatus} isReduced={isReduced} />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[var(--star-text)]">
                          {step.label}
                        </span>
                        {step.durationMs !== undefined ? (
                          <span className="font-star-mono text-[11px] text-[var(--star-text-faint)] tabular-nums">
                            {formatDuration(step.durationMs)}
                          </span>
                        ) : null}
                      </div>
                      {step.detail ? (
                        <p className="text-xs leading-relaxed text-[var(--star-text-muted)]">
                          {step.detail}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : null}

          {children ? (
            <div className={cn(steps && steps.length > 0 && "mt-3 border-t border-[var(--star-hairline)] pt-3")}>
              {children}
            </div>
          ) : null}
        </div>
      </details>
    </div>
  );
}
