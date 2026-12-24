import { RefreshCw, RotateCcw, ShieldAlert, ArrowLeft } from "lucide-react";

import type { RegistryEntry } from "./registry";
import {
  PulsarStatus,
  SignalStrength,
  type PulsarStatusType,
  type PulsarStatusVariant,
} from "@/components/star-ui/pulsar-status";
import {
  ObservatoryStatusBoard,
  PulsarUptimeStrip,
  type UptimeDayEntry,
  type UptimeServiceItem,
} from "@/components/star-ui/pulsar-uptime-strip";
import {
  MissionResult,
  type MissionResultDiagnostic,
  type MissionResultStatus,
} from "@/components/star-ui/mission-result";
import { StarButton } from "@/components/star-ui/star-button";
import { useStarToast } from "@/components/star-ui/supernova-toast";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

/* -------------------------------------------------------------------------- */
/*                                 Demo Data                                  */
/* -------------------------------------------------------------------------- */

const STATUS_NODES: Array<{
  id: string;
  name: string;
  sector: string;
  status: PulsarStatusType;
  latencyMs?: number;
  snrDb: number;
}> = [
  { id: "n1", name: "织女中继站", sector: "VEGA-L2", status: "operational", latencyMs: 18, snrDb: 28 },
  { id: "n2", name: "猎户光谱阵", sector: "ORI-04", status: "degraded", latencyMs: 142, snrDb: 11 },
  { id: "n3", name: "天蝎射电塔", sector: "SCO-09", status: "outage", snrDb: -2 },
  { id: "n4", name: "北极星校准环", sector: "POL-01", status: "maintenance", latencyMs: 36, snrDb: 19 },
  { id: "n5", name: "半人马星表镜", sector: "CEN-07", status: "syncing", latencyMs: 54, snrDb: 21 },
  { id: "n6", name: "南冕归档舱", sector: "CRA-12", status: "offline", snrDb: 0 },
];

function buildUptimeDays(
  totalDays: number,
  incidents: Record<
    number,
    { status: UptimeDayEntry["status"]; uptimePct: number; downtimeMinutes?: number; incident?: string }
  >,
): UptimeDayEntry[] {
  const base = new Date(2026, 11, 24);
  const entries: UptimeDayEntry[] = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const date = `${yyyy}-${mm}-${dd}`;
    const override = incidents[i];
    if (override) {
      entries.push({ date, ...override });
    } else {
      entries.push({ date, status: "operational", uptimePct: 100 });
    }
  }
  return entries;
}

function buildObservatoryServices(totalDays: number): UptimeServiceItem[] {
  return [
    {
      id: "vega-relay",
      name: "织女深空光通信中继",
      region: "L2 · VEGA-01",
      status: "operational",
      latencyMs: 18,
      days: buildUptimeDays(totalDays, {
        11: {
          status: "maintenance",
          uptimePct: 100,
          downtimeMinutes: 14,
          incident: "例行激光反射镜相位校准",
        },
      }),
    },
    {
      id: "alma-correlator",
      name: "ALMA 干涉相关器集群",
      region: "地面 · CHL-02",
      status: "degraded",
      latencyMs: 96,
      days: buildUptimeDays(totalDays, {
        4: {
          status: "degraded",
          uptimePct: 97.6,
          downtimeMinutes: 35,
          incident: "大气水汽扰动导致基线信噪比波动",
        },
        21: {
          status: "maintenance",
          uptimePct: 100,
          downtimeMinutes: 10,
          incident: "低温接收机固件热更新",
        },
      }),
    },
    {
      id: "fits-archive",
      name: "FITS 星表归档存储阵",
      region: "轨道 · ARC-03",
      status: "operational",
      latencyMs: 24,
      days: buildUptimeDays(totalDays, {}),
    },
  ];
}

