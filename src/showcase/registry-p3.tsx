import { useState } from "react";
import { Radio } from "lucide-react";

import type { RegistryEntry } from "./registry";
import { StarBadge } from "@/components/star-ui/star-badge";
import { StarButton } from "@/components/star-ui/star-button";
import { useStarToast } from "@/components/star-ui/supernova-toast";
import type { SectorTreeNode } from "@/components/star-ui/sector-file-tree";
import {
  SectorTreeSelect,
  type SectorTreeCheckStrategy,
} from "@/components/star-ui/sector-tree-select";
import {
  QuadrantCascader,
  type QuadrantCascaderOption,
} from "@/components/star-ui/quadrant-cascader";
import {
  OrbitalMention,
  type OrbitalMentionEntry,
  type OrbitalMentionTrigger,
} from "@/components/star-ui/orbital-mention";
import {
  SpectrumDiffViewer,
  type SpectrumDiffPalette,
  type SpectrumDiffViewMode,
} from "@/components/star-ui/spectrum-diff-viewer";
import {
  DeepSpaceInbox,
  type DeepSpaceInboxMode,
  type DeepSpaceNotification,
} from "@/components/star-ui/deep-space-inbox";
import {
  FleetAssigner,
  type FleetAssignerItem,
} from "@/components/star-ui/fleet-assigner";
import {
  OrbitalSortable,
  type OrbitalSortableItem,
} from "@/components/star-ui/orbital-sortable";
import {
  MissionKanban,
  type MissionKanbanCard,
  type MissionKanbanColumn,
} from "@/components/star-ui/mission-kanban";
import {
  StarBarChart,
  StarDonutChart,
  StarLineChart,
  StarRadarChart,
  type StarChartDatum,
  type StarChartRadarAxis,
  type StarChartSeries,
  type StarChartTransitMarker,
} from "@/components/star-ui/star-charts";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

/* -------------------------------------------------------------------------- */
/*                                 Demo Data                                  */
/* -------------------------------------------------------------------------- */

const SECTOR_TREE_NODES: SectorTreeNode[] = [
  {
    id: "orion-arm",
    label: "猎户座旋臂",
    type: "folder",
    children: [
      {
        id: "m42-core",
        label: "M42 核心星云",
        type: "folder",
        children: [
          { id: "trapezium-a", label: "四边形星团 A", type: "file", meta: "Ha · 656nm" },
          { id: "trapezium-b", label: "四边形星团 B", type: "file", meta: "OIII · 500nm" },
        ],
      },
      { id: "barnard-loop", label: "巴纳德环外缘", type: "file", meta: "广域巡天" },
    ],
  },
  {
    id: "perseus-arm",
    label: "英仙座旋臂",
    type: "folder",
    children: [
      { id: "crab-nebula", label: "M1 蟹状星云", type: "file", meta: "脉冲同步" },
      { id: "double-cluster", label: "NGC 869 双星团", type: "file", meta: "L-RGB" },
    ],
  },
  {
    id: "magellanic",
    label: "大麦哲伦星系 (维护中)",
    type: "file",
    disabled: true,
    meta: "南天窗口",
  },
];

const CASCADER_OPTIONS: QuadrantCascaderOption[] = [
  {
    value: "milky-way",
    label: "银河系",
    children: [
      {
        value: "orion",
        label: "猎户旋臂",
        children: [
          { value: "sol", label: "太阳系母港", description: "CORE-01" },
          { value: "vega", label: "织女中继站", description: "LYR-08" },
        ],
      },
      {
        value: "cygnus",
        label: "天鹅座支臂",
        children: [
          { value: "deneb", label: "天津四信标", description: "CYG-14" },
          { value: "cygx1", label: "天鹅座 X-1 观测台", description: "CYG-99" },
        ],
      },
    ],
  },
  {
    value: "andromeda",
    label: "仙女座星系",
    children: [
      {
        value: "m31-core",
        label: "M31 核球",
        children: [
          { value: "sgr-gate", label: "深空跃迁门 α", description: "M31-A" },
          { value: "halo-array", label: "外晕射电阵列", description: "M31-R" },
        ],
      },
      {
        value: "m32",
        label: "M32 伴星系",
        disabled: true,
        children: [{ value: "m32-probe", label: "先遣探测器", description: "休眠" }],
      },
    ],
  },
];

