// @ts-expect-error -- @types/node is intentionally absent; Vitest runs in Node and resolves node:fs
import { readdirSync, readFileSync } from "node:fs";
// @ts-expect-error -- @types/node is intentionally absent; Vitest runs in Node and resolves node:path
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  StarProvider,
  useStarDensity,
  useStarMotion,
  useStarSurface,
  useStarTheme,
  type StarDensity,
  type StarSurfaceStyle,
} from "@/components/star-ui/star-provider";
import { PhaseSegmented } from "@/components/star-ui/phase-segmented";
import { LunarSlider } from "@/components/star-ui/lunar-slider";
import { StarChartCode } from "@/components/star-ui/star-chart-code";
import { StarButton } from "@/components/star-ui/star-button";
import { StarInput } from "@/components/star-ui/star-input";
import { StarTextarea } from "@/components/star-ui/star-textarea";
import { OrbitSelect } from "@/components/star-ui/orbit-select";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import { StarMenu } from "@/components/star-ui/star-menu";
import { BeaconAlert } from "@/components/star-ui/beacon-alert";
import { BridgeSidebar } from "@/components/star-ui/bridge-sidebar";
import { DeepSpaceInbox } from "@/components/star-ui/deep-space-inbox";
import { EphemerisSpecs } from "@/components/star-ui/ephemeris-specs";
import { MissionPromptBox } from "@/components/star-ui/mission-prompt-box";
import { ThoughtNebula } from "@/components/star-ui/thought-nebula";
import { TransmissionDeck } from "@/components/star-ui/transmission-deck";
import { ProbeExecutionLog } from "@/components/star-ui/probe-execution-log";
import { ParallaxAccordion, StarCollapsible } from "@/components/star-ui/parallax-accordion";
import { CelestialFrame } from "@/components/star-ui/celestial-frame";
import { GeodesicMap } from "@/components/star-ui/geodesic-map";
import { SplitFlapBoard } from "@/components/star-ui/split-flap-board";
import { ComponentPlayground } from "@/showcase/component-playground";
import { CodeViewer } from "@/showcase/code-viewer";
import { QuickStartSection } from "@/showcase/quick-start";
import { ShowcaseHeader } from "@/showcase/showcase-header";
import { COMPONENT_REGISTRY } from "@/showcase/registry";

const STORAGE_KEY = "star-ui:prefs:v1";
const SURFACE_MODES: StarSurfaceStyle[] = ["void", "glass", "plate"];
const DENSITY_MODES: StarDensity[] = ["compact", "standard", "relaxed"];

function listTsxFiles(dir: string): string[] {
  const entries = readdirSync(dir) as string[];
  return entries
    .filter((entry: string) => entry.endsWith(".tsx"))
    .sort()
    .map((entry: string) => join(dir, entry) as string);
}

function readUtf8(filePath: string): string {
  return readFileSync(filePath, "utf8") as string;
}

const STAR_UI_FILES = listTsxFiles("src/components/star-ui");
const SHOWCASE_FILES = listTsxFiles("src/showcase");
const STAR_TOKENS_CSS = readUtf8("src/styles/star-tokens.css");

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
  delete document.documentElement.dataset.starSurface;
  delete document.documentElement.dataset.starDensity;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
  delete document.documentElement.dataset.starSurface;
  delete document.documentElement.dataset.starDensity;
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*               1. Static Token Purity Anti-Regression Audit                 */
/* -------------------------------------------------------------------------- */

