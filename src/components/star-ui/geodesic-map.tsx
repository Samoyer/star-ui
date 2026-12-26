import React, { useCallback, useId, useMemo, useState } from "react";
import { Compass, Navigation } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

type StarCSSVars = React.CSSProperties & Record<`--${string}`, string | number | undefined>;

export interface GeodesicNode {
  id: string;
  name: string;
  lat: number;
  lon: number;
  sector?: string;
  status?: "online" | "relay" | "restricted";
  description?: string;
}

export interface GeodesicRoute {
  id?: string;
  from: string;
  to: string;
  label?: string;
  latencyMs?: number;
  distanceLy?: number;
  active?: boolean;
}

export interface GeodesicMapProps {
  nodes?: GeodesicNode[];
  routes?: GeodesicRoute[];
  selectedNodeId?: string;
  onSelectNode?: (node: GeodesicNode) => void;
  animated?: boolean;
  label?: string;
  surface?: StarSurfaceStyle;
  className?: string;
}

const DEFAULT_NODES: GeodesicNode[] = [
  {
    id: "sol",
    name: "Sol",
    lat: -8,
    lon: -22,
    sector: "CORE-01",
    status: "online",
    description: "太阳系母港中继枢纽",
  },
  {
    id: "sirius",
    name: "Sirius",
    lat: -32,
    lon: 34,
    sector: "CANIS-04",
    status: "online",
    description: "天狼星双星导航信标",
  },
  {
    id: "vega",
    name: "Vega",
    lat: 34,
    lon: 66,
    sector: "LYRA-07",
    status: "online",
    description: "织女座光学深空站",
  },
  {
    id: "rigel",
    name: "Rigel",
    lat: -34,
    lon: -102,
    sector: "ORION-09",
    status: "relay",
    description: "猎户座蓝超巨星中继",
  },
  {
    id: "polaris",
    name: "Polaris",
    lat: 56,
    lon: -14,
    sector: "URSA-00",
    status: "relay",
    description: "北天极基准授时星站",
  },
  {
    id: "cygnus",
    name: "Cygnus",
    lat: 10,
    lon: 124,
    sector: "CYG-12",
    status: "restricted",
    description: "天鹅座边界引力监测站",
  },
];

const DEFAULT_ROUTES: GeodesicRoute[] = [
  { id: "sol-sirius", from: "sol", to: "sirius", distanceLy: 8.6, latencyMs: 14, active: true },
  { id: "sol-vega", from: "sol", to: "vega", distanceLy: 25.0, latencyMs: 38, active: true },
  { id: "sol-rigel", from: "sol", to: "rigel", distanceLy: 863, latencyMs: 92 },
  { id: "sol-polaris", from: "sol", to: "polaris", distanceLy: 433, latencyMs: 64 },
  { id: "vega-polaris", from: "vega", to: "polaris", distanceLy: 182, latencyMs: 41 },
  { id: "vega-cygnus", from: "vega", to: "cygnus", distanceLy: 210, latencyMs: 49, active: true },
  { id: "sirius-cygnus", from: "sirius", to: "cygnus", distanceLy: 340, latencyMs: 73 },
  { id: "rigel-polaris", from: "rigel", to: "polaris", distanceLy: 620, latencyMs: 88 },
];

const MAP_W = 800;
const MAP_H = 420;
const PAD_X = 48;
const PAD_Y = 38;

const LAT_LINES = [-60, -30, 0, 30, 60];
const LON_LINES = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];

// Deterministic background star specks so SSR/re-renders never flicker
const BACKGROUND_STARS: Array<{ x: number; y: number; r: number; o: number }> = [
  { x: 92, y: 64, r: 1.1, o: 0.45 },
  { x: 168, y: 148, r: 0.9, o: 0.3 },
  { x: 244, y: 82, r: 1.2, o: 0.5 },
  { x: 318, y: 204, r: 0.8, o: 0.25 },
  { x: 406, y: 58, r: 1.1, o: 0.42 },
  { x: 472, y: 132, r: 0.9, o: 0.35 },
  { x: 548, y: 76, r: 1.3, o: 0.52 },
  { x: 634, y: 184, r: 0.85, o: 0.3 },
  { x: 716, y: 92, r: 1.1, o: 0.46 },
  { x: 124, y: 318, r: 1.0, o: 0.36 },
  { x: 266, y: 342, r: 1.2, o: 0.42 },
  { x: 356, y: 294, r: 0.85, o: 0.28 },
  { x: 488, y: 336, r: 1.15, o: 0.4 },
  { x: 586, y: 288, r: 0.9, o: 0.32 },
  { x: 694, y: 326, r: 1.05, o: 0.44 },
  { x: 742, y: 246, r: 0.85, o: 0.26 },
  { x: 62, y: 212, r: 0.95, o: 0.32 },
  { x: 432, y: 248, r: 0.8, o: 0.22 },
];