const MENTION_TRIGGERS: OrbitalMentionTrigger[] = [
  {
    char: "@",
    label: "值班船员",
    options: [
      { id: "alice", label: "林星遥", handle: "linxingyao", meta: "轨道主控", avatarText: "林", tone: "accent" },
      { id: "chen", label: "陈观测", handle: "chen_obs", meta: "光谱分析", avatarText: "陈", tone: "emerald" },
      { id: "zhao", label: "赵天舟", handle: "zhaotz", meta: "射电阵列", avatarText: "赵", tone: "amber" },
      { id: "bot", label: "Polaris AI", handle: "polaris", meta: "自动导星核", avatarText: "AI", tone: "neutral" },
    ],
  },
  {
    char: "#",
    label: "天体与航标",
    options: [
      { id: "m42", label: "猎户座大星云", handle: "M42", meta: "RA 05h 35m", tone: "accent" },
      { id: "m31", label: "仙女座星系", handle: "M31", meta: "RA 00h 42m", tone: "emerald" },
      { id: "cp1919", label: "脉冲星 CP1919", handle: "CP1919", meta: "1.337 s", tone: "rose" },
    ],
  },
];

const DIFF_ORIGINAL = `export interface OrbitConfig {
  epoch: "J2000" | "B1950";
  targetId: string;
  exposureSec: number;
  filter: "L" | "Ha" | "OIII";
  autoGuide: boolean;
}

export function createObservationPlan(targetId: string): OrbitConfig {
  // Baseline narrowband calibration sequence
  const exposureSec = 180;
  const maxDriftArcsec = 1.5;

  console.info("Preparing target:", targetId, maxDriftArcsec);

  return {
    epoch: "J2000",
    targetId,
    exposureSec,
    filter: "Ha",
    autoGuide: false,
  };
}

export function summarizeWindow(hours: number): string {
  return \`Window ready: \${hours}h clear sky\`;
}

export function isCalibrationFresh(ageMinutes: number): boolean {
  return ageMinutes < 45;
}

export function getTelemetryRateHz(): number {
  return 2;
}`;

const DIFF_MODIFIED = `export interface OrbitConfig {
  epoch: "J2000" | "J2025";
  targetId: string;
  exposureSec: number;
  filter: "L" | "Ha" | "OIII" | "SII";
  autoGuide: boolean;
  ditherPx?: number;
}

export function createObservationPlan(targetId: string): OrbitConfig {
  // Deep-sky adaptive narrowband sequence
  const exposureSec = 300;
  const maxDriftArcsec = 0.85;

  console.info("Locking guide star:", targetId, maxDriftArcsec);

  return {
    epoch: "J2000",
    targetId,
    exposureSec,
    filter: "OIII",
    autoGuide: true,
    ditherPx: 3,
  };
}

export function summarizeWindow(hours: number): string {
  return \`Window ready: \${hours}h clear sky\`;
}

export function isCalibrationFresh(ageMinutes: number): boolean {
  return ageMinutes < 45;
}

export function getTelemetryRateHz(): number {
  return 5;
}`;

const INITIAL_INBOX_NOTIFICATIONS: DeepSpaceNotification[] = [
  {
    id: "n1",
    title: "高能耀斑预警 · X1.4 级",
    description: "太阳黑子 AR3842 出现短波射电爆发，建议切至低增益校准通道。",
    timestamp: "2 分钟前",
    severity: "danger",
    read: false,
    category: "告警",
    actionLabel: "切至安全模式",
  },
  {
    id: "n2",
    title: "M42 双窄带序列采集完成",
    description: "共写入 48 帧 FITS 图像，平均半高宽 FWHM 1.62″。",
    timestamp: "18 分钟前",
    severity: "success",
    read: false,
    category: "任务",
    actionLabel: "查看星图",
  },
  {
    id: "n3",
    title: "织女中继站信噪比轻微波动",
    description: "下行速率短暂回落至 412 Mbps，系统已完成自动重传。",
    timestamp: "42 分钟前",
    severity: "warning",
    read: false,
    category: "链路",
  },
  {
    id: "n4",
    title: "每日星历表同步成功",
    description: "已加载 J2000 历元最新 14 颗彗星轨道根数。",
    timestamp: "2 小时前",
    severity: "info",
    read: true,
    category: "系统",
  },
];

