import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Compass, Database, Orbit, Pause, Play, Radio, RotateCcw, Satellite, Search, Sparkles, Sun, Telescope } from "lucide-react";
import {
  STAR_DENSITIES,
  STAR_THEMES,
  useStarDensity,
  useStarMotion,
  useStarTheme,
  type StarDensity,
  type StarThemeMeta,
} from "@/components/star-ui/star-provider";
import { PhaseSegmented } from "@/components/star-ui/phase-segmented";
import {
  starElevationVar,
  starSpaceVar,
  type StarElevation,
  type StarSpaceToken,
} from "@/components/star-ui/star-layout-primitives";
import { StarCol, StarGrid, type StarGridMode } from "@/components/star-ui/star-grid";
import { ObservatoryScaffold } from "@/components/star-ui/observatory-scaffold";
import { StarCard } from "@/components/star-ui/star-card";
import { StarButton } from "@/components/star-ui/star-button";
import { StarInput } from "@/components/star-ui/star-input";
import { StarBadge } from "@/components/star-ui/star-badge";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import { WarpDialog } from "@/components/star-ui/warp-dialog";
import { HyperspaceWarp } from "@/components/star-ui/hyperspace-warp";
import { BlackHoleDropzone } from "@/components/star-ui/black-hole-dropzone";
import { SolarOrb, type SolarOrbStatus } from "@/components/star-ui/solar-orb";
import { LunarSlider } from "@/components/star-ui/lunar-slider";
import { AstrolabeDial } from "@/components/star-ui/astrolabe-dial";
import { PulsarChart } from "@/components/star-ui/pulsar-chart";
import { SaturnRingGauge } from "@/components/star-ui/saturn-ring-gauge";
import { BinaryTransfer, type BinaryTransferStatus } from "@/components/star-ui/binary-transfer";
import { SpacetimeGrid } from "@/components/star-ui/spacetime-grid";
import { CelestialGlobe } from "@/components/star-ui/celestial-globe";
import { SpectralBar } from "@/components/star-ui/spectral-bar";
import { OrrerySchedule } from "@/components/star-ui/orrery-schedule";
import { EclipseAvatar, EclipseTransition } from "@/components/star-ui/eclipse-corona";
import { useStarToast } from "@/components/star-ui/supernova-toast";
import { StarTooltip } from "@/components/star-ui/star-tooltip";
import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";
import { OrbitLoader, type OrbitLoaderVariant } from "@/components/star-ui/orbit-loader";
import { CelestialDock } from "@/components/star-ui/celestial-dock";
import { TelemetryCard } from "@/components/star-ui/telemetry-card";
import { StarField, StarForm } from "@/components/star-ui/star-form-field";
import { OrbitSelect } from "@/components/star-ui/orbit-select";
import { EphemerisPicker } from "@/components/star-ui/ephemeris-picker";
import { CatalogTable } from "@/components/star-ui/catalog-table";
import { BeaconAlert } from "@/components/star-ui/beacon-alert";
import { MissionPromptBox } from "@/components/star-ui/mission-prompt-box";
import { ThoughtNebula, type ThoughtNebulaStatus } from "@/components/star-ui/thought-nebula";
import { StreamingTransmitter } from "@/components/star-ui/streaming-transmitter";
import { PulsarWaveform } from "@/components/star-ui/pulsar-waveform";
import { TelemetryCipher } from "@/components/star-ui/telemetry-cipher";
import { EclipseCompare } from "@/components/star-ui/eclipse-compare";
import { LaserTransitBeam } from "@/components/star-ui/laser-transit-beam";
import { IgnitionHoldButton } from "@/components/star-ui/gravity-magnet";
import { StarToolbar, StarToolbarGroup, StarToolbarItem } from "@/components/star-ui/star-toolbar";
import { OrbitalSplitter } from "@/components/star-ui/orbital-splitter";
import { StarContextMenu } from "@/components/star-ui/star-context-menu";
import { GeodesicMap, type GeodesicNode } from "@/components/star-ui/geodesic-map";
import { SplitFlapBoard } from "@/components/star-ui/split-flap-board";
import type { AirlockDrawerReveal } from "@/components/star-ui/airlock-drawer";
import {
  DeepSpaceInbox,
  type DeepSpaceNotification,
} from "@/components/star-ui/deep-space-inbox";
import {
  OrbitalMention,
  type OrbitalMentionTrigger,
} from "@/components/star-ui/orbital-mention";
import {
  MissionKanban,
  type MissionKanbanCard,
  type MissionKanbanColumn,
} from "@/components/star-ui/mission-kanban";
import {
  StarLineChart,
  StarRadarChart,
  type StarChartRadarAxis,
  type StarChartSeries,
} from "@/components/star-ui/star-charts";
import { StarHistogram } from "@/components/star-ui/star-histogram";
import { MagnitudeRating } from "@/components/star-ui/magnitude-rating";
import { LaunchCodeInput } from "@/components/star-ui/launch-code-input";
import { TelescopeImage } from "@/components/star-ui/telescope-image";
import {
  FleetAssigner,
  type FleetAssignerItem,
} from "@/components/star-ui/fleet-assigner";
import {
  StarAlmanacCalendar,
  type AlmanacEvent,
} from "@/components/star-ui/star-almanac-calendar";
import {
  ObservatoryStatusBoard,
  type UptimeDayEntry,
  type UptimeServiceItem,
} from "@/components/star-ui/pulsar-uptime-strip";
import {
  MissionResult,
  type MissionResultDiagnostic,
} from "@/components/star-ui/mission-result";
import {
  SystemResourceMonitor,
  type MemoryPressure,
} from "@/components/star-ui/compute-telemetry-bar";
import type { CpuCoreEntry } from "@/components/star-ui/core-load-matrix";
import type { GpuTelemetryMetrics } from "@/components/star-ui/gpu-reactor-gauge";
import {
  StarNodeCanvas,
  StarNodeEdgeLayer,
  StarNodeHudPill,
  StarNodeZoomControls,
  type StarNodeCanvasHandle,
  type StarNodeEdgeItem,
  type StarNodeOutlineItem,
} from "@/components/star-ui/star-node-canvas";
import {
  StarImageBatchOutputNode,
  StarImagePreviewNode,
  StarImageProcessNode,
  StarImageSequenceNode,
  StarImageSourceNode,
  type StarImagePreviewFrame,
} from "@/components/star-ui/star-node-presets";
import type { StarNodeTone } from "@/components/star-ui/star-node-card";
import {
  StarCosmicBlackHole,
  StarDarkForestCountdown,
  StarSpacetimeRipple,
  StarSupernova,
} from "@/components/star-ui/star-node-cosmos";
import { COMPONENT_REGISTRY } from "./registry";
import { MESSIER_CATALOG, MESSIER_COLUMNS } from "./registry-p0";
import { SectionHeading } from "./section-heading";
import { ChapterRule, Plate } from "./plate";

const LAUNCH_STEPS = [
  { id: "align", title: "校准星盘", description: "同步四套主题令牌" },
  { id: "lock", title: "锁定星座", description: "装载无障碍原语" },
  { id: "ignite", title: "点燃星轨", description: "启动分层动效" },
  { id: "warp", title: "准备跃迁", description: "确认发布航道" },
];

const COLLAB_MENTION_TRIGGERS: OrbitalMentionTrigger[] = [
  {
    char: "@",
    label: "值班船员",
    options: [
      { id: "lin", label: "林星遥", handle: "linxingyao", meta: "轨道主控", avatarText: "林", tone: "accent" },
      { id: "chen", label: "陈观测", handle: "chen_obs", meta: "光谱分析", avatarText: "陈", tone: "emerald" },
      { id: "zhao", label: "赵天舟", handle: "zhaotz", meta: "射电阵列", avatarText: "赵", tone: "amber" },
    ],
  },
  {
    char: "#",
    label: "观测目标",
    options: [
      { id: "m42", label: "猎户座大星云", handle: "M42", meta: "双窄带", tone: "accent" },
      { id: "m31", label: "仙女座星系", handle: "M31", meta: "深空巡天", tone: "emerald" },
    ],
  },
];

const COLLAB_NOTIFICATIONS: DeepSpaceNotification[] = [
  {
    id: "cn1",
    title: "耀斑告警 · 射电链路抖动",
    description: "建议切换至织女中继备用频道并核对导星误差。",
    timestamp: "3 分钟前",
    severity: "warning",
    read: false,
    category: "告警",
  },
  {
    id: "cn2",
    title: "M42 窄带曝光序列完成",
    description: "32 帧 Ha/OIII 图像已自动校验并写入归档。",
    timestamp: "21 分钟前",
    severity: "success",
    read: false,
    category: "任务",
  },
  {
    id: "cn3",
    title: "星历表增量更新完成",
    description: "已同步最新 8 颗近地天体轨道参数。",
    timestamp: "1 小时前",
    severity: "info",
    read: true,
    category: "系统",
  },
];

const COLLAB_KANBAN_COLUMNS: MissionKanbanColumn[] = [
  { id: "queue", title: "待排程", wipLimit: 3, tone: "neutral" },
  { id: "running", title: "观测中", wipLimit: 2, tone: "accent" },
  { id: "archived", title: "已归档", tone: "emerald" },
];

const COLLAB_KANBAN_CARDS: MissionKanbanCard[] = [
  {
    id: "ck1",
    columnId: "queue",
    title: "巴纳德环广域校准",
    priority: "normal",
    tags: ["广域"],
    assignee: "陈观测",
    dueLabel: "22:30",
  },
  {
    id: "ck2",
    columnId: "running",
    title: "M42 核心 HDR 采集",
    priority: "high",
    tags: ["Ha/OIII"],
    assignee: "林星遥",
    dueLabel: "剩余 18m",
  },
  {
    id: "ck3",
    columnId: "archived",
    title: "M31 平场帧校验",
    priority: "low",
    tags: ["归档"],
    assignee: "赵天舟",
    dueLabel: "已完成",
  },
];

const COLLAB_CHART_CATEGORIES = ["18:00", "20:00", "22:00", "00:00", "02:00", "04:00"];
const COLLAB_LINE_SERIES: StarChartSeries[] = [
  { id: "snr", label: "信噪比 (dB)", data: [76, 84, 92, 95, 89, 86] },
  { id: "guide", label: "导星稳定度", data: [64, 72, 81, 86, 82, 79] },
];

const COLLAB_HISTOGRAM_SAMPLES = [
  11.4, 11.8, 12.1, 12.3, 12.5, 12.6, 12.7, 12.9, 13.0, 13.1, 13.2, 13.3, 13.3, 13.4, 13.5, 13.5,
  13.6, 13.6, 13.7, 13.8, 13.8, 13.9, 14.0, 14.0, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.8, 14.9,
  15.1, 15.2, 15.4, 15.6, 15.8, 16.0, 16.3, 16.6, 16.9, 17.2, 13.4, 13.6, 13.7, 13.9, 14.1, 14.2,
];

const COLLAB_RADAR_AXES: StarChartRadarAxis[] = [
  { id: "seeing", label: "视宁度", max: 100 },
  { id: "snr", label: "信噪比", max: 100 },
  { id: "tracking", label: "导星", max: 100 },
  { id: "uplink", label: "吞吐", max: 100 },
  { id: "thermal", label: "温控", max: 100 },
];

const COLLAB_RADAR_SERIES: StarChartSeries[] = [
  { id: "primary", label: "主镜阵列", data: [90, 95, 88, 84, 92] },
  { id: "relay", label: "备用中继", data: [74, 82, 80, 91, 79] },
];

