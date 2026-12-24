import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  MissionResult,
  ObservatoryStatusBoard,
  PulsarStatus,
  PulsarUptimeStrip,
  SignalStrength,
  StarProvider,
  computeSlaPercentage,
  type MissionResultDiagnostic,
  type MissionResultStatus,
  type PulsarStatusType,
  type UptimeDayEntry,
  type UptimeServiceItem,
} from "@/components/star-ui";
import { CATEGORY_LABELS, COMPONENT_REGISTRY } from "@/showcase/registry";

function renderWithStar(
  ui: React.ReactElement,
  options?: { motion?: "standard" | "vivid" | "reduced"; surface?: "void" | "glass" | "plate" },
) {
  return render(
    <StarProvider
      defaultMotionLevel={options?.motion ?? "standard"}
      defaultSurface={options?.surface ?? "glass"}
    >
      {ui}
    </StarProvider>,
  );
}

function makeDays(count: number, overrides?: Record<number, Partial<UptimeDayEntry>>): UptimeDayEntry[] {
  const base = new Date(2026, 11, 24);
  const result: UptimeDayEntry[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate(),
    ).padStart(2, "0")}`;
    const idx = count - 1 - i;
    result.push({
      date,
      status: "operational",
      uptimePct: 100,
      ...(overrides?.[idx] ?? {}),
    });
  }
  return result;
}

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

/* -------------------------------------------------------------------------- */
/*                                PulsarStatus                                */
/* -------------------------------------------------------------------------- */

describe("P6 PulsarStatus", () => {
  const statusCases: Array<{ status: PulsarStatusType; label: string }> = [
    { status: "operational", label: "运行正常" },
    { status: "degraded", label: "性能降级" },
    { status: "outage", label: "服务中断" },
    { status: "maintenance", label: "维护中" },
    { status: "syncing", label: "同步中" },
    { status: "offline", label: "已离线" },
  ];

  it("renders all 6 statuses with default Chinese labels and distinct SVG glyphs", () => {
    const glyphSignatures = new Set<string>();

    for (const { status, label } of statusCases) {
      const { container, unmount } = renderWithStar(<PulsarStatus status={status} />);
      const root = container.querySelector(`[data-status="${status}"]`);
      expect(root).toBeInTheDocument();
      expect(root).toHaveAttribute("data-variant", "inline");
      expect(screen.getByText(label)).toBeInTheDocument();

      const svg = root!.querySelector("svg");
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      glyphSignatures.add(svg!.innerHTML);
      unmount();
    }

    expect(glyphSignatures.size).toBe(6);
  });

  it("supports inline, pill, and coordinate variants", () => {
    const { container, rerender } = renderWithStar(
      <PulsarStatus status="operational" variant="inline" />,
    );
    expect(container.querySelector('[data-variant="inline"]')).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <PulsarStatus status="degraded" variant="pill" />
      </StarProvider>,
    );
    const pill = container.querySelector('[data-variant="pill"]');
    expect(pill).toBeInTheDocument();
    expect(pill!.className).toContain("rounded-full");

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <PulsarStatus status="syncing" variant="coordinate" />
      </StarProvider>,
    );
    const coord = container.querySelector('[data-variant="coordinate"]');
    expect(coord).toBeInTheDocument();
    expect(coord!.className).toContain("font-star-mono");
  });

  it("hides visible text with hideLabel while preserving sr-only label and title", () => {
    const { container } = renderWithStar(
      <PulsarStatus status="maintenance" label="计划维护" hideLabel />,
    );
    const root = container.querySelector('[data-status="maintenance"]');
    expect(root).toHaveAttribute("title", "计划维护");
    const sr = root!.querySelector(".sr-only");
    expect(sr).toHaveTextContent("计划维护");
  });

  it("displays monospace latencyMs readout when finite and omits otherwise", () => {
    const { rerender } = renderWithStar(<PulsarStatus status="operational" latencyMs={24} />);
    expect(screen.getByText("24ms")).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <PulsarStatus status="operational" latencyMs={Number.NaN} />
      </StarProvider>,
    );
    expect(screen.queryByText(/ms$/)).not.toBeInTheDocument();
  });

  it("disables pulse wave and orbital spin when motion is reduced", () => {
    const { container: normalOp } = renderWithStar(<PulsarStatus status="operational" pulse />);
    expect(normalOp.querySelector(".star-pulsar-wave")).toBeInTheDocument();

    const { container: reducedOp } = renderWithStar(
      <PulsarStatus status="operational" pulse />,
      { motion: "reduced" },
    );
    expect(reducedOp.querySelector(".star-pulsar-wave")).not.toBeInTheDocument();

    const { container: normalSync } = renderWithStar(<PulsarStatus status="syncing" pulse />);
    expect(normalSync.querySelector(".star-spin-slow")).toBeInTheDocument();

    const { container: reducedSync } = renderWithStar(<PulsarStatus status="syncing" pulse />, {
      motion: "reduced",
    });
    expect(reducedSync.querySelector(".star-spin-slow")).not.toBeInTheDocument();

    const { container: reducedOutage } = renderWithStar(<PulsarStatus status="outage" pulse />, {
      motion: "reduced",
    });
    expect(reducedOutage.querySelector(".star-pulsar-dot")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                               SignalStrength                               */
/* -------------------------------------------------------------------------- */

describe("P6 SignalStrength", () => {
  it.each([0, 1, 2, 3, 4] as const)("renders explicit level %i with role=img and Chinese aria-label", (level) => {
    renderWithStar(<SignalStrength level={level} />);
    const el = screen.getByRole("img", { name: new RegExp(`射电信号强度：${level}/4 级`) });
    expect(el).toHaveAttribute("data-signal-level", String(level));
  });

  it.each([
    [-5, 0],
    [3, 1],
    [10, 2],
    [18, 3],
    [28, 4],
  ])("auto-maps snrDb=%i to level=%i", (snrDb, expectedLevel) => {
    renderWithStar(<SignalStrength snrDb={snrDb} showValue />);
    const el = screen.getByRole("img", {
      name: `射电信号强度：${expectedLevel}/4 级，信噪比 ${snrDb} dB`,
    });
    expect(el).toHaveAttribute("data-signal-level", String(expectedLevel));
    expect(screen.getByText(`${snrDb} dB`)).toBeInTheDocument();
  });

  it("shows level fraction when showValue is enabled without snrDb", () => {
    renderWithStar(<SignalStrength level={3} label="下行链路" showValue />);
    expect(screen.getByRole("img", { name: "下行链路：3/4 级" })).toBeInTheDocument();
    expect(screen.getByText("3/4")).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                            computeSlaPercentage                            */
/* -------------------------------------------------------------------------- */

describe("P6 computeSlaPercentage", () => {
  it("returns null for empty array or empty-only days", () => {
    expect(computeSlaPercentage([])).toBeNull();
    expect(
      computeSlaPercentage([
        { date: "2026-12-01", status: "empty" },
        { date: "2026-12-02", status: "empty" },
      ]),
    ).toBeNull();
  });

  it("ignores empty days when averaging mixed statuses", () => {
    const sla = computeSlaPercentage([
      { date: "2026-12-01", status: "operational" }, // 100
      { date: "2026-12-02", status: "empty" }, // ignored
      { date: "2026-12-03", status: "outage" }, // 0
      { date: "2026-12-04", status: "maintenance" }, // 100
    ]);
    // (100 + 0 + 100) / 3 = 66.6666... -> 66.67
    expect(sla).toBe(66.67);
  });

  it("respects explicit uptimePct override and rounds to 2 decimals", () => {
    const sla = computeSlaPercentage([
      { date: "2026-12-01", status: "degraded", uptimePct: 99.123 },
      { date: "2026-12-02", status: "operational", uptimePct: 99.984 },
      { date: "2026-12-03", status: "degraded", uptimePct: 98.556 },
    ]);
    // (99.123 + 99.984 + 98.556) / 3 = 99.221 -> 99.22
    expect(sla).toBe(99.22);
  });

  it("uses default degraded uptimePct (98.5) when omitted", () => {
    const sla = computeSlaPercentage([
      { date: "2026-12-01", status: "operational" },
      { date: "2026-12-02", status: "degraded" },
    ]);
    expect(sla).toBe(99.25);
  });
});

/* -------------------------------------------------------------------------- */
/*                             PulsarUptimeStrip                              */
/* -------------------------------------------------------------------------- */

describe("P6 PulsarUptimeStrip", () => {
  it.each([30, 60, 90])("renders %i day bars with SLA readout and baseline dates", (count) => {
    const days = makeDays(count);
    renderWithStar(
      <PulsarUptimeStrip name="织女中继站" region="VEGA-L2" days={days} latencyMs={18} />,
    );

    const group = screen.getByRole("group", { name: new RegExp(`织女中继站 ${count} 天可用率时间线`) });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(count);
    expect(screen.getByText("100.00% SLA")).toBeInTheDocument();
    expect(screen.getByText(days[0].date)).toBeInTheDocument();
    expect(screen.getByText(days[count - 1].date)).toBeInTheDocument();
  });

  it("uses tighter gap class when days > 60 for mobile density", () => {
    const days90 = makeDays(90);
    renderWithStar(<PulsarUptimeStrip name="密集阵列" days={days90} />);
    const group = screen.getByRole("group", { name: /密集阵列 90 天可用率时间线/ });
    expect(group.className).toContain("gap-px");
  });

  it("auto-derives status from latest non-empty day", () => {
    const days: UptimeDayEntry[] = [
      { date: "2026-12-20", status: "operational" },
      { date: "2026-12-21", status: "degraded" },
      { date: "2026-12-22", status: "empty" },
    ];
    const { container } = renderWithStar(<PulsarUptimeStrip name="自动推导节点" days={days} />);
    expect(container.querySelector('[data-status="degraded"]')).toBeInTheDocument();
  });

  it("displays '— SLA' and '无采样' when all days are empty", () => {
    const days: UptimeDayEntry[] = [
      { date: "2026-12-20", status: "empty" },
      { date: "2026-12-21", status: "empty" },
    ];
    renderWithStar(<PulsarUptimeStrip name="离线站点" days={days} />);
    expect(screen.getByText("— SLA")).toBeInTheDocument();
    expect(screen.getByText("无采样")).toBeInTheDocument();
  });

  it("supports keyboard roving nav (ArrowRight/ArrowLeft/Home/End/Escape) with Top-Layer tooltip", async () => {
    const user = userEvent.setup();
    const days: UptimeDayEntry[] = [
      { date: "2026-12-20", status: "operational", uptimePct: 100 },
      {
        date: "2026-12-21",
        status: "degraded",
        uptimePct: 97.5,
        downtimeMinutes: 36,
        incident: "接收机信噪比波动",
      },
      {
        date: "2026-12-22",
        status: "outage",
        uptimePct: 80,
        downtimeMinutes: 125,
        incident: "光纤中继链路中断",
      },
    ];

    renderWithStar(<PulsarUptimeStrip name="主射电阵" days={days} />);
    const buttons = within(screen.getByRole("group")).getAllByRole("button");

    expect(buttons[0]).toHaveAttribute("tabindex", "0");
    expect(buttons[1]).toHaveAttribute("tabindex", "-1");
    expect(buttons[2]).toHaveAttribute("tabindex", "-1");

    await user.tab();
    expect(buttons[0]).toHaveFocus();
    let tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("2026-12-20")).toBeInTheDocument();
    expect(within(tooltip).getByText("运行正常")).toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(buttons[1]).toHaveFocus();
    expect(buttons[1]).toHaveAttribute("tabindex", "0");
    expect(buttons[0]).toHaveAttribute("tabindex", "-1");
    tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("2026-12-21")).toBeInTheDocument();
    expect(within(tooltip).getByText("性能降级")).toBeInTheDocument();
    expect(within(tooltip).getByText("36 分钟")).toBeInTheDocument();
    expect(within(tooltip).getByText("接收机信噪比波动")).toBeInTheDocument();

    await user.keyboard("{End}");
    expect(buttons[2]).toHaveFocus();
    tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("2026-12-22")).toBeInTheDocument();
    expect(within(tooltip).getByText("服务中断")).toBeInTheDocument();
    expect(within(tooltip).getByText("2 小时 5 分钟")).toBeInTheDocument();
    expect(within(tooltip).getByText("光纤中继链路中断")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(buttons[1]).toHaveFocus();

    await user.keyboard("{Home}");
    expect(buttons[0]).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                           ObservatoryStatusBoard                           */
/* -------------------------------------------------------------------------- */

describe("P6 ObservatoryStatusBoard", () => {
  const baseDays = makeDays(10);

  it.each<[PulsarStatusType[], string, string]>([
    [["operational", "operational"], "all-operational", "所有观测节点运行正常"],
    [["operational", "maintenance"], "maintenance", "部分节点正在执行计划维护"],
    [["maintenance", "degraded"], "partial-degraded", "部分观测节点性能降级"],
    [["degraded", "outage"], "major-outage", "检测到节点服务中断"],
  ])("computes data-array-health=%s correctly", (statuses, expectedHealth, expectedHeadline) => {
    const services: UptimeServiceItem[] = statuses.map((status, idx) => ({
      id: `svc-${idx}`,
      name: `节点 ${idx + 1}`,
      status,
      days: baseDays,
    }));

    const { container } = renderWithStar(
      <ObservatoryStatusBoard title="观测阵列" services={services} />,
    );
    const banner = container.querySelector(`[data-array-health="${expectedHealth}"]`);
    expect(banner).toBeInTheDocument();
    expect(screen.getByText(expectedHeadline)).toBeInTheDocument();
  });

  it("renders SignalStrength (snrDb), updatedAt, legend, and surface override", () => {
    const services: UptimeServiceItem[] = [
      { id: "s1", name: "织女中继", region: "VEGA-L2", latencyMs: 18, days: baseDays },
    ];
    const { container, rerender } = renderWithStar(
      <ObservatoryStatusBoard
        title="阵列总览"
        services={services}
        snrDb={28.4}
        updatedAt="刚刚"
        surface="void"
      />,
    );

    const section = container.querySelector("section");
    expect(section).toHaveAttribute("data-surface", "void");
    expect(screen.getByRole("img", { name: /信噪比 28.4 dB/ })).toBeInTheDocument();
    expect(screen.getByText("28.4 dB")).toBeInTheDocument();
    expect(screen.getByText("刚刚")).toBeInTheDocument();
    expect(screen.getByLabelText("状态图例")).toBeInTheDocument();

    rerender(
      <StarProvider defaultSurface="glass">
        <ObservatoryStatusBoard services={services} surface="plate" showLegend={false} />
      </StarProvider>,
    );
    expect(container.querySelector("section")).toHaveAttribute("data-surface", "plate");
    expect(screen.queryByLabelText("状态图例")).not.toBeInTheDocument();
  });

  it("supports glass surface override and avoids nested buttons", () => {
    const services: UptimeServiceItem[] = [
      { id: "s1", name: "天蝎塔", days: baseDays },
    ];
    const { container } = renderWithStar(
      <ObservatoryStatusBoard services={services} surface="glass" />,
    );
    expect(container.querySelector("section")).toHaveAttribute("data-surface", "glass");
    expect(container.querySelector("button button")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                               MissionResult                                */
/* -------------------------------------------------------------------------- */

describe("P6 MissionResult", () => {
  const resultCases: Array<{
    status: MissionResultStatus;
    title: string;
    code: string;
    role: "status" | "alert";
  }> = [
    { status: "success", title: "任务指令已完成", code: "OK", role: "status" },
    { status: "pending", title: "轨道排程审核中", code: "PENDING", role: "status" },
    { status: "warning", title: "检测到部分异常", code: "WARN", role: "status" },
    { status: "error", title: "指令执行失败", code: "ERROR", role: "alert" },
    { status: "403", title: "禁航星域 · 权限受限", code: "HTTP 403", role: "status" },
    { status: "404", title: "目标坐标未收录", code: "HTTP 404", role: "status" },
    { status: "500", title: "星核服务过载", code: "HTTP 500", role: "alert" },
  ];

  it("renders all 7 statuses with default Chinese titles, codes, ARIA roles, and distinct emblems", () => {
    const emblemSignatures = new Set<string>();

    for (const { status, title, code, role } of resultCases) {
      const { container, unmount } = renderWithStar(<MissionResult status={status} />);
      const section = screen.getByRole(role);
      expect(section).toHaveAttribute("data-result-status", status);
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(screen.getByText(code)).toBeInTheDocument();

      const emblem = container.querySelector('svg[viewBox="0 0 120 120"]');
      expect(emblem).toBeInTheDocument();
      expect(emblem).toHaveAttribute("aria-hidden", "true");
      emblemSignatures.add(emblem!.innerHTML);
      unmount();
    }

    expect(emblemSignatures.size).toBe(7);
  });

  it("renders traceId with copy button that invokes clipboard write", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    renderWithStar(<MissionResult status="500" traceId="st_88f2a9c4e10d" />);
    expect(screen.getByText("st_88f2a9c4e10d")).toBeInTheDocument();

    const copyBtn = screen.getByRole("button", { name: "复制追踪号" });
    await user.click(copyBtn);
    expect(writeText).toHaveBeenCalledWith("st_88f2a9c4e10d");
  });

  it("renders diagnostics <dl> grid with tones and dual-channel sr-only labels", () => {
    const diagnostics: MissionResultDiagnostic[] = [
      { label: "执行节点", value: "VEGA-L2", mono: true, tone: "accent" },
      { label: "状态", value: "正常", tone: "success" },
      { label: "信噪比", value: "11.4 dB", mono: true, tone: "warning" },
      { label: "故障域", value: "core-02", tone: "danger" },
    ];

    const { container } = renderWithStar(
      <MissionResult status="warning" diagnostics={diagnostics} />,
    );
    const dl = container.querySelector("dl");
    expect(dl).toBeInTheDocument();
    expect(dl!.querySelectorAll("dt")).toHaveLength(4);
    expect(dl!.querySelectorAll("dd")).toHaveLength(4);
    expect(screen.getByText("提示：")).toHaveClass("sr-only");
    expect(screen.getByText("正常：")).toHaveClass("sr-only");
    expect(screen.getByText("警告：")).toHaveClass("sr-only");
    expect(screen.getByText("异常：")).toHaveClass("sr-only");
    expect(screen.getByText("VEGA-L2")).toHaveClass("font-star-mono");
  });

  it("renders children slot, actions, and extra footer content", () => {
    renderWithStar(
      <MissionResult
        status="success"
        primaryAction={<button type="button">返回总览</button>}
        secondaryAction={<button type="button">导出报告</button>}
        extra={<span>如需协助请联系值班站</span>}
      >
        <div data-testid="custom-step">步骤进度已归档</div>
      </MissionResult>,
    );

    expect(screen.getByTestId("custom-step")).toHaveTextContent("步骤进度已归档");
    expect(screen.getByRole("button", { name: "返回总览" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "导出报告" })).toBeInTheDocument();
    expect(screen.getByText("如需协助请联系值班站")).toBeInTheDocument();
  });

  it("toggles native <details> technicalDetails open and closed", async () => {
    const user = userEvent.setup();
    const { container } = renderWithStar(
      <MissionResult
        status="500"
        technicalDetails="HTTP 500 Internal Server Error\nQueueSaturationError"
        technicalDetailsLabel="展开错误堆栈"
      />,
    );

    const details = container.querySelector("details")!;
    const summary = screen.getByText("展开错误堆栈");
    expect(details).not.toHaveAttribute("open");

    await user.click(summary);
    expect(details).toHaveAttribute("open");
    expect(screen.getByText(/QueueSaturationError/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "复制技术详情" })).toBeInTheDocument();

    await user.click(summary);
    expect(details).not.toHaveAttribute("open");
    expect(container.querySelector("button button")).not.toBeInTheDocument();
  });

  it.each(["void", "glass", "plate"] as const)(
    "applies P5 surface override data-surface=%s",
    (surface) => {
      const { container } = renderWithStar(
        <MissionResult status="404" surface={surface} />,
      );
      expect(container.querySelector("section")).toHaveAttribute("data-surface", surface);
    },
  );

  it("disables pending orbital spin animations when motion is reduced", () => {
    const { container: full } = renderWithStar(<MissionResult status="pending" />, {
      motion: "standard",
    });
    expect(full.querySelector(".star-spin-slow")).toBeInTheDocument();
    expect(full.querySelector(".star-spin-slower-rev")).toBeInTheDocument();

    const { container: reduced } = renderWithStar(<MissionResult status="pending" />, {
      motion: "reduced",
    });
    expect(reduced.querySelector(".star-spin-slow")).not.toBeInTheDocument();
    expect(reduced.querySelector(".star-spin-slower-rev")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                             Registry Integrity                             */
/* -------------------------------------------------------------------------- */

describe("P6 Registry Integrity", () => {
  it("contains at least 117 unique entries across 8 categories", () => {
    expect(COMPONENT_REGISTRY.length).toBeGreaterThanOrEqual(117);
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

  it("registers all 3 P6 entries with valid categories and loaders", () => {
    const validCategories = new Set(Object.keys(CATEGORY_LABELS));
    const expected: Array<{ id: string; category: string }> = [
      { id: "pulsar-status", category: "core" },
      { id: "pulsar-uptime-strip", category: "data" },
      { id: "mission-result", category: "overlays" },
    ];

    for (const item of expected) {
      const entry = COMPONENT_REGISTRY.find((e) => e.id === item.id);
      expect(entry).toBeDefined();
      expect(entry?.category).toBe(item.category);
      expect(validCategories.has(entry!.category)).toBe(true);
      expect(typeof entry?.loadSource).toBe("function");
    }
  });
});
