// @ts-expect-error -- @types/node is intentionally absent; Vitest runs in Node and resolves node:fs
import { readFileSync } from "node:fs";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  STAR_DENSITIES,
  StarProvider,
  useStarDensity,
  useStarSurface,
  useStarTheme,
} from "@/components/star-ui/star-provider";
import {
  getBreakpointFromWidth,
  getWindowSizeClass,
  isBreakpointAtLeast,
  resolveResponsiveValue,
  useStarBreakpoint,
  type StarBreakpoint,
} from "@/lib/star-breakpoints";
import {
  StarBox,
  StarContainer,
  StarInline,
  StarStack,
  starElevationVar,
  starRadiusVar,
  starSpaceVar,
} from "@/components/star-ui/star-layout-primitives";
import { StarCol, StarGrid, StarRow } from "@/components/star-ui/star-grid";
import { ObservatoryScaffold } from "@/components/star-ui/observatory-scaffold";
import { ShowcaseHeader } from "@/showcase/showcase-header";
import { COMPONENT_REGISTRY, type ComponentCategory } from "@/showcase/registry";
import * as StarUI from "@/components/star-ui";

const STORAGE_KEY = "star-ui:prefs:v1";

const designMd: string = readFileSync("DESIGN.md", "utf8");
const starTokensCss: string = readFileSync("src/styles/star-tokens.css", "utf8");

function setViewportWidth(width: number) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
}

const ORIGINAL_MATCH_MEDIA = window.matchMedia;
const ORIGINAL_INNER_WIDTH = window.innerWidth;

function createMatchMediaController(initialWidth: number) {
  setViewportWidth(initialWidth);
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();

  const mock = vi.fn().mockImplementation((query: string): MediaQueryList => {
    const minMatch = query.match(/\(min-width:\s*(\d+)px\)/);
    const matches = minMatch ? window.innerWidth >= Number(minMatch[1]) : false;
    return {
      matches,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: (_type: string, cb: EventListenerOrEventListenerObject) => {
        if (typeof cb === "function") {
          const set = listeners.get(query) ?? new Set();
          set.add(cb as (event: MediaQueryListEvent) => void);
          listeners.set(query, set);
        }
      },
      removeEventListener: (_type: string, cb: EventListenerOrEventListenerObject) => {
        if (typeof cb === "function") {
          listeners.get(query)?.delete(cb as (event: MediaQueryListEvent) => void);
        }
      },
      dispatchEvent: () => false,
    };
  });

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: mock,
  });

  return {
    resizeTo(nextWidth: number) {
      setViewportWidth(nextWidth);
      act(() => {
        window.dispatchEvent(new Event("resize"));
        for (const [query, set] of listeners) {
          const minMatch = query.match(/\(min-width:\s*(\d+)px\)/);
          if (!minMatch) continue;
          const event = {
            matches: nextWidth >= Number(minMatch[1]),
            media: query,
          } as MediaQueryListEvent;
          set.forEach((cb) => cb(event));
        }
      });
    },
  };
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
  delete document.documentElement.dataset.starSurface;
  delete document.documentElement.dataset.starDensity;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: ORIGINAL_MATCH_MEDIA,
  });
  setViewportWidth(ORIGINAL_INNER_WIDTH);
});

/* -------------------------------------------------------------------------- */
/*                         1. DESIGN.md spec audit                            */
/* -------------------------------------------------------------------------- */

describe("P9 DESIGN.md spec audit", () => {
  it("exists at repo root and contains substantial specification content", () => {
    expect(designMd.trim().length).toBeGreaterThan(2000);
    expect(designMd).toContain("# Star UI — DESIGN.md");
  });

  it("contains all 9 VoltAgent/awesome-design-md numbered section headings", () => {
    for (let i = 1; i <= 9; i++) {
      expect(designMd, `missing heading ## ${i}.`).toMatch(
        new RegExp(`^## ${i}\\.\\s+\\S`, "m"),
      );
    }
  });

  it("documents all 4 themes", () => {
    for (const theme of ["deep-space", "observatory", "nebula", "orbital"]) {
      expect(designMd).toContain(theme);
    }
  });

  it("documents all 3 surfaces and all 3 densities", () => {
    for (const surface of ["void", "glass", "plate"]) {
      expect(designMd).toContain(surface);
    }
    for (const density of ["compact", "standard", "relaxed"]) {
      expect(designMd).toContain(density);
    }
  });

  it("documents all hard engineering redlines", () => {
    expect(designMd).toContain("color-mix(in oklab");
    expect(designMd).toContain("-webkit-backdrop-filter");
    expect(designMd).toContain("prefers-reduced-motion");
    expect(designMd).toContain("element.props.ref");
  });
});

/* -------------------------------------------------------------------------- */
/*                      2. star-tokens.css static invariants                  */
/* -------------------------------------------------------------------------- */

