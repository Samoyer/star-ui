import React, { useMemo } from "react";
import { cn } from "../../lib/cn";

export interface ProgressiveNebulaMaskProps {
  edge?: "top" | "bottom" | "left" | "right";
  size?: number;
  maxBlur?: number;
  layers?: number;
  className?: string;
}

const EDGE_CONFIG: Record<
  NonNullable<ProgressiveNebulaMaskProps["edge"]>,
  {
    position: string;
    gradientDir: string;
    dimension: (px: number) => React.CSSProperties;
  }
> = {
  bottom: {
    position: "inset-x-0 bottom-0",
    gradientDir: "to bottom",
    dimension: (px) => ({ height: `${px}px` }),
  },
  top: {
    position: "inset-x-0 top-0",
    gradientDir: "to top",
    dimension: (px) => ({ height: `${px}px` }),
  },
  left: {
    position: "inset-y-0 left-0",
    gradientDir: "to left",
    dimension: (px) => ({ width: `${px}px` }),
  },
  right: {
    position: "inset-y-0 right-0",
    gradientDir: "to right",
    dimension: (px) => ({ width: `${px}px` }),
  },
};

export function ProgressiveNebulaMask({
  edge = "bottom",
  size = 72,
  maxBlur = 12,
  layers = 5,
  className,
}: ProgressiveNebulaMaskProps) {
  const safeSize = Math.max(0, size);
  const safeBlur = Math.max(0, maxBlur);
  const safeLayers = Math.max(1, Math.min(10, Math.round(layers)));
  const config = EDGE_CONFIG[edge];

  const layerStyles = useMemo(() => {
    const items: Array<{ key: number; style: React.CSSProperties }> = [];
    for (let i = 0; i < safeLayers; i += 1) {
      const startRatio = i / safeLayers;
      const fadeInEnd = Math.min(100, startRatio * 100 + 18);
      const fadeInStart = Math.max(0, startRatio * 100 - 12);
      const blurPx = safeBlur * Math.pow((i + 1) / safeLayers, 1.85);
      const mask = `linear-gradient(${config.gradientDir}, transparent ${fadeInStart.toFixed(1)}%, black ${fadeInEnd.toFixed(1)}%, black 100%)`;

      items.push({
        key: i,
        style: {
          backdropFilter: `blur(${blurPx.toFixed(2)}px)`,
          WebkitBackdropFilter: `blur(${blurPx.toFixed(2)}px)`,
          maskImage: mask,
          WebkitMaskImage: mask,
        },
      });
    }
    return items;
  }, [config.gradientDir, safeBlur, safeLayers]);

  return (
    <div
      aria-hidden="true"
      data-edge={edge}
      style={config.dimension(safeSize)}
      className={cn(
        "pointer-events-none absolute z-10 overflow-hidden forced-colors:hidden",
        config.position,
        className,
      )}
    >
      {layerStyles.map((layer) => (
        <div
          key={layer.key}
          style={layer.style}
          className="pointer-events-none absolute inset-0"
        />
      ))}

      {/* Subtle atmospheric tint aligned to active Star UI theme */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(${config.gradientDir}, transparent 0%, color-mix(in oklab, var(--star-bg) 32%, transparent) 100%)`,
        }}
      />
    </div>
  );
}