const FLEET_ITEMS: FleetAssignerItem[] = [
  { id: "vgr-1", label: "旅行者 I 号", description: "星际介质巡航", meta: "163 AU" },
  { id: "jwst", label: "韦伯空间望远镜", description: "近红外深场成像", meta: "L2 晕轨" },
  { id: "polaris-a", label: "北极星中继 A", description: "激光通信骨干节点", meta: "GEO" },
  { id: "gaia-02", label: "盖亚天体测量仪", description: "视差星表编目", meta: "L2 晕轨" },
  { id: "pulsar-rx", label: "脉冲星计时阵列", description: "低频引力波监测", meta: "地球站" },
  { id: "kepler-arc", label: "开普勒归档节点", description: "冷备维护中", meta: "离线", disabled: true },
];

interface SortableStageItem extends OrbitalSortableItem {
  title: string;
  meta: string;
  tone: "accent" | "emerald" | "amber" | "neutral";
}

const INITIAL_SORTABLE_ITEMS: SortableStageItem[] = [
  { id: "s1", label: "制冷传感器", title: "制冷传感器", meta: "-20°C 稳态", tone: "accent" },
  { id: "s2", label: "导星锁定", title: "导星锁定", meta: "RMS 0.42″", tone: "emerald" },
  { id: "s3", label: "滤镜轮归位", title: "滤镜轮归位", meta: "OIII · 500nm", tone: "amber" },
  { id: "s4", label: "自动归档", title: "自动归档", meta: "FITS / NAS", tone: "neutral" },
];

const KANBAN_COLUMNS: MissionKanbanColumn[] = [
  { id: "backlog", title: "待校准", description: "规划窗口", wipLimit: 3, tone: "neutral" },
  { id: "active", title: "曝光中", description: "主镜阵列", wipLimit: 2, tone: "accent" },
  { id: "done", title: "已归档", description: "校验通过", tone: "emerald" },
];

const INITIAL_KANBAN_CARDS: MissionKanbanCard[] = [
  {
    id: "k1",
    columnId: "backlog",
    title: "NGC 7000 北美洲星云构图",
    priority: "normal",
    tags: ["广域", "Ha"],
    assignee: "林星遥",
    dueLabel: "今晚 22:00",
  },
  {
    id: "k2",
    columnId: "backlog",
    title: "暗场帧库季度更新",
    priority: "low",
    tags: ["校准"],
    assignee: "陈观测",
    dueLabel: "明日",
  },
  {
    id: "k3",
    columnId: "active",
    title: "M42 核心区 HDR 合成",
    priority: "high",
    tags: ["双窄带", "优先"],
    assignee: "林星遥",
    dueLabel: "剩余 34m",
  },
  {
    id: "k4",
    columnId: "active",
    title: "CP1919 脉冲相位同步",
    priority: "critical",
    tags: ["射电"],
    assignee: "赵天舟",
    dueLabel: "实时",
  },
  {
    id: "k5",
    columnId: "done",
    title: "M31 亮度校准帧校验",
    priority: "normal",
    tags: ["归档"],
    assignee: "陈观测",
    dueLabel: "已完成",
  },
];

const CHART_CATEGORIES = ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"];
const CHART_SERIES: StarChartSeries[] = [
  { id: "snr", label: "信噪比 (dB)", data: [72, 84, 78, 91, 88, 96] },
  { id: "flux", label: "通量指数", data: [48, 56, 62, 59, 71, 79] },
  { id: "sky", label: "背景亮度", data: [24, 19, 28, 34, 26, 21] },
];

const DONUT_DATA: StarChartDatum[] = [
  { label: "窄带成像", value: 42, description: "Ha / OIII / SII" },
  { label: "射电监听", value: 28, description: "脉冲星计时" },
  { label: "天体测量", value: 18, description: "视差编目" },
  { label: "系统校准", value: 12, description: "平场与暗场" },
];

const RADAR_AXES: StarChartRadarAxis[] = [
  { id: "seeing", label: "视宁度", max: 100 },
  { id: "snr", label: "信噪比", max: 100 },
  { id: "tracking", label: "导星精度", max: 100 },
  { id: "throughput", label: "链路吞吐", max: 100 },
  { id: "stability", label: "温控稳态", max: 100 },
];

const RADAR_SERIES: StarChartSeries[] = [
  { id: "orion", label: "猎户主阵", data: [90, 94, 88, 82, 92] },
  { id: "m31", label: "仙女中继", data: [74, 81, 85, 92, 78] },
];

/* -------------------------------------------------------------------------- */
/*                             Interactive Demos                              */
/* -------------------------------------------------------------------------- */