const RESULT_DIAGNOSTICS: Record<MissionResultStatus, MissionResultDiagnostic[]> = {
  success: [
    { label: "执行节点", value: "VEGA-L2-A04", mono: true, tone: "accent" },
    { label: "校准帧数", value: "32 帧 · 0 丢包", tone: "success" },
    { label: "总耗时", value: "1.42 s", mono: true },
  ],
  pending: [
    { label: "队列位次", value: "#03 / 12", mono: true, tone: "accent" },
    { label: "值班站", value: "紫金山 · 盱眙", tone: "default" },
    { label: "预计开始", value: "21:35 CST", mono: true },
  ],
  warning: [
    { label: "受影响链路", value: "ORI-04 窄带通道", tone: "warning" },
    { label: "当前信噪比", value: "11.4 dB", mono: true, tone: "warning" },
    { label: "降级策略", value: "已切换至备用中继" },
  ],
  error: [
    { label: "错误域", value: "telemetry.ingest", mono: true, tone: "danger" },
    { label: "重试次数", value: "3 / 3 已耗尽", mono: true, tone: "warning" },
    { label: "上游节点", value: "SCO-09 (无响应)", tone: "danger" },
  ],
  "403": [
    { label: "当前凭证", value: "observer-ro", mono: true },
    { label: "所需级别", value: "flight-director", mono: true, tone: "warning" },
    { label: "目标星区", value: "L2 主控台", tone: "danger" },
  ],
  "404": [
    { label: "请求路径", value: "/catalog/ngc-99999", mono: true },
    { label: "星表版本", value: "DR3 · 2026.12", mono: true, tone: "accent" },
    { label: "建议操作", value: "核对赤经 / 编号后重试" },
  ],
  "500": [
    { label: "异常服务", value: "correlator-core-02", mono: true, tone: "danger" },
    { label: "节点负载", value: "98.4% (过载保护)", mono: true, tone: "warning" },
    { label: "追踪状态", value: "已上报遥测日志", tone: "accent" },
  ],
};

const RESULT_TECHNICAL_DETAILS: Record<MissionResultStatus, string> = {
  success: `POST /api/v1/missions/sync-ephemeris 200 OK\ntrace_id: st_94c8f10a2b7e\nchecksum: sha256:9f2a8c...d41b\nelapsed_ms: 1420`,
  pending: `QUEUE star.schedule.high\ntrace_id: st_72a4b90e1c3f\nawaiting_approval: duty_officer_l2\nestimated_window: 2026-12-24T13:35:00Z`,
  warning: `WARN telemetry_snr_below_threshold\ntrace_id: st_61e3d84f9a20\nchannel: ORI-04/Ha-656\nsnr_db: 11.4 (nominal >= 16.0)\nfallback_relay: VEGA-L2`,
  error: `ERR_UPSTREAM_TIMEOUT: SCO-09 did not respond within 5000ms\ntrace_id: st_48b7c21d5e91\nretries: 3\nendpoint: grpc://sco-09.array.local:8443`,
  "403": `HTTP 403 Forbidden\ntrace_id: st_35f9a62c8d44\nprincipal: obs_token_read_only\nrequired_scope: console:l2:write`,
  "404": `HTTP 404 Not Found\ntrace_id: st_19d2e75b4f08\nresource: /catalog/ngc-99999\nindex_snapshot: gaia-dr3-2026-12`,
  "500": `HTTP 500 Internal Server Error\ntrace_id: st_88f2a9c4e10d\nservice: correlator-core-02.vega\nexception: QueueSaturationError(depth=4096, limit=4096)\nstack:\n  at CorrelatorPool.enqueue (pool.ts:184)\n  at DispatchRouter.handle (router.ts:92)`,
};

const RESULT_TRACE_IDS: Record<MissionResultStatus, string> = {
  success: "st_94c8f10a2b7e",
  pending: "st_72a4b90e1c3f",
  warning: "st_61e3d84f9a20",
  error: "st_48b7c21d5e91",
  "403": "st_35f9a62c8d44",
  "404": "st_19d2e75b4f08",
  "500": "st_88f2a9c4e10d",
};

