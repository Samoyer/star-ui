import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useStarMotion, useStarTheme, type StarTheme } from "./star-provider";

export interface OrreryTask {
  id: string;
  name: string;
  cadence: string;
  periodSec: number;
  phaseDeg?: number;
  nextRun?: string;
  tone?: "accent" | "emerald" | "amber" | "violet";
}

export interface OrreryScheduleProps {
  tasks?: OrreryTask[];
  speed?: number;
  showConjunctions?: boolean;
  interactive?: boolean;
  onSelectTask?: (task: OrreryTask) => void;
  showHeader?: boolean;
  className?: string;
}

const DEFAULT_TASKS: OrreryTask[] = [
  { id: "ephemeris", name: "星历表同步", cadence: "每 15 分钟", periodSec: 9, phaseDeg: 20, nextRun: "04:12 后", tone: "accent" },
  { id: "spectra", name: "光谱校准", cadence: "每小时", periodSec: 15, phaseDeg: 145, nextRun: "36 分钟后", tone: "emerald" },
  { id: "archive", name: "遥测冷备归档", cadence: "每日 02:00", periodSec: 23, phaseDeg: 25, nextRun: "14 小时后", tone: "amber" },
  { id: "survey", name: "深空巡天周报", cadence: "每周日", periodSec: 34, phaseDeg: 215, nextRun: "3 天后", tone: "violet" },
  { id: "catalog", name: "星表版本发布", cadence: "每月 1 日", periodSec: 46, phaseDeg: 310, nextRun: "8 天后", tone: "accent" },
];

const TONE_HEX: Record<NonNullable<OrreryTask["tone"]>, string> = {
  accent: "var(--star-accent)",
  emerald: "#34d399",
  amber: "#fbbf24",
  violet: "#c084fc",
};

const CORE_COLORS: Record<StarTheme, string> = {
  "deep-space": "#dbe7ff",
  observatory: "#fff2cf",
  nebula: "#f0abfc",
  orbital: "#bae6fd",
};

function angleDiffDeg(a: number, b: number) {
  let d = ((a - b) % 360 + 540) % 360 - 180;
  d = Math.abs(d);
  return Math.min(d, Math.abs(180 - d));
}