function SectorTreeSelectDemo({
  multiple,
  searchable,
  checkStrategy,
}: {
  multiple: boolean;
  searchable: boolean;
  checkStrategy: SectorTreeCheckStrategy;
}) {
  const [singleValue, setSingleValue] = useState<string>("trapezium-a");
  const [multiValue, setMultiValue] = useState<string[]>(["trapezium-a", "crab-nebula"]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SectorTreeSelect
        nodes={SECTOR_TREE_NODES}
        multiple={multiple}
        searchable={searchable}
        checkStrategy={checkStrategy}
        value={multiple ? multiValue : singleValue}
        onValueChange={(next) => {
          if (multiple) {
            setMultiValue(Array.isArray(next) ? next : next ? [next] : []);
          } else {
            setSingleValue(typeof next === "string" ? next : next[0] ?? "");
          }
        }}
        defaultExpandedIds={["orion-arm", "m42-core"]}
        placeholder={multiple ? "勾选一个或多个观测扇区" : "选择目标星域节点"}
        label="观测扇区选择"
        helperText={
          multiple
            ? `当前回传策略：${checkStrategy === "leaf" ? "仅叶子节点 (leaf)" : "全部节点 (all)"}`
            : "支持键盘方向键导航与搜索自动展开"
        }
        clearable
      />
      <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
        当前值：{multiple ? `[${multiValue.join(", ")}]` : singleValue || "(空)"}
      </p>
    </div>
  );
}

function QuadrantCascaderDemo({
  expandTrigger,
  changeOnSelect,
  searchable,
}: {
  expandTrigger: "click" | "hover";
  changeOnSelect: boolean;
  searchable: boolean;
}) {
  const [path, setPath] = useState<string[]>(["milky-way", "orion", "vega"]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <QuadrantCascader
        options={CASCADER_OPTIONS}
        value={path}
        onValueChange={(next) => setPath(next)}
        expandTrigger={expandTrigger}
        changeOnSelect={changeOnSelect}
        searchable={searchable}
        label="星域跃迁路径"
        placeholder="逐级选择目标航标"
        helperText="支持跨列键盘切换 (←/→) 与展平路径搜索"
        clearable
      />
      <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
        路径值：{path.length > 0 ? path.join(" / ") : "(空)"}
      </p>
    </div>
  );
}

function OrbitalMentionDemo({
  multiline,
  disabled,
}: {
  multiline: boolean;
  disabled: boolean;
}) {
  const { notify } = useStarToast();
  const [value, setValue] = useState("请 @linxingyao 协助复核 #M42 的双窄带曝光窗口。");
  const [mentions, setMentions] = useState<OrbitalMentionEntry[]>([]);

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <OrbitalMention
        triggers={MENTION_TRIGGERS}
        value={value}
        onValueChange={setValue}
        onMentionsChange={setMentions}
        multiline={multiline}
        disabled={disabled}
        rows={3}
        label="协同值班日志"
        helperText="键入 @ 提及船员或 # 引用天体航标；光标处弹出浮层，Ctrl/Cmd+Enter 发送"
        onSubmit={(text, entries) =>
          notify({
            title: "协同指令已发送",
            description: `已解析 ${entries.length} 个引用 · ${text.slice(0, 28)}`,
            tone: "success",
          })
        }
      />
      <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
        已解析引用：{mentions.length} 项
      </p>
    </div>
  );
}

const CHART_TRANSIT_MARKERS: StarChartTransitMarker[] = [
  { categoryIndex: 2, label: "晨光校准", tone: "warning" },
  { categoryIndex: 4, label: "M42 过中天", tone: "accent" },
];

function SpectrumDiffViewerDemo({
  viewMode,
  palette,
  showMinimap,
  collapseUnchanged,
  showLineNumbers,
}: {
  viewMode: SpectrumDiffViewMode;
  palette: SpectrumDiffPalette;
  showMinimap: boolean;
  collapseUnchanged: boolean;
  showLineNumbers: boolean;
}) {
  return (
    <div className="w-full min-w-0">
      <SpectrumDiffViewer
        original={DIFF_ORIGINAL}
        modified={DIFF_MODIFIED}
        fileName="src/orbit/observation-plan.ts"
        language="ts"
        viewMode={viewMode}
        palette={palette}
        showMinimap={showMinimap}
        contextLines={collapseUnchanged ? 2 : 999}
        showLineNumbers={showLineNumbers}
        maxHeight={360}
      />
    </div>
  );
}