const OPTICS_PLATE_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
    <defs>
      <radialGradient id="p4g1" cx="44%" cy="46%" r="50%">
        <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.88"/>
        <stop offset="28%" stop-color="#38bdf8" stop-opacity="0.5"/>
        <stop offset="66%" stop-color="#1e1b4b" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#05070e" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="p4g2" cx="64%" cy="56%" r="42%">
        <stop offset="0%" stop-color="#fb7185" stop-opacity="0.62"/>
        <stop offset="44%" stop-color="#a78bfa" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#05070e" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="500" fill="#05070e"/>
    <ellipse cx="350" cy="238" rx="310" ry="185" fill="url(#p4g1)"/>
    <ellipse cx="520" cy="285" rx="260" ry="170" fill="url(#p4g2)"/>
    <circle cx="352" cy="238" r="18" fill="#ffffff" fill-opacity="0.9"/>
    <path d="M352 178v120M292 238h120" stroke="#bae6fd" stroke-opacity="0.55" stroke-width="1.4"/>
    <circle cx="154" cy="96" r="1.6" fill="#dbe7ff"/>
    <circle cx="642" cy="118" r="2" fill="#e0f2fe"/>
    <circle cx="576" cy="396" r="1.6" fill="#fde68a"/>
    <circle cx="204" cy="378" r="1.4" fill="#c4b5fd"/>
    <text x="26" y="470" fill="#9aa1b5" font-family="ui-monospace,monospace" font-size="13" letter-spacing="2">M42 · JWST/HST SYNTHETIC · Ha/OIII PLATE</text>
  </svg>`,
)}`;

const OPTICS_FLEET_ITEMS: FleetAssignerItem[] = [
  { id: "jwst", label: "韦伯空间望远镜", description: "近红外深场", meta: "L2" },
  { id: "hst", label: "哈勃光学主镜", description: "紫外与可见光", meta: "LEO" },
  { id: "gaia", label: "盖亚天体测量仪", description: "视差星表编目", meta: "L2" },
  { id: "chandra", label: "钱德拉 X 射线", description: "高能吸积盘监测", meta: "HEO" },
  { id: "alma", label: "ALMA 毫米波阵", description: "原恒星尘埃盘", meta: "地面" },
];

const OPTICS_ALMANAC_EVENTS: AlmanacEvent[] = [
  { id: "oe1", date: new Date(2026, 11, 14), title: "流星雨极大值观测", tone: "accent", time: "22:00" },
  { id: "oe2", date: new Date(2026, 11, 21), title: "冬至赤纬校准", tone: "warning", time: "04:50" },
];

type ArrayResultKey = "success" | "pending" | "403" | "500";

function buildFig21Days(
  incidents: Record<number, Omit<UptimeDayEntry, "date">>,
): UptimeDayEntry[] {
  const base = new Date(2026, 11, 24);
  const days: UptimeDayEntry[] = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    days.push(incidents[i] ? { date, ...incidents[i] } : { date, status: "operational", uptimePct: 100 });
  }
  return days;
}

const FIG21_SERVICES: UptimeServiceItem[] = [
  {
    id: "vega-l2",
    name: "织女深空光通信中继",
    region: "L2 · VEGA-01",
    status: "operational",
    latencyMs: 18,
    days: buildFig21Days({
      12: {
        status: "maintenance",
        uptimePct: 100,
        downtimeMinutes: 14,
        incident: "例行激光反射镜相位校准",
      },
    }),
  },
  {
    id: "alma-corr",
    name: "ALMA 干涉相关器集群",
    region: "地面 · CHL-02",
    status: "degraded",
    latencyMs: 96,
    days: buildFig21Days({
      4: {
        status: "degraded",
        uptimePct: 97.8,
        downtimeMinutes: 32,
        incident: "高空水汽扰动引起基线信噪比抖动",
      },
    }),
  },
  {
    id: "gaia-archive",
    name: "星表光谱归档阵列",
    region: "轨道 · ARC-03",
    status: "operational",
    latencyMs: 24,
    days: buildFig21Days({}),
  },
];

const FIG21_RESULT_OPTIONS: Array<{ id: ArrayResultKey; label: string }> = [
  { id: "success", label: "success" },
  { id: "pending", label: "pending" },
  { id: "403", label: "403" },
  { id: "500", label: "500" },
];

const FIG21_RESULT_DATA: Record<
  ArrayResultKey,
  {
    traceId: string;
    diagnostics: MissionResultDiagnostic[];
    technicalDetails: string;
    primaryLabel: string;
    secondaryLabel: string;
  }
> = {
  success: {
    traceId: "st_94c8f10a2b7e",
    diagnostics: [
      { label: "执行节点", value: "VEGA-L2-A04", mono: true, tone: "accent" },
      { label: "校准帧数", value: "32 帧 · 0 丢包", tone: "success" },
      { label: "同步耗时", value: "1.42 s", mono: true },
    ],
    technicalDetails: `POST /api/v1/array/sync 200 OK\ntrace_id: st_94c8f10a2b7e\nchecksum: sha256:9f2a8c...d41b\nsnr_db: 28.4`,
    primaryLabel: "查看归档报告",
    secondaryLabel: "返回观测中枢",
  },
  pending: {
    traceId: "st_72a4b90e1c3f",
    diagnostics: [
      { label: "队列位次", value: "#03 / 12", mono: true, tone: "accent" },
      { label: "复核站", value: "紫金山 · 盱眙" },
      { label: "预计窗口", value: "21:35 CST", mono: true },
    ],
    technicalDetails: `QUEUE star.array.dispatch\ntrace_id: st_72a4b90e1c3f\nawaiting_approval: duty_officer_l2\nwindow_utc: 2026-12-24T13:35:00Z`,
    primaryLabel: "刷新排程状态",
    secondaryLabel: "撤回排队指令",
  },
  "403": {
    traceId: "st_35f9a62c8d44",
    diagnostics: [
      { label: "当前凭证", value: "observer-ro", mono: true },
      { label: "所需权限", value: "flight-director", mono: true, tone: "warning" },
      { label: "目标星区", value: "L2 主控台", tone: "danger" },
    ],
    technicalDetails: `HTTP 403 Forbidden\ntrace_id: st_35f9a62c8d44\nprincipal: obs_token_read_only\nrequired_scope: console:l2:write`,
    primaryLabel: "申请访问授权",
    secondaryLabel: "返回观测中枢",
  },
  "500": {
    traceId: "st_88f2a9c4e10d",
    diagnostics: [
      { label: "异常服务", value: "correlator-core-02", mono: true, tone: "danger" },
      { label: "节点负载", value: "98.4% (过载保护)", mono: true, tone: "warning" },
      { label: "日志状态", value: "已上报遥测中心", tone: "accent" },
    ],
    technicalDetails: `HTTP 500 Internal Server Error\ntrace_id: st_88f2a9c4e10d\nservice: correlator-core-02.vega\nexception: QueueSaturationError(depth=4096, limit=4096)\nstack:\n  at CorrelatorPool.enqueue (pool.ts:184)\n  at DispatchRouter.handle (router.ts:92)`,
    primaryLabel: "重试当前指令",
    secondaryLabel: "切换备用节点",
  },
};

interface Fig22Snapshot {
  cores: CpuCoreEntry[];
  totalLoad: number;
  systemLoad: number;
  clockGhz: number;
  processCount: number;
  cpuHistory: number[];
  sysHistory: number[];
  gpu: GpuTelemetryMetrics;
  activeGb: number;
  wiredGb: number;
  compressedGb: number;
  cachedGb: number;
  swapUsedGb: number;
  pressure: MemoryPressure;
  memHistory: number[];
}

function fig22Wave(i: number, tick: number): number {
  const x = Math.sin((i + 1) * 14.37 + tick * 1.91) * 43758.5453;
  return x - Math.floor(x);
}

function buildFig22Snapshot(stress: boolean, tick: number, prev?: Fig22Snapshot): Fig22Snapshot {
  const cores: CpuCoreEntry[] = [];
  for (let i = 0; i < 16; i += 1) {
    const isP = i < 8;
    const w = fig22Wave(i, tick);
    const load = isP
      ? stress
        ? Math.round(92 + w * 7.5)
        : Math.round(36 + w * 46)
      : stress
        ? Math.round(62 + w * 26)
        : Math.round(14 + w * 32);
    const freqGhz = isP
      ? Number((stress ? 4.95 + w * 0.35 : 3.5 + w * 1.3).toFixed(2))
      : Number((stress ? 3.2 + w * 0.55 : 2.1 + w * 1.05).toFixed(2));
    cores.push({ id: `fig22-c${i}`, label: `C${i}`, kind: isP ? "P" : "E", load, freqGhz });
  }
  const totalLoad = Number((cores.reduce((sum, c) => sum + c.load, 0) / cores.length).toFixed(1));
  const systemLoad = Number((stress ? 23.2 + fig22Wave(20, tick) * 5.2 : 10.2 + fig22Wave(20, tick) * 4.4).toFixed(1));
  const clockGhz = Number((stress ? 5.14 + fig22Wave(21, tick) * 0.18 : 4.12 + fig22Wave(21, tick) * 0.42).toFixed(2));
  const processCount = stress ? 482 + (tick % 11) : 308 + (tick % 7);

  const gpuUtil = stress ? Math.round(92 + fig22Wave(22, tick) * 6) : Math.round(58 + fig22Wave(22, tick) * 18);
  const vramUsedGb = Number((stress ? 22.1 + fig22Wave(23, tick) * 1.4 : 15.6 + fig22Wave(23, tick) * 1.8).toFixed(1));
  const temperatureC = Math.round(stress ? 85 + fig22Wave(24, tick) * 4 : 65 + fig22Wave(24, tick) * 6);

  const activeGb = Number((stress ? 33.4 + fig22Wave(25, tick) * 1.2 : 21.2 + fig22Wave(25, tick) * 1.6).toFixed(1));
  const wiredGb = Number((stress ? 12.4 + fig22Wave(26, tick) * 0.6 : 9.2 + fig22Wave(26, tick) * 0.5).toFixed(1));
  const compressedGb = Number((stress ? 8.1 + fig22Wave(27, tick) * 0.9 : 3.0 + fig22Wave(27, tick) * 0.8).toFixed(1));
  const cachedGb = Number((stress ? 4.9 + fig22Wave(28, tick) * 0.5 : 7.1 + fig22Wave(28, tick) * 0.9).toFixed(1));
  const usedTotal = activeGb + wiredGb + compressedGb + cachedGb;
  const memPct = Math.min(99, Math.round((usedTotal / 64) * 100));
  const swapUsedGb = Number((stress ? 9.2 + fig22Wave(29, tick) * 1.1 : 1.6 + fig22Wave(29, tick) * 0.4).toFixed(1));
  const pressure: MemoryPressure = stress ? "critical" : "nominal";

  const seedSeries = (len: number, base: number, amp: number, offset: number) =>
    Array.from({ length: len }, (_, idx) =>
      Math.max(4, Math.min(99, Math.round(base + (fig22Wave(idx + offset, tick) - 0.5) * amp))),
    );

  const pushSample = (arr: number[] | undefined, value: number, fallbackBase: number, amp: number, offset: number) =>
    arr && arr.length >= 2 ? [...arr.slice(1), Math.max(4, Math.min(99, Math.round(value)))] : seedSeries(22, fallbackBase, amp, offset);

  const cpuHistory = pushSample(prev?.cpuHistory, totalLoad, stress ? 86 : 44, stress ? 12 : 22, 40);
  const sysHistory = pushSample(prev?.sysHistory, systemLoad, stress ? 25 : 12, 8, 70);
  const gpuHistory = pushSample(prev?.gpu.history, gpuUtil, stress ? 93 : 62, stress ? 8 : 18, 100);
  const memHistory = pushSample(prev?.memHistory, memPct, stress ? 92 : 63, stress ? 6 : 10, 130);

  return {
    cores,
    totalLoad,
    systemLoad,
    clockGhz,
    processCount,
    cpuHistory,
    sysHistory,
    gpu: {
      name: "DeepSpace RTX-5090D",
      utilization: gpuUtil,
      vramUsedGb,
      vramTotalGb: 24,
      temperatureC,
      tempThresholdC: 80,
      powerWatts: Math.round(98 + (gpuUtil / 100) * 468),
      powerLimitWatts: 575,
      clockMhz: Math.round(1220 + (gpuUtil / 100) * 1660),
      fanRpm: Math.round(940 + Math.max(0, temperatureC - 40) * 34),
      history: gpuHistory,
    },
    activeGb,
    wiredGb,
    compressedGb,
    cachedGb,
    swapUsedGb,
    pressure,
    memHistory,
  };
}

