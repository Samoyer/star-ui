import type { ReactNode } from "react";

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  aside,
}: {
  index: string;
  eyebrow: string;
  title: string;
  description?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="grid grid-cols-1 gap-6 border-t border-[var(--star-hairline)] pt-6 lg:grid-cols-12 lg:gap-8">
      <div className="flex items-baseline gap-3 lg:col-span-3">
        <span className="font-star-mono text-[12px] text-[var(--star-text-faint)]">{index}</span>
        <span className="font-star-mono text-[11px] uppercase tracking-[0.18em] text-[var(--star-text-muted)]">
          {eyebrow}
        </span>
      </div>
      <div className="lg:col-span-6">
        <h2 className="font-star-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-normal tracking-[-0.015em] text-[var(--star-text)]">
          {title}
        </h2>
        {description ? (
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--star-text-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {aside ? <div className="flex items-end lg:col-span-3 lg:justify-end">{aside}</div> : null}
    </header>
  );
}