describe("P9 star-tokens.css static invariants", () => {
  it("defines all 15 spacing tokens", () => {
    const tokens = [
      "0",
      "05",
      "1",
      "15",
      "2",
      "3",
      "4",
      "5",
      "6",
      "8",
      "10",
      "12",
      "16",
      "20",
      "24",
    ];
    expect(tokens).toHaveLength(15);
    for (const t of tokens) {
      expect(starTokensCss, `missing --star-space-${t}`).toMatch(
        new RegExp(`--star-space-${t}\\s*:`),
      );
    }
  });

  it("defines all 7 radius tokens plus legacy aliases", () => {
    for (const r of ["none", "xs", "sm", "md", "lg", "xl", "full"]) {
      expect(starTokensCss, `missing --star-radius-${r}`).toMatch(
        new RegExp(`--star-radius-${r}\\s*:`),
      );
    }
    expect(starTokensCss).toMatch(/--star-radius\s*:\s*var\(--star-radius-lg\)/);
    expect(starTokensCss).toMatch(/--star-radius-control\s*:\s*var\(--star-radius-md\)/);
  });

  it("defines all 5 elevation tokens", () => {
    for (const level of [0, 1, 2, 3, 4]) {
      expect(starTokensCss, `missing --star-elevation-${level}`).toMatch(
        new RegExp(`--star-elevation-${level}\\s*:`),
      );
    }
  });

  it("defines all 5 motion duration tokens and 4 easing tokens", () => {
    for (const d of ["instant", "fast", "normal", "slow", "dramatic"]) {
      expect(starTokensCss, `missing --star-duration-${d}`).toMatch(
        new RegExp(`--star-duration-${d}\\s*:`),
      );
    }
    for (const e of ["standard", "enter", "exit", "orbital"]) {
      expect(starTokensCss, `missing --star-ease-${e}`).toMatch(
        new RegExp(`--star-ease-${e}\\s*:`),
      );
    }
  });

  it("overrides motion duration tokens symmetrically in both [data-star-motion=\"reduced\"] and @media (prefers-reduced-motion: reduce)", () => {
    const dataIdx = starTokensCss.indexOf(':root[data-star-motion="reduced"]');
    const mediaIdx = starTokensCss.indexOf("@media (prefers-reduced-motion: reduce)");
    const forcedIdx = starTokensCss.indexOf("@media (forced-colors: active)");

    expect(dataIdx).toBeGreaterThan(-1);
    expect(mediaIdx).toBeGreaterThan(dataIdx);
    expect(forcedIdx).toBeGreaterThan(mediaIdx);

    const dataBlock = starTokensCss.slice(dataIdx, mediaIdx);
    const mediaBlock = starTokensCss.slice(mediaIdx, forcedIdx);

    const extractDurations = (block: string) =>
      Object.fromEntries(
        Array.from(block.matchAll(/(--star-duration-(?:instant|fast|normal|slow|dramatic)):\s*([^;]+);/g)).map(
          (m) => [m[1], m[2].trim()],
        ),
      );

    const dataDurations = extractDurations(dataBlock);
    const mediaDurations = extractDurations(mediaBlock);

    expect(Object.keys(dataDurations)).toHaveLength(5);
    expect(dataDurations).toEqual(mediaDurations);
  });

  it("defines all 8 type scale tokens and 3 stroke tokens", () => {
    for (const t of ["2xs", "xs", "sm", "base", "lg", "xl", "2xl", "display"]) {
      expect(starTokensCss, `missing --star-text-${t}`).toMatch(
        new RegExp(`--star-text-${t}\\s*:`),
      );
    }
    for (const s of ["hairline", "medium", "focus"]) {
      expect(starTokensCss, `missing --star-stroke-${s}`).toMatch(
        new RegExp(`--star-stroke-${s}\\s*:`),
      );
    }
  });

  it("defines safe-area tokens, --star-target-size, coarse pointer override, and .star-hit-target", () => {
    for (const edge of ["top", "right", "bottom", "left"]) {
      expect(starTokensCss).toMatch(new RegExp(`--star-safe-${edge}\\s*:\\s*env\\(safe-area-inset-${edge}`));
    }
    expect(starTokensCss).toMatch(/--star-target-size\s*:\s*24px/);
    expect(starTokensCss).toMatch(/@media\s*\(pointer:\s*coarse\)\s*\{[\s\S]*?--star-target-size\s*:\s*44px/);
    expect(starTokensCss).toMatch(/\.star-hit-target\s*\{[\s\S]*?position\s*:\s*relative/);
    expect(starTokensCss).toMatch(/\.star-hit-target::after\s*\{[\s\S]*?inset\s*:\s*-8px/);
  });

  it("defines all 3 density blocks for both :root[data-star-density=...] and [data-density=...]", () => {
    for (const density of ["compact", "standard", "relaxed"]) {
      expect(starTokensCss, `missing density selector for ${density}`).toMatch(
        new RegExp(
          `:root\\[data-star-density="${density}"\\],\\s*\\[data-density="${density}"\\]\\s*\\{`,
        ),
      );
    }
    for (const token of [
      "--star-density-scale",
      "--star-control-h-sm",
      "--star-control-h-md",
      "--star-control-h-lg",
      "--star-cell-py",
      "--star-cell-px",
      "--star-panel-pad",
      "--star-stack-gap-factor",
    ]) {
      const matches = starTokensCss.match(new RegExp(`${token}\\s*:`, "g")) ?? [];
      expect(matches.length, `expected ${token} in :root + 3 density blocks`).toBeGreaterThanOrEqual(4);
    }
  });

  it("defines 24-col grid, container queries, media queries, condensed mode, subgrid helpers, and inline balance", () => {
    expect(starTokensCss).toContain(".star-grid-container");
    expect(starTokensCss).toContain("container: star-grid / inline-size;");
    expect(starTokensCss).toContain(".star-grid");
    expect(starTokensCss).toContain("repeat(var(--star-grid-cols, 24), minmax(0, 1fr))");
    expect(starTokensCss).toContain('.star-grid[data-grid-mode="condensed"]');

    for (const px of [576, 768, 992, 1200, 1600]) {
      expect(starTokensCss).toContain(`@media (min-width: ${px}px)`);
      expect(starTokensCss).toContain(`@container star-grid (inline-size >= ${px}px)`);
    }

    expect(starTokensCss).toContain(".star-subgrid-rows");
    expect(starTokensCss).toContain(".star-subgrid-cols");
    expect(starTokensCss).toContain(".star-subgrid-both");
    expect(starTokensCss).toContain(".star-inline-balance");
  });

  it("contains zero `in oklch` / `in_oklch` and zero unprefixed-only backdrop-filter declarations", () => {
    expect(starTokensCss).not.toMatch(/in[\s_]oklch/i);

    const lines = starTokensCss.split(/\r?\n/);
    let backdropCount = 0;
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (/^backdrop-filter\s*:/.test(trimmed)) {
        backdropCount++;
        const prev = (lines[i - 1] ?? "").trim();
        expect(prev, `Expected -webkit-backdrop-filter before line ${i + 1}`).toMatch(
          /^-webkit-backdrop-filter\s*:/,
        );
      }
    }
    expect(backdropCount).toBeGreaterThanOrEqual(7);
  });
});

/* -------------------------------------------------------------------------- */
/*                   3. StarProvider & useStarDensity                         */
/* -------------------------------------------------------------------------- */

describe("P9 StarProvider & useStarDensity (4th axis)", () => {
  function DensityHarness() {
    const { density, setDensity, isCompact, isRelaxed, densities } = useStarDensity();
    const { setTheme } = useStarTheme();
    const { setSurface } = useStarSurface();
    return (
      <div>
        <span data-testid="density">{density}</span>
        <span data-testid="flags">{`${isCompact}|${isRelaxed}|${densities.length}`}</span>
        <button type="button" onClick={() => setTheme("nebula")}>
          theme-nebula
        </button>
        <button type="button" onClick={() => setSurface("plate")}>
          surface-plate
        </button>
        <button type="button" onClick={() => setDensity("compact")}>
          density-compact
        </button>
        <button type="button" onClick={() => setDensity("relaxed")}>
          density-relaxed
        </button>
      </div>
    );
  }

  it("defaults to standard and syncs document.documentElement.dataset.starDensity", () => {
    render(
      <StarProvider>
        <DensityHarness />
      </StarProvider>,
    );
    expect(screen.getByTestId("density")).toHaveTextContent("standard");
    expect(screen.getByTestId("flags")).toHaveTextContent("false|false|3");
    expect(document.documentElement.dataset.starDensity).toBe("standard");
  });

  it("supports defaultDensity=\"compact\"", () => {
    render(
      <StarProvider defaultDensity="compact">
        <DensityHarness />
      </StarProvider>,
    );
    expect(screen.getByTestId("density")).toHaveTextContent("compact");
    expect(screen.getByTestId("flags")).toHaveTextContent("true|false|3");
    expect(document.documentElement.dataset.starDensity).toBe("compact");
  });

  it("supports defaultDensity=\"relaxed\"", () => {
    render(
      <StarProvider defaultDensity="relaxed">
        <DensityHarness />
      </StarProvider>,
    );
    expect(screen.getByTestId("density")).toHaveTextContent("relaxed");
    expect(screen.getByTestId("flags")).toHaveTextContent("false|true|3");
    expect(document.documentElement.dataset.starDensity).toBe("relaxed");
  });

  it("does NOT write density key to localStorage when only theme/surface change", () => {
    render(
      <StarProvider>
        <DensityHarness />
      </StarProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "theme-nebula" }));
    fireEvent.click(screen.getByRole("button", { name: "surface-plate" }));

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as Record<string, unknown>;
    expect(saved.theme).toBe("nebula");
    expect(saved.surface).toBe("plate");
    expect("density" in saved).toBe(false);
  });

  it("persists density once setDensity is called and survives remount", () => {
    const first = render(
      <StarProvider>
        <DensityHarness />
      </StarProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "density-compact" }));
    expect(document.documentElement.dataset.starDensity).toBe("compact");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).density).toBe("compact");

    // Subsequent theme update preserves density
    fireEvent.click(screen.getByRole("button", { name: "theme-nebula" }));
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as Record<string, unknown>;
    expect(saved.theme).toBe("nebula");
    expect(saved.density).toBe("compact");

    first.unmount();
    delete document.documentElement.dataset.starDensity;

    render(
      <StarProvider defaultDensity="standard">
        <DensityHarness />
      </StarProvider>,
    );
    expect(screen.getByTestId("density")).toHaveTextContent("compact");
    expect(document.documentElement.dataset.starDensity).toBe("compact");
  });

  it("ignores invalid stored density values safely", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ theme: "orbital", surface: "void", density: "ultra-dense" }),
    );
    render(
      <StarProvider defaultDensity="relaxed">
        <DensityHarness />
      </StarProvider>,
    );
    expect(screen.getByTestId("density")).toHaveTextContent("relaxed");
    expect(document.documentElement.dataset.starDensity).toBe("relaxed");
  });

  it("returns safe fallback outside StarProvider without crashing", () => {
    render(<DensityHarness />);
    expect(screen.getByTestId("density")).toHaveTextContent("standard");
    expect(screen.getByTestId("flags")).toHaveTextContent(`false|false|${STAR_DENSITIES.length}`);
    expect(() => fireEvent.click(screen.getByRole("button", { name: "density-compact" }))).not.toThrow();
    expect(screen.getByTestId("density")).toHaveTextContent("standard");
  });
});

