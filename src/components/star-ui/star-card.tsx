import React, { useCallback } from "react";
import { cn } from "@/lib/cn";
import { type StarSurfaceStyle, useStarMotion, useStarSurface, useStarTheme } from "./star-provider";

export interface StarCardProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: StarSurfaceStyle;
  orbitalBorder?: boolean;
  interactive?: boolean;
  spotlight?: boolean;
  hoverLift?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const PADDING_MAP = {
  none: "",
  sm: "p-[calc(16px*var(--star-density-scale,1))]",
  md: "p-[calc(24px*var(--star-density-scale,1))]",
  lg: "p-[calc(28px*var(--star-density-scale,1))] sm:p-[calc(32px*var(--star-density-scale,1))]",
};

export function StarCard({
  className,
  surface,
  orbitalBorder = false,
  interactive = false,
  spotlight = false,
  hoverLift = false,
  padding = "md",
  onPointerMove,
  children,
  ...rest
}: StarCardProps) {
  const { theme } = useStarTheme();
  const { isReduced } = useStarMotion();
  const { surface: globalSurface } = useStarSurface();
  const effectiveSurface = surface ?? globalSurface;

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
      data-surface={surface}
      onPointerMove={handlePointerMove}
      className={cn(
        "star-surface-panel group relative min-w-0 overflow-hidden rounded-[var(--star-radius)]",
        "transition-[border-color,transform] duration-250 ease-[var(--star-ease)]",
        hoverLift && !isReduced && "hover:-translate-y-0.5",
        PADDING_MAP[padding],
        className,
      )}
      {...rest}
    >
      {/* Interactive hover hairline overlay (avoids unlayered border conflict) */}
      {interactive ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] border border-[var(--star-hairline-strong)] opacity-0 transition-opacity duration-250 group-hover:opacity-100 forced-colors:border-[Highlight]"
        />
      ) : null}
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

      {/* Void/glass-aware corner fiducial brackets (hidden under plate) */}
      {effectiveSurface !== "plate" && theme !== "orbital" ? (
        <span
          aria-hidden="true"
          data-star-card-corners={effectiveSurface}
          style={{ opacity: "var(--star-corner-opacity)" }}
          className="pointer-events-none absolute inset-0 forced-colors:hidden"
        >
          <span className="absolute top-0 left-0 h-2.5 w-2.5 rounded-tl-[var(--star-radius)] border-t border-l border-[color-mix(in_oklab,var(--star-accent)_58%,transparent)]" />
          <span className="absolute top-0 right-0 h-2.5 w-2.5 rounded-tr-[var(--star-radius)] border-t border-r border-[color-mix(in_oklab,var(--star-accent)_58%,transparent)]" />
          <span className="absolute bottom-0 left-0 h-2.5 w-2.5 rounded-bl-[var(--star-radius)] border-b border-l border-[color-mix(in_oklab,var(--star-accent)_58%,transparent)]" />
          <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-br-[var(--star-radius)] border-r border-b border-[color-mix(in_oklab,var(--star-accent)_58%,transparent)]" />
        </span>
      ) : null}

      <div className="relative z-10">{children}</div>
    </div>
  );
}

export type StarCardHeaderProps = React.HTMLAttributes<HTMLDivElement>;

export function StarCardHeader({ className, children, ...rest }: StarCardHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 border-b border-[var(--star-hairline)] pb-4 text-[var(--star-text)]",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export type StarCardBodyProps = React.HTMLAttributes<HTMLDivElement>;

export function StarCardBody({ className, children, ...rest }: StarCardBodyProps) {
  return (
    <div
      className={cn("py-4 text-sm text-[var(--star-text-muted)]", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export type StarCardFooterProps = React.HTMLAttributes<HTMLDivElement>;

export function StarCardFooter({ className, children, ...rest }: StarCardFooterProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-end gap-2 border-t border-[var(--star-hairline)] pt-4",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
