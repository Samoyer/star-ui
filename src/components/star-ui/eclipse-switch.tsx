import { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface EclipseSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

const DIAMOND_RING_MS = 240;

export function EclipseSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: EclipseSwitchProps) {
  const { isReduced } = useStarMotion();
  const labelId = useId();
  const descId = useId();
  const prevCheckedRef = useRef<boolean>(checked);
  const glintTimerRef = useRef<number | null>(null);
  const [glintState, setGlintState] = useState<{ active: boolean; seq: number; side: "left" | "right" }>({
    active: false,
    seq: 0,
    side: checked ? "right" : "left",
  });

  useEffect(() => {
    const prev = prevCheckedRef.current;
    prevCheckedRef.current = checked;
    if (prev === checked || isReduced) return;

    if (glintTimerRef.current !== null) {
      window.clearTimeout(glintTimerRef.current);
      glintTimerRef.current = null;
    }

    setGlintState((current) => ({
      active: true,
      seq: current.seq + 1,
      side: checked ? "left" : "right",
    }));

    glintTimerRef.current = window.setTimeout(() => {
      glintTimerRef.current = null;
      setGlintState((current) => (current.active ? { ...current, active: false } : current));
    }, DIAMOND_RING_MS);
  }, [checked, isReduced]);

  useEffect(() => {
    return () => {
      if (glintTimerRef.current !== null) {
        window.clearTimeout(glintTimerRef.current);
        glintTimerRef.current = null;
      }
    };
  }, []);

  const showGlint = glintState.active && !isReduced;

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
          !isReduced && "transition-[background-color,border-color,box-shadow] duration-250 ease-[var(--star-ease)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          checked
            ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-bg))] shadow-[0_0_20px_-6px_var(--star-accent)]"
            : "border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-bg)_88%,black_12%)]",
        )}
      >
        {/* Subtle illuminated orbital dust arc (photosphere state) */}
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 56 32"
          className={cn(
            "pointer-events-none absolute inset-0 h-full w-full forced-colors:hidden",
            !isReduced && "transition-opacity duration-250 ease-[var(--star-ease)]",
            checked ? "opacity-75" : "opacity-0",
          )}
        >
          <path
            d="M6 21 C16 8, 34 8, 48 18"
            fill="none"
            stroke="var(--star-spark)"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeDasharray="2 3"
            opacity="0.5"
          />
          <path
            d="M8 23.5 C19 14, 32 14, 44 21"
            fill="none"
            stroke="var(--star-accent)"
            strokeWidth="0.7"
            strokeLinecap="round"
            opacity="0.38"
          />
        </svg>

        {/* Night-sky micro-stars embedded in track */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-2 left-2.5 h-1 w-1 rounded-full bg-[var(--star-spark)] forced-colors:hidden",
            !isReduced && "transition-opacity duration-250",
            checked ? "opacity-85" : "opacity-45",
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute bottom-2 left-5 h-0.5 w-0.5 rounded-full bg-[var(--star-spark)] forced-colors:hidden",
            !isReduced && "transition-opacity duration-250",
            checked ? "opacity-65" : "opacity-30",
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-2 right-2.5 h-0.5 w-0.5 rounded-full bg-[var(--star-spark)] forced-colors:hidden",
            !isReduced && "transition-opacity duration-250",
            checked ? "opacity-15" : "opacity-75",
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute bottom-2.5 right-4 h-0.5 w-0.5 rounded-full bg-[var(--star-spark)] forced-colors:hidden",
            !isReduced && "transition-opacity duration-250",
            checked ? "opacity-10" : "opacity-55",
          )}
        />

        {/* Celestial orb thumb wrapper (overflow-visible for Baily's Beads Diamond Ring) */}
        <motion.span
          aria-hidden="true"
          layout
          transition={isReduced ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 32 }}
          className={cn(
            "relative flex h-6 w-6 items-center justify-center rounded-full",
            checked ? "ml-auto" : "mr-auto",
          )}
        >
          {/* Clipped occultation / limb-darkened photosphere disc */}
          <span
            className={cn(
              "relative flex h-full w-full items-center justify-center overflow-hidden rounded-full",
              "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
              checked && "forced-colors:bg-[Highlight]",
            )}
            style={{
              background: checked
                ? "radial-gradient(circle at 42% 38%, #ffffff 0%, #fff7db 32%, var(--star-spark) 62%, color-mix(in oklab, var(--star-accent) 90%, #1e293b) 100%)"
                : "radial-gradient(circle at 50% 50%, #090d16 0%, #0c1220 72%, #1d273b 100%)",
              boxShadow: checked
                ? "0 0 12px color-mix(in oklab, var(--star-accent) 82%, transparent), 0 0 4px #ffffff, inset -1px -1px 3px color-mix(in oklab, var(--star-accent) 55%, #0f172a)"
                : "inset 0 0 0 1px rgba(226, 236, 255, 0.78), 0 0 8px -1px rgba(203, 219, 255, 0.42), 0 1px 4px rgba(0, 0, 0, 0.65)",
            }}
          >
            {/* Moving eclipse shadow disc (dark occultation in totality, clears in photosphere) */}
            <motion.span
              initial={false}
              animate={{
                x: checked ? 18 : 0,
                y: checked ? -8 : 0,
                opacity: checked ? 0 : 0.94,
              }}
              transition={isReduced ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 28 }}
              className="absolute h-5 w-5 rounded-full bg-[color-mix(in_oklab,var(--star-bg)_92%,black_8%)] forced-colors:hidden"
            />
          </span>

          {/* Razor-thin silvery inner corona rim during totality */}
          {!checked ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px rounded-full border border-[#e2ecff]/55 forced-colors:hidden"
              style={{
                boxShadow: "0 0 6px rgba(219, 234, 254, 0.35)",
              }}
            />
          ) : null}

          {/* One-shot 240ms Baily's Beads Diamond-Ring 4-ray SVG glint at lunar limb tangent */}
          {showGlint ? (
            <span
              key={glintState.seq}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-1/2 h-7 w-7 -translate-y-1/2 forced-colors:hidden",
                glintState.side === "left" ? "-left-3" : "-right-3",
              )}
            >
              <svg
                aria-hidden="true"
                focusable="false"
                viewBox="0 0 28 28"
                className="star-diamond-ring-glint h-full w-full"
              >
                {/* Primary 4-ray diamond-ring spike */}
                <path
                  d="M14 0 L15.2 12.8 L28 14 L15.2 15.2 L14 28 L12.8 15.2 L0 14 L12.8 12.8 Z"
                  fill="#ffffff"
                />
                {/* Secondary Baily's bead tangent glints */}
                <circle cx="14" cy="14" r="2.2" fill="#e0f2fe" />
                <circle cx={glintState.side === "left" ? "16.5" : "11.5"} cy="8.5" r="0.9" fill="#fff7db" opacity="0.9" />
                <circle cx={glintState.side === "left" ? "16.5" : "11.5"} cy="19.5" r="0.75" fill="#dbeafe" opacity="0.85" />
              </svg>
            </span>
          ) : null}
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
