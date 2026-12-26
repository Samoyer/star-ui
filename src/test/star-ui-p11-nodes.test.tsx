// @ts-expect-error -- @types/node is intentionally absent; Vitest runs in Node and resolves node:fs
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

import { StarProvider } from "@/components/star-ui/star-provider";
import {
  getStarNodeToneColor,
  StarNodeCard,
  StarNodeMetricField,
  StarNodeParamRow,
  StarNodePort,
  StarNodeSelectField,
  StarNodeSliderField,
  StarNodeToggleField,
  StarNodeToolbar,
  StarNodeToolbarButton,
  type StarNodeAppearance,
  type StarNodeTone,
} from "@/components/star-ui/star-node-card";
import {
  computeStarEdgePath,
  StarNodeCanvas,
  StarNodeEdgeLayer,
  StarNodeHudPill,
  StarNodeMinimap,
  type StarNodeCanvasHandle,
} from "@/components/star-ui/star-node-canvas";
import {
  StarImageBatchOutputNode,
  StarImagePreviewNode,
  StarImageProcessNode,
  StarImageSequenceNode,
  StarImageSourceNode,
} from "@/components/star-ui/star-node-presets";
import { COMPONENT_REGISTRY } from "@/showcase/registry";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
  delete document.documentElement.dataset.starSurface;
  delete document.documentElement.dataset.starDensity;
});

/* -------------------------------------------------------------------------- */
/*                     1. Restrained Tokens & Material Audit                  */
/* -------------------------------------------------------------------------- */

