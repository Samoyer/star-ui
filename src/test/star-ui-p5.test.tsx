import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  STAR_SURFACES,
  StarProvider,
  useStarSurface,
  type StarSurfaceStyle,
} from "@/components/star-ui/star-provider";
import { ShowcaseHeader } from "@/showcase/showcase-header";
import { Plate } from "@/showcase/plate";
import { StarCard } from "@/components/star-ui/star-card";
import {
  MissionKanban,
  type MissionKanbanCard,
  type MissionKanbanColumn,
} from "@/components/star-ui/mission-kanban";
import {
  FleetAssigner,
  type FleetAssignerItem,
} from "@/components/star-ui/fleet-assigner";
import { OrbitalSplitter } from "@/components/star-ui/orbital-splitter";
import {
  SectorFileTree,
  type SectorTreeNode,
} from "@/components/star-ui/sector-file-tree";
import {
  StarBarChart,
  StarDonutChart,
  StarLineChart,
  StarRadarChart,
} from "@/components/star-ui/star-charts";
import { StarAlmanacCalendar } from "@/components/star-ui/star-almanac-calendar";
import { CatalogTable, type CatalogColumn } from "@/components/star-ui/catalog-table";
import { SpectrumDiffViewer } from "@/components/star-ui/spectrum-diff-viewer";
import { StarChartCode } from "@/components/star-ui/star-chart-code";
import { CATEGORY_LABELS, COMPONENT_REGISTRY } from "@/showcase/registry";

const STORAGE_KEY = "star-ui:prefs:v1";

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.starSurface;
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
});

afterEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.starSurface;
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
  vi.restoreAllMocks();
});

function SurfaceProbe() {
  const { surface, setSurface, surfaces } = useStarSurface();
  return (
    <div>
      <span data-testid="surface-value">{surface}</span>
      <span data-testid="surface-count">{surfaces.length}</span>
      {surfaces.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setSurface(item.id)}
        >
          set-{item.id}
        </button>
      ))}
    </div>
  );
}

const KANBAN_COLUMNS: MissionKanbanColumn[] = [
  { id: "queued", title: "待发射", tone: "neutral", wipLimit: 3 },
  { id: "orbit", title: "在轨", tone: "accent", wipLimit: 2 },
  { id: "done", title: "已回收", tone: "emerald" },
];

const KANBAN_CARDS: MissionKanbanCard[] = [
  { id: "c1", columnId: "queued", title: "校准深空接收机", priority: "high" },
  { id: "c2", columnId: "orbit", title: "同步拉格朗日星历", priority: "normal" },
];

const FLEET_ITEMS: FleetAssignerItem[] = [
  { id: "sat-1", label: "北辰一号", meta: "LEO" },
  { id: "sat-2", label: "天权二号", meta: "MEO" },
  { id: "sat-3", label: "摇光三号", meta: "GEO" },
];

const TREE_NODES: SectorTreeNode[] = [
  {
    id: "sector-a",
    label: "猎户星域",
    type: "folder",
    children: [
      { id: "star-1", label: "参宿四.cfg", type: "file" },
      { id: "star-2", label: "参宿七.cfg", type: "file" },
    ],
  },
];

interface CatalogRow {
  id: string;
  name: string;
  mag: number;
}

const CATALOG_COLUMNS: CatalogColumn<CatalogRow>[] = [
  { key: "name", header: "星名", cell: (r) => r.name },
  { key: "mag", header: "星等", align: "right", cell: (r) => r.mag.toFixed(2) },
];

const CATALOG_ROWS: CatalogRow[] = [
  { id: "sirius", name: "天狼星", mag: -1.46 },
  { id: "vega", name: "织女星", mag: 0.03 },
];

/* -------------------------------------------------------------------------- */
/*                          Registry & Shell Baseline                         */
/* -------------------------------------------------------------------------- */

