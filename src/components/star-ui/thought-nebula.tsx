import { useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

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
  surface?: StarSurfaceStyle;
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

function ProtostarCore({
  status,
  isReduced,
}: {
  status: ThoughtNebulaStatus;
  isReduced: boolean;
}) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="h-[18px] w-[18px] shrink-0 overflow-visible forced-colors:text-[CanvasText]"
    >
      {status === "thinking" ? (
        <>
          <circle
            cx="9"
            cy="9"
            r="7"
            stroke="color-mix(in oklab, var(--star-accent) 24%, transparent)"
            strokeWidth="0.9"
            strokeDasharray="2 2.5"
          />
          <g
            style={{ transformOrigin: "9px 9px" }}
            className={cn(!isReduced && "star-spin-slow")}
          >
            <path
              d="M9 2.2C12.2 2.5 14.5 5 14.2 7.8C13.8 6.1 12.1 4.6 9.8 4.4C8.4 4.3 7.3 5 6.8 6"
              stroke="var(--star-accent)"
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity="0.9"
            />
            <path
              d="M9 15.8C5.8 15.5 3.5 13 3.8 10.2C4.2 11.9 5.9 13.4 8.2 13.6C9.6 13.7 10.7 13 11.2 12"
              stroke="var(--star-accent-2)"
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
          <g
            style={{ transformOrigin: "9px 9px" }}
            className={cn(!isReduced && "star-spin-slower-rev")}
          >
            <circle cx="9" cy="2.6" r="0.9" fill="var(--star-spark)" />
            <circle cx="9" cy="15.4" r="0.85" fill="var(--star-accent-2)" />
          </g>
          <circle
            cx="9"
            cy="9"
            r="2.4"
            fill="var(--star-accent)"
            className={cn(!isReduced && "star-pulsar-dot")}
            style={{ transformOrigin: "9px 9px" }}
          />
          <circle cx="9" cy="9" r="1.1" fill="var(--star-spark)" />
        </>
      ) : status === "error" ? (
        <>
          <circle
            cx="9"
            cy="9"
            r="6.2"
            stroke="var(--star-danger)"
            strokeWidth="1.3"
            strokeDasharray="6.5 3.2 4 2.8"
            opacity="0.92"
          />
          <circle
            cx="9"
            cy="9"
            r="4"
            stroke="color-mix(in oklab, var(--star-danger) 48%, transparent)"
            strokeWidth="0.9"
            strokeDasharray="3.5 2.5"
          />
          <path
            d="M11.6 3.1L10.3 5.7M6.3 12.6L5.1 15"
            stroke="var(--star-danger)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <circle cx="9" cy="9" r="2.1" fill="var(--star-danger)" />
        </>
      ) : (
        <>
          <circle
            cx="9"
            cy="9"
            r="5.6"
            fill="color-mix(in oklab, var(--star-accent) 16%, transparent)"
          />
          <path
            d="M9 1.6L10.25 7.75L16.4 9L10.25 10.25L9 16.4L7.75 10.25L1.6 9L7.75 7.75L9 1.6Z"
            fill="var(--star-accent)"
          />
          <path
            d="M9 4.4L9.55 8.45L13.6 9L9.55 9.55L9 13.6L8.45 9.55L4.4 9L8.45 8.45L9 4.4Z"
            fill="var(--star-spark)"
          />
        </>
      )}
    </svg>
  );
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
      <span
        aria-hidden="true"
        className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <circle
            cx="7"
            cy="7"
            r="4.5"
            fill="color-mix(in oklab, var(--star-success) 18%, transparent)"
            stroke="color-mix(in oklab, var(--star-success) 55%, transparent)"
            strokeWidth="0.9"
          />
          <path
            d="M7 2.8L7.85 6.15L11.2 7L7.85 7.85L7 11.2L6.15 7.85L2.8 7L6.15 6.15L7 2.8Z"
            fill="var(--star-success)"
          />
        </svg>
      </span>
    );
  }
  return (
    <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_48%,transparent)]",
          !isReduced && "star-pulsar-wave",
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "h-2 w-2 rounded-full bg-[var(--star-accent)] shadow-[0_0_6px_var(--star-accent)]",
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
  surface,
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
        data-surface={surface}
        className={cn(
          "star-surface-panel star-accordion-details group overflow-hidden rounded-[var(--star-radius)]",
          status === "error"
            ? "border-[color-mix(in_oklab,var(--star-danger)_46%,var(--star-panel-border))]!"
            : status === "thinking"
              ? "border-[color-mix(in_oklab,var(--star-accent)_42%,var(--star-panel-border))]!"
              : undefined,
          "forced-colors:border-[CanvasText]! forced-colors:bg-[Canvas]",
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

            <ProtostarCore status={status} isReduced={isReduced} />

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
                const nextStep = !isLast ? steps[index + 1] : undefined;
                const nextStatus = nextStep
                  ? (nextStep.status ?? (status === "error" ? "error" : "done"))
                  : undefined;
                const isSolidStarlight = stepStatus === "done" && nextStatus === "done";
                const isErrorLink = stepStatus === "error" || nextStatus === "error";
                return (
                  <li key={step.id} className="relative flex items-start gap-2.5">
                    {!isLast ? (
                      <span
                        aria-hidden="true"
                        data-constellation-link={isSolidStarlight ? "solid" : "dashed"}
                        className={cn(
                          "absolute top-4 bottom-[-10px] left-[6.5px] w-px forced-colors:border-[CanvasText] forced-colors:bg-[CanvasText]",
                          isSolidStarlight
                            ? "bg-gradient-to-b from-[var(--star-success)] via-[var(--star-spark)] to-[var(--star-success)] opacity-85 shadow-[0_0_6px_color-mix(in_oklab,var(--star-success)_55%,transparent)]"
                            : isErrorLink
                              ? "border-l border-dashed border-[color-mix(in_oklab,var(--star-danger)_55%,transparent)] bg-transparent"
                              : "border-l border-dashed border-[color-mix(in_oklab,var(--star-accent)_48%,var(--star-hairline-strong))] bg-transparent",
                        )}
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
