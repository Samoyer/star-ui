import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "motion/react";

export type StarTheme = "deep-space" | "observatory" | "nebula" | "orbital";
export type StarMotionLevel = "standard" | "vivid" | "reduced";
export type StarSurfaceStyle = "void" | "glass" | "plate";

export interface StarSurfaceMeta {
  id: StarSurfaceStyle;
  name: string;
  zhName: string;
  description: string;
}

export const STAR_SURFACES: StarSurfaceMeta[] = [
  {
    id: "void",
    name: "Void Atlas",
    zhName: "无界星图",
    description: "去闭环边框、渐隐星轨线与四角寻星标，组件直接悬浮于星海",
  },
  {
    id: "glass",
    name: "Celestial Glass",
    zhName: "星穹玻璃",
    description: "半透深空毛玻璃与日冕顶边高光，兼顾星海通透感与图文对比度",
  },
  {
    id: "plate",
    name: "Observatory Plate",
    zhName: "观测实底",
    description: "高对比深空实底面板，适配高密度信息控制台",
  },
];

export interface StarThemeMeta {
  id: StarTheme;
  name: string;
  zhName: string;
  description: string;
  swatch: string;
  accent2: string;
}

export const STAR_THEMES: StarThemeMeta[] = [
  {
    id: "deep-space",
    name: "Deep Space",
    zhName: "深空星尘",
    description: "午夜靛黑基底、雾面星云与流动星轨",
    swatch: "#7c9cff",
    accent2: "#a78bfa",
  },
  {
    id: "observatory",
    name: "Observatory",
    zhName: "天文星图",
    description: "黑曜石底、星金细线与动态星座连线",
    swatch: "#e6c07b",
    accent2: "#9fb4d9",
  },
  {
    id: "nebula",
    name: "Nebula",
    zhName: "璀璨极光",
    description: "紫青玫红星云光晕与高表现力星芒",
    swatch: "#c084fc",
    accent2: "#22d3ee",
  },
  {
    id: "orbital",
    name: "Orbital",
    zhName: "轨道仪表",
    description: "冰蓝冷白星光、精密刻度与经纬弧线",
    swatch: "#38bdf8",
    accent2: "#e2f1ff",
  },
];

const STORAGE_KEY = "star-ui:prefs:v1";

interface StarContextValue {
  theme: StarTheme;
  setTheme: (theme: StarTheme) => void;
  motionLevel: StarMotionLevel;
  setMotionLevel: (level: StarMotionLevel) => void;
  surface: StarSurfaceStyle;
  setSurface: (surface: StarSurfaceStyle) => void;
}

const StarContext = createContext<StarContextValue | null>(null);

function isStarTheme(value: unknown): value is StarTheme {
  return value === "deep-space" || value === "observatory" || value === "nebula" || value === "orbital";
}

function isStarMotionLevel(value: unknown): value is StarMotionLevel {
  return value === "standard" || value === "vivid" || value === "reduced";
}

function isStarSurfaceStyle(value: unknown): value is StarSurfaceStyle {
  return value === "void" || value === "glass" || value === "plate";
}

function readInitialPrefs(
  defaultTheme: StarTheme,
  defaultMotion: StarMotionLevel,
  defaultSurface: StarSurfaceStyle,
) {
  if (typeof window === "undefined") {
    return { theme: defaultTheme, motionLevel: defaultMotion, surface: defaultSurface, hasStoredMotion: false };
  }
  let theme = defaultTheme;
  let motionLevel = defaultMotion;
  let surface = defaultSurface;
  let hasStoredMotion = false;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { theme?: unknown; motionLevel?: unknown; surface?: unknown };
      if (isStarTheme(parsed.theme)) theme = parsed.theme;
      if (isStarMotionLevel(parsed.motionLevel)) {
        motionLevel = parsed.motionLevel;
        hasStoredMotion = true;
      }
      if (isStarSurfaceStyle(parsed.surface)) surface = parsed.surface;
    }
  } catch {
    // ignore storage errors
  }
  if (!hasStoredMotion && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    motionLevel = "reduced";
  }
  return { theme, motionLevel, surface, hasStoredMotion };
}

export interface StarProviderProps {
  children: React.ReactNode;
  defaultTheme?: StarTheme;
  defaultMotionLevel?: StarMotionLevel;
  defaultSurface?: StarSurfaceStyle;
}

