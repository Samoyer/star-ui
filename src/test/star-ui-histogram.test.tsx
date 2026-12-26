import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  StarHistogram,
  computeHistogramBins,
  computeHistogramStats,
  type StarHistogramBinInput,
} from "@/components/star-ui/star-histogram";
import { StarProvider, type StarSurfaceStyle } from "@/components/star-ui/star-provider";
import { COMPONENT_REGISTRY } from "@/showcase/registry";

const SAMPLE_VALUES = [
  10.5, 11.2, 11.8, 12.1, 12.4, 12.6, 12.8, 12.9, 13.0, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7,
  13.8, 14.0, 14.2, 14.5, 14.9, 15.3, 15.8, 16.4,
];

function renderWithStar(
  ui: React.ReactElement,
  motionLevel: "standard" | "vivid" | "reduced" = "standard",
  surface: StarSurfaceStyle = "glass",
) {
  return render(
    <StarProvider defaultMotionLevel={motionLevel} defaultSurface={surface}>
      {ui}
    </StarProvider>,
  );
}

describe("StarHistogram pure statistical engine", () => {
  it("computeHistogramStats filters non-finite inputs and calculates accurate summary metrics", () => {
    expect(computeHistogramStats([])).toBeNull();
    expect(computeHistogramStats([Number.NaN, Number.POSITIVE_INFINITY])).toBeNull();

    const stats = computeHistogramStats([10, 20, 30, 40, 50, Number.NaN]);
    expect(stats).not.toBeNull();
    expect(stats?.count).toBe(5);
    expect(stats?.min).toBe(10);
    expect(stats?.max).toBe(50);
    expect(stats?.mean).toBeCloseTo(30, 5);
    expect(stats?.median).toBeCloseTo(30, 5);
    expect(stats?.stdDev).toBeCloseTo(Math.sqrt(200), 4);
    expect(stats?.p95).toBeGreaterThanOrEqual(45);
  });

  it("computeHistogramBins supports fd, scott, sturges, explicit binCount, and binSize", () => {
    const fixed = computeHistogramBins(SAMPLE_VALUES, { binCount: 6 });
    expect(fixed).toHaveLength(6);
    const totalCount = fixed.reduce((acc, b) => acc + b.count, 0);
    expect(totalCount).toBe(SAMPLE_VALUES.length);
    expect(fixed[fixed.length - 1].cumulativePct).toBeCloseTo(100, 4);

    // Density integral (sum of density * binWidth) must equal 1
    const areaIntegral = fixed.reduce((acc, b) => acc + b.density * (b.x1 - b.x0), 0);
    expect(areaIntegral).toBeCloseTo(1, 4);

    const bySize = computeHistogramBins([0, 2, 4, 6, 8, 10], { binSize: 2.5 });
    expect(bySize).toHaveLength(4);

    expect(computeHistogramBins(SAMPLE_VALUES, { method: "sturges" }).length).toBeGreaterThanOrEqual(4);
    expect(computeHistogramBins(SAMPLE_VALUES, { method: "scott" }).length).toBeGreaterThanOrEqual(4);
    expect(computeHistogramBins(SAMPLE_VALUES, { method: "fd" }).length).toBeGreaterThanOrEqual(5);
  });
});

