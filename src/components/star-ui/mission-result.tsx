import React, { useId } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Lock,
  ServerCrash,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { StarCopyButton } from "./star-button-group";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export type MissionResultStatus =
  | "success"
  | "pending"
  | "warning"
  | "error"
  | "403"
  | "404"
  | "500";

export interface MissionResultDiagnostic {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  tone?: "default" | "accent" | "success" | "warning" | "danger";
}

export interface MissionResultProps {
  status: MissionResultStatus;
  title?: string;
  description?: string;
  code?: string;
  traceId?: string;
  diagnostics?: MissionResultDiagnostic[];
  technicalDetails?: string;
  technicalDetailsLabel?: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  extra?: React.ReactNode;
  children?: React.ReactNode;
  embedded?: boolean;
  surface?: StarSurfaceStyle;
  size?: "sm" | "md" | "lg";
  className?: string;
}

interface StatusMeta {
  title: string;
  description: string;
  code: string;
  toneVar: string;
  secondaryVar: string;
  role: "status" | "alert";
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const STATUS_META: Record<MissionResultStatus, StatusMeta> = {
  success: {
    title: "任务指令已完成",
    description: "全部校验节点均已通过，遥测链路保持稳定。",
    code: "OK",
    toneVar: "var(--star-success)",
    secondaryVar: "var(--star-accent)",
    role: "status",
    Icon: CheckCircle2,
  },
  pending: {
    title: "轨道排程审核中",
    description: "指令已进入深空队列，等待值班观测站确认执行。",
    code: "PENDING",
    toneVar: "var(--star-info)",
    secondaryVar: "var(--star-accent-2)",
    role: "status",
    Icon: Clock,
  },
  warning: {
    title: "检测到部分异常",
    description: "任务已执行完毕，但部分观测指标超出标称范围，建议复核。",
    code: "WARN",
    toneVar: "var(--star-warning)",
    secondaryVar: "var(--star-spark)",
    role: "status",
    Icon: AlertTriangle,
  },
  error: {
    title: "指令执行失败",
    description: "深空节点返回异常响应，请核对诊断摘要后重试。",
    code: "ERROR",
    toneVar: "var(--star-danger)",
    secondaryVar: "var(--star-accent-2)",
    role: "alert",
    Icon: XCircle,
  },
  "403": {
    title: "禁航星域 · 权限受限",
    description: "当前观测凭证缺少访问该星区控制台的授权级别。",
    code: "HTTP 403",
    toneVar: "var(--star-warning)",
    secondaryVar: "var(--star-danger)",
    role: "status",
    Icon: Lock,
  },
  "404": {
    title: "目标坐标未收录",
    description: "所请求的航道或观测档案不存在，请检查路径后返回中枢。",
    code: "HTTP 404",
    toneVar: "var(--star-accent)",
    secondaryVar: "var(--star-accent-2)",
    role: "status",
    Icon: Compass,
  },
  "500": {
    title: "星核服务过载",
    description: "主计算阵列发生未预期异常，追踪号已自动记录至遥测日志。",
    code: "HTTP 500",
    toneVar: "var(--star-danger)",
    secondaryVar: "var(--star-warning)",
    role: "alert",
    Icon: ServerCrash,
  },
};

const DIAGNOSTIC_TONE_META: Record<
  NonNullable<MissionResultDiagnostic["tone"]>,
  { color: string; shapeClass: string; srLabel: string }
> = {
  default: {
    color: "var(--star-text-faint)",
    shapeClass: "h-1.5 w-1.5 rounded-full",
    srLabel: "",
  },
  accent: {
    color: "var(--star-accent)",
    shapeClass: "h-1.5 w-1.5 rounded-full ring-2 ring-[color-mix(in_oklab,var(--star-accent)_28%,transparent)]",
    srLabel: "提示",
  },
  success: {
    color: "var(--star-success)",
    shapeClass: "h-2 w-2 rounded-full",
    srLabel: "正常",
  },
  warning: {
    color: "var(--star-warning)",
    shapeClass: "h-1.5 w-1.5 rotate-45 rounded-[1px]",
    srLabel: "警告",
  },
  danger: {
    color: "var(--star-danger)",
    shapeClass: "h-1.5 w-1.5 rounded-[1px]",
    srLabel: "异常",
  },
};

const SIZE_STYLES: Record<
  "sm" | "md" | "lg",
  {
    container: string;
    emblem: string;
    title: string;
    description: string;
    stackGap: string;
    haloSize: string;
  }
> = {
  sm: {
    container: "px-4 py-6 sm:px-6 sm:py-7",
    emblem: "h-16 w-16",
    title: "text-lg font-semibold tracking-tight",
    description: "max-w-md text-[13px] leading-relaxed",
    stackGap: "gap-4",
    haloSize: "h-36 w-56",
  },
  md: {
    container: "px-5 py-8 sm:px-8 sm:py-10",
    emblem: "h-24 w-24",
    title: "text-xl font-semibold tracking-tight sm:text-2xl",
    description: "max-w-lg text-sm leading-relaxed",
    stackGap: "gap-5",
    haloSize: "h-48 w-80",
  },
  lg: {
    container: "px-6 py-10 sm:px-10 sm:py-14",
    emblem: "h-28 w-28 sm:h-32 sm:w-32",
    title: "font-star-display text-2xl font-normal tracking-tight sm:text-4xl",
    description: "max-w-xl text-sm leading-relaxed sm:text-[15px]",
    stackGap: "gap-6",
    haloSize: "h-60 w-[26rem]",
  },
};

function ResultEmblem({
  status,
  isReduced,
  className,
}: {
  status: MissionResultStatus;
  isReduced: boolean;
  className?: string;
}) {
  const glowStyle = isReduced
    ? undefined
    : {
        filter:
          "drop-shadow(0 0 14px color-mix(in oklab, var(--result-tone) 38%, transparent))",
      };

  switch (status) {
    case "success":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          style={glowStyle}
          className={cn("overflow-visible forced-colors:[filter:none]", className)}
        >
          {/* Outer astrolabe confirmation ring */}
          <circle
            cx="60"
            cy="60"
            r="46"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
          <circle
            cx="60"
            cy="60"
            r="36"
            stroke="var(--result-tone)"
            strokeWidth="1.5"
            opacity="0.88"
          />
          {/* Subtle inner halo ring */}
          <circle
            cx="60"
            cy="60"
            r="26"
            stroke="var(--result-tone)"
            strokeWidth="0.9"
            opacity="0.32"
          />
          {/* Cardinal alignment ticks */}
          <line x1="60" y1="6" x2="60" y2="16" stroke="var(--result-tone)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="60" y1="104" x2="60" y2="114" stroke="var(--result-tone)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="6" y1="60" x2="16" y2="60" stroke="var(--result-tone)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="104" y1="60" x2="114" y2="60" stroke="var(--result-tone)" strokeWidth="1.5" strokeLinecap="round" />
          {/* Ignited 4-point star */}
          <path
            d="M60 32L65.2 54.8L88 60L65.2 65.2L60 88L54.8 65.2L32 60L54.8 54.8Z"
            fill="color-mix(in oklab, var(--result-tone) 22%, transparent)"
            stroke="var(--result-tone)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Bright star core */}
          <circle cx="60" cy="60" r="3.4" fill="var(--star-spark)" />
          {/* Confirmation beacon sparks */}
          <circle
            cx="93"
            cy="28"
            r="2.2"
            fill="var(--result-tone)"
            className={cn(!isReduced && "star-pulsar-dot")}
          />
          <circle cx="24" cy="90" r="1.6" fill="var(--result-secondary)" opacity="0.78" />
        </svg>
      );

    case "pending":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          style={glowStyle}
          className={cn("overflow-visible forced-colors:[filter:none]", className)}
        >
          {/* Outer slow-spinning orbital tracking ring */}
          <g
            className={cn(!isReduced && "star-spin-slow")}
            style={
              isReduced
                ? { transformOrigin: "60px 60px" }
                : { transformOrigin: "60px 60px", animationDuration: "14s" }
            }
          >
            <circle
              cx="60"
              cy="60"
              r="46"
              stroke="var(--star-hairline-strong)"
              strokeWidth="1.1"
              strokeDasharray="6 6"
            />
            <path
              d="M60 14A46 46 0 0 1 101 39"
              stroke="var(--result-tone)"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <circle cx="101" cy="39" r="4" fill="var(--star-spark)" stroke="var(--result-tone)" strokeWidth="1.4" />
          </g>
          {/* Tilted counter-rotating planetary ring */}
          <ellipse
            cx="60"
            cy="60"
            rx="38"
            ry="14"
            transform="rotate(-24 60 60)"
            stroke="var(--result-secondary)"
            strokeWidth="1.25"
            opacity="0.78"
          />
          {/* Inner counter-spinning tick ring */}
          <g
            className={cn(!isReduced && "star-spin-slower-rev")}
            style={
              isReduced
                ? { transformOrigin: "60px 60px" }
                : { transformOrigin: "60px 60px", animationDuration: "22s" }
            }
          >
            <circle
              cx="60"
              cy="60"
              r="24"
              stroke="var(--result-tone)"
              strokeWidth="1"
              strokeDasharray="2 5"
              opacity="0.75"
            />
            <circle cx="36" cy="60" r="2.2" fill="var(--result-secondary)" />
          </g>
          {/* Central planet core */}
          <circle
            cx="60"
            cy="60"
            r="14"
            fill="color-mix(in oklab, var(--result-tone) 18%, var(--star-bg-elevated))"
            stroke="var(--result-tone)"
            strokeWidth="1.5"
          />
          <circle cx="55.5" cy="55.5" r="3" fill="var(--star-spark)" opacity="0.65" />
          {/* Companion star dots */}
          <circle cx="22" cy="26" r="1.5" fill="var(--result-secondary)" opacity="0.7" />
          <circle cx="96" cy="92" r="1.5" fill="var(--result-tone)" opacity="0.65" />
        </svg>
      );

