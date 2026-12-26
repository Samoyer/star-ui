import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  LoaderCircle,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { StarCopyButton } from "./star-button-group";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export type ProbeStatus = "pending" | "running" | "success" | "error";

export interface ProbeToolCall {
  id: string;
  name: string;
  status: ProbeStatus;
  input?: unknown;
  output?: unknown;
  durationMs?: number;
  defaultOpen?: boolean;
}

export interface ProbeTaskItem {
  id: string;
  label: string;
  status: ProbeStatus;
}

export interface ProbeSourceItem {
  id: string;
  title: string;
  url?: string;
  domain?: string;
}

export interface ProbeExecutionLogProps {
  calls: ProbeToolCall[];
  tasks?: ProbeTaskItem[];
  sources?: ProbeSourceItem[];
  surface?: StarSurfaceStyle;
  className?: string;
}

const STATUS_META: Record<
  ProbeStatus,
  { label: string; colorClass: string; badgeClass: string }
> = {
  pending: {
    label: "待执行",
    colorClass: "text-[var(--star-text-muted)]",
    badgeClass:
      "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] text-[var(--star-text-muted)]",
  },
  running: {
    label: "运行中",
    colorClass: "text-[var(--star-accent)]",
    badgeClass:
      "border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] text-[var(--star-accent)]",
  },
  success: {
    label: "已完成",
    colorClass: "text-[var(--star-success)]",
    badgeClass:
      "border-[color-mix(in_oklab,var(--star-success)_38%,transparent)] bg-[color-mix(in_oklab,var(--star-success)_10%,transparent)] text-[var(--star-success)]",
  },
  error: {
    label: "异常",
    colorClass: "text-[var(--star-danger)]",
    badgeClass:
      "border-[color-mix(in_oklab,var(--star-danger)_42%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_12%,transparent)] text-[var(--star-danger)]",
  },
};

function StatusIcon({
  status,
  isReduced,
  className,
}: {
  status: ProbeStatus;
  isReduced: boolean;
  className?: string;
}) {
  const color = STATUS_META[status].colorClass;
  if (status === "running") {
    return (
      <LoaderCircle
        className={cn("h-3.5 w-3.5 shrink-0", !isReduced && "animate-spin", color, className)}
        aria-hidden="true"
      />
    );
  }
  if (status === "success") {
    return (
      <CheckCircle2
        className={cn("h-3.5 w-3.5 shrink-0", color, className)}
        aria-hidden="true"
      />
    );
  }
  if (status === "error") {
    return (
      <AlertCircle
        className={cn("h-3.5 w-3.5 shrink-0", color, className)}
        aria-hidden="true"
      />
    );
  }
  return (
    <Clock
      className={cn("h-3.5 w-3.5 shrink-0", color, className)}
      aria-hidden="true"
    />
  );
}

function StatusBadge({ status, isReduced }: { status: ProbeStatus; isReduced: boolean }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-[var(--star-radius-control)] border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        meta.badgeClass,
        "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
      )}
    >
      <StatusIcon status={status} isReduced={isReduced} className="h-3 w-3" />
      <span>{meta.label}</span>
    </span>
  );
}

function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0ms";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatPayload(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/");
}

function ToolCallRow({
  call,
  isReduced,
}: {
  call: ProbeToolCall;
  isReduced: boolean;
}) {
  const [open, setOpen] = useState<boolean>(Boolean(call.defaultOpen));
  const hasInput = call.input !== undefined;
  const hasOutput = call.output !== undefined;
  const formattedInput = hasInput ? formatPayload(call.input) : undefined;
  const formattedOutput = hasOutput ? formatPayload(call.output) : undefined;

  return (
    <details
      open={open}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        if (next !== open) setOpen(next);
      }}
      className={cn(
        "star-accordion-details overflow-hidden rounded-[var(--star-radius-control)] border bg-[var(--star-card-inset-bg)]",
        call.status === "error"
          ? "border-[color-mix(in_oklab,var(--star-danger)_42%,var(--star-border))]"
          : call.status === "running"
            ? "border-[color-mix(in_oklab,var(--star-accent)_40%,var(--star-border))]"
            : "border-[var(--star-card-inset-border)]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
      )}
    >
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center justify-between gap-2.5 px-3 py-2 text-xs select-none",
          "transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--star-text)_4%,transparent)]",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--star-accent)]",
          "[&::-webkit-details-marker]:hidden",
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-[var(--star-text-muted)]",
              !isReduced && "transition-transform duration-200 ease-[var(--star-ease)]",
              open && "rotate-90 text-[var(--star-accent)]",
            )}
          />
          <Terminal
            className="h-3.5 w-3.5 shrink-0 text-[var(--star-text-muted)]"
            aria-hidden="true"
          />
          <span className="font-star-mono truncate font-medium text-[var(--star-text)]">
            {call.name}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {call.durationMs !== undefined ? (
            <span className="font-star-mono text-[11px] text-[var(--star-text-faint)] tabular-nums">
              {formatDuration(call.durationMs)}
            </span>
          ) : null}
          <StatusBadge status={call.status} isReduced={isReduced} />
        </span>
      </summary>

      <div className="flex flex-col gap-2.5 border-t border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_72%,transparent)] p-3">
        {formattedInput !== undefined ? (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[var(--star-text-muted)]">
                输入参数
              </span>
              <StarCopyButton
                value={formattedInput}
                iconOnly
                variant="celestial"
                size="sm"
                className="h-6 w-6"
                aria-label="复制输入参数"
              />
            </div>
            <pre className="star-scroll-area font-star-mono max-h-48 overflow-auto rounded-[calc(var(--star-radius-control)-2px)] border border-[var(--star-hairline)] bg-[var(--star-bg)] p-2.5 text-xs leading-relaxed text-[var(--star-text)]">
              <code>{formattedInput}</code>
            </pre>
          </div>
        ) : null}

        {formattedOutput !== undefined ? (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[var(--star-text-muted)]">
                执行输出
              </span>
              <StarCopyButton
                value={formattedOutput}
                iconOnly
                variant="celestial"
                size="sm"
                className="h-6 w-6"
                aria-label="复制执行输出"
              />
            </div>
            <pre
              className={cn(
                "star-scroll-area font-star-mono max-h-56 overflow-auto rounded-[calc(var(--star-radius-control)-2px)] border p-2.5 text-xs leading-relaxed",
                call.status === "error"
                  ? "border-[color-mix(in_oklab,var(--star-danger)_42%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_8%,var(--star-bg))] text-[var(--star-text)]"
                  : "border-[var(--star-hairline)] bg-[var(--star-bg)] text-[var(--star-text)]",
              )}
            >
              <code>{formattedOutput}</code>
            </pre>
          </div>
        ) : null}

        {!hasInput && !hasOutput ? (
          <p className="text-xs text-[var(--star-text-faint)]">暂无输入或输出载荷</p>
        ) : null}
      </div>
    </details>
  );
}

