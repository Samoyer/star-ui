import type { RegistryEntry } from "./registry";
import { CoreLoadMatrix, type CpuCoreEntry } from "@/components/star-ui/core-load-matrix";
import { GpuReactorGauge, type GpuTelemetryMetrics } from "@/components/star-ui/gpu-reactor-gauge";
import {
  ComputeTelemetryBar,
  MemorySpectrumBar,
  SystemResourceMonitor,
  type MemoryPressure,
} from "@/components/star-ui/compute-telemetry-bar";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

/* -------------------------------------------------------------------------- */
/*                           Deterministic Demo Data                          */
/* -------------------------------------------------------------------------- */

function seededWave(index: number, seed: number): number {
  const x = Math.sin((index + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildDemoCores(count: number, stressMode: boolean): CpuCoreEntry[] {
  const pCount = Math.max(2, Math.floor(count / 2));
  const cores: CpuCoreEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    const isP = i < pCount;
    const rand = seededWave(i, stressMode ? 9.1 : 2.7);
    const load = isP
      ? stressMode
        ? Math.round(92 + rand * 7.5)
        : Math.round(34 + rand * 48)
      : stressMode
        ? Math.round(58 + rand * 30)
        : Math.round(12 + rand * 34);
    const freqGhz = isP
      ? Number((stressMode ? 4.9 + rand * 0.4 : 3.4 + rand * 1.4).toFixed(2))
      : Number((stressMode ? 3.2 + rand * 0.6 : 2.1 + rand * 1.1).toFixed(2));
    cores.push({
      id: `core-${i}`,
      label: `C${i}`,
      kind: isP ? "P" : "E",
      load,
      freqGhz,
    });
  }
  return cores;
}

function buildHistorySeries(length: number, base: number, amp: number, seed: number): number[] {
  const series: number[] = [];
  for (let i = 0; i < length; i += 1) {
    const wave = Math.sin(i * 0.55 + seed) * amp * 0.6 + (seededWave(i, seed) - 0.5) * amp;
    series.push(Math.max(4, Math.min(99, Math.round(base + wave))));
  }
  return series;
}

function computeAverageLoad(cores: CpuCoreEntry[]): number {
  if (cores.length === 0) return 0;
  return Number((cores.reduce((acc, c) => acc + c.load, 0) / cores.length).toFixed(1));
}

/* -------------------------------------------------------------------------- */
/*                                 Registry                                   */
/* -------------------------------------------------------------------------- */

export const P7_REGISTRY_ENTRIES: RegistryEntry[] = [
  {
    id: "core-load-matrix",
    name: "CoreLoadMatrix",
    zhName: "多核 CPU 负载矩阵",
    category: "data",
    description:
      "面向多核工作站与深空计算集群的 P/E 异构核心负载热谱矩阵，支持 8/16/32 核自适应网格、四级双通道光谱标识（低温 / 标准 / 高热 / 超新星过载）、双层 CPU 历史波形图与 Top-Layer 悬浮详情气泡。",
    fileName: "core-load-matrix.tsx",
    loadSource: raw(() => import("@/components/star-ui/core-load-matrix.tsx?raw")),
    usageCode: `import { CoreLoadMatrix } from "@/components/star-ui";

export function ClusterCpuPanel({ cores, history, systemHistory }) {
  return (
    <CoreLoadMatrix
      title="恒星集群核心负载矩阵"
      modelName="Orion-X16 · 8P + 8E"
      cores={cores}
      clockGhz={4.6}
      processCount={312}
      history={history}
      systemHistory={systemHistory}
    />
  );
}`,
    controls: [
      {
        key: "coreCount",
        label: "核心数量",
        type: "select",
        options: [
          { label: "8 核 (4P + 4E)", value: "8" },
          { label: "16 核 (8P + 8E)", value: "16" },
          { label: "32 核 (16P + 16E)", value: "32" },
        ],
        defaultValue: "16",
      },
      { key: "stressMode", label: "压力测试 (P 核 ≥ 92%)", type: "boolean", defaultValue: false },
      { key: "showHistory", label: "显示历史负载波形", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => {
      const coreCount = Number(p.coreCount);
      const stressMode = Boolean(p.stressMode);
      const showHistory = Boolean(p.showHistory);
      const cores = buildDemoCores(coreCount, stressMode);
      const totalLoad = computeAverageLoad(cores);
      const systemLoad = Number((stressMode ? 24.6 : 11.4).toFixed(1));
      const pCount = Math.floor(coreCount / 2);
      const eCount = coreCount - pCount;

      return (
        <div className="w-full max-w-3xl min-w-0">
          <CoreLoadMatrix
            title="恒星集群核心负载矩阵"
            modelName={`Orion-X${coreCount} · ${pCount}P + ${eCount}E`}
            cores={cores}
            totalLoad={totalLoad}
            systemLoad={systemLoad}
            clockGhz={stressMode ? 5.18 : 4.24}
            processCount={stressMode ? 486 : 312}
            history={showHistory ? buildHistorySeries(24, stressMode ? 88 : 44, stressMode ? 14 : 26, stressMode ? 7.3 : 1.9) : undefined}
            systemHistory={
              showHistory ? buildHistorySeries(24, stressMode ? 24 : 11, stressMode ? 10 : 8, stressMode ? 12.1 : 5.2) : undefined
            }
          />
        </div>
      );
    },
  },
  {
    id: "gpu-reactor-gauge",
    name: "GpuReactorGauge",
    zhName: "GPU 反应堆双环仪表",
    category: "data",
    description:
      "双同心弧形 GPU 遥测仪表：外环映射核心算力利用率，内环映射显存占用，内置 20 分度星盘刻度、热阈值红巨星过热告警、功耗进度条、频率 / 风扇读数及近期负载 sparkline 曲线。",
    fileName: "gpu-reactor-gauge.tsx",
    loadSource: raw(() => import("@/components/star-ui/gpu-reactor-gauge.tsx?raw")),
    usageCode: `import { GpuReactorGauge } from "@/components/star-ui";

export function PrimaryGpuCard() {
  return (
    <GpuReactorGauge
      slotLabel="PCIe 5.0 ×16 · SLOT 0"
      gpu={{
        name: "DeepSpace RTX-5090D",
        utilization: 64,
        vramUsedGb: 16.4,
        vramTotalGb: 24,
        temperatureC: 68,
        powerWatts: 382,
        powerLimitWatts: 575,
        clockMhz: 2610,
        fanRpm: 1680,
      }}
    />
  );
}`,
    controls: [
      { key: "utilization", label: "算力利用率 (%)", type: "range", min: 0, max: 100, step: 1, defaultValue: 64 },
      { key: "temperatureC", label: "核心温度 (°C)", type: "range", min: 40, max: 95, step: 1, defaultValue: 68 },
      { key: "vramUsedGb", label: "显存已用 (GB)", type: "range", min: 2, max: 24, step: 0.2, defaultValue: 16.4 },
    ],
    renderPreview: (p) => {
      const utilization = Number(p.utilization);
      const temperatureC = Number(p.temperatureC);
      const vramUsedGb = Number(p.vramUsedGb);
      const gpu: GpuTelemetryMetrics = {
        name: "DeepSpace RTX-5090D",
        utilization,
        vramUsedGb,
        vramTotalGb: 24,
        temperatureC,
        tempThresholdC: 80,
        powerWatts: Math.round(96 + (utilization / 100) * 468),
        powerLimitWatts: 575,
        clockMhz: Math.round(1180 + (utilization / 100) * 1680),
        fanRpm: Math.round(920 + Math.max(0, temperatureC - 40) * 34),
        history: buildHistorySeries(22, utilization, 18, 3.4),
      };

      return (
        <div className="w-full max-w-md min-w-0">
          <GpuReactorGauge gpu={gpu} slotLabel="PCIe 5.0 ×16 · SLOT 0" />
        </div>
      );
    },
  },
  {
    id: "compute-telemetry-bar",
    name: "ComputeTelemetryBar",
    zhName: "算力遥测胶囊条与监控舱",
    category: "data",
    description:
      "整合 ComputeTelemetryBar（可展开式顶栏遥测胶囊）、MemorySpectrumBar（多段内存光谱分布与 Swap 监测）及 SystemResourceMonitor（CPU + GPU + 内存一体化主机监控舱）。",
    fileName: "compute-telemetry-bar.tsx",
    loadSource: raw(() => import("@/components/star-ui/compute-telemetry-bar.tsx?raw")),
    usageCode: `import { ComputeTelemetryBar, MemorySpectrumBar } from "@/components/star-ui";

export function HeaderTelemetry() {
  return (
    <ComputeTelemetryBar
      hostLabel="ORION-GPU-01"
      cpuPct={42}
      gpuPct={68}
      vramUsedGb={16.4}
      vramTotalGb={24}
      memUsedGb={41.2}
      memTotalGb={64}
      tempC={68}
      expandable
    />
  );
}`,
    controls: [
      {
        key: "view",
        label: "视图模式",
        type: "select",
        options: [
          { label: "紧凑胶囊条 (compact)", value: "compact" },
          { label: "内存光谱条 (memory)", value: "memory" },
          { label: "主机监控舱 (monitor)", value: "monitor" },
        ],
        defaultValue: "compact",
      },
      { key: "stressMode", label: "压力测试 (过载告警)", type: "boolean", defaultValue: false },
      { key: "expandable", label: "胶囊可展开详情气泡", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => {
      const view = p.view as "monitor" | "memory" | "compact";
      const stressMode = Boolean(p.stressMode);
      const expandable = Boolean(p.expandable);

      const cores = buildDemoCores(16, stressMode);
      const cpuPct = computeAverageLoad(cores);
      const activeGb = stressMode ? 33.8 : 21.6;
      const wiredGb = stressMode ? 12.6 : 9.4;
      const compressedGb = stressMode ? 8.2 : 3.2;
      const cachedGb = stressMode ? 4.8 : 7.0;
      const memUsedGb = Number((activeGb + wiredGb + compressedGb + cachedGb).toFixed(1));
      const pressure: MemoryPressure = stressMode ? "critical" : "nominal";
      const gpu: GpuTelemetryMetrics = {
        name: "DeepSpace RTX-5090D",
        utilization: stressMode ? 94 : 64,
        vramUsedGb: stressMode ? 22.8 : 16.4,
        vramTotalGb: 24,
        temperatureC: stressMode ? 86 : 68,
        tempThresholdC: 80,
        powerWatts: stressMode ? 548 : 386,
        powerLimitWatts: 575,
        clockMhz: stressMode ? 2865 : 2610,
        fanRpm: stressMode ? 2480 : 1680,
        history: buildHistorySeries(22, stressMode ? 92 : 64, stressMode ? 8 : 18, stressMode ? 8.2 : 3.4),
      };
      const cpuHistory = buildHistorySeries(22, stressMode ? 88 : 44, stressMode ? 12 : 22, stressMode ? 6.1 : 1.7);
      const memHistory = buildHistorySeries(22, stressMode ? 92 : 64, stressMode ? 6 : 12, stressMode ? 4.5 : 2.3);

      if (view === "monitor") {
        return (
          <div className="w-full max-w-4xl min-w-0">
            <SystemResourceMonitor
              hostName="深空算力主机 · ORION-GPU-01"
              subtitle="16-Core P/E Matrix · 64 GB Unified Memory · PCIe 5.0"
              cpu={{
                cores,
                modelName: "Orion-X16 · 8P + 8E",
                totalLoad: cpuPct,
                systemLoad: stressMode ? 24.4 : 11.2,
                clockGhz: stressMode ? 5.18 : 4.24,
                processCount: stressMode ? 486 : 312,
                history: cpuHistory,
                systemHistory: buildHistorySeries(22, stressMode ? 24 : 11, 8, 5.2),
              }}
              gpu={gpu}
              memory={{
                title: "统一内存光谱分布",
                totalGb: 64,
                activeGb,
                wiredGb,
                compressedGb,
                cachedGb,
                swapUsedGb: stressMode ? 9.4 : 1.8,
                swapTotalGb: 16,
                pressure,
                history: memHistory,
              }}
            />
          </div>
        );
      }

      if (view === "memory") {
        return (
          <div className="w-full max-w-3xl min-w-0">
            <MemorySpectrumBar
              title="统一内存光谱分布"
              totalGb={64}
              activeGb={activeGb}
              wiredGb={wiredGb}
              compressedGb={compressedGb}
              cachedGb={cachedGb}
              swapUsedGb={stressMode ? 9.4 : 1.8}
              swapTotalGb={16}
              pressure={pressure}
              history={memHistory}
            />
          </div>
        );
      }

      return (
        <div className="flex w-full max-w-2xl min-w-0 flex-col items-center gap-3">
          <ComputeTelemetryBar
            hostLabel="ORION-GPU-01"
            cpuPct={cpuPct}
            gpuPct={gpu.utilization}
            vramUsedGb={gpu.vramUsedGb}
            vramTotalGb={gpu.vramTotalGb}
            memUsedGb={memUsedGb}
            memTotalGb={64}
            tempC={gpu.temperatureC}
            cpuHistory={cpuHistory}
            gpuHistory={gpu.history}
            memHistory={memHistory}
            expandable={expandable}
          />
          <p className="text-center text-[12px] text-[var(--star-text-faint)]">
            {expandable
              ? "点击遥测胶囊可展开 Top-Layer 实时负载与温度详情气泡"
              : "已切换为纯展示紧凑态（expandable = false）"}
          </p>
        </div>
      );
    },
  },
];
