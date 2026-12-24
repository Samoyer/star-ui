import React, { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type StarButtonVariant = "orbit" | "nebula" | "glass" | "celestial";
export type StarButtonSize = "sm" | "md" | "lg";

interface Spark {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
}

export interface StarButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: StarButtonVariant;
  size?: StarButtonSize;
  loading?: boolean;
  sparkOnClick?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const SIZE_CLASSES: Record<StarButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5",
  md: "h-10.5 px-5 text-sm gap-2",
  lg: "h-12 px-6.5 text-[15px] gap-2.5",
};

const INNER_PADDING_CLASSES: Record<StarButtonSize, string> = {
  sm: "h-[calc(2.25rem-2px)] px-3.5",
  md: "h-[calc(2.625rem-2px)] px-5",
  lg: "h-[calc(3rem-2px)] px-6.5",
};

export function StarButton({
  className,
  variant = "orbit",
  size = "md",
  loading = false,
  sparkOnClick = true,
  leftIcon,
  rightIcon,
  disabled,
  onClick,
  onPointerMove,
  children,
  type = "button",
  ...rest
}: StarButtonProps) {
  const { isReduced } = useStarMotion();
  const [sparks, setSparks] = useState<Spark[]>([]);
  const sparkIdRef = useRef(0);
  const timeoutIdsRef = useRef<number[]>([]);

  useEffect(() => {
    const ids = timeoutIdsRef.current;
    return () => {
      ids.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
      onPointerMove?.(e);
    },
    [onPointerMove],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (loading || disabled) return;
      if (sparkOnClick && !isReduced) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.detail === 0 ? rect.width / 2 : e.clientX - rect.left;
        const y = e.detail === 0 ? rect.height / 2 : e.clientY - rect.top;
        const baseId = sparkIdRef.current;
        sparkIdRef.current += 8;
        const batch: Spark[] = Array.from({ length: 8 }, (_, idx) => {
          const angle = (Math.PI * 2 * idx) / 8 + (Math.random() - 0.5) * 0.45;
          const dist = 26 + Math.random() * 26;
          return {
            id: baseId + idx,
            x,
            y,
            tx: Math.cos(angle) * dist,
            ty: Math.sin(angle) * dist,
          };
        });
        setSparks((prev) => [...prev.slice(-16), ...batch]);
        const tid = window.setTimeout(() => {
          const batchIds = new Set(batch.map((b) => b.id));
          setSparks((prev) => prev.filter((item) => !batchIds.has(item.id)));
        }, 620);
        timeoutIdsRef.current.push(tid);
      }
      onClick?.(e);
    },
    [disabled, isReduced, loading, onClick, sparkOnClick],
  );

  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onPointerMove={handlePointerMove}
      onClick={handleClick}
      className={cn(
        "group relative inline-flex cursor-pointer items-center justify-center overflow-hidden font-medium whitespace-nowrap select-none",
        "rounded-[var(--star-radius)] transition-[transform,opacity,box-shadow,border-color,background-color] duration-200 ease-[var(--star-ease)]",
        "active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55",
        variant === "orbit"
          ? cn(
              "p-[1px] text-[var(--star-text)] shadow-[0_0_24px_-12px_color-mix(in_oklab,var(--star-accent)_65%,transparent)] hover:shadow-[0_0_28px_-8px_color-mix(in_oklab,var(--star-accent)_80%,transparent)]",
              size === "sm" && "text-[13px] gap-1.5",
              size === "md" && "text-sm gap-2",
              size === "lg" && "text-[15px] gap-2.5",
            )
          : SIZE_CLASSES[size],
        variant === "nebula" &&
          "border border-[color-mix(in_oklab,var(--star-accent)_75%,white_25%)] text-[var(--star-accent-fg)] shadow-[0_10px_32px_-12px_color-mix(in_oklab,var(--star-accent)_75%,transparent)] hover:-translate-y-0.5",
        variant === "glass" &&
          "border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)] backdrop-blur-md hover:border-[var(--star-border-strong)] hover:bg-[var(--star-surface-elevated)]",
        variant === "celestial" &&
          "border border-[var(--star-border-strong)] bg-transparent text-[var(--star-text)] hover:bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)]",
        className,
      )}
      style={
        variant === "nebula"
          ? {
              background:
                "linear-gradient(135deg, var(--star-accent) 0%, color-mix(in oklab, var(--star-accent-2) 85%, white 15%) 100%)",
            }
          : undefined
      }
      {...rest}
    >
      {variant === "orbit" ? (
        <>
          <span
            aria-hidden="true"
            className="star-orbit-ring pointer-events-none absolute -inset-[60%] opacity-85"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[1px] rounded-[calc(var(--star-radius)-1px)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_90%,var(--star-surface)_10%)]"
          />
        </>
      ) : null}

      {/* Hover spotlight layer */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(110px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--star-spark) 22%, transparent), transparent 72%)",
        }}
      />

      {/* Content */}
      <span
        className={cn(
          "relative z-10 inline-flex items-center justify-center gap-[inherit]",
          variant === "orbit" && INNER_PADDING_CLASSES[size],
        )}
      >
        {loading ? (
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!loading ? rightIcon : null}
      </span>

      {/* Click stardust particles */}
      {sparks.map((s) => (
        <span
          key={s.id}
          aria-hidden="true"
          className="star-spark-particle z-20"
          style={
            {
              "--sx": `${s.x}px`,
              "--sy": `${s.y}px`,
              "--tx": `${s.tx}px`,
              "--ty": `${s.ty}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </button>
  );
}
