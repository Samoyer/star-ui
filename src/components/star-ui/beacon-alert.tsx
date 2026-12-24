import React, { useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type BeaconAlertTone = "info" | "success" | "warning" | "danger";
export type BeaconAlertVariant = "subtle" | "bordered" | "banner";

export interface BeaconAlertProps {
  tone?: BeaconAlertTone;
  variant?: BeaconAlertVariant;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
  role?: "alert" | "status";
  className?: string;
}

const TONE_META: Record<
  BeaconAlertTone,
  {
    colorVar: string;
    defaultRole: "alert" | "status";
    Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }
> = {
  info: {
    colorVar: "var(--star-info)",
    defaultRole: "status",
    Icon: Info,
  },
  success: {
    colorVar: "var(--star-success)",
    defaultRole: "status",
    Icon: CheckCircle2,
  },
  warning: {
    colorVar: "var(--star-warning)",
    defaultRole: "alert",
    Icon: AlertTriangle,
  },
  danger: {
    colorVar: "var(--star-danger)",
    defaultRole: "alert",
    Icon: AlertCircle,
  },
};

export function BeaconAlert({
  tone = "info",
  variant = "subtle",
  title,
  description,
  icon,
  action,
  dismissible = false,
  onDismiss,
  role,
  className,
}: BeaconAlertProps) {
  const { isReduced } = useStarMotion();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  const meta = TONE_META[tone];
  const resolvedRole = role ?? meta.defaultRole;
  const ToneIcon = meta.Icon;

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  const style = {
    "--beacon-tone": meta.colorVar,
  } as React.CSSProperties;

  return (
    <div
      role={resolvedRole}
      data-tone={tone}
      data-variant={variant}
      style={style}
      className={cn(
        "relative flex w-full items-start gap-3 overflow-hidden px-4 py-3 text-[var(--star-text)]",
        "before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-[var(--beacon-tone)]",
        variant === "subtle" &&
          "rounded-[var(--star-radius)] border border-[color-mix(in_oklab,var(--beacon-tone)_20%,var(--star-hairline))] bg-[color-mix(in_oklab,var(--beacon-tone)_8%,var(--star-surface))]",
        variant === "bordered" &&
          "rounded-[var(--star-radius)] border border-[color-mix(in_oklab,var(--beacon-tone)_40%,var(--star-border-strong))] bg-[color-mix(in_oklab,var(--beacon-tone)_6%,var(--star-surface-elevated))] backdrop-blur-md",
        variant === "banner" &&
          "rounded-none border-x-0 border-y border-[color-mix(in_oklab,var(--beacon-tone)_28%,var(--star-hairline-strong))] bg-[color-mix(in_oklab,var(--beacon-tone)_10%,var(--star-bg-elevated))]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:before:bg-[CanvasText]",
        className,
      )}
    >
      {/* Tone icon with subtle pulsing beacon micro-dot */}
      <div className="relative mt-0.5 flex shrink-0 items-center justify-center text-[var(--beacon-tone)]">
        {icon === undefined ? <ToneIcon className="h-4 w-4" aria-hidden={true} /> : icon}
      </div>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2 text-sm font-medium leading-snug text-[var(--star-text)]">
          <span
            aria-hidden="true"
            className={cn(
              "inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--beacon-tone)]",
              !isReduced && "star-pulsar-dot",
            )}
          />
          <span className="min-w-0 break-words">{title}</span>
        </div>
        {description ? (
          <div className="text-[13px] leading-relaxed text-[var(--star-text-muted)]">
            {description}
          </div>
        ) : null}
        {action ? <div className="mt-1.5 flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>

      {/* Dismiss button */}
      {dismissible ? (
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="关闭提示"
          className={cn(
            "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--star-radius-control)]",
            "text-[var(--star-text-muted)] transition-colors duration-150 ease-[var(--star-ease)]",
            "hover:bg-[var(--star-surface-elevated)] hover:text-[var(--star-text)]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            "cursor-pointer",
          )}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