    case "warning":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          style={glowStyle}
          className={cn("overflow-visible forced-colors:[filter:none]", className)}
        >
          {/* Amber gravity warning arcs */}
          <path
            d="M20 82A46 46 0 0 1 26 30"
            stroke="var(--result-tone)"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M94 30A46 46 0 0 1 100 82"
            stroke="var(--result-tone)"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M34 98A46 46 0 0 0 86 98"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1.1"
            strokeDasharray="3 5"
          />
          {/* Outer celestial star triangle */}
          <path
            d="M60 18L98 86H22Z"
            fill="color-mix(in oklab, var(--result-tone) 12%, transparent)"
            stroke="var(--result-tone)"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M60 30L87 79H33Z"
            stroke="var(--result-tone)"
            strokeWidth="0.9"
            strokeDasharray="3 4"
            opacity="0.52"
          />
          {/* Exclamation star core */}
          <line
            x1="60"
            y1="44"
            x2="60"
            y2="64"
            stroke="var(--star-spark)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M60 70L61.8 73.2L65 75L61.8 76.8L60 80L58.2 76.8L55 75L58.2 73.2Z"
            fill="var(--result-tone)"
          />
          <circle cx="60" cy="12" r="2" fill="var(--star-spark)" />
        </svg>
      );

    case "error":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          style={glowStyle}
          className={cn("overflow-visible forced-colors:[filter:none]", className)}
        >
          {/* Fractured orbit ring segments */}
          <path
            d="M22 44A42 42 0 0 1 68 18"
            stroke="var(--result-tone)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M84 26A44 44 0 0 1 102 62"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M96 78A42 42 0 0 1 48 101"
            stroke="var(--result-tone)"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.88"
          />
          <path
            d="M32 92A44 44 0 0 1 16 58"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1.25"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          {/* Inner fracture ring */}
          <circle
            cx="60"
            cy="60"
            r="26"
            fill="color-mix(in oklab, var(--result-tone) 12%, transparent)"
            stroke="var(--result-tone)"
            strokeWidth="1.15"
            strokeDasharray="8 6"
            opacity="0.7"
          />
          {/* Cross spark */}
          <path
            d="M46 46L74 74M74 46L46 74"
            stroke="var(--result-tone)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M60 51L62.2 57.8L69 60L62.2 62.2L60 69L57.8 62.2L51 60L57.8 57.8Z"
            fill="var(--star-spark)"
            opacity="0.92"
          />
          {/* Displaced debris nodes */}
          <circle cx="78" cy="14" r="2" fill="var(--result-tone)" />
          <circle cx="105" cy="70" r="1.6" fill="var(--result-secondary)" opacity="0.72" />
          <circle cx="19" cy="86" r="1.6" fill="var(--result-tone)" opacity="0.75" />
        </svg>
      );

    case "403":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          style={glowStyle}
          className={cn("overflow-visible forced-colors:[filter:none]", className)}
        >
          {/* Outer airlock seal ring */}
          <circle
            cx="60"
            cy="60"
            r="48"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="2 6"
          />
          {/* Outer hexagonal airlock frame */}
          <path
            d="M60 15L99 37.5V82.5L60 105L21 82.5V37.5Z"
            fill="color-mix(in oklab, var(--result-tone) 10%, transparent)"
            stroke="var(--result-tone)"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Inner precision shield hexagon */}
          <path
            d="M60 26L89 42.75V77.25L60 94L31 77.25V42.75Z"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Airlock radial bolt ticks */}
          <line x1="60" y1="15" x2="60" y2="26" stroke="var(--result-tone)" strokeWidth="1.2" opacity="0.7" />
          <line x1="60" y1="94" x2="60" y2="105" stroke="var(--result-tone)" strokeWidth="1.2" opacity="0.7" />
          <line x1="21" y1="37.5" x2="31" y2="42.75" stroke="var(--result-tone)" strokeWidth="1.2" opacity="0.7" />
          <line x1="99" y1="82.5" x2="89" y2="77.25" stroke="var(--result-tone)" strokeWidth="1.2" opacity="0.7" />
          <line x1="99" y1="37.5" x2="89" y2="42.75" stroke="var(--result-tone)" strokeWidth="1.2" opacity="0.7" />
          <line x1="21" y1="82.5" x2="31" y2="77.25" stroke="var(--result-tone)" strokeWidth="1.2" opacity="0.7" />
          {/* Sealed lock shackle */}
          <path
            d="M49 56V49A11 11 0 0 1 71 49V56"
            stroke="var(--result-tone)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Lock body */}
          <rect
            x="43"
            y="55"
            width="34"
            height="24"
            rx="4"
            fill="color-mix(in oklab, var(--result-tone) 18%, var(--star-bg-elevated))"
            stroke="var(--result-tone)"
            strokeWidth="1.75"
          />
          {/* Star keyhole */}
          <path
            d="M60 61L61.7 64.8L65.5 66.5L61.7 68.2L60 72L58.3 68.2L54.5 66.5L58.3 64.8Z"
            fill="var(--star-spark)"
          />
        </svg>
      );

    case "404":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          style={glowStyle}
          className={cn("overflow-visible forced-colors:[filter:none]", className)}
        >
          {/* Broken wormhole compass arcs */}
          <path
            d="M22 60A38 38 0 0 1 78 26.5"
            stroke="var(--result-tone)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M98 60A38 38 0 0 1 42 93.5"
            stroke="var(--result-secondary)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M86 33A38 38 0 0 1 97 50"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1.1"
            strokeDasharray="3 5"
          />
          <path
            d="M34 87A38 38 0 0 1 23 70"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1.1"
            strokeDasharray="3 5"
          />
          {/* Tilted wormhole orbit */}
          <ellipse
            cx="60"
            cy="60"
            rx="46"
            ry="15"
            transform="rotate(-20 60 60)"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          {/* Compass reticle crosshairs */}
          <line x1="60" y1="10" x2="60" y2="24" stroke="var(--result-tone)" strokeWidth="1.25" strokeLinecap="round" />
          <line x1="60" y1="96" x2="60" y2="110" stroke="var(--result-secondary)" strokeWidth="1.25" strokeLinecap="round" />
          <line x1="10" y1="60" x2="24" y2="60" stroke="var(--result-tone)" strokeWidth="1.25" strokeLinecap="round" />
          <line x1="96" y1="60" x2="110" y2="60" stroke="var(--result-secondary)" strokeWidth="1.25" strokeLinecap="round" />
          {/* Missing coordinate center marker */}
          <circle
            cx="60"
            cy="60"
            r="14"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <text
            x="60"
            y="65"
            textAnchor="middle"
            fill="var(--result-tone)"
            fontSize="14"
            fontFamily="var(--star-font-mono)"
            fontWeight="600"
            letterSpacing="0.06em"
          >
            404
          </text>
          {/* Drifting uncataloged star */}
          <path
            d="M95 22L97 27.5L102.5 29.5L97 31.5L95 37L93 31.5L87.5 29.5L93 27.5Z"
            fill="var(--star-spark)"
            className={cn(!isReduced && "star-pulsar-dot")}
          />
          <circle cx="24" cy="94" r="1.8" fill="var(--result-secondary)" opacity="0.72" />
        </svg>
      );

    case "500":
    default:
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          style={glowStyle}
          className={cn("overflow-visible forced-colors:[filter:none]", className)}
        >
          {/* Overloaded concentric pulsar rings */}
          <circle
            cx="60"
            cy="60"
            r="46"
            stroke="var(--star-hairline-strong)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <circle
            cx="60"
            cy="60"
            r="35"
            stroke="var(--result-tone)"
            strokeWidth="1.4"
            opacity="0.62"
          />
          <circle
            cx="60"
            cy="60"
            r="23"
            fill="color-mix(in oklab, var(--result-tone) 14%, transparent)"
            stroke="var(--result-tone)"
            strokeWidth="1.15"
            opacity="0.88"
          />
          {/* Pulsar shockwave spike waveform */}
          <path
            d="M8 60H28L34 45L41 76L49 28L57 90L65 24L73 82L80 42L87 68L92 60H112"
            stroke="var(--result-tone)"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Inner hot core spark */}
          <circle
            cx="60"
            cy="60"
            r="3.2"
            fill="var(--star-spark)"
            className={cn(!isReduced && "star-pulsar-dot")}
          />
          {/* Secondary radiation ticks */}
          <circle cx="94" cy="24" r="2" fill="var(--result-secondary)" opacity="0.85" />
          <circle cx="24" cy="94" r="1.8" fill="var(--result-tone)" opacity="0.8" />
        </svg>
      );
  }
}

