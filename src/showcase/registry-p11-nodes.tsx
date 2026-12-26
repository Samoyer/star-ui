import { useMemo, useRef, useState } from "react";
import {
  StarNodeCard,
  type StarNodeAppearance,
  type StarNodeTone,
} from "@/components/star-ui/star-node-card";
import {
  StarNodeCanvas,
  StarNodeEdgeLayer,
  StarNodeMinimap,
  type StarNodeCanvasHandle,
  type StarNodeEdgeItem,
  type StarNodeEdgeKind,
} from "@/components/star-ui/star-node-canvas";
import {
  StarImageBatchOutputNode,
  StarImagePreviewNode,
  StarImageProcessNode,
  StarImageSequenceNode,
  StarImageSourceNode,
  type StarImagePreviewFrame,
} from "@/components/star-ui/star-node-presets";
import { PhaseSegmented } from "@/components/star-ui/phase-segmented";
import type { RegistryEntry } from "./registry";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

const DEMO_FRAMES: StarImagePreviewFrame[] = [
  { id: "f1", name: "IMG_001", metric: "2.04″", status: "rendered", seed: 0 },
  { id: "f2", name: "IMG_004", metric: "2.16″", status: "rendered", seed: 1 },
  { id: "f3", name: "IMG_008", metric: "2.28″", status: "raw", seed: 2 },
  { id: "f4", name: "IMG_011", metric: "2.11″", status: "raw", seed: 3 },
  { id: "f5", name: "IMG_015", metric: "2.39″", status: "raw", seed: 4 },
  { id: "f6", name: "IMG_018", metric: "2.19″", status: "raw", seed: 5 },
];

const DEMO_OUTPUTS = [
  { id: "o1", sourcePattern: "IMG_001..018.fits", targetPath: "Output/Rendered/16bit/", count: 18, tone: "info" as const },
  { id: "o2", sourcePattern: "Calibration_*", targetPath: "Output/Calibration/", count: 30, tone: "info" as const },
  { id: "o3", sourcePattern: "IMG_blur_*.fits", targetPath: "_Rejected/LowQuality/", count: 3, tone: "danger" as const },
];

/* -------------------------------------------------------------------------- */
/*                  1. StarNodeCanvas Interactive Playground                  */
/* -------------------------------------------------------------------------- */

