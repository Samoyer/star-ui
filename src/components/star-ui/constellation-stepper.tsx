import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ConstellationStep {
  id: string;
  title: string;
  description?: string;
}

export interface ConstellationStepperProps {
  steps: ConstellationStep[];
  currentStep: number;
  onStepChange?: (index: number) => void;
  layout?: "linear" | "constellation";
  className?: string;
}

export function ConstellationStepper({
  steps,
  currentStep,
  onStepChange,
  layout = "constellation",
  className,
}: ConstellationStepperProps) {
  const safeCurrent = Math.max(0, Math.min(currentStep, Math.max(0, steps.length - 1)));
  const count = steps.length;

  // Deterministic celestial wave offsets for organic constellation feel
  const getYOffset = (index: number) => {
    if (layout === "linear") return 0;
    const offsets = [0, -14, 10, -10, 6];
    return offsets[index % offsets.length];
  };

  return (
    <nav aria-label="星座步骤进度" className={cn("w-full", className)}>
      <div className="relative hidden sm:block">
        {/* SVG connecting star lines */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${Math.max(1, (count - 1) * 100)} 64`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 right-10 left-10 h-16 w-[calc(100%-5rem)] overflow-visible"
        >
          {steps.slice(0, -1).map((step, i) => {
            const x1 = i * 100;
            const y1 = 32 + getYOffset(i);
            const x2 = (i + 1) * 100;
            const y2 = 32 + getYOffset(i + 1);
            const isCompleted = i < safeCurrent;
            const d = `M ${x1} ${y1} L ${x2} ${y2}`;
            return (
              <g key={step.id}>
                <path
                  d={d}
                  fill="none"
                  stroke="var(--star-border-strong)"
                  strokeWidth="1.2"
                  strokeDasharray="3 5"
                  vectorEffect="non-scaling-stroke"
                />
                <motion.path
                  d={d}
                  fill="none"
                  stroke="var(--star-accent)"
                  strokeWidth="1.8"
                  vectorEffect="non-scaling-stroke"
                  initial={false}
                  animate={{ pathLength: isCompleted ? 1 : 0, opacity: isCompleted ? 1 : 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    filter: "drop-shadow(0 0 6px var(--star-accent))",
                  }}
                />
              </g>
            );
          })}
        </svg>

        <ol className="relative flex w-full items-start justify-between gap-2">
          {steps.map((step, index) => {
            const isDone = index < safeCurrent;
            const isActive = index === safeCurrent;
            const yOffset = getYOffset(index);

            return (
              <li
                key={step.id}
                className="flex flex-1 flex-col items-center text-center"
              >
                <div
                  className="flex h-16 items-center justify-center"
                  style={{ transform: `translateY(${yOffset}px)` }}
                >
                  <button
                    type="button"
                    aria-current={isActive ? "step" : undefined}
                    onClick={() => onStepChange?.(index)}
                    className={cn(
                      "group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border",
                      "transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[var(--star-ease)]",
                      "hover:scale-105",
                      isDone &&
                        "border-[var(--star-accent)] bg-[var(--star-accent)] text-[var(--star-accent-fg)] shadow-[0_0_18px_-4px_var(--star-accent)]",
                      isActive &&
                        "border-[var(--star-spark)] bg-[var(--star-surface-elevated)] text-[var(--star-spark)] shadow-[0_0_24px_-4px_var(--star-accent)]",
                      !isDone &&
                        !isActive &&
                        "border-[var(--star-border-strong)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-accent)]",
                    )}
                  >
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="star-pulsar-wave pointer-events-none absolute -inset-1.5 rounded-full border border-[var(--star-accent)] opacity-75"
                      />
                    ) : null}
                    {isDone ? (
                      <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      <span
                        className={cn(
                          "h-2.5 w-2.5 rounded-full",
                          isActive
                            ? "bg-[var(--star-spark)] shadow-[0_0_10px_var(--star-spark)]"
                            : "bg-current opacity-60",
                        )}
                      />
                    )}
                  </button>
                </div>

                <div className="mt-2 max-w-[140px] space-y-0.5">
                  <p
                    className={cn(
                      "text-sm font-medium transition-colors duration-200",
                      isActive || isDone
                        ? "text-[var(--star-text)]"
                        : "text-[var(--star-text-muted)]",
                    )}
                  >
                    {step.title}
                  </p>
                  {step.description ? (
                    <p className="text-[13px] leading-snug text-[var(--star-text-muted)]">
                      {step.description}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Compact vertical layout on mobile */}
      <ol className="relative flex flex-col gap-4 sm:hidden">
        {steps.map((step, index) => {
          const isDone = index < safeCurrent;
          const isActive = index === safeCurrent;
          return (
            <li key={step.id} className="relative flex items-start gap-3">
              {index < count - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-8 bottom-[-1rem] left-3.5 w-px",
                    isDone ? "bg-[var(--star-accent)]" : "bg-[var(--star-border-strong)]",
                  )}
                />
              ) : null}
              <button
                type="button"
                aria-current={isActive ? "step" : undefined}
                onClick={() => onStepChange?.(index)}
                className={cn(
                  "relative z-10 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border",
                  isDone &&
                    "border-[var(--star-accent)] bg-[var(--star-accent)] text-[var(--star-accent-fg)]",
                  isActive &&
                    "border-[var(--star-spark)] bg-[var(--star-surface-elevated)] text-[var(--star-spark)]",
                  !isDone &&
                    !isActive &&
                    "border-[var(--star-border-strong)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
                )}
              >
                {isDone ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-current" />
                )}
              </button>
              <div className="pt-0.5">
                <p
                  className={cn(
                    "text-sm font-medium",
                    isActive || isDone ? "text-[var(--star-text)]" : "text-[var(--star-text-muted)]",
                  )}
                >
                  {step.title}
                </p>
                {step.description ? (
                  <p className="text-[13px] text-[var(--star-text-muted)]">{step.description}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
