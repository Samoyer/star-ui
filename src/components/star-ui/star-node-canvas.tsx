import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ListTree, Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { type StarSurfaceStyle, useStarMotion } from "./star-provider";
import {
  getStarNodeToneColor,
  type StarNodeAppearance,
  StarNodeAppearanceContext,
  StarNodeScaleContext,
  type StarNodeStatus,
  type StarNodeTone,
  stopNodePointer,
  useStarNodeAppearance,
} from "./star-node-card";
import { StarMeteorLayer, StarStarshipLayer, StarThreeBodyGlyph } from "./star-node-cosmos";

/* -------------------------------------------------------------------------- */
/*                       Viewport & Canvas Context Types                      */
/* -------------------------------------------------------------------------- */

export interface StarNodeViewport {
  x: number;
  y: number;
  scale: number;
}

export interface StarNodeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StarNodeOutlineItem {
  id: string;
  title: string;
  tone?: StarNodeTone;
  status?: StarNodeStatus;
  x: number;
  y: number;
}

export interface StarNodeCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  panTo: (worldX: number, worldY: number) => void;
  fitBounds: (bounds: StarNodeBounds, padding?: number) => void;
  getViewport: () => StarNodeViewport;
}

interface StarNodeCanvasContextValue {
  viewport: StarNodeViewport;
  setViewport: (next: StarNodeViewport) => void;
  appearance: StarNodeAppearance;
  minScale: number;
  maxScale: number;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  fitBounds: (bounds: StarNodeBounds, padding?: number) => void;
  panTo: (worldX: number, worldY: number) => void;
  containerSize: { width: number; height: number };
}

const StarNodeCanvasContext = createContext<StarNodeCanvasContextValue | null>(null);

export function useStarNodeCanvas() {
  return useContext(StarNodeCanvasContext);
}

/* -------------------------------------------------------------------------- */
/*                       Edge Geometry & Clean Wires                          */
/* -------------------------------------------------------------------------- */

export interface StarNodePoint {
  x: number;
  y: number;
}

export type StarNodeEdgeKind = "bezier" | "step" | "vertical";

export interface StarNodeEdgePathResult {
  d: string;
  midX: number;
  midY: number;
  length: number;
}

/**
 * Computes a smooth constellation wire between two ports.
 * - `bezier`: horizontal S-curve; when the target lies left of the source it
 *   becomes a rounded orthogonal wrap that travels through `routeY`
 *   (e.g. the gap between two rows of nodes).
 * - `vertical`: top→bottom curve. `step`: rounded orthogonal elbow.
 */
export function computeStarEdgePath(
  source: StarNodePoint,
  target: StarNodePoint,
  kind: StarNodeEdgeKind = "bezier",
  routeY?: number,
): StarNodeEdgePathResult {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const dist = Math.hypot(dx, dy);

  if (kind === "vertical") {
    const cy = Math.max(18, Math.abs(dy) * 0.45);
    const c1y = source.y + (dy >= 0 ? cy : -cy);
    const c2y = target.y - (dy >= 0 ? cy : -cy);
    const d = `M ${source.x} ${source.y} C ${source.x} ${c1y}, ${target.x} ${c2y}, ${target.x} ${target.y}`;
    const midX = 0.5 * source.x + 0.5 * target.x;
    const midY = 0.125 * source.y + 0.375 * c1y + 0.375 * c2y + 0.125 * target.y;
    return { d, midX, midY, length: Math.max(1, dist * 1.1) };
  }

  if (kind === "step") {
    const midX = source.x + dx * 0.5;
    const r = Math.min(12, Math.abs(dx) * 0.25, Math.abs(dy) * 0.5);
    if (r < 2) {
      return {
        d: `M ${source.x} ${source.y} L ${target.x} ${target.y}`,
        midX,
        midY: (source.y + target.y) * 0.5,
        length: Math.max(1, dist),
      };
    }
    const sx = dx >= 0 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;
    const d = [
      `M ${source.x} ${source.y}`,
      `L ${midX - sx * r} ${source.y}`,
      `Q ${midX} ${source.y} ${midX} ${source.y + sy * r}`,
      `L ${midX} ${target.y - sy * r}`,
      `Q ${midX} ${target.y} ${midX + sx * r} ${target.y}`,
      `L ${target.x} ${target.y}`,
    ].join(" ");
    return { d, midX, midY: (source.y + target.y) * 0.5, length: Math.max(1, Math.abs(dx) + Math.abs(dy)) };
  }

  if (dx < -24) {
    const ry = routeY ?? source.y + dy * 0.5;
    const ox = 26;
    const s1 = ry >= source.y ? 1 : -1;
    const s2 = target.y >= ry ? 1 : -1;
    const r1 = Math.min(14, Math.abs(ry - source.y) * 0.5);
    const r2 = Math.min(14, Math.abs(target.y - ry) * 0.5);
    const ax = source.x + ox;
    const bx = target.x - ox;
    const d = [
      `M ${source.x} ${source.y}`,
      `L ${ax - r1} ${source.y}`,
      `Q ${ax} ${source.y} ${ax} ${source.y + s1 * r1}`,
      `L ${ax} ${ry - s1 * r1}`,
      `Q ${ax} ${ry} ${ax - r1} ${ry}`,
      `L ${bx + r2} ${ry}`,
      `Q ${bx} ${ry} ${bx} ${ry + s2 * r2}`,
      `L ${bx} ${target.y - s2 * r2}`,
      `Q ${bx} ${target.y} ${bx + r2} ${target.y}`,
      `L ${target.x} ${target.y}`,
    ].join(" ");
    return {
      d,
      midX: (source.x + target.x) * 0.5,
      midY: ry,
      length: Math.max(1, Math.abs(dx) + Math.abs(dy) + ox * 2),
    };
  }

  const curvature = Math.max(36, Math.min(140, Math.abs(dx) * 0.5 + Math.abs(dy) * 0.1));
  const c1x = source.x + curvature;
  const c2x = target.x - curvature;
  const d = `M ${source.x} ${source.y} C ${c1x} ${source.y}, ${c2x} ${target.y}, ${target.x} ${target.y}`;
  const midX = 0.125 * source.x + 0.375 * c1x + 0.375 * c2x + 0.125 * target.x;
  const midY = 0.5 * source.y + 0.5 * target.y;
  return { d, midX, midY, length: Math.max(1, dist * 1.15) };
}

