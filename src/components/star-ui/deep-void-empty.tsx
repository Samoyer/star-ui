import React from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type DeepVoidEmptyPreset = "empty" | "search" | "404" | "success" | "error";
export type DeepVoidEmptySize = "sm" | "md" | "lg";

export interface DeepVoidEmptyProps {
  preset?: DeepVoidEmptyPreset;
  size?: DeepVoidEmptySize;
  title?: string;
  description?: string;
  illustration?: React.ReactNode;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
}

const PRESET_DEFAULTS: Record<DeepVoidEmptyPreset, { title: string; description: string }> = {
  empty: {
    title: "此星域暂无观测数据",
    description: "当前列表尚未收录任何记录，可发起新的观测任务或稍后刷新。",
  },
  search: {
    title: "未找到匹配天体",
    description: "未检索到符合当前关键词或筛选条件的条目，请尝试调整检索范围。",
  },
  "404": {
    title: "跃迁航道未收录",
    description: "目标坐标超出当前星图索引范围，请核对地址或返回控制中心。",
  },
  success: {
    title: "轨道指令已完成",
    description: "所有遥测校验均已通过，系统已稳定切换至目标轨道状态。",
  },
  error: {
    title: "信号接收异常",
    description: "与深空节点通信中断或返回异常响应，请检查链路后重试。",
  },
};

