import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type ConstellationStepStatus = "default" | "error" | "skipped";

export interface ConstellationStep {
  id: string;
  title: string;
  description?: string;
  status?: ConstellationStepStatus;
}

export interface ConstellationStepperProps {
  steps: ConstellationStep[];
  currentStep: number;
  onStepChange?: (index: number) => void;
  layout?: "linear" | "constellation";
  className?: string;
}

const BAYER_LETTERS = ["α", "β", "γ", "δ", "ε", "ζ", "η", "θ", "ι", "κ", "λ", "μ"];
const CONSTELLATION_Y_OFFSETS = [12, -14, 10, -16, 8, -10];

// Deterministic micro background starfield (normalized 0..1 coordinates)
const BACKGROUND_STARS: Array<{ x: number; y: number; r: number; o: number }> = [
  { x: 0.04, y: 0.24, r: 0.9, o: 0.32 },
  { x: 0.09, y: 0.78, r: 0.75, o: 0.22 },
  { x: 0.16, y: 0.18, r: 1.0, o: 0.26 },
  { x: 0.22, y: 0.84, r: 0.85, o: 0.3 },
  { x: 0.28, y: 0.36, r: 1.15, o: 0.38 },
  { x: 0.33, y: 0.72, r: 0.7, o: 0.2 },
  { x: 0.42, y: 0.2, r: 0.95, o: 0.34 },
  { x: 0.49, y: 0.86, r: 0.8, o: 0.24 },
  { x: 0.55, y: 0.16, r: 1.2, o: 0.42 },
  { x: 0.61, y: 0.76, r: 0.75, o: 0.26 },
  { x: 0.69, y: 0.28, r: 1.05, o: 0.34 },
  { x: 0.74, y: 0.88, r: 0.85, o: 0.22 },
  { x: 0.81, y: 0.15, r: 0.9, o: 0.3 },
  { x: 0.88, y: 0.82, r: 1.1, o: 0.36 },
  { x: 0.94, y: 0.3, r: 0.8, o: 0.25 },
  { x: 0.97, y: 0.72, r: 0.95, o: 0.3 },
];

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function formatBayerCode(index: number): string {
  const greek = BAYER_LETTERS[index % BAYER_LETTERS.length];
  const num = String(index + 1).padStart(2, "0");
  return `${greek} · ${num}`;
}

function getStatusAriaLabel(step: ConstellationStep, isDone: boolean, isActive: boolean): string {
  const status = step.status ?? "default";
  if (status === "error") return `${step.title}（出错）`;
  if (status === "skipped") return `${step.title}（已跳过）`;
  if (isDone) return `${step.title}（已完成）`;
  if (isActive) return `${step.title}（当前步骤）`;
  return step.title;
}

function FourPointStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8Z" />
    </svg>
  );
}