export function OrrerySchedule({
  tasks = DEFAULT_TASKS,
  speed = 1,
  showConjunctions = true,
  interactive = true,
  onSelectTask,
  showHeader = true,
  className,
}: OrreryScheduleProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const planetRefs = useRef<Array<SVGGElement | null>>([]);
  const beamRef = useRef<SVGLineElement | null>(null);
  const anglesRef = useRef<number[]>(tasks.map((t, i) => t.phaseDeg ?? i * 68));
  const taskIdsRef = useRef<string[]>(tasks.map((t) => t.id));
  const pausedRef = useRef(false);
  const speedRef = useRef(speed);
  const conjRef = useRef(showConjunctions);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(tasks[0]?.id ?? "");
  const [conjunctionText, setConjunctionText] = useState<string | null>(null);

  const { theme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const isReduced = motionLevel === "reduced";
  const activeId = hoveredId ?? selectedId;

  const radii = useMemo(
    () => tasks.map((_, i) => 38 + i * (68 / Math.max(1, tasks.length - 1))),
    [tasks],
  );

  useEffect(() => {
    const prevAngles = anglesRef.current;
    const prevIds = taskIdsRef.current;
    const prevById = new Map<string, number>();
    for (let i = 0; i < prevIds.length; i++) {
      const a = prevAngles[i];
      if (typeof a === "number" && Number.isFinite(a)) {
        prevById.set(prevIds[i], a);
      }
    }
    anglesRef.current = tasks.map((t, i) => {
      const existing = prevById.get(t.id);
      if (existing !== undefined) return existing;
      return t.phaseDeg ?? i * 68;
    });
    taskIdsRef.current = tasks.map((t) => t.id);
    if (planetRefs.current.length > tasks.length) {
      planetRefs.current.length = tasks.length;
    }
  }, [tasks]);

  useEffect(() => {
    speedRef.current = speed;
    conjRef.current = showConjunctions;
  }, [speed, showConjunctions]);

  useEffect(() => {
    pausedRef.current = Boolean(hoveredId && interactive);
  }, [hoveredId, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let visible = true;
    let rafId = 0;
    let lastNow = performance.now();
    let lastLabelSync = 0;

    const applyPositions = (now: number) => {
      const cx = 128;
      const cy = 128;
      const angles = anglesRef.current;

      for (let i = 0; i < tasks.length; i++) {
        const g = planetRefs.current[i];
        if (!g) continue;
        const angle = angles[i] ?? tasks[i].phaseDeg ?? i * 68;
        const rad = (angle * Math.PI) / 180;
        const x = cx + Math.cos(rad) * radii[i];
        const y = cy + Math.sin(rad) * radii[i];
        g.setAttribute("transform", `translate(${x.toFixed(2)}, ${y.toFixed(2)})`);
      }

      // Syzygy / Conjunction detection (±10 deg alignment)
      let found: { i: number; j: number; label: string } | null = null;
      if (conjRef.current) {
        outer: for (let i = 0; i < tasks.length; i++) {
          const ai = angles[i] ?? tasks[i].phaseDeg ?? i * 68;
          for (let j = i + 1; j < tasks.length; j++) {
            const aj = angles[j] ?? tasks[j].phaseDeg ?? j * 68;
            const sep = angleDiffDeg(ai, aj);
            if (sep <= 10) {
              const rawSep = Math.abs(((ai - aj) % 360 + 540) % 360 - 180);
              const kind = rawSep > 90 ? "冲日共振" : "合相共振";
              found = { i, j, label: `${tasks[i].name} × ${tasks[j].name} · ${kind}` };
              break outer;
            }
          }
        }
      }

      if (beamRef.current) {
        if (found) {
          const ri = ((angles[found.i] ?? tasks[found.i].phaseDeg ?? found.i * 68) * Math.PI) / 180;
          const rj = ((angles[found.j] ?? tasks[found.j].phaseDeg ?? found.j * 68) * Math.PI) / 180;
          beamRef.current.setAttribute("x1", (cx + Math.cos(ri) * radii[found.i]).toFixed(1));
          beamRef.current.setAttribute("y1", (cy + Math.sin(ri) * radii[found.i]).toFixed(1));
          beamRef.current.setAttribute("x2", (cx + Math.cos(rj) * radii[found.j]).toFixed(1));
          beamRef.current.setAttribute("y2", (cy + Math.sin(rj) * radii[found.j]).toFixed(1));
          beamRef.current.setAttribute("opacity", "0.78");
        } else {
          beamRef.current.setAttribute("opacity", "0");
        }
      }

      // Throttle React text update (~3Hz) to keep SVG animation zero-jank
      if (now - lastLabelSync > 320) {
        lastLabelSync = now;
        setConjunctionText(found ? found.label : null);
      }
    };

    applyPositions(performance.now());

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) * 0.001);
      lastNow = now;
      if (!isReduced) {
        const factor = pausedRef.current ? 0.12 : speedRef.current;
        for (let i = 0; i < tasks.length; i++) {
          const omega = 360 / Math.max(4, tasks[i].periodSec);
          const current = anglesRef.current[i] ?? tasks[i].phaseDeg ?? i * 68;
          anglesRef.current[i] = (current + omega * dt * factor) % 360;
        }
        applyPositions(now);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (isReduced || document.hidden || !visible || rafId) return;
      lastNow = performance.now();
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
    io?.observe(container);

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
  }, [tasks, radii, isReduced]);

  const coreColor = CORE_COLORS[theme];

  return (
    <div ref={containerRef} className={cn("flex w-full flex-col gap-4", className)}>
      {showHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-star-display text-lg font-medium text-[var(--star-text)]">
              太阳系机械星象仪
            </h3>
            <p className="text-[13px] text-[var(--star-text-muted)]">
              开普勒多轨道周期排期 · 悬停轨道可减速查看详情
            </p>
          </div>
          {conjunctionText ? (
            <span className="rounded-full border border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] px-2.5 py-0.5 text-[12px] text-[var(--star-accent)]">
              {conjunctionText}
            </span>
          ) : (
            <span className="font-star-mono text-[12px] text-[var(--star-text-muted)]">
              {tasks.length} 条周期轨
            </span>
          )}
        </div>
      ) : (
        <div className="flex justify-end font-star-mono text-[12px]">
          {conjunctionText ? (
            <span className="rounded-full border border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] px-2.5 py-0.5 text-[12px] text-[var(--star-accent)]">
              {conjunctionText}
            </span>
          ) : (
            <span className="text-[var(--star-text-muted)]">{tasks.length} 条周期轨</span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        {/* Precision SVG Orrery */}
        <div className="mx-auto w-full max-w-[240px] sm:col-span-6">
          <svg
            viewBox="0 0 256 256"
            className="h-auto w-full"
            role="img"
            aria-label={`太阳系机械星象仪，包含 ${tasks.length} 个周期任务轨道`}
          >
            {/* Outer engraved brass/coordinate ring */}
            <circle cx={128} cy={128} r={116} fill="none" stroke="var(--star-border)" strokeWidth="1" />
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i / 24) * Math.PI * 2;
              const r0 = i % 6 === 0 ? 108 : 112;
              return (
                <line
                  key={i}
                  x1={128 + Math.cos(a) * r0}
                  y1={128 + Math.sin(a) * r0}
                  x2={128 + Math.cos(a) * 116}
                  y2={128 + Math.sin(a) * 116}
                  stroke="var(--star-border-strong)"
                  strokeWidth={i % 6 === 0 ? 1.2 : 0.7}
                  opacity={i % 6 === 0 ? 0.8 : 0.45}
                />
              );
            })}

            {/* Concentric orbital tracks */}
            {tasks.map((task, i) => {
              const isAct = activeId === task.id;
              return (
                <circle
                  key={task.id}
                  cx={128}
                  cy={128}
                  r={radii[i]}
                  fill="none"
                  stroke={isAct ? TONE_HEX[task.tone ?? "accent"] : "var(--star-border)"}
                  strokeWidth={isAct ? 1.6 : 0.9}
                  strokeDasharray={i % 2 === 1 ? "3 4" : undefined}
                  opacity={isAct ? 0.92 : 0.55}
                />
              );
            })}

            {/* Syzygy / Conjunction alignment beam */}
            <line
              ref={beamRef}
              x1={128}
              y1={128}
              x2={128}
              y2={128}
              stroke="var(--star-accent)"
              strokeWidth="1.4"
              strokeDasharray="3 3"
              opacity="0"
            />

            {/* Central star */}
            <circle cx={128} cy={128} r={16} fill={coreColor} opacity="0.16" />
            <circle cx={128} cy={128} r={8} fill={coreColor} />

            {/* Planets */}
            {tasks.map((task, i) => {
              const isAct = activeId === task.id;
              const col = TONE_HEX[task.tone ?? "accent"];
              return (
                <g
                  key={task.id}
                  ref={(el) => {
                    planetRefs.current[i] = el;
                  }}
                  style={{ cursor: interactive ? "pointer" : "default" }}
                  onMouseEnter={() => interactive && setHoveredId(task.id)}
                  onMouseLeave={() => interactive && setHoveredId(null)}
                  onClick={() => {
                    if (!interactive) return;
                    setSelectedId(task.id);
                    onSelectTask?.(task);
                  }}
                >
                  {isAct ? <circle r={10} fill={col} opacity="0.24" /> : null}
                  <circle r={isAct ? 5.6 : 4.2} fill={col} stroke="var(--star-bg)" strokeWidth="1.2" />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Interactive Schedule List */}
        <div className="flex flex-col gap-1.5 sm:col-span-6">
          {tasks.map((task) => {
            const isAct = activeId === task.id;
            const col = TONE_HEX[task.tone ?? "accent"];
            return (
              <button
                key={task.id}
                type="button"
                aria-pressed={selectedId === task.id}
                onMouseEnter={() => interactive && setHoveredId(task.id)}
                onMouseLeave={() => interactive && setHoveredId(null)}
                onFocus={() => interactive && setHoveredId(task.id)}
                onBlur={() => interactive && setHoveredId(null)}
                onClick={() => {
                  setSelectedId(task.id);
                  onSelectTask?.(task);
                }}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 rounded-[var(--star-radius-control)] border px-3 py-2 text-left text-[13px] transition-[border-color,background-color] duration-150",
                  isAct
                    ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_14%,var(--star-surface-elevated))] text-[var(--star-text)]"
                    : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: col, boxShadow: `0 0 8px ${col}` }}
                  />
                  <span className="truncate font-medium text-[var(--star-text)]">{task.name}</span>
                </span>
                <span className="shrink-0 font-star-mono text-[12px] text-[var(--star-text-muted)]">
                  {isAct && task.nextRun ? task.nextRun : task.cadence}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