function PresetIllustration({
  preset,
  className,
  isReduced,
}: {
  preset: DeepVoidEmptyPreset;
  className?: string;
  isReduced: boolean;
}) {
  switch (preset) {
    case "search":
      return (
        <svg
          viewBox="0 0 120 88"
          fill="none"
          aria-hidden="true"
          className={cn("overflow-visible", className)}
        >
          {/* Star chart grid */}
          <path
            d="M18 68L42 52L60 44L84 26"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle cx="24" cy="24" r="1.5" fill="var(--star-accent-2)" opacity="0.7" />
          <circle cx="98" cy="60" r="1.5" fill="var(--star-accent)" opacity="0.65" />
          <circle cx="42" cy="52" r="2" fill="var(--star-hairline-strong)" />
          {/* Crosshair reticle lens */}
          <circle
            cx="56"
            cy="42"
            r="22"
            stroke="var(--star-accent)"
            strokeWidth="1.25"
            opacity="0.9"
          />
          <circle
            cx="56"
            cy="42"
            r="14"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="4 4"
            className={isReduced ? undefined : "star-radar-sweep"}
            style={{ transformOrigin: "56px 42px" }}
          />
          <line x1="56" y1="14" x2="56" y2="23" stroke="var(--star-accent)" strokeWidth="1.25" />
          <line x1="56" y1="61" x2="56" y2="70" stroke="var(--star-accent)" strokeWidth="1.25" />
          <line x1="28" y1="42" x2="37" y2="42" stroke="var(--star-accent)" strokeWidth="1.25" />
          <line x1="75" y1="42" x2="84" y2="42" stroke="var(--star-accent)" strokeWidth="1.25" />
          {/* Magnifier handle */}
          <line
            x1="72"
            y1="58"
            x2="86"
            y2="72"
            stroke="var(--star-accent-2)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Subtle empty question star */}
          <path
            d="M56 36L57.5 40.5L62 42L57.5 43.5L56 48L54.5 43.5L50 42L54.5 40.5Z"
            fill="var(--star-accent)"
            opacity="0.6"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "56px 42px" }}
          />
        </svg>
      );

    case "404":
      return (
        <svg
          viewBox="0 0 120 88"
          fill="none"
          aria-hidden="true"
          className={cn("overflow-visible", className)}
        >
          {/* Broken outer warp ring */}
          <g
            className={isReduced ? undefined : "star-spin-slower-rev"}
            style={{ transformOrigin: "60px 44px" }}
          >
            <path
              d="M24 44A36 36 0 0 1 78 13"
              stroke="var(--star-accent)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M96 44A36 36 0 0 1 42 75"
              stroke="var(--star-accent-2)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M84 18A36 36 0 0 1 95 36"
              stroke="var(--star-hairline-strong)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <path
              d="M36 70A36 36 0 0 1 25 52"
              stroke="var(--star-hairline-strong)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
          </g>
          {/* Inner tilted orbit */}
          <ellipse
            cx="60"
            cy="44"
            rx="42"
            ry="13"
            transform="rotate(-14 60 44)"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
          />
          {/* Coordinates numeral */}
          <text
            x="60"
            y="49"
            textAnchor="middle"
            fill="var(--star-accent)"
            fontSize="16"
            fontFamily="var(--star-font-mono)"
            fontWeight="600"
            letterSpacing="0.12em"
          >
            404
          </text>
          {/* Drifting nodes */}
          <circle
            cx="96"
            cy="24"
            r="2"
            fill="var(--star-accent-2)"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "96px 24px" }}
          />
          <circle
            cx="22"
            cy="64"
            r="1.5"
            fill="var(--star-accent)"
            opacity="0.8"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "22px 64px", animationDelay: "1.4s" }}
          />
        </svg>
      );

    case "success":
      return (
        <svg
          viewBox="0 0 120 88"
          fill="none"
          aria-hidden="true"
          className={cn("overflow-visible", className)}
        >
          {/* Outer orbital lock rings */}
          <circle
            cx="60"
            cy="44"
            r="32"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="4 4"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "60px 44px" }}
          />
          <circle
            cx="60"
            cy="44"
            r="22"
            stroke="var(--star-success)"
            strokeWidth="1.5"
            opacity="0.9"
          />
          {/* Alignment ticks */}
          <line x1="60" y1="7" x2="60" y2="16" stroke="var(--star-success)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="60" y1="72" x2="60" y2="81" stroke="var(--star-success)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="23" y1="44" x2="32" y2="44" stroke="var(--star-success)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="88" y1="44" x2="97" y2="44" stroke="var(--star-success)" strokeWidth="1.5" strokeLinecap="round" />
          {/* Checkmark */}
          <path
            d="M50 44.5L56.8 51.3L71 37"
            stroke="var(--star-success)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Corner stars */}
          <circle
            cx="28"
            cy="20"
            r="1.6"
            fill="var(--star-success)"
            opacity="0.7"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "28px 20px" }}
          />
          <circle
            cx="94"
            cy="68"
            r="1.6"
            fill="var(--star-accent)"
            opacity="0.65"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "94px 68px", animationDelay: "1.6s" }}
          />
        </svg>
      );

    case "error":
      return (
        <svg
          viewBox="0 0 120 88"
          fill="none"
          aria-hidden="true"
          className={cn("overflow-visible", className)}
        >
          {/* Broken signal arcs */}
          <path
            d="M32 62A34 34 0 0 1 32 26"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M88 26A34 34 0 0 1 88 62"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <g
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "60px 44px" }}
          >
            <path
              d="M42 56A20 20 0 0 1 42 32"
              stroke="var(--star-danger)"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M78 32A20 20 0 0 1 78 56"
              stroke="var(--star-danger)"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
          {/* Displaced waveform / red-shift spike */}
          <path
            d="M14 44H42L48 31L56 59L63 26L70 50L75 44H106"
            stroke="var(--star-danger)"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="98"
            cy="22"
            r="1.6"
            fill="var(--star-danger)"
            opacity="0.7"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "98px 22px" }}
          />
          <circle cx="24" cy="68" r="1.4" fill="var(--star-hairline-strong)" />
        </svg>
      );

    case "empty":
    default:
      return (
        <svg
          viewBox="0 0 120 88"
          fill="none"
          aria-hidden="true"
          className={cn("overflow-visible", className)}
        >
          {/* Radio reticle concentric rings */}
          <circle
            cx="60"
            cy="44"
            r="34"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle
            cx="60"
            cy="44"
            r="22"
            stroke="var(--star-accent)"
            strokeWidth="1.25"
            opacity="0.7"
          />
          <circle
            cx="60"
            cy="44"
            r="10"
            stroke="var(--star-accent-2)"
            strokeWidth="1"
            opacity="0.7"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "60px 44px" }}
          />
          {/* Crosshair hairlines */}
          <line x1="16" y1="44" x2="104" y2="44" stroke="var(--star-hairline-strong)" strokeWidth="1" />
          <line x1="60" y1="8" x2="60" y2="80" stroke="var(--star-hairline-strong)" strokeWidth="1" />
          {/* Center diamond */}
          <path
            d="M60 39L62 42L65 44L62 46L60 49L58 46L55 44L58 42Z"
            fill="var(--star-accent)"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "60px 44px" }}
          />
          {/* Distant quiet stars */}
          <circle
            cx="26"
            cy="22"
            r="1.5"
            fill="var(--star-accent-2)"
            opacity="0.7"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "26px 22px", animationDelay: "0.9s" }}
          />
          <circle
            cx="96"
            cy="26"
            r="1.2"
            fill="var(--star-accent)"
            opacity="0.6"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "96px 26px", animationDelay: "2.1s" }}
          />
          <circle
            cx="88"
            cy="68"
            r="1.6"
            fill="var(--star-hairline-strong)"
            className={isReduced ? undefined : "star-breathe"}
            style={{ transformOrigin: "88px 68px", animationDelay: "1.4s" }}
          />
        </svg>
      );
  }
}