const STATUS_META: Record<
  NonNullable<GeodesicNode["status"]>,
  { label: string; colorVar: string }
> = {
  online: { label: "在线", colorVar: "var(--star-success)" },
  relay: { label: "中继", colorVar: "var(--star-warning)" },
  restricted: { label: "受限", colorVar: "var(--star-danger)" },
};

function project(lat: number, lon: number): { x: number; y: number } {
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const clampedLon = Math.max(-180, Math.min(180, lon));
  const x = PAD_X + ((clampedLon + 180) / 360) * (MAP_W - PAD_X * 2);
  const y = PAD_Y + ((90 - clampedLat) / 180) * (MAP_H - PAD_Y * 2);
  return { x, y };
}

function formatCoord(value: number, pos: string, neg: string): string {
  const dir = value >= 0 ? pos : neg;
  return `${Math.abs(value).toFixed(1)}°${dir}`;
}

function buildArcPath(
  a: { x: number; y: number },
  b: { x: number; y: number },
): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  // Bend subtly poleward to evoke a great-circle geodesic curve
  const avgLatY = (a.y + b.y) / 2;
  const poleSign = avgLatY < MAP_H / 2 ? -1 : 1;
  const arch = Math.min(64, dist * 0.22);
  const cx = mx + (-dy / dist) * (arch * 0.25);
  const cy = Math.max(18, Math.min(MAP_H - 18, my + poleSign * arch));
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

