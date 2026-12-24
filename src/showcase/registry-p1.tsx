import { useEffect, useRef, useState } from "react";
import {
  Compass,
  Database,
  Orbit,
  Radio,
  Satellite,
  Sparkles,
  Telescope,
} from "lucide-react";

import type { RegistryEntry } from "./registry";
import { useStarToast } from "@/components/star-ui/supernova-toast";
import { StarButton } from "@/components/star-ui/star-button";
import { StarBadge } from "@/components/star-ui/star-badge";

import {
  MissionPromptBox,
  type MissionPromptModelOption,
} from "@/components/star-ui/mission-prompt-box";
import {
  ThoughtNebula,
  type ThoughtNebulaStatus,
  type ThoughtNebulaStep,
} from "@/components/star-ui/thought-nebula";
import {
  StarConversation,
  StreamingTransmitter,
  type StarMessage,
} from "@/components/star-ui/streaming-transmitter";
import {
  PulsarWaveform,
  type PulsarWaveformStatus,
  type PulsarWaveformVariant,
} from "@/components/star-ui/pulsar-waveform";
import {
  ProbeExecutionLog,
  type ProbeSourceItem,
  type ProbeTaskItem,
  type ProbeToolCall,
} from "@/components/star-ui/probe-execution-log";

import {
  StarmapTimeline,
  type StarmapTimelineItem,
} from "@/components/star-ui/starmap-timeline";
import {
  EphemerisSpecs,
  type EphemerisSpecItem,
} from "@/components/star-ui/ephemeris-specs";
import { MagnitudeRating } from "@/components/star-ui/magnitude-rating";
import {
  SectorFileTree,
  type SectorTreeNode,
} from "@/components/star-ui/sector-file-tree";
import { DeepScrollArea } from "@/components/star-ui/deep-scroll-area";
import {
  RichStarPreview,
  StarPopconfirm,
} from "@/components/star-ui/rich-star-preview";
import {
  ConstellationTour,
  type ConstellationTourStep,
} from "@/components/star-ui/constellation-tour";
import {
  StarChartCode,
  StarKbd,
} from "@/components/star-ui/star-chart-code";

import { TelemetryCipher } from "@/components/star-ui/telemetry-cipher";
import { NebulaHeadline } from "@/components/star-ui/nebula-headline";
import {
  EpochCountdown,
  OdometerEpoch,
} from "@/components/star-ui/odometer-epoch";
import {
  DopplerWordCycle,
  StarlightShimmer,
} from "@/components/star-ui/doppler-word-cycle";
import {
  ConstellationBento,
  ConstellationBentoItem,
  GyroCard,
  OrbitalBorder,
} from "@/components/star-ui/gyro-card";
import { OrbitalMarquee } from "@/components/star-ui/orbital-marquee";
import { EclipseCompare } from "@/components/star-ui/eclipse-compare";
import {
  LagrangeOrbit,
  LaserTransitBeam,
} from "@/components/star-ui/laser-transit-beam";
import {
  GravityMagnet,
  IgnitionHoldButton,
  SignalFeed,
  type SignalFeedItem,
} from "@/components/star-ui/gravity-magnet";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

const PROMPT_MODELS: MissionPromptModelOption[] = [
  {
    value: "polaris-4.1",
    label: "Polaris 4.1",
    description: "深空多模态推理",
    group: "星核模型",
  },
  {
    value: "vega-flash",
    label: "Vega Flash",
    description: "低延迟遥测解析",
    group: "星核模型",
  },
  {
    value: "kepler-code",
    label: "Kepler Code",
    description: "星历与轨道代码生成",
    group: "专业模型",
  },
];

function MissionPromptBoxDemo({
  streaming,
  allowAttachments,
  showVoiceButton,
}: {
  streaming: boolean;
  allowAttachments: boolean;
  showVoiceButton: boolean;
}) {
  const { notify } = useStarToast();
  const [model, setModel] = useState("polaris-4.1");
  const [listening, setListening] = useState(false);

  return (
    <div className="w-full max-w-2xl">
      <MissionPromptBox
        models={PROMPT_MODELS}
        selectedModel={model}
        onModelChange={setModel}
        streaming={streaming}
        allowAttachments={allowAttachments}
        showVoiceButton={showVoiceButton}
        listening={listening}
        onVoiceToggle={() => setListening((prev) => !prev)}
        onStop={() => notify({ title: "已终止星核传输", tone: "warning" })}
        onSubmit={(payload) =>
          notify({
            title: "指令已发往星核",
            description: `${payload.model ?? "默认"} · ${payload.text || "仅附件"}（${payload.files.length} 个附件）`,
            tone: "success",
          })
        }
        maxLength={400}
      />
    </div>
  );
}

const THOUGHT_STEPS: ThoughtNebulaStep[] = [
  {
    id: "t1",
    label: "检索梅西耶星表赤经赤纬",
    detail: "已命中 M42 猎户座大星云：RA 05h 35m · Dec -05° 23′",
    status: "done",
    durationMs: 240,
  },
  {
    id: "t2",
    label: "核算今夜大气视宁度与过中天角",
    detail: "角高度 58.2°，预估视宁度 0.9″，适宜长曝光窄带拍摄",
    status: "done",
    durationMs: 510,
  },
  {
    id: "t3",
    label: "生成 Ha / OIII / SII 滤镜曝光序列",
    detail: "建议 12×300s 帧叠加并启用平场暗场校准",
    status: "thinking",
  },
];

function ThoughtNebulaDemo({
  status,
  autoCollapseOnDone,
}: {
  status: ThoughtNebulaStatus;
  autoCollapseOnDone: boolean;
}) {
  const [liveStatus, setLiveStatus] = useState<ThoughtNebulaStatus>(status);

  useEffect(() => {
    setLiveStatus(status);
  }, [status]);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="flex items-center justify-end gap-2">
        <StarButton
          variant="glass"
          size="sm"
          onClick={() =>
            setLiveStatus((s) => (s === "thinking" ? "done" : "thinking"))
          }
        >
          {liveStatus === "thinking" ? "模拟思考完成" : "重新触发思考"}
        </StarButton>
      </div>
      <ThoughtNebula
        status={liveStatus}
        autoCollapseOnDone={autoCollapseOnDone}
        durationMs={liveStatus === "done" ? 1840 : undefined}
        title={liveStatus === "done" ? "已完成轨道分析" : undefined}
        steps={THOUGHT_STEPS.map((step, i) => ({
          ...step,
          status:
            liveStatus === "error" && i === 2
              ? "error"
              : liveStatus === "done"
                ? "done"
                : step.status,
        }))}
      >
        正在综合地平高度曲线、月光光害指数与射电干扰窗口，输出最佳观测排程。
      </ThoughtNebula>
    </div>
  );
}

