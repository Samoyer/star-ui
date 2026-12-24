import { useId } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";

export interface EclipseSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function EclipseSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: EclipseSwitchProps) {
  const labelId = useId();
  const descId = useId();

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border p-1",
          "transition-[background-color,border-color,box-shadow] duration-250 ease-[var(--star-ease)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          checked
            ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_24%,var(--star-bg))] shadow-[0_0_20px_-6px_var(--star-accent)]"
            : "border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface)_90%,black_10%)]",
        )}
      >
        {/* Micro-stars embedded in track */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-2 left-2.5 h-1 w-1 rounded-full bg-[var(--star-spark)] transition-opacity duration-250",
            checked ? "opacity-90" : "opacity-25",
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute bottom-2 left-5 h-0.5 w-0.5 rounded-full bg-[var(--star-spark)] transition-opacity duration-250",
            checked ? "opacity-75" : "opacity-15",
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-2.5 right-3 h-0.5 w-0.5 rounded-full bg-[var(--star-spark)] transition-opacity duration-250",
            checked ? "opacity-15" : "opacity-65",
          )}
        />

        {/* Celestial orb thumb with eclipse shadow */}
        <motion.span
          aria-hidden="true"
          layout
          transition={{ type: "spring", stiffness: 460, damping: 32 }}
          className={cn(
            "relative flex h-6 w-6 items-center justify-center overflow-hidden rounded-full",
            checked ? "ml-auto" : "mr-auto",
          )}
          style={{
            background: checked
              ? "radial-gradient(circle at 35% 35%, #fffdf5 0%, var(--star-spark) 45%, var(--star-accent) 100%)"
              : "radial-gradient(circle at 35% 35%, #dce5f5 0%, #8ea0c0 100%)",
            boxShadow: checked
              ? "0 0 12px var(--star-accent), 0 0 4px #ffffff"
              : "0 1px 4px rgba(0, 0, 0, 0.55)",
          }}
        >
          {/* Moving eclipse shadow disc */}
          <motion.span
            initial={false}
            animate={{
              x: checked ? 14 : 6,
              y: checked ? -6 : -2,
              opacity: checked ? 0 : 0.85,
            }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="absolute h-5 w-5 rounded-full bg-[var(--star-bg)]"
          />
        </motion.span>
      </button>

      {label || description ? (
        <div className="flex flex-col">
          {label ? (
            <span
              id={labelId}
              className="cursor-pointer text-sm font-medium text-[var(--star-text)] select-none"
              onClick={() => {
                if (!disabled) onChange(!checked);
              }}
            >
              {label}
            </span>
          ) : null}
          {description ? (
            <span id={descId} className="text-[13px] text-[var(--star-text-muted)]">
              {description}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