export function GeodesicMap({
  nodes = DEFAULT_NODES,
  routes = DEFAULT_ROUTES,
  selectedNodeId,
  onSelectNode,
  animated = true,
  label = "星际测地线航路图",
  surface,
  className,
}: GeodesicMapProps) {
  const { isReduced, isVivid } = useStarMotion();
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `star-geodesic-grad-${rawId}`;
  const isControlled = selectedNodeId !== undefined;

  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    nodes[0]?.id ?? null,
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const effectiveSelectedId = isControlled ? selectedNodeId : internalSelectedId;
  const activeId = hoveredId ?? effectiveSelectedId ?? nodes[0]?.id ?? null;

  const projectedMap = useMemo(() => {
    const map = new Map<string, { node: GeodesicNode; x: number; y: number }>();
    for (const node of nodes) {
      const pt = project(node.lat, node.lon);
      map.set(node.id, { node, x: pt.x, y: pt.y });
    }
    return map;
  }, [nodes]);

  const resolvedRoutes = useMemo(() => {
    return routes
      .map((route, idx) => {
        const fromPt = projectedMap.get(route.from);
        const toPt = projectedMap.get(route.to);
        if (!fromPt || !toPt) return null;
        return {
          key: route.id ?? `${route.from}-${route.to}-${idx}`,
          route,
          d: buildArcPath(fromPt, toPt),
          durationSec: (isVivid ? 1.9 : 2.6) + (idx % 4) * 0.35,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [isVivid, projectedMap, routes]);

  const handleSelect = useCallback(
    (node: GeodesicNode) => {
      if (!isControlled) {
        setInternalSelectedId(node.id);
      }
      onSelectNode?.(node);
    },
    [isControlled, onSelectNode],
  );

  const activeEntry = activeId ? projectedMap.get(activeId) ?? null : null;
  const connectedRoutes = useMemo(() => {
    if (!activeEntry) return [];
    return routes.filter((r) => r.from === activeEntry.node.id || r.to === activeEntry.node.id);
  }, [activeEntry, routes]);

  const shouldAnimate = animated && !isReduced;

  return (
    <div
      role="region"
      aria-label={label}
      data-surface={surface}
      className={cn(
        "star-surface-panel flex w-full flex-col overflow-hidden rounded-[var(--star-radius)]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
        className,
      )}
    >
      {/* Map top strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--star-hairline)] px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--star-text)]">
          <Compass className="h-4 w-4 text-[var(--star-accent)]" aria-hidden="true" />
          <span>{label}</span>
        </div>
        <span className="font-star-mono text-[11px] text-[var(--star-text-muted)]">
          {nodes.length} 星港 · {resolvedRoutes.length} 航路
        </span>
      </div>

      {/* Star chart viewport */}
      <div
        className="relative aspect-[800/420] w-full overflow-hidden bg-[var(--star-bg)] forced-colors:bg-[Canvas]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 22% 28%, var(--star-nebula-1) 0%, transparent 52%), radial-gradient(circle at 78% 72%, var(--star-nebula-2) 0%, transparent 56%)",
        }}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--star-accent)" stopOpacity="0.35" />
              <stop offset="50%" stopColor="var(--star-spark)" stopOpacity="1" />
              <stop offset="100%" stopColor="var(--star-accent-2)" stopOpacity="0.55" />
            </linearGradient>
          </defs>

          {/* Background starfield specks */}
          <g className="forced-colors:hidden">
            {BACKGROUND_STARS.map((s, i) => (
              <circle
                key={i}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="var(--star-spark)"
                opacity={s.o}
              />
            ))}
          </g>

          {/* Latitude / longitude graticule grid */}
          <g stroke="var(--star-hairline)" strokeWidth="1" className="forced-colors:opacity-40">
            {LAT_LINES.map((lat) => {
              const { y } = project(lat, 0);
              const isEquator = lat === 0;
              return (
                <line
                  key={`lat-${lat}`}
                  x1={PAD_X}
                  y1={y}
                  x2={MAP_W - PAD_X}
                  y2={y}
                  stroke={isEquator ? "var(--star-border-strong)" : "var(--star-hairline)"}
                  strokeDasharray={isEquator ? "6 6" : "2 5"}
                />
              );
            })}
            {LON_LINES.map((lon) => {
              const { x } = project(0, lon);
              const isPrime = lon === 0;
              return (
                <line
                  key={`lon-${lon}`}
                  x1={x}
                  y1={PAD_Y}
                  x2={x}
                  y2={MAP_H - PAD_Y}
                  stroke={isPrime ? "var(--star-border-strong)" : "var(--star-hairline)"}
                  strokeDasharray={isPrime ? "6 6" : "2 5"}
                />
              );
            })}
            <rect
              x={PAD_X}
              y={PAD_Y}
              width={MAP_W - PAD_X * 2}
              height={MAP_H - PAD_Y * 2}
              fill="none"
              stroke="var(--star-border)"
            />
          </g>

          {/* Graticule degree labels */}
          <g
            fill="var(--star-text-faint)"
            fontSize="9"
            fontFamily="var(--star-font-mono)"
            className="forced-colors:fill-[CanvasText]"
          >
            {LAT_LINES.map((lat) => {
              const { y } = project(lat, -180);
              return (
                <text key={`lbl-lat-${lat}`} x={PAD_X - 8} y={y + 3} textAnchor="end">
                  {lat === 0 ? "0°" : `${lat > 0 ? "+" : ""}${lat}°`}
                </text>
              );
            })}
            {[-120, -60, 0, 60, 120].map((lon) => {
              const { x } = project(-90, lon);
              return (
                <text key={`lbl-lon-${lon}`} x={x} y={MAP_H - PAD_Y + 14} textAnchor="middle">
                  {lon === 0 ? "0°" : `${lon > 0 ? "+" : ""}${lon}°`}
                </text>
              );
            })}
          </g>

          {/* Geodesic route arcs */}
          <g fill="none" strokeLinecap="round">
            {resolvedRoutes.map(({ key, route, d, durationSec }) => {
              const isHighlighted =
                activeEntry !== null &&
                (route.from === activeEntry.node.id || route.to === activeEntry.node.id);
              const pulseStyle: StarCSSVars | undefined = shouldAnimate
                ? { "--star-geodesic-duration": `${durationSec.toFixed(2)}s` }
                : undefined;

              return (
                <g key={key}>
                  {/* Base hairline track */}
                  <path
                    d={d}
                    stroke={isHighlighted ? "var(--star-accent)" : "var(--star-border-strong)"}
                    strokeWidth={isHighlighted ? 1.6 : 1}
                    opacity={isHighlighted ? 0.65 : 0.4}
                    className="forced-colors:stroke-[CanvasText]"
                  />

                  {/* Pulse dash overlay */}
                  <path
                    d={d}
                    pathLength={100}
                    stroke={`url(#${gradId})`}
                    strokeWidth={isHighlighted ? 2.4 : route.active ? 1.8 : 1.25}
                    strokeDasharray={shouldAnimate ? "22 78" : undefined}
                    opacity={isHighlighted ? 1 : route.active ? 0.85 : 0.45}
                    className={cn(
                      shouldAnimate && "star-geodesic-pulse",
                      "forced-colors:stroke-[CanvasText]",
                    )}
                    style={pulseStyle}
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Interactive HTML node overlay (accessible buttons matched to projection) */}
        <div className="absolute inset-0">
          {nodes.map((node) => {
            const entry = projectedMap.get(node.id);
            if (!entry) return null;
            const leftPct = (entry.x / MAP_W) * 100;
            const topPct = (entry.y / MAP_H) * 100;
            const isSelected = effectiveSelectedId === node.id;
            const isHovered = hoveredId === node.id;
            const statusInfo = STATUS_META[node.status ?? "online"];

            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${node.name}${node.sector ? ` (${node.sector})` : ""}，纬度 ${formatCoord(node.lat, "N", "S")}，经度 ${formatCoord(node.lon, "E", "W")}`}
                onClick={() => handleSelect(node)}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                onFocus={() => setHoveredId(node.id)}
                onBlur={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                className={cn(
                  "group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full p-2 outline-none",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                )}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              >
                {/* Halo ring */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0.5 rounded-full border transition-transform duration-200 forced-colors:border-[CanvasText]",
                    isSelected || isHovered ? "scale-125 opacity-100" : "scale-75 opacity-0",
                  )}
                  style={{
                    borderColor: isSelected ? "var(--star-accent)" : statusInfo.colorVar,
                    boxShadow:
                      !isReduced && (isSelected || isHovered)
                        ? `0 0 12px ${isSelected ? "var(--star-accent)" : statusInfo.colorVar}`
                        : undefined,
                  }}
                />
                {/* Star core pin */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative block h-2.5 w-2.5 rounded-full border transition-transform duration-200",
                    isSelected || isHovered ? "scale-125" : "scale-100",
                    "forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]",
                  )}
                  style={{
                    backgroundColor: isSelected ? "var(--star-spark)" : statusInfo.colorVar,
                    borderColor: isSelected ? "var(--star-accent)" : "var(--star-bg)",
                  }}
                />
                {/* Compact starport name label */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute top-full left-1/2 mt-0.5 -translate-x-1/2 whitespace-nowrap rounded-[var(--star-radius-xs)] px-1.5 py-0.5 font-star-mono text-[10px] tracking-wide transition-colors",
                    isSelected || isHovered
                      ? "bg-[color-mix(in_oklab,var(--star-surface-elevated)_92%,transparent)] text-[var(--star-text)]"
                      : "text-[var(--star-text-muted)]",
                    "forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
                  )}
                >
                  {node.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Node readout bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--star-hairline)] bg-[var(--star-surface)] px-4 py-3 text-[12.5px]">
        {activeEntry ? (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <Navigation className="h-3.5 w-3.5 text-[var(--star-accent)]" aria-hidden="true" />
              <span className="font-semibold text-[var(--star-text)]">{activeEntry.node.name}</span>
              {activeEntry.node.sector ? (
                <span className="rounded-[var(--star-radius-xs)] border border-[var(--star-hairline-strong)] bg-[var(--star-bg-elevated)] px-1.5 py-0.5 font-star-mono text-[10.5px] text-[var(--star-text-muted)] forced-colors:border-[CanvasText]">
                  {activeEntry.node.sector}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--star-text-muted)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: STATUS_META[activeEntry.node.status ?? "online"].colorVar,
                  }}
                />
                {STATUS_META[activeEntry.node.status ?? "online"].label}
              </span>
              {activeEntry.node.description ? (
                <span className="text-[var(--star-text-muted)]">{activeEntry.node.description}</span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3 font-star-mono text-[11.5px] text-[var(--star-text-muted)]">
              <span>
                {formatCoord(activeEntry.node.lat, "N", "S")} ·{" "}
                {formatCoord(activeEntry.node.lon, "E", "W")}
              </span>
              <span className="text-[var(--star-text)]">{connectedRoutes.length} 条直连</span>
            </div>
          </>
        ) : (
          <span className="text-[var(--star-text-muted)]">悬停或选择任意星港节点查看航路坐标</span>
        )}
      </div>
    </div>
  );
}
