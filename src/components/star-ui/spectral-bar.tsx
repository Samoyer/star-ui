import { useId, useState } from "react";
import { cn } from "@/lib/cn";

export interface SpectralSegment {
  id: string;
  label: string;
  value: number;
  spectralClass?: "O" | "B" | "A" | "F" | "G" | "K" | "M";
}

export interface SpectralBarProps {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  redshift?: number;
  showFraunhofer?: boolean;
  showScale?: boolean;
  segments?: SpectralSegment[];
  label?: string;
  className?: string;
}

const FRAUNHOFER_LINES = [
  { name: "Ca II K", nm: 393 },
  { name: "Hδ", nm: 410 },
  { name: "Hγ", nm: 434 },
  { name: "Hβ", nm: 486 },
  { name: "Mg b", nm: 518 },
  { name: "Na D", nm: 589 },
  { name: "Hα", nm: 656 },
];

const CLASS_COLORS: Record<NonNullable<SpectralSegment["spectralClass"]>, string> = {
  O: "#6ea8ff",
  B: "#93c5fd",
  A: "#e2e8f0",
  F: "#fef9c3",
  G: "#fde047",
  K: "#fb923c",
  M: "#ef4444",
};

const SCALE_CLASSES = ["O", "B", "A", "F", "G", "K", "M"];

function nmToPct(nm: number) {
  return ((nm - 380) / (700 - 380)) * 100;
}

export function SpectralBar({
  value = 72,
  max = 100,
  indeterminate = false,
  redshift = 0,
  showFraunhofer = true,
  showScale = true,
  segments,
  label = "恒星连续光谱读数",
  className,
}: SpectralBarProps) {
  const id = useId();
  const [hoveredSeg, setHoveredSeg] = useState<string | null>(null);
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, value));
  const pct = Math.round((clamped / safeMax) * 100);
  const z = Math.max(-0.12, Math.min(0.12, redshift));
  const zLabel = z > 0.002 ? `z = +${z.toFixed(2)} 红移` : z < -0.002 ? `z = ${z.toFixed(2)} 蓝移` : "静止谱线";

  const renderFraunhoferOverlay = () =>
    showFraunhofer ? (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
        {FRAUNHOFER_LINES.map((line) => {
          const shiftedNm = line.nm * (1 + z);
          const left = nmToPct(shiftedNm);
          if (left < 1 || left > 99) return null;
          return (
            <span
              key={line.name}
              className="absolute inset-y-0 w-[1.5px] bg-[rgba(3,5,14,0.82)] transition-[left] duration-150"
              style={{
                left: `${left}%`,
                boxShadow: "0 0 2px rgba(255,255,255,0.18)",
              }}
            />
          );
        })}
      </div>
    ) : null;

  if (segments && segments.length > 0) {
    const total = Math.max(
      1,
      segments.reduce((sum, s) => sum + Math.max(0, s.value), 0),
    );
    const active = segments.find((s) => s.id === hoveredSeg) ?? null;

    return (
      <div className={cn("flex w-full flex-col gap-2.5", className)}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="font-medium text-[var(--star-text)]">{label}</span>
          <span className="font-star-mono text-[var(--star-text-muted)]">
            {active ? `${active.label} · ${Math.round((active.value / total) * 100)}%` : zLabel}
          </span>
        </div>

        <div className="relative h-4 w-full overflow-hidden rounded-full border border-[var(--star-border)] bg-[var(--star-bg-elevated)]">
          <div className="flex h-full w-full" role="list" aria-label={label}>
            {segments.map((seg, i) => {
              const segPct = (Math.max(0, seg.value) / total) * 100;
              const color =
                CLASS_COLORS[seg.spectralClass ?? (SCALE_CLASSES[i % SCALE_CLASSES.length] as NonNullable<SpectralSegment["spectralClass"]>)];
              const isDim = hoveredSeg !== null && hoveredSeg !== seg.id;
              return (
                <div
                  key={seg.id}
                  role="listitem"
                  aria-label={`${seg.label} ${Math.round(segPct)}%`}
                  onMouseEnter={() => setHoveredSeg(seg.id)}
                  onMouseLeave={() => setHoveredSeg(null)}
                  className="h-full transition-[opacity,filter] duration-150"
                  style={{
                    width: `${segPct}%`,
                    backgroundColor: color,
                    opacity: isDim ? 0.35 : 0.92,
                  }}
                />
              );
            })}
          </div>
          {renderFraunhoferOverlay()}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
          {segments.map((seg, i) => {
            const segPct = Math.round((Math.max(0, seg.value) / total) * 100);
            const cls = seg.spectralClass ?? (SCALE_CLASSES[i % SCALE_CLASSES.length] as NonNullable<SpectralSegment["spectralClass"]>);
            return (
              <button
                key={seg.id}
                type="button"
                onMouseEnter={() => setHoveredSeg(seg.id)}
                onMouseLeave={() => setHoveredSeg(null)}
                onFocus={() => setHoveredSeg(seg.id)}
                onBlur={() => setHoveredSeg(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--star-text-muted)] transition-colors hover:text-[var(--star-text)]"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: CLASS_COLORS[cls] }}
                />
                <span>{seg.label}</span>
                <span className="font-star-mono text-[var(--star-text)]">{segPct}%</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <label htmlFor={id} className="font-medium text-[var(--star-text)]">
          {label}
        </label>
        <div className="flex items-center gap-2.5 font-star-mono">
          {showFraunhofer ? (
            <span className="rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] px-2 py-0.5 text-[12px] text-[var(--star-text-muted)]">
              {zLabel}
            </span>
          ) : null}
          <span className="text-[var(--star-text)]">{indeterminate ? "扫描中…" : `${pct}%`}</span>
        </div>
      </div>

      <div className="relative h-3.5 w-full overflow-hidden rounded-full border border-[var(--star-border)]">
        <progress
          id={id}
          className="star-spectral-progress"
          max={safeMax}
          {...(indeterminate ? {} : { value: clamped, "aria-valuetext": `${pct}%，${zLabel}` })}
        />
        {renderFraunhoferOverlay()}
      </div>

      {showScale ? (
        <div
          aria-hidden="true"
          className="flex items-center justify-between font-star-mono text-[12px] text-[var(--star-text-muted)]"
        >
          {SCALE_CLASSES.map((cls) => (
            <span key={cls}>{cls}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