/* -------------------------------------------------------------------------- */
/*                     4. src/lib/star-breakpoints.ts                         */
/* -------------------------------------------------------------------------- */

describe("P9 star-breakpoints utilities & hook", () => {
  it("maps exact AntD breakpoints via getBreakpointFromWidth", () => {
    const cases: Array<[number, StarBreakpoint]> = [
      [0, "xs"],
      [575, "xs"],
      [576, "sm"],
      [767, "sm"],
      [768, "md"],
      [991, "md"],
      [992, "lg"],
      [1199, "lg"],
      [1200, "xl"],
      [1599, "xl"],
      [1600, "xxl"],
    ];
    for (const [width, expected] of cases) {
      expect(getBreakpointFromWidth(width), `width=${width}`).toBe(expected);
    }
  });

  it("normalizes negative and non-finite widths to xs / compact", () => {
    expect(getBreakpointFromWidth(-120)).toBe("xs");
    expect(getBreakpointFromWidth(Number.NaN)).toBe("xs");
    expect(getBreakpointFromWidth(Number.POSITIVE_INFINITY)).toBe("xs");
    expect(getWindowSizeClass(-50)).toBe("compact");
    expect(getWindowSizeClass(Number.NaN)).toBe("compact");
  });

  it("maps exact M3 window size classes via getWindowSizeClass", () => {
    const cases = [
      [0, "compact"],
      [599, "compact"],
      [600, "medium"],
      [839, "medium"],
      [840, "expanded"],
      [1199, "expanded"],
      [1200, "large"],
      [1599, "large"],
      [1600, "xlarge"],
    ] as const;
    for (const [width, expected] of cases) {
      expect(getWindowSizeClass(width), `width=${width}`).toBe(expected);
    }
  });

  it("walks downward in resolveResponsiveValue and respects fallback/scalars", () => {
    const map = { xs: 24, md: 12 };
    expect(resolveResponsiveValue(map, "xs", 6)).toBe(24);
    expect(resolveResponsiveValue(map, "sm", 6)).toBe(24);
    expect(resolveResponsiveValue(map, "md", 6)).toBe(12);
    expect(resolveResponsiveValue(map, "lg", 6)).toBe(12);
    expect(resolveResponsiveValue(map, "xl", 6)).toBe(12);
    expect(resolveResponsiveValue(map, "xxl", 6)).toBe(12);
    expect(resolveResponsiveValue({ lg: 8 }, "sm", 24)).toBe(24);
    expect(resolveResponsiveValue(6, "xs", 24)).toBe(6);
    expect(resolveResponsiveValue(undefined, "xl", 16)).toBe(16);
  });

  it("checks breakpoint ordering with isBreakpointAtLeast", () => {
    expect(isBreakpointAtLeast("xs", "xs")).toBe(true);
    expect(isBreakpointAtLeast("sm", "md")).toBe(false);
    expect(isBreakpointAtLeast("lg", "md")).toBe(true);
    expect(isBreakpointAtLeast("xxl", "xl")).toBe(true);
    expect(isBreakpointAtLeast("md", "xxl")).toBe(false);
  });

  it("tracks viewport width changes via useStarBreakpoint", () => {
    const ctrl = createMatchMediaController(500);

    function Probe() {
      const bp = useStarBreakpoint();
      return (
        <div
          data-testid="bp"
          data-current={bp.current}
          data-class={bp.windowClass}
          data-compact={String(bp.isCompact)}
          data-expanded={String(bp.isExpanded)}
          data-at-least-lg={String(bp.isAtLeast("lg"))}
        />
      );
    }

    render(<Probe />);
    const node = screen.getByTestId("bp");
    expect(node).toHaveAttribute("data-current", "xs");
    expect(node).toHaveAttribute("data-class", "compact");
    expect(node).toHaveAttribute("data-compact", "true");
    expect(node).toHaveAttribute("data-expanded", "false");

    ctrl.resizeTo(1280);
    expect(node).toHaveAttribute("data-current", "xl");
    expect(node).toHaveAttribute("data-class", "large");
    expect(node).toHaveAttribute("data-compact", "false");
    expect(node).toHaveAttribute("data-expanded", "true");
    expect(node).toHaveAttribute("data-at-least-lg", "true");
  });
});