describe("P11 Restrained Starry Node Tokens & Materials", () => {
  it("defines quiet obsidian node styles, 2px hairline range slider, and zero oklch in star-tokens.css", () => {
    const css = readFileSync("src/styles/star-tokens.css", "utf8") as string;

    expect(css).toContain("--star-node-selected-ring");
    expect(css).toContain("--star-node-running-border");
    expect(css).toContain(".star-node-card");
    expect(css).toContain("--node-range-track-h: 2px");
    expect(css).not.toMatch(/in[\s_]oklch/i);
  });

  it("maps all 6 semantic tones to Star UI CSS variables", () => {
    const tones: StarNodeTone[] = ["accent", "info", "success", "warning", "danger", "nebula"];
    for (const t of tones) {
      expect(getStarNodeToneColor(t)).toMatch(/^var\(--star-/);
    }
  });
});

/* -------------------------------------------------------------------------- */
/*                2. StarNodeCard, Edge Ports & Param Rows                    */
/* -------------------------------------------------------------------------- */

describe("P11 StarNodeCard (Clean Single-Row Header, Edge Ports, Drag & Params)", () => {
  it.each<StarNodeAppearance>(["observatory", "constellation"])(
    "renders clean '%s' card with single-row header, badge, edge ring ports, and P5/P9 attributes",
    (appearance) => {
      const { container } = render(
        <StarProvider>
          <StarNodeCard
            nodeId="img-1"
            title="背景均衡"
            badge="CoreML"
            appearance={appearance}
            tone="success"
            selected
            surface="void"
            density="compact"
            ports={[
              { id: "in", side: "left", label: "图像输入" },
              { id: "out", side: "right", label: "图像输出" },
            ]}
            toolbar={
              <StarNodeToolbar>
                <StarNodeToolbarButton>复位</StarNodeToolbarButton>
              </StarNodeToolbar>
            }
          />
        </StarProvider>,
      );

      const card = container.querySelector('[data-node-id="img-1"]');
      expect(card).toHaveAttribute("data-node-appearance", appearance);
      expect(card).toHaveAttribute("data-selected", "true");
      expect(card).toHaveAttribute("data-surface", "void");
      expect(card).toHaveAttribute("data-density", "compact");
      expect(screen.getByText("背景均衡")).toBeInTheDocument();
      expect(screen.getByText("CoreML")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "图像输入" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "图像输出" })).toBeInTheDocument();
    },
  );

  it("supports keyboard selection, arrow-key nudging, pointer dragging, and collapse toggle", () => {
    const onSelect = vi.fn();
    const onPositionChange = vi.fn();
    const onCollapsedChange = vi.fn();

    render(
      <StarProvider>
        <StarNodeCard
          nodeId="drag-node"
          title="可拖拽处理节点"
          x={100}
          y={120}
          draggable
          onSelect={onSelect}
          onPositionChange={onPositionChange}
          collapsed={false}
          onCollapsedChange={onCollapsedChange}
        >
          <span>参数区</span>
        </StarNodeCard>
      </StarProvider>,
    );

    const card = screen.getByRole("group", { name: "可拖拽处理节点" });
    fireEvent.keyDown(card, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(card, { key: "ArrowRight" });
    expect(onPositionChange).toHaveBeenLastCalledWith(116, 120);

    fireEvent.keyDown(card, { key: "ArrowDown", shiftKey: true });
    expect(onPositionChange).toHaveBeenLastCalledWith(100, 168);

    fireEvent(card, new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 200, clientY: 200 }));
    fireEvent(card, new MouseEvent("pointermove", { bubbles: true, clientX: 245, clientY: 230 }));
    fireEvent(card, new MouseEvent("pointerup", { bubbles: true, clientX: 245, clientY: 230 }));
    expect(onPositionChange).toHaveBeenLastCalledWith(145, 150);

    fireEvent.click(screen.getByRole("button", { name: "折叠节点内容" }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
  });

  it("handles edge StarNodePort clicks and all 5 pointer-safe parameter row widgets", () => {
    const onPortClick = vi.fn();
    const onSlider = vi.fn();
    const onToggle = vi.fn();
    const onSelectVal = vi.fn();

    render(
      <StarProvider>
        <div>
          <StarNodePort id="p-out" side="right" label="成片输出" onPortClick={onPortClick} />
          <StarNodeParamRow label="色深">
            <span>16-bit</span>
          </StarNodeParamRow>
          <StarNodeSliderField
            label="拉伸系数 D"
            value={2.4}
            min={0.5}
            max={4}
            step={0.1}
            onChange={onSlider}
          />
          <StarNodeToggleField label="自动过滤模糊帧" checked={false} onChange={onToggle} />
          <StarNodeSelectField
            label="插值算法"
            value="lanczos"
            options={[
              { value: "lanczos", label: "Lanczos-3" },
              { value: "bicubic", label: "Bicubic" },
            ]}
            onChange={onSelectVal}
          />
          <StarNodeMetricField label="瓦片进度 64/64" value="312" unit="ms" percent={100} />
        </div>
      </StarProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "成片输出" }));
    expect(onPortClick).toHaveBeenCalledWith("p-out", "right");

    const range = screen.getByLabelText("拉伸系数 D") as HTMLInputElement;
    fireEvent.change(range, { target: { value: "3.1" } });
    expect(onSlider).toHaveBeenCalledWith(3.1);

    fireEvent.click(screen.getByRole("switch", { name: "自动过滤模糊帧" }));
    expect(onToggle).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole("combobox", { name: "插值算法" }));
    fireEvent.click(screen.getByRole("option", { name: "Bicubic" }));
    expect(onSelectVal).toHaveBeenCalledWith("bicubic");

    expect(screen.getByRole("progressbar", { name: "瓦片进度 64/64" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });
});

/* -------------------------------------------------------------------------- */
/*                  3. Five Image Workflow Node Presets                       */
/* -------------------------------------------------------------------------- */