function isDocumentVisible(): boolean {
  if (typeof document === "undefined") return true;
  return !document.hidden && document.visibilityState !== "hidden";
}

function useElementActive(targetRef: RefObject<HTMLElement | null>): boolean {
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(isDocumentVisible);

  useEffect(() => {
    const onVisibilityChange = () => setTabVisible(isDocumentVisible());
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const el = targetRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [targetRef]);

  return inView && tabVisible;
}

function Fig03BinaryTransferPlate() {
  const { motionLevel } = useStarMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isActive = useElementActive(containerRef);
  const [binaryStatus, setBinaryStatus] = useState<BinaryTransferStatus>("transferring");
  const [binaryProgress, setBinaryProgress] = useState(38);
  const [binaryRate, setBinaryRate] = useState(540);
  const tickRef = useRef(0);

  useEffect(() => {
    if (binaryStatus !== "transferring" || motionLevel === "reduced" || !isActive) return;
    const id = window.setInterval(() => {
      tickRef.current += 1;
      const tick = tickRef.current;
      setBinaryProgress((p) => (p >= 96 ? 18 : Number((p + 0.7).toFixed(1))));
      setBinaryRate(Math.round(520 + Math.sin(tick * 0.45) * 65 + Math.cos(tick * 0.9) * 28));
    }, 140);
    return () => window.clearInterval(id);
  }, [binaryStatus, motionLevel, isActive]);

  return (
    <Plate
      fig="03"
      title="洛希瓣物质交换"
      name="BinaryTransfer"
      meta="WebGL2 · Accretion"
      className="lg:col-span-7"
      stageClassName="p-0 sm:p-0"
    >
      <div ref={containerRef} className="min-w-0 w-full">
        <BinaryTransfer
          progress={binaryProgress}
          throughputMbps={binaryRate}
          status={binaryStatus}
          className="min-h-[390px] rounded-none border-0"
          onTogglePause={() =>
            setBinaryStatus((s) => (s === "paused" ? "transferring" : "paused"))
          }
        />
      </div>
    </Plate>
  );
}

function Fig22TelemetryPlate() {
  const { isReduced } = useStarMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isActive = useElementActive(containerRef);
  const [telemetryStress, setTelemetryStress] = useState(false);
  const [telemetryPaused, setTelemetryPaused] = useState(false);
  const telemetryTickRef = useRef(0);
  const [telemetrySnap, setTelemetrySnap] = useState<Fig22Snapshot>(() => buildFig22Snapshot(false, 0));

  const effectiveTelemetryPaused = isReduced || telemetryPaused;

  useEffect(() => {
    if (effectiveTelemetryPaused || !isActive) return;
    const id = window.setInterval(() => {
      telemetryTickRef.current += 1;
      const tick = telemetryTickRef.current;
      setTelemetrySnap((prev) => buildFig22Snapshot(telemetryStress, tick, prev));
    }, 1400);
    return () => window.clearInterval(id);
  }, [effectiveTelemetryPaused, isActive, telemetryStress]);

  const handleToggleTelemetryStress = () => {
    const next = !telemetryStress;
    telemetryTickRef.current += 1;
    setTelemetryStress(next);
    setTelemetrySnap(buildFig22Snapshot(next, telemetryTickRef.current));
  };

  return (
    <Plate
      fig="22"
      title="深空主机算力遥测舱"
      name="CoreLoadMatrix · GpuReactorGauge · ComputeTelemetryBar"
      meta="P7 · Compute"
      className="lg:col-span-12"
      stageClassName="flex min-w-0 flex-col"
    >
      <div ref={containerRef} className="min-w-0 w-full">
        <SystemResourceMonitor
          hostName="深空算力主机 · ORION-GPU-01"
          subtitle="16-Core P/E Matrix (8P + 8E) · DeepSpace RTX-5090D · 64 GB Unified Memory"
          embedded
          paused={effectiveTelemetryPaused}
          onPauseToggle={() => setTelemetryPaused((p) => !p)}
          headerActions={
            <button
              type="button"
              aria-pressed={telemetryStress}
              onClick={handleToggleTelemetryStress}
              className={[
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-none font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--star-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--star-bg)]",
                telemetryStress
                  ? "border-[color-mix(in_oklab,var(--star-danger)_62%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_16%,transparent)] text-[var(--star-danger)]"
                  : "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text-faint)_6%,transparent)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
              ].join(" ")}
            >
              {telemetryStress ? "退出压力测试" : "压力测试"}
            </button>
          }
          cpu={{
            cores: telemetrySnap.cores,
            modelName: "Orion-X16 · 8P + 8E",
            totalLoad: telemetrySnap.totalLoad,
            systemLoad: telemetrySnap.systemLoad,
            clockGhz: telemetrySnap.clockGhz,
            processCount: telemetrySnap.processCount,
            history: telemetrySnap.cpuHistory,
            systemHistory: telemetrySnap.sysHistory,
          }}
          gpu={telemetrySnap.gpu}
          memory={{
            title: "统一内存光谱分布",
            totalGb: 64,
            activeGb: telemetrySnap.activeGb,
            wiredGb: telemetrySnap.wiredGb,
            compressedGb: telemetrySnap.compressedGb,
            cachedGb: telemetrySnap.cachedGb,
            swapUsedGb: telemetrySnap.swapUsedGb,
            swapTotalGb: 16,
            pressure: telemetrySnap.pressure,
            history: telemetrySnap.memHistory,
          }}
        />
      </div>
    </Plate>
  );
}

const FIG23_SPACE_TOKENS: Array<{ token: StarSpaceToken; label: string }> = [
  { token: "1", label: "4" },
  { token: "2", label: "8" },
  { token: "3", label: "12" },
  { token: "4", label: "16" },
  { token: "6", label: "24" },
  { token: "8", label: "32" },
];

const FIG23_ELEVATIONS: StarElevation[] = [0, 1, 2, 3, 4];

const FIG23_GRID_MODES: Array<{ id: StarGridMode; label: string }> = [
  { id: "wide", label: "wide" },
  { id: "narrow", label: "narrow" },
  { id: "condensed", label: "condensed" },
];

const FIG23_SUBGRID_CARDS = [
  {
    id: "sg-1",
    title: "空间密度令牌",
    tag: "DENSITY",
    desc: "compact / standard / relaxed 统一驱动全局内边距与控件高度。",
    meta: "--star-density",
  },
  {
    id: "sg-2",
    title: "24 栏星轨栅格",
    tag: "SUBGRID",
    desc: "Carbon wide / narrow / condensed 槽宽模式与 CSS Subgrid 等高行对齐，确保异构长短内容卡片的底栏与指标水平齐平。",
    meta: "24-COL · @container",
  },
  {
    id: "sg-3",
    title: "M3 自适应骨架",
    tag: "SCAFFOLD",
    desc: "supporting-pane 在窄屏自动收起至 AirlockDrawer 抽屉。",
    meta: "M3 Canonical",
  },
];

const SATURN_PRESETS = {
  cruise: {
    label: "巡航",
    segments: [
      { id: "compute", label: "算力核心", value: 78, max: 100, unit: "%" },
      { id: "storage", label: "深空存储", value: 62, max: 100, unit: "%" },
      { id: "bandwidth", label: "射电带宽", value: 86, max: 100, unit: "%" },
      { id: "cache", label: "星历缓存", value: 44, max: 100, unit: "%" },
    ],
  },
  peak: {
    label: "峰值",
    segments: [
      { id: "compute", label: "算力核心", value: 95, max: 100, unit: "%" },
      { id: "storage", label: "深空存储", value: 81, max: 100, unit: "%" },
      { id: "bandwidth", label: "射电带宽", value: 92, max: 100, unit: "%" },
      { id: "cache", label: "星历缓存", value: 68, max: 100, unit: "%" },
    ],
  },
  idle: {
    label: "待机",
    segments: [
      { id: "compute", label: "算力核心", value: 24, max: 100, unit: "%" },
      { id: "storage", label: "深空存储", value: 58, max: 100, unit: "%" },
      { id: "bandwidth", label: "射电带宽", value: 19, max: 100, unit: "%" },
      { id: "cache", label: "星历缓存", value: 36, max: 100, unit: "%" },
    ],
  },
} as const;

type SaturnPresetKey = keyof typeof SATURN_PRESETS;

function Fig04SaturnRingPlate() {
  const [preset, setPreset] = useState<SaturnPresetKey>("cruise");
  return (
    <Plate
      fig="04"
      title="土星环配额"
      name="SaturnRingGauge"
      meta="Canvas 2D"
      className="lg:col-span-5"
      stageClassName="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-star-mono text-[10px] tracking-[0.14em] text-[var(--star-text-faint)] uppercase">
          Load Profile
        </span>
        <PhaseSegmented
          size="xs"
          ariaLabel="切换土星配额工况"
          value={preset}
          onValueChange={(next) => setPreset(next as SaturnPresetKey)}
          items={(["cruise", "peak", "idle"] as const).map((key) => ({
            value: key,
            label: SATURN_PRESETS[key].label,
          }))}
        />
      </div>
      <SaturnRingGauge
        size={248}
        showHeader={false}
        segments={[...SATURN_PRESETS[preset].segments]}
      />
    </Plate>
  );
}