/* -------------------------------------------------------------------------- */
/*          5. StarBox, StarStack, StarInline, StarContainer                  */
/* -------------------------------------------------------------------------- */

describe("P9 layout primitives", () => {
  it("exports CSS token helper functions returning expected var() expressions", () => {
    expect(starSpaceVar("4")).toBe("var(--star-space-4)");
    expect(starRadiusVar("lg")).toBe("var(--star-radius-lg)");
    expect(starElevationVar(3)).toBe("var(--star-elevation-3)");
  });

  it("StarBox supports polymorphic `as` and tokenized padding/radius/elevation", () => {
    render(
      <StarBox as="section" data-testid="box" p="4" px="6" pt="2" radius="xl" elevation={2}>
        content
      </StarBox>,
    );
    const box = screen.getByTestId("box");
    expect(box.tagName).toBe("SECTION");
    expect(box).toHaveClass("min-w-0");
    expect(box.style.paddingTop).toBe("var(--star-space-2)");
    expect(box.style.paddingRight).toBe("var(--star-space-6)");
    expect(box.style.paddingBottom).toBe("var(--star-space-4)");
    expect(box.style.paddingLeft).toBe("var(--star-space-6)");
    expect(box.style.borderRadius).toBe("var(--star-radius-xl)");
    expect(box.style.boxShadow).toBe("var(--star-elevation-2)");
  });

  it("StarBox applies local data-surface, data-density, containerName, and safeArea", () => {
    render(
      <StarBox
        data-testid="box"
        surface="plate"
        density="compact"
        containerName="telemetry-card"
        p="3"
        safeArea="bottom"
      >
        local
      </StarBox>,
    );
    const box = screen.getByTestId("box");
    expect(box).toHaveAttribute("data-surface", "plate");
    expect(box).toHaveAttribute("data-density", "compact");
    expect(box.style.containerType).toBe("inline-size");
    expect(box.style.containerName).toBe("telemetry-card");
    expect(box.style.paddingBottom).toBe("calc(var(--star-space-3) + var(--star-safe-bottom, 0px))");
    expect(box.style.paddingTop).toBe("var(--star-space-3)");
  });

  it("StarStack configures direction, default gap, and densityAware calc", () => {
    const { rerender } = render(
      <StarStack data-testid="stack">
        <span>a</span>
        <span>b</span>
      </StarStack>,
    );
    const stack = screen.getByTestId("stack");
    expect(stack.style.display).toBe("flex");
    expect(stack.style.flexDirection).toBe("column");
    expect(stack.style.gap).toBe("var(--star-space-4)");

    rerender(
      <StarStack data-testid="stack" direction="horizontal" gap="6" densityAware>
        <span>a</span>
        <span>b</span>
      </StarStack>,
    );
    expect(stack.style.flexDirection).toBe("row");
    expect(stack.style.gap).toBe("calc(var(--star-space-6) * var(--star-stack-gap-factor, 1))");
  });

  it("StarStack emits safe flex alignment keywords when safeAlign is enabled", () => {
    render(
      <StarStack data-testid="stack" align="center" justify="end" safeAlign>
        <span>item</span>
      </StarStack>,
    );
    const stack = screen.getByTestId("stack");
    expect(stack.style.alignItems).toBe("safe center");
    expect(stack.style.justifyContent).toBe("safe flex-end");
  });

  it("StarStack renders aria-hidden dividers strictly between non-null children", () => {
    render(
      <StarStack data-testid="stack" divider>
        <span>first</span>
        {null}
        {false}
        <span>second</span>
        <span>third</span>
      </StarStack>,
    );
    const stack = screen.getByTestId("stack");
    const dividers = stack.querySelectorAll('[aria-hidden="true"]');
    expect(dividers).toHaveLength(2);
    expect((dividers[0] as HTMLElement).style.height).toBe("1px");
  });

  it("StarInline switches between star-inline-wrap, star-inline-balance, and nowrap", () => {
    const { rerender } = render(
      <StarInline data-testid="inline" gap="3" rowGap="1">
        <span>a</span>
      </StarInline>,
    );
    const inline = screen.getByTestId("inline");
    expect(inline).toHaveClass("star-inline-wrap");
    expect(inline.style.columnGap).toBe("var(--star-space-3)");
    expect(inline.style.rowGap).toBe("var(--star-space-1)");

    rerender(
      <StarInline data-testid="inline" balance>
        <span>a</span>
      </StarInline>,
    );
    expect(inline).toHaveClass("star-inline-balance");

    rerender(
      <StarInline data-testid="inline" wrap={false}>
        <span>a</span>
      </StarInline>,
    );
    expect(inline).toHaveClass("flex-nowrap");
  });

  it("StarContainer enforces maxWidth scale, centering, and safeArea inline padding", () => {
    const { rerender } = render(
      <StarContainer data-testid="container" maxWidth="2xl" px="6" safeArea>
        body
      </StarContainer>,
    );
    const container = screen.getByTestId("container");
    expect(container).toHaveClass("mx-auto");
    expect(container.style.maxWidth).toBe("1440px");
    expect(container.style.paddingInlineStart).toBe("max(var(--star-space-6), var(--star-safe-left, 0px))");
    expect(container.style.paddingInlineEnd).toBe("max(var(--star-space-6), var(--star-safe-right, 0px))");

    rerender(
      <StarContainer data-testid="container" maxWidth="full" centered={false}>
        body
      </StarContainer>,
    );
    expect(container).not.toHaveClass("mx-auto");
    expect(container.style.maxWidth).toBe("100%");
  });
});