export interface StarNodeEdgeItem {
  id: string;
  /** Explicit world-space start point (fallback when no anchor resolves). */
  source?: StarNodePoint;
  target?: StarNodePoint;
  /** DOM anchor `"nodeId:portId"` — resolved to the real port centre. */
  sourceAnchor?: string;
  targetAnchor?: string;
  tone?: StarNodeTone;
  kind?: StarNodeEdgeKind;
  /** Y level used by wrap-around routes (e.g. the gap between node rows). */
  routeY?: number;
  active?: boolean;
  selected?: boolean;
  dashed?: boolean;
  showMidDot?: boolean;
}

export interface StarNodeEdgeLayerProps {
  edges: StarNodeEdgeItem[];
  appearance?: StarNodeAppearance;
  selectedEdgeId?: string | null;
  onSelectEdge?: (edgeId: string) => void;
  onInsertNode?: (edgeId: string) => void;
  onDisconnect?: (edgeId: string) => void;
  width?: number;
  height?: number;
  className?: string;
}

const STAR_PATH_16 =
  "M8 0.6C8.45 5.7 10.3 7.55 15.4 8C10.3 8.45 8.45 10.3 8 15.4C7.55 10.3 5.7 8.45 0.6 8C5.7 7.55 7.55 5.7 8 0.6Z";

/**
 * Comet whose tail is a set of short dashes of the *same* path, so the trail
 * follows every bend exactly instead of a rigid straight wedge.
 */
export function StarCometTrail({
  d,
  length,
  color,
  begin = 0,
  tailPx = 34,
  durationSec,
}: {
  d: string;
  length: number;
  color: string;
  begin?: number;
  tailPx?: number;
  durationSec?: number;
}) {
  const total = 1000;
  const k = total / Math.max(1, length);
  const dur = durationSec ?? Math.max(2.4, Math.min(5.2, length / 120));
  const maxL = tailPx * k;
  const layers = [
    { px: tailPx, w: 1.1, o: 0.14, c: color },
    { px: tailPx * 0.6, w: 1.5, o: 0.32, c: color },
    { px: tailPx * 0.3, w: 1.9, o: 0.6, c: "#eaf2ff" },
    { px: 2.5, w: 2.8, o: 1, c: "#ffffff" },
  ];
  return (
    <g data-comet="true">
      {layers.map((ly, i) => {
        const L = ly.px * k;
        return (
          <path
            key={i}
            d={d}
            pathLength={total}
            fill="none"
            stroke={ly.c}
            strokeWidth={ly.w}
            strokeOpacity={ly.o}
            strokeLinecap="round"
            strokeDasharray={`${L.toFixed(2)} ${total * 3}`}
            strokeDashoffset={L.toFixed(2)}
          >
            <animate
              attributeName="stroke-dashoffset"
              from={L.toFixed(2)}
              to={(L - total - maxL).toFixed(2)}
              dur={`${dur.toFixed(2)}s`}
              begin={`${begin.toFixed(2)}s`}
              repeatCount="indefinite"
            />
          </path>
        );
      })}
    </g>
  );
}