const STREAM_SAMPLE =
  "已锁定目标 M31 仙女座星系。当前视星等 3.44，距离地球约 254 万光年。推荐于 21:40 启动 600 秒引导曝光，星场中心赤经 00h 42m 44s、赤纬 +41° 16′ 09″，视宁度评级为优良。";

function StreamingTransmitterDemo({
  streaming,
  showCursor,
  speedMs,
}: {
  streaming: boolean;
  showCursor: boolean;
  speedMs: number;
}) {
  const [nonce, setNonce] = useState(0);
  const messages: StarMessage[] = [
    {
      id: "m1",
      role: "system",
      content: "星核链路已连接 · J2000 历元同步完成",
    },
    {
      id: "m2",
      role: "user",
      content: "请给出今晚 M31 仙女座星系的最佳曝光参数。",
      timestamp: "20:14",
    },
    {
      id: "m3",
      role: "assistant",
      model: "Polaris 4.1",
      timestamp: "20:14",
      status: streaming ? "streaming" : "done",
      copyText: STREAM_SAMPLE,
      content: (
        <StreamingTransmitter
          key={nonce}
          text={STREAM_SAMPLE}
          streaming={streaming}
          showCursor={showCursor}
          speedMs={speedMs}
          chunkSize={2}
        />
      ),
    },
  ];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <StarConversation
        messages={messages}
        className="max-h-72 rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-4"
      />
      <div className="flex justify-end">
        <StarButton
          variant="glass"
          size="sm"
          onClick={() => setNonce((n) => n + 1)}
        >
          重播流式输出
        </StarButton>
      </div>
    </div>
  );
}

const PROBE_CALLS: ProbeToolCall[] = [
  {
    id: "c1",
    name: "ephemeris.resolveTarget",
    status: "success",
    durationMs: 142,
    defaultOpen: true,
    input: { catalog: "Messier", id: "M42", epoch: "J2000" },
    output: { ra: "05h 35m 17s", dec: "-05° 23′ 28″", magnitude: 4.0 },
  },
  {
    id: "c2",
    name: "telemetry.checkSeeing",
    status: "running",
    durationMs: 380,
    input: { observatory: "La Silla", band: "Ha-656nm" },
  },
  {
    id: "c3",
    name: "archive.syncFitsFrames",
    status: "error",
    durationMs: 615,
    input: { bucket: "deep-sky-raw", limit: 24 },
    output: { error: "远端校验超时，请重试分片同步。" },
  },
];

const PROBE_TASKS: ProbeTaskItem[] = [
  { id: "tk1", label: "解析目标星表编号与坐标", status: "success" },
  { id: "tk2", label: "评估高空云量与大气透明度", status: "running" },
  { id: "tk3", label: "打包 FITS 校准帧索引", status: "pending" },
];

const PROBE_SOURCES: ProbeSourceItem[] = [
  { id: "s1", title: "SIMBAD 天体数据库 · M42", domain: "simbad.u-strasbg.fr" },
  { id: "s2", title: "NASA NED 星系索引", domain: "ned.ipac.caltech.edu" },
];

const TIMELINE_ITEMS: StarmapTimelineItem[] = [
  {
    id: "tl1",
    title: "射电阵列自检完成",
    description: "64 面抛物面天线相位误差收敛至 0.03°。",
    timestamp: "T-00:45",
    status: "success",
  },
  {
    id: "tl2",
    title: "目标星体赤道仪追踪锁定",
    description: "已对齐猎户座大星云 M42 核心梯形星团。",
    timestamp: "T-00:12",
    status: "active",
    meta: "当前阶段",
  },
  {
    id: "tl3",
    title: "太阳耀斑 Kp 指数轻度抬升",
    description: "电离层闪烁监测已切换至高冗余通道。",
    timestamp: "T+00:20",
    status: "warning",
  },
  {
    id: "tl4",
    title: "深空数据归档与光谱校准",
    description: "完成暗场减除后自动同步至冷备份星库。",
    timestamp: "T+01:30",
    status: "default",
  },
];

const EPHEMERIS_ITEMS: EphemerisSpecItem[] = [
  { label: "赤经 (RA)", value: "18h 36m 56.3s", mono: true, copyable: true },
  { label: "赤纬 (Dec)", value: "+38° 47′ 01″", mono: true, copyable: true },
  { label: "视星等", value: "0.03", unit: "mag", mono: true },
  { label: "距地距离", value: "25.04", unit: "ly", mono: true },
  {
    label: "光谱类型",
    value: "A0Va · 蓝白主序星",
    span: 2,
    copyValue: "A0Va",
    copyable: true,
  },
];

const TREE_NODES: SectorTreeNode[] = [
  {
    id: "catalogs",
    label: "catalogs",
    type: "folder",
    children: [
      { id: "messier", label: "messier-j2000.json", type: "file", meta: "110 items" },
      { id: "ngc", label: "ngc-bright.csv", type: "file", meta: "2.4 MB" },
    ],
  },
  {
    id: "shaders",
    label: "shaders",
    type: "folder",
    children: [
      { id: "blackhole", label: "schwarzschild.glsl", type: "file", meta: "WebGL2" },
      { id: "aurora", label: "curtain.frag", type: "file", meta: "GLSL 300" },
    ],
  },
  { id: "readme", label: "README.md", type: "file", meta: "4.2 KB" },
];

function SectorFileTreeDemo({ searchable }: { searchable: boolean }) {
  const [selected, setSelected] = useState("blackhole");
  return (
    <div className="w-full max-w-sm">
      <SectorFileTree
        nodes={TREE_NODES}
        selectedId={selected}
        onSelect={(node) => setSelected(node.id)}
        defaultExpandedIds={["catalogs", "shaders"]}
        searchable={searchable}
      />
    </div>
  );
}