/* -------------------------------------------------------------------------- */
/*                     6. StarGrid / StarRow / StarCol                        */
/* -------------------------------------------------------------------------- */

describe("P9 StarGrid, StarRow & StarCol", () => {
  it("aliases StarRow directly to StarGrid", () => {
    expect(StarRow).toBe(StarGrid);
  });

  it("defaults to 24 columns in wide mode with gutter 6 and omits gutter vars in condensed mode", () => {
    const { rerender } = render(<StarGrid data-testid="grid" />);
    const grid = screen.getByTestId("grid");
    expect(grid).toHaveClass("star-grid");
    expect(grid).toHaveAttribute("data-grid-mode", "wide");
    expect(grid).toHaveAttribute("data-query-mode", "viewport");
    expect(grid.style.getPropertyValue("--star-grid-cols")).toBe("24");
    expect(grid.style.getPropertyValue("--star-grid-gx")).toBe("var(--star-space-6)");
    expect(grid.style.getPropertyValue("--star-grid-gy")).toBe("var(--star-space-6)");

    rerender(<StarGrid data-testid="grid" mode="condensed" />);
    expect(grid).toHaveAttribute("data-grid-mode", "condensed");
    expect(grid.style.getPropertyValue("--star-grid-gx")).toBe("");
    expect(grid.style.getPropertyValue("--star-grid-gy")).toBe("");
  });

  it("supports tuple/scalar gutter and autoFitMinWidth", () => {
    render(
      <StarGrid data-testid="grid" columns={12} gutter={["4", "8"]} autoFitMinWidth="240px" />,
    );
    const grid = screen.getByTestId("grid");
    expect(grid.style.getPropertyValue("--star-grid-cols")).toBe("12");
    expect(grid.style.getPropertyValue("--star-grid-gx")).toBe("var(--star-space-4)");
    expect(grid.style.getPropertyValue("--star-grid-gy")).toBe("var(--star-space-8)");
    expect(grid.style.gridTemplateColumns).toBe("repeat(auto-fit, minmax(240px, 1fr))");
  });

  it("wraps with .star-grid-container only when queryMode=\"container\"", () => {
    const { container, rerender } = render(
      <StarGrid data-testid="grid" queryMode="container">
        <StarCol span={12}>cell</StarCol>
      </StarGrid>,
    );
    expect(container.querySelector(".star-grid-container")).not.toBeNull();
    expect(screen.getByTestId("grid")).toHaveAttribute("data-query-mode", "container");

    rerender(
      <StarGrid data-testid="grid" queryMode="viewport">
        <StarCol span={12}>cell</StarCol>
      </StarGrid>,
    );
    expect(container.querySelector(".star-grid-container")).toBeNull();
  });

  it("renders aria-hidden guide overlay matching column count when showGuides is true", () => {
    render(<StarGrid data-testid="grid" columns={8} showGuides />);
    const grid = screen.getByTestId("grid");
    const guideLayer = grid.querySelector('[aria-hidden="true"]');
    expect(guideLayer).not.toBeNull();
    expect(guideLayer!.children).toHaveLength(8);
  });

  it("StarCol clamps scalar span/offset, emits responsive data attrs, rowSpan, and subgrid classes", () => {
    const { rerender } = render(
      <StarCol data-testid="col" span={99} offset={-5} rowSpan={3} subgrid>
        a
      </StarCol>,
    );
    const col = screen.getByTestId("col");
    expect(col).toHaveAttribute("data-col-xs", "24");
    expect(col).toHaveAttribute("data-offset-xs", "0");
    expect(col.style.gridRow).toBe("span 3");
    expect(col).toHaveClass("star-subgrid-rows");

    rerender(
      <StarCol
        data-testid="col"
        span={{ xs: 0, sm: 12, lg: 8 }}
        offset={{ md: 2, xl: 30 }}
        subgrid="columns"
      >
        b
      </StarCol>,
    );
    expect(col).toHaveAttribute("data-col-xs", "1");
    expect(col).toHaveAttribute("data-col-sm", "12");
    expect(col).toHaveAttribute("data-col-lg", "8");
    expect(col).toHaveAttribute("data-offset-md", "2");
    expect(col).toHaveAttribute("data-offset-xl", "23");
    expect(col).toHaveClass("star-subgrid-cols");

    rerender(
      <StarCol data-testid="col" subgrid="both">
        c
      </StarCol>,
    );
    expect(col).toHaveClass("star-subgrid-both");
  });
});