describe("P11 Image Workflow Node Presets (Source / Process / Sequence / Preview / Output)", () => {
  it("renders all 5 image workflow nodes and wires interactive sliders, toggles, preview focus & export actions", () => {
    const onFilterChange = vi.fn();
    const onSliderChange = vi.fn();
    const onSelectFrame = vi.fn();
    const onFocusFrame = vi.fn();
    const onExport = vi.fn();

    render(
      <StarProvider>
        <StarNodeCanvas height={480}>
          <StarImageSequenceNode
            title="图像序列批处理"
            frameCounter="2 / 18 帧"
            progress={42}
            modeLabel="模式: 全量 18 帧"
            x={260}
            y={20}
          />
          <StarImageSourceNode
            title="图像序列载入"
            folderName="2026-12-24_M42"
            folderPath="/Volumes/Archive"
            buckets={[{ label: "Light", count: 18, tone: "info" }]}
            filterLabel="自动过滤模糊帧"
            filterEnabled
            onFilterChange={onFilterChange}
            x={10}
            y={20}
          />
          <StarImageProcessNode
            title="背景均衡"
            engine="CoreML"
            sliders={[{ id: "g", label: "梯度消除强度", value: 80, min: 0, max: 100, unit: "%" }]}
            onSliderChange={onSliderChange}
            progressLabel="瓦片进度 64/64"
            durationLabel="312 ms"
            progress={100}
            x={280}
            y={80}
          />
          <StarImagePreviewNode
            title="成片网格监视器"
            frames={[
              { id: "f1", name: "IMG_001", metric: "2.04″", status: "rendered" },
              { id: "f2", name: "IMG_002", metric: "2.18″", status: "raw" },
            ]}
            selectedFrameId="f1"
            onSelectFrame={onSelectFrame}
            onFocusFrame={onFocusFrame}
            x={600}
            y={20}
          />
          <StarImageBatchOutputNode
            title="批处理导出预演"
            entries={[
              { id: "e1", sourcePattern: "IMG_*.fits", targetPath: "Out/Light/", count: 18 },
            ]}
            onPrimaryAction={onExport}
            x={10}
            y={240}
          />
        </StarNodeCanvas>
      </StarProvider>,
    );

    expect(screen.getByRole("region", { name: "图像序列容器：图像序列批处理" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "图像序列批处理进度" })).toHaveAttribute(
      "aria-valuenow",
      "42",
    );

    fireEvent.click(screen.getByRole("switch", { name: "自动过滤模糊帧" }));
    expect(onFilterChange).toHaveBeenCalledWith(false);

    fireEvent.change(screen.getByLabelText("梯度消除强度"), { target: { value: "65" } });
    expect(onSliderChange).toHaveBeenCalledWith("g", 65);

    fireEvent.click(screen.getByRole("button", { name: /预览帧 IMG_002/ }));
    expect(onSelectFrame).toHaveBeenCalledWith("f2");

    fireEvent.click(screen.getByRole("button", { name: "暗房聚焦" }));
    expect(onFocusFrame).toHaveBeenCalledWith("f1");

    fireEvent.click(screen.getByRole("button", { name: "执行导出" }));
    expect(onExport).toHaveBeenCalledTimes(1);
  });
});

/* -------------------------------------------------------------------------- */
/*            4. StarNodeCanvas, Smooth/Wrap Edges, HUD & Reduced Motion      */
/* -------------------------------------------------------------------------- */

describe("P11 StarNodeCanvas, Clean Edges & Reduced Motion", () => {
  it("computes standard bezier, step, vertical, and wrap-around S-curves cleanly", () => {
    const bezier = computeStarEdgePath({ x: 0, y: 50 }, { x: 240, y: 150 }, "bezier");
    expect(bezier.d).toMatch(/^M 0 50 C /);
    expect(bezier.midX).toBeCloseTo(120, 1);

    const wrap = computeStarEdgePath({ x: 540, y: 120 }, { x: 260, y: 320 }, "bezier");
    expect(wrap.d).toContain("L ");
    expect(wrap.midY).toBeCloseTo(220, 1);

    const vertical = computeStarEdgePath({ x: 120, y: 180 }, { x: 120, y: 260 }, "vertical");
    expect(vertical.d).toMatch(/^M 120 180 C /);

    const step = computeStarEdgePath({ x: 0, y: 50 }, { x: 240, y: 150 }, "step");
    expect(step.d).toContain("Q ");
  });

  it("handles zoom controls, outline drawer, edge actions, minimap, and reduced-motion suppression", () => {
    const onInsert = vi.fn();
    const onDisconnect = vi.fn();
    const onSelectOutline = vi.fn();
    let handle: StarNodeCanvasHandle | null = null;

    const { container } = render(
      <StarProvider defaultMotionLevel="reduced">
        <StarNodeCanvas
          ref={(el) => {
            handle = el;
          }}
          height={420}
          hudTopLeft={<StarNodeHudPill dot>图像管线</StarNodeHudPill>}
          outlineItems={[
            { id: "p1", title: "背景均衡", tone: "success", x: 100, y: 80 },
            { id: "p2", title: "成片预览", tone: "info", x: 400, y: 80 },
          ]}
          onSelectOutlineItem={onSelectOutline}
          hudBottomRight={
            <StarNodeMinimap
              nodes={[
                { id: "p1", x: 100, y: 80, width: 240, height: 180, tone: "success" },
                { id: "p2", x: 400, y: 80, width: 320, height: 320, tone: "info", selected: true },
              ]}
            />
          }
          edges={
            <StarNodeEdgeLayer
              selectedEdgeId="e1"
              onInsertNode={onInsert}
              onDisconnect={onDisconnect}
              edges={[
                {
                  id: "e1",
                  source: { x: 340, y: 140 },
                  target: { x: 400, y: 140 },
                  tone: "success",
                  active: true,
                },
              ]}
            />
          }
        />
      </StarProvider>,
    );

    // Reduced motion suppresses animateMotion glints
    expect(container.querySelector("animateMotion")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "放大画布" }));
    expect(handle!.getViewport().scale).toBeGreaterThan(1);

    fireEvent.click(screen.getByRole("button", { name: "重置视角" }));
    expect(handle!.getViewport().scale).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "在连线 e1 插入节点" }));
    expect(onInsert).toHaveBeenCalledWith("e1");
    fireEvent.click(screen.getByRole("button", { name: "断开连线 e1" }));
    expect(onDisconnect).toHaveBeenCalledWith("e1");

    fireEvent.click(screen.getByRole("button", { name: "切换节点大纲" }));
    fireEvent.click(screen.getByRole("button", { name: "成片预览" }));
    expect(onSelectOutline).toHaveBeenCalledWith("p2");

    expect(screen.getByRole("img", { name: /画布缩略图：共 2 个节点/ })).toBeInTheDocument();
  });

  it("registers StarNodeCanvas & StarNodeCard cleanly in COMPONENT_REGISTRY", () => {
    const ids = COMPONENT_REGISTRY.map((entry) => entry.id);
    expect(ids).toContain("star-node-canvas");
    expect(ids).toContain("star-node-card");
  });
});