export function ConstellationStepper({
  steps,
  currentStep,
  onStepChange,
  layout = "constellation",
  className,
}: ConstellationStepperProps) {
  const { isReduced, isVivid } = useStarMotion();
  const uid = useId().replace(/:/g, "");
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState(680);

  const count = steps.length;
  const safeCurrent = Math.max(0, Math.min(currentStep, Math.max(0, count - 1)));
  const isLinear = layout === "linear";
  const stageHeight = isLinear ? 76 : 112;
  const baseY = isLinear ? 38 : 56;

  useIsoLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) {
        setStageWidth(w);
      }
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (count === 0) {
    return <nav aria-label="星座步骤进度" className={cn("w-full", className)} />;
  }

  const getYOffset = (index: number) =>
    isLinear ? 0 : CONSTELLATION_Y_OFFSETS[index % CONSTELLATION_Y_OFFSETS.length];

  const getStarX = (index: number) => ((index + 0.5) / count) * stageWidth;
  const getStarY = (index: number) => baseY + getYOffset(index);

  const gradId = `star-seg-grad-${uid}`;
  const glowGradId = `star-seg-glow-${uid}`;
  const auraId = `star-active-aura-${uid}`;
  const blurId = `star-line-blur-${uid}`;

  const activeX = getStarX(safeCurrent);
  const activeY = getStarY(safeCurrent);
  const activeStatus = steps[safeCurrent]?.status ?? "default";
  const auraColor = activeStatus === "error" ? "var(--star-danger)" : "var(--star-accent)";

  return (
    <nav aria-label="星座步骤进度" className={cn("w-full", className)}>
      {/* Desktop: 1:1 Pixel-Accurate Astronomical Star-Chart Stage */}
      <div className="relative hidden sm:block">
        <div
          ref={stageRef}
          className="relative w-full"
          style={{ height: stageHeight }}
        >
          {/* SVG Star-Chart Backdrop + Seamless 1:1 Constellation Filaments */}
          <svg
            aria-hidden="true"
            width={stageWidth}
            height={stageHeight}
            viewBox={`0 0 ${stageWidth} ${stageHeight}`}
            className="pointer-events-none absolute inset-0 block h-full w-full overflow-visible forced-colors:hidden"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.88" />
                <stop offset="68%" stopColor="var(--star-spark)" stopOpacity="0.96" />
                <stop offset="100%" stopColor="var(--star-accent)" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id={glowGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.24" />
                <stop offset="100%" stopColor="var(--star-spark)" stopOpacity="0.34" />
              </linearGradient>
              <radialGradient id={auraId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={auraColor} stopOpacity={isVivid ? "0.34" : "0.24"} />
                <stop offset="55%" stopColor={auraColor} stopOpacity="0.08" />
                <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
              </radialGradient>
              <filter id={blurId} x="-20%" y="-80%" width="140%" height="260%">
                <feGaussianBlur stdDeviation="2.6" />
              </filter>
            </defs>

            {/* Equatorial reference hairline */}
            <line
              x1={0}
              y1={baseY}
              x2={stageWidth}
              y2={baseY}
              stroke="var(--star-hairline)"
              strokeWidth="1"
              strokeDasharray="2 6"
              opacity="0.7"
            />

            {/* Deterministic background star dust */}
            {BACKGROUND_STARS.map((star, idx) => (
              <circle
                key={idx}
                cx={star.x * stageWidth}
                cy={star.y * stageHeight}
                r={star.r}
                fill="var(--star-spark)"
                opacity={star.o}
              />
            ))}

            {/* Vertical meridian drop-ticks aligning each star to its label below */}
            {steps.map((step, i) => {
              const x = getStarX(i);
              const y = getStarY(i);
              const isHighlighted = i <= safeCurrent && step.status !== "skipped";
              return (
                <line
                  key={`meridian-${step.id}`}
                  x1={x}
                  y1={y + 20}
                  x2={x}
                  y2={stageHeight - 2}
                  stroke={isHighlighted ? "var(--star-accent)" : "var(--star-hairline)"}
                  strokeWidth="1"
                  strokeDasharray="2 4"
                  opacity={isHighlighted ? (i === safeCurrent ? 0.55 : 0.28) : 0.35}
                />
              );
            })}

            {/* Moving radial nebula aura under active star */}
            <motion.circle
              cy={activeY}
              r={isLinear ? 32 : 44}
              fill={`url(#${auraId})`}
              initial={false}
              animate={{ cx: activeX, cy: activeY }}
              transition={{ duration: isReduced ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Constellation segments strictly between star centers (zero overhang) */}
            {steps.slice(0, -1).map((step, i) => {
              const x1 = getStarX(i);
              const y1 = getStarY(i);
              const x2 = getStarX(i + 1);
              const y2 = getStarY(i + 1);
              const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)}`;
              const isCompleted = i < safeCurrent;
              const isSkippedSeg =
                step.status === "skipped" || steps[i + 1]?.status === "skipped";

              return (
                <g key={`seg-${step.id}`}>
                  {/* Subtle baseline dotted vector */}
                  <path
                    d={d}
                    fill="none"
                    stroke="var(--star-border-strong)"
                    strokeWidth="1"
                    strokeDasharray={isSkippedSeg ? "2 6" : "2 5"}
                    opacity={isSkippedSeg ? 0.35 : 0.65}
                  />

                  {/* Soft atmospheric glow layer */}
                  <motion.path
                    d={d}
                    fill="none"
                    stroke={`url(#${glowGradId})`}
                    strokeWidth={isVivid ? 7 : 5}
                    strokeLinecap="round"
                    filter={`url(#${blurId})`}
                    initial={false}
                    animate={{
                      pathLength: isCompleted ? 1 : 0,
                      opacity: isCompleted && !isSkippedSeg ? 1 : 0,
                    }}
                    transition={{ duration: isReduced ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
                  />

                  {/* Crisp luminous core filament (1:1 pixel space = zero mid-line gaps) */}
                  <motion.path
                    d={d}
                    fill="none"
                    stroke={`url(#${gradId})`}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    initial={false}
                    animate={{
                      pathLength: isCompleted ? 1 : 0,
                      opacity: isCompleted && !isSkippedSeg ? 1 : 0,
                    }}
                    transition={{ duration: isReduced ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
                  />

                  {/* Traveling photon pulse along completed constellation links */}
                  {isCompleted && !isSkippedSeg && !isReduced ? (
                    <motion.circle
                      r={isVivid ? 2.4 : 1.9}
                      fill="var(--star-spark)"
                      initial={{ cx: x1, cy: y1, opacity: 0 }}
                      animate={{
                        cx: [x1, x2],
                        cy: [y1, y2],
                        opacity: [0, 0.95, 0.95, 0],
                      }}
                      transition={{
                        duration: isVivid ? 2.2 : 3.1,
                        repeat: Infinity,
                        repeatDelay: 0.9 + (i % 3) * 0.45,
                        delay: i * 0.35,
                        ease: "easeInOut",
                      }}
                      style={{
                        filter: "drop-shadow(0 0 4px var(--star-spark))",
                      }}
                    />
                  ) : null}
                </g>
              );
            })}
          </svg>

          {/* Desktop interactive star buttons aligned strictly to CSS grid columns */}
          <ol
            className="relative z-10 grid h-full w-full"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {steps.map((step, index) => {
              const isDone = index < safeCurrent;
              const isActive = index === safeCurrent;
              const status = step.status ?? "default";
              const isError = status === "error";
              const isSkipped = status === "skipped";
              const starY = getStarY(index);

              return (
                <li key={step.id} className="relative h-full min-w-0">
                  <button
                    type="button"
                    aria-current={isActive ? "step" : undefined}
                    aria-label={getStatusAriaLabel(step, isDone, isActive)}
                    onClick={() => onStepChange?.(index)}
                    style={{ top: starY }}
                    className={cn(
                      "group absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border outline-none",
                      "transition-[transform,border-color,background,box-shadow] duration-200 ease-[var(--star-ease)]",
                      "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--star-accent)]",
                      "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                      !isReduced && "hover:scale-110",
                      isActive ? "h-10 w-10" : isDone ? "h-9 w-9" : "h-8 w-8",
                      isError &&
                        "border-[var(--star-danger)] text-[var(--star-danger)]",
                      isSkipped &&
                        !isError &&
                        "border-dashed border-[var(--star-text-faint)] text-[var(--star-text-faint)] opacity-75",
                      !isError &&
                        !isSkipped &&
                        isDone &&
                        "border-[color-mix(in_oklab,var(--star-accent)_75%,var(--star-spark)_25%)] text-[var(--star-spark)]",
                      !isError &&
                        !isSkipped &&
                        isActive &&
                        "border-[color-mix(in_oklab,var(--star-spark)_82%,var(--star-accent)_18%)] text-[var(--star-spark)]",
                      !isError &&
                        !isSkipped &&
                        !isDone &&
                        !isActive &&
                        "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_88%,transparent)] text-[var(--star-text-muted)] hover:border-[color-mix(in_oklab,var(--star-accent)_60%,transparent)] hover:text-[var(--star-spark)]",
                    )}
                  >
                    {/* Luminous obsidian-glass radial core */}
                    {isError ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full forced-colors:hidden"
                        style={{
                          background:
                            "radial-gradient(circle, color-mix(in oklab, var(--star-danger) 28%, var(--star-bg-elevated)) 0%, color-mix(in oklab, var(--star-danger) 10%, var(--star-bg-elevated)) 72%, var(--star-bg-elevated) 100%)",
                          boxShadow:
                            "0 0 22px -4px color-mix(in oklab, var(--star-danger) 65%, transparent), inset 0 1px 0 color-mix(in oklab, var(--star-danger) 35%, transparent)",
                        }}
                      />
                    ) : !isSkipped && isDone ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full forced-colors:hidden"
                        style={{
                          background:
                            "radial-gradient(circle at 50% 35%, color-mix(in oklab, var(--star-accent) 34%, var(--star-bg-elevated)) 0%, color-mix(in oklab, var(--star-accent) 14%, var(--star-bg-elevated)) 68%, var(--star-bg-elevated) 100%)",
                          boxShadow:
                            "0 0 18px -5px color-mix(in oklab, var(--star-accent) 68%, transparent), inset 0 1px 0 color-mix(in oklab, var(--star-spark) 34%, transparent)",
                        }}
                      />
                    ) : !isSkipped && isActive ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full forced-colors:hidden"
                        style={{
                          background:
                            "radial-gradient(circle at 50% 40%, color-mix(in oklab, var(--star-spark) 28%, var(--star-bg-elevated)) 0%, color-mix(in oklab, var(--star-accent) 18%, var(--star-bg-elevated)) 62%, var(--star-bg-elevated) 100%)",
                          boxShadow:
                            "0 0 26px -4px color-mix(in oklab, var(--star-accent) 78%, transparent), inset 0 1px 0 color-mix(in oklab, var(--star-spark) 55%, transparent)",
                        }}
                      />
                    ) : null}

                    {/* Active observatory rotating reticle + pulsar wave */}
                    {isActive && !isSkipped ? (
                      <>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "pointer-events-none absolute -inset-[7px] rounded-full border border-dashed forced-colors:hidden",
                            !isReduced && "star-spin-slow",
                          )}
                          style={{
                            borderColor: isError
                              ? "color-mix(in oklab, var(--star-danger) 55%, transparent)"
                              : "color-mix(in oklab, var(--star-accent) 52%, transparent)",
                          }}
                        />
                        {!isError && !isReduced ? (
                          <span
                            aria-hidden="true"
                            className="star-pulsar-wave pointer-events-none absolute -inset-2 rounded-full border forced-colors:hidden"
                            style={{
                              borderColor: "color-mix(in oklab, var(--star-accent) 62%, transparent)",
                            }}
                          />
                        ) : null}
                      </>
                    ) : null}

                    {/* Inner status glyph */}
                    <span className="relative z-10 flex items-center justify-center">
                      {isError ? (
                        <AlertCircle className="h-4 w-4 stroke-[2]" aria-hidden="true" />
                      ) : isSkipped ? (
                        <span className="h-[1.5px] w-3 rounded-full bg-current opacity-65" aria-hidden="true" />
                      ) : isDone ? (
                        <Check
                          className="h-3.5 w-3.5 stroke-[2.4] drop-shadow-[0_0_6px_color-mix(in_oklab,var(--star-accent)_75%,transparent)]"
                          aria-hidden="true"
                        />
                      ) : isActive ? (
                        <FourPointStar className="h-4.5 w-4.5 text-[var(--star-spark)] drop-shadow-[0_0_8px_var(--star-spark)]" />
                      ) : (
                        <FourPointStar className="h-2.5 w-2.5 opacity-55 transition-opacity duration-200 group-hover:opacity-100" />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Uniform horizontal label row decoupled from wave Y offsets */}
        <div
          aria-hidden="true"
          className="mt-2.5 grid w-full gap-x-2"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
          {steps.map((step, index) => {
            const isDone = index < safeCurrent;
            const isActive = index === safeCurrent;
            const status = step.status ?? "default";
            const isError = status === "error";
            const isSkipped = status === "skipped";

            return (
              <div
                key={`label-${step.id}`}
                onClick={() => onStepChange?.(index)}
                className={cn(
                  "flex min-w-0 flex-col items-center px-1 text-center",
                  onStepChange && "cursor-pointer",
                )}
              >
                <span
                  className={cn(
                    "font-star-mono mb-1 text-[10px] tracking-[0.14em] uppercase transition-colors duration-200",
                    isError
                      ? "text-[var(--star-danger)]"
                      : isActive
                        ? "text-[var(--star-accent)]"
                        : isDone
                          ? "text-[color-mix(in_oklab,var(--star-accent)_72%,var(--star-text-faint))]"
                          : "text-[var(--star-text-faint)]",
                  )}
                >
                  {formatBayerCode(index)}
                </span>
                <p
                  className={cn(
                    "text-[13px] font-medium tracking-[0.01em] transition-colors duration-200",
                    isError
                      ? "text-[var(--star-danger)]"
                      : isSkipped
                        ? "text-[var(--star-text-faint)] line-through decoration-[var(--star-hairline-strong)]"
                        : isActive || isDone
                          ? "text-[var(--star-text)]"
                          : "text-[var(--star-text-muted)]",
                  )}
                >
                  {step.title}
                </p>
                {step.description ? (
                  <p className="mt-0.5 max-w-[152px] text-[12px] leading-snug text-[var(--star-text-muted)]">
                    {step.description}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile: Luminous Vertical Star-Chart Timeline */}
      <ol className="relative flex flex-col gap-5 sm:hidden">
        {steps.map((step, index) => {
          const isDone = index < safeCurrent;
          const isActive = index === safeCurrent;
          const status = step.status ?? "default";
          const isError = status === "error";
          const isSkipped = status === "skipped";

          return (
            <li key={step.id} className="relative flex items-start gap-3.5">
              {index < count - 1 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-8 bottom-[-1.25rem] left-[15px] w-px"
                  style={{
                    background: isDone
                      ? "linear-gradient(180deg, var(--star-accent) 0%, color-mix(in oklab, var(--star-spark) 80%, var(--star-accent)) 100%)"
                      : "var(--star-hairline-strong)",
                    boxShadow: isDone
                      ? "0 0 8px color-mix(in oklab, var(--star-accent) 55%, transparent)"
                      : undefined,
                  }}
                />
              ) : null}
              <button
                type="button"
                aria-current={isActive ? "step" : undefined}
                aria-label={getStatusAriaLabel(step, isDone, isActive)}
                onClick={() => onStepChange?.(index)}
                className={cn(
                  "relative z-10 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border outline-none",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                  "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                  isError &&
                    "border-[var(--star-danger)] bg-[color-mix(in_oklab,var(--star-danger)_18%,var(--star-bg-elevated))] text-[var(--star-danger)]",
                  isSkipped &&
                    !isError &&
                    "border-dashed border-[var(--star-text-faint)] bg-[var(--star-surface)] text-[var(--star-text-faint)] opacity-75",
                  !isError &&
                    !isSkipped &&
                    isDone &&
                    "border-[color-mix(in_oklab,var(--star-accent)_75%,var(--star-spark)_25%)] bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-bg-elevated))] text-[var(--star-spark)] shadow-[0_0_14px_-4px_color-mix(in_oklab,var(--star-accent)_65%,transparent)]",
                  !isError &&
                    !isSkipped &&
                    isActive &&
                    "border-[var(--star-spark)] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-bg-elevated))] text-[var(--star-spark)] shadow-[0_0_18px_-3px_color-mix(in_oklab,var(--star-accent)_75%,transparent)]",
                  !isError &&
                    !isSkipped &&
                    !isDone &&
                    !isActive &&
                    "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_88%,transparent)] text-[var(--star-text-muted)]",
                )}
              >
                {isError ? (
                  <AlertCircle className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
                ) : isSkipped ? (
                  <span className="h-[1.5px] w-2.5 rounded-full bg-current opacity-65" aria-hidden="true" />
                ) : isDone ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.4]" aria-hidden="true" />
                ) : isActive ? (
                  <FourPointStar className="h-3.5 w-3.5 text-[var(--star-spark)]" />
                ) : (
                  <FourPointStar className="h-2.5 w-2.5 opacity-55" />
                )}
              </button>
              <div className="min-w-0 pt-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "font-star-mono text-[10px] tracking-[0.12em] uppercase",
                      isError
                        ? "text-[var(--star-danger)]"
                        : isActive
                          ? "text-[var(--star-accent)]"
                          : "text-[var(--star-text-faint)]",
                    )}
                  >
                    {formatBayerCode(index)}
                  </span>
                  <p
                    className={cn(
                      "text-[13px] font-medium",
                      isError
                        ? "text-[var(--star-danger)]"
                        : isSkipped
                          ? "text-[var(--star-text-faint)] line-through decoration-[var(--star-hairline-strong)]"
                          : isActive || isDone
                            ? "text-[var(--star-text)]"
                            : "text-[var(--star-text-muted)]",
                    )}
                  >
                    {step.title}
                  </p>
                </div>
                {step.description ? (
                  <p className="mt-0.5 text-[12px] leading-snug text-[var(--star-text-muted)]">
                    {step.description}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