function DeepSpaceInboxDemo({ mode }: { mode: DeepSpaceInboxMode }) {
  const { notify } = useStarToast();
  const [items, setItems] = useState<DeepSpaceNotification[]>(INITIAL_INBOX_NOTIFICATIONS);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <DeepSpaceInbox
        notifications={items}
        onNotificationsChange={setItems}
        mode={mode}
        onAction={(item) =>
          notify({
            title: `已响应 · ${item.actionLabel ?? "查看详情"}`,
            description: item.title,
            tone: "info",
          })
        }
        trigger={
          <StarButton variant="orbit" leftIcon={<Radio className="h-4 w-4" aria-hidden="true" />}>
            {mode === "drawer" ? "打开侧边收件箱" : "打开浮层收件箱"}
          </StarButton>
        }
      />
      <p className="text-[12.5px] text-[var(--star-text-muted)]">
        支持「全部 / 未读 / 告警」筛选、单条已读切换、归档与「全部标为已读」
      </p>
    </div>
  );
}

function FleetAssignerDemo({
  searchable,
  showMoveAll,
}: {
  searchable: boolean;
  showMoveAll: boolean;
}) {
  const [targetKeys, setTargetKeys] = useState<string[]>(["jwst", "polaris-a"]);

  return (
    <div className="w-full min-w-0">
      <FleetAssigner
        items={FLEET_ITEMS}
        targetKeys={targetKeys}
        onChange={(next) => setTargetKeys(next)}
        searchable={searchable}
        showMoveAll={showMoveAll}
        height={240}
      />
    </div>
  );
}