/* -------------------------------------------------------------------------- */
/*               5. Cosmos elements & path-following comet trail              */
/* -------------------------------------------------------------------------- */

import {
  StarCosmicBlackHole,
  StarDarkForestCountdown,
  StarSpacetimeRipple,
  StarSupernova,
  StarThreeBodyGlyph,
} from "@/components/star-ui/star-node-cosmos";

describe("P11 Cosmos elements", () => {
  it("renders the comet as dash segments of the wire itself (no rigid wedge)", () => {
    const { container } = render(
      <StarProvider>
        <StarNodeCanvas>
          <StarNodeEdgeLayer
            edges={[{ id: "c1", source: { x: 300, y: 100 }, target: { x: 40, y: 260 }, active: true, routeY: 180 }]}
          />
        </StarNodeCanvas>
      </StarProvider>,
    );
    const comet = container.querySelector('[data-comet="true"]');
    expect(comet).not.toBeNull();
    const layers = comet!.querySelectorAll("path");
    expect(layers.length).toBe(4);
    const wire = container.querySelector('[data-edge-id="c1"] path')!.getAttribute("d");
    layers.forEach((l) => {
      expect(l.getAttribute("d")).toBe(wire);
      expect(l.getAttribute("pathLength")).toBe("1000");
      expect(l.querySelector('animate[attributeName="stroke-dashoffset"]')).not.toBeNull();
    });
    expect(container.querySelector("animateMotion")).toBeNull();
  });

  it("renders black hole with anchor port, supernova, ripple, three-body glyph and countdown", () => {
    vi.useFakeTimers();
    const onNova = vi.fn();
    const onRipple = vi.fn();
    render(
      <StarProvider>
        <div>
          <StarCosmicBlackHole x={200} y={200} swallowed={3} />
          <StarSupernova x={10} y={10} onDone={onNova} />
          <StarSpacetimeRipple x={20} y={20} onDone={onRipple} />
          <StarThreeBodyGlyph />
          <StarDarkForestCountdown />
        </div>
      </StarProvider>,
    );
    expect(screen.getByRole("img", { name: /事件视界 · 剔除帧：已吞噬 3 帧/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "剔除帧输入" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /三日凌空/ })).toBeInTheDocument();
    expect(screen.getByLabelText("宇宙倒计时 1194:16:37")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(onNova).toHaveBeenCalled();
    expect(onRipple).toHaveBeenCalled();
    expect(screen.getByLabelText("宇宙倒计时 1194:16:35")).toBeInTheDocument();
    vi.useRealTimers();
  });
});
