import React, {
  Children,
  Fragment,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import type { StarDensity, StarSurfaceStyle } from "./star-provider";

export type StarSpaceToken =
  | "0"
  | "05"
  | "1"
  | "15"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "8"
  | "10"
  | "12"
  | "16"
  | "20"
  | "24";

export type StarRadiusToken = "none" | "xs" | "sm" | "md" | "lg" | "xl" | "full";

export type StarElevation = 0 | 1 | 2 | 3 | 4;

export type StarSafeAreaMode = boolean | "top" | "bottom" | "x" | "y" | "all";

export function starSpaceVar(token: StarSpaceToken): string {
  return `var(--star-space-${token})`;
}

export function starRadiusVar(token: StarRadiusToken): string {
  return `var(--star-radius-${token})`;
}

export function starElevationVar(level: StarElevation): string {
  return `var(--star-elevation-${level})`;
}

type AlignValue = "start" | "center" | "end" | "stretch" | "baseline";
type JustifyValue = "start" | "center" | "end" | "between" | "around" | "evenly";

const ALIGN_MAP: Record<AlignValue, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
  baseline: "baseline",
};

const JUSTIFY_MAP: Record<JustifyValue, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around",
  evenly: "space-evenly",
};

function resolveSafeFlexKeyword(cssValue: string, safeAlign: boolean): string {
  if (!safeAlign) return cssValue;
  if (cssValue === "center") return "safe center";
  if (cssValue === "flex-end") return "safe flex-end";
  return cssValue;
}

function getSafeAreaEdges(safeArea: StarSafeAreaMode | undefined) {
  if (!safeArea) {
    return { top: false, right: false, bottom: false, left: false };
  }
  if (safeArea === true || safeArea === "all") {
    return { top: true, right: true, bottom: true, left: true };
  }
  return {
    top: safeArea === "top" || safeArea === "y",
    bottom: safeArea === "bottom" || safeArea === "y",
    left: safeArea === "x",
    right: safeArea === "x",
  };
}

function combinePaddingWithSafeArea(
  spaceToken: StarSpaceToken | undefined,
  includeSafeArea: boolean,
  safeVar: string,
): string | undefined {
  if (spaceToken !== undefined && includeSafeArea) {
    return `calc(${starSpaceVar(spaceToken)} + var(${safeVar}, 0px))`;
  }
  if (spaceToken !== undefined) {
    return starSpaceVar(spaceToken);
  }
  if (includeSafeArea) {
    return `var(${safeVar}, 0px)`;
  }
  return undefined;
}

type PolymorphicProps<T extends ElementType, OwnProps> = OwnProps &
  Omit<ComponentPropsWithoutRef<T>, keyof OwnProps | "as">;