function StarNodeCanvasPlaygroundDemo({
  appearance,
  edgeKind,
  flowing,
  showMinimap,
}: {
  appearance: StarNodeAppearance;
  edgeKind: StarNodeEdgeKind;
  flowing: boolean;
  showMinimap: boolean;
}) {
  const canvasRef = useRef<StarNodeCanvasHandle | null>(null);
  const [positions, setPositions] = useState({
    source: { x: 24, y: 34 },
    proc1: { x: 320, y: 84 },
    proc2: { x: 584, y: 84 },
    preview: { x: 874, y: 34 },
  });
  const [selectedId, setSelectedId] = useState("proc1");
  const [selectedFrame, setSelectedFrame] = useState("f1");
  const [filterOn, setFilterOn] = useState(true);
  const [strength, setStrength] = useState(76);
  const [stretch, setStretch] = useState(2.2);

  const updatePos = (id: keyof typeof positions, x: number, y: number) => {
    setPositions((prev) => ({ ...prev, [id]: { x, y } }));
  };

  const edges: StarNodeEdgeItem[] = useMemo(
    () => [
      { id: "e-1", sourceAnchor: "source:seq-out", targetAnchor: "proc1:in", tone: "info", kind: edgeKind, active: flowing },
      { id: "e-2", sourceAnchor: "proc1:out", targetAnchor: "proc2:in", tone: "success", kind: edgeKind, active: flowing },
      {
        id: "e-3",
        sourceAnchor: "proc2:out",
        targetAnchor: "preview:preview-in",
        tone: "warning",
        kind: edgeKind,
        active: flowing,
        showMidDot: true,
      },
    ],
    [edgeKind, flowing, positions],
  );

  const previewFilter = `brightness(${(0.76 + stretch * 0.11).toFixed(2)}) contrast(${(0.9 + strength * 0.003).toFixed(2)})`;

  return (
    <StarNodeCanvas
      ref={canvasRef}
      appearance={appearance}
      height={430}
      meteors
      starship
      threeBody
      defaultViewport={{ x: 10, y: 18, scale: 0.72 }}
      onFit={() => canvasRef.current?.fitBounds({ x: 16, y: 18, width: 1180, height: 390 }, 24)}
      hudBottomRight={
        showMinimap ? (
          <StarNodeMinimap
            nodes={[
              { id: "source", x: positions.source.x, y: positions.source.y, width: 236, height: 190, tone: "info", selected: selectedId === "source" },
              { id: "proc1", x: positions.proc1.x, y: positions.proc1.y, width: 236, height: 185, tone: "success", selected: selectedId === "proc1" },
              { id: "proc2", x: positions.proc2.x, y: positions.proc2.y, width: 236, height: 185, tone: "warning", selected: selectedId === "proc2" },
              { id: "preview", x: positions.preview.x, y: positions.preview.y, width: 312, height: 320, tone: "info", selected: selectedId === "preview" },
            ]}
          />
        ) : undefined
      }
      edges={<StarNodeEdgeLayer edges={edges} />}
    >
      <StarImageSequenceNode
        title="图像序列 · 批处理容器"
        frameCounter="2 / 18 帧"
        progress={32}
        modeLabel="全量 18 帧"
        x={300}
        y={24}
        width={540}
        height={286}
      />

      <StarImageSourceNode
        nodeId="source"
        title="图像序列载入"
        folderName="2026-12-24_M42"
        folderPath="/Volumes/PhotoArchive"
        buckets={[
          { label: "Light", count: 18, tone: "info" },
          { label: "Dark", count: 10, tone: "accent" },
        ]}
        summaryLeft="总计 28 帧"
        summaryRight="16-bit"
        filterLabel="过滤模糊帧 (3 帧)"
        filterEnabled={filterOn}
        onFilterChange={setFilterOn}
        x={positions.source.x}
        y={positions.source.y}
        width={236}
        draggable
        selected={selectedId === "source"}
        onSelect={() => setSelectedId("source")}
        onPositionChange={(nx, ny) => updatePos("source", nx, ny)}
      />

      <StarImageProcessNode
        nodeId="proc1"
        title="背景均衡"
        engine="CoreML"
        sliders={[
          { id: "strength", label: "梯度消除强度", value: strength, min: 0, max: 100, unit: "%" },
        ]}
        onSliderChange={(_, val) => setStrength(val)}
        progressLabel="瓦片进度 64/64"
        durationLabel="312 ms"
        progress={100}
        x={positions.proc1.x}
        y={positions.proc1.y}
        width={236}
        draggable
        selected={selectedId === "proc1"}
        onSelect={() => setSelectedId("proc1")}
        onPositionChange={(nx, ny) => updatePos("proc1", nx, ny)}
      />

      <StarImageProcessNode
        nodeId="proc2"
        title="动态拉伸"
        engine="GPU 32f"
        tone="warning"
        sliders={[
          { id: "stretch", label: "拉伸系数 D", value: stretch, min: 0.5, max: 4.0, step: 0.1 },
        ]}
        onSliderChange={(_, val) => setStretch(val)}
        progressLabel="瓦片进度 64/64"
        durationLabel="142 ms"
        progress={100}
        x={positions.proc2.x}
        y={positions.proc2.y}
        width={236}
        draggable
        selected={selectedId === "proc2"}
        onSelect={() => setSelectedId("proc2")}
        onPositionChange={(nx, ny) => updatePos("proc2", nx, ny)}
      />

      <StarImagePreviewNode
        nodeId="preview"
        title="成片网格监视器"
        frames={DEMO_FRAMES}
        columns={3}
        selectedFrameId={selectedFrame}
        onSelectFrame={setSelectedFrame}
        previewFilter={previewFilter}
        x={positions.preview.x}
        y={positions.preview.y}
        width={312}
        draggable
        selected={selectedId === "preview"}
        onSelect={() => setSelectedId("preview")}
        onPositionChange={(nx, ny) => updatePos("preview", nx, ny)}
      />
    </StarNodeCanvas>
  );
}

/* -------------------------------------------------------------------------- */
/*                  2. StarNodeCard 5 Image Node Types Gallery                */
/* -------------------------------------------------------------------------- */