describe("StarHistogram component rendering, interaction & a11y", () => {
  it("renders contiguous bins, KDE density curve, CDF curve, statistical lines, and stats strip", () => {
    const { container } = renderWithStar(
      <StarHistogram
        title="Gaia 星等分布"
        values={SAMPLE_VALUES}
        unit="mag"
        binCount={8}
        colorMode="spectral"
        showDensityCurve
        showCumulative
        showMean
        showMedian
        percentiles={[95]}
        showStats
      />,
    );

    expect(screen.getByRole("img", { name: "Gaia 星等分布" })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-histogram-bar="true"]').length).toBeGreaterThan(0);
    expect(container.querySelector('[data-kde-curve="true"]')).not.toBeNull();
    expect(container.querySelector('[data-cdf-curve="true"]')).not.toBeNull();
    expect(container.querySelector('[data-ref-line="mean"]')).not.toBeNull();
    expect(container.querySelector('[data-ref-line="median"]')).not.toBeNull();
    expect(container.querySelector('[data-ref-line="p95"]')).not.toBeNull();
    expect(container.querySelector('[data-histogram-stats="true"]')).not.toBeNull();
  });

  it("supports pre-binned intervals and percentage / density metrics", () => {
    const preBins: StarHistogramBinInput[] = [
      { x0: 0, x1: 10, count: 12 },
      { x0: 10, x1: 20, count: 28 },
      { x0: 20, x1: 30, count: 10 },
    ];
    const { container, rerender } = renderWithStar(
      <StarHistogram title="预分箱测试" bins={preBins} metric="percentage" />,
    );
    expect(container.querySelectorAll('[data-histogram-bar="true"]')).toHaveLength(3);
    expect(screen.getByText("50")).toBeInTheDocument();

    rerender(
      <StarProvider>
        <StarHistogram title="预分箱测试" bins={preBins} metric="density" />
      </StarProvider>,
    );
    expect(screen.getByText("概率密度")).toBeInTheDocument();
  });

  it("supports keyboard roving focus, Top-Layer tooltip, bin selection, and accessible data table toggle", async () => {
    const user = userEvent.setup();
    const onBinSelect = vi.fn();

    renderWithStar(
      <StarHistogram
        title="键盘交互直方图"
        values={SAMPLE_VALUES}
        binCount={6}
        unit="ms"
        onBinSelect={onBinSelect}
        showDataTableToggle
      />,
    );

    const binButtons = screen
      .getAllByRole("button")
      .filter((btn) => btn.getAttribute("aria-label")?.startsWith("区间 "));
    expect(binButtons).toHaveLength(6);

    // Focus first bin -> tooltip opens; ArrowRight moves focus to second bin
    fireEvent.focus(binButtons[0]);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.keyDown(binButtons[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(binButtons[1]);

    // Enter selects bin
    fireEvent.keyDown(binButtons[1], { key: "Enter" });
    expect(onBinSelect).toHaveBeenCalledTimes(1);
    expect(onBinSelect.mock.calls[0][0].index).toBe(1);

    // Toggle accessible semantic data table
    const tableBtn = screen.getByRole("button", { name: "数据表" });
    expect(tableBtn).toHaveAttribute("aria-expanded", "false");
    await user.click(tableBtn);
    expect(tableBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("supports drag brushing across bins with live summary badge and reset", async () => {
    const user = userEvent.setup();
    const onRangeSelect = vi.fn();

    const { container } = renderWithStar(
      <StarHistogram
        title="刷选直方图"
        values={SAMPLE_VALUES}
        binCount={6}
        brushable
        onRangeSelect={onRangeSelect}
      />,
    );

    const binButtons = screen
      .getAllByRole("button")
      .filter((btn) => btn.getAttribute("aria-label")?.startsWith("区间 "));

    fireEvent.pointerDown(binButtons[1], { button: 0 });
    fireEvent.pointerMove(binButtons[3]);
    fireEvent.pointerUp(binButtons[3]);

    expect(onRangeSelect).toHaveBeenCalledTimes(1);
    const [range, matched] = onRangeSelect.mock.calls[0];
    expect(range).toHaveLength(2);
    expect(matched).toHaveLength(3);
    expect(container.querySelector('[data-brush-summary="true"]')).not.toBeNull();
    expect(container.querySelector('[data-brush-band="true"]')).not.toBeNull();

    // Clear brush selection
    await user.click(screen.getByRole("button", { name: "清除刷选区间" }));
    expect(onRangeSelect).toHaveBeenLastCalledWith(null, []);
    expect(container.querySelector('[data-brush-summary="true"]')).toBeNull();
  });

  it("renders DeepVoidEmpty on empty samples and honors P5 surface & reduced motion", () => {
    const { container, rerender } = renderWithStar(
      <StarHistogram title="空数据直方图" values={[]} surface="void" />,
      "reduced",
    );

    expect(screen.getByText("暂无分布样本")).toBeInTheDocument();
    const panel = container.querySelector("figure.star-surface-panel");
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute("data-surface")).toBe("void");

    for (const s of ["void", "glass", "plate"] as const) {
      rerender(
        <StarProvider defaultMotionLevel="reduced">
          <StarHistogram title="材质校验" values={SAMPLE_VALUES} surface={s} />
        </StarProvider>,
      );
      expect(container.querySelector(`figure.star-surface-panel[data-surface="${s}"]`)).not.toBeNull();
    }
  });

  it("is registered in COMPONENT_REGISTRY under data category", () => {
    const entry = COMPONENT_REGISTRY.find((item) => item.id === "star-histogram");
    expect(entry).toBeDefined();
    expect(entry?.name).toBe("StarHistogram");
    expect(entry?.category).toBe("data");
  });
});