function Fig23SpatialFoundationPlate() {
  const { density, setDensity } = useStarDensity();
  const [gridMode, setGridMode] = useState<StarGridMode>("wide");
  const [showGuides, setShowGuides] = useState(true);
  const [scaffoldMode, setScaffoldMode] = useState<"auto" | "expanded" | "compact">("auto");

  return (
    <Plate
      fig="23"
      title="星轨空间基建"
      name="StarGrid · Density · Scaffold"
      meta="P9 · 24-COL"
      className="lg:col-span-12"
      stageClassName="flex min-w-0 flex-col gap-6"
    >
      {/* Density Switcher + Spacing & Elevation Mini-Strip */}
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
              Live Global Density
            </span>
            <span className="font-star-mono text-[11px] text-[var(--star-spark)]">
              {density}
            </span>
          </div>
          <PhaseSegmented
            size="xs"
            fullWidth
            ariaLabel="切换全局界面密度"
            value={density}
            onValueChange={(next) => setDensity(next as StarDensity)}
            className="grid grid-cols-3"
            items={STAR_DENSITIES.map((item) => ({
              value: item.id,
              label: `${item.shortLabel} · ${item.name}`,
            }))}
          />
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          <div className="min-w-0 space-y-2">
            <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
              Spacing (--star-space-*)
            </span>
            <div className="flex flex-wrap items-end gap-2">
              {FIG23_SPACE_TOKENS.map((item) => (
                <div key={item.token} className="flex flex-col items-center gap-1">
                  <div
                    className="h-2.5 rounded-full"
                    style={{
                      width: starSpaceVar(item.token),
                      backgroundColor: "color-mix(in oklab, var(--star-accent) 75%, transparent)",
                    }}
                  />
                  <span className="font-star-mono text-[10px] text-[var(--star-text-faint)]">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 space-y-2">
            <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
              Elevation (0–4)
            </span>
            <div className="grid grid-cols-5 gap-2">
              {FIG23_ELEVATIONS.map((lvl) => (
                <div
                  key={lvl}
                  className="flex h-8 items-center justify-center rounded-[var(--star-radius-sm)] border border-[var(--star-hairline)] font-star-mono text-[11px] text-[var(--star-text-muted)]"
                  style={{
                    backgroundColor: "var(--star-bg-elevated)",
                    boxShadow: starElevationVar(lvl),
                  }}
                >
                  L{lvl}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="star-fading-hairline" />

      {/* Interactive 24-Col StarGrid with Subgrid */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
            StarGrid · 24-Column &amp; Subgrid
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <PhaseSegmented
              size="xs"
              ariaLabel="切换栅格模式"
              value={gridMode}
              onValueChange={(next) => setGridMode(next as StarGridMode)}
              items={FIG23_GRID_MODES.map((m) => ({
                value: m.id,
                label: <span className="font-star-mono text-[11px]">{m.label}</span>,
              }))}
            />
            <button
              type="button"
              aria-pressed={showGuides}
              onClick={() => setShowGuides((v) => !v)}
              className={[
                "cursor-pointer rounded-full border px-2.5 py-1 font-star-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-accent)]",
                showGuides
                  ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)]"
                  : "border-[var(--star-hairline)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
              ].join(" ")}
            >
              辅助线
            </button>
          </div>
        </div>

        <StarGrid mode={gridMode} queryMode="container" showGuides={showGuides} className="min-w-0 p-1">
          {FIG23_SUBGRID_CARDS.map((card) => (
            <StarCol
              key={card.id}
              span={{ xs: 24, md: 12, lg: 8 }}
              rowSpan={3}
              subgrid="rows"
              className="relative z-10 rounded-[var(--star-radius-lg)] border border-[var(--star-panel-border)] p-3.5"
              style={{
                backgroundColor: "color-mix(in oklab, var(--star-bg-elevated) 82%, transparent)",
              }}
            >
              <div className="flex min-w-0 items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-[var(--star-text)]">
                  {card.title}
                </span>
                <StarBadge variant="spark" tone="accent" size="sm" className="shrink-0">
                  {card.tag}
                </StarBadge>
              </div>
              <p className="text-xs leading-relaxed text-[var(--star-text-muted)]">{card.desc}</p>
              <div className="border-t border-[var(--star-hairline)] pt-2 font-star-mono text-[11px] text-[var(--star-text-faint)]">
                {card.meta}
              </div>
            </StarCol>
          ))}
        </StarGrid>
      </div>

      <div aria-hidden="true" className="star-fading-hairline" />

      {/* Compact ObservatoryScaffold supporting-pane demo */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
            ObservatoryScaffold · supporting-pane
          </span>
          <PhaseSegmented
            size="xs"
            ariaLabel="切换骨架视口模式"
            value={scaffoldMode}
            onValueChange={(next) => setScaffoldMode(next as "auto" | "expanded" | "compact")}
            items={(["auto", "expanded", "compact"] as const).map((mode) => ({
              value: mode,
              label: <span className="font-star-mono text-[11px]">{mode}</span>,
            }))}
          />
        </div>

        <ObservatoryScaffold
          pattern="supporting-pane"
          previewMode={scaffoldMode}
          supportingTitle="遥测检查器"
          supportingWidth={240}
          primary={
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--star-text)]">主观测工作区</p>
              <p className="text-xs leading-relaxed text-[var(--star-text-muted)]">
                {scaffoldMode === "compact"
                  ? "已切换为 Compact 模式，辅助检查面板折叠为 AirlockDrawer，点击右上按钮呼出。"
                  : scaffoldMode === "auto"
                    ? "Auto 模式随视口自动切换：宽屏并排展示，窄屏自动折叠辅助检查器至 AirlockDrawer。"
                    : "Expanded 模式下主区与遥测检查器并排布局；切换为 compact 查看 AirlockDrawer 折叠。"}
              </p>
            </div>
          }
          supporting={
            <div className="space-y-1.5">
              <p className="font-star-mono text-[11px] uppercase tracking-[0.12em] text-[var(--star-text-faint)]">
                Inspector
              </p>
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--star-text-muted)]">
                <span>导星残差</span>
                <span className="font-star-mono text-[var(--star-text)]">0.18″</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--star-text-muted)]">
                <span>信噪比</span>
                <span className="font-star-mono text-[var(--star-text)]">32.4 dB</span>
              </div>
            </div>
          }
        />
      </div>
    </Plate>
  );
}

const FIG24_INITIAL_POS: Record<string, { x: number; y: number }> = {
  source: { x: 28, y: 44 },
  output: { x: 28, y: 304 },
  proc1: { x: 338, y: 106 },
  proc2: { x: 604, y: 106 },
  proc3: { x: 338, y: 334 },
  proc4: { x: 604, y: 334 },
  preview: { x: 912, y: 56 },
};

const FIG24_PREVIEW_FRAMES: StarImagePreviewFrame[] = [
  { id: "f1", name: "L_001", metric: "2.04″", status: "rendered", seed: 0 },
  { id: "f2", name: "L_004", metric: "2.16″", status: "rendered", seed: 1 },
  { id: "f3", name: "L_008", metric: "2.28″", status: "raw", seed: 2 },
  { id: "f4", name: "L_011", metric: "2.11″", status: "raw", seed: 3 },
  { id: "f5", name: "L_015", metric: "2.39″", status: "raw", seed: 4 },
  { id: "f6", name: "L_018", metric: "2.19″", status: "raw", seed: 5 },
];

const FIG24_OUTPUT_ENTRIES = [
  { id: "o1", sourcePattern: "M42_L_001..018.fits", targetPath: "M42/2026-12-24/Light/Ha/", count: 18, tone: "info" as const },
  { id: "o2", sourcePattern: "Dark_300s_* / Flat_*", targetPath: "Calibration/Dark_Flat/", count: 30, tone: "info" as const },
  { id: "o3", sourcePattern: "M42_bad_FWHM4.1.fits", targetPath: "_Rejected/FWHM_Over_3.5/", count: 3, tone: "danger" as const },
];

function Fig24StarryNodeGraphPlate() {
  const { notify } = useStarToast();
  const canvasRef = useRef<StarNodeCanvasHandle | null>(null);
  const [positions, setPositions] = useState(FIG24_INITIAL_POS);
  const [selectedId, setSelectedId] = useState<string>("proc1");
  const [selectedFrameId, setSelectedFrameId] = useState<string>("f1");
  const [filterBlur, setFilterBlur] = useState(true);
  const [flowing, setFlowing] = useState(true);
  const [warpKey, setWarpKey] = useState(0);
  const [novas, setNovas] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number; tone: StarNodeTone }>>([]);
  const cosmicIdRef = useRef(0);
  const rippleClockRef = useRef<Record<string, number>>({});
  const [params, setParams] = useState({
    gradient: 80,
    radius: 64,
    sharpen: 70,
    microContrast: 56,
    denoise: 66,
    detail: 82,
    stretch: 2.4,
    saturation: 128,
  });

  const updatePos = (id: string, x: number, y: number) => {
    setPositions((prev) => ({ ...prev, [id]: { x, y } }));
  };

  /** 引力波：参数扰动时从节点中心发出时空涟漪（每节点 450ms 节流） */
  const emitRipple = (nodeKey: string, tone: StarNodeTone) => {
    const now = Date.now();
    if (now - (rippleClockRef.current[nodeKey] ?? 0) < 450) return;
    rippleClockRef.current[nodeKey] = now;
    const pos = positions[nodeKey];
    cosmicIdRef.current += 1;
    const id = cosmicIdRef.current;
    setRipples((prev) => [...prev, { id, x: pos.x + 120, y: pos.y + 96, tone }]);
  };

  const toggleFlow = () => {
    setFlowing((prev) => {
      if (!prev) setWarpKey((k) => k + 1);
      return !prev;
    });
  };

  const previewFilter = useMemo(() => {
    const brightness = (0.74 + params.stretch * 0.12).toFixed(2);
    const contrast = (0.86 + params.microContrast * 0.005).toFixed(2);
    const saturate = (params.saturation / 100).toFixed(2);
    return `brightness(${brightness}) contrast(${contrast}) saturate(${saturate})`;
  }, [params.microContrast, params.saturation, params.stretch]);

  const edges: StarNodeEdgeItem[] = useMemo(
    () => [
      { id: "e-src-p1", sourceAnchor: "source:seq-out", targetAnchor: "proc1:in", tone: "info" as StarNodeTone, active: flowing },
      { id: "e-src-out", sourceAnchor: "source:meta-out", targetAnchor: "output:in-top", tone: "info" as StarNodeTone, kind: "vertical" },
      { id: "e-p1-p2", sourceAnchor: "proc1:out", targetAnchor: "proc2:in", tone: "success" as StarNodeTone, active: flowing },
      {
        id: "e-p2-p3",
        sourceAnchor: "proc2:out",
        targetAnchor: "proc3:in",
        tone: "success" as StarNodeTone,
        active: flowing,
        routeY: positions.proc3.y - 18,
        showMidDot: true,
      },
      { id: "e-p3-p4", sourceAnchor: "proc3:out", targetAnchor: "proc4:in", tone: "success" as StarNodeTone, active: flowing },
      {
        id: "e-p4-prev",
        sourceAnchor: "proc4:out",
        targetAnchor: "preview:preview-in",
        tone: "warning" as StarNodeTone,
        active: flowing,
        showMidDot: true,
      },
      {
        id: "e-prev-horizon",
        sourceAnchor: "preview:reject-out",
        targetAnchor: "horizon:in",
        tone: "danger" as StarNodeTone,
        kind: "vertical",
        dashed: true,
        active: flowing,
      },
    ],
    [flowing, positions],
  );

  const outlineItems: StarNodeOutlineItem[] = useMemo(
    () => [
      { id: "source", title: "图像序列载入", tone: "info", x: positions.source.x, y: positions.source.y },
      { id: "proc1", title: "背景均衡", tone: "success", x: positions.proc1.x, y: positions.proc1.y },
      { id: "proc2", title: "星点锐化", tone: "success", x: positions.proc2.x, y: positions.proc2.y },
      { id: "proc3", title: "智能降噪", tone: "success", x: positions.proc3.x, y: positions.proc3.y },
      { id: "proc4", title: "动态拉伸", tone: "warning", x: positions.proc4.x, y: positions.proc4.y },
      { id: "preview", title: "图片预览", tone: "info", x: positions.preview.x, y: positions.preview.y },
      { id: "output", title: "批处理导出预演", tone: "info", x: positions.output.x, y: positions.output.y },
    ],
    [positions],
  );

  const handleFit = () => {
    canvasRef.current?.fitBounds({ x: 16, y: 30, width: 1240, height: 560 }, 20);
  };

  const handleReset = () => {
    setPositions(FIG24_INITIAL_POS);
    canvasRef.current?.resetView();
  };

  const proc = (id: "proc1" | "proc2" | "proc3" | "proc4") => ({
    nodeId: id,
    x: positions[id].x,
    y: positions[id].y,
    width: 240,
    draggable: true,
    selected: selectedId === id,
    onSelect: () => setSelectedId(id),
    onPositionChange: (nx: number, ny: number) => updatePos(id, nx, ny),
    onSliderChange: (pid: string, val: number) => {
      setParams((p) => ({ ...p, [pid]: val }));
      emitRipple(id, id === "proc4" ? "warning" : "success");
    },
    status: flowing ? ("running" as const) : ("success" as const),
  });

  return (
    <Plate
      id="fig-24-nodes"
      fig="24"
      title="星图暗房 · 图像节点工作流"
      name="StarNodeCanvas · Image Process · Sequence · Preview"
      meta="P11 · Node Suite"
      className="lg:col-span-12"
      stageClassName="flex min-w-0 flex-col gap-3 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] text-[var(--star-text-muted)]">
          工作流即一幅星图：连线是星座、序列是轨道、剔除帧坠入黑洞；拖动参数激起引力波，执行导出点燃超新星，启动彗星流触发曲率跃迁。
        </p>
        <div className="flex items-center gap-2">
          <StarButton
            variant="glass"
            size="sm"
            leftIcon={flowing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={toggleFlow}
          >
            {flowing ? "暂停彗星流" : "启动彗星流"}
          </StarButton>
          <StarButton variant="glass" size="sm" leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />} onClick={handleReset}>
            重置布局
          </StarButton>
        </div>
      </div>

      <StarNodeCanvas
        ref={canvasRef}
        appearance="observatory"
        height={540}
        defaultViewport={{ x: 14, y: 4, scale: 0.88 }}
        onFit={handleFit}
        showZoomControls={false}
        meteors
        starship
        threeBody
        warpKey={warpKey}
        hudTopLeft={
          <StarNodeHudPill tone="warning" dot>
            M42 · 猎户座大星云 · 宇宙倒计时 <StarDarkForestCountdown />
          </StarNodeHudPill>
        }
        hudTopRight={<StarNodeZoomControls onFit={handleFit} />}
        outlineItems={outlineItems}
        onSelectOutlineItem={(id) => setSelectedId(id)}
        edges={<StarNodeEdgeLayer edges={edges} />}
      >
        <StarImageSequenceNode
          loopTag="FOR-EACH"
          title="M42 图像序列 · 批处理轨道"
          frameCounter="05 / 18 帧"
          frameIndex={5}
          frameTotal={18}
          modeLabel="全量 18 帧"
          running={flowing}
          x={314}
          y={40}
          width={556}
          height={510}
        />

        {ripples.map((r) => (
          <StarSpacetimeRipple
            key={r.id}
            x={r.x}
            y={r.y}
            tone={r.tone}
            onDone={() => setRipples((prev) => prev.filter((item) => item.id !== r.id))}
          />
        ))}

        <StarCosmicBlackHole
          nodeId="horizon"
          x={positions.preview.x + 165}
          y={positions.preview.y + 424}
          size={168}
          label="事件视界 · 剔除帧"
          swallowed={3}
        />

        <StarImageSourceNode
          nodeId="source"
          title="图像序列载入"
          folderName="2026-12-24_M42"
          folderPath="/Volumes/AstroArchive"
          buckets={[
            { label: "Light", count: 18, tone: "info" },
            { label: "Dark", count: 10, tone: "accent" },
            { label: "Flat", count: 20, tone: "nebula" },
          ]}
          summaryLeft="412 FITS · 4.92 GB"
          summaryRight="FWHM 2.21″"
          filterLabel="自动过滤 FWHM > 3.5″"
          filterEnabled={filterBlur}
          onFilterChange={setFilterBlur}
          x={positions.source.x}
          y={positions.source.y}
          width={248}
          draggable
          selected={selectedId === "source"}
          onSelect={() => setSelectedId("source")}
          onPositionChange={(nx, ny) => updatePos("source", nx, ny)}
        />

        <StarImageBatchOutputNode
          nodeId="output"
          title="深空归档 · Dry-Run"
          badge="Plugin"
          subtitleLeft="目录树路径 Diff (0 冲突)"
          statusText="就绪"
          entries={FIG24_OUTPUT_ENTRIES}
          x={positions.output.x}
          y={positions.output.y}
          width={248}
          draggable
          selected={selectedId === "output"}
          onSelect={() => setSelectedId("output")}
          onPositionChange={(nx, ny) => updatePos("output", nx, ny)}
          onSecondaryAction={() => notify({ title: "路径预演通过", description: "48 帧目标路径无命名冲突。", tone: "info" })}
          onPrimaryAction={() => {
            cosmicIdRef.current += 1;
            const id = cosmicIdRef.current;
            setNovas((prev) => [...prev, { id, x: positions.output.x + 124, y: positions.output.y + 214 }]);
            notify({ title: "超新星归档", description: "48 帧已按序列目录写入 16-bit 成片。", tone: "success" });
          }}
          onUndoAction={() => notify({ title: "已撤销上次归档计划", tone: "warning" })}
        />

        <StarImageProcessNode
          {...proc("proc1")}
          title="背景均衡 · GXT"
          engine="CoreML"
          sliders={[
            { id: "gradient", label: "梯度消除强度", value: params.gradient, min: 0, max: 100, unit: "%" },
            { id: "radius", label: "背景采样半径", value: params.radius, min: 16, max: 128, step: 2, unit: "px" },
          ]}
          progressLabel="瓦片 64/64"
          durationLabel="312 ms"
        />
        <StarImageProcessNode
          {...proc("proc2")}
          title="星点锐化 · BXT"
          engine="CoreML"
          sliders={[
            { id: "sharpen", label: "PSF 星点锐化", value: params.sharpen, min: 0, max: 100, unit: "%" },
            { id: "microContrast", label: "星云微反差", value: params.microContrast, min: 0, max: 100, unit: "%" },
          ]}
          progressLabel="瓦片 64/64"
          durationLabel="486 ms"
        />
        <StarImageProcessNode
          {...proc("proc3")}
          title="智能降噪 · NXT"
          engine="CoreML"
          sliders={[
            { id: "denoise", label: "AI 降噪强度", value: params.denoise, min: 0, max: 100, unit: "%" },
            { id: "detail", label: "微细节保留", value: params.detail, min: 0, max: 100, unit: "%" },
          ]}
          progressLabel="瓦片 64/64"
          durationLabel="394 ms"
        />
        <StarImageProcessNode
          {...proc("proc4")}
          tone="warning"
          title="动态拉伸"
          engine="Rust 32F"
          sliders={[
            { id: "stretch", label: "拉伸系数 D", value: params.stretch, min: 0.5, max: 4.0, step: 0.1 },
            { id: "saturation", label: "色彩饱和度", value: params.saturation, min: 50, max: 180, step: 2, unit: "%" },
          ]}
          progressLabel="瓦片 64/64"
          durationLabel="142 ms"
        />

        <StarImagePreviewNode
          nodeId="preview"
          title="图片预览"
          badge="Live 3×2"
          frames={FIG24_PREVIEW_FRAMES}
          columns={3}
          selectedFrameId={selectedFrameId}
          onSelectFrame={setSelectedFrameId}
          previewFilter={previewFilter}
          footerSummary="已渲染 2/6 · 双击缩略图聚焦"
          ports={[
            { id: "preview-in", side: "left", label: "预览输入", offsetPercent: 50, tone: "warning" },
            { id: "reject-out", side: "bottom", label: "剔除帧输出", offsetPercent: 50, tone: "danger" },
          ]}
          onFocusFrame={(fid) => {
            const target = FIG24_PREVIEW_FRAMES.find((f) => f.id === fid);
            notify({
              title: `暗房聚焦 · ${target?.name ?? fid}`,
              description: `拉伸 D=${params.stretch.toFixed(1)} · 饱和度 ${params.saturation}%`,
              tone: "info",
            });
          }}
          x={positions.preview.x}
          y={positions.preview.y}
          width={330}
          draggable
          selected={selectedId === "preview"}
          onSelect={() => setSelectedId("preview")}
          onPositionChange={(nx, ny) => updatePos("preview", nx, ny)}
        />

        {novas.map((n) => (
          <StarSupernova
            key={n.id}
            x={n.x}
            y={n.y}
            onDone={() => setNovas((prev) => prev.filter((item) => item.id !== n.id))}
          />
        ))}
      </StarNodeCanvas>
    </Plate>
  );
}