export function StarProvider({
  children,
  defaultTheme = "deep-space",
  defaultMotionLevel = "standard",
  defaultSurface = "glass",
}: StarProviderProps) {
  const [initial] = useState(() => readInitialPrefs(defaultTheme, defaultMotionLevel, defaultSurface));
  const [theme, setThemeState] = useState<StarTheme>(initial.theme);
  const [motionLevel, setMotionLevelState] = useState<StarMotionLevel>(initial.motionLevel);
  const [surface, setSurfaceState] = useState<StarSurfaceStyle>(initial.surface);
  const [userOverrodeMotion, setUserOverrodeMotion] = useState<boolean>(initial.hasStoredMotion);
  const prefsRef = useRef({
    theme: initial.theme,
    motionLevel: initial.motionLevel,
    surface: initial.surface,
  });

  const persist = useCallback((nextTheme: StarTheme, nextMotion: StarMotionLevel, nextSurface: StarSurfaceStyle) => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme: nextTheme, motionLevel: nextMotion, surface: nextSurface }),
      );
    } catch {
      // ignore storage errors
    }
  }, []);

  const setTheme = useCallback(
    (nextTheme: StarTheme) => {
      prefsRef.current.theme = nextTheme;
      setThemeState(nextTheme);
      persist(prefsRef.current.theme, prefsRef.current.motionLevel, prefsRef.current.surface);
    },
    [persist],
  );

  const setMotionLevel = useCallback(
    (nextLevel: StarMotionLevel) => {
      prefsRef.current.motionLevel = nextLevel;
      setUserOverrodeMotion(true);
      setMotionLevelState(nextLevel);
      persist(prefsRef.current.theme, prefsRef.current.motionLevel, prefsRef.current.surface);
    },
    [persist],
  );

  const setSurface = useCallback(
    (nextSurface: StarSurfaceStyle) => {
      prefsRef.current.surface = nextSurface;
      setSurfaceState(nextSurface);
      persist(prefsRef.current.theme, prefsRef.current.motionLevel, prefsRef.current.surface);
    },
    [persist],
  );

  useEffect(() => {
    document.documentElement.dataset.starTheme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.starMotion = motionLevel;
  }, [motionLevel]);

  useEffect(() => {
    document.documentElement.dataset.starSurface = surface;
  }, [surface]);

  useEffect(() => {
    if (userOverrodeMotion || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => {
      const nextMotion: StarMotionLevel = event.matches ? "reduced" : "standard";
      prefsRef.current.motionLevel = nextMotion;
      setMotionLevelState(nextMotion);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [userOverrodeMotion]);

  const value = useMemo(
    () => ({ theme, setTheme, motionLevel, setMotionLevel, surface, setSurface }),
    [theme, setTheme, motionLevel, setMotionLevel, surface, setSurface],
  );

  return (
    <StarContext.Provider value={value}>
      <MotionConfig reducedMotion={motionLevel === "reduced" ? "always" : "user"}>
        {children}
      </MotionConfig>
    </StarContext.Provider>
  );
}

export function useStarTheme() {
  const ctx = useContext(StarContext);
  if (!ctx) {
    return {
      theme: "deep-space" as StarTheme,
      setTheme: () => {},
      themes: STAR_THEMES,
    };
  }
  return {
    theme: ctx.theme,
    setTheme: ctx.setTheme,
    themes: STAR_THEMES,
  };
}

export function useStarMotion() {
  const ctx = useContext(StarContext);
  if (!ctx) {
    return {
      motionLevel: "standard" as StarMotionLevel,
      setMotionLevel: () => {},
      isReduced: false,
      isVivid: false,
    };
  }
  return {
    motionLevel: ctx.motionLevel,
    setMotionLevel: ctx.setMotionLevel,
    isReduced: ctx.motionLevel === "reduced",
    isVivid: ctx.motionLevel === "vivid",
  };
}

export function useStarSurface() {
  const ctx = useContext(StarContext);
  if (!ctx) {
    return {
      surface: "glass" as StarSurfaceStyle,
      setSurface: () => {},
      surfaces: STAR_SURFACES,
    };
  }
  return {
    surface: ctx.surface,
    setSurface: ctx.setSurface,
    surfaces: STAR_SURFACES,
  };
}