type ImageNodeKind = "process" | "sequence" | "preview" | "source" | "output";

function StarNodeCardPresetsDemo({
  appearance,
  tone,
  selected,
}: {
  appearance: StarNodeAppearance;
  tone: StarNodeTone;
  selected: boolean;
}) {
  const [kind, setKind] = useState<ImageNodeKind>("process");
  const [valA, setValA] = useState(78);
  const [valB, setValB] = useState(64);
  const [filterOn, setFilterOn] = useState(true);
  const [frameId, setFrameId] = useState("f1");

  return (
    <div className="flex min-w-0 w-full flex-col items-center gap-5">
      <PhaseSegmented
        size="xs"
        ariaLabel="切换图像节点类型"
        value={kind}
        onValueChange={(next) => setKind(next as ImageNodeKind)}
        items={[
          { value: "process", label: "图像处理" },
          { value: "sequence", label: "图像序列" },
          { value: "preview", label: "图像预览" },
          { value: "source", label: "序列载入" },
          { value: "output", label: "导出预演" },
        ]}
      />

      <div className="flex min-h-[260px] w-full items-center justify-center rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_92%,black_8%)] px-6 py-6">
        {kind === "process" ? (
          <StarImageProcessNode
            appearance={appearance}
            tone={tone}
            selected={selected}
            title="背景均衡"
            engine="CoreML"
            sliders={[
              { id: "a", label: "梯度消除强度", value: valA, min: 0, max: 100, unit: "%" },
              { id: "b", label: "背景采样半径", value: valB, min: 16, max: 128, unit: "px" },
            ]}
            onSliderChange={(id, v) => (id === "a" ? setValA(v) : setValB(v))}
            progressLabel="瓦片进度 64/64"
            durationLabel="312 ms"
            progress={100}
            width="100%"
            className="max-w-[264px]"
          />
        ) : kind === "sequence" ? (
          <StarImageSequenceNode
            appearance={appearance}
            tone={tone}
            title="图像序列 · 批处理容器"
            frameCounter="2 / 18 帧"
            progress={36}
            modeLabel="模式: 全量 18 帧"
            width="100%"
            height="auto"
            className="max-w-[460px]"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <StarImageProcessNode
                appearance={appearance}
                title="智能降噪"
                engine="CoreML"
                sliders={[{ id: "d", label: "降噪强度", value: valA, min: 0, max: 100, unit: "%" }]}
                onSliderChange={(_, v) => setValA(v)}
                durationLabel="394 ms"
                width="100%"
              />
              <StarImageProcessNode
                appearance={appearance}
                tone="warning"
                title="动态拉伸"
                engine="GPU 32f"
                sliders={[{ id: "s", label: "饱和度", value: valB + 64, min: 50, max: 180, unit: "%" }]}
                onSliderChange={(_, v) => setValB(Math.max(16, v - 64))}
                durationLabel="142 ms"
                width="100%"
              />
            </div>
          </StarImageSequenceNode>
        ) : kind === "preview" ? (
          <StarImagePreviewNode
            appearance={appearance}
            tone={tone}
            selected={selected}
            title="成片网格监视器"
            frames={DEMO_FRAMES}
            columns={3}
            selectedFrameId={frameId}
            onSelectFrame={setFrameId}
            onFocusFrame={() => {}}
            width="100%"
            className="max-w-[348px]"
          />
        ) : kind === "source" ? (
          <StarImageSourceNode
            appearance={appearance}
            tone={tone}
            selected={selected}
            title="图像序列载入"
            folderName="2026-12-24_M42"
            folderPath="/Volumes/PhotoArchive"
            buckets={[
              { label: "Light", count: 18, tone: "info" },
              { label: "Dark", count: 10, tone: "accent" },
              { label: "Flat", count: 20, tone: "nebula" },
            ]}
            summaryLeft="总计 48 帧 · 4.92 GB"
            summaryRight="16-bit"
            filterLabel="自动过滤模糊帧 (3 帧)"
            filterEnabled={filterOn}
            onFilterChange={setFilterOn}
            width="100%"
            className="max-w-[276px]"
          />
        ) : (
          <StarImageBatchOutputNode
            appearance={appearance}
            tone={tone}
            selected={selected}
            title="批处理导出预演"
            entries={DEMO_OUTPUTS}
            width="100%"
            className="max-w-[292px]"
          />
        )}
      </div>

      <div className="sr-only">
        <StarNodeCard title="基础节点参考" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                         Registry Export (2 Entries)                        */
/* -------------------------------------------------------------------------- */

export const P11_NODE_REGISTRY: RegistryEntry[] = [
  {
    id: "star-node-canvas",
    name: "StarNodeCanvas",
    zhName: "图像节点画布与连线",
    category: "signature",
    description:
      "克制静谧的暗夜星点画布与细线贝塞尔连线引擎，适配图像处理、图像序列批处理与成片网格监视器节点，支持拖拽联动、缩放定位与缩略图导航。",
    fileName: "star-node-canvas.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-node-canvas.tsx?raw")),
    usageCode: `import { StarNodeCanvas, StarNodeEdgeLayer } from "@/components/star-ui/star-node-canvas";
import { StarImageProcessNode, StarImagePreviewNode } from "@/components/star-ui/star-node-presets";

export function ImageWorkflow() {
  return (
    <StarNodeCanvas height={480}>
      <StarImageProcessNode x={40} y={80} title="背景均衡" engine="CoreML" draggable />
      <StarImagePreviewNode x={360} y={40} title="成片网格监视器" frames={[]} draggable />
    </StarNodeCanvas>
  );
}`,
    controls: [
      {
        key: "appearance",
        label: "卡片材质",
        type: "select",
        options: [
          { label: "观测黑曜玻璃 (observatory)", value: "observatory" },
          { label: "极简星图线框 (constellation)", value: "constellation" },
        ],
        defaultValue: "observatory",
      },
      {
        key: "edgeKind",
        label: "连线轨型",
        type: "select",
        options: [
          { label: "平滑贝塞尔 (bezier)", value: "bezier" },
          { label: "折线 (step)", value: "step" },
        ],
        defaultValue: "bezier",
      },
      { key: "flowing", label: "微光信号流", type: "boolean", defaultValue: true },
      { key: "showMinimap", label: "显示缩略图", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <StarNodeCanvasPlaygroundDemo
        appearance={p.appearance as StarNodeAppearance}
        edgeKind={p.edgeKind as StarNodeEdgeKind}
        flowing={Boolean(p.flowing)}
        showMinimap={Boolean(p.showMinimap)}
      />
    ),
  },
  {
    id: "star-node-card",
    name: "StarNodeCard",
    zhName: "图像工作流节点套件",
    category: "core",
    description:
      "简洁克制的深空观测节点卡片与五类图像节点预设（图像处理 / 图像序列 / 图像预览 / 序列载入 / 导出预演），含边缘空心环端口与 2px 精密滑块。",
    fileName: "star-node-card.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-node-card.tsx?raw")),
    usageCode: `import { StarImageProcessNode } from "@/components/star-ui/star-node-presets";

export function DenoiseNode() {
  return (
    <StarImageProcessNode
      title="智能降噪"
      engine="CoreML"
      sliders={[{ id: "strength", label: "AI 降噪强度", value: 66, min: 0, max: 100, unit: "%" }]}
      progressLabel="瓦片进度 64/64"
      durationLabel="394 ms"
    />
  );
}`,
    controls: [
      {
        key: "appearance",
        label: "卡片材质",
        type: "select",
        options: [
          { label: "观测黑曜玻璃 (observatory)", value: "observatory" },
          { label: "极简星图线框 (constellation)", value: "constellation" },
        ],
        defaultValue: "observatory",
      },
      {
        key: "tone",
        label: "语义色",
        type: "select",
        options: [
          { label: "处理绿青 (success)", value: "success" },
          { label: "源/预览青蓝 (info)", value: "info" },
          { label: "星金强调 (warning)", value: "warning" },
          { label: "主题色 (accent)", value: "accent" },
        ],
        defaultValue: "success",
      },
      { key: "selected", label: "选中高亮", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <StarNodeCardPresetsDemo
        appearance={p.appearance as StarNodeAppearance}
        tone={p.tone as StarNodeTone}
        selected={Boolean(p.selected)}
      />
    ),
  },
];