export function BentoShowcase() {
  const { theme, setTheme } = useStarTheme();
  const { motionLevel } = useStarMotion();
  const { notify } = useStarToast();
  const [step, setStep] = useState(2);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [warping, setWarping] = useState(false);
  const [warpTarget, setWarpTarget] = useState<StarThemeMeta | null>(null);
  const [loaderMode, setLoaderMode] = useState<OrbitLoaderVariant>("planetary");
  const [deepScan, setDeepScan] = useState(true);
  const [dockActive, setDockActive] = useState("orbit");
  const [orbStatus, setOrbStatus] = useState<SolarOrbStatus>("listening");
  const [lunarPhase, setLunarPhase] = useState(36);
  const [dialDeg, setDialDeg] = useState(279);
  const [redshift, setRedshift] = useState(0.02);
  const [eclipsing, setEclipsing] = useState(false);
  const [eclipseTarget, setEclipseTarget] = useState<StarThemeMeta | null>(null);
  const [missionTarget, setMissionTarget] = useState("M42");
  const [missionDate, setMissionDate] = useState<Date | null>(() => new Date(2026, 11, 24));
  const [aiPhase, setAiPhase] = useState<"idle" | "thinking" | "streaming" | "done">("done");
  const [aiReply, setAiReply] = useState(
    "已锁定猎户座大星云 M42。当前视宁度 0.88″，推荐采用 Ha/OIII 双窄带 300s 帧序列采集。",
  );
  const [aiNonce, setAiNonce] = useState(0);
  const [deckNode, setDeckNode] = useState<GeodesicNode | null>(null);
  const [deckPulse, setDeckPulse] = useState(true);
  const [deckCallsign, setDeckCallsign] = useState("SOL-HUB");
  const [collabInbox, setCollabInbox] = useState<DeepSpaceNotification[]>(COLLAB_NOTIFICATIONS);
  const [collabDrawerReveal, setCollabDrawerReveal] = useState<AirlockDrawerReveal>("rift");
  const [collabNote, setCollabNote] = useState("已通知 @linxingyao 锁定 #M42 夜间窗口，请保持导星监控。");
  const [collabCards, setCollabCards] = useState<MissionKanbanCard[]>(COLLAB_KANBAN_CARDS);
  const [collabChartMode, setCollabChartMode] = useState<"line" | "radar" | "histogram">("line");
  const [opticsMag, setOpticsMag] = useState(4.5);
  const [opticsEclipseOn, setOpticsEclipseOn] = useState(true);
  const [opticsPasscode, setOpticsPasscode] = useState("202");
  const [opticsFleetKeys, setOpticsFleetKeys] = useState<string[]>(["jwst", "hst"]);
  const [opticsDate, setOpticsDate] = useState<Date | null>(() => new Date(2026, 11, 21));
  const [arrayResultStatus, setArrayResultStatus] = useState<ArrayResultKey>("500");
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia("(min-width: 768px)").matches,
  );
  const aiTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const beamBoxRef = useRef<HTMLDivElement | null>(null);
  const beamFromRef = useRef<HTMLDivElement | null>(null);
  const beamToRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    };
  }, []);

  const handleAiPrompt = (text: string) => {
    if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    const cleaned = text.trim() || "M42 观测窗口";
    setAiPhase("thinking");
    aiTimerRef.current = window.setTimeout(() => {
      setAiReply(
        `收到指令「${cleaned}」。已完成星历校对与大气色散补偿，建议于 21:35 切入自动导星模式并同步 FITS 归档队列。`,
      );
      setAiNonce((n) => n + 1);
      setAiPhase("streaming");
    }, motionLevel === "reduced" ? 0 : 950);
  };

  const handleAiStop = () => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setAiPhase("done");
  };

  const aiOrbStatus: SolarOrbStatus =
    aiPhase === "thinking" ? "thinking" : aiPhase === "streaming" ? "speaking" : "listening";
  const thoughtStatus: ThoughtNebulaStatus =
    aiPhase === "thinking" ? "thinking" : "done";

  const currentIdx = STAR_THEMES.findIndex((t) => t.id === theme);
  const nextTheme = STAR_THEMES[(currentIdx + 1) % STAR_THEMES.length];

  const triggerEclipseSwitch = () => {
    setEclipseTarget(nextTheme);
    setEclipsing(true);
  };

  const triggerWarp = () => {
    setWarpTarget(nextTheme);
    setDialogOpen(false);
    setStep(LAUNCH_STEPS.length - 1);
    setWarping(true);
  };

  const missionMapPane = (
    <StarContextMenu
      ariaLabel="测地线航图上下文菜单"
      showTriggerButton
      triggerLabel="航图操作"
      items={[
        {
          type: "item",
          id: "ctx-sol",
          label: "定位母港 Sol",
          onSelect: () => {
            setDeckNode(null);
            setDeckCallsign("SOL-HUB");
          },
        },
        {
          type: "checkbox",
          id: "ctx-pulse",
          label: "启用脉冲航线",
          checked: deckPulse,
          onCheckedChange: setDeckPulse,
        },
      ]}
      className="h-full"
    >
      <div className="flex h-full min-w-0 flex-col overflow-hidden">
        <div className="flex h-11 shrink-0 items-center justify-between px-1 pr-12">
          <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
            Sector Map · 右键或点右上操作
          </span>
        </div>
        <div aria-hidden="true" className="star-fading-hairline" />
        <div className="min-w-0 flex-1 pt-2">
          <GeodesicMap
            animated={deckPulse}
            selectedNodeId={deckNode?.id}
            onSelectNode={(node) => {
              setDeckNode(node);
              setDeckCallsign(node.name.toUpperCase());
            }}
          />
        </div>
      </div>
    </StarContextMenu>
  );

  const missionReadoutPane = (
    <div className="flex h-full min-w-0 flex-col justify-between gap-4 p-4 sm:p-5">
      <div className="space-y-2">
        <p className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
          Active Beacon Readout
        </p>
        <p className="font-star-display text-2xl text-[var(--star-text)]">
          {deckNode ? deckNode.name : "Sol"}
        </p>
        <p className="text-sm leading-relaxed text-[var(--star-text-muted)]">
          {deckNode?.description ??
            "太阳系母港中继枢纽。点击航标节点、右键呼出菜单，或在桌面端拖拽中线自由调整工作台比例。"}
        </p>
      </div>
      <div className="space-y-3">
        <div aria-hidden="true" className="star-fading-hairline" />
        <div className="flex flex-wrap items-center gap-2">
          <StarBadge variant="coordinate" tone="accent">
            {deckNode?.sector ?? "CORE-01"}
          </StarBadge>
          <StarBadge variant="pulsar" tone={deckPulse ? "emerald" : "neutral"}>
            {deckPulse ? "链路脉冲运行中" : "脉冲已静默"}
          </StarBadge>
        </div>
      </div>
    </div>
  );

  return (
    <section id="scenes" className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
      <SectionHeading
        index="01"
        eyebrow="Specimens"
        title="标本陈列"
        description="组件不是孤立的按钮，而是同一片夜空里的天体。下面每一件都在真实场景中运行，共享同一套星域令牌与动效节律。"
        aside={
          <span className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
            24 件陈列 · {COMPONENT_REGISTRY.length} 件馆藏
          </span>
        }
      />

      {/* Chapter I — Phenomena */}
      <ChapterRule numeral="I" title="奇观" en="Phenomena" />
      <div className="grid grid-cols-1 gap-x-6 gap-y-14 lg:grid-cols-12">
        <Plate
          fig="01"
          title="史瓦西透镜"
          name="BlackHoleDropzone"
          meta="WebGL2 · Geodesic"
          className="lg:col-span-7"
          stageClassName="p-0 sm:p-0"
        >
          <BlackHoleDropzone
            className="min-h-[420px] rounded-none border-0"
            onConsume={(label) =>
              notify({
                title: "星际投递已被吞噬",
                description: `事件视界已归档：${label}`,
                tone: "success",
              })
            }
          />
        </Plate>

        <Plate
          fig="02"
          title="日冕与月相"
          name="SolarOrb · LunarSlider"
          meta="WebGL2 · Range"
          className="lg:col-span-5"
          stageClassName="flex flex-col justify-between gap-8"
        >
          <div className="flex flex-col items-center gap-5 pt-2">
            <SolarOrb status={orbStatus} size={160} />
            <OrbitTabs
              ariaLabel="切换能量球状态"
              value={orbStatus}
              onChange={(id) => setOrbStatus(id as SolarOrbStatus)}
              items={[
                { id: "idle", label: "静默" },
                { id: "listening", label: "倾听" },
                { id: "thinking", label: "思考" },
                { id: "speaking", label: "播报" },
              ]}
            />
          </div>
          <div className="border-t border-[var(--star-hairline)] pt-5">
            <LunarSlider value={lunarPhase} onChange={setLunarPhase} size="sm" label="夜空月相调光" />
          </div>
        </Plate>

        <Fig03BinaryTransferPlate />

        <Fig04SaturnRingPlate />

        <Plate
          fig="05"
          title="时空曲率与吸收谱"
          name="SpacetimeGrid · SpectralBar"
          meta="Canvas 2D · <progress>"
          className="lg:col-span-7"
          stageClassName="p-0 sm:p-0"
        >
          <SpacetimeGrid
            variant="cartesian"
            massStrength={1.05}
            waveAmplitude={1.1}
            className="flex min-h-[340px] flex-col justify-between gap-6 rounded-none border-0 p-6 sm:p-7"
          >
            <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
              移动指针压弯时空 · 点击释放引力波
            </p>
            <div className="space-y-4 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_80%,transparent)] p-4 backdrop-blur-sm">
              <SpectralBar value={78} redshift={redshift} label="G2V 太阳型连续光谱" />
              <label className="flex flex-col gap-1.5 text-[13px]">
                <div className="flex items-center justify-between text-[var(--star-text-muted)]">
                  <span>多普勒红移 / 蓝移偏移量 (z)</span>
                  <span className="font-star-mono text-[var(--star-text)]">
                    {redshift >= 0 ? `+${redshift.toFixed(2)}` : redshift.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.1}
                  max={0.1}
                  step={0.01}
                  value={redshift}
                  onChange={(e) => setRedshift(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-[var(--star-accent)]"
                />
              </label>
            </div>
          </SpacetimeGrid>
        </Plate>

        <Plate
          fig="06"
          title="日全食"
          name="EclipseCorona"
          meta="SVG · Canvas 2D"
          className="lg:col-span-5"
          stageClassName="flex flex-col justify-between gap-6"
        >
          <div className="flex flex-wrap items-center justify-around gap-3 py-4">
            <EclipseAvatar size="sm" initials="M31" status="partial" label="偏食态" flareAngle={-130} />
            <EclipseAvatar size="md" initials="SUN" status="totality" label="钻石环" flareAngle={-42} />
            <EclipseAvatar size="sm" initials="COR" status="corona" label="日冕态" flareAngle={60} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--star-hairline)] pt-4">
            <span className="text-[13px] text-[var(--star-text-muted)]">
              目标星域：{nextTheme.zhName}
            </span>
            <StarButton
              variant="glass"
              size="sm"
              leftIcon={<Sun className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={triggerEclipseSwitch}
            >
              触发全食切换
            </StarButton>
          </div>
        </Plate>
      </div>

      {/* Chapter II — Instruments */}
      <ChapterRule numeral="II" title="仪器" en="Instruments" />
      <div className="grid grid-cols-1 gap-x-6 gap-y-14 lg:grid-cols-12">
        <Plate
          fig="07"
          title="天球仪"
          name="CelestialGlobe"
          meta="Canvas 2D · 3D"
          className="lg:col-span-5"
        >
          <CelestialGlobe
            size={268}
            showHeader={false}
            onSelectMarker={(m) =>
              notify({
                title: `已定位 · ${m.zhName ?? m.name}`,
                description: `${m.constellation ?? "深空星域"} · RA ${m.raHours.toFixed(1)}h · Dec ${m.decDeg >= 0 ? "+" : ""}${m.decDeg.toFixed(1)}°`,
                tone: "info",
              })
            }
          />
        </Plate>

        <Plate
          fig="08"
          title="机械星象仪"
          name="OrrerySchedule"
          meta="SVG · Kepler"
          className="lg:col-span-7"
          stageClassName="flex flex-col justify-center"
        >
          <OrrerySchedule
            showHeader={false}
            onSelectTask={(task) =>
              notify({
                title: `星象任务 · ${task.name}`,
                description: `${task.cadence}${task.nextRun ? ` · 下次执行：${task.nextRun}` : ""}`,
                tone: "success",
              })
            }
          />
        </Plate>

        <Plate
          fig="09"
          title="黄道星盘"
          name="AstrolabeDial"
          meta="SVG · Slider"
          className="lg:col-span-4"
          stageClassName="flex items-center justify-center py-10"
        >
          <AstrolabeDial value={dialDeg} onChange={setDialDeg} step={1} size={188} />
        </Plate>

        <Plate
          fig="10"
          title="CP 1919"
          name="PulsarChart"
          meta="SVG · Ridge"
          className="lg:col-span-8"
        >
          <PulsarChart rows={11} animated label="CP1919 脉冲星射电叠峰监测" />
        </Plate>
      </div>

      {/* Chapter III — Primitives */}
      <ChapterRule numeral="III" title="原语" en="Primitives" />
      <div className="grid grid-cols-1 gap-x-6 gap-y-14 lg:grid-cols-12">
        <Plate
          fig="11"
          title="任务序列"
          name="ConstellationStepper"
          meta="SVG · <dialog>"
          className="lg:col-span-8"
          stageClassName="flex flex-col gap-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
              Constellation Route · Cygnus-04
            </span>
            <StarBadge variant="pulsar" tone="emerald">
              航道就绪
            </StarBadge>
          </div>
          <ConstellationStepper
            steps={LAUNCH_STEPS}
            currentStep={step}
            onStepChange={setStep}
            layout="constellation"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--star-hairline)] pt-5">
            <p className="font-star-mono text-[13px] text-[var(--star-text-muted)]">
              步骤 {step + 1} / {LAUNCH_STEPS.length} · {LAUNCH_STEPS[step]?.title}
            </p>
            <div className="flex items-center gap-2.5">
              <StarButton
                variant="glass"
                size="sm"
                onClick={() => setStep((s) => (s + 1) % LAUNCH_STEPS.length)}
              >
                推进节点
              </StarButton>
              <StarButton variant="orbit" size="sm" onClick={() => setDialogOpen(true)}>
                打开星门确认
              </StarButton>
            </div>
          </div>
        </Plate>

        <Plate
          fig="12"
          title="遥测与载入"
          name="TelemetryCard"
          meta="DOM · SVG"
          className="lg:col-span-4"
          bare
          stageClassName="flex flex-col gap-4"
        >
          <TelemetryCard
            label="深空射电信号信噪比"
            value="98.4"
            unit="dB"
            trend="+4.2%"
            trendDirection="up"
            coordinates="RA 18h 36m · Dec +38° 47'"
          />
          <StarCard padding="md" className="flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-[14px] font-medium text-[var(--star-text)]">轨道同步状态</p>
                <p className="text-[12px] text-[var(--star-text-muted)]">切换三种星象加载器</p>
              </div>
              <OrbitLoader
                variant={loaderMode}
                size="md"
                label={`当前加载模式 ${loaderMode}`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--star-hairline)] pt-4">
              <OrbitTabs
                ariaLabel="切换加载器星象"
                value={loaderMode}
                onChange={(id) => setLoaderMode(id as OrbitLoaderVariant)}
                items={[
                  { id: "planetary", label: "行星" },
                  { id: "pulsar", label: "脉冲" },
                  { id: "constellation", label: "星座" },
                ]}
              />
              <EclipseSwitch
                checked={deepScan}
                onChange={setDeepScan}
                label="深场巡天"
              />
            </div>
          </StarCard>
        </Plate>

        <Plate
          fig="13"
          title="星表检索"
          name="OrbitTabs · StarInput"
          meta="DOM"
          className="lg:col-span-7"
        >
          <OrbitTabs
            ariaLabel="星表视图切换"
            items={[
              {
                id: "search",
                label: "天体检索",
                content: (
                  <div className="grid gap-4 pt-2 sm:grid-cols-2">
                    <StarInput
                      label="梅西耶编号或星座"
                      placeholder="例如 M42 猎户座大星云"
                      leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                      helperText="输入时自动展开底部星轨光带"
                    />
                    <div className="flex flex-col justify-end gap-2.5">
                      <StarTooltip
                        side="top"
                        content="按 Esc 可立即收起此气泡；指针移入气泡本身不会消失。"
                      >
                        <StarButton variant="glass" className="w-full">
                          悬停查看无障碍说明
                        </StarButton>
                      </StarTooltip>
                      <p className="text-[12px] text-[var(--star-text-faint)]">
                        符合 WCAG 1.4.13 悬停提示规范
                      </p>
                    </div>
                  </div>
                ),
              },
              {
                id: "catalog",
                label: "坐标档案",
                content: (
                  <div className="divide-y divide-[var(--star-hairline)] pt-2">
                    {[
                      { name: "织女星 Vega", coord: "RA 18h 36m · Dec +38° 47'", status: "观测清晰" },
                      { name: "天狼星 Sirius", coord: "RA 06h 45m · Dec -16° 42'", status: "极亮星等" },
                      { name: "仙女座星系 M31", coord: "RA 00h 42m · Dec +41° 16'", status: "深空曝光" },
                    ].map((row) => (
                      <div
                        key={row.name}
                        className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                      >
                        <span className="font-medium text-[var(--star-text)]">{row.name}</span>
                        <span className="font-star-mono text-[13px] text-[var(--star-text-muted)]">
                          {row.coord}
                        </span>
                        <span className="text-[13px] text-[var(--star-accent)]">{row.status}</span>
                      </div>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </Plate>

        <Plate
          fig="14"
          title="磁吸浮动栏"
          name="CelestialDock"
          meta="Motion"
          className="lg:col-span-5"
          stageClassName="flex flex-col items-center justify-center gap-6 pt-20 pb-10"
        >
          <CelestialDock
            items={[
              { id: "compass", label: "星图导航", icon: <Compass className="h-5 w-5" />, active: dockActive === "compass", onClick: () => setDockActive("compass") },
              { id: "orbit", label: "轨道视图", icon: <Orbit className="h-5 w-5" />, active: dockActive === "orbit", onClick: () => setDockActive("orbit") },
              { id: "scope", label: "望远镜", icon: <Telescope className="h-5 w-5" />, active: dockActive === "scope", onClick: () => setDockActive("scope") },
              { id: "radio", label: "脉冲波段", icon: <Radio className="h-5 w-5" />, active: dockActive === "radio", onClick: () => setDockActive("radio") },
              { id: "spark", label: "星尘收藏", icon: <Sparkles className="h-5 w-5" />, active: dockActive === "spark", onClick: () => setDockActive("spark") },
            ]}
          />
          <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
            当前节点 · <span className="text-[var(--star-text)]">{dockActive}</span>
          </p>
        </Plate>
      </div>

      {/* Chapter IV — Mission Console */}
      <ChapterRule numeral="IV" title="控制台" en="Mission Console" />
      <div className="grid grid-cols-1 gap-x-6 gap-y-14 lg:grid-cols-12">
        <Plate
          fig="15"
          title="深空任务表单与星表控制台"
          name="StarForm · OrbitSelect · EphemerisPicker · CatalogTable · BeaconAlert"
          meta="P0 · Composite"
          className="lg:col-span-12"
          stageClassName="flex flex-col gap-6"
        >
          <BeaconAlert
            tone="info"
            variant="bordered"
            title="深空观测窗口已就绪"
            description="选择目标天体与过中天日期后即可将任务排入梅西耶星表队列，所有控件共享四套星域令牌。"
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <StarForm
              className="lg:col-span-4"
              onValidSubmit={() =>
                notify({
                  title: "观测任务已排程",
                  description: `目标 ${missionTarget} · ${missionDate ? missionDate.toLocaleDateString("zh-CN") : "待定"}`,
                  tone: "success",
                })
              }
            >
              <StarField label="目标天体" description="从梅西耶核心目录筛选" required>
                <OrbitSelect
                  value={missionTarget}
                  onValueChange={setMissionTarget}
                  options={MESSIER_CATALOG.slice(0, 6).map((obj) => ({
                    value: obj.id,
                    label: `${obj.id} ${obj.name}`,
                    description: obj.constellation,
                  }))}
                />
              </StarField>
              <StarField label="过中天日期" description="内置 J2000 朔望月相微标">
                <EphemerisPicker
                  mode="single"
                  value={missionDate}
                  onValueChange={setMissionDate}
                  showLunarPhase
                  clearable
                />
              </StarField>
              <StarButton type="submit" variant="nebula" fullWidth>
                加入观测排程
              </StarButton>
            </StarForm>

            <div className="min-w-0 lg:col-span-8">
              <CatalogTable
                caption="梅西耶深空任务星表"
                captionHidden
                data={MESSIER_CATALOG}
                columns={MESSIER_COLUMNS}
                rowKey={(row) => row.id}
                selectable
                searchable
                dense
                pagination={{ pageSize: 5, showTotal: true }}
              />
            </div>
          </div>
        </Plate>
      </div>

      {/* Chapter V — AI & Kinetic */}
      <ChapterRule numeral="V" title="星核与动效" en="AI & Kinetic" />
      <div className="grid grid-cols-1 gap-x-6 gap-y-14 lg:grid-cols-12">
        <Plate
          fig="16"
          title="AI 星核对话台"
          name="SolarOrb · MissionPromptBox"
          meta="P1 · AI Suite"
          className="lg:col-span-7"
          stageClassName="flex flex-col gap-5"
        >
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5">
            <SolarOrb status={aiOrbStatus} size={96} interactive={false} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                  Polaris Core · {aiOrbStatus}
                </span>
                <StarBadge variant="pulsar" tone={aiPhase === "thinking" ? "amber" : aiPhase === "streaming" ? "accent" : "emerald"}>
                  {aiPhase === "thinking" ? "推理中" : aiPhase === "streaming" ? "流式播报" : "就绪"}
                </StarBadge>
              </div>
              <PulsarWaveform status={aiOrbStatus} variant="mirror" bars={26} height={42} />
            </div>
          </div>

          <div aria-hidden="true" className="star-fading-hairline" />

          <ThoughtNebula
            status={thoughtStatus}
            autoCollapseOnDone
            durationMs={thoughtStatus === "done" ? 950 : undefined}
            title={thoughtStatus === "done" ? "已完成轨道推演" : "正在解析观测指令…"}
            steps={[
              { id: "c1", label: "读取 J2000 历元与地平坐标", status: "done", durationMs: 210 },
              {
                id: "c2",
                label: "核算大气视宁度与信噪比窗口",
                status: thoughtStatus === "thinking" ? "thinking" : "done",
              },
            ]}
          />

          <div className="border-l border-[var(--star-hairline-strong)] py-1 pl-4 text-[13.5px] leading-relaxed text-[var(--star-text)]">
            <StreamingTransmitter
              key={aiNonce}
              text={aiReply}
              streaming={aiPhase === "streaming"}
              speedMs={18}
              chunkSize={2}
              onComplete={() => setAiPhase("done")}
            />
          </div>

          <MissionPromptBox
            streaming={aiPhase === "thinking" || aiPhase === "streaming"}
            allowAttachments={false}
            placeholder="输入天文目标或指令（如 M31 曝光建议），按 Enter 触发推理…"
            onStop={handleAiStop}
            onSubmit={(payload) => handleAiPrompt(payload.text)}
          />
        </Plate>

        <Plate
          fig="17"
          title="星图微交互实验室"
          name="EclipseCompare"
          meta="P1 · Kinetic"
          className="lg:col-span-5"
          stageClassName="flex flex-col justify-between gap-5"
        >
          <div className="text-center">
            <TelemetryCipher
              text="KINETIC LAB · VECTOR LOCKED"
              trigger="hover"
              className="font-star-mono text-sm tracking-[0.16em] text-[var(--star-spark)]"
            />
          </div>

          <EclipseCompare
            before={
              <svg viewBox="0 0 360 180" className="h-full w-full bg-[#05070e]" aria-hidden="true">
                <defs>
                  <radialGradient id="bento-opt" cx="50%" cy="50%" r="48%">
                    <stop offset="0%" stopColor="#9ec5ff" stopOpacity="0.65" />
                    <stop offset="50%" stopColor="#4f6ef7" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#05070e" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="360" height="180" fill="#05070e" />
                <ellipse cx="180" cy="90" rx="125" ry="62" fill="url(#bento-opt)" />
                <circle cx="88" cy="46" r="1.4" fill="#dbe7ff" />
                <circle cx="272" cy="134" r="1.6" fill="#fff2cf" />
                <circle cx="180" cy="90" r="3" fill="#ffffff" />
              </svg>
            }
            after={
              <svg viewBox="0 0 360 180" className="h-full w-full bg-[#09060f]" aria-hidden="true">
                <defs>
                  <radialGradient id="bento-ir" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffe8a3" stopOpacity="0.82" />
                    <stop offset="42%" stopColor="#f97316" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#09060f" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="360" height="180" fill="#09060f" />
                <ellipse cx="180" cy="90" rx="140" ry="74" fill="url(#bento-ir)" />
                <circle cx="132" cy="76" r="2.1" fill="#fef08a" />
                <circle cx="222" cy="108" r="2.3" fill="#fed7aa" />
                <circle cx="180" cy="90" r="4" fill="#fff7ed" />
              </svg>
            }
            beforeLabel="光学波段"
            afterLabel="红外波段"
            className="h-44 w-full"
          />

          <div
            ref={beamBoxRef}
            className="relative flex items-center justify-between px-4 py-5"
          >
            <div
              ref={beamFromRef}
              className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] text-[var(--star-accent)]"
            >
              <Satellite className="h-4 w-4" aria-hidden="true" />
            </div>
            <div
              ref={beamToRef}
              className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] text-[var(--star-spark)]"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
            </div>
            <LaserTransitBeam
              containerRef={beamBoxRef}
              fromRef={beamFromRef}
              toRef={beamToRef}
              curvature={26}
            />
          </div>

          <div className="flex flex-col gap-4">
            <div aria-hidden="true" className="star-fading-hairline" />
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] text-[var(--star-text-muted)]">
                按住按钮 1.2s 触发模拟点火
              </span>
              <IgnitionHoldButton
                holdDurationMs={1200}
                onIgnite={() =>
                  notify({
                    title: "矢量引擎点火成功",
                    description: "轨道微调脉冲已执行完毕。",
                    tone: "success",
                  })
                }
              >
                长按点火
              </IgnitionHoldButton>
            </div>
          </div>
        </Plate>

        <Plate
          fig="18"
          title="深空测控工作台"
          name="StarToolbar · OrbitalSplitter · GeodesicMap · SplitFlapBoard"
          meta="P2 · Mission Desk"
          className="lg:col-span-12"
          stageClassName="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StarToolbar ariaLabel="深空测控工具栏">
              <StarToolbarGroup ariaLabel="测控开关">
                <StarToolbarItem
                  label="光弧脉冲"
                  icon={<Radio className="h-3.5 w-3.5" aria-hidden="true" />}
                  pressed={deckPulse}
                  onPressedChange={setDeckPulse}
                  announcement={deckPulse ? "已关闭航线脉冲" : "已开启航线脉冲"}
                />
                <StarToolbarItem
                  label="重置中枢"
                  icon={<Compass className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => {
                    setDeckNode(null);
                    setDeckCallsign("SOL-HUB");
                    notify({ title: "测控焦点已回到太阳系母港", tone: "info" });
                  }}
                />
              </StarToolbarGroup>
            </StarToolbar>

            <SplitFlapBoard
              value={deckNode ? deckNode.name.toUpperCase() : deckCallsign}
              length={9}
              size="sm"
              label={`当前锁定航标：${deckNode ? deckNode.name : deckCallsign}`}
            />
          </div>

          {isDesktop ? (
            <OrbitalSplitter
              defaultSize={62}
              minSize={38}
              maxSize={78}
              ariaLabel="调节星域地图与遥测面板比例"
              className="min-h-[300px]"
              first={missionMapPane}
              second={missionReadoutPane}
            />
          ) : (
            <div className="flex flex-col gap-4">
              {missionMapPane}
              <div aria-hidden="true" className="star-fading-hairline" />
              {missionReadoutPane}
            </div>
          )}
        </Plate>

        <Plate
          fig="19"
          title="深空协同与遥测分析舱"
          name="DeepSpaceInbox · OrbitalMention · MissionKanban · StarCharts"
          meta="P3 · Collaboration"
          className="lg:col-span-12"
          stageClassName="flex min-w-0 flex-col gap-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <DeepSpaceInbox
                notifications={collabInbox}
                onNotificationsChange={setCollabInbox}
                mode="drawer"
                drawerReveal={collabDrawerReveal}
                onAction={(item) =>
                  notify({
                    title: `已处理通知 · ${item.title}`,
                    tone: "info",
                  })
                }
                trigger={
                  <StarButton variant="orbit" size="sm" leftIcon={<Radio className="h-3.5 w-3.5" aria-hidden="true" />}>
                    值班收件箱
                  </StarButton>
                }
              />
              <PhaseSegmented
                size="xs"
                ariaLabel="抽屉弹出模式"
                value={collabDrawerReveal}
                onValueChange={(v) => setCollabDrawerReveal(v as AirlockDrawerReveal)}
                items={[
                  { value: "rift", label: "裂缝", title: "星门裂缝展开 (rift)" },
                  { value: "photon", label: "光点", title: "光点跃迁展开 (photon)" },
                  { value: "eclipse", label: "星蚀", title: "引力透镜星蚀 (eclipse)" },
                  { value: "hologram", label: "凝结", title: "望远镜对焦凝结 (hologram)" },
                ]}
              />
              <StarBadge variant="pulsar" tone="emerald">
                实时遥测链路已接入
              </StarBadge>
            </div>
            <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
              Ops Desk · 3-Column Board Below
            </span>
          </div>

          <div aria-hidden="true" className="star-fading-hairline" />

          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-5">
              <OrbitalMention
                triggers={COLLAB_MENTION_TRIGGERS}
                value={collabNote}
                onValueChange={setCollabNote}
                rows={4}
                label="值班交接指令"
                helperText="键入 @ 提及值班员或 # 引用天体目标，Ctrl/Cmd+Enter 派发"
                onSubmit={(text) => {
                  const trimmed = text.trim();
                  if (!trimmed) return;
                  setCollabCards((prev) => [
                    {
                      id: `ck-${Date.now()}`,
                      columnId: "queue",
                      title: trimmed.slice(0, 28),
                      priority: "normal",
                      tags: ["协同"],
                      assignee: "值班员",
                      dueLabel: "刚刚",
                    },
                    ...prev,
                  ]);
                  setCollabNote("");
                  notify({
                    title: "已转入协同看板",
                    description: trimmed.slice(0, 36),
                    tone: "success",
                  });
                }}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                  Telemetry Charts
                </span>
                <OrbitTabs
                  ariaLabel="切换遥测图表视图"
                  value={collabChartMode}
                  onChange={(id) => setCollabChartMode(id as "line" | "radar" | "histogram")}
                  items={[
                    { id: "line", label: "趋势曲线" },
                    { id: "radar", label: "阵列雷达" },
                    { id: "histogram", label: "分布直方图" },
                  ]}
                />
              </div>
              <div aria-hidden="true" className="star-fading-hairline" />
              <div className="min-w-0">
                {collabChartMode === "line" ? (
                  <StarLineChart
                    title="夜间信噪比与导星趋势"
                    categories={COLLAB_CHART_CATEGORIES}
                    series={COLLAB_LINE_SERIES}
                    smooth
                    area
                    height={210}
                    showDataTableToggle
                  />
                ) : collabChartMode === "radar" ? (
                  <StarRadarChart
                    title="观测阵列综合效能"
                    axes={COLLAB_RADAR_AXES}
                    series={COLLAB_RADAR_SERIES}
                    size={210}
                    showDataTableToggle
                  />
                ) : (
                  <StarHistogram
                    title="M42 星团视星等分布"
                    values={COLLAB_HISTOGRAM_SAMPLES}
                    unit="mag"
                    binCount={10}
                    colorMode="spectral"
                    showDensityCurve
                    showMean
                    showMedian
                    brushable
                    height={200}
                    showDataTableToggle
                  />
                )}
              </div>
            </div>
          </div>

          <div aria-hidden="true" className="star-fading-hairline" />

          <div className="min-w-0 w-full">
            <MissionKanban
              columns={COLLAB_KANBAN_COLUMNS}
              cards={collabCards}
              onCardsChange={setCollabCards}
              allowQuickAdd
              showWipLimit
              onAddCard={(columnId, title) =>
                setCollabCards((prev) => [
                  ...prev,
                  {
                    id: `ck-${Date.now()}`,
                    columnId,
                    title,
                    priority: "normal",
                    tags: ["新建"],
                    assignee: "值班员",
                  },
                ])
              }
            />
          </div>
        </Plate>

        <Plate
          fig="20"
          title="天文光学与轨道力学深潜舱"
          name="Magnitude · Eclipse · LaunchCode · Telescope · Fleet · Almanac"
          meta="P4 · Observatory"
          className="lg:col-span-12"
          stageClassName="flex min-w-0 flex-col gap-6"
        >
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex min-w-0 flex-col justify-between gap-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <p className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                    Harvard Spectral Scale · M → O
                  </p>
                  <MagnitudeRating
                    value={opticsMag}
                    onValueChange={setOpticsMag}
                    allowHalf
                    showValue
                    spectralScale
                    showDiffractionSpikes
                    showApparentMagnitude
                    size="lg"
                    labels={["M 暗红", "K 橙黄", "G 太阳", "A 织女", "O 天狼"]}
                  />
                </div>
                <EclipseSwitch
                  checked={opticsEclipseOn}
                  onChange={setOpticsEclipseOn}
                  label={opticsEclipseOn ? "光球面 · 贝利珠" : "全食期 · 内日冕"}
                  description="切换触发单次钻石环耀斑"
                />
              </div>

              <div aria-hidden="true" className="star-fading-hairline" />

              <div className="flex min-w-0 flex-col items-start gap-2">
                <p className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                  Constellation Lock Chain
                </p>
                <LaunchCodeInput
                  value={opticsPasscode}
                  onChange={setOpticsPasscode}
                  separatorAt={3}
                  showConstellationChain
                  helperText="填满 6 位数字激活星座锁链与扫描光带"
                  onComplete={(code) =>
                    notify({
                      title: "观测舱口令已锁定",
                      description: `星座链路已校验：${code}`,
                      tone: "success",
                    })
                  }
                />
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-between gap-3 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                  Eyepiece Reticle · Ha/OIII
                </span>
                <StarBadge variant="coordinate" tone="accent" size="sm">
                  FOV 45′
                </StarBadge>
              </div>
              <TelescopeImage
                src={OPTICS_PLATE_DATA_URI}
                alt="猎户座大星云光学巡天合成图"
                caption="点击打开灯箱：切换目镜分划尺与 VIS / INV / H-α 波段"
                zoomable
                defaultReticle
                baseFovArcmin={45}
                aspectRatio="16/10"
                className="w-full"
              />
            </div>
          </div>

          <div aria-hidden="true" className="star-fading-hairline" />

          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="flex min-w-0 flex-col gap-3 xl:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                  Hohmann Transfer Bridge
                </span>
                <span className="font-star-mono text-[11px] text-[var(--star-text-muted)]">
                  已调度 {opticsFleetKeys.length} 台望远镜
                </span>
              </div>
              <div aria-hidden="true" className="star-fading-hairline" />
              <FleetAssigner
                items={OPTICS_FLEET_ITEMS}
                targetKeys={opticsFleetKeys}
                onChange={setOpticsFleetKeys}
                searchable={false}
                showMoveAll
                height={220}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-3 xl:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                  Meeus Ephemeris · Dec 2026
                </span>
                <span className="font-star-mono text-[11px] text-[var(--star-text-muted)]">
                  双子座流星雨 · 冬至 · 儒略日
                </span>
              </div>
              <div aria-hidden="true" className="star-fading-hairline" />
              <StarAlmanacCalendar
                defaultMonth={new Date(2026, 11, 1)}
                selectedDate={opticsDate}
                onSelectDate={setOpticsDate}
                events={OPTICS_ALMANAC_EVENTS}
                showLunarPhase
                showCelestialEvents
                showJulianFooter
                onSelectEvent={(ev) =>
                  notify({
                    title: ev.title,
                    description: ev.time ? `预报时刻 ${ev.time}` : undefined,
                    tone: "info",
                  })
                }
                className="w-full"
              />
            </div>
          </div>
        </Plate>

        <Plate
          fig="21"
          title="深空阵列态势监控与任务结果舱"
          name="PulsarStatus · PulsarUptimeStrip · MissionResult"
          meta="P6 · Observability"
          className="lg:col-span-12"
          stageClassName="flex min-w-0 flex-col gap-6"
        >
          <div className="min-w-0 w-full">
            <ObservatoryStatusBoard
              title="深空观测阵列健康度"
              services={FIG21_SERVICES}
              snrDb={28.4}
              updatedAt="刚刚"
              embedded
            />
          </div>

          <div aria-hidden="true" className="star-fading-hairline" />

          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                Mission Result Switcher
              </span>
              <div
                role="group"
                aria-label="切换任务结果状态"
                className="flex flex-wrap items-center gap-1.5"
              >
                {FIG21_RESULT_OPTIONS.map((opt) => {
                  const active = arrayResultStatus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setArrayResultStatus(opt.id)}
                      className={[
                        "rounded-full border px-3 py-1 font-star-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--star-accent)]",
                        active
                          ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)]"
                          : "border-[var(--star-hairline)] bg-transparent text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
                      ].join(" ")}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-w-0 w-full">
              <MissionResult
                status={arrayResultStatus}
                traceId={FIG21_RESULT_DATA[arrayResultStatus].traceId}
                diagnostics={FIG21_RESULT_DATA[arrayResultStatus].diagnostics}
                technicalDetails={FIG21_RESULT_DATA[arrayResultStatus].technicalDetails}
                embedded
                className="!px-0 !py-2"
                primaryAction={
                  <StarButton
                    variant={arrayResultStatus === "500" ? "orbit" : "nebula"}
                    size="sm"
                    onClick={() =>
                      notify({
                        title: FIG21_RESULT_DATA[arrayResultStatus].primaryLabel,
                        description: `追踪号：${FIG21_RESULT_DATA[arrayResultStatus].traceId}`,
                        tone: arrayResultStatus === "success" ? "success" : "info",
                      })
                    }
                  >
                    {FIG21_RESULT_DATA[arrayResultStatus].primaryLabel}
                  </StarButton>
                }
                secondaryAction={
                  <StarButton
                    variant="glass"
                    size="sm"
                    onClick={() =>
                      notify({
                        title: FIG21_RESULT_DATA[arrayResultStatus].secondaryLabel,
                        tone: "info",
                      })
                    }
                  >
                    {FIG21_RESULT_DATA[arrayResultStatus].secondaryLabel}
                  </StarButton>
                }
              />
            </div>
          </div>
        </Plate>

        <Fig22TelemetryPlate />
        <Fig23SpatialFoundationPlate />
        <Fig24StarryNodeGraphPlate />
      </div>

      <WarpDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="确认执行星门跃迁"
        description={`即将启动全屏超空间星轨跃迁，目标星域：${nextTheme.zhName} (${nextTheme.name})。`}
        footer={
          <>
            <StarButton variant="glass" size="sm" onClick={() => setDialogOpen(false)}>
              取消
            </StarButton>
            <StarButton variant="nebula" size="sm" onClick={triggerWarp}>
              确认跃迁
            </StarButton>
          </>
        }
      >
        <p className="text-[var(--star-text-muted)]">
          当前准备执行步骤「{LAUNCH_STEPS[step]?.title}」。点击「确认跃迁」后将点燃光速星轨隧道，并在能量峰值无缝切换整站至{" "}
          <span className="font-medium text-[var(--star-text)]">
            {nextTheme.zhName} ({nextTheme.name})
          </span>
          。
        </p>
      </WarpDialog>

      <HyperspaceWarp
        active={warping}
        variant="wormhole"
        durationMs={1650}
        mode="fullscreen"
        targetLabel={warpTarget ? `已抵达 · ${warpTarget.zhName} ${warpTarget.name}` : undefined}
        onPeak={() => {
          if (warpTarget) setTheme(warpTarget.id);
        }}
        onComplete={() => {
          setWarping(false);
          setWarpTarget(null);
        }}
      />

      <EclipseTransition
        active={eclipsing}
        mode="fullscreen"
        targetLabel={eclipseTarget ? `日全食切换 · ${eclipseTarget.zhName}` : undefined}
        onTotality={() => {
          if (!eclipseTarget) return;
          const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
          if (motionLevel !== "reduced" && typeof doc.startViewTransition === "function") {
            doc.startViewTransition(() => setTheme(eclipseTarget.id));
          } else {
            setTheme(eclipseTarget.id);
          }
        }}
        onComplete={() => {
          setEclipsing(false);
          setEclipseTarget(null);
        }}
      />
    </section>
  );
}