export function ProbeExecutionLog({
  calls,
  tasks,
  sources,
  surface,
  className,
}: ProbeExecutionLogProps) {
  const { isReduced } = useStarMotion();
  const completedTaskCount = tasks ? tasks.filter((t) => t.status === "success").length : 0;

  return (
    <div
      data-surface={surface}
      className={cn(
        "star-surface-panel flex w-full flex-col gap-3 rounded-[var(--star-radius)] p-3.5",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {tasks && tasks.length > 0 ? (
        <section aria-label="执行计划" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[var(--star-text)]">执行计划</span>
            <span className="font-star-mono text-[11px] text-[var(--star-text-muted)] tabular-nums">
              {completedTaskCount} / {tasks.length}
            </span>
          </div>
          <ul className="flex flex-col gap-1.5">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center justify-between gap-2 rounded-[var(--star-radius-control)] border border-[var(--star-card-inset-border)] bg-[var(--star-card-inset-bg)] px-2.5 py-1.5 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <StatusIcon status={task.status} isReduced={isReduced} />
                  <span
                    className={cn(
                      "truncate",
                      task.status === "success"
                        ? "text-[var(--star-text-muted)] line-through decoration-[var(--star-hairline-strong)]"
                        : "text-[var(--star-text)]",
                    )}
                  >
                    {task.label}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-[var(--star-text-faint)]">
                  {STATUS_META[task.status].label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {calls.length > 0 ? (
        <section aria-label="工具调用记录" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[var(--star-text)]">工具调用</span>
            <span className="font-star-mono text-[11px] text-[var(--star-text-muted)] tabular-nums">
              {calls.length} 项
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {calls.map((call) => (
              <ToolCallRow key={call.id} call={call} isReduced={isReduced} />
            ))}
          </div>
        </section>
      ) : null}

      {sources && sources.length > 0 ? (
        <section aria-label="引用来源" className="flex flex-col gap-2 border-t border-[var(--star-hairline)] pt-2.5">
          <span className="text-xs font-medium text-[var(--star-text-muted)]">引用来源</span>
          <ul className="flex flex-wrap gap-1.5">
            {sources.map((source) => {
              const safeUrl = source.url && isSafeHref(source.url) ? source.url : undefined;
              const chipClass = cn(
                "inline-flex max-w-full items-center gap-1.5 rounded-[var(--star-radius-control)] border border-[var(--star-card-inset-border)]",
                "bg-[var(--star-card-inset-bg)] px-2.5 py-1 text-xs text-[var(--star-text)]",
                safeUrl &&
                  "transition-colors duration-150 hover:border-[var(--star-accent)] hover:text-[var(--star-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
              );
              const content = (
                <>
                  <Globe className="h-3 w-3 shrink-0 text-[var(--star-accent)]" aria-hidden="true" />
                  <span className="max-w-[200px] truncate">{source.title}</span>
                  {source.domain ? (
                    <span className="font-star-mono shrink-0 text-[10px] text-[var(--star-text-faint)]">
                      {source.domain}
                    </span>
                  ) : null}
                  {safeUrl ? (
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                  ) : null}
                </>
              );

              return (
                <li key={source.id}>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={chipClass}
                    >
                      {content}
                    </a>
                  ) : (
                    <span className={chipClass}>{content}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