export function MissionResult({
  status,
  title,
  description,
  code,
  traceId,
  diagnostics,
  technicalDetails,
  technicalDetailsLabel = "查看技术诊断详情",
  primaryAction,
  secondaryAction,
  extra,
  children,
  embedded = false,
  surface,
  size = "md",
  className,
}: MissionResultProps) {
  const { isReduced } = useStarMotion();
  const titleId = useId();
  const meta = STATUS_META[status];
  const sizeStyle = SIZE_STYLES[size];
  const StatusIcon = meta.Icon;

  const resolvedTitle = title ?? meta.title;
  const resolvedDescription = description ?? meta.description;
  const resolvedCode = code ?? meta.code;
  const hasDiagnostics = Boolean(diagnostics && diagnostics.length > 0);
  const hasActions = Boolean(primaryAction || secondaryAction);

  const panelStyle = {
    "--result-tone": meta.toneVar,
    "--result-secondary": meta.secondaryVar,
  } as React.CSSProperties;

  return (
    <section
      role={meta.role}
      aria-labelledby={titleId}
      data-surface={surface}
      data-result-status={status}
      data-size={size}
      data-embedded={embedded ? "true" : undefined}
      style={panelStyle}
      className={cn(
        embedded
          ? "relative flex w-full min-w-0 flex-col items-center p-0 text-center text-[var(--star-text)]"
          : [
              "star-surface-panel relative flex w-full min-w-0 flex-col items-center rounded-[calc(var(--star-radius)+4px)] text-center text-[var(--star-text)]",
              "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
              sizeStyle.container,
            ],
        sizeStyle.stackGap,
        className,
      )}
    >
      {/* Tonal radial halo above emblem (clipped independently so focus rings never clip) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] forced-colors:hidden"
      >
        <div
          className={cn(
            "absolute left-1/2 -top-8 -translate-x-1/2 rounded-full blur-2xl",
            sizeStyle.haloSize,
          )}
          style={{
            background:
              "radial-gradient(ellipse at center, color-mix(in oklab, var(--result-tone) 24%, transparent) 0%, color-mix(in oklab, var(--result-secondary) 10%, transparent) 48%, transparent 74%)",
            opacity: isReduced ? 0.6 : 0.9,
          }}
        />
      </div>

      {/* Celestial SVG emblem */}
      <div className="relative z-[1] flex items-center justify-center">
        <ResultEmblem
          status={status}
          isReduced={isReduced}
          className={sizeStyle.emblem}
        />
      </div>

      {/* Code + traceId monospace badge row */}
      {resolvedCode || traceId ? (
        <div className="relative z-[1] flex w-full min-w-0 flex-wrap items-center justify-center gap-2">
          {resolvedCode ? (
            <span
              className={cn(
                "font-star-mono inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wider uppercase tabular-nums",
                "border-[color-mix(in_oklab,var(--result-tone)_38%,var(--star-hairline-strong))]",
                "bg-[color-mix(in_oklab,var(--result-tone)_11%,transparent)]",
                "text-[var(--result-tone)]",
                "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
              )}
            >
              <StatusIcon className="h-3 w-3 shrink-0" aria-hidden={true} />
              <span className="truncate">{resolvedCode}</span>
            </span>
          ) : null}

          {traceId ? (
            <div
              className={cn(
                "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border py-0.5 pl-2.5 pr-1",
                "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-bg)_58%,transparent)]",
                "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
              )}
            >
              <span className="shrink-0 text-[10px] font-medium tracking-wider text-[var(--star-text-faint)] uppercase">
                Trace
              </span>
              <code className="font-star-mono min-w-0 break-all text-[11px] text-[var(--star-text-muted)] tabular-nums">
                {traceId}
              </code>
              <StarCopyButton
                value={traceId}
                iconOnly
                variant="celestial"
                size="sm"
                label="复制追踪号"
                copiedLabel="已复制追踪号"
                className="h-6 w-6 shrink-0 rounded-full"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Title & description */}
      <div className="relative z-[1] flex w-full min-w-0 flex-col items-center gap-2">
        <h2
          id={titleId}
          className={cn("m-0 break-words text-[var(--star-text)]", sizeStyle.title)}
        >
          {resolvedTitle}
        </h2>
        {resolvedDescription ? (
          <p
            className={cn(
              "m-0 break-words text-[var(--star-text-muted)]",
              sizeStyle.description,
            )}
          >
            {resolvedDescription}
          </p>
        ) : null}
      </div>

      {/* Diagnostics key-value summary grid */}
      {hasDiagnostics ? (
        <div className="relative z-[1] flex w-full min-w-0 flex-col gap-3">
          <div className="star-fading-hairline w-full" aria-hidden="true" />
          <dl className="m-0 grid w-full min-w-0 grid-cols-1 gap-2.5 p-0 text-left sm:grid-cols-2 lg:grid-cols-3">
            {diagnostics!.map((item, idx) => {
              const tone = item.tone ?? "default";
              const toneMeta = DIAGNOSTIC_TONE_META[tone];
              return (
                <div
                  key={`${item.label}-${idx}`}
                  className={cn(
                    "star-surface-card flex min-w-0 flex-col gap-1.5 rounded-[var(--star-radius)] px-3.5 py-2.5",
                    "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                  )}
                >
                  <dt className="m-0 flex min-w-0 items-center gap-2 text-[11px] font-medium tracking-wide text-[var(--star-text-faint)]">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-block shrink-0 forced-colors:bg-[CanvasText]",
                        toneMeta.shapeClass,
                      )}
                      style={{
                        backgroundColor: toneMeta.color,
                      }}
                    />
                    {toneMeta.srLabel ? (
                      <span className="sr-only">{toneMeta.srLabel}：</span>
                    ) : null}
                    <span className="min-w-0 truncate">{item.label}</span>
                  </dt>
                  <dd
                    className={cn(
                      "m-0 min-w-0 break-words text-[13px] font-medium text-[var(--star-text)]",
                      item.mono && "font-star-mono tabular-nums",
                      tone !== "default" && "text-[color-mix(in_oklab,var(--diag-tone)_88%,var(--star-text))]",
                    )}
                    style={
                      tone !== "default"
                        ? ({ "--diag-tone": toneMeta.color } as React.CSSProperties)
                        : undefined
                    }
                  >
                    {item.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      ) : null}

      {/* Optional children slot (e.g. embedded ConstellationStepper) */}
      {children ? (
        <div className="relative z-[1] flex w-full min-w-0 flex-col gap-4">
          <div className="star-fading-hairline w-full" aria-hidden="true" />
          <div className="w-full min-w-0 text-left">{children}</div>
        </div>
      ) : null}

      {/* Collapsible native <details> / <summary> technical details */}
      {technicalDetails ? (
        <details
          className={cn(
            "group relative z-[1] w-full min-w-0 overflow-hidden rounded-[var(--star-radius)] border text-left",
            "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-bg)_68%,transparent)]",
            "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          )}
        >
          <summary
            className={cn(
              "flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-[12px] font-medium text-[var(--star-text-muted)] select-none",
              "transition-colors duration-150 ease-[var(--star-ease)]",
              "hover:text-[var(--star-text)]",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--star-accent)]",
              "[&::-webkit-details-marker]:hidden",
            )}
          >
            <span className="min-w-0 truncate">{technicalDetailsLabel}</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-[var(--star-text-faint)]",
                !isReduced && "transition-transform duration-200 ease-[var(--star-ease)]",
                "group-open:rotate-180",
              )}
              aria-hidden="true"
            />
          </summary>
          <div className="border-t border-[var(--star-hairline)] forced-colors:border-[CanvasText]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_76%,transparent)] px-3.5 py-1.5 forced-colors:border-[CanvasText]">
              <span className="font-star-mono text-[10px] tracking-wider text-[var(--star-text-faint)] uppercase">
                Diagnostic Payload
              </span>
              <StarCopyButton
                value={technicalDetails}
                iconOnly
                variant="celestial"
                size="sm"
                label="复制技术详情"
                copiedLabel="已复制技术详情"
                className="h-6 w-6 shrink-0"
              />
            </div>
            <pre
              className={cn(
                "font-star-mono m-0 max-h-72 overflow-x-auto overflow-y-auto px-3.5 py-3 text-[12px] leading-relaxed text-[var(--star-text-muted)]",
                "whitespace-pre-wrap break-words",
                "forced-colors:text-[CanvasText]",
              )}
            >
              {technicalDetails}
            </pre>
          </div>
        </details>
      ) : null}

      {/* Actions */}
      {hasActions ? (
        <div className="relative z-[1] flex w-full min-w-0 flex-wrap items-center justify-center gap-3 pt-1">
          {primaryAction}
          {secondaryAction}
        </div>
      ) : null}

      {/* Extra footer note */}
      {extra ? (
        <div className="relative z-[1] w-full min-w-0 pt-0.5 text-[12px] leading-relaxed text-[var(--star-text-faint)]">
          {extra}
        </div>
      ) : null}
    </section>
  );
}