describe("P5 Registry & Plate Shell", () => {
  it("preserves at least 114 unique registry entries, 8 categories, and StarCard in core", () => {
    expect(COMPONENT_REGISTRY.length).toBeGreaterThanOrEqual(114);
    const ids = new Set(COMPONENT_REGISTRY.map((entry) => entry.id));
    expect(ids.size).toBe(COMPONENT_REGISTRY.length);
    expect(new Set(COMPONENT_REGISTRY.map((entry) => entry.category)).size).toBe(8);
    expect(CATEGORY_LABELS.core).toBe("基础交互");
    const starCard = COMPONENT_REGISTRY.find((entry) => entry.name === "StarCard");
    expect(starCard?.category).toBe("core");
  });

  it("renders non-bare Plate with .star-surface-panel and corner-opacity marks", () => {
    const { container, rerender } = render(
      <Plate fig="01" title="星图" name="StarAtlas" meta="P5">
        <div>标本内容</div>
      </Plate>,
    );
    const stage = container.querySelector(".star-surface-panel");
    expect(stage).not.toBeNull();
    const cornerMarks = stage!.querySelectorAll('[aria-hidden="true"]');
    expect(cornerMarks).toHaveLength(4);
    cornerMarks.forEach((mark) => {
      // jsdom/cssstyle evaluates var(--star-corner-opacity) on numeric `opacity` as NaN;
      // verify the inline opacity declaration is emitted by Plate (valid in real browsers).
      expect(mark.getAttribute("style")).toMatch(/opacity:/i);
    });

    rerender(
      <Plate fig="01" title="星图" name="StarAtlas" meta="P5" bare>
        <div>裸排内容</div>
      </Plate>,
    );
    expect(container.querySelector(".star-surface-panel")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                       StarProvider & useStarSurface                        */
/* -------------------------------------------------------------------------- */

describe("P5 StarProvider & useStarSurface", () => {
  it("defaults to surface='glass' and syncs documentElement.dataset.starSurface", () => {
    render(
      <StarProvider>
        <SurfaceProbe />
      </StarProvider>,
    );
    expect(screen.getByTestId("surface-value")).toHaveTextContent("glass");
    expect(screen.getByTestId("surface-count")).toHaveTextContent("3");
    expect(document.documentElement.dataset.starSurface).toBe("glass");
    expect(STAR_SURFACES.map((s) => s.id)).toEqual(["void", "glass", "plate"]);
  });

  it("supports custom defaultSurface='void'", () => {
    render(
      <StarProvider defaultSurface="void">
        <SurfaceProbe />
      </StarProvider>,
    );
    expect(screen.getByTestId("surface-value")).toHaveTextContent("void");
    expect(document.documentElement.dataset.starSurface).toBe("void");
  });

  it("switches between void, glass, and plate and persists to star-ui:prefs:v1", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider defaultTheme="observatory" defaultMotionLevel="vivid">
        <SurfaceProbe />
      </StarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "set-void" }));
    expect(screen.getByTestId("surface-value")).toHaveTextContent("void");
    expect(document.documentElement.dataset.starSurface).toBe("void");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}")).toEqual({
      theme: "observatory",
      motionLevel: "vivid",
      surface: "void",
    });

    await user.click(screen.getByRole("button", { name: "set-plate" }));
    expect(screen.getByTestId("surface-value")).toHaveTextContent("plate");
    expect(document.documentElement.dataset.starSurface).toBe("plate");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}")).toEqual({
      theme: "observatory",
      motionLevel: "vivid",
      surface: "plate",
    });

    await user.click(screen.getByRole("button", { name: "set-glass" }));
    expect(screen.getByTestId("surface-value")).toHaveTextContent("glass");
    expect(document.documentElement.dataset.starSurface).toBe("glass");
  });

  it("parses legacy { theme, motionLevel } prefs without surface safely", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ theme: "nebula", motionLevel: "reduced" }),
    );
    render(
      <StarProvider defaultSurface="glass">
        <SurfaceProbe />
      </StarProvider>,
    );
    expect(screen.getByTestId("surface-value")).toHaveTextContent("glass");
    expect(document.documentElement.dataset.starTheme).toBe("nebula");
    expect(document.documentElement.dataset.starMotion).toBe("reduced");
    expect(document.documentElement.dataset.starSurface).toBe("glass");
  });

  it("ignores invalid stored surface values and falls back to defaultSurface", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ theme: "orbital", motionLevel: "standard", surface: "unknown-mat" }),
    );
    render(
      <StarProvider defaultSurface="plate">
        <SurfaceProbe />
      </StarProvider>,
    );
    expect(screen.getByTestId("surface-value")).toHaveTextContent("plate");
    expect(document.documentElement.dataset.starSurface).toBe("plate");
  });

  it("provides safe fallback surface='glass' outside StarProvider", async () => {
    const user = userEvent.setup();
    render(<SurfaceProbe />);
    expect(screen.getByTestId("surface-value")).toHaveTextContent("glass");
    expect(screen.getByTestId("surface-count")).toHaveTextContent("3");
    await user.click(screen.getByRole("button", { name: "set-void" }));
    expect(screen.getByTestId("surface-value")).toHaveTextContent("glass");
  });
});