const SIZE_STYLES: Record<
  DeepVoidEmptySize,
  {
    container: string;
    illustration: string;
    title: string;
    description: string;
    actions: string;
  }
> = {
  sm: {
    container: "gap-2 px-4 py-6",
    illustration: "h-14 w-20",
    title: "text-sm font-medium",
    description: "max-w-[260px] text-xs leading-relaxed",
    actions: "mt-1.5",
  },
  md: {
    container: "gap-3 px-6 py-10",
    illustration: "h-[88px] w-[120px]",
    title: "text-base font-medium",
    description: "max-w-sm text-sm leading-relaxed",
    actions: "mt-2",
  },
  lg: {
    container: "min-h-[22rem] gap-4 px-8 py-16",
    illustration: "h-28 w-36",
    title: "font-star-display text-2xl font-normal tracking-tight sm:text-3xl",
    description: "max-w-md text-sm leading-relaxed",
    actions: "mt-3",
  },
};

export function DeepVoidEmpty({
  preset = "empty",
  size = "md",
  title,
  description,
  illustration,
  action,
  secondaryAction,
  className,
}: DeepVoidEmptyProps) {
  const { isReduced } = useStarMotion();
  const defaults = PRESET_DEFAULTS[preset];
  const resolvedTitle = title ?? defaults.title;
  const resolvedDescription = description ?? defaults.description;
  const styles = SIZE_STYLES[size];

  return (
    <div
      data-preset={preset}
      data-size={size}
      className={cn(
        "flex w-full flex-col items-center justify-center text-center text-[var(--star-text)]",
        styles.container,
        className,
      )}
    >
      <div className="mb-1 flex items-center justify-center">
        {illustration ?? (
          <PresetIllustration
            preset={preset}
            className={styles.illustration}
            isReduced={isReduced}
          />
        )}
      </div>

      {resolvedTitle ? (
        <p className={cn("m-0 text-[var(--star-text)]", styles.title)}>{resolvedTitle}</p>
      ) : null}

      {resolvedDescription ? (
        <p className={cn("m-0 text-[var(--star-text-muted)]", styles.description)}>
          {resolvedDescription}
        </p>
      ) : null}

      {action || secondaryAction ? (
        <div
          className={cn(
            "flex flex-wrap items-center justify-center gap-2.5",
            styles.actions,
          )}
        >
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