describe("P10 Static Token Purity Anti-Regression Audit", () => {
  it("has zero hardcoded Tailwind semantic palette classes across star-ui and showcase", () => {
    expect(STAR_UI_FILES.length).toBeGreaterThan(100);
    expect(SHOWCASE_FILES.length).toBeGreaterThanOrEqual(15);

    const palettePattern =
      /(bg|text|border|ring|from|to|via|fill|stroke)-(emerald|amber|rose)-\d+/g;
    const violations: string[] = [];

    for (const filePath of [...STAR_UI_FILES, ...SHOWCASE_FILES]) {
      const content = readUtf8(filePath);
      const matches = content.match(palettePattern);
      if (matches) {
        violations.push(`${filePath}: ${matches.join(", ")}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("has zero hardcoded Tailwind border-radius utilities across all star-ui components", () => {
    const radiusPattern = /\brounded-(sm|md|lg|xl|2xl)\b/g;
    const violations: string[] = [];

    for (const filePath of STAR_UI_FILES) {
      const content = readUtf8(filePath);
      const matches = content.match(radiusPattern);
      if (matches) {
        violations.push(`${filePath}: ${matches.join(", ")}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("has zero `in oklch` occurrences across star-tokens.css, star-ui, and showcase", () => {
    const oklchPattern = /in[\s_]oklch/gi;
    const violations: string[] = [];

    if (oklchPattern.test(STAR_TOKENS_CSS)) {
      violations.push("src/styles/star-tokens.css");
    }

    for (const filePath of [...STAR_UI_FILES, ...SHOWCASE_FILES]) {
      const content = readUtf8(filePath);
      if (oklchPattern.test(content)) {
        violations.push(filePath);
      }
    }

    expect(violations).toEqual([]);
  });

  it("wires --star-success, --star-warning, and --star-danger in all 4 semantic status components", () => {
    const migratedFiles = [
      "src/components/star-ui/star-badge.tsx",
      "src/components/star-ui/supernova-toast.tsx",
      "src/components/star-ui/orbital-mention.tsx",
      "src/components/star-ui/mission-kanban.tsx",
    ];

    for (const filePath of migratedFiles) {
      const content = readUtf8(filePath);
      expect(content, `${filePath} missing --star-success`).toContain("--star-success");
      expect(content, `${filePath} missing --star-warning`).toContain("--star-warning");
      expect(content, `${filePath} missing --star-danger`).toContain("--star-danger");
    }
  });
});

/* -------------------------------------------------------------------------- */
/*                  2. Showcase Shell Dogfooding Behavior                     */
/* -------------------------------------------------------------------------- */

describe("P10 Showcase Shell Dogfooding", () => {
  describe("ComponentPlayground", () => {
    it("filters via StarInput, clears via clear button, and shows DeepVoidEmpty on unmatched query", async () => {
      const user = userEvent.setup();
      render(
        <StarProvider>
          <ComponentPlayground />
        </StarProvider>,
      );

      const searchInput = screen.getByRole("searchbox", { name: "检索组件" });
      expect(searchInput.className).toContain("var(--star-control-h-sm)");
      expect(screen.getByText(`${COMPONENT_REGISTRY.length} / ${COMPONENT_REGISTRY.length}`)).toBeInTheDocument();

      await user.type(searchInput, "StarButton");
      expect(searchInput).toHaveValue("StarButton");

      const sidebar = screen.getByRole("complementary", { name: "组件列表" });
      expect(within(sidebar).getByRole("button", { name: /StarButton 流光星轨按钮/ })).toBeInTheDocument();
      expect(within(sidebar).queryByRole("button", { name: /MissionKanban/ })).toBeNull();

      // Clear button from StarInput restores full list
      const clearBtn = screen.getByRole("button", { name: "清空输入" });
      await user.click(clearBtn);
      expect(searchInput).toHaveValue("");
      expect(screen.getByText(`${COMPONENT_REGISTRY.length} / ${COMPONENT_REGISTRY.length}`)).toBeInTheDocument();

      // Unmatched query renders DeepVoidEmpty
      await user.type(searchInput, "zzz-no-such-star-component-404");
      expect(within(sidebar).getByText("未找到匹配组件")).toBeInTheDocument();
      expect(screen.getByText(`0 / ${COMPONENT_REGISTRY.length}`)).toBeInTheDocument();
    });

    it("dogfoods OrbitSelect and LunarSlider(showMoon=false) with zero native <select class='star-select'>", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <StarProvider>
          <ComponentPlayground jumpRequest={{ id: "star-grid", nonce: 1 }} />
        </StarProvider>,
      );

      // Zero legacy native .star-select or <select> elements anywhere in the playground
      expect(container.querySelectorAll("select.star-select")).toHaveLength(0);
      expect(container.querySelectorAll("select")).toHaveLength(0);

      // Locate props inspector panel by its heading
      const paramsHeading = screen.getByText("参数");
      const inspector = paramsHeading.parentElement!;
      expect(inspector).not.toBeNull();

      // OrbitSelect renders as combobox and updates StarGrid live preview
      const modeCombobox = within(inspector).getByRole("combobox", { name: "Carbon 栅格模式" });
      expect(modeCombobox).toHaveTextContent("宽松 (wide)");
      const gridBefore = container.querySelector(".star-grid");
      expect(gridBefore).toHaveAttribute("data-grid-mode", "wide");

      await user.click(modeCombobox);
      const narrowOption = screen.getByRole("option", { name: "紧凑 (narrow)" });
      await user.click(narrowOption);

      expect(modeCombobox).toHaveTextContent("紧凑 (narrow)");
      expect(container.querySelector(".star-grid")).toHaveAttribute("data-grid-mode", "narrow");

      // LunarSlider renders with showMoon={false}: no moon SVG (viewBox 0 0 100 100) and updates cleanly
      const rangeInput = within(inspector).getByLabelText("容器宽度 (px)") as HTMLInputElement;
      expect(rangeInput.type).toBe("range");
      expect(rangeInput.value).toBe("760");

      const sliderWrapper = rangeInput.closest('[data-orientation="horizontal"]')!;
      expect(sliderWrapper).not.toBeNull();
      expect(sliderWrapper.querySelector("svg")).toBeNull();
      expect(inspector.querySelector('svg[viewBox="0 0 100 100"]')).toBeNull();

      fireEvent.change(rangeInput, { target: { value: "520" } });
      expect(rangeInput.value).toBe("520");
      expect(within(sliderWrapper as HTMLElement).getByText("520")).toBeInTheDocument();
    });
  });

  describe("CodeViewer", () => {
    it("renders via StarChartCode with PhaseSegmented toggle, lazy loadSource, and StarCopyButton", async () => {
      const user = userEvent.setup();
      let resolveSource!: (value: string) => void;
      const loadSource = vi.fn(
        () =>
          new Promise<string>((resolve) => {
            resolveSource = resolve;
          }),
      );

      const { container } = render(
        <StarProvider>
          <CodeViewer
            fileName="src/components/star-ui/p10-demo-widget.tsx"
            usageCode={`import { Demo } from "@/components/star-ui/demo";\nexport const x = <Demo />;`}
            loadSource={loadSource}
          />
        </StarProvider>,
      );

      // Mounted inside StarChartCode's .star-surface-panel
      const panel = container.querySelector(".star-surface-panel");
      expect(panel).not.toBeNull();

      // PhaseSegmented radiogroup
      const viewSwitch = screen.getByRole("radiogroup", { name: "代码视图切换" });
      const usageRadio = within(viewSwitch).getByRole("radio", { name: "用法示例" });
      const sourceRadio = within(viewSwitch).getByRole("radio", { name: "完整源码" });
      expect(usageRadio).toHaveAttribute("aria-checked", "true");
      expect(sourceRadio).toHaveAttribute("aria-checked", "false");
      expect(loadSource).not.toHaveBeenCalled();

      // StarCopyButton is present
      expect(screen.getByRole("button", { name: "复制" })).toBeInTheDocument();

      // Switching to source triggers lazy loadSource and renders bodyOverride loader
      await user.click(sourceRadio);
      expect(sourceRadio).toHaveAttribute("aria-checked", "true");
      expect(loadSource).toHaveBeenCalledTimes(1);
      expect(screen.getByText("正在加载组件源码...")).toBeInTheDocument();

      resolveSource("export function P10DemoWidget() { return <div>ready</div>; }");
      await waitFor(() => {
        expect(screen.getByText(/P10DemoWidget/)).toBeInTheDocument();
      });
      expect(screen.queryByText("正在加载组件源码...")).toBeNull();
    });
  });

  describe("QuickStartSection", () => {
    it("renders 2 StarChartCode panels with defaultSurface/defaultDensity snippet and copies runnable install command", async () => {
      const user = userEvent.setup();
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText },
      });

      const { container } = render(
        <StarProvider>
          <QuickStartSection />
        </StarProvider>,
      );

      const panels = container.querySelectorAll(".star-surface-panel");
      expect(panels).toHaveLength(2);

      // Panel 1: install terminal command
      expect(panels[0].textContent).toContain("install");
      expect(panels[0].textContent).toContain("pnpm add motion lucide-react clsx tailwind-merge");

      // Panel 2: src/App.tsx snippet with defaultSurface="glass" and defaultDensity="standard"
      expect(panels[1].textContent).toContain("src/App.tsx");
      expect(panels[1].textContent).toContain('defaultSurface="glass"');
      expect(panels[1].textContent).toContain('defaultDensity="standard"');

      // Copy button in terminal panel copies exact runnable command (no leading "$ ")
      const copyBtn = within(panels[0] as HTMLElement).getByRole("button", { name: "复制" });
      await user.click(copyBtn);

      expect(writeText).toHaveBeenCalledTimes(1);
      const copied = writeText.mock.calls[0][0] as string;
      expect(copied).toBe("pnpm add motion lucide-react clsx tailwind-merge");
      expect(copied.startsWith("$")).toBe(false);
    });
  });

  describe("ShowcaseHeader", () => {
    it("uses PhaseSegmented with ArrowRight switching, StarButton for ⌘K, and non-modal .star-surface-panel mobile drawer", async () => {
      const user = userEvent.setup();
      const onOpenCommand = vi.fn();

      const { container } = render(
        <StarProvider
          defaultMotionLevel="standard"
          defaultSurface="void"
          defaultDensity="compact"
        >
          <ShowcaseHeader onOpenCommand={onOpenCommand} />
        </StarProvider>,
      );

      // Desktop ⌘K button uses StarButton
      const cmdButtons = screen.getAllByRole("button", { name: "打开命令面板" });
      const desktopCmdBtn = cmdButtons.find((btn) => btn.textContent?.includes("⌘K"));
      expect(desktopCmdBtn).toBeDefined();
      expect(desktopCmdBtn!.className).toContain("var(--star-control-h-sm)");
      await user.click(desktopCmdBtn!);
      expect(onOpenCommand).toHaveBeenCalledTimes(1);

      // Desktop PhaseSegmented radiogroups support keyboard ArrowRight switching
      const motionGroup = screen.getByRole("radiogroup", { name: "动效强度" });
      const motionStandard = within(motionGroup).getByRole("radio", { name: "标准" });
      motionStandard.focus();
      await user.keyboard("{ArrowRight}");
      expect(document.documentElement.dataset.starMotion).toBe("vivid");
      expect(within(motionGroup).getByRole("radio", { name: "澎湃" })).toHaveAttribute("aria-checked", "true");

      const surfaceGroup = screen.getByRole("radiogroup", { name: "表面材质" });
      const surfaceVoid = within(surfaceGroup).getByRole("radio", { name: "无界星图 材质" });
      surfaceVoid.focus();
      await user.keyboard("{ArrowRight}");
      expect(document.documentElement.dataset.starSurface).toBe("glass");
      expect(within(surfaceGroup).getByRole("radio", { name: "星穹玻璃 材质" })).toHaveAttribute(
        "aria-checked",
        "true",
      );

      const densityGroup = screen.getByRole("radiogroup", { name: "界面密度" });
      const densityCompact = within(densityGroup).getByRole("radio", { name: "紧凑观测 密度" });
      densityCompact.focus();
      await user.keyboard("{ArrowRight}");
      expect(document.documentElement.dataset.starDensity).toBe("standard");
      expect(within(densityGroup).getByRole("radio", { name: "标准巡航 密度" })).toHaveAttribute(
        "aria-checked",
        "true",
      );

      // Mobile drawer opens as inline non-modal .star-surface-panel
      await user.click(screen.getByRole("button", { name: "展开菜单" }));
      const mobileDrawer = container.querySelector('header .star-surface-panel[data-surface="glass"]');
      expect(mobileDrawer).not.toBeNull();
      expect(container.querySelector("dialog")).toBeNull();
      expect(mobileDrawer).not.toHaveAttribute("aria-modal", "true");

      // Mobile radiogroups also use PhaseSegmented with ArrowRight switching
      const mobileMotionGroup = within(mobileDrawer as HTMLElement).getByRole("radiogroup", {
        name: "动效强度",
      });
      const mobileVivid = within(mobileMotionGroup).getByRole("radio", { name: "澎湃" });
      mobileVivid.focus();
      await user.keyboard("{ArrowRight}");
      expect(document.documentElement.dataset.starMotion).toBe("reduced");

      const mobileSurfaceGroup = within(mobileDrawer as HTMLElement).getByRole("radiogroup", {
        name: "表面材质",
      });
      const mobileGlass = within(mobileSurfaceGroup).getByRole("radio", { name: "星穹玻璃 材质" });
      mobileGlass.focus();
      await user.keyboard("{ArrowRight}");
      expect(document.documentElement.dataset.starSurface).toBe("plate");

      const mobileDensityGroup = within(mobileDrawer as HTMLElement).getByRole("radiogroup", {
        name: "界面密度",
      });
      const mobileStandard = within(mobileDensityGroup).getByRole("radio", { name: "标准巡航 密度" });
      mobileStandard.focus();
      await user.keyboard("{ArrowRight}");
      expect(document.documentElement.dataset.starDensity).toBe("relaxed");
    });
  });

  describe("Backward-Compatible Component Enhancements", () => {
    it("PhaseSegmented supports size='xs' and forwards per-item ariaLabel and title to button", () => {
      render(
        <StarProvider>
          <PhaseSegmented
            size="xs"
            ariaLabel="轨域档位"
            defaultValue="leo"
            items={[
              { value: "leo", label: "低轨", ariaLabel: "低地球轨道档位", title: "Low Earth Orbit" },
              { value: "geo", label: "同步", ariaLabel: "地球同步轨道档位", title: "Geostationary Orbit" },
            ]}
          />
        </StarProvider>,
      );

      const group = screen.getByRole("radiogroup", { name: "轨域档位" });
      expect(group.className).toContain("p-0.5");

      const leoBtn = within(group).getByRole("radio", { name: "低地球轨道档位" });
      const geoBtn = within(group).getByRole("radio", { name: "地球同步轨道档位" });
      expect(leoBtn).toHaveAttribute("title", "Low Earth Orbit");
      expect(geoBtn).toHaveAttribute("title", "Geostationary Orbit");
      expect(leoBtn.className).toContain("h-6");
    });

    it("LunarSlider hides moon SVG and formats readout when showMoon={false}, while default keeps moon SVG", () => {
      const onChange = vi.fn();
      const { container, rerender } = render(
        <StarProvider>
          <LunarSlider label="月相" value={50} onChange={onChange} />
        </StarProvider>,
      );

      // Default showMoon=true renders moon SVG and lunar phase label
      expect(container.querySelector('svg[viewBox="0 0 100 100"]')).not.toBeNull();
      expect(screen.getByText("Full Moon")).toBeInTheDocument();

      // showMoon={false} hides moon SVG & phase labels, uses formatValue
      rerender(
        <StarProvider>
          <LunarSlider
            label="容器宽度"
            min={320}
            max={960}
            step={40}
            value={640}
            showMoon={false}
            formatValue={(v) => `${v}px`}
            onChange={onChange}
          />
        </StarProvider>,
      );

      expect(container.querySelector("svg")).toBeNull();
      expect(screen.queryByText("Full Moon")).toBeNull();
      expect(screen.getByText("640px")).toBeInTheDocument();

      const input = screen.getByLabelText("容器宽度") as HTMLInputElement;
      expect(input).toHaveAttribute("aria-valuetext", "640px");
      fireEvent.change(input, { target: { value: "720" } });
      expect(onChange).toHaveBeenCalledWith(720);
    });

    it("StarChartCode supports headerLeft, headerRight, and bodyOverride slots", () => {
      const { container, rerender } = render(
        <StarProvider>
          <StarChartCode
            fileName="telemetry.ts"
            language="ts"
            code="export const ok = true;"
            headerLeft={<span data-testid="left-slot">LEFT</span>}
            headerRight={<span data-testid="right-slot">RIGHT</span>}
            bodyOverride={<div data-testid="body-override">Custom viewport body</div>}
          />
        </StarProvider>,
      );

      expect(screen.getByTestId("left-slot")).toHaveTextContent("LEFT");
      expect(screen.getByTestId("right-slot")).toHaveTextContent("RIGHT");
      expect(screen.getByTestId("body-override")).toHaveTextContent("Custom viewport body");
      expect(container.querySelector("pre")).toBeNull();

      rerender(
        <StarProvider>
          <StarChartCode
            fileName="telemetry.ts"
            language="ts"
            code="export const ok = true;"
            headerLeft={<span data-testid="left-slot">LEFT</span>}
            headerRight={<span data-testid="right-slot">RIGHT</span>}
          />
        </StarProvider>,
      );
      expect(screen.queryByTestId("body-override")).toBeNull();
      expect(container.querySelector("pre")).not.toBeNull();
    });
  });
});