function MissionResultDemo({
  status,
  showDiagnostics,
  showTechnicalDetails,
}: {
  status: MissionResultStatus;
  showDiagnostics: boolean;
  showTechnicalDetails: boolean;
}) {
  const { notify } = useStarToast();
  const isErrorLike = status === "error" || status === "500" || status === "warning";

  return (
    <div className="w-full max-w-3xl min-w-0">
      <MissionResult
        status={status}
        traceId={RESULT_TRACE_IDS[status]}
        diagnostics={showDiagnostics ? RESULT_DIAGNOSTICS[status] : undefined}
        technicalDetails={showTechnicalDetails ? RESULT_TECHNICAL_DETAILS[status] : undefined}
        primaryAction={
          <StarButton
            variant={isErrorLike ? "orbit" : "nebula"}
            size="sm"
            leftIcon={
              status === "403" ? (
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              )
            }
            onClick={() =>
              notify({
                title: status === "403" ? "已提交权限申请" : "已触发重试指令",
                description: `追踪号：${RESULT_TRACE_IDS[status]}`,
                tone: status === "success" ? "success" : "info",
              })
            }
          >
            {status === "403" ? "申请访问授权" : status === "404" ? "重新检索星表" : "重试当前指令"}
          </StarButton>
        }
        secondaryAction={
          <StarButton
            variant="glass"
            size="sm"
            leftIcon={
              status === "500" ? (
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              )
            }
            onClick={() =>
              notify({
                title: "已返回观测中枢",
                tone: "info",
              })
            }
          >
            {status === "500" ? "切换备用节点" : "返回观测中枢"}
          </StarButton>
        }
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Registry                                   */
/* -------------------------------------------------------------------------- */

export const P6_REGISTRY_ENTRIES: RegistryEntry[] = [
  {
    id: "pulsar-status",
    name: "PulsarStatus",
    zhName: "脉冲星状态信标",
    category: "core",
    description:
      "6 种语义化天体微图标状态信标（运行正常 / 性能降级 / 服务中断 / 维护中 / 同步中 / 已离线），支持 inline、pill、coordinate 三种变体与 4 格 SignalStrength 信噪比信号条。",
    fileName: "pulsar-status.tsx",
    loadSource: raw(() => import("@/components/star-ui/pulsar-status.tsx?raw")),
    usageCode: `import { PulsarStatus, SignalStrength } from "@/components/star-ui";

export function NodeTelemetryRow() {
  return (
    <div className="flex items-center gap-4">
      <PulsarStatus status="operational" variant="pill" latencyMs={18} />
      <SignalStrength snrDb={28} showValue />
    </div>
  );
}`,
    controls: [
      {
        key: "status",
        label: "节点状态",
        type: "select",
        options: [
          { label: "运行正常 (operational)", value: "operational" },
          { label: "性能降级 (degraded)", value: "degraded" },
          { label: "服务中断 (outage)", value: "outage" },
          { label: "维护中 (maintenance)", value: "maintenance" },
          { label: "同步中 (syncing)", value: "syncing" },
          { label: "已离线 (offline)", value: "offline" },
        ],
        defaultValue: "operational",
      },
      {
        key: "variant",
        label: "外观变体",
        type: "select",
        options: [
          { label: "行内 (inline)", value: "inline" },
          { label: "胶囊 (pill)", value: "pill" },
          { label: "坐标铭牌 (coordinate)", value: "coordinate" },
        ],
        defaultValue: "inline",
      },
      { key: "pulse", label: "呼吸脉冲", type: "boolean", defaultValue: true },
      { key: "showSignal", label: "显示信噪比信号条", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => {
      const status = p.status as PulsarStatusType;
      const variant = p.variant as PulsarStatusVariant;
      const pulse = Boolean(p.pulse);
      const showSignal = Boolean(p.showSignal);

      return (
        <div className="flex w-full max-w-2xl min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] px-5 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <PulsarStatus status={status} variant={variant} pulse={pulse} latencyMs={18} size="md" />
            </div>
            {showSignal ? <SignalStrength snrDb={28} showValue label="链路信噪比" /> : null}
          </div>

          <div className="overflow-x-auto rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)]">
            <div className="grid min-w-0 grid-cols-1 divide-y divide-[var(--star-hairline)] sm:grid-cols-2 sm:divide-y-0">
              {STATUS_NODES.map((node) => (
                <div
                  key={node.id}
                  className="flex min-w-0 items-center justify-between gap-3 px-4 py-3 sm:border-b sm:border-[var(--star-hairline)] sm:odd:border-r sm:[&:nth-last-child(-n+2)]:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[var(--star-text)]">
                      {node.name}
                    </p>
                    <p className="font-star-mono text-[11px] text-[var(--star-text-faint)]">
                      {node.sector}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <PulsarStatus
                      status={node.status}
                      variant={variant}
                      pulse={pulse}
                      latencyMs={node.latencyMs}
                      size="sm"
                    />
                    {showSignal ? <SignalStrength snrDb={node.snrDb} size="sm" /> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    id: "pulsar-uptime-strip",
    name: "PulsarUptimeStrip",
    zhName: "脉冲星 SLA 可用性条带",
    category: "data",
    description:
      "支持 30/60/90 天窗口的响应式 SLA 可用性条带与 ObservatoryStatusBoard 多节点状态看板，内置双通道故障纹理、漫游键盘导航与 Top-Layer 悬浮详情气泡。",
    fileName: "pulsar-uptime-strip.tsx",
    loadSource: raw(() => import("@/components/star-ui/pulsar-uptime-strip.tsx?raw")),
    usageCode: `import { ObservatoryStatusBoard, PulsarUptimeStrip } from "@/components/star-ui";

export function ArrayHealth({ services }) {
  return (
    <ObservatoryStatusBoard
      title="深空观测阵列健康度"
      services={services}
      snrDb={28}
      updatedAt="刚刚"
    />
  );
}`,
    controls: [
      {
        key: "days",
        label: "采样窗口 (天)",
        type: "select",
        options: [
          { label: "近 30 天", value: "30" },
          { label: "近 60 天", value: "60" },
          { label: "近 90 天", value: "90" },
        ],
        defaultValue: "30",
      },
      { key: "showBoard", label: "多节点阵列看板模式", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => {
      const totalDays = Number(p.days);
      const showBoard = Boolean(p.showBoard);
      const services = buildObservatoryServices(totalDays);

      return (
        <div className="w-full max-w-3xl min-w-0">
          {showBoard ? (
            <ObservatoryStatusBoard
              title="深空观测阵列态势"
              services={services}
              snrDb={28}
              updatedAt="刚刚"
            />
          ) : (
            <div className="rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-surface)] p-5">
              <PulsarUptimeStrip
                name={services[1].name}
                region={services[1].region}
                status={services[1].status}
                latencyMs={services[1].latencyMs}
                days={services[1].days}
                startLabel={`${totalDays} 天前`}
                endLabel="今日"
              />
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: "mission-result",
    name: "MissionResult",
    zhName: "任务结果与异常页舱",
    category: "overlays",
    description:
      "覆盖 success / pending / warning / error / 403 / 404 / 500 七种状态的深空结果与诊断面板，内置定制天体徽章、可复制追踪号、双通道诊断栅格与原生可折叠技术详情。",
    fileName: "mission-result.tsx",
    loadSource: raw(() => import("@/components/star-ui/mission-result.tsx?raw")),
    usageCode: `import { MissionResult, StarButton } from "@/components/star-ui";

export function ServerErrorState() {
  return (
    <MissionResult
      status="500"
      traceId="st_88f2a9c4e10d"
      diagnostics={[{ label: "异常服务", value: "correlator-core-02", mono: true, tone: "danger" }]}
      technicalDetails="HTTP 500 Internal Server Error"
      primaryAction={<StarButton variant="orbit">重试当前指令</StarButton>}
    />
  );
}`,
    controls: [
      {
        key: "status",
        label: "结果状态",
        type: "select",
        options: [
          { label: "成功 (success)", value: "success" },
          { label: "审核中 (pending)", value: "pending" },
          { label: "告警 (warning)", value: "warning" },
          { label: "失败 (error)", value: "error" },
          { label: "权限受限 (403)", value: "403" },
          { label: "未收录 (404)", value: "404" },
          { label: "服务过载 (500)", value: "500" },
        ],
        defaultValue: "500",
      },
      { key: "showDiagnostics", label: "显示诊断摘要栅格", type: "boolean", defaultValue: true },
      { key: "showTechnicalDetails", label: "显示技术详情折叠面板", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <MissionResultDemo
        status={p.status as MissionResultStatus}
        showDiagnostics={Boolean(p.showDiagnostics)}
        showTechnicalDetails={Boolean(p.showTechnicalDetails)}
      />
    ),
  },
];