function MagnitudeRatingDemo({
  allowHalf,
  showValue,
  size,
  spectralScale,
  showDiffractionSpikes,
  showApparentMagnitude,
}: {
  allowHalf: boolean;
  showValue: boolean;
  size: "sm" | "md" | "lg";
  spectralScale: boolean;
  showDiffractionSpikes: boolean;
  showApparentMagnitude: boolean;
}) {
  const [val, setVal] = useState(3.5);
  return (
    <MagnitudeRating
      value={val}
      onValueChange={setVal}
      allowHalf={allowHalf}
      showValue={showValue}
      size={size}
      spectralScale={spectralScale}
      showDiffractionSpikes={showDiffractionSpikes}
      showApparentMagnitude={showApparentMagnitude}
      labels={["暗弱", "可见", "清晰", "明亮", "极亮"]}
    />
  );
}

function ConstellationTourDemo({
  showConstellationTrail,
}: {
  showConstellationTrail: boolean;
}) {
  const [open, setOpen] = useState(false);
  const badge1 = useRef<HTMLDivElement | null>(null);
  const badge2 = useRef<HTMLDivElement | null>(null);
  const badge3 = useRef<HTMLDivElement | null>(null);

  const steps: ConstellationTourStep[] = [
    {
      id: "s1",
      target: badge1,
      title: "第一站 · 轨道瞄准",
      description: "聚光遮罩会动态跟随目标 DOM 节点，并自动适应窗口缩放与滚动。",
      placement: "bottom",
    },
    {
      id: "s2",
      target: badge2,
      title: "第二站 · 光谱校准",
      description: "支持键盘 ArrowLeft / ArrowRight 切换步骤，Esc 随时安全退出。",
      placement: "bottom",
    },
    {
      id: "s3",
      target: badge3,
      title: "第三站 · 航道归档",
      description: "当目标节点不在当前 DOM 中时，卡片会优雅降级为视口居中展示。",
      placement: "bottom",
    },
  ];

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-6 py-4">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <div ref={badge1}>
          <StarBadge variant="pulsar" tone="accent">
            01 · 轨道瞄准
          </StarBadge>
        </div>
        <div ref={badge2}>
          <StarBadge variant="spark" tone="amber">
            02 · 光谱校准
          </StarBadge>
        </div>
        <div ref={badge3}>
          <StarBadge variant="coordinate" tone="emerald">
            03 · 航道归档
          </StarBadge>
        </div>
      </div>
      <StarButton variant="orbit" size="sm" onClick={() => setOpen(true)}>
        启动星际引导漫游
      </StarButton>
      <ConstellationTour
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        showConstellationTrail={showConstellationTrail}
      />
    </div>
  );
}

const CODE_SAMPLE = `import { OrbitalBorder, TelemetryCipher } from "@/components/star-ui";

export function BeaconTag({ id }: { id: string }) {
  return (
    <OrbitalBorder speedSec={10}>
      <TelemetryCipher text={id} trigger="hover" />
    </OrbitalBorder>
  );
}`;

const TERMINAL_SAMPLE = `$ pnpm add motion lucide-react
$ star-ui sync --theme deep-space
✓ Synced 114 celestial primitives (0 errors)
✓ Verified WCAG 1.4.11 & forced-colors masks`;

const MARQUEE_STARS = [
  "SIRIUS · α CMa",
  "VEGA · α Lyr",
  "RIGEL · β Ori",
  "ALTAIR · α Aql",
  "ANTARES · α Sco",
  "SPICA · α Vir",
  "DENEB · α Cyg",
];

function LaserTransitBeamDemo({
  reverse,
  curvature,
}: {
  reverse: boolean;
  curvature: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fromRef = useRef<HTMLDivElement | null>(null);
  const toRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-6">
      <div
        ref={containerRef}
        className="relative flex w-full items-center justify-between rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] px-8 py-12"
      >
        <div
          ref={fromRef}
          className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] text-[var(--star-accent)]"
        >
          <Satellite className="h-5 w-5" aria-hidden="true" />
        </div>
        <div
          ref={toRef}
          className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] text-[var(--star-spark)]"
        >
          <Database className="h-5 w-5" aria-hidden="true" />
        </div>
        <LaserTransitBeam
          containerRef={containerRef}
          fromRef={fromRef}
          toRef={toRef}
          reverse={reverse}
          curvature={curvature}
        />
      </div>
      <LagrangeOrbit radius={52} durationSec={14} reverse={reverse}>
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--star-border)] bg-[var(--star-surface-elevated)] text-[var(--star-accent)]">
          <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--star-border)] bg-[var(--star-surface-elevated)] text-[var(--star-spark)]">
          <Telescope className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--star-border)] bg-[var(--star-surface-elevated)] text-[var(--star-accent-2)]">
          <Radio className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </LagrangeOrbit>
    </div>
  );
}

const FEED_POOL: SignalFeedItem[] = [
  { id: "f1", title: "深空天线阵锁定脉冲源", subtitle: "PSR B1919+21 · 信噪比 41.2 dB", timestamp: "20:14", tone: "info" },
  { id: "f2", title: "光谱仪暗场校准完成", subtitle: "热噪声已压制至基线以下", timestamp: "20:15", tone: "success" },
  { id: "f3", title: "太阳风速微幅抬升", subtitle: "Kp 指数 3.7 · 持续监测", timestamp: "20:16", tone: "warning" },
  { id: "f4", title: "轨道校验数据包已落盘", subtitle: "SHA-256 摘要校验通过", timestamp: "20:17", tone: "success" },
];

function GravityMagnetDemo() {
  const { notify } = useStarToast();
  const [items, setItems] = useState<SignalFeedItem[]>(FEED_POOL.slice(0, 2));
  const nextRef = useRef(2);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <GravityMagnet strength={14} radius={90}>
          <StarButton
            variant="orbit"
            size="sm"
            leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              const template = FEED_POOL[nextRef.current % FEED_POOL.length];
              const id = `feed-${nextRef.current}`;
              nextRef.current += 1;
              setItems((prev) => [{ ...template, id }, ...prev].slice(0, 4));
            }}
          >
            磁吸发射信号
          </StarButton>
        </GravityMagnet>
        <IgnitionHoldButton
          holdDurationMs={1200}
          onIgnite={() =>
            notify({ title: "引擎已点火", description: "长按蓄能确认完成。", tone: "success" })
          }
        >
          长按点火确认
        </IgnitionHoldButton>
      </div>
      <SignalFeed items={items} maxVisible={3} className="w-full" />
    </div>
  );
}

