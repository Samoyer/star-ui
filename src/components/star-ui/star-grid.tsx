import { type CSSProperties, type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import {
  STAR_BREAKPOINT_ORDER,
  resolveResponsiveValue,
  useStarBreakpoint,
  type ResponsiveValue,
} from "@/lib/star-breakpoints";
import { starSpaceVar, type StarSpaceToken } from "./star-layout-primitives";

export type StarGridMode = "wide" | "narrow" | "condensed";
export type StarGridQueryMode = "viewport" | "container";

export type StarGridGutter =
  | StarSpaceToken
  | [StarSpaceToken, StarSpaceToken]
  | ResponsiveValue<StarSpaceToken | [StarSpaceToken, StarSpaceToken]>;

export interface StarGridProps extends HTMLAttributes<HTMLDivElement> {
  columns?: number;
  autoFitMinWidth?: string;
  gutter?: StarGridGutter;
  mode?: StarGridMode;
  queryMode?: StarGridQueryMode;
  showGuides?: boolean;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "stretch";
}

const DEFAULT_GUTTER_BY_MODE: Record<StarGridMode, StarSpaceToken> = {
  wide: "6",
  narrow: "4",
  condensed: "0",
};

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function normalizeGutterPair(
  value: StarSpaceToken | [StarSpaceToken, StarSpaceToken],
): [StarSpaceToken, StarSpaceToken] {
  return Array.isArray(value) ? value : [value, value];
}

export function StarGrid({
  columns = 24,
  autoFitMinWidth,
  gutter,
  mode = "wide",
  queryMode = "viewport",
  showGuides = false,
  align,
  justify,
  className,
  style,
  children,
  ...rest
}: StarGridProps) {
  const bp = useStarBreakpoint();
  const safeColumns = clampInt(columns, 1, 24);
  const fallbackGutter = DEFAULT_GUTTER_BY_MODE[mode];
  const resolvedGutter = resolveResponsiveValue<
    StarSpaceToken | [StarSpaceToken, StarSpaceToken]
  >(gutter, bp.current, fallbackGutter);
  const [gxToken, gyToken] = normalizeGutterPair(resolvedGutter);

  const gridStyle = {
    "--star-grid-cols": String(safeColumns),
    ...(mode !== "condensed" || gutter !== undefined
      ? {
          "--star-grid-gx": starSpaceVar(gxToken),
          "--star-grid-gy": starSpaceVar(gyToken),
        }
      : null),
    ...(autoFitMinWidth
      ? {
          gridTemplateColumns: `repeat(auto-fit, minmax(${autoFitMinWidth}, 1fr))`,
        }
      : null),
    ...(align !== undefined ? { alignItems: align } : null),
    ...(justify !== undefined ? { justifyItems: justify } : null),
    ...style,
  } as CSSProperties;

  const gridElement = (
    <div
      data-grid-mode={mode}
      data-query-mode={queryMode}
      className={cn("star-grid", showGuides && "relative", className)}
      style={gridStyle}
      {...rest}
    >
      {showGuides ? (
        <div
          aria-hidden="true"
          className="star-grid-guides pointer-events-none absolute inset-0 z-0 forced-colors:hidden"
        >
          {Array.from({ length: safeColumns }, (_, idx) => (
            <div
              key={idx}
              className="h-full border-x"
              style={{
                borderColor: "color-mix(in oklab, var(--star-accent) 16%, transparent)",
                backgroundColor: "color-mix(in oklab, var(--star-accent) 3%, transparent)",
              }}
            />
          ))}
        </div>
      ) : null}
      {children}
    </div>
  );

  if (queryMode === "container") {
    return <div className="star-grid-container">{gridElement}</div>;
  }

  return gridElement;
}

export const StarRow = StarGrid;

export interface StarColProps extends HTMLAttributes<HTMLDivElement> {
  span?: number | ResponsiveValue<number>;
  offset?: number | ResponsiveValue<number>;
  rowSpan?: number;
  subgrid?: boolean | "rows" | "columns" | "both";
}

function getSubgridClass(subgrid: StarColProps["subgrid"]): string | undefined {
  if (!subgrid) return undefined;
  if (subgrid === true || subgrid === "rows") return "star-subgrid-rows";
  if (subgrid === "columns") return "star-subgrid-cols";
  return "star-subgrid-both";
}

export function StarCol({
  span,
  offset,
  rowSpan,
  subgrid,
  className,
  style,
  children,
  ...rest
}: StarColProps) {
  const dataAttrs: Record<string, string> = {};

  if (typeof span === "number") {
    dataAttrs["data-col-xs"] = String(clampInt(span, 1, 24));
  } else if (span && typeof span === "object") {
    for (const bp of STAR_BREAKPOINT_ORDER) {
      const value = span[bp];
      if (typeof value === "number" && Number.isFinite(value)) {
        dataAttrs[`data-col-${bp}`] = String(clampInt(value, 1, 24));
      }
    }
  }

  if (typeof offset === "number") {
    dataAttrs["data-offset-xs"] = String(clampInt(offset, 0, 23));
  } else if (offset && typeof offset === "object") {
    for (const bp of STAR_BREAKPOINT_ORDER) {
      const value = offset[bp];
      if (typeof value === "number" && Number.isFinite(value)) {
        dataAttrs[`data-offset-${bp}`] = String(clampInt(value, 0, 23));
      }
    }
  }

  const colStyle: CSSProperties = {
    ...(typeof rowSpan === "number" && Number.isFinite(rowSpan)
      ? { gridRow: `span ${Math.max(1, Math.round(rowSpan))}` }
      : null),
    ...style,
  };

  return (
    <div
      {...dataAttrs}
      className={cn("star-col", getSubgridClass(subgrid), className)}
      style={colStyle}
      {...rest}
    >
      {children}
    </div>
  );
}
