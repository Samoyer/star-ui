import React, { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StarProvider } from "@/components/star-ui/star-provider";
import { MagnitudeRating } from "@/components/star-ui/magnitude-rating";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";
import { NebulaSkeleton, NebulaSkeletonRow } from "@/components/star-ui/nebula-skeleton";
import { SpectrumDiffViewer } from "@/components/star-ui/spectrum-diff-viewer";
import { ThoughtNebula } from "@/components/star-ui/thought-nebula";
import { StreamingTransmitter } from "@/components/star-ui/streaming-transmitter";
import { BeaconAlert } from "@/components/star-ui/beacon-alert";
import {
  DeepSpaceInbox,
  type DeepSpaceNotification,
} from "@/components/star-ui/deep-space-inbox";
import {
  FleetAssigner,
  type FleetAssignerItem,
} from "@/components/star-ui/fleet-assigner";
import {
  ConstellationTour,
  type ConstellationTourStep,
} from "@/components/star-ui/constellation-tour";
import {
  MissionKanban,
  type MissionKanbanCard,
  type MissionKanbanColumn,
} from "@/components/star-ui/mission-kanban";
import { OrbitPagination } from "@/components/star-ui/orbit-pagination";
import { LaunchCodeInput } from "@/components/star-ui/launch-code-input";
import { TelescopeImage } from "@/components/star-ui/telescope-image";
import {
  StarBarChart,
  StarDonutChart,
  StarLineChart,
  StarRadarChart,
} from "@/components/star-ui/star-charts";
import { AirlockDrawer } from "@/components/star-ui/airlock-drawer";
import { OrbitalSplitter } from "@/components/star-ui/orbital-splitter";
import {
  getJulianDate,
  getSolarLongitude,
  StarAlmanacCalendar,
} from "@/components/star-ui/star-almanac-calendar";
import {
  QuadrantCascader,
  type QuadrantCascaderOption,
} from "@/components/star-ui/quadrant-cascader";
import {
  CATEGORY_LABELS,
  COMPONENT_REGISTRY,
} from "@/showcase/registry";

