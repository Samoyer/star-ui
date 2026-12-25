import { useEffect, useMemo, useState, type RefObject } from "react";

export type StarBreakpoint = "xs" | "sm" | "md" | "lg" | "xl" | "xxl";
export type StarWindowClass = "compact" | "medium" | "expanded" | "large" | "xlarge";

export const STAR_BREAKPOINTS: Record<StarBreakpoint, number> = {
  xs: 0,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1600,
};

export const STAR_BREAKPOINT_ORDER: readonly StarBreakpoint[] = [
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "xxl",
];

export const STAR_WINDOW_CLASSES: Record<StarWindowClass, number> = {
  compact: 0,
  medium: 600,
  expanded: 840,
  large: 1200,
  xlarge: 1600,
};

export type ResponsiveValue<T> = Partial<Record<StarBreakpoint, T>>;

const DEFAULT_SSR_WIDTH = 1024;

function normalizeWidth(width: number): number {
  return Number.isFinite(width) ? Math.max(0, width) : 0;
}

export function getBreakpointFromWidth(width: number): StarBreakpoint {
  const safeWidth = normalizeWidth(width);
  for (let i = STAR_BREAKPOINT_ORDER.length - 1; i >= 0; i--) {
    const bp = STAR_BREAKPOINT_ORDER[i];
    if (safeWidth >= STAR_BREAKPOINTS[bp]) {
      return bp;
    }
  }
  return "xs";
}

export function getWindowSizeClass(width: number): StarWindowClass {
  const safeWidth = normalizeWidth(width);
  if (safeWidth >= STAR_WINDOW_CLASSES.xlarge) return "xlarge";
  if (safeWidth >= STAR_WINDOW_CLASSES.large) return "large";
  if (safeWidth >= STAR_WINDOW_CLASSES.expanded) return "expanded";
  if (safeWidth >= STAR_WINDOW_CLASSES.medium) return "medium";
  return "compact";
}

export function isBreakpointAtLeast(current: StarBreakpoint, target: StarBreakpoint): boolean {
  return STAR_BREAKPOINT_ORDER.indexOf(current) >= STAR_BREAKPOINT_ORDER.indexOf(target);
}

export function resolveResponsiveValue<T>(
  value: T | ResponsiveValue<T> | undefined,
  breakpoint: StarBreakpoint,
  fallback: T,
): T {
  if (value === undefined) return fallback;
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const map = value as ResponsiveValue<T>;
    const startIndex = STAR_BREAKPOINT_ORDER.indexOf(breakpoint);
    for (let i = startIndex; i >= 0; i--) {
      const bp = STAR_BREAKPOINT_ORDER[i];
      const resolved = map[bp];
      if (resolved !== undefined) {
        return resolved;
      }
    }
    return fallback;
  }
  return value as T;
}

export interface StarBreakpointState {
  current: StarBreakpoint;
  width: number;
  screens: Record<StarBreakpoint, boolean>;
  windowClass: StarWindowClass;
  isCompact: boolean;
  isMedium: boolean;
  isExpanded: boolean;
  isAtLeast: (bp: StarBreakpoint) => boolean;
}

function getViewportWidth(): number {
  if (typeof window === "undefined" || typeof window.innerWidth !== "number") {
    return DEFAULT_SSR_WIDTH;
  }
  return normalizeWidth(window.innerWidth);
}

function computeScreens(width: number): Record<StarBreakpoint, boolean> {
  return {
    xs: width >= STAR_BREAKPOINTS.xs,
    sm: width >= STAR_BREAKPOINTS.sm,
    md: width >= STAR_BREAKPOINTS.md,
    lg: width >= STAR_BREAKPOINTS.lg,
    xl: width >= STAR_BREAKPOINTS.xl,
    xxl: width >= STAR_BREAKPOINTS.xxl,
  };
}

function subscribeMediaQuery(mq: MediaQueryList, listener: () => void): () => void {
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }
  // Legacy Safari / older jsdom mocks
  if (typeof mq.addListener === "function") {
    mq.addListener(listener);
    return () => mq.removeListener(listener);
  }
  return () => {};
}

export function useStarBreakpoint(): StarBreakpointState {
  const [width, setWidth] = useState<number>(() => getViewportWidth());

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncWidth = () => {
      const nextWidth = getViewportWidth();
      setWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    };

    syncWidth();

    const cleanups: Array<() => void> = [];

    if (typeof window.matchMedia === "function") {
      const thresholds = new Set<number>([
        ...STAR_BREAKPOINT_ORDER.slice(1).map((bp) => STAR_BREAKPOINTS[bp]),
        STAR_WINDOW_CLASSES.medium,
        STAR_WINDOW_CLASSES.expanded,
        STAR_WINDOW_CLASSES.large,
        STAR_WINDOW_CLASSES.xlarge,
      ]);

      thresholds.forEach((px) => {
        const mq = window.matchMedia(`(min-width: ${px}px)`);
        if (mq) {
          cleanups.push(subscribeMediaQuery(mq, syncWidth));
        }
      });
    }

    window.addEventListener("resize", syncWidth, { passive: true });
    cleanups.push(() => window.removeEventListener("resize", syncWidth));

    return () => {
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  return useMemo<StarBreakpointState>(() => {
    const current = getBreakpointFromWidth(width);
    const windowClass = getWindowSizeClass(width);
    return {
      current,
      width,
      screens: computeScreens(width),
      windowClass,
      isCompact: windowClass === "compact",
      isMedium: windowClass === "medium",
      isExpanded:
        windowClass === "expanded" || windowClass === "large" || windowClass === "xlarge",
      isAtLeast: (bp: StarBreakpoint) => isBreakpointAtLeast(current, bp),
    };
  }, [width]);
}

export interface StarContainerBreakpointState {
  width: number;
  breakpoint: StarBreakpoint;
  windowClass: StarWindowClass;
  isCompact: boolean;
  isExpanded: boolean;
}

export function useContainerBreakpoint<T extends HTMLElement>(
  ref: RefObject<T | null>,
): StarContainerBreakpointState {
  const [width, setWidth] = useState<number>(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const measure = (nextRawWidth?: number) => {
      const measured =
        nextRawWidth ?? el.getBoundingClientRect().width ?? el.clientWidth ?? 0;
      const rounded = Math.round(normalizeWidth(measured));
      setWidth((prev) => (prev === rounded ? prev : rounded));
    };

    measure();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          measure(entry.contentRect.width);
        } else {
          measure();
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    const onResize = () => measure();
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [ref]);

  return useMemo<StarContainerBreakpointState>(() => {
    const breakpoint = getBreakpointFromWidth(width);
    const windowClass = getWindowSizeClass(width);
    return {
      width,
      breakpoint,
      windowClass,
      isCompact: windowClass === "compact",
      isExpanded:
        windowClass === "expanded" || windowClass === "large" || windowClass === "xlarge",
    };
  }, [width]);
}