/* -------------------------------------------------------------------------- */
/*                       7. ObservatoryScaffold                               */
/* -------------------------------------------------------------------------- */

describe("P9 ObservatoryScaffold", () => {
  it("supporting-pane expanded renders primary and supporting side-by-side", () => {
    render(
      <ObservatoryScaffold
        data-testid="scaffold"
        pattern="supporting-pane"
        previewMode="expanded"
        primary={<p>主画布内容</p>}
        supporting={<p>检查器内容</p>}
        supportingTitle="参数检查"
      />,
    );
    const scaffold = screen.getByTestId("scaffold");
    expect(scaffold).toHaveAttribute("data-scaffold-pattern", "supporting-pane");
    expect(scaffold).toHaveAttribute("data-scaffold-mode", "expanded");
    expect(scaffold.querySelector('[data-scaffold-pane="primary"]')).toHaveTextContent("主画布内容");
    expect(scaffold.querySelector('[data-scaffold-pane="supporting"]')).toHaveTextContent("检查器内容");
    expect(screen.queryByRole("button", { name: "参数检查" })).not.toBeInTheDocument();
  });

  it("supporting-pane compact hides inline supporting and toggles AirlockDrawer", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <ObservatoryScaffold
          data-testid="scaffold"
          pattern="supporting-pane"
          previewMode="compact"
          primary={<p>主画布</p>}
          supporting={<p>抽屉检查器</p>}
          supportingTitle="遥测抽屉"
        />
      </StarProvider>,
    );

    const scaffold = screen.getByTestId("scaffold");
    expect(scaffold).toHaveAttribute("data-scaffold-mode", "compact");
    expect(scaffold.querySelector('[data-scaffold-pane="supporting"]')).toBeNull();

    const trigger = screen.getByRole("button", { name: "遥测抽屉" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "遥测抽屉" });
    expect(dialog).toHaveAttribute("open");
    expect(within(dialog).getByText("抽屉检查器")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "关闭抽屉" }));
    expect(dialog).not.toHaveAttribute("open");
  });

  it("supporting-pane supports controlled supportingOpen / onSupportingOpenChange", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <ObservatoryScaffold
          pattern="supporting-pane"
          previewMode="compact"
          primary={<p>main</p>}
          supporting={<p>inspector</p>}
          supportingTitle="控制抽屉"
          supportingOpen={open}
          onSupportingOpenChange={(next) => {
            spy(next);
            setOpen(next);
          }}
        />
      );
    }
    render(
      <StarProvider>
        <Controlled />
      </StarProvider>,
    );
    await user.click(screen.getByRole("button", { name: "控制抽屉" }));
    expect(spy).toHaveBeenCalledWith(true);
    expect(screen.getByRole("dialog", { name: "控制抽屉" })).toHaveAttribute("open");
  });

  it("list-detail expanded renders both list and detail panes", () => {
    render(
      <ObservatoryScaffold
        data-testid="scaffold"
        pattern="list-detail"
        previewMode="expanded"
        list={<p>星表列表</p>}
        detail={<p>天体详情</p>}
      />,
    );
    const scaffold = screen.getByTestId("scaffold");
    expect(scaffold.querySelector('[data-scaffold-pane="list"]')).toHaveTextContent("星表列表");
    expect(scaffold.querySelector('[data-scaffold-pane="detail"]')).toHaveTextContent("天体详情");
  });

  it("list-detail compact toggles between list and detail with back button", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const { rerender } = render(
      <ObservatoryScaffold
        data-testid="scaffold"
        pattern="list-detail"
        previewMode="compact"
        hasSelection={false}
        onBackToList={onBack}
        list={<p>列表项</p>}
        detail={<p>详情视图</p>}
        backLabel="返回星表"
      />,
    );
    const scaffold = screen.getByTestId("scaffold");
    expect(scaffold.querySelector('[data-scaffold-pane="list"]')).not.toBeNull();
    expect(scaffold.querySelector('[data-scaffold-pane="detail"]')).toBeNull();

    rerender(
      <ObservatoryScaffold
        data-testid="scaffold"
        pattern="list-detail"
        previewMode="compact"
        hasSelection
        onBackToList={onBack}
        list={<p>列表项</p>}
        detail={<p>详情视图</p>}
        backLabel="返回星表"
      />,
    );
    expect(scaffold.querySelector('[data-scaffold-pane="list"]')).toBeNull();
    expect(scaffold.querySelector('[data-scaffold-pane="detail"]')).toHaveTextContent("详情视图");

    await user.click(screen.getByRole("button", { name: "返回星表" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("dashboard layers glass on topBar/navigation chrome and plate on content canvas", () => {
    render(
      <ObservatoryScaffold
        data-testid="scaffold"
        pattern="dashboard"
        previewMode="expanded"
        topBar={<span>顶栏工具</span>}
        navigation={<span>导航轨</span>}
        primary={<span>主仪表盘</span>}
      />,
    );
    const scaffold = screen.getByTestId("scaffold");
    expect(scaffold.querySelector('[data-scaffold-pane="topbar"]')).toHaveAttribute(
      "data-surface",
      "glass",
    );
    expect(scaffold.querySelector('[data-scaffold-pane="navigation"]')).toHaveAttribute(
      "data-surface",
      "glass",
    );
    expect(scaffold.querySelector('[data-scaffold-pane="primary"]')).toHaveAttribute(
      "data-surface",
      "plate",
    );
  });
});

/* -------------------------------------------------------------------------- */
/*             8. ShowcaseHeader, Registry & Barrel Exports                   */
/* -------------------------------------------------------------------------- */

describe("P9 ShowcaseHeader, Registry & Barrel Exports", () => {
  it("ShowcaseHeader desktop density radiogroup switches dataset.starDensity and persists", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <ShowcaseHeader />
      </StarProvider>,
    );

    const group = screen.getByRole("radiogroup", { name: "界面密度" });
    const compactBtn = within(group).getByRole("radio", { name: /紧/ });
    const relaxedBtn = within(group).getByRole("radio", { name: /舒/ });

    await user.click(compactBtn);
    expect(compactBtn).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.dataset.starDensity).toBe("compact");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).density).toBe("compact");

    await user.click(relaxedBtn);
    expect(relaxedBtn).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.dataset.starDensity).toBe("relaxed");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).density).toBe("relaxed");
  });

  it("ShowcaseHeader mobile drawer grid-cols-3 density radiogroup switches density and persists", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <ShowcaseHeader />
      </StarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "展开菜单" }));
    const groups = screen.getAllByRole("radiogroup", { name: "界面密度" });
    const mobileGroup = groups.find((el) => el.classList.contains("grid-cols-3"));
    expect(mobileGroup).toBeDefined();

    const compactBtn = within(mobileGroup!).getByRole("radio", { name: /紧/ });
    await user.click(compactBtn);
    expect(compactBtn).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.dataset.starDensity).toBe("compact");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).density).toBe("compact");
  });

  it("COMPONENT_REGISTRY has >= 123 unique entries, 8 categories, and P9 layout entries", () => {
    expect(COMPONENT_REGISTRY.length).toBeGreaterThanOrEqual(123);

    const ids = COMPONENT_REGISTRY.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(COMPONENT_REGISTRY.length);

    const expectedCategories: ComponentCategory[] = [
      "ambient",
      "core",
      "forms",
      "overlays",
      "data",
      "ai",
      "motion",
      "signature",
    ];
    const actualCategories = new Set(COMPONENT_REGISTRY.map((entry) => entry.category));
    expect(actualCategories.size).toBe(8);
    for (const cat of expectedCategories) {
      expect(actualCategories.has(cat)).toBe(true);
    }

    expect(ids).toContain("star-layout-primitives");
    expect(ids).toContain("star-grid");
    expect(ids).toContain("observatory-scaffold");
  });

  it("barrel export @/components/star-ui exposes P9 layout suite and density APIs", () => {
    expect(StarUI.StarProvider).toBeDefined();
    expect(StarUI.useStarDensity).toBeDefined();
    expect(StarUI.STAR_DENSITIES).toHaveLength(3);
    expect(StarUI.StarBox).toBeDefined();
    expect(StarUI.StarStack).toBeDefined();
    expect(StarUI.StarInline).toBeDefined();
    expect(StarUI.StarContainer).toBeDefined();
    expect(StarUI.StarGrid).toBeDefined();
    expect(StarUI.StarRow).toBe(StarUI.StarGrid);
    expect(StarUI.StarCol).toBeDefined();
    expect(StarUI.ObservatoryScaffold).toBeDefined();
    expect(StarUI.getBreakpointFromWidth).toBeDefined();
    expect(StarUI.getWindowSizeClass).toBeDefined();
    expect(StarUI.resolveResponsiveValue).toBeDefined();
    expect(StarUI.useStarBreakpoint).toBeDefined();
  });
});
