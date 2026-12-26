import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function RegistrationMarks() {
  const style = { opacity: "var(--star-corner-opacity)" } as const;
  return (
    <>
      <span
        aria-hidden="true"
        style={style}
        className="pointer-events-none absolute top-2 left-2 z-20 h-[7px] w-[7px] border-t border-l border-[var(--star-hairline-strong)] transition-opacity duration-200"
      />
      <span
        aria-hidden="true"
        style={style}
        className="pointer-events-none absolute top-2 right-2 z-20 h-[7px] w-[7px] border-t border-r border-[var(--star-hairline-strong)] transition-opacity duration-200"
      />
      <span
        aria-hidden="true"
        style={style}
        className="pointer-events-none absolute bottom-2 left-2 z-20 h-[7px] w-[7px] border-b border-l border-[var(--star-hairline-strong)] transition-opacity duration-200"
      />
      <span
        aria-hidden="true"
        style={style}
        className="pointer-events-none absolute right-2 bottom-2 z-20 h-[7px] w-[7px] border-r border-b border-[var(--star-hairline-strong)] transition-opacity duration-200"
      />
    </>
  );
}

export interface PlateProps {
  id?: string;
  fig: string;
  title: string;
  name: string;
  meta: string;
  className?: string;
  stageClassName?: string;
  bare?: boolean;
  children: ReactNode;
}

export function Plate({
  id,
  fig,
  title,
  name,
  meta,
  className,
  stageClassName,
  bare = false,
  children,
}: PlateProps) {
  return (
    <figure id={id} className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div
        className={cn(
          bare
            ? "relative"
            : "star-surface-panel relative overflow-hidden rounded-[var(--star-radius)] p-6 sm:p-7",
          stageClassName,
        )}
      >
        {children}
        {!bare ? <RegistrationMarks /> : null}
      </div>
      <figcaption className="flex items-baseline justify-between gap-4">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span className="font-star-mono shrink-0 text-[11px] tracking-[0.14em] text-[var(--star-text-faint)]">
            FIG. {fig}
          </span>
          <span className="font-star-display shrink-0 whitespace-nowrap text-[17px] text-[var(--star-text)]">
            {title}
          </span>
          <span className="font-star-mono hidden min-w-0 truncate text-[12px] text-[var(--star-text-muted)] sm:inline">
            {name}
          </span>
        </div>
        <span className="font-star-mono shrink-0 text-[11px] uppercase tracking-[0.08em] text-[var(--star-text-faint)]">
          {meta}
        </span>
      </figcaption>
    </figure>
  );
}

export function ChapterRule({
  numeral,
  title,
  en,
}: {
  numeral: string;
  title: string;
  en: string;
}) {
  return (
    <div className="mt-24 mb-8 flex items-center gap-4">
      <span className="font-star-mono text-[11px] tracking-[0.2em] text-[var(--star-text-faint)]">
        {numeral}
      </span>
      <h3 className="font-star-display text-xl font-normal text-[var(--star-text)]">{title}</h3>
      <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
        {en}
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-[var(--star-hairline)]" />
    </div>
  );
}
