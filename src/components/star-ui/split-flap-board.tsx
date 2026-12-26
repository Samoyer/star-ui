import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export interface SplitFlapBoardProps {
  value: string | string[];
  length?: number;
  charset?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
  surface?: StarSurfaceStyle;
  className?: string;
}

const DEFAULT_CHARSET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-./";

const SIZE_CLASSES: Record<
  NonNullable<SplitFlapBoardProps["size"]>,
  {
    cell: string;
    glyph: string;
    gap: string;
    rowGap: string;
    notch: string;
  }
> = {
  sm: {
    cell: "h-8 w-6 rounded-[calc(var(--star-radius-control)-3px)]",
    glyph: "text-sm",
    gap: "gap-1",
    rowGap: "gap-1.5",
    notch: "h-1.5 w-[2px]",
  },
  md: {
    cell: "h-11 w-8 rounded-[calc(var(--star-radius-control)-2px)]",
    glyph: "text-xl",
    gap: "gap-1.5",
    rowGap: "gap-2",
    notch: "h-2 w-[2px]",
  },
  lg: {
    cell: "h-14 w-10 rounded-[var(--star-radius-control)]",
    glyph: "text-2xl",
    gap: "gap-1.5",
    rowGap: "gap-2.5",
    notch: "h-2.5 w-[3px]",
  },
};

function normalizeChar(raw: string, charset: string): string {
  if (!raw) return " ";
  if (charset.includes(raw)) return raw;
  const upper = raw.toUpperCase();
  if (charset.includes(upper)) return upper;
  return raw;
}

function buildRows(value: string | string[], length: number | undefined, charset: string): string[][] {
  const rawRows = Array.isArray(value) ? value : [value];
  const resolvedLength =
    length !== undefined
      ? Math.max(0, Math.floor(length))
      : rawRows.reduce((max, row) => Math.max(max, row.length), 0);

  if (resolvedLength === 0) {
    return rawRows.map(() => []);
  }

  return rawRows.map((row) => {
    const padded = row.slice(0, resolvedLength).padEnd(resolvedLength, " ");
    return Array.from(padded, (ch) => normalizeChar(ch, charset));
  });
}

function buildSequence(fromChar: string, toChar: string, charset: string, maxSteps: number): string[] {
  if (fromChar === toChar) return [];
  const fromIdx = charset.indexOf(fromChar);
  const toIdx = charset.indexOf(toChar);
  if (fromIdx === -1 || toIdx === -1 || charset.length < 2) {
    return [toChar];
  }

  const dist = (toIdx - fromIdx + charset.length) % charset.length;
  if (dist === 0) return [];
  if (dist <= maxSteps) {
    const seq: string[] = [];
    for (let i = 1; i <= dist; i += 1) {
      seq.push(charset[(fromIdx + i) % charset.length]);
    }
    return seq;
  }

  const seq: string[] = [];
  const stride = Math.max(1, Math.floor(dist / maxSteps));
  for (let i = 1; i < maxSteps; i += 1) {
    seq.push(charset[(fromIdx + i * stride) % charset.length]);
  }
  seq.push(toChar);
  return seq;
}

interface FlapCellProps {
  char: string;
  charset: string;
  size: NonNullable<SplitFlapBoardProps["size"]>;
  isReduced: boolean;
  isVivid: boolean;
  staggerMs: number;
}

interface FlapState {
  current: string;
  prev: string;
  flipId: number;
  flipping: boolean;
  durationMs: number;
}

