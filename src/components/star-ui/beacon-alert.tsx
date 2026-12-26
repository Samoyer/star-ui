import React, { useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export type BeaconAlertTone = "info" | "success" | "warning" | "danger";
export type BeaconAlertVariant = "subtle" | "bordered" | "banner";

export interface BeaconAlertProps {
  tone?: BeaconAlertTone;
  variant?: BeaconAlertVariant;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  frequencyStamp?: string;
  dismissible?: boolean;
  onDismiss?: () => void;
  role?: "alert" | "status";
  surface?: StarSurfaceStyle;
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
  frequencyStamp,
  dismissible = false,
  onDismiss,
  role,
  surface,
  className,
}: BeaconAlertProps) {
  const { isReduced } = useStarMotion();
  const [dismissed, setDismissed] = useState(false);
  const [sweeping, setSweeping] = useState(() => !isReduced);

  useEffect(() => {
    if (isReduced) {
      setSweeping(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSweeping(false);
    }, 920);
    return () => {
      window.clearTimeout(timer);
    };
  }, [isReduced]);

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

  const washBackground =
    variant === "banner"
      ? "linear-gradient(90deg, color-mix(in oklab, var(--beacon-tone) 15%, transparent) 0%, color-mix(in oklab, var(--beacon-tone) 5%, transparent) 48%, transparent 100%)"
      : variant === "bordered"
        ? "linear-gradient(90deg, color-mix(in oklab, var(--beacon-tone) 13%, transparent) 0%, color-mix(in oklab, var(--beacon-tone) 4%, transparent) 42%, transparent 100%)"
        : "linear-gradient(90deg, color-mix(in oklab, var(--beacon-tone) 11%, transparent) 0%, color-mix(in oklab, var(--beacon-tone) 3%, transparent) 38%, transparent 100%)";

  return (
    <div
      role={resolvedRole}
      data-tone={tone}
      data-variant={variant}
      data-surface={surface}
      style={style}
      className={cn(
        "star-surface-panel relative flex w-full items-start gap-3 overflow-hidden px-4 py-3 text-[var(--star-text)]",
        variant === "banner"
          ? "rounded-none border-x-0! border-[color-mix(in_oklab,var(--beacon-tone)_28%,var(--star-panel-border))]!"
          : variant === "bordered"
            ? "rounded-[var(--star-radius)] border-[color-mix(in_oklab,var(--beacon-tone)_38%,var(--star-panel-border))]!"
            : "rounded-[var(--star-radius)]",
        "forced-colors:border-[CanvasText]! forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
        className,
      )}
    >
      {/* Left radio waveguide rail (dedicated span so .star-surface-panel::before stays intact) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-[2] w-[2px] bg-[var(--beacon-tone)] forced-colors:bg-[CanvasText]"
      />

      {/* Directional tone wash preserving status tint across void/glass/plate */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 forced-colors:hidden"
        style={{ background: washBackground }}
      />

      {/* Single calm arrival sweep along the radio waveguide rail */}
      {sweeping && !isReduced ? (
        <span
          aria-hidden="true"
          className="star-waveguide-sweep pointer-events-none absolute top-0 left-0 z-[3] h-1/2 w-[2px] bg-gradient-to-b from-transparent via-[var(--star-spark)] to-transparent shadow-[0_0_8px_var(--beacon-tone)] forced-colors:hidden"
        />
      ) : null}

      {/* Tone icon with concentric SVG radio-wave arcs */}
      <div className="relative z-[1] mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center text-[var(--beacon-tone)]">
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 h-8 w-8 overflow-visible opacity-45 forced-colors:hidden"
        >
          <circle
            cx="16"
            cy="16"
            r="10"
            stroke="var(--beacon-tone)"
            strokeWidth="0.9"
            strokeDasharray="12 10"
            opacity="0.65"
          />
          <circle
            cx="16"
            cy="16"
            r="14"
            stroke="var(--beacon-tone)"
            strokeWidth="0.75"
            strokeDasharray="9 14"
            opacity="0.38"
          />
        </svg>
        <span className="relative z-[1] flex items-center justify-center">
          {icon === undefined ? <ToneIcon className="h-4 w-4" aria-hidden={true} /> : icon}
        </span>
      </div>

      {/* Main content */}
      <div className="relative z-[1] flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium leading-snug text-[var(--star-text)]">
          <span
            aria-hidden="true"
            className={cn(
              "inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--beacon-tone)]",
              !isReduced && "star-pulsar-dot",
            )}
          />
          <span className="min-w-0 break-words">{title}</span>
          {frequencyStamp ? (
            <span className="font-star-mono ml-auto shrink-0 rounded-[calc(var(--star-radius-control)-2px)] border border-[color-mix(in_oklab,var(--beacon-tone)_32%,var(--star-hairline))] bg-[color-mix(in_oklab,var(--beacon-tone)_10%,transparent)] px-1.5 py-0.5 text-[10.5px] font-normal tracking-wide text-[var(--beacon-tone)] tabular-nums forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]">
              {frequencyStamp}
            </span>
          ) : null}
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
            "relative z-[1] mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--star-radius-control)]",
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
