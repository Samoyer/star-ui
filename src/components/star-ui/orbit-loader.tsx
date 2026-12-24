import { cn } from "@/lib/cn";

export type OrbitLoaderVariant = "planetary" | "pulsar" | "constellation";

export interface OrbitLoaderProps {
  variant?: OrbitLoaderVariant;
  size?: "sm" | "md" | "lg";
  label?: string;
  showLabel?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 32,
  md: 52,
  lg: 74,
};

export function OrbitLoader({
  variant = "planetary",
  size = "md",
  label = "星轨同步中",
  showLabel = false,
  className,
}: OrbitLoaderProps) {
  const px = SIZE_MAP[size];

  return (
    <div
      role="status"
      aria-label={label}
      className={cn("inline-flex flex-col items-center justify-center gap-2.5", className)}
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: px, height: px }}
        aria-hidden="true"
      >
        {variant === "planetary" ? (
          <>
            {/* Core star */}
            <span
              className="h-[18%] w-[18%] rounded-full bg-[var(--star-spark)]"
              style={{ boxShadow: "0 0 12px var(--star-accent)" }}
            />
            {/* Outer orbital ring with moon */}
            <span className="star-spin-slow absolute inset-0 rounded-full border border-[color-mix(in_oklab,var(--star-accent)_40%,transparent)]">
              <span
                className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[var(--star-accent)]"
                style={{ boxShadow: "0 0 10px var(--star-accent)" }}
              />
            </span>
            {/* Inner tilted reverse ring */}
            <span
              className="star-spin-slower-rev absolute inset-[18%] rounded-full border border-[color-mix(in_oklab,var(--star-accent-2)_55%,transparent)]"
            >
              <span className="absolute right-0 bottom-0 h-1.5 w-1.5 rounded-full bg-[var(--star-accent-2)]" />
            </span>
          </>
        ) : null}

        {variant === "pulsar" ? (
          <>
            <span
              className="star-pulsar-wave absolute inset-[12%] rounded-full border border-[var(--star-accent)]"
            />
            <span
              className="star-pulsar-wave absolute inset-[12%] rounded-full border border-[var(--star-accent-2)]"
              style={{ animationDelay: "1.1s" }}
            />
            <span
              className="star-pulsar-dot relative h-[22%] w-[22%] rounded-full bg-[var(--star-spark)]"
              style={{ boxShadow: "0 0 16px var(--star-accent)" }}
            />
          </>
        ) : null}

        {variant === "constellation" ? (
          <svg viewBox="0 0 64 64" className="h-full w-full overflow-visible">
            <path
              d="M14 44 L28 18 L46 28 L50 48 Z"
              fill="none"
              stroke="var(--star-border-strong)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            {[
              { cx: 14, cy: 44, delay: "0s" },
              { cx: 28, cy: 18, delay: "0.45s" },
              { cx: 46, cy: 28, delay: "0.9s" },
              { cx: 50, cy: 48, delay: "1.35s" },
            ].map((node) => (
              <circle
                key={`${node.cx}-${node.cy}`}
                cx={node.cx}
                cy={node.cy}
                r="4"
                fill="var(--star-spark)"
                className="star-pulsar-dot"
                style={{
                  animationDelay: node.delay,
                  filter: "drop-shadow(0 0 6px var(--star-accent))",
                }}
              />
            ))}
          </svg>
        ) : null}
      </div>

      {showLabel ? (
        <span className="text-[13px] text-[var(--star-text-muted)]">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}
