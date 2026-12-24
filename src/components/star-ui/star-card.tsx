import React, { useCallback } from "react";
import { cn } from "@/lib/cn";
import { useStarTheme } from "./star-provider";

export interface StarCardProps extends React.HTMLAttributes<HTMLDivElement> {
  orbitalBorder?: boolean;
  interactive?: boolean;
  spotlight?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const PADDING_MAP = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-7 sm:p-8",
};

export function StarCard({
  className,
  orbitalBorder = false,
  interactive = false,
  spotlight = false,
  padding = "md",
  onPointerMove,
  children,
  ...rest
}: StarCardProps) {
  const { theme } = useStarTheme();

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (spotlight) {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
      }
      onPointerMove?.(e);
    },
    [onPointerMove, spotlight],
  );

  return (
    <div
      onPointerMove={handlePointerMove}
      className={cn(
        "group relative overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-plate)]",
        "transition-[border-color] duration-250 ease-[var(--star-ease)]",
        interactive && "hover:border-[var(--star-hairline-strong)]",
        PADDING_MAP[padding],
        className,
      )}
      {...rest}
    >
      {/* Optional orbital animated hairline border */}
      {orbitalBorder ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1px] opacity-65 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        >
          <span className="star-orbit-ring-slow block h-full w-full rounded-[inherit]" />
        </span>
      ) : null}

      {/* Pointer-tracking starlight spotlight */}
      {spotlight ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--star-accent) 16%, transparent), transparent 72%)",
          }}
        />
      ) : null}

      {/* Theme-responsive corner ornaments */}
      {theme === "observatory" ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-2.5 text-[10px] leading-none text-[var(--star-accent)] opacity-60"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 bottom-2.5 text-[10px] leading-none text-[var(--star-accent)] opacity-60"
          >
            +
          </span>
        </>
      ) : null}

      {theme === "orbital" ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t border-l border-[var(--star-accent)] opacity-65"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r border-b border-[var(--star-accent)] opacity-65"
          />
        </>
      ) : null}

      <div className="relative z-10">{children}</div>
    </div>
  );
}
