import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface PulsarChartProps {
  rows?: number;
  points?: number;
  data?: number[][];
  animated?: boolean;
  label?: string;
  className?: string;
}

// Deterministic pseudo-random helper for authentic CP1919 pulse envelopes
function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function PulsarChart({
  rows = 12,
  points = 64,
  data,
  animated = true,
  label = "CP1919 脉冲星射电叠峰图",
  className,
}: PulsarChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { isReduced } = useStarMotion();
  const [phase, setPhase] = useState(0);
  const [hoverRow, setHoverRow] = useState<number | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);

  const hasExternalData = Array.isArray(data) && data.length > 0;
  const effectiveRows = hasExternalData ? data.length : rows;

  useEffect(() => {
    if (!animated || isReduced || hasExternalData) return;
    const svg = svgRef.current;
    if (!svg) return;

    let visible = true;
    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      setPhase((now - start) * 0.001);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (document.hidden || !visible || rafId) return;
      rafId = window.requestAnimationFrame(loop);
    };
    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
              if (visible) startLoop();
              else stopLoop();
            },
            { threshold: 0.05 },
          )
        : null;
    io?.observe(svg);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    startLoop();

    return () => {
      stopLoop();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [animated, isReduced, hasExternalData]);

  const width = 420;
  const topPad = 32;
  const rowGap = 14;
  const height = topPad + effectiveRows * rowGap + 24;

  const dataBounds = useMemo(() => {
    if (!hasExternalData || !data) return { min: 0, span: 1 };
    let min = Infinity;
    let max = -Infinity;
    for (const row of data) {
      for (const v of row) {
        if (!Number.isFinite(v)) continue;
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return { min: 0, span: 1 };
    }
    return { min, span: max > min ? max - min : 1 };
  }, [hasExternalData, data]);

  const ridgePaths = useMemo(() => {
    if (hasExternalData && data) {
      return data.map((row, r) => {
        const baseY = topPad + r * rowGap;
        const isHovered = hoverRow === r;
        const len = row.length;
        const pts: Array<[number, number]> = [];

        if (len === 0) {
          pts.push([0, baseY], [width, baseY]);
        } else if (len === 1) {
          const val = Number.isFinite(row[0]) ? row[0] : dataBounds.min;
          const norm = Math.max(0, Math.min(1, (val - dataBounds.min) / dataBounds.span));
          const y = baseY - norm * 24;
          pts.push([0, y], [width, y]);
        } else {
          for (let i = 0; i < len; i += 1) {
            const u = i / (len - 1);
            const x = u * width;
            const rawVal = Number.isFinite(row[i]) ? row[i] : dataBounds.min;
            const norm = Math.max(0, Math.min(1, (rawVal - dataBounds.min) / dataBounds.span));
            let amp = norm * 24;

            if (hoverX !== null) {
              const dist = Math.abs(u - hoverX);
              const rowDist = hoverRow !== null ? Math.abs(r - hoverRow) : 99;
              const focus = Math.exp(-dist * dist * 42) * Math.exp(-rowDist * rowDist * 0.5);
              amp += focus * 8;
            }

            pts.push([x, baseY - Math.max(0, amp)]);
          }
        }

        const strokePath = pts
          .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`)
          .join(" ");
        const maskPath = `${strokePath} L ${width} ${baseY + 12} L 0 ${baseY + 12} Z`;

        return { r, strokePath, maskPath, isHovered };
      });
    }

    return Array.from({ length: rows }, (_, r) => {
      const baseY = topPad + r * rowGap;
      const isHovered = hoverRow === r;
      const seedBase = r * 17.3;
      const pts: Array<[number, number]> = [];

      for (let i = 0; i < points; i += 1) {
        const u = i / (points - 1); // 0..1
        const x = u * width;

        // Primary double-peaked radio burst near center (iconic CP1919 silhouette)
        const c1 = 0.42 + (seeded(seedBase + 1) - 0.5) * 0.09;
        const c2 = 0.58 + (seeded(seedBase + 2) - 0.5) * 0.08;
        const env1 = Math.exp(-Math.pow((u - c1) / 0.075, 2));
        const env2 = Math.exp(-Math.pow((u - c2) / 0.06, 2)) * 0.85;
        const wobble =
          0.5 +
          0.5 *
            Math.sin(u * 28 + phase * (1.2 + seeded(seedBase + 3) * 0.6) + r * 0.7);
        const ripple =
          0.5 +
          0.5 *
            Math.cos(u * 54 - phase * 1.4 + seeded(seedBase + i) * 6.28);

        let amp = (env1 * (0.55 + wobble * 0.55) + env2 * (0.4 + ripple * 0.5)) * 22;
        amp += (seeded(seedBase + i * 0.73) - 0.5) * 1.4;

        // Local harmonic resonance under pointer
        if (hoverX !== null) {
          const dist = Math.abs(u - hoverX);
          const rowDist = hoverRow !== null ? Math.abs(r - hoverRow) : 99;
          const focus = Math.exp(-dist * dist * 42) * Math.exp(-rowDist * rowDist * 0.5);
          amp += focus * 14;
        }

        const y = baseY - Math.max(0, amp);
        pts.push([x, y]);
      }

      const strokePath = pts
        .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`)
        .join(" ");
      const maskPath = `${strokePath} L ${width} ${baseY + 12} L 0 ${baseY + 12} Z`;

      return { r, strokePath, maskPath, isHovered };
    });
  }, [hasExternalData, data, dataBounds, hoverRow, hoverX, phase, points, rows]);

  const reading = hasExternalData
    ? hoverX !== null && hoverRow !== null && data && data[hoverRow]?.length
      ? (() => {
          const row = data[hoverRow];
          const idx = Math.min(row.length - 1, Math.max(0, Math.round(hoverX * (row.length - 1))));
          const val = Number.isFinite(row[idx]) ? row[idx] : 0;
          return `第 ${hoverRow + 1} 行 · 值 ${Number(val.toFixed(2))}`;
        })()
      : `实测序列 · ${effectiveRows} 行`
    : hoverX !== null
      ? `${(1.337 + hoverX * 0.14).toFixed(3)} s · ${Math.round(42 + Math.sin(hoverX * Math.PI) * 56)} dB`
      : "周期 1.337 s · B1919+21";

  return (
    <figure className={cn("flex w-full flex-col gap-2.5", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <figcaption className="text-sm font-medium text-[var(--star-text)]">{label}</figcaption>
        <span className="font-star-mono text-[13px] text-[var(--star-text-muted)]">
          {reading}
        </span>
      </div>

      <svg
        ref={svgRef}
        role="img"
        aria-label={`${label}，${reading}`}
        viewBox={`0 0 ${width} ${height}`}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const ny = (e.clientY - rect.top) / rect.height;
          const approxRow = Math.round(((ny * height - topPad) / rowGap));
          setHoverX(nx);
          setHoverRow(Math.max(0, Math.min(effectiveRows - 1, approxRow)));
        }}
        onPointerLeave={() => {
          setHoverX(null);
          setHoverRow(null);
        }}
        className="w-full cursor-crosshair overflow-visible rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_92%,black_8%)] p-2"
      >
        {ridgePaths.map((ridge) => (
          <g key={ridge.r}>
            <path
              d={ridge.maskPath}
              fill="color-mix(in oklab, var(--star-bg) 92%, black 8%)"
            />
            <path
              d={ridge.strokePath}
              fill="none"
              stroke={
                ridge.isHovered
                  ? "var(--star-spark)"
                  : "color-mix(in oklab, var(--star-accent) 76%, var(--star-spark) 24%)"
              }
              strokeWidth={ridge.isHovered ? 1.9 : 1.2}
              style={{
                opacity: hoverRow === null ? 0.55 + (ridge.r / Math.max(1, effectiveRows)) * 0.45 : ridge.isHovered ? 1 : 0.48,
                filter: ridge.isHovered ? "drop-shadow(0 0 6px var(--star-accent))" : undefined,
              }}
            />
          </g>
        ))}
      </svg>
    </figure>
  );
}