/* -------------------------------------------------------------------------- */
/*                               ShowcaseHeader                               */
/* -------------------------------------------------------------------------- */

describe("P5 ShowcaseHeader Surface Selector", () => {
  it("toggles surface via desktop radiogroup (无界/玻璃/实底) and updates aria-checked + dataset", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider defaultSurface="glass">
        <ShowcaseHeader />
      </StarProvider>,
    );

    const group = screen.getByRole("radiogroup", { name: "表面材质" });
    const voidRadio = within(group).getByRole("radio", { name: "无界星图 材质" });
    const glassRadio = within(group).getByRole("radio", { name: "星穹玻璃 材质" });
    const plateRadio = within(group).getByRole("radio", { name: "观测实底 材质" });

    expect(voidRadio).toHaveTextContent("无界");
    expect(glassRadio).toHaveTextContent("玻璃");
    expect(plateRadio).toHaveTextContent("实底");
    expect(glassRadio).toHaveAttribute("aria-checked", "true");
    expect(voidRadio).toHaveAttribute("aria-checked", "false");
    expect(plateRadio).toHaveAttribute("aria-checked", "false");

    await user.click(voidRadio);
    expect(document.documentElement.dataset.starSurface).toBe("void");
    expect(voidRadio).toHaveAttribute("aria-checked", "true");
    expect(glassRadio).toHaveAttribute("aria-checked", "false");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}").surface).toBe("void");

    await user.click(plateRadio);
    expect(document.documentElement.dataset.starSurface).toBe("plate");
    expect(plateRadio).toHaveAttribute("aria-checked", "true");
    expect(voidRadio).toHaveAttribute("aria-checked", "false");
  });

  it("toggles surface via mobile drawer grid-cols-3 selector", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider defaultSurface="glass">
        <ShowcaseHeader />
      </StarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "展开菜单" }));
    const groups = screen.getAllByRole("radiogroup", { name: "表面材质" });
    expect(groups).toHaveLength(2);
    const mobileGroup = groups[1];
    expect(mobileGroup.className).toContain("grid-cols-3");

    const mobileVoid = within(mobileGroup).getByRole("radio", { name: "无界星图 材质" });
    const mobileGlass = within(mobileGroup).getByRole("radio", { name: "星穹玻璃 材质" });
    const mobilePlate = within(mobileGroup).getByRole("radio", { name: "观测实底 材质" });

    expect(mobileGlass).toHaveAttribute("aria-checked", "true");
    await user.click(mobileVoid);
    expect(document.documentElement.dataset.starSurface).toBe("void");
    expect(mobileVoid).toHaveAttribute("aria-checked", "true");
    expect(mobileGlass).toHaveAttribute("aria-checked", "false");

    await user.click(mobilePlate);
    expect(document.documentElement.dataset.starSurface).toBe("plate");
    expect(mobilePlate).toHaveAttribute("aria-checked", "true");
  });
});

/* -------------------------------------------------------------------------- */
/*                     Per-Component Surface Override (10)                    */
/* -------------------------------------------------------------------------- */

