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
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4.5 text-sm gap-2",
  lg: "h-11 px-5.5 text-[15px] gap-2",
};

const INNER_PADDING_CLASSES: Record<StarButtonSize, string> = {
  sm: "h-[calc(2rem-2px)] px-3",
  md: "h-[calc(2.5rem-2px)] px-4.5",
  lg: "h-[calc(2.75rem-2px)] px-5.5",
};

export function StarButton({
  className,
  variant = "orbit",
  size = "md",
  loading = false,
  sparkOnClick = false,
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
        "rounded-[var(--star-radius-control)] transition-[transform,opacity,border-color,background-color,color] duration-200 ease-[var(--star-ease)]",
        "active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55",
        variant === "orbit"
          ? cn(
              "p-[1px] text-[var(--star-text)]",
              size === "sm" && "text-[13px] gap-1.5",
              size === "md" && "text-sm gap-2",
              size === "lg" && "text-[15px] gap-2",
            )
          : SIZE_CLASSES[size],
        variant === "nebula" &&
          "border border-transparent bg-[var(--star-text)] text-[var(--star-bg)] hover:bg-[color-mix(in_oklab,var(--star-text)_86%,var(--star-accent))]",
        variant === "glass" &&
          "border border-[var(--star-hairline-strong)] bg-transparent text-[var(--star-text)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)]",
        variant === "celestial" &&
          "border border-transparent bg-transparent text-[var(--star-text-muted)] hover:bg-[color-mix(in_oklab,var(--star-text)_5%,transparent)] hover:text-[var(--star-text)]",
        className,
      )}
      {...rest}
    >
      {variant === "orbit" ? (
        <>
          <span
            aria-hidden="true"
            className="star-orbit-ring pointer-events-none absolute -inset-[60%] opacity-60"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[1px] rounded-[calc(var(--star-radius-control)-1px)] bg-[var(--star-bg-elevated)]"
          />
        </>
      ) : null}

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
