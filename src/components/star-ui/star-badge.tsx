import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export type StarBadgeVariant = "pulsar" | "spark" | "coordinate";
export type StarBadgeTone = "accent" | "emerald" | "amber" | "rose" | "neutral";

export interface StarBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StarBadgeVariant;
  tone?: StarBadgeTone;
}

const TONE_MAP: Record<StarBadgeTone, { box: string; dot: string }> = {
  accent: {
    box: "border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] text-[var(--star-text)]",
    dot: "bg-[var(--star-accent)]",
  },
  emerald: {
    box: "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-400",
  },
  amber: {
    box: "border-amber-300/35 bg-amber-300/10 text-amber-200",
    dot: "bg-amber-300",
  },
  rose: {
    box: "border-rose-400/35 bg-rose-400/10 text-rose-200",
    dot: "bg-rose-400",
  },
  neutral: {
    box: "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
    dot: "bg-[var(--star-text-muted)]",
  },
};

export function StarBadge({
  className,
  variant = "pulsar",
  tone = "accent",
  children,
  ...rest
}: StarBadgeProps) {
  const styles = TONE_MAP[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] leading-none font-medium",
        variant === "coordinate" && "font-star-mono rounded-md tracking-tight",
        styles.box,
        className,
      )}
      {...rest}
    >
      {variant === "pulsar" ? (
        <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
          <span
            className={cn(
              "star-pulsar-wave absolute h-full w-full rounded-full opacity-75",
              styles.dot,
            )}
          />
          <span className={cn("relative h-1.5 w-1.5 rounded-full", styles.dot)} />
        </span>
      ) : null}

      {variant === "spark" ? (
        <Sparkles className="h-3 w-3 shrink-0 opacity-90" aria-hidden="true" />
      ) : null}

      <span>{children}</span>
    </span>
  );
}