function OpticalBandScene() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--star-bg)]">
      <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="opt-neb" cx="52%" cy="50%" r="48%">
            <stop offset="0%" stopColor="#9ec5ff" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#4f6ef7" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#05070e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="#05070e" />
        <ellipse cx="205" cy="110" rx="145" ry="72" fill="url(#opt-neb)" />
        <circle cx="90" cy="48" r="1.4" fill="#dbe7ff" />
        <circle cx="162" cy="162" r="1.8" fill="#dbe7ff" />
        <circle cx="290" cy="54" r="1.6" fill="#fff2cf" />
        <circle cx="330" cy="148" r="1.2" fill="#dbe7ff" />
        <circle cx="205" cy="110" r="3.2" fill="#ffffff" />
      </svg>
    </div>
  );
}

function InfraredBandScene() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--star-bg)]">
      <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="ir-neb" cx="52%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe8a3" stopOpacity="0.82" />
            <stop offset="40%" stopColor="#f97316" stopOpacity="0.42" />
            <stop offset="75%" stopColor="#be123c" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#09060f" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="#09060f" />
        <ellipse cx="205" cy="110" rx="158" ry="86" fill="url(#ir-neb)" />
        <circle cx="148" cy="96" r="2.2" fill="#fef08a" />
        <circle cx="242" cy="126" r="2.5" fill="#fed7aa" />
        <circle cx="205" cy="110" r="4.2" fill="#fff7ed" />
      </svg>
    </div>
  );
}