describe("P5 Panel Surface Overrides (All 10 Components)", () => {
  it("1. StarCard applies .star-surface-panel, data-surface, and corner fiducial brackets in void/glass only", () => {
    const { container, rerender } = render(
      <StarProvider defaultSurface="glass" defaultTheme="deep-space">
        <StarCard surface="void" data-testid="card">
          星卡内容
        </StarCard>
      </StarProvider>,
    );
    const card = screen.getByTestId("card");
    expect(card).toHaveClass("star-surface-panel");
    expect(card).toHaveAttribute("data-surface", "void");
    const corners = container.querySelector('[data-star-card-corners="void"]');
    expect(corners).not.toBeNull();
    // jsdom/cssstyle evaluates var(--star-corner-opacity) on numeric `opacity` as NaN;
    // verify the inline opacity declaration is emitted by StarCard (valid in real browsers).
    expect(corners!.getAttribute("style")).toMatch(/opacity:/i);
    expect(corners!.querySelectorAll("span")).toHaveLength(4);

    rerender(
      <StarProvider defaultSurface="glass" defaultTheme="deep-space">
        <StarCard surface="plate" data-testid="card">
          星卡内容
        </StarCard>
      </StarProvider>,
    );
    expect(screen.getByTestId("card")).toHaveAttribute("data-surface", "plate");
    expect(container.querySelector("[data-star-card-corners]")).toBeNull();

    rerender(
      <StarProvider key="orbital" defaultSurface="glass" defaultTheme="orbital">
        <StarCard surface="void" data-testid="card">
          星卡内容
        </StarCard>
      </StarProvider>,
    );
    expect(container.querySelector("[data-star-card-corners]")).toBeNull();
  });

  it("2. MissionKanban uses open-rail columns in void/glass, closed boxed columns in plate, and .star-surface-card cards", () => {
    const { container, rerender } = render(
      <StarProvider defaultSurface="glass">
        <MissionKanban
          surface="void"
          columns={KANBAN_COLUMNS}
          cards={KANBAN_CARDS}
          onCardsChange={() => {}}
        />
      </StarProvider>,
    );
    const board = container.querySelector("[data-mission-kanban]");
    expect(board).toHaveAttribute("data-surface", "void");

    const cols = Array.from(container.querySelectorAll("[data-kanban-column-id]"));
    expect(cols).toHaveLength(3);
    expect(cols[0]).toHaveAttribute("data-surface", "void");
    expect(cols[0].className).toContain("lg:border-dashed");
    expect(cols[0].className).not.toMatch(/\bborder\b(?!-)/);
    expect(cols[2].className).not.toContain("lg:border-r");
    expect(cols[0].querySelectorAll(".star-fading-hairline").length).toBeGreaterThanOrEqual(2);

    const taskCards = container.querySelectorAll("[data-kanban-card-id]");
    expect(taskCards.length).toBeGreaterThan(0);
    taskCards.forEach((li) => expect(li).toHaveClass("star-surface-card"));

    rerender(
      <StarProvider defaultSurface="glass">
        <MissionKanban
          surface="plate"
          columns={KANBAN_COLUMNS}
          cards={KANBAN_CARDS}
          onCardsChange={() => {}}
        />
      </StarProvider>,
    );
    const plateCols = Array.from(container.querySelectorAll("[data-kanban-column-id]"));
    expect(plateCols[0]).toHaveAttribute("data-surface", "plate");
    expect(plateCols[0].className.split(/\s+/)).toContain("border");
    expect(plateCols[0].querySelector(".star-fading-hairline")).toBeNull();
  });

  it("3. FleetAssigner applies .star-surface-panel and data-surface to both panes with a single role='status'", () => {
    const { container } = render(
      <StarProvider>
        <FleetAssigner
          surface="void"
          items={FLEET_ITEMS}
          defaultTargetKeys={["sat-3"]}
        />
      </StarProvider>,
    );
    const panes = container.querySelectorAll(".star-surface-panel");
    expect(panes).toHaveLength(2);
    panes.forEach((pane) => {
      expect(pane).toHaveAttribute("data-surface", "void");
    });
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("4. OrbitalSplitter applies .star-surface-panel and forwards data-surface", () => {
    const modes: StarSurfaceStyle[] = ["void", "glass", "plate"];
    const { container, rerender } = render(
      <StarProvider>
        <OrbitalSplitter
          surface={modes[0]}
          first={<div>左舷</div>}
          second={<div>右舷</div>}
        />
      </StarProvider>,
    );
    for (const mode of modes) {
      rerender(
        <StarProvider>
          <OrbitalSplitter
            surface={mode}
            first={<div>左舷</div>}
            second={<div>右舷</div>}
          />
        </StarProvider>,
      );
      const panel = container.querySelector(".star-surface-panel");
      expect(panel).not.toBeNull();
      expect(panel).toHaveAttribute("data-surface", mode);
      expect(screen.getByRole("separator")).toBeInTheDocument();
    }
  });

  it("5. SectorFileTree applies .star-surface-panel and forwards data-surface while preserving tree role", () => {
    const { container, rerender } = render(
      <StarProvider>
        <SectorFileTree surface="void" nodes={TREE_NODES} defaultExpandedIds={["sector-a"]} />
      </StarProvider>,
    );
    const panel = container.querySelector(".star-surface-panel");
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute("data-surface", "void");
    expect(screen.getByRole("tree")).toBeInTheDocument();

    rerender(
      <StarProvider>
        <SectorFileTree surface="plate" nodes={TREE_NODES} defaultExpandedIds={["sector-a"]} />
      </StarProvider>,
    );
    expect(container.querySelector(".star-surface-panel")).toHaveAttribute("data-surface", "plate");
  });

  it("6a. StarBarChart uses ChartFrame with .star-surface-panel and data-surface", () => {
    const { container } = render(
      <StarProvider>
        <StarBarChart
          surface="void"
          title="光子通量"
          categories={["Q1", "Q2"]}
          series={[{ id: "flux", label: "通量", data: [12, 24] }]}
        />
      </StarProvider>,
    );
    const figure = container.querySelector("figure.star-surface-panel");
    expect(figure).not.toBeNull();
    expect(figure).toHaveAttribute("data-surface", "void");
  });

  it("6b. StarLineChart uses ChartFrame with .star-surface-panel and data-surface", () => {
    const { container } = render(
      <StarProvider>
        <StarLineChart
          surface="plate"
          title="光变曲线"
          categories={["T0", "T1", "T2"]}
          series={[{ id: "mag", label: "星等", data: [1.2, 0.9, 1.1] }]}
        />
      </StarProvider>,
    );
    const figure = container.querySelector("figure.star-surface-panel");
    expect(figure).not.toBeNull();
    expect(figure).toHaveAttribute("data-surface", "plate");
  });

  it("6c. StarDonutChart uses ChartFrame with .star-surface-panel and data-surface", () => {
    const { container } = render(
      <StarProvider>
        <StarDonutChart
          surface="glass"
          title="光谱占比"
          data={[
            { label: "O/B", value: 18 },
            { label: "G/K", value: 52 },
          ]}
        />
      </StarProvider>,
    );
    const figure = container.querySelector("figure.star-surface-panel");
    expect(figure).not.toBeNull();
    expect(figure).toHaveAttribute("data-surface", "glass");
  });

  it("6d. StarRadarChart uses ChartFrame with .star-surface-panel and data-surface", () => {
    const { container } = render(
      <StarProvider>
        <StarRadarChart
          surface="void"
          title="探测器指标"
          axes={[
            { id: "sens", label: "灵敏度" },
            { id: "res", label: "分辨率" },
            { id: "snr", label: "信噪比" },
          ]}
          series={[{ id: "s1", label: "JWST", data: [90, 95, 88] }]}
        />
      </StarProvider>,
    );
    const figure = container.querySelector("figure.star-surface-panel");
    expect(figure).not.toBeNull();
    expect(figure).toHaveAttribute("data-surface", "void");
  });

  it("7. StarAlmanacCalendar applies .star-surface-panel, data-surface, and ephemeris footer", () => {
    const { container, rerender } = render(
      <StarProvider>
        <StarAlmanacCalendar
          surface="void"
          defaultMonth={new Date(2026, 5, 1)}
          showJulianFooter
        />
      </StarProvider>,
    );
    const panel = container.querySelector(".star-surface-panel");
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute("data-surface", "void");
    expect(container.querySelector('[data-ephemeris-footer="true"]')).not.toBeNull();

    rerender(
      <StarProvider>
        <StarAlmanacCalendar
          surface="plate"
          defaultMonth={new Date(2026, 5, 1)}
          showJulianFooter
        />
      </StarProvider>,
    );
    expect(container.querySelector(".star-surface-panel")).toHaveAttribute("data-surface", "plate");
  });

  it("8. CatalogTable drops outer left/right borders and uses transparent thead in void mode", () => {
    const { container, rerender } = render(
      <StarProvider defaultSurface="glass">
        <CatalogTable
          surface="void"
          caption="恒星目录"
          columns={CATALOG_COLUMNS}
          data={CATALOG_ROWS}
          rowKey={(row) => row.id}
        />
      </StarProvider>,
    );
    const region = screen.getByRole("region", { name: "恒星目录" });
    expect(region).toHaveClass("star-surface-panel", "rounded-none", "border-x-0!");
    expect(region).toHaveAttribute("data-surface", "void");
    const thead = container.querySelector("thead");
    expect(thead?.className).toContain("bg-transparent");

    rerender(
      <StarProvider defaultSurface="glass">
        <CatalogTable
          surface="plate"
          caption="恒星目录"
          columns={CATALOG_COLUMNS}
          data={CATALOG_ROWS}
          rowKey={(row) => row.id}
        />
      </StarProvider>,
    );
    const plateRegion = screen.getByRole("region", { name: "恒星目录" });
    expect(plateRegion).toHaveAttribute("data-surface", "plate");
    expect(plateRegion.className).not.toContain("border-x-0!");
    expect(plateRegion.className).toContain("rounded-[var(--star-radius)]");
  });

  it("8b. CatalogTable inherits global StarProvider surface='void' when surface prop is omitted", () => {
    render(
      <StarProvider defaultSurface="void">
        <CatalogTable
          caption="星表"
          columns={CATALOG_COLUMNS}
          data={CATALOG_ROWS}
          rowKey={(row) => row.id}
        />
      </StarProvider>,
    );
    const region = screen.getByRole("region", { name: "星表" });
    expect(region).toHaveClass("star-surface-panel", "rounded-none", "border-x-0!");
    expect(region).not.toHaveAttribute("data-surface");
  });

  it("9. SpectrumDiffViewer applies .star-surface-panel and forwards data-surface", () => {
    const { container, rerender } = render(
      <StarProvider>
        <SpectrumDiffViewer
          surface="void"
          fileName="orbit.ts"
          original={"const a = 1;\nconst b = 2;"}
          modified={"const a = 1;\nconst b = 3;"}
        />
      </StarProvider>,
    );
    const panel = container.querySelector(".star-surface-panel");
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute("data-surface", "void");

    rerender(
      <StarProvider>
        <SpectrumDiffViewer
          surface="plate"
          fileName="orbit.ts"
          original={"const a = 1;\nconst b = 2;"}
          modified={"const a = 1;\nconst b = 3;"}
        />
      </StarProvider>,
    );
    expect(container.querySelector(".star-surface-panel")).toHaveAttribute("data-surface", "plate");
  });

  it("10. StarChartCode applies .star-surface-panel and forwards data-surface", () => {
    const { container, rerender } = render(
      <StarProvider>
        <StarChartCode
          surface="void"
          fileName="star.ts"
          language="ts"
          code={"export const mag = -1.46;"}
        />
      </StarProvider>,
    );
    const panel = container.querySelector(".star-surface-panel");
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute("data-surface", "void");

    rerender(
      <StarProvider>
        <StarChartCode
          surface="plate"
          fileName="star.ts"
          language="ts"
          code={"export const mag = -1.46;"}
        />
      </StarProvider>,
    );
    expect(container.querySelector(".star-surface-panel")).toHaveAttribute("data-surface", "plate");
  });
});