function OrbitalSortableDemo({
  orientation,
}: {
  orientation: "vertical" | "horizontal";
}) {
  const [items, setItems] = useState<SortableStageItem[]>(INITIAL_SORTABLE_ITEMS);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <OrbitalSortable
        items={items}
        onChange={setItems}
        orientation={orientation}
        ariaLabel="深空观测校准流水线排序"
        renderItem={(item, idx, meta) => (
          <div
            className={`flex min-w-[148px] items-center justify-between gap-3 rounded-[var(--star-radius-control)] border px-3 py-2.5 transition-colors ${
              meta.isDragging || meta.isKeyboardGrabbed
                ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_12%,var(--star-bg-elevated))]"
                : "border-[var(--star-hairline)] bg-[var(--star-surface)]"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-star-mono text-[11px] text-[var(--star-text-faint)]">
                0{idx + 1}
              </span>
              <span className="truncate text-[13px] font-medium text-[var(--star-text)]">
                {item.title}
              </span>
            </div>
            <StarBadge variant="coordinate" tone={item.tone} size="sm">
              {item.meta}
            </StarBadge>
          </div>
        )}
      />
      <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
        当前顺序：{items.map((item) => item.title).join(" → ")}
      </p>
    </div>
  );
}

function MissionKanbanDemo({
  allowQuickAdd,
  showWipLimit,
}: {
  allowQuickAdd: boolean;
  showWipLimit: boolean;
}) {
  const [cards, setCards] = useState<MissionKanbanCard[]>(INITIAL_KANBAN_CARDS);

  return (
    <div className="w-full min-w-0">
      <MissionKanban
        columns={KANBAN_COLUMNS}
        cards={cards}
        onCardsChange={setCards}
        allowQuickAdd={allowQuickAdd}
        showWipLimit={showWipLimit}
        onAddCard={(columnId, title) =>
          setCards((prev) => [
            ...prev,
            {
              id: `k-${Date.now()}`,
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
  );
}

function StarChartsDemo({
  chartType,
  stackedOrArea,
  showDataTableToggle,
  showDegreeBezel,
  showCoronaTicks,
}: {
  chartType: "bar" | "line" | "donut" | "radar";
  stackedOrArea: boolean;
  showDataTableToggle: boolean;
  showDegreeBezel: boolean;
  showCoronaTicks: boolean;
}) {
  return (
    <div className="w-full min-w-0">
      {chartType === "bar" ? (
        <StarBarChart
          title="深空观测通道指标"
          subtitle="分组 / 堆叠柱状图 · 悬停或聚焦触发 Top-Layer 提示"
          categories={CHART_CATEGORIES}
          series={CHART_SERIES}
          stacked={stackedOrArea}
          showDataTableToggle={showDataTableToggle}
          height={250}
        />
      ) : null}
      {chartType === "line" ? (
        <StarLineChart
          title="轨道信噪比与通量趋势"
          subtitle="Fritsch–Carlson 单调样条曲线 · 支持 ←/→ 键盘游标与凌日星历标注"
          categories={CHART_CATEGORIES}
          series={CHART_SERIES}
          transitMarkers={CHART_TRANSIT_MARKERS}
          smooth
          area={stackedOrArea}
          showDataTableToggle={showDataTableToggle}
          height={250}
        />
      ) : null}
      {chartType === "donut" ? (
        <StarDonutChart
          title="观测机时分配比例"
          subtitle="点击图例筛选切片并动态汇总中心指标"
          data={DONUT_DATA}
          innerRadiusRatio={stackedOrArea ? 0 : 0.62}
          centerLabel="总机时"
          centerValue="128h"
          showCoronaTicks={showCoronaTicks}
          showDataTableToggle={showDataTableToggle}
          size={230}
        />
      ) : null}
      {chartType === "radar" ? (
        <StarRadarChart
          title="双阵列综合效能评估"
          subtitle="极坐标星盘网格 · 多系列星云半透明叠加"
          axes={RADAR_AXES}
          series={RADAR_SERIES}
          shape={stackedOrArea ? "circle" : "polygon"}
          showDegreeBezel={showDegreeBezel}
          showDataTableToggle={showDataTableToggle}
          size={250}
        />
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Registry                                   */
/* -------------------------------------------------------------------------- */

export const P3_REGISTRY_ENTRIES: RegistryEntry[] = [
  {
    id: "sector-tree-select",
    name: "SectorTreeSelect",
    zhName: "星域树形选择器",
    category: "forms",
    description: "基于 SectorTreeNode 与 CoronaPopover 的单/多选树形下拉控件，支持三态勾选回传策略 (all / leaf)、搜索自动展开、IME 保护与完整键盘树导航。",
    fileName: "sector-tree-select.tsx",
    loadSource: raw(() => import("@/components/star-ui/sector-tree-select.tsx?raw")),
    usageCode: `import { SectorTreeSelect } from "@/components/star-ui/sector-tree-select";

export function TargetSectorField() {
  return (
    <SectorTreeSelect
      nodes={nodes}
      multiple
      searchable
      checkStrategy="leaf"
      placeholder="勾选观测扇区"
    />
  );
}`,
    controls: [
      { key: "multiple", label: "多选模式", type: "boolean", defaultValue: true },
      { key: "searchable", label: "搜索过滤", type: "boolean", defaultValue: true },
      {
        key: "checkStrategy",
        label: "勾选回传策略",
        type: "select",
        options: [
          { label: "仅叶子节点 (leaf)", value: "leaf" },
          { label: "全部节点 (all)", value: "all" },
        ],
        defaultValue: "leaf",
      },
    ],
    renderPreview: (p) => (
      <SectorTreeSelectDemo
        multiple={Boolean(p.multiple)}
        searchable={Boolean(p.searchable)}
        checkStrategy={p.checkStrategy as SectorTreeCheckStrategy}
      />
    ),
  },
  {
    id: "quadrant-cascader",
    name: "QuadrantCascader",
    zhName: "象限级联选择器",
    category: "forms",
    description: "多列联动级联面板，支持点击或悬停展开、任意级选中 (changeOnSelect)、展平路径高亮搜索与跨列键盘导航。",
    fileName: "quadrant-cascader.tsx",
    loadSource: raw(() => import("@/components/star-ui/quadrant-cascader.tsx?raw")),
    usageCode: `import { QuadrantCascader } from "@/components/star-ui/quadrant-cascader";

export function SectorCascader() {
  return (
    <QuadrantCascader
      options={options}
      expandTrigger="click"
      changeOnSelect
      searchable
    />
  );
}`,
    controls: [
      {
        key: "expandTrigger",
        label: "展开触发方式",
        type: "select",
        options: [
          { label: "点击展开 (click)", value: "click" },
          { label: "悬停展开 (hover)", value: "hover" },
        ],
        defaultValue: "click",
      },
      { key: "changeOnSelect", label: "允许选父级", type: "boolean", defaultValue: false },
      { key: "searchable", label: "路径搜索", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <QuadrantCascaderDemo
        expandTrigger={p.expandTrigger as "click" | "hover"}
        changeOnSelect={Boolean(p.changeOnSelect)}
        searchable={Boolean(p.searchable)}
      />
    ),
  },
  {
    id: "orbital-mention",
    name: "OrbitalMention",
    zhName: "轨道光标提及输入框",
    category: "forms",
    description: "基于镜像 div 测量光标矩形并接入 OrbitalLayer 虚拟锚点的多触发符 (@ / #) 提及输入框，支持 IME 保护与实时引用解析。",
    fileName: "orbital-mention.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbital-mention.tsx?raw")),
    usageCode: `import { OrbitalMention } from "@/components/star-ui/orbital-mention";

export function MissionNoteInput() {
  return (
    <OrbitalMention
      triggers={triggers}
      multiline
      placeholder="输入 @ 提及成员或 # 引用航标"
    />
  );
}`,
    controls: [
      { key: "multiline", label: "多行文本域", type: "boolean", defaultValue: true },
      { key: "disabled", label: "禁用态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <OrbitalMentionDemo
        multiline={Boolean(p.multiline)}
        disabled={Boolean(p.disabled)}
      />
    ),
  },
  {
    id: "spectrum-diff-viewer",
    name: "SpectrumDiffViewer",
    zhName: "光谱代码差异对比器",
    category: "data",
    description: "零依赖 LCS 行级与词级增量差异对比器，复用 star-chart-code 语法着色，支持并排/统一视图切换、未变更上下文折叠与一键复制新代码。",
    fileName: "spectrum-diff-viewer.tsx",
    loadSource: raw(() => import("@/components/star-ui/spectrum-diff-viewer.tsx?raw")),
    usageCode: `import { SpectrumDiffViewer } from "@/components/star-ui/spectrum-diff-viewer";

export function PlanDiff() {
  return (
    <SpectrumDiffViewer
      original={beforeCode}
      modified={afterCode}
      fileName="observation-plan.ts"
      language="ts"
      viewMode="split"
    />
  );
}`,
    controls: [
      {
        key: "viewMode",
        label: "对比布局",
        type: "select",
        options: [
          { label: "并排视图 (split)", value: "split" },
          { label: "统一视图 (unified)", value: "unified" },
        ],
        defaultValue: "split",
      },
      {
        key: "palette",
        label: "光谱配色",
        type: "select",
        options: [
          { label: "多普勒谱 (doppler)", value: "doppler" },
          { label: "经典谱 (classic)", value: "classic" },
        ],
        defaultValue: "doppler",
      },
      { key: "showMinimap", label: "光谱导航条", type: "boolean", defaultValue: true },
      { key: "collapseUnchanged", label: "折叠未变更行", type: "boolean", defaultValue: true },
      { key: "showLineNumbers", label: "显示行号", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <SpectrumDiffViewerDemo
        viewMode={p.viewMode as SpectrumDiffViewMode}
        palette={p.palette as SpectrumDiffPalette}
        showMinimap={Boolean(p.showMinimap)}
        collapseUnchanged={Boolean(p.collapseUnchanged)}
        showLineNumbers={Boolean(p.showLineNumbers)}
      />
    ),
  },
  {
    id: "deep-space-inbox",
    name: "DeepSpaceInbox",
    zhName: "深空通知收件箱",
    category: "overlays",
    description: "集成 CoronaPopover 与 AirlockDrawer 的双模通知中心，带角标计数触发器、分类筛选、单条已读切换、归档与全部已读操作。",
    fileName: "deep-space-inbox.tsx",
    loadSource: raw(() => import("@/components/star-ui/deep-space-inbox.tsx?raw")),
    usageCode: `import { DeepSpaceInbox } from "@/components/star-ui/deep-space-inbox";

export function StationInbox() {
  return (
    <DeepSpaceInbox
      notifications={notifications}
      mode="popover"
      onMarkAllRead={handleMarkAll}
    />
  );
}`,
    controls: [
      {
        key: "mode",
        label: "容器模式",
        type: "select",
        options: [
          { label: "浮层气泡 (popover)", value: "popover" },
          { label: "侧边抽屉 (drawer)", value: "drawer" },
        ],
        defaultValue: "popover",
      },
    ],
    renderPreview: (p) => <DeepSpaceInboxDemo mode={p.mode as DeepSpaceInboxMode} />,
  },
  {
    id: "fleet-assigner",
    name: "FleetAssigner",
    zhName: "舰队穿梭分配器",
    category: "data",
    description: "双栏受控/非受控穿梭框，支持独立搜索过滤、三态全选复选框、禁用项排除、全部移入/移出与移动端垂直堆叠响应布局。",
    fileName: "fleet-assigner.tsx",
    loadSource: raw(() => import("@/components/star-ui/fleet-assigner.tsx?raw")),
    usageCode: `import { FleetAssigner } from "@/components/star-ui/fleet-assigner";

export function RelayAssigner() {
  return (
    <FleetAssigner
      items={fleetItems}
      targetKeys={targetKeys}
      onChange={(next) => setTargetKeys(next)}
      searchable
      showMoveAll
    />
  );
}`,
    controls: [
      { key: "searchable", label: "双栏搜索", type: "boolean", defaultValue: true },
      { key: "showMoveAll", label: "显示全移按钮", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <FleetAssignerDemo
        searchable={Boolean(p.searchable)}
        showMoveAll={Boolean(p.showMoveAll)}
      />
    ),
  },
  {
    id: "orbital-sortable",
    name: "OrbitalSortable",
    zhName: "轨道拖拽排序列表",
    category: "data",
    description: "零依赖指针拖拽 + 键盘抓取重排列表，带专用手柄、落位指示线、FLIP 位移动画与边缘自动滚动。",
    fileName: "orbital-sortable.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbital-sortable.tsx?raw")),
    usageCode: `import { OrbitalSortable } from "@/components/star-ui/orbital-sortable";

export function PipelineOrder() {
  return (
    <OrbitalSortable
      items={steps}
      onChange={setSteps}
      orientation="vertical"
      renderItem={(item) => <div>{item.label}</div>}
    />
  );
}`,
    controls: [
      {
        key: "orientation",
        label: "排列方向",
        type: "select",
        options: [
          { label: "纵向 (vertical)", value: "vertical" },
          { label: "横向 (horizontal)", value: "horizontal" },
        ],
        defaultValue: "vertical",
      },
    ],
    renderPreview: (p) => (
      <OrbitalSortableDemo orientation={p.orientation as "vertical" | "horizontal"} />
    ),
  },
  {
    id: "mission-kanban",
    name: "MissionKanban",
    zhName: "星际任务看板",
    category: "data",
    description: "支持列内与跨列拖拽的多列看板，内置 WIP 上限告警、优先级徽章、行内快速新建（含 IME 保护）、键盘搬运与无障碍下拉移列操作。",
    fileName: "mission-kanban.tsx",
    loadSource: raw(() => import("@/components/star-ui/mission-kanban.tsx?raw")),
    usageCode: `import { MissionKanban } from "@/components/star-ui/mission-kanban";

export function OpsBoard() {
  return (
    <MissionKanban
      columns={columns}
      cards={cards}
      onCardsChange={setCards}
      allowQuickAdd
      showWipLimit
    />
  );
}`,
    controls: [
      { key: "allowQuickAdd", label: "允许快速新建", type: "boolean", defaultValue: true },
      { key: "showWipLimit", label: "显示 WIP 上限", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <MissionKanbanDemo
        allowQuickAdd={Boolean(p.allowQuickAdd)}
        showWipLimit={Boolean(p.showWipLimit)}
      />
    ),
  },
  {
    id: "star-charts",
    name: "StarCharts",
    zhName: "星图数据可视化套件",
    category: "data",
    description: "零图表库依赖的响应式 SVG 套件，包含柱状图、单调样条折线/面积图、环形/饼图、极坐标雷达图与语义数据表切换。",
    fileName: "star-charts.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-charts.tsx?raw")),
    usageCode: `import { StarBarChart, StarLineChart, StarDonutChart, StarRadarChart } from "@/components/star-ui/star-charts";

export function TelemetryCharts() {
  return (
    <StarLineChart
      title="轨道信噪比与通量趋势"
      categories={categories}
      series={series}
      smooth
      area
      showDataTableToggle
    />
  );
}`,
    controls: [
      {
        key: "chartType",
        label: "图表类型",
        type: "select",
        options: [
          { label: "柱状图 (bar)", value: "bar" },
          { label: "折线/面积图 (line)", value: "line" },
          { label: "环形/饼图 (donut)", value: "donut" },
          { label: "雷达图 (radar)", value: "radar" },
        ],
        defaultValue: "line",
      },
      { key: "stackedOrArea", label: "堆叠/面积/饼图/圆形网格", type: "boolean", defaultValue: true },
      { key: "showDegreeBezel", label: "雷达星盘度盘", type: "boolean", defaultValue: true },
      { key: "showCoronaTicks", label: "环图日冕刻度", type: "boolean", defaultValue: true },
      { key: "showDataTableToggle", label: "数据表切换按钮", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <StarChartsDemo
        chartType={p.chartType as "bar" | "line" | "donut" | "radar"}
        stackedOrArea={Boolean(p.stackedOrArea)}
        showDataTableToggle={Boolean(p.showDataTableToggle)}
        showDegreeBezel={Boolean(p.showDegreeBezel)}
        showCoronaTicks={Boolean(p.showCoronaTicks)}
      />
    ),
  },
];