interface StarBoxOwnProps<T extends ElementType = "div"> {
  as?: T;
  p?: StarSpaceToken;
  px?: StarSpaceToken;
  py?: StarSpaceToken;
  pt?: StarSpaceToken;
  pr?: StarSpaceToken;
  pb?: StarSpaceToken;
  pl?: StarSpaceToken;
  radius?: StarRadiusToken;
  elevation?: StarElevation;
  surface?: StarSurfaceStyle;
  density?: StarDensity;
  safeArea?: StarSafeAreaMode;
  containerName?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export type StarBoxProps<T extends ElementType = "div"> = PolymorphicProps<T, StarBoxOwnProps<T>>;

export function StarBox<T extends ElementType = "div">({
  as,
  p,
  px,
  py,
  pt,
  pr,
  pb,
  pl,
  radius,
  elevation,
  surface,
  density,
  safeArea,
  containerName,
  className,
  style,
  children,
  ...rest
}: StarBoxProps<T>) {
  const Component = (as ?? "div") as ElementType;
  const edges = getSafeAreaEdges(safeArea);

  const computedStyle: CSSProperties = {
    paddingTop: combinePaddingWithSafeArea(pt ?? py ?? p, edges.top, "--star-safe-top"),
    paddingRight: combinePaddingWithSafeArea(pr ?? px ?? p, edges.right, "--star-safe-right"),
    paddingBottom: combinePaddingWithSafeArea(pb ?? py ?? p, edges.bottom, "--star-safe-bottom"),
    paddingLeft: combinePaddingWithSafeArea(pl ?? px ?? p, edges.left, "--star-safe-left"),
    ...(radius !== undefined ? { borderRadius: starRadiusVar(radius) } : null),
    ...(elevation !== undefined ? { boxShadow: starElevationVar(elevation) } : null),
    ...(containerName
      ? {
          containerType: "inline-size",
          containerName,
        }
      : null),
    ...style,
  };

  return (
    <Component
      data-surface={surface}
      data-density={density}
      className={cn("min-w-0", className)}
      style={computedStyle}
      {...rest}
    >
      {children}
    </Component>
  );
}

interface StarStackOwnProps<T extends ElementType = "div"> {
  as?: T;
  direction?: "vertical" | "horizontal" | "column" | "row";
  gap?: StarSpaceToken;
  densityAware?: boolean;
  align?: AlignValue;
  justify?: JustifyValue;
  safeAlign?: boolean;
  divider?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export type StarStackProps<T extends ElementType = "div"> = PolymorphicProps<
  T,
  StarStackOwnProps<T>
>;

export function StarStack<T extends ElementType = "div">({
  as,
  direction = "vertical",
  gap = "4",
  densityAware = false,
  align,
  justify,
  safeAlign = false,
  divider = false,
  className,
  style,
  children,
  ...rest
}: StarStackProps<T>) {
  const Component = (as ?? "div") as ElementType;
  const isHorizontal = direction === "horizontal" || direction === "row";

  const computedGap = densityAware
    ? `calc(${starSpaceVar(gap)} * var(--star-stack-gap-factor, 1))`
    : starSpaceVar(gap);

  const computedStyle: CSSProperties = {
    display: "flex",
    flexDirection: isHorizontal ? "row" : "column",
    gap: computedGap,
    ...(align !== undefined
      ? { alignItems: resolveSafeFlexKeyword(ALIGN_MAP[align], safeAlign) }
      : null),
    ...(justify !== undefined
      ? { justifyContent: resolveSafeFlexKeyword(JUSTIFY_MAP[justify], safeAlign) }
      : null),
    ...style,
  };

  let renderedChildren: ReactNode = children;
  if (divider) {
    const items = Children.toArray(children);
    renderedChildren = items.map((child, index) => (
      <Fragment key={React.isValidElement(child) && child.key != null ? child.key : index}>
        {index > 0 ? (
          <span
            aria-hidden="true"
            className="shrink-0"
            style={{
              backgroundColor: "var(--star-hairline)",
              ...(isHorizontal
                ? { width: "1px", alignSelf: "stretch" }
                : { height: "1px", width: "100%" }),
            }}
          />
        ) : null}
        {child}
      </Fragment>
    ));
  }

  return (
    <Component className={cn("min-w-0", className)} style={computedStyle} {...rest}>
      {renderedChildren}
    </Component>
  );
}

interface StarInlineOwnProps<T extends ElementType = "div"> {
  as?: T;
  gap?: StarSpaceToken;
  rowGap?: StarSpaceToken;
  align?: AlignValue;
  justify?: JustifyValue;
  wrap?: boolean;
  balance?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export type StarInlineProps<T extends ElementType = "div"> = PolymorphicProps<
  T,
  StarInlineOwnProps<T>
>;

export function StarInline<T extends ElementType = "div">({
  as,
  gap = "2",
  rowGap,
  align = "center",
  justify,
  wrap = true,
  balance = false,
  className,
  style,
  children,
  ...rest
}: StarInlineProps<T>) {
  const Component = (as ?? "div") as ElementType;

  const wrapClass = wrap
    ? balance
      ? "star-inline-balance"
      : "star-inline-wrap"
    : "flex flex-nowrap";

  const computedStyle: CSSProperties = {
    columnGap: starSpaceVar(gap),
    rowGap: starSpaceVar(rowGap ?? gap),
    alignItems: ALIGN_MAP[align],
    ...(justify !== undefined ? { justifyContent: JUSTIFY_MAP[justify] } : null),
    ...style,
  };

  return (
    <Component className={cn("min-w-0", wrapClass, className)} style={computedStyle} {...rest}>
      {children}
    </Component>
  );
}

export type StarContainerMaxWidth = "sm" | "md" | "lg" | "xl" | "2xl" | "full";

const CONTAINER_MAX_WIDTHS: Record<StarContainerMaxWidth, string> = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1440px",
  full: "100%",
};

interface StarContainerOwnProps<T extends ElementType = "div"> {
  as?: T;
  maxWidth?: StarContainerMaxWidth;
  px?: StarSpaceToken;
  safeArea?: boolean;
  centered?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export type StarContainerProps<T extends ElementType = "div"> = PolymorphicProps<
  T,
  StarContainerOwnProps<T>
>;

export function StarContainer<T extends ElementType = "div">({
  as,
  maxWidth = "xl",
  px = "4",
  safeArea = false,
  centered = true,
  className,
  style,
  children,
  ...rest
}: StarContainerProps<T>) {
  const Component = (as ?? "div") as ElementType;
  const padVar = starSpaceVar(px);

  const computedStyle: CSSProperties = {
    width: "100%",
    maxWidth: CONTAINER_MAX_WIDTHS[maxWidth],
    paddingInlineStart: safeArea ? `max(${padVar}, var(--star-safe-left, 0px))` : padVar,
    paddingInlineEnd: safeArea ? `max(${padVar}, var(--star-safe-right, 0px))` : padVar,
    ...style,
  };

  return (
    <Component
      className={cn("min-w-0", centered && "mx-auto", className)}
      style={computedStyle}
      {...rest}
    >
      {children}
    </Component>
  );
}
