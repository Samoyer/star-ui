import { cn } from "@/lib/cn";

export interface StarDividerProps {
  className?: string;
  withStar?: boolean;
  glint?: boolean;
}

export function StarDivider({
  className,
  withStar = true,
  glint = true,
}: StarDividerProps) {
  return (
    <div
      role="separator"
      className={cn("relative flex w-full items-center justify-center overflow-hidden py-2", className)}
    >
      <div
        className="relative h-px w-full overflow-hidden"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, var(--star-border) 22%, var(--star-border-strong) 50%, var(--star-border) 78%, transparent 100%)",
        }}
      >
        {glint ? (
          <span
            aria-hidden="true"
            className="star-divider-glint absolute inset-y-0 left-0 w-1/3"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, var(--star-spark) 50%, transparent 100%)",
            }}
          />
        ) : null}
      </div>

      {withStar ? (
        <span
          aria-hidden="true"
          className="absolute flex h-5 w-5 items-center justify-center bg-[var(--star-bg)] text-[var(--star-accent)]"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
            <path d="M12 2L14.1 9.9L22 12L14.1 14.1L12 22L9.9 14.1L2 12L9.9 9.9Z" />
          </svg>
        </span>
      ) : null}
    </div>
  );
}