/* -------------------------------------------------------------------------- */
/*             3. P9 Density Wiring Verification (9 Core Controls)            */
/* -------------------------------------------------------------------------- */

describe("P10 P9 Density Wiring Verification (9 Core Controls)", () => {
  const DENSITY_TOKEN_RE = /--star-control-h-|--star-density-scale/;

  it("statically wires --star-control-h-* or --star-density-scale in all 9 core control files", () => {
    const controlFiles = [
      "src/components/star-ui/star-button.tsx",
      "src/components/star-ui/star-input.tsx",
      "src/components/star-ui/star-textarea.tsx",
      "src/components/star-ui/orbit-select.tsx",
      "src/components/star-ui/orbit-tabs.tsx",
      "src/components/star-ui/phase-segmented.tsx",
      "src/components/star-ui/star-menu.tsx",
      "src/components/star-ui/bridge-sidebar.tsx",
      "src/components/star-ui/mission-prompt-box.tsx",
    ];

    for (const filePath of controlFiles) {
      expect(readUtf8(filePath), `${filePath} missing P9 density token wiring`).toMatch(
        DENSITY_TOKEN_RE,
      );
    }
  });

  it.each(DENSITY_MODES)(
    "renders all 9 core controls cleanly under defaultDensity='%s' with density CSS var classes",
    (density) => {
      const { container } = render(
        <StarProvider defaultDensity={density}>
          <div data-testid="density-suite">
            <StarButton data-testid="ctrl-button">发射</StarButton>
            <StarInput aria-label="轨道代号" data-testid="ctrl-input" />
            <StarTextarea aria-label="航行日志" data-testid="ctrl-textarea" />
            <OrbitSelect
              aria-label="选择星区"
              options={[
                { value: "orion", label: "猎户座" },
                { value: "lyra", label: "天琴座" },
              ]}
              defaultValue="orion"
            />
            <OrbitTabs
              ariaLabel="遥测标签"
              items={[
                { id: "a", label: "光谱", content: <span>光谱数据</span> },
                { id: "b", label: "轨道", content: <span>轨道数据</span> },
              ]}
            />
            <PhaseSegmented
              ariaLabel="推进档位"
              defaultValue="cruise"
              items={[
                { value: "idle", label: "待机" },
                { value: "cruise", label: "巡航" },
              ]}
            />
            <StarMenu
              defaultOpen
              ariaLabel="操作菜单"
              trigger={<button type="button">打开菜单</button>}
              items={[
                { type: "item", id: "inspect", label: "检查遥测" },
                { type: "item", id: "sync", label: "同步星历" },
              ]}
            />
            <BridgeSidebar
              groups={[
                {
                  id: "nav",
                  title: "航行",
                  items: [{ id: "bridge", label: "舰桥总览" }],
                },
              ]}
              activeId="bridge"
            />
            <MissionPromptBox onSubmit={() => {}} />
          </div>
        </StarProvider>,
      );

      expect(document.documentElement.dataset.starDensity).toBe(density);

      // 1. StarButton
      expect(screen.getByTestId("ctrl-button").className).toMatch(DENSITY_TOKEN_RE);

      // 2. StarInput
      expect(screen.getByTestId("ctrl-input").className).toMatch(DENSITY_TOKEN_RE);

      // 3. StarTextarea
      expect(screen.getByTestId("ctrl-textarea").className).toMatch(DENSITY_TOKEN_RE);

      // 4. OrbitSelect
      const selectTrigger = screen.getByRole("combobox", { name: "选择星区" });
      expect(selectTrigger.className).toMatch(DENSITY_TOKEN_RE);

      // 5. OrbitTabs
      const tabsTab = screen.getByRole("tab", { name: "光谱" });
      expect(tabsTab.className).toMatch(DENSITY_TOKEN_RE);

      // 6. PhaseSegmented
      const segRadio = screen.getByRole("radio", { name: "巡航" });
      expect(segRadio.className).toMatch(DENSITY_TOKEN_RE);

      // 7. StarMenu (portaled via OrbitalLayer into document.body)
      const menu = screen.getByRole("menu", { name: "操作菜单" });
      expect(menu.className).toMatch(DENSITY_TOKEN_RE);
      const menuItem = within(menu).getByRole("menuitem", { name: "检查遥测" });
      expect(menuItem.className).toMatch(DENSITY_TOKEN_RE);

      // 8. BridgeSidebar
      const sidebar = container.querySelector("aside.star-surface-panel")!;
      expect(sidebar).not.toBeNull();
      expect(sidebar.innerHTML).toMatch(DENSITY_TOKEN_RE);

      // 9. MissionPromptBox
      const promptForm = container.querySelector("form.star-surface-panel")!;
      expect(promptForm).not.toBeNull();
      expect(promptForm.className).toMatch(DENSITY_TOKEN_RE);
    },
  );
});