function FlapCell({ char, charset, size, isReduced, isVivid, staggerMs }: FlapCellProps) {
  const [state, setState] = useState<FlapState>(() => ({
    current: char,
    prev: char,
    flipId: 0,
    flipping: false,
    durationMs: 280,
  }));

  const currentRef = useRef(char);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const clearTimers = () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };

    clearTimers();

    if (isReduced) {
      currentRef.current = char;
      setState({
        current: char,
        prev: char,
        flipId: 0,
        flipping: false,
        durationMs: 0,
      });
      return clearTimers;
    }

    const startChar = currentRef.current;
    if (startChar === char) {
      return clearTimers;
    }

    const maxSteps = isVivid ? 5 : 3;
    const sequence = buildSequence(startChar, char, charset, maxSteps);
    if (sequence.length === 0) {
      return clearTimers;
    }

    const runStep = (stepIndex: number) => {
      const nextChar = sequence[stepIndex];
      const isLast = stepIndex === sequence.length - 1;
      const stepDuration = isLast ? (isVivid ? 260 : 280) : isVivid ? 115 : 130;
      const prevChar = currentRef.current;
      currentRef.current = nextChar;

      setState((old) => ({
        current: nextChar,
        prev: prevChar,
        flipId: old.flipId + 1,
        flipping: true,
        durationMs: stepDuration,
      }));

      if (!isLast) {
        const nextTimer = window.setTimeout(() => runStep(stepIndex + 1), stepDuration);
        timersRef.current.push(nextTimer);
      } else {
        const settleTimer = window.setTimeout(() => {
          setState((old) => ({
            ...old,
            prev: old.current,
            flipping: false,
          }));
        }, stepDuration + 40);
        timersRef.current.push(settleTimer);
      }
    };

    const startTimer = window.setTimeout(() => runStep(0), staggerMs);
    timersRef.current.push(startTimer);

    return clearTimers;
  }, [char, charset, isReduced, isVivid, staggerMs]);

  const styles = SIZE_CLASSES[size];
  const displayChar = state.current === " " ? "\u00A0" : state.current;
  const prevDisplayChar = state.prev === " " ? "\u00A0" : state.prev;
  const halfDuration = Math.max(40, Math.round(state.durationMs * 0.5));
  const bottomDelay = Math.max(20, Math.round(state.durationMs * 0.45));

  return (
    <div
      className={cn(
        "relative select-none overflow-hidden border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_94%,black_6%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_10px_-6px_rgba(0,0,0,0.85)]",
        "font-star-mono text-[var(--star-text)] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        styles.cell,
      )}
    >
      {/* Static upper half: target character */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-[color-mix(in_oklab,var(--star-bg-elevated)_90%,var(--star-text)_6%)] forced-colors:bg-[Canvas]">
        <span
          className={cn(
            "absolute inset-x-0 top-0 flex h-[200%] items-center justify-center font-semibold leading-none tracking-tight",
            styles.glyph,
          )}
        >
          {displayChar}
        </span>
      </div>

      {/* Static lower half: previous character while flipping, then target */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-[color-mix(in_oklab,var(--star-bg-elevated)_94%,black_6%)] forced-colors:bg-[Canvas]">
        <span
          className={cn(
            "absolute inset-x-0 bottom-0 flex h-[200%] items-center justify-center font-semibold leading-none tracking-tight",
            styles.glyph,
          )}
        >
          {state.flipping && !isReduced ? prevDisplayChar : displayChar}
        </span>
      </div>

      {/* Animated upper flap folding down */}
      {state.flipping && !isReduced && (
        <div
          key={`top-${state.flipId}`}
          data-half="top"
          style={
            {
              "--star-flap-duration": `${halfDuration}ms`,
            } as React.CSSProperties
          }
          className="star-flap-flip-top pointer-events-none absolute inset-x-0 top-0 z-20 h-1/2 overflow-hidden border-b border-[color-mix(in_oklab,var(--star-bg)_72%,transparent)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_88%,var(--star-text)_8%)]"
        >
          <span
            className={cn(
              "absolute inset-x-0 top-0 flex h-[200%] items-center justify-center font-semibold leading-none tracking-tight",
              styles.glyph,
            )}
          >
            {prevDisplayChar}
          </span>
        </div>
      )}

      {/* Animated lower flap unfolding down */}
      {state.flipping && !isReduced && (
        <div
          key={`bottom-${state.flipId}`}
          data-half="bottom"
          style={
            {
              "--star-flap-duration": `${halfDuration}ms`,
              animationDelay: `${bottomDelay}ms`,
              animationFillMode: "both",
            } as React.CSSProperties
          }
          className="star-flap-flip-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1/2 overflow-hidden border-t border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_94%,black_6%)]"
        >
          <span
            className={cn(
              "absolute inset-x-0 bottom-0 flex h-[200%] items-center justify-center font-semibold leading-none tracking-tight",
              styles.glyph,
            )}
          >
            {displayChar}
          </span>
        </div>
      )}

      {/* Mechanical center split seam and hinge notches */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 h-px -translate-y-1/2 bg-[color-mix(in_oklab,var(--star-bg)_85%,var(--star-border-strong))] shadow-[0_1px_0_var(--star-hairline)]" />
      <div
        className={cn(
          "pointer-events-none absolute left-0 top-1/2 z-30 -translate-y-1/2 rounded-r-[1px] bg-[var(--star-border-strong)]",
          styles.notch,
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute right-0 top-1/2 z-30 -translate-y-1/2 rounded-l-[1px] bg-[var(--star-border-strong)]",
          styles.notch,
        )}
      />
    </div>
  );
}

export function SplitFlapBoard({
  value,
  length,
  charset = DEFAULT_CHARSET,
  size = "md",
  label,
  surface,
  className,
}: SplitFlapBoardProps) {
  const { isReduced, isVivid } = useStarMotion();
  const safeCharset = charset.length > 0 ? charset : DEFAULT_CHARSET;

  const rows = useMemo(
    () => buildRows(value, length, safeCharset),
    [value, length, safeCharset],
  );

  const readableText = useMemo(() => {
    const rawList = Array.isArray(value) ? value : [value];
    return rawList.map((row) => row.trim()).filter(Boolean).join(" / ") || "Empty";
  }, [value]);

  const ariaLabel = label ? `${label}: ${readableText}` : readableText;
  const styles = SIZE_CLASSES[size];

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      data-surface={surface}
      className={cn(
        "star-surface-panel inline-flex flex-col rounded-[var(--star-radius)] p-3",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {label && (
        <div
          aria-hidden="true"
          className="mb-2 flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--star-text-faint)]"
        >
          <span>{label}</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--star-accent)] shadow-[0_0_8px_var(--star-accent)]" />
        </div>
      )}

      <div aria-hidden="true" className={cn("flex flex-col", styles.rowGap)}>
        {rows.map((cells, rowIdx) => (
          <div key={rowIdx} className={cn("flex items-center", styles.gap)}>
            {cells.map((ch, colIdx) => (
              <FlapCell
                key={colIdx}
                char={ch}
                charset={safeCharset}
                size={size}
                isReduced={isReduced}
                isVivid={isVivid}
                staggerMs={Math.min(colIdx * (isVivid ? 26 : 18), 220)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