export const P1_REGISTRY_ENTRIES: RegistryEntry[] = [
  // AI Suite (5)
  {
    id: "mission-prompt-box",
    name: "MissionPromptBox",
    zhName: "星核指令输入框",
    category: "ai",
    description: "IME 安全的 Enter 发送、多文件附件筹码、OrbitSelect 模型选择与流式停止按钮组合。",
    fileName: "mission-prompt-box.tsx",
    loadSource: raw(() => import("@/components/star-ui/mission-prompt-box.tsx?raw")),
    usageCode: `import { MissionPromptBox } from "@/components/star-ui/mission-prompt-box";

export function PromptPanel() {
  return (
    <MissionPromptBox
      onSubmit={({ text, files, model }) => console.log(text, files, model)}
      allowAttachments
      showVoiceButton
    />
  );
}`,
    controls: [
      { key: "streaming", label: "流式传输态", type: "boolean", defaultValue: false },
      { key: "allowAttachments", label: "允许附件上传", type: "boolean", defaultValue: true },
      { key: "showVoiceButton", label: "显示语音按钮", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <MissionPromptBoxDemo
        streaming={Boolean(p.streaming)}
        allowAttachments={Boolean(p.allowAttachments)}
        showVoiceButton={Boolean(p.showVoiceButton)}
      />
    ),
  },
  {
    id: "thought-nebula",
    name: "ThoughtNebula",
    zhName: "星云思维链面板",
    category: "ai",
    description: "基于原生 <details> 的推理过程折叠器，支持实时计时器、步骤轨迹与完成后自动收起。",
    fileName: "thought-nebula.tsx",
    loadSource: raw(() => import("@/components/star-ui/thought-nebula.tsx?raw")),
    usageCode: `import { ThoughtNebula } from "@/components/star-ui/thought-nebula";

export function ReasoningTrace() {
  return (
    <ThoughtNebula status="thinking" autoCollapseOnDone steps={[]} />
  );
}`,
    controls: [
      {
        key: "status",
        label: "推理状态",
        type: "select",
        options: [
          { label: "思考中 (thinking)", value: "thinking" },
          { label: "已完成 (done)", value: "done" },
          { label: "异常 (error)", value: "error" },
        ],
        defaultValue: "thinking",
      },
      { key: "autoCollapseOnDone", label: "完成后自动收起", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <ThoughtNebulaDemo
        status={p.status as ThoughtNebulaStatus}
        autoCollapseOnDone={Boolean(p.autoCollapseOnDone)}
      />
    ),
  },
  {
    id: "streaming-transmitter",
    name: "StreamingTransmitter",
    zhName: "流式星语与对话流",
    category: "ai",
    description: "逐字解码流式输出配光谱光标 .star-stream-cursor，内建 StarConversation 无障碍对话容器。",
    fileName: "streaming-transmitter.tsx",
    loadSource: raw(() => import("@/components/star-ui/streaming-transmitter.tsx?raw")),
    usageCode: `import { StarConversation, StreamingTransmitter } from "@/components/star-ui/streaming-transmitter";

export function ChatStream({ messages }) {
  return <StarConversation messages={messages} autoScroll showCopyButton />;
}`,
    controls: [
      { key: "streaming", label: "启用流式解码", type: "boolean", defaultValue: true },
      { key: "showCursor", label: "显示光谱光标", type: "boolean", defaultValue: true },
      { key: "speedMs", label: "输出间隔 (ms)", type: "range", min: 8, max: 60, step: 4, defaultValue: 20 },
    ],
    renderPreview: (p) => (
      <StreamingTransmitterDemo
        streaming={Boolean(p.streaming)}
        showCursor={Boolean(p.showCursor)}
        speedMs={Number(p.speedMs)}
      />
    ),
  },
  {
    id: "pulsar-waveform",
    name: "PulsarWaveform",
    zhName: "脉冲星音频波形",
    category: "ai",
    description: "与 SolarOrb 搭档的轻量 SVG 波形仪，支持 Web Audio AnalyserNode、自定义采样或有机谐波。",
    fileName: "pulsar-waveform.tsx",
    loadSource: raw(() => import("@/components/star-ui/pulsar-waveform.tsx?raw")),
    usageCode: `import { PulsarWaveform } from "@/components/star-ui/pulsar-waveform";

export function VoiceWave() {
  return <PulsarWaveform status="listening" variant="mirror" bars={28} />;
}`,
    controls: [
      {
        key: "variant",
        label: "波形形态",
        type: "select",
        options: [
          { label: "镜像柱 (mirror)", value: "mirror" },
          { label: "频谱柱 (bars)", value: "bars" },
          { label: "连续线 (line)", value: "line" },
        ],
        defaultValue: "mirror",
      },
      {
        key: "status",
        label: "响应状态",
        type: "select",
        options: [
          { label: "静默 (idle)", value: "idle" },
          { label: "倾听 (listening)", value: "listening" },
          { label: "思考 (thinking)", value: "thinking" },
          { label: "播报 (speaking)", value: "speaking" },
        ],
        defaultValue: "speaking",
      },
      { key: "bars", label: "频段柱数", type: "range", min: 14, max: 42, step: 2, defaultValue: 28 },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-md rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-6">
        <PulsarWaveform
          variant={p.variant as PulsarWaveformVariant}
          status={p.status as PulsarWaveformStatus}
          bars={Number(p.bars)}
          height={64}
        />
      </div>
    ),
  },
  {
    id: "probe-execution-log",
    name: "ProbeExecutionLog",
    zhName: "探测器工具调用日志",
    category: "ai",
    description: "展示 Agent 工具入参/出参、任务清单与引用信源卡片，每个状态均配图标与中文标签。",
    fileName: "probe-execution-log.tsx",
    loadSource: raw(() => import("@/components/star-ui/probe-execution-log.tsx?raw")),
    usageCode: `import { ProbeExecutionLog } from "@/components/star-ui/probe-execution-log";

export function AgentTrace({ calls, tasks, sources }) {
  return <ProbeExecutionLog calls={calls} tasks={tasks} sources={sources} />;
}`,
    controls: [],
    renderPreview: () => (
      <div className="w-full max-w-2xl">
        <ProbeExecutionLog
          calls={PROBE_CALLS}
          tasks={PROBE_TASKS}
          sources={PROBE_SOURCES}
        />
      </div>
    ),
  },

  // Data (4)
  {
    id: "starmap-timeline",
    name: "StarmapTimeline",
    zhName: "星图观测时间轴",
    category: "data",
    description: "语义 <ol><li> 纵向时间轴，当前节点标定 aria-current='step'，随滚动渐进点亮轨道。",
    fileName: "starmap-timeline.tsx",
    loadSource: raw(() => import("@/components/star-ui/starmap-timeline.tsx?raw")),
    usageCode: `import { StarmapTimeline } from "@/components/star-ui/starmap-timeline";

export function MissionLog({ items }) {
  return <StarmapTimeline items={items} scrollTrace />;
}`,
    controls: [
      { key: "compact", label: "紧凑间距", type: "boolean", defaultValue: false },
      { key: "scrollTrace", label: "滚动点亮星轨", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-xl">
        <StarmapTimeline
          items={TIMELINE_ITEMS}
          compact={Boolean(p.compact)}
          scrollTrace={Boolean(p.scrollTrace)}
        />
      </div>
    ),
  },
  {
    id: "ephemeris-specs",
    name: "EphemerisSpecs",
    zhName: "星历参数描述列表",
    category: "data",
    description: "语义化 <dl><dt><dd> 键值网格，支持跨列、等宽坐标排版与单格一键复制。",
    fileName: "ephemeris-specs.tsx",
    loadSource: raw(() => import("@/components/star-ui/ephemeris-specs.tsx?raw")),
    usageCode: `import { EphemerisSpecs } from "@/components/star-ui/ephemeris-specs";

export function StarDetails({ items }) {
  return <EphemerisSpecs title="织女星 · Vega" columns={2} items={items} />;
}`,
    controls: [
      {
        key: "columns",
        label: "列数",
        type: "select",
        options: [
          { label: "单列 (1)", value: "1" },
          { label: "双列 (2)", value: "2" },
          { label: "三列 (3)", value: "3" },
        ],
        defaultValue: "2",
      },
      {
        key: "layout",
        label: "字段排布",
        type: "select",
        options: [
          { label: "上下堆叠 (vertical)", value: "vertical" },
          { label: "左右同行 (horizontal)", value: "horizontal" },
        ],
        defaultValue: "vertical",
      },
      { key: "bordered", label: "显示外框", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-xl">
        <EphemerisSpecs
          title="织女星 · α Lyrae (Vega)"
          columns={Number(p.columns) as 1 | 2 | 3}
          layout={p.layout as "horizontal" | "vertical"}
          bordered={Boolean(p.bordered)}
          items={EPHEMERIS_ITEMS}
        />
      </div>
    ),
  },
  {
    id: "sector-file-tree",
    name: "SectorFileTree",
    zhName: "星区目录树",
    category: "data",
    description: "完整 WAI-ARIA tree/treeitem 键盘漫游目录树，支持模糊过滤、自动展开与细线缩进导轨。",
    fileName: "sector-file-tree.tsx",
    loadSource: raw(() => import("@/components/star-ui/sector-file-tree.tsx?raw")),
    usageCode: `import { SectorFileTree } from "@/components/star-ui/sector-file-tree";

export function FileExplorer({ nodes }) {
  return <SectorFileTree nodes={nodes} searchable defaultExpandedIds={["shaders"]} />;
}`,
    controls: [
      { key: "searchable", label: "启用检索栏", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => <SectorFileTreeDemo searchable={Boolean(p.searchable)} />,
  },
  {
    id: "star-chart-code",
    name: "StarChartCode",
    zhName: "星图代码块与键帽",
    category: "data",
    description: "零依赖正则语法高亮代码块与终端视图，附行号、高亮行与 StarKbd 按键帽原语。",
    fileName: "star-chart-code.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-chart-code.tsx?raw")),
    usageCode: `import { StarChartCode, StarKbd } from "@/components/star-ui/star-chart-code";

export function CodeSnippet({ code }) {
  return (
    <>
      <StarChartCode code={code} fileName="beacon.tsx" highlightLines={[4, 5, 6]} />
      <StarKbd keys={["⌘", "K"]} />
    </>
  );
}`,
    controls: [
      {
        key: "variant",
        label: "呈现模式",
        type: "select",
        options: [
          { label: "源码 (code)", value: "code" },
          { label: "终端 (terminal)", value: "terminal" },
        ],
        defaultValue: "code",
      },
      { key: "showLineNumbers", label: "显示行号", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="flex w-full max-w-2xl flex-col gap-3">
        <StarChartCode
          variant={p.variant as "code" | "terminal"}
          fileName={p.variant === "terminal" ? "zsh — star-ui" : "beacon-tag.tsx"}
          language={p.variant === "terminal" ? "sh" : "tsx"}
          code={p.variant === "terminal" ? TERMINAL_SAMPLE : CODE_SAMPLE}
          showLineNumbers={Boolean(p.showLineNumbers)}
          highlightLines={p.variant === "terminal" ? [3] : [4, 5, 6]}
        />
        <div className="flex items-center justify-end gap-2 text-[12px] text-[var(--star-text-muted)]">
          <span>唤起全站命令面板</span>
          <StarKbd keys={["⌘", "K"]} />
        </div>
      </div>
    ),
  },

  // Forms (1)
  {
    id: "magnitude-rating",
    name: "MagnitudeRating",
    zhName: "星等辉光评分",
    category: "forms",
    description: "role='slider' 无障碍星等评分器，支持半星切分、悬停预览及方向键 / Home / End 操控。",
    fileName: "magnitude-rating.tsx",
    loadSource: raw(() => import("@/components/star-ui/magnitude-rating.tsx?raw")),
    usageCode: `import { MagnitudeRating } from "@/components/star-ui/magnitude-rating";

export function SeeingScore({ value, setValue }) {
  return <MagnitudeRating value={value} onValueChange={setValue} allowHalf showValue />;
}`,
    controls: [
      { key: "allowHalf", label: "允许半星", type: "boolean", defaultValue: true },
      { key: "showValue", label: "显示数值标签", type: "boolean", defaultValue: true },
      { key: "spectralScale", label: "哈佛光谱色阶", type: "boolean", defaultValue: true },
      { key: "showDiffractionSpikes", label: "十字衍射芒", type: "boolean", defaultValue: true },
      { key: "showApparentMagnitude", label: "视星等读数", type: "boolean", defaultValue: true },
      {
        key: "size",
        label: "星标尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "lg",
      },
    ],
    renderPreview: (p) => (
      <MagnitudeRatingDemo
        allowHalf={Boolean(p.allowHalf)}
        showValue={Boolean(p.showValue)}
        spectralScale={Boolean(p.spectralScale)}
        showDiffractionSpikes={Boolean(p.showDiffractionSpikes)}
        showApparentMagnitude={Boolean(p.showApparentMagnitude)}
        size={p.size as "sm" | "md" | "lg"}
      />
    ),
  },

  // Overlays (2)
  {
    id: "rich-star-preview",
    name: "RichStarPreview",
    zhName: "富预览卡与行内确认",
    category: "overlays",
    description: "零焦抢占悬停预览卡（role='tooltip' + 指针桥）与基于 CoronaPopover 的 StarPopconfirm。",
    fileName: "rich-star-preview.tsx",
    loadSource: raw(() => import("@/components/star-ui/rich-star-preview.tsx?raw")),
    usageCode: `import { RichStarPreview, StarPopconfirm } from "@/components/star-ui/rich-star-preview";

export function PreviewActions() {
  return (
    <RichStarPreview
      trigger={<button>悬停查看织女星</button>}
      content={<div>RA 18h 36m · Dec +38° 47′</div>}
    />
  );
}`,
    controls: [
      {
        key: "tone",
        label: "确认弹窗语义",
        type: "select",
        options: [
          { label: "警示 (warning)", value: "warning" },
          { label: "危险 (danger)", value: "danger" },
        ],
        defaultValue: "warning",
      },
    ],
    renderPreview: (p) => (
      <div className="flex flex-wrap items-center justify-center gap-4">
        <RichStarPreview
          trigger={
            <StarButton variant="glass" size="sm">
              悬停预览 M31 档案
            </StarButton>
          }
          content={
            <div className="w-60 space-y-1.5 text-[12.5px]">
              <p className="font-medium text-[var(--star-text)]">仙女座星系 · M31</p>
              <p className="font-star-mono text-[11px] text-[var(--star-accent)]">
                RA 00h 42m · Dec +41° 16′
              </p>
              <p className="text-[var(--star-text-muted)]">
                距地球约 254 万光年，悬停在卡片上不会消失，且绝不抢占键盘焦点。
              </p>
            </div>
          }
        />
        <StarPopconfirm
          tone={p.tone as "warning" | "danger"}
          title="确认清空暂存观测帧？"
          description="未归档的原始校准数据将被移出当前队列。"
          onConfirm={() => {}}
          trigger={
            <StarButton
              variant={p.tone === "danger" ? "destructive" : "orbit"}
              size="sm"
            >
              行内确认操作
            </StarButton>
          }
        />
      </div>
    ),
  },
  {
    id: "constellation-tour",
    name: "ConstellationTour",
    zhName: "星座聚光引导漫游",
    category: "overlays",
    description: "全视口 SVG 聚光镂空蒙版，自动追踪 ResizeObserver / scroll 并在缺失目标时优雅居中降级。",
    fileName: "constellation-tour.tsx",
    loadSource: raw(() => import("@/components/star-ui/constellation-tour.tsx?raw")),
    usageCode: `import { ConstellationTour } from "@/components/star-ui/constellation-tour";

export function Guide({ open, setOpen, steps }) {
  return <ConstellationTour open={open} onOpenChange={setOpen} steps={steps} />;
}`,
    controls: [
      { key: "showConstellationTrail", label: "星座连线轨迹", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <ConstellationTourDemo
        showConstellationTrail={Boolean(p.showConstellationTrail)}
      />
    ),
  },

  // Core (1)
  {
    id: "deep-scroll-area",
    name: "DeepScrollArea",
    zhName: "深空滚动容器",
    category: "core",
    description: "WCAG 1.4.11 高对比细滚动条搭配 scroll-driven 边缘渐隐遮罩与 IntersectionObserver 降级。",
    fileName: "deep-scroll-area.tsx",
    loadSource: raw(() => import("@/components/star-ui/deep-scroll-area.tsx?raw")),
    usageCode: `import { DeepScrollArea } from "@/components/star-ui/deep-scroll-area";

export function StarLog({ children }) {
  return (
    <DeepScrollArea maxHeight={220} showFades ariaLabel="深空日志">
      {children}
    </DeepScrollArea>
  );
}`,
    controls: [
      { key: "showFades", label: "边缘渐隐提示", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <DeepScrollArea
        maxHeight={200}
        showFades={Boolean(p.showFades)}
        ariaLabel="星表观测记录"
        className="w-full max-w-md rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-4"
      >
        <div className="space-y-2.5 text-[13px]">
          {Array.from({ length: 12 }, (_, i) => (
            <div
              key={i}
              className="flex items-center justify-between border-b border-[var(--star-hairline)] pb-2 last:border-b-0"
            >
              <span className="font-star-mono text-[var(--star-accent)]">
                M{String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-[var(--star-text-muted)]">
                巡天曝光序列 · 帧 #{i + 101}
              </span>
              <span className="font-star-mono text-[11px] text-[var(--star-text-faint)]">
                0.8{i % 9}″
              </span>
            </div>
          ))}
        </div>
      </DeepScrollArea>
    ),
  },

  // Motion (9)
  {
    id: "telemetry-cipher",
    name: "TelemetryCipher",
    zhName: "遥测乱码解码字",
    category: "motion",
    description: "保留空格的星际密文滚动解码动画，aria-label 始终保留完整可读文本，reduced 态瞬时呈现。",
    fileName: "telemetry-cipher.tsx",
    loadSource: raw(() => import("@/components/star-ui/telemetry-cipher.tsx?raw")),
    usageCode: `import { TelemetryCipher } from "@/components/star-ui/telemetry-cipher";

export function SignalTitle() {
  return <TelemetryCipher text="SECTOR 07 · VEGA ARRAY" trigger="hover" />;
}`,
    controls: [
      {
        key: "trigger",
        label: "触发方式",
        type: "select",
        options: [
          { label: "悬停触发 (hover)", value: "hover" },
          { label: "挂载播放 (mount)", value: "mount" },
          { label: "入镜触发 (inView)", value: "inView" },
        ],
        defaultValue: "hover",
      },
      { key: "speedMs", label: "刷新节拍 (ms)", type: "range", min: 20, max: 80, step: 10, defaultValue: 35 },
    ],
    renderPreview: (p) => (
      <div className="flex flex-col items-center gap-2 text-center">
        <TelemetryCipher
          key={String(p.trigger)}
          text="STARFIELD TELEMETRY ONLINE"
          trigger={p.trigger as "mount" | "inView" | "hover"}
          speedMs={Number(p.speedMs)}
          as="h3"
          className="font-star-mono text-2xl tracking-[0.14em] text-[var(--star-spark)]"
        />
        <p className="text-[12px] text-[var(--star-text-faint)]">
          将指针悬停于字符上方（或切换触发方式）重新解码
        </p>
      </div>
    ),
  },
  {
    id: "nebula-headline",
    name: "NebulaHeadline",
    zhName: "星云模糊显现标题",
    category: "motion",
    description: "逐词或逐字从星云雾散聚焦至清晰，内置 sr-only 完整标题文本确保读屏连续朗读。",
    fileName: "nebula-headline.tsx",
    loadSource: raw(() => import("@/components/star-ui/nebula-headline.tsx?raw")),
    usageCode: `import { NebulaHeadline } from "@/components/star-ui/nebula-headline";

export function HeroLine() {
  return <NebulaHeadline text="Across the event horizon" by="word" as="h2" />;
}`,
    controls: [
      {
        key: "by",
        label: "拆分粒度",
        type: "select",
        options: [
          { label: "逐词 (word)", value: "word" },
          { label: "逐字 (char)", value: "char" },
        ],
        defaultValue: "word",
      },
      { key: "staggerMs", label: "错峰间隔 (ms)", type: "range", min: 20, max: 120, step: 10, defaultValue: 50 },
    ],
    renderPreview: (p) => (
      <NebulaHeadline
        key={`${String(p.by)}-${String(p.staggerMs)}`}
        text="Light forged across silent orbits"
        by={p.by as "word" | "char"}
        staggerMs={Number(p.staggerMs)}
        as="h2"
        className="font-star-display max-w-md text-center text-4xl font-normal text-[var(--star-text)]"
      />
    ),
  },
  {
    id: "odometer-epoch",
    name: "OdometerEpoch",
    zhName: "历元里程计与倒计时",
    category: "motion",
    description: "rAF 缓动 tabular-nums 数字滚动，同文件导出 EpochCountdown（role='timer'）发射倒计时。",
    fileName: "odometer-epoch.tsx",
    loadSource: raw(() => import("@/components/star-ui/odometer-epoch.tsx?raw")),
    usageCode: `import { EpochCountdown, OdometerEpoch } from "@/components/star-ui/odometer-epoch";

export function LaunchMetrics() {
  return (
    <>
      <OdometerEpoch value={2540000} suffix=" ly" />
      <EpochCountdown targetDate={Date.now() + 86400000 * 3} compact />
    </>
  );
}`,
    controls: [
      { key: "compact", label: "紧凑倒计时", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <div className="flex flex-col items-center gap-6">
        <div className="text-center">
          <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
            仙女座星系距离
          </p>
          <OdometerEpoch
            value={2540000}
            suffix=" ly"
            durationMs={1200}
            className="text-4xl font-semibold text-[var(--star-spark)]"
          />
        </div>
        <EpochCountdown
          targetDate={Date.now() + 1000 * 60 * 60 * 52 + 1000 * 480}
          compact={Boolean(p.compact)}
        />
      </div>
    ),
  },
  {
    id: "doppler-word-cycle",
    name: "DopplerWordCycle",
    zhName: "多普勒轮播词与星光流字",
    category: "motion",
    description: "红移/蓝移垂向词条切换（aria-live='off'），并附带 .star-shimmer-text 流光包装器。",
    fileName: "doppler-word-cycle.tsx",
    loadSource: raw(() => import("@/components/star-ui/doppler-word-cycle.tsx?raw")),
    usageCode: `import { DopplerWordCycle, StarlightShimmer } from "@/components/star-ui/doppler-word-cycle";

export function Banner() {
  return (
    <p>
      探索 <DopplerWordCycle words={["星云", "脉冲星", "虫洞"]} /> 的{" "}
      <StarlightShimmer>宇宙秩序</StarlightShimmer>
    </p>
  );
}`,
    controls: [
      { key: "intervalMs", label: "切换周期 (ms)", type: "range", min: 1400, max: 4000, step: 200, defaultValue: 2400 },
    ],
    renderPreview: (p) => (
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="font-star-display text-3xl text-[var(--star-text)]">
          观测每一处{" "}
          <DopplerWordCycle
            words={["星云", "脉冲星", "日全食", "双星盘"]}
            intervalMs={Number(p.intervalMs)}
            className="text-[var(--star-accent)]"
          />
        </p>
        <StarlightShimmer className="font-star-mono text-sm tracking-[0.12em]">
          DEEP-SPACE SPECTRAL SHIMMER
        </StarlightShimmer>
      </div>
    ),
  },
  {
    id: "gyro-card",
    name: "GyroCard",
    zhName: "陀螺倾角卡与星轨边框",
    category: "motion",
    description: "零重渲染 rAF 指针 3D 倾角卡，同文件导出 OrbitalBorder 流光框与 ConstellationBento 栅格。",
    fileName: "gyro-card.tsx",
    loadSource: raw(() => import("@/components/star-ui/gyro-card.tsx?raw")),
    usageCode: `import { GyroCard, OrbitalBorder } from "@/components/star-ui/gyro-card";

export function TiltCard() {
  return (
    <OrbitalBorder speedSec={10}>
      <GyroCard maxTilt={10}>移动指针体验 3D 视差</GyroCard>
    </OrbitalBorder>
  );
}`,
    controls: [
      { key: "maxTilt", label: "最大倾角 (°)", type: "range", min: 4, max: 18, step: 2, defaultValue: 10 },
      { key: "glare", label: "镜面高光", type: "boolean", defaultValue: true },
      { key: "borderActive", label: "星轨边框动画", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-xl">
        <ConstellationBento className="gap-3">
          <ConstellationBentoItem colSpan={{ base: 12, sm: 7 }}>
            <OrbitalBorder active={Boolean(p.borderActive)} speedSec={10}>
              <GyroCard
                maxTilt={Number(p.maxTilt)}
                glare={Boolean(p.glare)}
                className="flex h-36 flex-col justify-between p-5"
              >
                <Sparkles className="h-5 w-5 text-[var(--star-accent)]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[var(--star-text)]">陀螺仪镜面卡片</p>
                  <p className="text-[12px] text-[var(--star-text-muted)]">CSS 变量驱动零重渲染</p>
                </div>
              </GyroCard>
            </OrbitalBorder>
          </ConstellationBentoItem>
          <ConstellationBentoItem
            colSpan={{ base: 12, sm: 5 }}
            eyebrow="Bento"
            title="12 列栅格"
            description="静态映射 Tailwind v4 响应式跨列。"
          />
        </ConstellationBento>
      </div>
    ),
  },
  {
    id: "orbital-marquee",
    name: "OrbitalMarquee",
    zhName: "轨道无缝星表跑马灯",
    category: "motion",
    description: "CSS -50% 无缝循环，复制轨标记 aria-hidden='true' 与 inert，支持悬停暂停与边缘渐隐。",
    fileName: "orbital-marquee.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbital-marquee.tsx?raw")),
    usageCode: `import { OrbitalMarquee } from "@/components/star-ui/orbital-marquee";

export function Ticker({ items }) {
  return (
    <OrbitalMarquee direction="left" speedSec={24} pauseOnHover fadeEdges>
      {items}
    </OrbitalMarquee>
  );
}`,
    controls: [
      {
        key: "direction",
        label: "滚动方向",
        type: "select",
        options: [
          { label: "向左 (left)", value: "left" },
          { label: "向右 (right)", value: "right" },
        ],
        defaultValue: "left",
      },
      { key: "speedSec", label: "周期 (s)", type: "range", min: 10, max: 40, step: 2, defaultValue: 22 },
      { key: "pauseOnHover", label: "悬停暂停", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-2xl overflow-hidden">
        <OrbitalMarquee
          direction={p.direction as "left" | "right"}
          speedSec={Number(p.speedSec)}
          pauseOnHover={Boolean(p.pauseOnHover)}
          fadeEdges
        >
          {MARQUEE_STARS.map((label) => (
            <span
              key={label}
              className="font-star-mono shrink-0 rounded-full border border-[var(--star-hairline)] bg-[var(--star-surface)] px-4 py-1.5 text-[12px] text-[var(--star-text-muted)]"
            >
              {label}
            </span>
          ))}
        </OrbitalMarquee>
      </div>
    ),
  },
  {
    id: "eclipse-compare",
    name: "EclipseCompare",
    zhName: "双波段星食对比滑帘",
    category: "motion",
    description: "clip-path 零重排前后双波段对比，内建指针捕获拖拽与完整 role='slider' 键盘支持。",
    fileName: "eclipse-compare.tsx",
    loadSource: raw(() => import("@/components/star-ui/eclipse-compare.tsx?raw")),
    usageCode: `import { EclipseCompare } from "@/components/star-ui/eclipse-compare";

export function BandCompare({ optical, infrared }) {
  return (
    <EclipseCompare
      before={optical}
      after={infrared}
      beforeLabel="可见光波段"
      afterLabel="近红外波段"
    />
  );
}`,
    controls: [
      {
        key: "orientation",
        label: "分割方向",
        type: "select",
        options: [
          { label: "水平 (horizontal)", value: "horizontal" },
          { label: "垂直 (vertical)", value: "vertical" },
        ],
        defaultValue: "horizontal",
      },
    ],
    renderPreview: (p) => (
      <EclipseCompare
        before={<OpticalBandScene />}
        after={<InfraredBandScene />}
        beforeLabel="光学波段"
        afterLabel="红外波段"
        orientation={p.orientation as "horizontal" | "vertical"}
        className="h-56 w-full max-w-xl"
      />
    ),
  },
  {
    id: "laser-transit-beam",
    name: "LaserTransitBeam",
    zhName: "激光传输光束与拉格朗日轨",
    category: "motion",
    description: "ResizeObserver 追踪贝塞尔 SVG 数据光束（.star-beam-dash），同文件导出 LagrangeOrbit 公转环。",
    fileName: "laser-transit-beam.tsx",
    loadSource: raw(() => import("@/components/star-ui/laser-transit-beam.tsx?raw")),
    usageCode: `import { LagrangeOrbit, LaserTransitBeam } from "@/components/star-ui/laser-transit-beam";

export function TelemetryLink({ containerRef, fromRef, toRef }) {
  return (
    <LaserTransitBeam containerRef={containerRef} fromRef={fromRef} toRef={toRef} curvature={36} />
  );
}`,
    controls: [
      { key: "reverse", label: "反向传输", type: "boolean", defaultValue: false },
      { key: "curvature", label: "弧度弯曲", type: "range", min: -60, max: 60, step: 10, defaultValue: 30 },
    ],
    renderPreview: (p) => (
      <LaserTransitBeamDemo
        reverse={Boolean(p.reverse)}
        curvature={Number(p.curvature)}
      />
    ),
  },
  {
    id: "gravity-magnet",
    name: "GravityMagnet",
    zhName: "引力磁吸、长按点火与信号流",
    category: "motion",
    description: "精细指针弹性磁吸包裹器、长按蓄能 IgnitionHoldButton 与渐入式 SignalFeed 日志流。",
    fileName: "gravity-magnet.tsx",
    loadSource: raw(() => import("@/components/star-ui/gravity-magnet.tsx?raw")),
    usageCode: `import { GravityMagnet, IgnitionHoldButton, SignalFeed } from "@/components/star-ui/gravity-magnet";

export function IgnitionControls() {
  return (
    <GravityMagnet strength={14}>
      <IgnitionHoldButton onIgnite={() => console.log("ignited!")}>
        长按点火
      </IgnitionHoldButton>
    </GravityMagnet>
  );
}`,
    controls: [],
    renderPreview: () => <GravityMagnetDemo />,
  },
];