/* -------------------------------------------------------------------------- */
/*          4. P5 Surface Material Coverage (12 Upgraded Panels)              */
/* -------------------------------------------------------------------------- */

describe("P10 P5 Surface Material Coverage (All 12 Upgraded Panels)", () => {
  const panelCases: Array<{
    name: string;
    renderPanel: (surface: StarSurfaceStyle) => React.ReactElement;
  }> = [
    {
      name: "1. BeaconAlert",
      renderPanel: (surface) => (
        <BeaconAlert surface={surface} title="深空信标" description="信道正常" />
      ),
    },
    {
      name: "2. BridgeSidebar",
      renderPanel: (surface) => (
        <BridgeSidebar
          surface={surface}
          groups={[{ id: "g1", items: [{ id: "home", label: "舰桥" }] }]}
          activeId="home"
        />
      ),
    },
    {
      name: "3. DeepSpaceInbox",
      renderPanel: (surface) => (
        <DeepSpaceInbox
          surface={surface}
          defaultOpen
          defaultNotifications={[
            { id: "n1", title: "轨道校准完成", description: "偏心率误差 < 0.001", severity: "success" },
          ]}
        />
      ),
    },
    {
      name: "4. EphemerisSpecs",
      renderPanel: (surface) => (
        <EphemerisSpecs
          surface={surface}
          title="星历参数"
          items={[
            { label: "赤经", value: "05h 55m 10s", mono: true },
            { label: "视星等", value: "+0.50", mono: true },
          ]}
        />
      ),
    },
    {
      name: "5. MissionPromptBox",
      renderPanel: (surface) => (
        <MissionPromptBox surface={surface} onSubmit={() => {}} />
      ),
    },
    {
      name: "6. ThoughtNebula",
      renderPanel: (surface) => (
        <ThoughtNebula surface={surface} status="done" title="推演完成" durationMs={420}>
          <p>已完成轨道收敛校验</p>
        </ThoughtNebula>
      ),
    },
    {
      name: "7. TransmissionDeck",
      renderPanel: (surface) => (
        <TransmissionDeck
          surface={surface}
          transmissions={[
            {
              id: "tx-1",
              frequency: "1420.4 MHz",
              callsign: "VOYAGER-1",
              timestamp: "03:21 UTC",
              signalStrength: 86,
              title: "氢线遥测帧",
              body: "星际介质磁场读数稳定。",
              tone: "info",
            },
          ]}
        />
      ),
    },
    {
      name: "8. ProbeExecutionLog",
      renderPanel: (surface) => (
        <ProbeExecutionLog
          surface={surface}
          calls={[
            { id: "c1", name: "fetchEphemeris", status: "success", durationMs: 120 },
          ]}
        />
      ),
    },
    {
      name: "9a. ParallaxAccordion (separated)",
      renderPanel: (surface) => (
        <ParallaxAccordion
          surface={surface}
          variant="separated"
          items={[{ id: "acc-1", title: "深空阵列", content: "校准参数说明" }]}
        />
      ),
    },
    {
      name: "9b. ParallaxAccordion (bordered)",
      renderPanel: (surface) => (
        <ParallaxAccordion
          surface={surface}
          variant="bordered"
          items={[{ id: "acc-2", title: "推进系统", content: "离子引擎状态" }]}
        />
      ),
    },
    {
      name: "9c. StarCollapsible",
      renderPanel: (surface) => (
        <StarCollapsible surface={surface} trigger="展开遥测明细">
          <span>遥测明细内容</span>
        </StarCollapsible>
      ),
    },
    {
      name: "10. CelestialFrame",
      renderPanel: (surface) => (
        <CelestialFrame surface={surface} cornerLabel="CAM-01">
          <div>观测视口</div>
        </CelestialFrame>
      ),
    },
    {
      name: "11. GeodesicMap",
      renderPanel: (surface) => <GeodesicMap surface={surface} animated={false} />,
    },
    {
      name: "12. SplitFlapBoard",
      renderPanel: (surface) => <SplitFlapBoard surface={surface} value="ORBIT 01" label="航站屏" />,
    },
  ];

  it.each(panelCases)(
    "$name mounts .star-surface-panel with matching data-surface for void, glass, and plate",
    ({ renderPanel }) => {
      for (const mode of SURFACE_MODES) {
        const { baseElement, unmount } = render(
          <StarProvider defaultSurface="glass">
            {renderPanel(mode)}
          </StarProvider>,
        );

        const matchingPanel = baseElement.querySelector(
          `.star-surface-panel[data-surface="${mode}"]`,
        );
        expect(
          matchingPanel,
          `Expected .star-surface-panel[data-surface="${mode}"] to mount`,
        ).not.toBeNull();

        unmount();
      }
    },
  );

  it("keeps StarProvider localStorage (star-ui:prefs:v1) 4-axis persistence contract intact", async () => {
    const user = userEvent.setup();

    function FourAxisHarness() {
      const { theme, setTheme } = useStarTheme();
      const { motionLevel, setMotionLevel } = useStarMotion();
      const { surface, setSurface } = useStarSurface();
      const { density, setDensity } = useStarDensity();
      return (
        <div>
          <span data-testid="state">{`${theme}|${motionLevel}|${surface}|${density}`}</span>
          <button type="button" onClick={() => setTheme("nebula")}>
            set-theme
          </button>
          <button type="button" onClick={() => setMotionLevel("vivid")}>
            set-motion
          </button>
          <button type="button" onClick={() => setSurface("plate")}>
            set-surface
          </button>
          <button type="button" onClick={() => setDensity("compact")}>
            set-density
          </button>
        </div>
      );
    }

    const first = render(
      <StarProvider>
        <FourAxisHarness />
      </StarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "set-theme" }));
    await user.click(screen.getByRole("button", { name: "set-motion" }));
    await user.click(screen.getByRole("button", { name: "set-surface" }));
    await user.click(screen.getByRole("button", { name: "set-density" }));

    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}")).toEqual({
      theme: "nebula",
      motionLevel: "vivid",
      surface: "plate",
      density: "compact",
    });

    first.unmount();
    delete document.documentElement.dataset.starTheme;
    delete document.documentElement.dataset.starMotion;
    delete document.documentElement.dataset.starSurface;
    delete document.documentElement.dataset.starDensity;

    render(
      <StarProvider
        defaultTheme="deep-space"
        defaultMotionLevel="standard"
        defaultSurface="glass"
        defaultDensity="standard"
      >
        <FourAxisHarness />
      </StarProvider>,
    );

    expect(screen.getByTestId("state")).toHaveTextContent("nebula|vivid|plate|compact");
    expect(document.documentElement.dataset.starTheme).toBe("nebula");
    expect(document.documentElement.dataset.starMotion).toBe("vivid");
    expect(document.documentElement.dataset.starSurface).toBe("plate");
    expect(document.documentElement.dataset.starDensity).toBe("compact");
  });
});