function renderWithStar(
  ui: React.ReactElement,
  motion: "standard" | "vivid" | "reduced" = "standard",
) {
  window.localStorage.setItem(
    "star-ui:prefs:v1",
    JSON.stringify({ theme: "deep-space", motionLevel: motion }),
  );
  document.documentElement.dataset.starMotion = motion;
  return render(<StarProvider defaultMotionLevel={motion}>{ui}</StarProvider>);
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  delete document.documentElement.dataset.starMotion;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*                                  Registry                                  */
/* -------------------------------------------------------------------------- */

describe("P4 Registry Integrity", () => {
  it("contains at least 114 unique entries across 8 categories", () => {
    expect(COMPONENT_REGISTRY.length).toBeGreaterThanOrEqual(114);
    const ids = new Set(COMPONENT_REGISTRY.map((entry) => entry.id));
    expect(ids.size).toBe(COMPONENT_REGISTRY.length);
    const categories = new Set(COMPONENT_REGISTRY.map((entry) => entry.category));
    expect(categories.size).toBe(8);
  });

  it("preserves CATEGORY_LABELS.core and keeps StarCard inside core", () => {
    expect(CATEGORY_LABELS.core).toBe("基础交互");
    const starCard = COMPONENT_REGISTRY.find((entry) => entry.name === "StarCard");
    expect(starCard).toBeDefined();
    expect(starCard?.category).toBe("core");
  });
});

/* -------------------------------------------------------------------------- */
/*                               MagnitudeRating                              */
/* -------------------------------------------------------------------------- */

describe("P4 MagnitudeRating", () => {
  it("renders Harvard spectralScale M→K→G→A→O data-spectral-class attributes", () => {
    const { container, rerender } = renderWithStar(
      <MagnitudeRating value={5} spectralScale label="星等评分" />,
    );
    const classes = Array.from(
      container.querySelectorAll("[data-spectral-class]"),
    ).map((el) => el.getAttribute("data-spectral-class"));
    expect(classes).toEqual(["M", "K", "G", "A", "O"]);

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <MagnitudeRating value={5} spectralScale={false} label="星等评分" />
      </StarProvider>,
    );
    const fallbackClasses = new Set(
      Array.from(container.querySelectorAll("[data-spectral-class]")).map((el) =>
        el.getAttribute("data-spectral-class"),
      ),
    );
    expect(fallbackClasses.size).toBe(1);
    expect(fallbackClasses.has("M")).toBe(false);
  });

  it("toggles diffraction spikes with showDiffractionSpikes", () => {
    const { container, rerender } = renderWithStar(
      <MagnitudeRating value={4} showDiffractionSpikes label="衍射星芒" />,
    );
    const spikesWith = container.querySelectorAll("svg path").length;
    rerender(
      <StarProvider defaultMotionLevel="standard">
        <MagnitudeRating value={4} showDiffractionSpikes={false} label="衍射星芒" />
      </StarProvider>,
    );
    const spikesWithout = container.querySelectorAll("svg path").length;
    expect(spikesWith).toBeGreaterThan(spikesWithout);
  });

  it("displays apparent magnitude readout m -1.5 at value 5 and m +4.5 at 0", () => {
    const { rerender } = renderWithStar(
      <MagnitudeRating value={5} showApparentMagnitude label="视星等" />,
    );
    expect(screen.getByText("m -1.5")).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <MagnitudeRating value={0} showApparentMagnitude label="视星等" />
      </StarProvider>,
    );
    expect(screen.getByText("m +4.5")).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                                EclipseSwitch                               */
/* -------------------------------------------------------------------------- */

describe("P4 EclipseSwitch", () => {
  it("does not show diamond-ring glint on initial mount", () => {
    const { container } = renderWithStar(
      <EclipseSwitch checked={true} onChange={() => {}} label="日全食" />,
      "standard",
    );
    expect(container.querySelector(".star-diamond-ring-glint")).toBeNull();
  });

  it("triggers one-shot diamond-ring glint on toggle in standard motion and cleans up", () => {
    vi.useFakeTimers();
    const { container, rerender } = renderWithStar(
      <EclipseSwitch checked={false} onChange={() => {}} label="日全食" />,
      "standard",
    );
    expect(container.querySelector(".star-diamond-ring-glint")).toBeNull();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <EclipseSwitch checked={true} onChange={() => {}} label="日全食" />
      </StarProvider>,
    );
    expect(container.querySelector(".star-diamond-ring-glint")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(container.querySelector(".star-diamond-ring-glint")).toBeNull();
  });

  it("skips diamond-ring glint under reduced motion", () => {
    const { container, rerender } = renderWithStar(
      <EclipseSwitch checked={false} onChange={() => {}} label="日全食" />,
      "reduced",
    );
    rerender(
      <StarProvider defaultMotionLevel="reduced">
        <EclipseSwitch checked={true} onChange={() => {}} label="日全食" />
      </StarProvider>,
    );
    expect(container.querySelector(".star-diamond-ring-glint")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                        NebulaSkeleton & Row                                */
/* -------------------------------------------------------------------------- */

describe("P4 NebulaSkeleton & NebulaSkeletonRow", () => {
  it("renders survey-plate fiducials and protostar glints when celestialMarks is true", () => {
    const { container } = renderWithStar(
      <NebulaSkeleton variant="rect" animated celestialMarks />,
      "standard",
    );
    expect(container.querySelectorAll(".star-protostar-glint").length).toBeGreaterThan(0);
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(5);
  });

  it("hides fiducials and protostar glints when celestialMarks is false", () => {
    const { container } = renderWithStar(
      <NebulaSkeleton variant="card" animated celestialMarks={false} />,
      "standard",
    );
    expect(container.querySelectorAll(".star-protostar-glint")).toHaveLength(0);
    expect(container.querySelectorAll("svg")).toHaveLength(0);
  });

  it("renders strictly <td> direct children inside <tr> for NebulaSkeletonRow", () => {
    const { container } = renderWithStar(
      <table>
        <tbody>
          <NebulaSkeletonRow columns={5} animated celestialMarks />
        </tbody>
      </table>,
      "standard",
    );
    const tr = container.querySelector("tr");
    expect(tr).not.toBeNull();
    const children = Array.from(tr!.children);
    expect(children).toHaveLength(5);
    expect(children.every((el) => el.tagName === "TD")).toBe(true);
    expect(tr!.querySelectorAll(".star-protostar-glint").length).toBeGreaterThan(0);
  });
});

/* -------------------------------------------------------------------------- */
/*                             SpectrumDiffViewer                             */
/* -------------------------------------------------------------------------- */

describe("P4 SpectrumDiffViewer", () => {
  const oldCode = Array.from({ length: 24 }, (_, i) => `const line_${i} = ${i};`).join("\n");
  const newCode = Array.from({ length: 24 }, (_, i) =>
    i === 2 ? "const line_2 = 999;" : i === 20 ? "const line_20 = 2026;" : `const line_${i} = ${i};`,
  ).join("\n");

  it("defaults to doppler palette and toggles to classic palette", async () => {
    const user = userEvent.setup();
    const { container } = renderWithStar(
      <SpectrumDiffViewer original={oldCode} modified={newCode} />,
    );
    expect(container.querySelector('[data-palette="doppler"]')).not.toBeNull();

    const toggle = screen.getByRole("button", { name: /切换为经典谱配色/ });
    await user.click(toggle);
    expect(container.querySelector('[data-palette="classic"]')).not.toBeNull();
  });

  it("renders Spectral Barcode Minimap and clicking jumps & expands collapsed hunk", async () => {
    const user = userEvent.setup();
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    renderWithStar(
      <SpectrumDiffViewer
        original={oldCode}
        modified={newCode}
        contextLines={1}
      />,
    );

    const minimap = screen.getByRole("navigation", { name: "光谱差异导航条" });
    const bands = within(minimap).getAllByRole("button");
    expect(bands.length).toBeGreaterThanOrEqual(2);

    await user.click(bands[0]);
    expect(scrollIntoViewMock).toHaveBeenCalled();
  });

  it("hides Spectral Barcode Minimap when showMinimap is false", () => {
    renderWithStar(
      <SpectrumDiffViewer original={oldCode} modified={newCode} showMinimap={false} />,
    );
    expect(screen.queryByRole("navigation", { name: "光谱差异导航条" })).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                               ThoughtNebula                                */
/* -------------------------------------------------------------------------- */

describe("P4 ThoughtNebula", () => {
  it("renders distinct protostellar collapse core SVG across thinking/done/error", () => {
    const { container, rerender } = renderWithStar(
      <ThoughtNebula status="thinking" title="星云坍缩中" defaultOpen />,
    );
    const coreSvg = () => container.querySelectorAll("summary svg")[1]?.innerHTML;
    const thinkingSvg = coreSvg();
    expect(thinkingSvg).toBeTruthy();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <ThoughtNebula status="done" title="计算完成" defaultOpen />
      </StarProvider>,
    );
    const doneSvg = coreSvg();
    expect(doneSvg).toBeTruthy();
    expect(doneSvg).not.toBe(thinkingSvg);

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <ThoughtNebula status="error" title="红巨星告警" defaultOpen />
      </StarProvider>,
    );
    const errorSvg = coreSvg();
    expect(errorSvg).toBeTruthy();
    expect(errorSvg).not.toBe(doneSvg);
  });

  it("renders solid starlight connector between done steps and dashed otherwise", () => {
    const { container } = renderWithStar(
      <ThoughtNebula
        status="thinking"
        title="推理轨迹"
        defaultOpen
        steps={[
          { id: "s1", label: "读取星表", status: "done" },
          { id: "s2", label: "校准赤纬", status: "done" },
          { id: "s3", label: "拟合轨道", status: "thinking" },
        ]}
      />,
    );
    const links = Array.from(
      container.querySelectorAll("[data-constellation-link]"),
    ).map((el) => el.getAttribute("data-constellation-link"));
    expect(links).toEqual(["solid", "dashed"]);
  });
});

/* -------------------------------------------------------------------------- */
/*                           StreamingTransmitter                             */
/* -------------------------------------------------------------------------- */

describe("P4 StreamingTransmitter", () => {
  it("preserves exact textContent while photonGlow is active during streaming", () => {
    const sample = "正在接收猎户座 M42 遥测数据流";
    const { container } = renderWithStar(
      <StreamingTransmitter
        text={sample}
        streaming
        speedMs={16}
        photonGlow
      />,
      "standard",
    );
    const root = container.querySelector("span.whitespace-pre-wrap");
    expect(root).not.toBeNull();
    // Displayed prefix + trailing photon-glow span must concatenate cleanly to a prefix of sample
    const raw = (root?.textContent ?? "").replace(/\u200B/g, "");
    expect(sample.startsWith(raw)).toBe(true);
  });

  it("renders full exact textContent when streaming finishes or photonGlow is false", () => {
    const sample = "深空链路校验通过 · SNR 99.4%";
    const { container } = renderWithStar(
      <StreamingTransmitter text={sample} streaming={false} photonGlow={false} />,
      "standard",
    );
    expect(container.textContent).toContain(sample);
  });
});

/* -------------------------------------------------------------------------- */
/*                                 BeaconAlert                                */
/* -------------------------------------------------------------------------- */

describe("P4 BeaconAlert", () => {
  it("renders frequencyStamp badge and preserves role='alert' / role='status'", () => {
    const { rerender } = renderWithStar(
      <BeaconAlert
        tone="danger"
        title="轨控异常"
        frequencyStamp="1420.4 MHz"
      />,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("1420.4 MHz")).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <BeaconAlert tone="info" title="星历同步" role="status" />
      </StarProvider>,
    );
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("renders .star-waveguide-sweep on mount in standard motion and cleans up", () => {
    vi.useFakeTimers();
    const { container } = renderWithStar(
      <BeaconAlert tone="info" title="信号捕获" />,
      "standard",
    );
    expect(container.querySelector(".star-waveguide-sweep")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.querySelector(".star-waveguide-sweep")).toBeNull();
  });

  it("skips .star-waveguide-sweep under reduced motion", () => {
    const { container } = renderWithStar(
      <BeaconAlert tone="info" title="信号捕获" />,
      "reduced",
    );
    expect(container.querySelector(".star-waveguide-sweep")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                               DeepSpaceInbox                               */
/* -------------------------------------------------------------------------- */

describe("P4 DeepSpaceInbox", () => {
  const notifications: DeepSpaceNotification[] = [
    {
      id: "n1",
      title: "韦伯望远镜深场就绪",
      timestamp: "12:04",
      read: false,
      category: "system",
    },
    {
      id: "n2",
      title: "盖亚星表同步完成",
      timestamp: "11:30",
      read: true,
      category: "mention",
    },
  ];

  it("shows default DSN telemetryStamp and supports custom string or false", () => {
    const { rerender } = renderWithStar(
      <DeepSpaceInbox notifications={notifications} open />,
    );
    expect(screen.getByText("DSN · SNR 99.4%")).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <DeepSpaceInbox notifications={notifications} open telemetryStamp="X-BAND · 8.4 GHz" />
      </StarProvider>,
    );
    expect(screen.getByText("X-BAND · 8.4 GHz")).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <DeepSpaceInbox notifications={notifications} open telemetryStamp={false} />
      </StarProvider>,
    );
    expect(screen.queryByText("X-BAND · 8.4 GHz")).toBeNull();
    expect(screen.queryByText("DSN · SNR 99.4%")).toBeNull();
  });

  it("maintains strictly one role='status' live region", () => {
    const { container } = renderWithStar(
      <DeepSpaceInbox notifications={notifications} open />,
    );
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
  });

  it("keeps unread notification badge accessible", () => {
    renderWithStar(<DeepSpaceInbox notifications={notifications} />);
    expect(screen.getByRole("button", { name: /未读/ })).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                               FleetAssigner                                */
/* -------------------------------------------------------------------------- */

describe("P4 FleetAssigner", () => {
  const fleetItems: FleetAssignerItem[] = [
    { id: "jwst", label: "韦伯空间望远镜", meta: "L2" },
    { id: "hst", label: "哈勃光学主镜", meta: "LEO" },
    { id: "gaia", label: "盖亚天体测量仪", meta: "L2" },
  ];

  it("renders clean shuttle column without dashed bridge lines and strictly one role='status' region", () => {
    const { container } = renderWithStar(
      <FleetAssigner items={fleetItems} defaultTargetKeys={["jwst"]} />,
    );
    expect(container.querySelector("[stroke-dasharray]")).toBeNull();
    expect(container.querySelector('[data-photon-flight="true"]')).toBeNull();
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
  });

  it("launches fast photon flight, unfolds arriving items, and activates receiving glow without errors", async () => {
    const user = userEvent.setup();
    const { container } = renderWithStar(
      <FleetAssigner items={fleetItems} defaultTargetKeys={[]} showMoveAll />,
      "standard",
    );
    const moveAllRight = screen.getByRole("button", { name: /全部移入/ });
    await user.click(moveAllRight);
    expect(container.querySelector('[data-photon-flight="true"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-arriving="true"]')).toHaveLength(3);
    expect(container.querySelector('[data-receiving="true"]')).not.toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                              ConstellationTour                             */
/* -------------------------------------------------------------------------- */

describe("P4 ConstellationTour", () => {
  const tourSteps: ConstellationTourStep[] = [
    {
      id: "alpha",
      target: "#p4-tour-a",
      title: "主镜对准",
      description: "锁定主导航星 α。",
    },
    {
      id: "beta",
      target: "#p4-tour-b",
      title: "光谱校验",
      description: "切换至参考星 β。",
    },
  ];

  function TourHarness({ showTrail = true }: { showTrail?: boolean }) {
    const [open, setOpen] = useState(true);
    return (
      <div>
        <button id="p4-tour-a" type="button">
          Target A
        </button>
        <button id="p4-tour-b" type="button">
          Target B
        </button>
        <ConstellationTour
          open={open}
          onOpenChange={setOpen}
          steps={tourSteps}
          showConstellationTrail={showTrail}
        />
      </div>
    );
  }

  it("displays Bayer designations α→β and equatorial finder reticle", async () => {
    const user = userEvent.setup();
    const origRect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function mockRect(this: HTMLElement) {
        if (this.id === "p4-tour-a") {
          return new DOMRect(40, 40, 120, 40);
        }
        if (this.id === "p4-tour-b") {
          return new DOMRect(280, 180, 120, 40);
        }
        return origRect.call(this);
      },
    );

    renderWithStar(<TourHarness />);
    expect(document.body.querySelector('[data-equatorial-reticle="true"]')).not.toBeNull();
    expect(screen.getByText("α")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "下一步" }));
    expect(await screen.findByText("β")).toBeInTheDocument();
  });

  it("renders constellation trail SVG when enabled and hides it when false", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function mockRect(this: HTMLElement) {
        if (this.id === "p4-tour-a") return new DOMRect(40, 40, 120, 40);
        if (this.id === "p4-tour-b") return new DOMRect(280, 180, 120, 40);
        return new DOMRect(0, 0, 0, 0);
      },
    );

    const { rerender } = renderWithStar(<TourHarness showTrail />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(document.body.querySelector('[data-constellation-trail="true"]')).not.toBeNull();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <TourHarness showTrail={false} />
      </StarProvider>,
    );
    expect(document.body.querySelector('[data-constellation-trail="true"]')).toBeNull();
  });

  it("closes cleanly on Escape key", async () => {
    const user = userEvent.setup();
    renderWithStar(<TourHarness />);
    expect(screen.getByText("主镜对准")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByText("主镜对准")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                               MissionKanban                                */
/* -------------------------------------------------------------------------- */

describe("P4 MissionKanban", () => {
  const columns: MissionKanbanColumn[] = [
    { id: "todo", title: "待发射", wipLimit: 2 },
    { id: "doing", title: "轨控中", wipLimit: 1 },
    { id: "done", title: "已完成", wipLimit: 2 },
  ];

  const cards: MissionKanbanCard[] = [
    { id: "c1", title: "任务 1", columnId: "todo" },
    { id: "c2", title: "任务 2", columnId: "doing" },
    { id: "c3", title: "任务 3", columnId: "done" },
    { id: "c4", title: "任务 4", columnId: "done" },
    { id: "c5", title: "任务 5", columnId: "done" },
  ];

  it("renders Kessler congestion gauges ok/limit/exceeded alongside data-kanban-wip-status", () => {
    const { container } = renderWithStar(
      <MissionKanban
        columns={columns}
        cards={cards}
        onCardsChange={() => {}}
        showWipLimit
      />,
    );
    const gauges = Array.from(
      container.querySelectorAll("[data-kessler-gauge]"),
    ).map((el) => el.getAttribute("data-kessler-gauge"));
    expect(gauges).toEqual(["ok", "limit", "exceeded"]);

    const wipStatuses = Array.from(
      container.querySelectorAll("[data-kanban-wip-status]"),
    ).map((el) => el.getAttribute("data-kanban-wip-status"));
    expect(wipStatuses).toEqual(["ok", "limit", "exceeded"]);
  });

  it("preserves quick move select control across columns", async () => {
    const user = userEvent.setup();
    function KanbanHarness() {
      const [stateCards, setStateCards] = useState(cards);
      return (
        <MissionKanban
          columns={columns}
          cards={stateCards}
          onCardsChange={setStateCards}
          showWipLimit
        />
      );
    }
    const { container } = renderWithStar(<KanbanHarness />);
    const trigger = screen.getByRole("combobox", { name: "移动「任务 1」到列" });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "轨控中" }));

    const doingCol = container.querySelector('[data-kanban-column-id="doing"]');
    expect(
      doingCol?.querySelector("[data-kanban-wip-status]")?.getAttribute("data-kanban-wip-status"),
    ).toBe("exceeded");
    expect(
      doingCol?.querySelector("[data-kessler-gauge]")?.getAttribute("data-kessler-gauge"),
    ).toBe("exceeded");
  });
});

/* -------------------------------------------------------------------------- */
/*                              OrbitPagination                               */
/* -------------------------------------------------------------------------- */

describe("P4 OrbitPagination", () => {
  it("renders ecliptic star-track hairline and companion satellite spark on active page", () => {
    const { container } = renderWithStar(
      <OrbitPagination total={100} pageSize={10} page={2} onPageChange={() => {}} />,
    );
    expect(container.querySelector('[data-ecliptic-track="true"]')).not.toBeNull();
    const activeBtn = screen.getByRole("button", { name: "第 2 页" });
    expect(activeBtn.getAttribute("aria-current")).toBe("page");
    expect(activeBtn.querySelector("svg ellipse")).not.toBeNull();
  });

  it("navigates pages cleanly via next button", async () => {
    const user = userEvent.setup();
    function PaginationHarness() {
      const [page, setPage] = useState(1);
      return (
        <OrbitPagination total={50} pageSize={10} page={page} onPageChange={setPage} />
      );
    }
    renderWithStar(<PaginationHarness />);
    await user.click(screen.getByRole("button", { name: "下一页" }));
    expect(
      screen.getByRole("button", { name: "第 2 页" }).getAttribute("aria-current"),
    ).toBe("page");
  });
});

/* -------------------------------------------------------------------------- */
/*                              LaunchCodeInput                               */
/* -------------------------------------------------------------------------- */

describe("P4 LaunchCodeInput", () => {
  it("renders constellation lock chain SVG and hides it when showConstellationChain is false", () => {
    const { container, rerender } = renderWithStar(
      <LaunchCodeInput length={6} defaultValue="123" showConstellationChain />,
    );
    expect(container.querySelector('[data-constellation-chain="true"]')).not.toBeNull();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <LaunchCodeInput length={6} defaultValue="123" showConstellationChain={false} />
      </StarProvider>,
    );
    expect(container.querySelector('[data-constellation-chain="true"]')).toBeNull();
  });

  it("completes cleanly on full code paste", () => {
    const onComplete = vi.fn();
    renderWithStar(
      <LaunchCodeInput length={6} showConstellationChain onComplete={onComplete} />,
    );
    const input = screen.getByRole("textbox");
    fireEvent.paste(input, {
      clipboardData: {
        getData: () => "482910",
      },
    });
    expect(onComplete).toHaveBeenCalledWith("482910");
  });

  it("renders separator without breaking constellation chain", () => {
    const { container } = renderWithStar(
      <LaunchCodeInput length={6} separatorAt={3} defaultValue="12" showConstellationChain />,
    );
    expect(container.querySelector('[data-constellation-chain="true"]')).not.toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                               TelescopeImage                               */
/* -------------------------------------------------------------------------- */

describe("P4 TelescopeImage", () => {
  const plateSrc = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'/>";

  it("opens Lightbox with reticle HUD and toggles it off/on", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <TelescopeImage src={plateSrc} alt="猎户座星云" zoomable defaultReticle />,
    );
    await user.click(screen.getByRole("button", { name: /放大查看 猎户座星云/ }));

    expect(document.body.querySelector('[data-reticle-hud="true"]')).not.toBeNull();
    const toggle = screen.getByRole("button", { name: "切换目镜分划尺" });
    expect(toggle.getAttribute("aria-pressed")).toBe("true");

    await user.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(document.body.querySelector('[data-reticle-hud="true"]')).toBeNull();
  });

  it("updates dynamic FOV from 60.0′ to 48.0′ on zoom in", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <TelescopeImage src={plateSrc} alt="M31" zoomable defaultReticle baseFovArcmin={60} />,
    );
    await user.click(screen.getByRole("button", { name: /放大查看 M31/ }));
    expect(screen.getByText(/FOV 60\.0′/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "放大" }));
    expect(screen.getByText(/FOV 48\.0′/)).toBeInTheDocument();
  });

  it("cycles spectral bands visible → negative → h-alpha", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <TelescopeImage src={plateSrc} alt="NGC 7000" zoomable defaultReticle />,
    );
    await user.click(screen.getByRole("button", { name: /放大查看 NGC 7000/ }));

    const bandTarget = () => document.body.querySelector("[data-spectral-band]");
    expect(bandTarget()?.getAttribute("data-spectral-band")).toBe("visible");

    const cycleBtn = screen.getByRole("button", { name: "切换观测波段" });
    await user.click(cycleBtn);
    expect(bandTarget()?.getAttribute("data-spectral-band")).toBe("negative");

    await user.click(cycleBtn);
    expect(bandTarget()?.getAttribute("data-spectral-band")).toBe("h-alpha");
  });
});

/* -------------------------------------------------------------------------- */
/*                                 StarCharts                                 */
/* -------------------------------------------------------------------------- */

describe("P4 StarCharts", () => {
  it("renders StarRadarChart degree bezel and hides when showDegreeBezel is false", () => {
    const axes = [
      { id: "opt", label: "光学" },
      { id: "snr", label: "信噪比" },
      { id: "fov", label: "视场" },
    ];
    const series = [{ id: "jwst", label: "JWST", data: [90, 95, 80] }];
    const { container, rerender } = renderWithStar(
      <StarRadarChart axes={axes} series={series} showDegreeBezel />,
    );
    expect(container.querySelector('[data-degree-bezel="true"]')).not.toBeNull();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <StarRadarChart axes={axes} series={series} showDegreeBezel={false} />
      </StarProvider>,
    );
    expect(container.querySelector('[data-degree-bezel="true"]')).toBeNull();
  });

  it("renders StarDonutChart corona ticks and hides when showCoronaTicks is false", () => {
    const data = [
      { label: "红外", value: 60 },
      { label: "可见光", value: 40 },
    ];
    const { container, rerender } = renderWithStar(
      <StarDonutChart data={data} size={220} showCoronaTicks />,
    );
    expect(container.querySelector('[data-corona-ticks="true"]')).not.toBeNull();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <StarDonutChart data={data} size={220} showCoronaTicks={false} />
      </StarProvider>,
    );
    expect(container.querySelector('[data-corona-ticks="true"]')).toBeNull();
  });

  it("renders StarLineChart transitMarkers ephemeris callout lines", () => {
    const { container } = renderWithStar(
      <StarLineChart
        categories={["T-2", "T-1", "T0", "T+1"]}
        series={[{ id: "flux", label: "通量", data: [100, 98, 92, 99] }]}
        transitMarkers={[{ categoryIndex: 2, label: "凌日极大" }]}
      />,
    );
    expect(container.querySelector('[data-transit-marker="true"]')).not.toBeNull();
    expect(container.textContent).toContain("凌日极大");
  });

  it("renders StarBarChart cleanly without errors", () => {
    const { container } = renderWithStar(
      <StarBarChart
        categories={["Q1", "Q2", "Q3"]}
        series={[{ id: "obs", label: "观测次数", data: [12, 19, 15] }]}
      />,
    );
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                               AirlockDrawer                                */
/* -------------------------------------------------------------------------- */

describe("P4 AirlockDrawer", () => {
  it("does not render interlock beams on initial closed mount", () => {
    const { container } = renderWithStar(
      <AirlockDrawer open={false} onOpenChange={() => {}} title="气闸舱">
        <p>内容</p>
      </AirlockDrawer>,
      "standard",
    );
    expect(container.querySelector(".star-airlock-seal-top")).toBeNull();
    expect(container.querySelector(".star-airlock-seal-bottom")).toBeNull();
  });

  it("triggers converging interlock beams on open in standard motion and cleans up", () => {
    vi.useFakeTimers();
    const { container, rerender } = renderWithStar(
      <AirlockDrawer open={false} onOpenChange={() => {}} title="气闸舱">
        <p>内容</p>
      </AirlockDrawer>,
      "standard",
    );
    rerender(
      <StarProvider defaultMotionLevel="standard">
        <AirlockDrawer open={true} onOpenChange={() => {}} title="气闸舱">
          <p>内容</p>
        </AirlockDrawer>
      </StarProvider>,
    );
    expect(container.querySelector(".star-airlock-seal-top")).not.toBeNull();
    expect(container.querySelector(".star-airlock-seal-bottom")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(container.querySelector(".star-airlock-seal-top")).toBeNull();
    expect(container.querySelector(".star-airlock-seal-bottom")).toBeNull();
  });

  it("skips interlock beams under reduced motion", () => {
    const { container, rerender } = renderWithStar(
      <AirlockDrawer open={false} onOpenChange={() => {}} title="气闸舱">
        <p>内容</p>
      </AirlockDrawer>,
      "reduced",
    );
    rerender(
      <StarProvider defaultMotionLevel="reduced">
        <AirlockDrawer open={true} onOpenChange={() => {}} title="气闸舱">
          <p>内容</p>
        </AirlockDrawer>
      </StarProvider>,
    );
    expect(container.querySelector(".star-airlock-seal-top")).toBeNull();
    expect(container.querySelector(".star-airlock-seal-bottom")).toBeNull();
  });

  it("supports all 4 starry reveal modes (rift/photon/eclipse/hologram) and floating cabin geometry", () => {
    vi.useFakeTimers();
    const cases = [
      { reveal: "rift" as const, attr: '[data-drawer-rift="true"]' },
      { reveal: "photon" as const, attr: '[data-drawer-photon="true"]' },
      { reveal: "eclipse" as const, attr: '[data-drawer-eclipse="true"]' },
      { reveal: "hologram" as const, attr: '[data-drawer-hologram="true"]' },
    ];

    for (const c of cases) {
      const { container, rerender, unmount } = renderWithStar(
        <AirlockDrawer open={false} onOpenChange={() => {}} reveal={c.reveal} title="星域抽屉">
          <p>内容</p>
        </AirlockDrawer>,
        "standard",
      );
      const dialog = container.querySelector("dialog.star-airlock-drawer");
      expect(dialog?.getAttribute("data-reveal")).toBe(c.reveal);
      expect(dialog?.getAttribute("data-floating")).toBe("true");
      expect(container.querySelector(".star-airlock-cabin")).not.toBeNull();
      expect(container.querySelector(c.attr)).toBeNull();

      rerender(
        <StarProvider defaultMotionLevel="standard">
          <AirlockDrawer
            open={true}
            onOpenChange={() => {}}
            reveal={c.reveal}
            floating={false}
            title="星域抽屉"
          >
            <p>内容</p>
          </AirlockDrawer>
        </StarProvider>,
      );

      expect(dialog?.getAttribute("data-floating")).toBe("false");
      expect(container.querySelector(c.attr)).not.toBeNull();

      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(container.querySelector(c.attr)).toBeNull();
      unmount();
    }
  });

  it("suppresses all 4 reveal overlays under reduced motion and forwards drawerReveal from DeepSpaceInbox", () => {
    const { container, rerender } = renderWithStar(
      <DeepSpaceInbox
        notifications={[{ id: "n1", title: "深空测试消息" }]}
        mode="drawer"
        drawerReveal="photon"
        drawerFloating={true}
        open={false}
      />,
      "reduced",
    );
    const dialog = container.querySelector("dialog.star-airlock-drawer");
    expect(dialog?.getAttribute("data-reveal")).toBe("photon");
    expect(dialog?.getAttribute("data-floating")).toBe("true");

    rerender(
      <StarProvider defaultMotionLevel="reduced">
        <DeepSpaceInbox
          notifications={[{ id: "n1", title: "深空测试消息" }]}
          mode="drawer"
          drawerReveal="photon"
          drawerFloating={true}
          open={true}
        />
      </StarProvider>,
    );
    expect(container.querySelector('[data-drawer-photon="true"]')).toBeNull();
    expect(container.querySelector('[data-drawer-rift="true"]')).toBeNull();
    expect(container.querySelector('[data-drawer-eclipse="true"]')).toBeNull();
    expect(container.querySelector('[data-drawer-hologram="true"]')).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                              OrbitalSplitter                               */
/* -------------------------------------------------------------------------- */

describe("P4 OrbitalSplitter", () => {
  it("shows vernier ratio pill with exact percentage on keyboard focus", () => {
    const { container } = renderWithStar(
      <OrbitalSplitter
        first={<div>左面板</div>}
        second={<div>右面板</div>}
        defaultSize={50}
      />,
    );
    expect(container.querySelector('[data-vernier-pill="true"]')).toBeNull();

    const separator = screen.getByRole("separator");
    fireEvent.focus(separator);
    const pill = container.querySelector('[data-vernier-pill="true"]');
    expect(pill).not.toBeNull();
    expect(pill?.textContent).toBe("50% │ 50%");

    fireEvent.blur(separator);
    expect(container.querySelector('[data-vernier-pill="true"]')).toBeNull();
  });

  it("updates vernier pill readout when adjusted with ArrowRight", () => {
    const { container } = renderWithStar(
      <OrbitalSplitter
        first={<div>左面板</div>}
        second={<div>右面板</div>}
        defaultSize={50}
        step={5}
      />,
    );
    const separator = screen.getByRole("separator");
    fireEvent.focus(separator);
    fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(container.querySelector('[data-vernier-pill="true"]')?.textContent).toBe(
      "55% │ 45%",
    );
  });
});

/* -------------------------------------------------------------------------- */
/*                            StarAlmanacCalendar                             */
/* -------------------------------------------------------------------------- */

describe("P4 StarAlmanacCalendar", () => {
  it("computes exact J2000 Julian Date === 2451545", () => {
    const j2000 = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));
    expect(getJulianDate(j2000)).toBe(2451545);
  });

  it("computes 2025 equinoxes and solstices solar longitude within 0.1°", () => {
    const cases: Array<[Date, number]> = [
      [new Date(Date.UTC(2025, 2, 20, 9, 1, 0)), 0],
      [new Date(Date.UTC(2025, 5, 21, 2, 42, 0)), 90],
      [new Date(Date.UTC(2025, 8, 22, 18, 19, 0)), 180],
      [new Date(Date.UTC(2025, 11, 21, 15, 3, 0)), 270],
    ];
    for (const [date, target] of cases) {
      const lon = getSolarLongitude(date);
      const rawDiff = Math.abs(lon - target);
      const diff = Math.min(rawDiff, 360 - rawDiff);
      expect(diff).toBeLessThan(0.1);
    }
  });

  it("displays Dec 2026 双子座 (12/14) & 冬至 (12/21) badges and JD ephemeris footer", () => {
    const { container } = renderWithStar(
      <StarAlmanacCalendar
        defaultMonth={new Date(2026, 11, 1)}
        selectedDate={new Date(2026, 11, 21)}
        showCelestialEvents
        showJulianFooter
      />,
    );
    expect(screen.getByText("双子座")).toBeInTheDocument();
    expect(screen.getByText("冬至")).toBeInTheDocument();

    const footer = container.querySelector('[data-ephemeris-footer="true"]');
    expect(footer).not.toBeNull();
    expect(footer?.textContent).toMatch(/JD\s+\d+\.\d+/);
  });

  it("hides celestial event badges and ephemeris footer when props are false", () => {
    const { container } = renderWithStar(
      <StarAlmanacCalendar
        defaultMonth={new Date(2026, 11, 1)}
        selectedDate={new Date(2026, 11, 21)}
        showCelestialEvents={false}
        showJulianFooter={false}
      />,
    );
    expect(screen.queryByText("双子座")).toBeNull();
    expect(screen.queryByText("冬至")).toBeNull();
    expect(container.querySelector('[data-ephemeris-footer="true"]')).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                              QuadrantCascader                              */
/* -------------------------------------------------------------------------- */

describe("P4 QuadrantCascader", () => {
  const options: QuadrantCascaderOption[] = [
    {
      value: "orion",
      label: "猎户座",
      children: [
        { value: "m42", label: "M42 星云" },
        { value: "m43", label: "M43 星云" },
      ],
    },
    {
      value: "cygnus",
      label: "天鹅座",
      children: [{ value: "ngc7000", label: "北美洲星云" }],
    },
  ];

  it("renders data-cascader-trail SVG container safely in jsdom with zero-sized rects", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <QuadrantCascader options={options} placeholder="选择天区" />,
    );
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByText("猎户座"));
    expect(document.body.querySelector('[data-cascader-trail="true"]')).not.toBeNull();
  });
});
