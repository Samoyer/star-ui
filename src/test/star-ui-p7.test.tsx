import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ComputeTelemetryBar,
  CoreLoadMatrix,
  GpuReactorGauge,
  MemorySpectrumBar,
  StarProvider,
  SystemResourceMonitor,
  getThermalSpectralColor,
  type CpuCoreEntry,
  type GpuTelemetryMetrics,
  type MemorySegment,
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

function makeCores(count: number, loadFn?: (index: number, kind: "P" | "E") => number): CpuCoreEntry[] {
  const pCount = Math.floor(count / 2);
  return Array.from({ length: count }, (_, i) => {
    const kind: "P" | "E" = i < pCount ? "P" : "E";
    return {
      id: `c-${i}`,
      label: `C${i}`,
      kind,
      load: loadFn ? loadFn(i, kind) : kind === "P" ? 38 : 18,
      freqGhz: kind === "P" ? 4.4 : 2.8,
    };
  });
}

function makeGpu(overrides?: Partial<GpuTelemetryMetrics>): GpuTelemetryMetrics {
  return {
    name: "DeepSpace RTX-5090D",
    utilization: 64,
    vramUsedGb: 16.4,
    vramTotalGb: 24,
    temperatureC: 68,
    tempThresholdC: 80,
    powerWatts: 382,
    powerLimitWatts: 575,
    clockMhz: 2610,
    fanRpm: 1680,
    history: [48, 52, 60, 58, 64],
    ...overrides,
  };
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
/*                          getThermalSpectralColor                           */
/* -------------------------------------------------------------------------- */

describe("P7 getThermalSpectralColor", () => {
  it.each([
    [-10, "cool", "低温巡航"],
    [0, "cool", "低温巡航"],
    [44.9, "cool", "低温巡航"],
    [45, "warm", "标准负载"],
    [74, "warm", "标准负载"],
    [75, "hot", "高热逼近"],
    [89, "hot", "高热逼近"],
    [90, "overload", "超新星过载"],
    [100, "overload", "超新星过载"],
    [150, "overload", "超新星过载"],
    [Number.NaN, "cool", "低温巡航"],
  ] as const)("maps load=%s to level=%s (%s) with valid CSS color strings", (pct, level, label) => {
    const res = getThermalSpectralColor(pct);
    expect(res.level).toBe(level);
    expect(res.label).toBe(label);
    expect(res.color).toMatch(/^(var\(|color-mix\(in oklab,)/);
    expect(res.glow).toMatch(/^(var\(|color-mix\(in oklab,)/);
    expect(res.color).not.toMatch(/in[\s_]oklch/i);
    expect(res.glow).not.toMatch(/in[\s_]oklch/i);
  });
});

/* -------------------------------------------------------------------------- */
/*                               CoreLoadMatrix                               */
/* -------------------------------------------------------------------------- */

describe("P7 CoreLoadMatrix", () => {
  it.each([8, 16, 32])("renders %i logical cores with P/E badges", (count) => {
    const cores = makeCores(count);
    renderWithStar(<CoreLoadMatrix title="集群矩阵" cores={cores} />);

    const group = screen.getByRole("group", { name: new RegExp(`集群矩阵，共 ${count} 个逻辑核心`) });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(count);
    expect(within(group).getAllByText("P")).toHaveLength(count / 2);
    expect(within(group).getAllByText("E")).toHaveLength(count / 2);
  });

  it("auto-computes totalLoad, peak, and average when totalLoad is omitted", () => {
    const cores: CpuCoreEntry[] = [
      { id: "c0", label: "C0", kind: "P", load: 20 },
      { id: "c1", label: "C1", kind: "P", load: 40 },
      { id: "c2", label: "C2", kind: "E", load: 60 },
      { id: "c3", label: "C3", kind: "E", load: 80 },
    ];
    renderWithStar(<CoreLoadMatrix cores={cores} />);

    // avg = (20+40+60+80)/4 = 50, peak = 80
    expect(screen.getByText("峰值 80% · 均值 50%")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
  });

  it("honors explicit totalLoad, modelName, clockGhz, processCount, and systemLoad", () => {
    const cores = makeCores(8, () => 25);
    renderWithStar(
      <CoreLoadMatrix
        cores={cores}
        totalLoad={73}
        modelName="Orion-X8 · 4P + 4E"
        clockGhz={4.85}
        processCount={412}
        systemLoad={14.6}
      />,
    );

    expect(screen.getByText("73")).toBeInTheDocument();
    expect(screen.getByText("Orion-X8 · 4P + 4E")).toBeInTheDocument();
    expect(screen.getByText("系统 15%")).toBeInTheDocument();
    expect(screen.getByText("4.85 GHz")).toBeInTheDocument();
    expect(screen.getByText("412 线程/进程")).toBeInTheDocument();
  });

  it("renders status badges for cruising, hot, and overload (with supernova spike)", () => {
    const { container, rerender } = renderWithStar(
      <CoreLoadMatrix cores={makeCores(8, () => 40)} />,
    );
    expect(screen.getByText("巡航稳定")).toBeInTheDocument();
    expect(container.querySelector('[data-status="operational"]')).toBeInTheDocument();
    expect(screen.getByRole("group").querySelector('svg[viewBox="0 0 16 16"]')).not.toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <CoreLoadMatrix cores={makeCores(8, (i) => (i === 0 ? 82 : 30))} />
      </StarProvider>,
    );
    expect(screen.getByText("高热负载")).toBeInTheDocument();
    expect(container.querySelector('[data-status="degraded"]')).toBeInTheDocument();
    expect(screen.getByRole("group").querySelector('svg[viewBox="0 0 16 16"]')).not.toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <CoreLoadMatrix cores={makeCores(8, (i) => (i === 0 ? 96 : 30))} />
      </StarProvider>,
    );
    expect(screen.getByText("核心过载")).toBeInTheDocument();
    expect(container.querySelector('[data-status="outage"]')).toBeInTheDocument();
    const spike = screen.getByRole("group").querySelector('svg[viewBox="0 0 16 16"]');
    expect(spike).toBeInTheDocument();
    expect(spike).toHaveClass("star-pulsar-dot");
  });

  it("supports roving tabIndex and full keyboard nav opening/updating/closing tooltip", async () => {
    const user = userEvent.setup();
    const cores: CpuCoreEntry[] = Array.from({ length: 16 }, (_, i) => ({
      id: `k-${i}`,
      label: `C${i}`,
      kind: i < 8 ? "P" : "E",
      load: i === 0 ? 35 : i === 1 ? 82 : i === 8 ? 94 : i === 15 ? 18 : 24,
      freqGhz: 3.1 + i * 0.1,
    }));

    renderWithStar(<CoreLoadMatrix cores={cores} columns={8} />);
    const buttons = within(screen.getByRole("group")).getAllByRole("button");

    expect(buttons[0]).toHaveAttribute("tabindex", "0");
    expect(buttons[1]).toHaveAttribute("tabindex", "-1");

    await user.tab();
    expect(buttons[0]).toHaveFocus();
    let tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("C0")).toBeInTheDocument();
    expect(within(tooltip).getByText("性能核 · P")).toBeInTheDocument();
    expect(within(tooltip).getByText("35%")).toBeInTheDocument();
    expect(within(tooltip).getByText("3.10 GHz")).toBeInTheDocument();
    expect(within(tooltip).getByText("低温巡航")).toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(buttons[1]).toHaveFocus();
    expect(buttons[1]).toHaveAttribute("tabindex", "0");
    expect(buttons[0]).toHaveAttribute("tabindex", "-1");
    tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("C1")).toBeInTheDocument();
    expect(within(tooltip).getByText("82%")).toBeInTheDocument();
    expect(within(tooltip).getByText("高热逼近")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(buttons[0]).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(buttons[8]).toHaveFocus();
    tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("C8")).toBeInTheDocument();
    expect(within(tooltip).getByText("能效核 · E")).toBeInTheDocument();
    expect(within(tooltip).getByText("94%")).toBeInTheDocument();
    expect(within(tooltip).getByText("超新星过载")).toBeInTheDocument();

    await user.keyboard("{ArrowUp}");
    expect(buttons[0]).toHaveFocus();

    await user.keyboard("{End}");
    expect(buttons[15]).toHaveFocus();
    tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("C15")).toBeInTheDocument();

    await user.keyboard("{Home}");
    expect(buttons[0]).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("renders bottom dual-track SVG waveform for history and systemHistory", () => {
    const { container } = renderWithStar(
      <CoreLoadMatrix
        cores={makeCores(8)}
        history={[20, 35, 50, 62]}
        systemHistory={[6, 12, 18, 22]}
      />,
    );

    const chart = screen.getByRole("img", {
      name: /CPU 负载双轨波形图，共 4 个采样点，当前总负载 62%，系统态 22%，峰值 62%/,
    });
    expect(chart).toBeInTheDocument();
    expect(chart.querySelectorAll("polyline")).toHaveLength(2);
    expect(screen.getByText("总负载")).toBeInTheDocument();
    expect(screen.getByText("系统态")).toBeInTheDocument();
    expect(container.querySelector("button button")).not.toBeInTheDocument();
  });

  it("handles P5 surface override and omits data-surface when undefined", () => {
    const { container, rerender } = renderWithStar(
      <CoreLoadMatrix cores={makeCores(8)} />,
    );
    expect(container.querySelector("section")).not.toHaveAttribute("data-surface");

    for (const surface of ["void", "glass", "plate"] as const) {
      rerender(
        <StarProvider defaultSurface="glass">
          <CoreLoadMatrix cores={makeCores(8)} surface={surface} />
        </StarProvider>,
      );
      expect(container.querySelector("section")).toHaveAttribute("data-surface", surface);
    }
  });

  it("disables supernova pulse dot when motion is reduced", () => {
    const { container } = renderWithStar(
      <CoreLoadMatrix cores={makeCores(8, (i) => (i === 0 ? 96 : 20))} />,
      { motion: "reduced" },
    );
    const spike = screen.getByRole("group").querySelector('svg[viewBox="0 0 16 16"]');
    expect(spike).toBeInTheDocument();
    expect(spike).not.toHaveClass("star-pulsar-dot");
    expect(container.querySelector(".star-pulsar-dot")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                              GpuReactorGauge                               */
/* -------------------------------------------------------------------------- */

describe("P7 GpuReactorGauge", () => {
  it("renders name, slotLabel, dual-ring role=img SVG with aria-label, and exact VRAM readout", () => {
    renderWithStar(<GpuReactorGauge gpu={makeGpu()} slotLabel="PCIe 5.0 ×16 · SLOT 0" />);

    expect(screen.getByRole("heading", { name: "DeepSpace RTX-5090D" })).toBeInTheDocument();
    expect(screen.getByText("PCIe 5.0 ×16 · SLOT 0")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /DeepSpace RTX-5090D GPU 反应堆仪表：核心算力 64%，显存 16.4 \/ 24 GB（68%），核心温度 68°C（阈值 80°C），状态引力稳定/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("VRAM 16.4 / 24 GB")).toBeInTheDocument();
  });

  it.each([
    { util: 64, temp: 68, threshold: 80, status: "operational", label: "引力稳定" },
    { util: 96, temp: 72, threshold: 80, status: "degraded", label: "满载运转" },
    { util: 88, temp: 80, threshold: 80, status: "degraded", label: "热阈值告警" },
    { util: 92, temp: 88, threshold: 80, status: "outage", label: "红巨星过热" },
  ] as const)("maps thermal/util state (%j) correctly", ({ util, temp, threshold, status, label }) => {
    const { container } = renderWithStar(
      <GpuReactorGauge
        gpu={makeGpu({ utilization: util, temperatureC: temp, tempThresholdC: threshold })}
      />,
    );
    expect(container.querySelector(`[data-status="${status}"]`)).toBeInTheDocument();
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("honors custom tempThresholdC", () => {
    const { container } = renderWithStar(
      <GpuReactorGauge gpu={makeGpu({ temperatureC: 72, tempThresholdC: 70 })} />,
    );
    expect(container.querySelector("section")).toHaveAttribute("data-thermal-state", "hot");
    expect(screen.getByText("热阈值告警")).toBeInTheDocument();
    expect(screen.getByText("阈值 70°C")).toBeInTheDocument();
    expect(screen.getByText("超出阈值")).toBeInTheDocument();
  });

  it("renders de-boxed telemetry strip (power, clock, fan) and mini history sparkline", () => {
    renderWithStar(<GpuReactorGauge gpu={makeGpu()} />);

    expect(screen.getByText("382 W")).toBeInTheDocument();
    expect(screen.getByText("/ 575 W")).toBeInTheDocument();
    expect(screen.getByText("2610 MHz")).toBeInTheDocument();
    expect(screen.getByText("1680 RPM")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /DeepSpace RTX-5090D 算力趋势图，共 5 个采样点，当前 64%，峰值 64%/,
      }),
    ).toBeInTheDocument();
  });

  it("handles P5 surface override and omits data-surface when undefined", () => {
    const { container, rerender } = renderWithStar(<GpuReactorGauge gpu={makeGpu()} />);
    expect(container.querySelector("section")).not.toHaveAttribute("data-surface");

    for (const surface of ["void", "glass", "plate"] as const) {
      rerender(
        <StarProvider defaultSurface="glass">
          <GpuReactorGauge gpu={makeGpu()} surface={surface} />
        </StarProvider>,
      );
      expect(container.querySelector("section")).toHaveAttribute("data-surface", surface);
    }
  });

  it("suppresses red-giant pulsing corona dot when motion is reduced", () => {
    const hotGpu = makeGpu({ temperatureC: 89, tempThresholdC: 80 });
    const { container: full } = renderWithStar(<GpuReactorGauge gpu={hotGpu} />, {
      motion: "standard",
    });
    expect(full.querySelectorAll(".star-pulsar-dot").length).toBeGreaterThan(0);

    const { container: reduced } = renderWithStar(<GpuReactorGauge gpu={hotGpu} />, {
      motion: "reduced",
    });
    expect(reduced.querySelectorAll(".star-pulsar-dot")).toHaveLength(0);
  });
});

/* -------------------------------------------------------------------------- */
/*                             MemorySpectrumBar                              */
/* -------------------------------------------------------------------------- */

describe("P7 MemorySpectrumBar", () => {
  it("renders canonical segments (active/wired/compressed/cached)", () => {
    const { container } = renderWithStar(
      <MemorySpectrumBar
        totalGb={64}
        activeGb={20}
        wiredGb={10}
        compressedGb={4}
        cachedGb={6}
      />,
    );

    expect(screen.getByText("40.0 / 64 GB")).toBeInTheDocument();
    expect(screen.getByText("可用 24.0 GB")).toBeInTheDocument();
    for (const id of ["active", "wired", "compressed", "cached"]) {
      expect(container.querySelector(`[data-segment-id="${id}"]`)).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: /活跃内存/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /内核锁定/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /压缩内存/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /文件缓存/ })).toBeInTheDocument();
  });

  it("supports custom segments and fallback single usedGb", () => {
    const custom: MemorySegment[] = [
      { id: "model", label: "模型权重", valueGb: 28, tone: "accent" },
      { id: "kv", label: "KV 缓存", valueGb: 12, tone: "warning" },
    ];
    const { container, rerender } = renderWithStar(
      <MemorySpectrumBar totalGb={64} segments={custom} />,
    );
    expect(container.querySelector('[data-segment-id="model"]')).toBeInTheDocument();
    expect(container.querySelector('[data-segment-id="kv"]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /模型权重/ })).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <MemorySpectrumBar totalGb={64} usedGb={32} />
      </StarProvider>,
    );
    expect(container.querySelector('[data-segment-id="used"]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /已用内存/ })).toBeInTheDocument();
    expect(screen.getByText("32.0 / 64 GB")).toBeInTheDocument();
  });

  it.each([
    { usedGb: 30, expected: "nominal", label: "内存充裕" },
    { usedGb: 50, expected: "warning", label: "压力偏高" },
    { usedGb: 60, expected: "critical", label: "内存吃紧" },
  ] as const)("auto-derives pressure=%s for usedGb=%i/64", ({ usedGb, expected, label }) => {
    const { container } = renderWithStar(<MemorySpectrumBar totalGb={64} usedGb={usedGb} />);
    expect(container.querySelector("section")).toHaveAttribute("data-memory-pressure", expected);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("honors explicit pressure override", () => {
    const { container } = renderWithStar(
      <MemorySpectrumBar totalGb={64} usedGb={16} pressure="critical" />,
    );
    expect(container.querySelector("section")).toHaveAttribute("data-memory-pressure", "critical");
    expect(screen.getByText("内存吃紧")).toBeInTheDocument();
  });

  it("toggles highlight state via interactive legend aria-pressed buttons", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <MemorySpectrumBar totalGb={64} activeGb={24} wiredGb={12} cachedGb={8} />,
    );

    const activeBtn = screen.getByRole("button", { name: /活跃内存/ });
    const wiredBtn = screen.getByRole("button", { name: /内核锁定/ });
    expect(activeBtn).toHaveAttribute("aria-pressed", "false");
    expect(wiredBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(activeBtn);
    expect(activeBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/聚焦 活跃内存 24.0 GB/)).toBeInTheDocument();

    await user.click(activeBtn);
    expect(activeBtn).toHaveAttribute("aria-pressed", "false");
    await user.unhover(activeBtn);
    expect(screen.queryByText(/聚焦 活跃内存/)).not.toBeInTheDocument();
  });

  it("renders Swap progress rail, mini history sparkline, and P5 surface override", () => {
    const { container, rerender } = renderWithStar(
      <MemorySpectrumBar
        totalGb={64}
        usedGb={40}
        swapUsedGb={4}
        swapTotalGb={16}
        history={[55, 58, 63]}
      />,
    );

    const progress = screen.getByRole("progressbar", { name: /交换区 Swap 使用率 25%/ });
    expect(progress).toHaveAttribute("aria-valuenow", "25");
    expect(screen.getByText("4.0 / 16 GB (25%)")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /内存占用趋势图，共 3 个采样点，当前 63%，峰值 63%/ }),
    ).toBeInTheDocument();
    expect(container.querySelector("section")).not.toHaveAttribute("data-surface");

    rerender(
      <StarProvider defaultSurface="glass">
        <MemorySpectrumBar totalGb={64} usedGb={40} surface="plate" />
      </StarProvider>,
    );
    expect(container.querySelector("section")).toHaveAttribute("data-surface", "plate");
  });
});

/* -------------------------------------------------------------------------- */
/*                            ComputeTelemetryBar                             */
/* -------------------------------------------------------------------------- */

describe("P7 ComputeTelemetryBar", () => {
  it("renders compact readouts, inline sparklines, and health PulsarStatus without trigger button", () => {
    const { container } = renderWithStar(
      <ComputeTelemetryBar
        hostLabel="ORION-GPU-01"
        cpuPct={42}
        gpuPct={68}
        vramUsedGb={16.4}
        vramTotalGb={24}
        memUsedGb={41.2}
        memTotalGb={64}
        tempC={68}
        cpuHistory={[30, 38, 42]}
        gpuHistory={[55, 62, 68]}
        memHistory={[60, 62, 64]}
      />,
    );

    expect(screen.getByText("ORION-GPU-01")).toBeInTheDocument();
    expect(screen.getByText("42%")).toBeInTheDocument();
    expect(screen.getByText("68%")).toBeInTheDocument();
    expect(screen.getByText("16.4/24G")).toBeInTheDocument();
    expect(screen.getByText("41.2/64G")).toBeInTheDocument();
    expect(screen.getByText("68°C")).toBeInTheDocument();
    expect(container.querySelector('[data-status="operational"]')).toBeInTheDocument();
    expect(container.querySelectorAll("svg.h-3.w-8")).toHaveLength(3);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("opens CoronaPopover with proportional bars when expandable is true (no nested buttons)", async () => {
    const user = userEvent.setup();
    const { container } = renderWithStar(
      <ComputeTelemetryBar
        hostLabel="ORION-GPU-01"
        cpuPct={82}
        gpuPct={88}
        vramUsedGb={20}
        vramTotalGb={24}
        memUsedGb={48}
        memTotalGb={64}
        tempC={76}
        expandable
      />,
    );

    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(container.querySelector("button button")).not.toBeInTheDocument();
    expect(container.querySelector('[data-status="degraded"]')).toBeInTheDocument();

    await user.click(buttons[0]);
    const dialog = screen.getByRole("dialog", { name: "算力遥测详情" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("progressbar", { name: /CPU 算力 82%/ })).toBeInTheDocument();
    expect(within(dialog).getByRole("progressbar", { name: /GPU 算力 88%/ })).toBeInTheDocument();
    expect(within(dialog).getByRole("progressbar", { name: /VRAM 显存 83%/ })).toBeInTheDocument();
    expect(within(dialog).getByRole("progressbar", { name: /系统内存 75%/ })).toBeInTheDocument();
    expect(within(dialog).getByText("温度偏高")).toBeInTheDocument();
  });

  it("supports P5 surface override and omits data-surface when undefined", () => {
    const { container, rerender } = renderWithStar(
      <ComputeTelemetryBar cpuPct={20} memUsedGb={16} memTotalGb={64} />,
    );
    expect(container.firstElementChild).not.toHaveAttribute("data-surface");

    rerender(
      <StarProvider defaultSurface="glass">
        <ComputeTelemetryBar cpuPct={20} memUsedGb={16} memTotalGb={64} surface="void" />
      </StarProvider>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-surface", "void");
  });
});

/* -------------------------------------------------------------------------- */
/*                           SystemResourceMonitor                            */
/* -------------------------------------------------------------------------- */

describe("P7 SystemResourceMonitor", () => {
  it("composes hostName, subtitle, compact bar toggle, single gpu, memory, and headerActions", () => {
    const { rerender } = renderWithStar(
      <SystemResourceMonitor
        hostName="深空节点 · ALPHA"
        subtitle="16C · RTX-5090D · 64GB"
        cpu={{ cores: makeCores(8), title: "CPU 矩阵" }}
        gpu={makeGpu()}
        memory={{ title: "内存分布", totalGb: 64, usedGb: 32 }}
        headerActions={<button type="button">压力测试</button>}
        showCompactBar
      />,
    );

    expect(screen.getByRole("heading", { name: "深空节点 · ALPHA" })).toBeInTheDocument();
    expect(screen.getByText("16C · RTX-5090D · 64GB")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "压力测试" })).toBeInTheDocument();
    expect(screen.getByText("CPU")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "CPU 矩阵" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "DeepSpace RTX-5090D" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "内存分布" })).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <SystemResourceMonitor
          hostName="深空节点 · ALPHA"
          cpu={{ cores: makeCores(8), title: "CPU 矩阵" }}
          gpu={makeGpu()}
          memory={{ title: "内存分布", totalGb: 64, usedGb: 32 }}
          showCompactBar={false}
        />
      </StarProvider>,
    );
    expect(screen.queryByText("VRAM")).not.toBeInTheDocument();
  });

  it("renders multi-GPU list (gpus[]) with slot labels", () => {
    renderWithStar(
      <SystemResourceMonitor
        cpu={{ cores: makeCores(8) }}
        gpus={[
          makeGpu({ name: "GPU Alpha" }),
          makeGpu({ name: "GPU Beta", utilization: 40, temperatureC: 58 }),
        ]}
        memory={{ totalGb: 64, usedGb: 24 }}
      />,
    );

    expect(screen.getByRole("heading", { name: "GPU Alpha" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "GPU Beta" })).toBeInTheDocument();
    expect(screen.getByText("GPU 0")).toBeInTheDocument();
    expect(screen.getByText("GPU 1")).toBeInTheDocument();
  });

  it("renders WCAG 2.2.2 Pause/Resume button and invokes onPauseToggle", async () => {
    const user = userEvent.setup();
    const onPauseToggle = vi.fn();
    const { container, rerender } = renderWithStar(
      <SystemResourceMonitor
        cpu={{ cores: makeCores(8) }}
        memory={{ totalGb: 64, usedGb: 24 }}
        paused={false}
        onPauseToggle={onPauseToggle}
      />,
    );

    const outer = container.querySelector("section")!;
    expect(outer).toHaveAttribute("data-telemetry-paused", "false");
    const pauseBtn = screen.getByRole("button", { name: "暂停采样" });
    expect(pauseBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(pauseBtn);
    expect(onPauseToggle).toHaveBeenCalledTimes(1);

    rerender(
      <StarProvider defaultMotionLevel="standard">
        <SystemResourceMonitor
          cpu={{ cores: makeCores(8) }}
          memory={{ totalGb: 64, usedGb: 24 }}
          paused
          onPauseToggle={onPauseToggle}
        />
      </StarProvider>,
    );
    expect(outer).toHaveAttribute("data-telemetry-paused", "true");
    const resumeBtn = screen.getByRole("button", { name: "恢复实时采样" });
    expect(resumeBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("applies glass/border surface only on outer panel and void/de-boxed on inner children", () => {
    const { container } = renderWithStar(
      <SystemResourceMonitor
        surface="glass"
        cpu={{ cores: makeCores(8) }}
        gpu={makeGpu()}
        memory={{ totalGb: 64, usedGb: 24 }}
      />,
    );

    const outer = container.querySelector("section")!;
    expect(outer).toHaveAttribute("data-surface", "glass");
    expect(outer.className).toContain("star-surface-panel");
    expect(outer.className).not.toContain("!bg-transparent");

    const innerSections = Array.from(outer.querySelectorAll("section"));
    expect(innerSections).toHaveLength(3); // CoreLoadMatrix, GpuReactorGauge, MemorySpectrumBar
    for (const inner of innerSections) {
      expect(inner).toHaveAttribute("data-surface", "void");
      expect(inner.className).toContain("!border-0");
      expect(inner.className).toContain("!bg-transparent");
    }

    const innerBar = outer.querySelector('[data-surface="void"].rounded-xl');
    expect(innerBar).toBeInTheDocument();
    expect(innerBar!.className).toContain("!border-0");
    expect(innerBar!.className).toContain("!bg-transparent");
    expect(container.querySelector("button button")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                           P7 Registry Integrity                            */
/* -------------------------------------------------------------------------- */

describe("P7 Registry Integrity", () => {
  it("contains at least 120 unique entries across 8 categories", () => {
    expect(COMPONENT_REGISTRY.length).toBeGreaterThanOrEqual(120);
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

  it("registers all 3 P7 entries in 'data' category with callable loadSource loaders", () => {
    const expectedIds = [
      "core-load-matrix",
      "gpu-reactor-gauge",
      "compute-telemetry-bar",
    ];
    for (const id of expectedIds) {
      const entry = COMPONENT_REGISTRY.find((e) => e.id === id);
      expect(entry).toBeDefined();
      expect(entry?.category).toBe("data");
      expect(typeof entry?.loadSource).toBe("function");
    }
  });
});