export function StarNodeEdgeLayer({
  edges,
  appearance: appearanceProp,
  selectedEdgeId,
  onSelectEdge,
  onInsertNode,
  onDisconnect,
  width = 2400,
  height = 1600,
  className,
}: StarNodeEdgeLayerProps) {
  const appearance = useStarNodeAppearance(appearanceProp);
  const { isReduced } = useStarMotion();
  const scale = useContext(StarNodeScaleContext);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [anchorPts, setAnchorPts] = useState<Record<string, StarNodePoint>>({});
  const layerRef = useRef<HTMLDivElement | null>(null);

  const anchorKey = edges.map((e) => `${e.sourceAnchor ?? ""}|${e.targetAnchor ?? ""}`).join(",");

  const measure = useCallback(() => {
    const plane = layerRef.current?.parentElement;
    if (!plane) return;
    const pr = plane.getBoundingClientRect();
    const s = scale || 1;
    const next: Record<string, StarNodePoint> = {};
    for (const e of edges) {
      for (const a of [e.sourceAnchor, e.targetAnchor]) {
        if (!a || next[a]) continue;
        const [nid, pid] = a.split(":");
        const el = plane.querySelector<HTMLElement>(`[data-node-id="${nid}"] [data-port-id="${pid}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        next[a] = { x: (r.left + r.width / 2 - pr.left) / s, y: (r.top + r.height / 2 - pr.top) / s };
      }
    }
    setAnchorPts((prev) => {
      const keys = Object.keys(next);
      const same =
        keys.length === Object.keys(prev).length &&
        keys.every((k) => prev[k] && Math.abs(prev[k].x - next[k].x) < 0.5 && Math.abs(prev[k].y - next[k].y) < 0.5);
      return same ? prev : next;
    });
  }, [edges, scale]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const plane = layerRef.current?.parentElement;
    if (!plane || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    plane.querySelectorAll(".star-node-card").forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [measure, anchorKey]);

  const computed = useMemo(
    () =>
      edges.flatMap((edge) => {
        const src = (edge.sourceAnchor && anchorPts[edge.sourceAnchor]) || edge.source;
        const tgt = (edge.targetAnchor && anchorPts[edge.targetAnchor]) || edge.target;
        if (!src || !tgt) return [];
        return [
          {
            edge,
            src,
            tgt,
            path: computeStarEdgePath(src, tgt, edge.kind ?? "bezier", edge.routeY),
            color: getStarNodeToneColor(edge.tone ?? "info"),
          },
        ];
      }),
    [anchorPts, edges],
  );

  return (
    <div
      ref={layerRef}
      data-star-edge-layer="true"
      data-node-appearance={appearance}
      className={cn("pointer-events-none absolute inset-0 overflow-visible", className)}
    >
      <svg
        aria-hidden="true"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="pointer-events-none absolute top-0 left-0 overflow-visible"
      >

        {computed.map(({ edge, src, tgt, path, color }, idx) => {
          const isSelected = Boolean(edge.selected || selectedEdgeId === edge.id);
          const emphasized = isSelected || hoveredId === edge.id;
          return (
            <g
              key={edge.id}
              data-edge-id={edge.id}
              data-edge-active={edge.active ? "true" : "false"}
              className="pointer-events-auto cursor-pointer"
              onMouseEnter={() => setHoveredId(edge.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === edge.id ? null : prev))}
              onPointerDown={stopNodePointer}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEdge?.(edge.id);
              }}
            >
              <path d={path.d} fill="none" stroke="transparent" strokeWidth={14} />
              {/* soft starlight halo */}
              <path d={path.d} fill="none" stroke={color} strokeWidth={emphasized ? 6 : 4} strokeOpacity={emphasized ? 0.16 : 0.07} strokeLinecap="round" />
              {/* constellation line */}
              <path
                d={path.d}
                fill="none"
                stroke={isSelected ? "#fff3d6" : color}
                strokeWidth={emphasized ? 1.4 : 1}
                strokeOpacity={emphasized ? 0.95 : 0.6}
                strokeLinecap="round"
                strokeDasharray={edge.dashed ? "3 5" : undefined}
              />
              {/* endpoint stars */}
              <circle cx={src.x} cy={src.y} r={1.6} fill="#ffffff" opacity={0.85} />
              <circle cx={tgt.x} cy={tgt.y} r={1.6} fill="#ffffff" opacity={0.85} />
              {edge.showMidDot ? (
                <path
                  d={STAR_PATH_16}
                  transform={`translate(${path.midX - 4.5} ${path.midY - 4.5}) scale(0.5625)`}
                  fill={color}
                  opacity={0.9}
                />
              ) : null}
              {/* travelling comet — tail is drawn from the wire itself so it bends with it */}
              {edge.active && !isReduced ? (
                <StarCometTrail d={path.d} length={path.length} color={color} begin={idx * 0.45} />
              ) : null}
            </g>
          );
        })}
      </svg>

      {computed.map(({ edge, path }) => {
        const isSelected = Boolean(edge.selected || selectedEdgeId === edge.id);
        const showActions = (isSelected || hoveredId === edge.id) && Boolean(onInsertNode || onDisconnect);
        if (!showActions) return null;
        return (
          <div
            key={`mid-${edge.id}`}
            data-star-no-pan="true"
            onMouseEnter={() => setHoveredId(edge.id)}
            onMouseLeave={() => setHoveredId((prev) => (prev === edge.id ? null : prev))}
            onPointerDown={stopNodePointer}
            style={{ left: path.midX, top: path.midY }}
            className="pointer-events-auto absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center"
          >
            <div className="star-node-toolbar flex items-center gap-0.5 rounded-full px-1 py-0.5">
              {onInsertNode ? (
                <button
                  type="button"
                  aria-label={`在连线 ${edge.id} 插入节点`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onInsertNode(edge.id);
                  }}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--star-node-ink)] transition-colors hover:bg-[rgba(255,208,138,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {onDisconnect ? (
                <button
                  type="button"
                  aria-label={`断开连线 ${edge.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDisconnect(edge.id);
                  }}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--star-node-ink-muted)] transition-colors hover:text-[var(--star-node-c-danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                           Night-sky backdrop                               */
/* -------------------------------------------------------------------------- */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SkyStar {
  x: number;
  y: number;
  r: number;
  o: number;
  tint: string;
  twinkle: boolean;
  delay: number;
  spikes: boolean;
}

const SKY_STARS: SkyStar[] = (() => {
  const rnd = mulberry32(20261224);
  return Array.from({ length: 170 }, (_, i) => {
    const m = rnd();
    const x = rnd() * 1000;
    const y = rnd() * 600;
    const t = rnd();
    const bright = m > 0.975;
    const mid = m > 0.86;
    return {
      x,
      y,
      r: bright ? 1.5 : mid ? 0.95 : 0.5,
      o: bright ? 0.95 : mid ? 0.7 : 0.28 + rnd() * 0.3,
      tint: t < 0.1 ? "#ffd9a8" : t < 0.2 ? "#b9d0ff" : "#ffffff",
      twinkle: mid && i % 3 === 0,
      delay: Math.round(rnd() * 40) / 10,
      spikes: bright,
    };
  });
})();

const WARP_LINES = Array.from({ length: 56 }, (_, i) => {
  const a = (i / 56) * Math.PI * 2 + ((i * 37) % 11) * 0.01;
  const r1 = 90 + ((i * 53) % 120);
  const r2 = r1 + 60 + ((i * 29) % 140);
  return { x1: Math.cos(a) * r1, y1: Math.sin(a) * r1 * 0.6, x2: Math.cos(a) * r2, y2: Math.sin(a) * r2 * 0.6 };
});

/** One-shot warp-drive (曲率驱动) radial tapered star streaks in deep space. */
function WarpStreaks() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      data-cosmos="warp"
      viewBox="-500 -300 1000 600"
      preserveAspectRatio="xMidYMid slice"
      className="star-cosmos-warp pointer-events-none absolute inset-0 z-0 h-full w-full"
    >
      <defs>
        <radialGradient id={`warp-fade-${uid}`} cx="0" cy="0" r="460" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="28%" stopColor="#9ec2ff" stopOpacity="0.18" />
          <stop offset="72%" stopColor="#e8f1ff" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#ffd08a" stopOpacity="0.92" />
        </radialGradient>
      </defs>
      {WARP_LINES.map((l, i) => (
        <line
          key={i}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke={`url(#warp-fade-${uid})`}
          strokeWidth={i % 4 === 0 ? "1.4" : "0.9"}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

function SkyBackdrop({ offsetX, offsetY }: { offsetX: number; offsetY: number }) {
  const { isReduced } = useStarMotion();
  const uid = useId().replace(/:/g, "");
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-[6%]"
      style={{ transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` }}
    >
      <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <filter id={`sky-blur-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="34" />
          </filter>
        </defs>
        {/* Milky Way band & faint nebulae */}
        <g filter={`url(#sky-blur-${uid})`}>
          <ellipse cx="520" cy="300" rx="620" ry="70" transform="rotate(-17 520 300)" fill="#7d8fd8" opacity="0.09" />
          <ellipse cx="560" cy="285" rx="300" ry="34" transform="rotate(-17 560 285)" fill="#e9d6b8" opacity="0.06" />
          <ellipse cx="150" cy="90" rx="160" ry="90" fill="#c2507a" opacity="0.05" />
          <ellipse cx="880" cy="520" rx="190" ry="110" fill="#6b5cf0" opacity="0.07" />
        </g>
        {/* Celestial graticule */}
        <g fill="none" stroke="#9fb2ff" strokeOpacity="0.055" strokeWidth="0.8">
          <path d="M -40 520 Q 500 300 1040 520" />
          <path d="M -40 150 Q 500 -40 1040 150" strokeDasharray="2 6" />
          <path d="M 330 -20 Q 300 300 330 620" strokeDasharray="2 6" />
          <path d="M 700 -20 Q 730 300 700 620" />
        </g>
        {/* Stars */}
        {SKY_STARS.map((s, i) => (
          <g key={i} opacity={s.o}>
            <circle
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={s.tint}
              className={s.twinkle && !isReduced ? "star-node-running-pulse" : undefined}
              style={
                s.twinkle
                  ? { animationDelay: `${s.delay}s`, transformBox: "fill-box", transformOrigin: "center" }
                  : undefined
              }
            />
            {s.spikes ? (
              <g stroke={s.tint} strokeWidth="0.5" opacity="0.55">
                <line x1={s.x - 6} y1={s.y} x2={s.x + 6} y2={s.y} />
                <line x1={s.x} y1={s.y - 6} x2={s.x} y2={s.y + 6} />
              </g>
            ) : null}
          </g>
        ))}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                         Minimal Floating HUD Primitives                    */
/* -------------------------------------------------------------------------- */

export interface StarNodeHudPillProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: StarNodeTone;
  dot?: boolean;
}

export function StarNodeHudPill({
  tone = "info",
  dot = false,
  className,
  children,
  ...rest
}: StarNodeHudPillProps) {
  const toneColor = getStarNodeToneColor(tone);
  return (
    <div
      data-star-no-pan="true"
      onPointerDown={stopNodePointer}
      className={cn(
        "star-node-toolbar inline-flex items-center gap-1.5 rounded-[var(--star-radius-sm)] px-2.5 py-1 font-star-mono text-[11px] text-[var(--star-node-ink-muted)]",
        className,
      )}
      {...rest}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: toneColor }}
        />
      ) : null}
      {children}
    </div>
  );
}

export interface StarNodeZoomControlsProps {
  onFit?: () => void;
  onToggleOutline?: () => void;
  outlineOpen?: boolean;
  showOutlineToggle?: boolean;
  className?: string;
}

export function StarNodeZoomControls({
  onFit,
  onToggleOutline,
  outlineOpen = false,
  showOutlineToggle = false,
  className,
}: StarNodeZoomControlsProps) {
  const ctx = useStarNodeCanvas();
  const scalePct = Math.round((ctx?.viewport.scale ?? 1) * 100);

  return (
    <div
      data-star-no-pan="true"
      onPointerDown={stopNodePointer}
      role="group"
      aria-label="画布缩放控制"
      className={cn(
        "star-node-toolbar inline-flex items-center gap-0.5 rounded-[var(--star-radius-sm)] px-1 py-0.5",
        className,
      )}
    >
      <button
        type="button"
        aria-label="缩小画布"
        onClick={() => ctx?.zoomOut()}
        className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--star-radius-xs)] text-[var(--star-node-ink-muted)] transition-colors hover:bg-[rgba(160,180,255,0.08)] hover:text-[var(--star-node-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
      >
        <Minus className="h-3 w-3" aria-hidden="true" />
      </button>
      <span
        aria-live="polite"
        className="min-w-[40px] text-center font-star-mono text-[10.5px] text-[var(--star-node-ink-muted)]"
      >
        {scalePct}%
      </span>
      <button
        type="button"
        aria-label="放大画布"
        onClick={() => ctx?.zoomIn()}
        className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--star-radius-xs)] text-[var(--star-node-ink-muted)] transition-colors hover:bg-[rgba(160,180,255,0.08)] hover:text-[var(--star-node-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
      >
        <Plus className="h-3 w-3" aria-hidden="true" />
      </button>
      <span aria-hidden="true" className="mx-0.5 h-3 w-px bg-[var(--star-node-line-strong)]" />
      <button
        type="button"
        aria-label="适应画布"
        title="适应画布"
        onClick={() => (onFit ? onFit() : ctx?.resetView())}
        className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--star-radius-xs)] text-[var(--star-node-ink-muted)] transition-colors hover:bg-[rgba(160,180,255,0.08)] hover:text-[var(--star-node-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
      >
        <Maximize2 className="h-3 w-3" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="重置视角"
        title="重置视角"
        onClick={() => ctx?.resetView()}
        className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--star-radius-xs)] text-[var(--star-node-ink-muted)] transition-colors hover:bg-[rgba(160,180,255,0.08)] hover:text-[var(--star-node-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]"
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
      </button>
      {showOutlineToggle && onToggleOutline ? (
        <>
          <span aria-hidden="true" className="mx-0.5 h-3 w-px bg-[var(--star-node-line-strong)]" />
          <button
            type="button"
            aria-label="切换节点大纲"
            aria-pressed={outlineOpen}
            onClick={onToggleOutline}
            className={cn(
              "inline-flex h-6 w-6 items-center justify-center rounded-[var(--star-radius-xs)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]",
              outlineOpen
                ? "bg-[rgba(255,208,138,0.14)] text-[var(--star-node-gold)]"
                : "text-[var(--star-node-ink-muted)] hover:bg-[rgba(160,180,255,0.08)] hover:text-[var(--star-node-ink)]",
            )}
          >
            <ListTree className="h-3 w-3" aria-hidden="true" />
          </button>
        </>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                     StarNodeMinimap (Optional Quiet Radar)                 */
/* -------------------------------------------------------------------------- */

export interface StarNodeMinimapNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone?: StarNodeTone;
  selected?: boolean;
}

export interface StarNodeMinimapProps {
  nodes: StarNodeMinimapNode[];
  width?: number;
  height?: number;
  className?: string;
}

export function StarNodeMinimap({
  nodes,
  width = 148,
  height = 92,
  className,
}: StarNodeMinimapProps) {
  const ctx = useStarNodeCanvas();

  const bounds = useMemo(() => {
    if (nodes.length === 0) {
      return { minX: 0, minY: 0, maxX: 1100, maxY: 560 };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.width);
      maxY = Math.max(maxY, n.y + n.height);
    }
    const pad = 70;
    return {
      minX: minX - pad,
      minY: minY - pad,
      maxX: Math.max(maxX + pad, minX + 420),
      maxY: Math.max(maxY + pad, minY + 260),
    };
  }, [nodes]);

  const worldW = Math.max(1, bounds.maxX - bounds.minX);
  const worldH = Math.max(1, bounds.maxY - bounds.minY);
  const mapScale = Math.min((width - 10) / worldW, (height - 10) / worldH);
  const offsetX = (width - worldW * mapScale) * 0.5;
  const offsetY = (height - worldH * mapScale) * 0.5;

  const toMapX = (wx: number) => offsetX + (wx - bounds.minX) * mapScale;
  const toMapY = (wy: number) => offsetY + (wy - bounds.minY) * mapScale;

  const vp = ctx?.viewport ?? { x: 0, y: 0, scale: 1 };
  const cSize = ctx?.containerSize ?? { width: 1000, height: 540 };
  const vpWorldX = -vp.x / (vp.scale || 1);
  const vpWorldY = -vp.y / (vp.scale || 1);
  const vpWorldW = cSize.width / (vp.scale || 1);
  const vpWorldH = cSize.height / (vp.scale || 1);

  const handleRadarClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!ctx) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const targetWorldX = bounds.minX + (e.clientX - rect.left - offsetX) / mapScale;
    const targetWorldY = bounds.minY + (e.clientY - rect.top - offsetY) / mapScale;
    ctx.panTo(targetWorldX, targetWorldY);
  };

  return (
    <div
      data-star-no-pan="true"
      onPointerDown={stopNodePointer}
      aria-label="画布缩略图"
      className={cn(
        "star-node-toolbar overflow-hidden rounded-[var(--star-radius-sm)] p-1",
        className,
      )}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        onClick={handleRadarClick}
        className="block cursor-crosshair"
        role="img"
        aria-label={`画布缩略图：共 ${nodes.length} 个节点，点击定位视角`}
      >
        {nodes.map((node) => {
          const color = getStarNodeToneColor(node.tone ?? "info");
          return (
            <rect
              key={node.id}
              x={toMapX(node.x)}
              y={toMapY(node.y)}
              width={Math.max(7, node.width * mapScale)}
              height={Math.max(5, node.height * mapScale)}
              rx={2}
              fill={color}
              fillOpacity={node.selected ? 0.45 : 0.22}
              stroke={node.selected ? "var(--star-node-gold)" : color}
              strokeWidth={node.selected ? 1.1 : 0.7}
            />
          );
        })}
        <rect
          x={Math.max(1, toMapX(vpWorldX))}
          y={Math.max(1, toMapY(vpWorldY))}
          width={Math.min(width - 2, Math.max(14, vpWorldW * mapScale))}
          height={Math.min(height - 2, Math.max(10, vpWorldH * mapScale))}
          rx={2}
          fill="transparent"
          stroke="var(--star-node-ink-faint)"
          strokeWidth={0.9}
          strokeDasharray="2 2"
        />
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                  StarNodeCanvas (Quiet Obsidian Dot Grid)                  */
/* -------------------------------------------------------------------------- */

export interface StarNodeCanvasProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  appearance?: StarNodeAppearance;
  viewport?: StarNodeViewport;
  defaultViewport?: StarNodeViewport;
  onViewportChange?: (next: StarNodeViewport) => void;
  minScale?: number;
  maxScale?: number;
  wheelZoomMode?: "ctrl" | "always" | "off";
  height?: number | string;
  edges?: React.ReactNode;
  hudTopLeft?: React.ReactNode;
  hudTopRight?: React.ReactNode;
  hudBottomLeft?: React.ReactNode;
  hudBottomRight?: React.ReactNode;
  showZoomControls?: boolean;
  onFit?: () => void;
  outlineItems?: StarNodeOutlineItem[];
  onSelectOutlineItem?: (id: string) => void;
  surface?: StarSurfaceStyle;
  ariaLabel?: string;
  /** Occasional meteors streaking across the sky. */
  meteors?: boolean;
  /** A distant starship cruising along the top of the sky. */
  starship?: boolean;
  /** 三日凌空 — three suns on the figure-eight orbit (top centre). */
  threeBody?: boolean;
  /** Change this number to trigger a one-shot warp-drive star streak. */
  warpKey?: number;
  children?: React.ReactNode;
}

export const StarNodeCanvas = forwardRef<StarNodeCanvasHandle, StarNodeCanvasProps>(
  function StarNodeCanvas(
    {
      appearance = "observatory",
      viewport: controlledViewport,
      defaultViewport = { x: 0, y: 0, scale: 1 },
      onViewportChange,
      minScale = 0.45,
      maxScale = 2.0,
      wheelZoomMode = "ctrl",
      height = 540,
      edges,
      hudTopLeft,
      hudTopRight,
      hudBottomLeft,
      hudBottomRight,
      showZoomControls = true,
      onFit,
      outlineItems,
      onSelectOutlineItem,
      surface,
      ariaLabel = "星域图像处理节点画布",
      meteors = false,
      starship = false,
      threeBody = false,
      warpKey,
      className,
      style,
      children,
      onKeyDown,
      ...rest
    },
    ref,
  ) {
    const [uncontrolledViewport, setUncontrolledViewport] =
      useState<StarNodeViewport>(defaultViewport);
    const viewport = controlledViewport ?? uncontrolledViewport;
    const viewportRef = useRef(viewport);
    viewportRef.current = viewport;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const [containerSize, setContainerSize] = useState({ width: 1120, height: 540 });
    const [panning, setPanning] = useState(false);
    const [outlineOpen, setOutlineOpen] = useState(false);
    const [warpActive, setWarpActive] = useState(false);
    const warpKeyRef = useRef(warpKey);

    useEffect(() => {
      if (warpKey === undefined || warpKey === warpKeyRef.current) return;
      warpKeyRef.current = warpKey;
      setWarpActive(true);
      const t = window.setTimeout(() => setWarpActive(false), 950);
      return () => window.clearTimeout(t);
    }, [warpKey]);

    const panRef = useRef<{
      pointerId: number;
      startX: number;
      startY: number;
      originX: number;
      originY: number;
    } | null>(null);

    const commitViewport = useCallback(
      (next: StarNodeViewport) => {
        const clamped: StarNodeViewport = {
          x: Math.round(next.x),
          y: Math.round(next.y),
          scale: Math.max(minScale, Math.min(maxScale, Number(next.scale.toFixed(3)))),
        };
        if (!controlledViewport) {
          setUncontrolledViewport(clamped);
        }
        onViewportChange?.(clamped);
      },
      [controlledViewport, maxScale, minScale, onViewportChange],
    );

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const update = () => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setContainerSize({ width: rect.width, height: rect.height });
        }
      };
      update();
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    const zoomAroundCenter = useCallback(
      (factor: number) => {
        const cur = viewportRef.current;
        const nextScale = Math.max(minScale, Math.min(maxScale, cur.scale * factor));
        const cx = containerSize.width * 0.5;
        const cy = containerSize.height * 0.5;
        const worldX = (cx - cur.x) / cur.scale;
        const worldY = (cy - cur.y) / cur.scale;
        commitViewport({
          x: cx - worldX * nextScale,
          y: cy - worldY * nextScale,
          scale: nextScale,
        });
      },
      [commitViewport, containerSize.height, containerSize.width, maxScale, minScale],
    );

    const zoomIn = useCallback(() => zoomAroundCenter(1.15), [zoomAroundCenter]);
    const zoomOut = useCallback(() => zoomAroundCenter(1 / 1.15), [zoomAroundCenter]);
    const resetView = useCallback(
      () => commitViewport(defaultViewport),
      [commitViewport, defaultViewport],
    );

    const panTo = useCallback(
      (worldX: number, worldY: number) => {
        const cur = viewportRef.current;
        commitViewport({
          x: containerSize.width * 0.5 - worldX * cur.scale,
          y: containerSize.height * 0.5 - worldY * cur.scale,
          scale: cur.scale,
        });
      },
      [commitViewport, containerSize.height, containerSize.width],
    );

    const fitBounds = useCallback(
      (bounds: StarNodeBounds, padding = 36) => {
        const availW = Math.max(120, containerSize.width - padding * 2);
        const availH = Math.max(120, containerSize.height - padding * 2);
        const rawScale = Math.min(
          availW / Math.max(1, bounds.width),
          availH / Math.max(1, bounds.height),
        );
        const nextScale = Math.max(minScale, Math.min(1.1, Math.min(maxScale, rawScale)));
        const centerX = bounds.x + bounds.width * 0.5;
        const centerY = bounds.y + bounds.height * 0.5;
        commitViewport({
          x: containerSize.width * 0.5 - centerX * nextScale,
          y: containerSize.height * 0.5 - centerY * nextScale,
          scale: nextScale,
        });
      },
      [commitViewport, containerSize.height, containerSize.width, maxScale, minScale],
    );

    useImperativeHandle(
      ref,
      () => ({
        zoomIn,
        zoomOut,
        resetView,
        panTo,
        fitBounds,
        getViewport: () => viewportRef.current,
      }),
      [fitBounds, panTo, resetView, zoomIn, zoomOut],
    );

    const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      if (typeof e.button === "number" && e.button !== 0 && e.button !== 1) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          '[data-star-no-pan="true"], .star-node-card, button, input, textarea, select, a',
        )
      ) {
        return;
      }
      panRef.current = {
        pointerId: e.pointerId,
        startX: Number.isFinite(e.clientX) ? e.clientX : 0,
        startY: Number.isFinite(e.clientY) ? e.clientY : 0,
        originX: viewportRef.current.x,
        originY: viewportRef.current.y,
      };
      setPanning(true);
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // jsdom compatibility
      }
    }, []);

    const handlePointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!panRef.current) return;
        if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
        const dx = e.clientX - panRef.current.startX;
        const dy = e.clientY - panRef.current.startY;
        commitViewport({
          x: panRef.current.originX + dx,
          y: panRef.current.originY + dy,
          scale: viewportRef.current.scale,
        });
      },
      [commitViewport],
    );

    const handlePointerEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      if (!panRef.current) return;
      try {
        e.currentTarget.releasePointerCapture?.(panRef.current.pointerId);
      } catch {
        // ignore
      }
      panRef.current = null;
      setPanning(false);
    }, []);

    const handleWheel = useCallback(
      (e: React.WheelEvent<HTMLDivElement>) => {
        if (wheelZoomMode === "off") return;
        if (wheelZoomMode === "ctrl" && !e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const cur = viewportRef.current;
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        const nextScale = Math.max(minScale, Math.min(maxScale, cur.scale * factor));
        const worldX = (px - cur.x) / cur.scale;
        const worldY = (py - cur.y) / cur.scale;
        commitViewport({
          x: px - worldX * nextScale,
          y: py - worldY * nextScale,
          scale: nextScale,
        });
      },
      [commitViewport, maxScale, minScale, wheelZoomMode],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
          if (e.key === "+" || e.key === "=") {
            e.preventDefault();
            zoomIn();
          } else if (e.key === "-") {
            e.preventDefault();
            zoomOut();
          } else if (e.key === "0") {
            e.preventDefault();
            if (onFit) onFit();
            else resetView();
          }
        }
        onKeyDown?.(e);
      },
      [onFit, onKeyDown, resetView, zoomIn, zoomOut],
    );

    const ctxValue = useMemo<StarNodeCanvasContextValue>(
      () => ({
        viewport,
        setViewport: commitViewport,
        appearance,
        minScale,
        maxScale,
        zoomIn,
        zoomOut,
        resetView,
        fitBounds,
        panTo,
        containerSize,
      }),
      [
        appearance,
        commitViewport,
        containerSize,
        fitBounds,
        maxScale,
        minScale,
        panTo,
        resetView,
        viewport,
        zoomIn,
        zoomOut,
      ],
    );

        
    return (
      <StarNodeAppearanceContext.Provider value={appearance}>
        <StarNodeScaleContext.Provider value={viewport.scale}>
          <StarNodeCanvasContext.Provider value={ctxValue}>
            <div
              ref={containerRef}
              role="region"
              tabIndex={0}
              aria-label={ariaLabel}
              data-star-node-canvas="true"
              data-node-appearance={appearance}
              data-surface={surface}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onWheel={handleWheel}
              onKeyDown={handleKeyDown}
              style={{
                height,
                background:
                  "radial-gradient(120% 90% at 28% 18%, #0c1228 0%, #060914 48%, #020308 100%)",
                ...style,
              }}
              className={cn(
                "relative w-full overflow-hidden rounded-[var(--star-radius-xl)] border border-[var(--star-node-line)] select-none",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-node-gold)]",
                panning ? "cursor-grabbing" : "cursor-grab",
                className,
              )}
              {...rest}
            >
              {/* Night sky with gentle parallax */}
              <SkyBackdrop offsetX={viewport.x * 0.04} offsetY={viewport.y * 0.04} />
              {meteors ? <StarMeteorLayer /> : null}
              {starship ? <StarStarshipLayer /> : null}
              {threeBody ? (
                <StarThreeBodyGlyph className="absolute top-2.5 left-1/2 z-[1] -translate-x-1/2" />
              ) : null}
              {warpActive ? <WarpStreaks /> : null}

              {/* Transformed World Plane */}
              <div
                data-star-canvas-plane="true"
                style={{
                  transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.scale})`,
                  transformOrigin: "0 0",
                }}
                className="absolute inset-0 z-10 will-change-transform"
              >
                {edges}
                {children}
              </div>

              {hudTopLeft ? (
                <div
                  data-star-no-pan="true"
                  className="pointer-events-auto absolute top-3 left-3 z-30 flex items-center gap-2"
                >
                  {hudTopLeft}
                </div>
              ) : null}

              {hudTopRight ? (
                <div
                  data-star-no-pan="true"
                  className="pointer-events-auto absolute top-3 right-3 z-30 flex items-center gap-2"
                >
                  {hudTopRight}
                </div>
              ) : null}

              {hudBottomLeft || showZoomControls ? (
                <div
                  data-star-no-pan="true"
                  className="pointer-events-auto absolute bottom-3 left-3 z-30 flex items-center gap-2"
                >
                  {hudBottomLeft ?? (
                    <StarNodeZoomControls
                      onFit={onFit}
                      showOutlineToggle={Boolean(outlineItems && outlineItems.length > 0)}
                      outlineOpen={outlineOpen}
                      onToggleOutline={() => setOutlineOpen((prev) => !prev)}
                    />
                  )}
                </div>
              ) : null}

              {hudBottomRight ? (
                <div
                  data-star-no-pan="true"
                  className="pointer-events-auto absolute right-3 bottom-3 z-30"
                >
                  {hudBottomRight}
                </div>
              ) : null}

              {/* Accessible Keyboard Outline Drawer */}
              {outlineOpen && outlineItems && outlineItems.length > 0 ? (
                <aside
                  data-star-no-pan="true"
                  aria-label="画布节点大纲"
                  onPointerDown={stopNodePointer}
                  className="star-node-toolbar absolute bottom-12 left-3 z-40 w-52 rounded-[var(--star-radius-sm)] p-1.5"
                >
                  <div className="mb-1 flex items-center justify-between px-1.5">
                    <span className="font-star-mono text-[10px] text-[var(--star-node-ink-faint)]">
                      节点大纲 · {outlineItems.length}
                    </span>
                    <button
                      type="button"
                      aria-label="关闭节点大纲"
                      onClick={() => setOutlineOpen(false)}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-[var(--star-radius-xs)] text-[var(--star-node-ink-muted)] hover:text-[var(--star-node-ink)]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <ul className="flex max-h-44 flex-col gap-0.5 overflow-y-auto">
                    {outlineItems.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            panTo(item.x + 125, item.y + 70);
                            onSelectOutlineItem?.(item.id);
                          }}
                          className="flex w-full items-center gap-2 rounded-[var(--star-radius-xs)] px-2 py-1 text-left text-[11.5px] text-[var(--star-node-ink-muted)] transition-colors hover:bg-[rgba(160,180,255,0.08)] hover:text-[var(--star-node-ink)]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: getStarNodeToneColor(item.tone ?? "info") }}
                          />
                          <span className="truncate text-[var(--star-node-ink)]">{item.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </aside>
              ) : null}
            </div>
          </StarNodeCanvasContext.Provider>
        </StarNodeScaleContext.Provider>
      </StarNodeAppearanceContext.Provider>
    );
  },
);
