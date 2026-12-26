import React, { useState } from "react";
import { Compass, Orbit, Radio, Search, Sparkles, Star, Telescope } from "lucide-react";

import { STAR_THEMES, useStarTheme, type StarThemeMeta } from "@/components/star-ui/star-provider";
import { Starfield } from "@/components/star-ui/starfield";
import { MeteorShower } from "@/components/star-ui/meteor-shower";
import { NebulaBackdrop } from "@/components/star-ui/nebula-backdrop";
import { DeepSpaceShader } from "@/components/star-ui/deep-space-shader";
import { AuroraCurtain } from "@/components/star-ui/aurora-curtain";
import { StarCursor } from "@/components/star-ui/star-cursor";
import { SpacetimeGrid } from "@/components/star-ui/spacetime-grid";

import { StarButton } from "@/components/star-ui/star-button";
import { StarCard } from "@/components/star-ui/star-card";
import { StarInput } from "@/components/star-ui/star-input";
import { StarBadge, StarCountBadge, type StarBadgeSize } from "@/components/star-ui/star-badge";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import { WarpDialog } from "@/components/star-ui/warp-dialog";
import { StarTooltip } from "@/components/star-ui/star-tooltip";
import { useStarToast } from "@/components/star-ui/supernova-toast";
import { LunarSlider } from "@/components/star-ui/lunar-slider";
import { StarCommand } from "@/components/star-ui/star-command";
import { SpectralBar } from "@/components/star-ui/spectral-bar";
import { CometScrollTrack } from "@/components/star-ui/comet-scroll-track";

import { HyperspaceWarp, type HyperspaceWarpVariant } from "@/components/star-ui/hyperspace-warp";
import { BlackHoleDropzone, type BlackHoleUploadItem } from "@/components/star-ui/black-hole-dropzone";
import { SolarOrb, type SolarOrbStatus } from "@/components/star-ui/solar-orb";
import { AstrolabeDial } from "@/components/star-ui/astrolabe-dial";
import { PulsarChart } from "@/components/star-ui/pulsar-chart";
import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";
import { OrbitLoader } from "@/components/star-ui/orbit-loader";
import { CelestialDock } from "@/components/star-ui/celestial-dock";
import { TelemetryCard } from "@/components/star-ui/telemetry-card";
import { StarDivider } from "@/components/star-ui/star-divider";
import { SaturnRingGauge } from "@/components/star-ui/saturn-ring-gauge";
import { BinaryTransfer, type BinaryTransferStatus } from "@/components/star-ui/binary-transfer";
import { CelestialGlobe } from "@/components/star-ui/celestial-globe";
import { OrrerySchedule } from "@/components/star-ui/orrery-schedule";
import {
  EclipseAvatar,
  EclipseAvatarGroup,
  EclipseTransition,
  type EclipseAvatarSize,
  type EclipseAvatarStatus,
} from "@/components/star-ui/eclipse-corona";
import { P0_REGISTRY_ENTRIES } from "./registry-p0";
import { P1_REGISTRY_ENTRIES } from "./registry-p1";
import { P2_REGISTRY_ENTRIES } from "./registry-p2";
import { P3_REGISTRY_ENTRIES } from "./registry-p3";
import { P6_REGISTRY_ENTRIES } from "./registry-p6";
import { P7_REGISTRY_ENTRIES } from "./registry-p7";
import { P9_REGISTRY_ENTRIES } from "./registry-p9";
import { P11_NODE_REGISTRY } from "./registry-p11-nodes";

export type ComponentCategory =
  | "ambient"
  | "core"
  | "forms"
  | "overlays"
  | "data"
  | "ai"
  | "motion"
  | "signature";

export type PropControl =
  | {
      key: string;
      label: string;
      type: "select";
      options: Array<{ label: string; value: string }>;
      defaultValue: string;
    }
  | {
      key: string;
      label: string;
      type: "boolean";
      defaultValue: boolean;
    }
  | {
      key: string;
      label: string;
      type: "range";
      min: number;
      max: number;
      step: number;
      defaultValue: number;
    };

export interface RegistryEntry {
  id: string;
  name: string;
  zhName: string;
  category: ComponentCategory;
  description: string;
  fileName: string;
  loadSource: () => Promise<string>;
  usageCode: string;
  controls: PropControl[];
  renderPreview: (props: Record<string, string | boolean | number>) => React.ReactNode;
}

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

function WarpDialogDemo({
  closeOnBackdrop,
  variant,
  tone,
  size,
}: {
  closeOnBackdrop: boolean;
  variant: "default" | "alert";
  tone: "warning" | "danger";
  size: "sm" | "md" | "lg";
}) {
  const { theme, setTheme } = useStarTheme();
  const [open, setOpen] = useState(false);
  const [warping, setWarping] = useState(false);
  const [target, setTarget] = useState<StarThemeMeta | null>(null);

  const currentIdx = STAR_THEMES.findIndex((t) => t.id === theme);
  const nextTheme = STAR_THEMES[(currentIdx + 1) % STAR_THEMES.length];

  const handleWarp = () => {
    setTarget(nextTheme);
    setOpen(false);
    setWarping(true);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <StarButton
        variant={variant === "alert" && tone === "danger" ? "destructive" : "orbit"}
        onClick={() => setOpen(true)}
      >
        {variant === "alert" ? "开启告警确认弹窗" : "开启星门跃迁弹窗"}
      </StarButton>
      <p className="text-[13px] text-[var(--star-text-muted)]">
        {variant === "alert"
          ? "alert 确认模式锁定 role='alertdialog'，默认禁止点击背景误关"
          : "弹窗展开自带星环波纹，点击「立即跃迁」触发全屏超空间跳转"}
      </p>
      <WarpDialog
        open={open}
        onOpenChange={setOpen}
        variant={variant}
        tone={variant === "alert" ? tone : undefined}
        size={size}
        title={
          variant === "alert"
            ? tone === "danger"
              ? "确认清除当前观测航道？"
              : "检测到高能耀斑扰动"
            : `确认跃迁至 ${nextTheme.zhName}`
        }
        description={
          variant === "alert"
            ? "该操作将影响当前轨道的实时同步状态，请谨慎确认。"
            : `目标星域：${nextTheme.name}，跃迁通道已完成引力校准。`
        }
        closeOnBackdrop={variant === "alert" ? false : closeOnBackdrop}
        footer={
          <>
            <StarButton variant="glass" size="sm" onClick={() => setOpen(false)}>
              {variant === "alert" ? "取消" : "保持当前轨道"}
            </StarButton>
            <StarButton
              variant={variant === "alert" && tone === "danger" ? "destructive" : "nebula"}
              size="sm"
              onClick={variant === "alert" ? () => setOpen(false) : handleWarp}
            >
              {variant === "alert" ? "确认执行" : "立即跃迁"}
            </StarButton>
          </>
        }
      >
        <p className="text-[var(--star-text-muted)]">
          基于原生 <code className="font-star-mono text-[var(--star-spark)]">&lt;dialog&gt;</code>{" "}
          实现，配合 <code className="font-star-mono text-[var(--star-spark)]">HyperspaceWarp</code>{" "}
          在能量峰值无缝切换整站星域主题。
        </p>
      </WarpDialog>

      <HyperspaceWarp
        active={warping}
        mode="fullscreen"
        targetLabel={target ? `已抵达 · ${target.zhName} ${target.name}` : undefined}
        onPeak={() => {
          if (target) setTheme(target.id);
        }}
        onComplete={() => {
          setWarping(false);
          setTarget(null);
        }}
      />
    </div>
  );
}

function HyperspaceWarpDemo({
  durationMs,
  mode,
  variant,
}: {
  durationMs: number;
  mode: "fullscreen" | "contained";
  variant: HyperspaceWarpVariant;
}) {
  const { theme, setTheme } = useStarTheme();
  const [warping, setWarping] = useState(false);
  const [switchTheme, setSwitchTheme] = useState(false);
  const [target, setTarget] = useState<StarThemeMeta | null>(null);

  const currentIdx = STAR_THEMES.findIndex((t) => t.id === theme);
  const nextTheme = STAR_THEMES[(currentIdx + 1) % STAR_THEMES.length];

  return (
    <div className="relative flex h-72 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)] p-6 text-center">
      <Starfield className="absolute inset-0" density={0.9} showMilkyWay interactive={false} />
      <div className="relative z-10 flex flex-col items-center gap-3">
        <p className="font-star-display text-xl font-medium text-[var(--star-text)]">
          WebGL2 相对论跃迁引擎
        </p>
        <p className="max-w-sm text-[13px] text-[var(--star-text-muted)]">
          无缝 3D 体积等离子虫洞、多普勒色散星柱、微震蓄能与抵达急刹。
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <StarButton
            variant="orbit"
            size="sm"
            onClick={() => {
              setSwitchTheme(false);
              setTarget(null);
              setWarping(true);
            }}
            disabled={warping}
          >
            启动跃迁预览
          </StarButton>
          <StarButton
            variant="nebula"
            size="sm"
            onClick={() => {
              setSwitchTheme(true);
              setTarget(nextTheme);
              setWarping(true);
            }}
            disabled={warping}
          >
            跃迁至 {nextTheme.zhName}
          </StarButton>
        </div>
      </div>

      <HyperspaceWarp
        active={warping}
        durationMs={durationMs}
        mode={switchTheme ? "fullscreen" : mode}
        variant={variant}
        targetLabel={target ? `已抵达 · ${target.zhName} ${target.name}` : undefined}
        onPeak={() => {
          if (switchTheme && target) setTheme(target.id);
        }}
        onComplete={() => {
          setWarping(false);
          setTarget(null);
        }}
      />
    </div>
  );
}

function SupernovaToastDemo({
  tone,
}: {
  tone: "info" | "success" | "warning" | "error";
}) {
  const { notify, promise } = useStarToast();
  const copyMap = {
    info: { title: "星历表已更新", description: "检测到 3 颗近地彗星轨道数据刷新。" },
    success: { title: "跃迁航道校准完成", description: "所有星门引力参数已锁定。" },
    warning: { title: "太阳耀斑活动增强", description: "高频射电链路可能存在轻微干扰。" },
    error: { title: "坐标解析失败", description: "赤经字段超出 00h 至 24h 范围。" },
  };

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <StarButton
          variant="orbit"
          onClick={() =>
            notify({
              ...copyMap[tone],
              tone,
              action: { label: "查看详情", onClick: () => {} },
            })
          }
        >
          触发超新星通知
        </StarButton>
        <StarButton
          variant="glass"
          onClick={() => {
            const task = new Promise<string>((resolve) => {
              window.setTimeout(() => resolve("M31 帧序列校验通过"), 1100);
            });
            void promise(task, {
              loading: "正在同步深空星表…",
              success: (msg) => msg,
              error: "同步失败，请稍后重试",
            });
          }}
        >
          演示异步 Promise 通知
        </StarButton>
      </div>
      <p className="text-[13px] text-[var(--star-text-muted)]">
        弹出时带光环扩散，悬停或聚焦通知可自动暂停倒计时
      </p>
    </div>
  );
}

function LunarSliderDemo({
  size,
  disabled,
  showMarks,
}: {
  size: "sm" | "md" | "lg";
  disabled: boolean;
  showMarks: boolean;
}) {
  const [phase, setPhase] = useState(34);
  return (
    <LunarSlider
      value={phase}
      onChange={setPhase}
      size={size}
      disabled={disabled}
      marks={
        showMarks
          ? [
              { value: 0, label: "新月" },
              { value: 25, label: "上弦" },
              { value: 50, label: "满月" },
              { value: 75, label: "下弦" },
              { value: 100, label: "朔" },
            ]
          : undefined
      }
      className="max-w-md"
    />
  );
}

function AstrolabeDialDemo({ step }: { step: number }) {
  const [deg, setDeg] = useState(45);
  return <AstrolabeDial value={deg} onChange={setDeg} step={step} size={210} />;
}

function StarCommandDemo() {
  const [open, setOpen] = useState(false);
  const { notify } = useStarToast();
  return (
    <div className="flex flex-col items-center gap-3">
      <StarButton variant="glass" leftIcon={<Search className="h-4 w-4" />} onClick={() => setOpen(true)}>
        打开局部命令面板
      </StarButton>
      <p className="text-[13px] text-[var(--star-text-muted)]">
        全站也已挂载 ⌘K / Ctrl+K，可随时搜索全部 {COMPONENT_REGISTRY.length} 个组件
      </p>
      <StarCommand
        open={open}
        onOpenChange={setOpen}
        enableShortcut={false}
        items={[
          {
            id: "cmd-vega",
            label: "定位织女星 Vega",
            subtitle: "RA 18h 36m · Dec +38° 47'",
            group: "恒星坐标",
            icon: <Star className="h-4 w-4" />,
            onSelect: () => notify({ title: "已锁定织女星", description: "RA 18h 36m", tone: "success" }),
          },
          {
            id: "cmd-m31",
            label: "观测仙女座星系 M31",
            subtitle: "RA 00h 42m · Dec +41° 16'",
            group: "深空天体",
            icon: <Telescope className="h-4 w-4" />,
            onSelect: () => notify({ title: "正在转向仙女座 M31", tone: "info" }),
          },
          {
            id: "cmd-pulsar",
            label: "监听脉冲星 CP1919",
            subtitle: "周期 1.337 s",
            group: "射电源",
            icon: <Radio className="h-4 w-4" />,
            onSelect: () => notify({ title: "已接入射电阵列", tone: "info" }),
          },
        ]}
      />
    </div>
  );
}

const SAMPLE_UPLOAD_QUEUE: BlackHoleUploadItem[] = [
  { id: "u1", name: "m31-luminance-stack.fits", size: 48_234_496, progress: 100, status: "done" },
  { id: "u2", name: "orion-ha-656nm-sub04.fits", size: 18_874_368, progress: 64, status: "uploading" },
  { id: "u3", name: "calibration-flat-09.fits", size: 9_437_184, progress: 38, status: "error", error: "校验和超时" },
];

function BlackHoleDemo({
  spinSpeed,
  inclination,
  showQueue,
}: {
  spinSpeed: number;
  inclination: number;
  showQueue: boolean;
}) {
  const { notify } = useStarToast();
  const [queue, setQueue] = useState<BlackHoleUploadItem[]>(SAMPLE_UPLOAD_QUEUE);

  return (
    <BlackHoleDropzone
      spinSpeed={spinSpeed}
      inclination={inclination}
      showQueue={showQueue}
      files={showQueue ? queue : undefined}
      maxSizeBytes={64 * 1024 * 1024}
      onRemoveFile={(id) => setQueue((prev) => prev.filter((item) => item.id !== id))}
      onRetryFile={(id) =>
        setQueue((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, status: "uploading", progress: 45, error: undefined } : item,
          ),
        )
      }
      onConsume={(label) =>
        notify({
          title: "文件已吸入事件视界",
          description: `已处理样本：${label}`,
          tone: "success",
        })
      }
      className="max-w-xl"
    />
  );
}

function CelestialGlobeDemo({
  showConstellations,
  showEcliptic,
  autoRotate,
}: {
  showConstellations: boolean;
  showEcliptic: boolean;
  autoRotate: boolean;
}) {
  const { notify } = useStarToast();
  return (
    <CelestialGlobe
      size={260}
      showConstellations={showConstellations}
      showEcliptic={showEcliptic}
      autoRotate={autoRotate}
      onSelectMarker={(m) =>
        notify({
          title: `已定位 · ${m.zhName ?? m.name}`,
          description: `RA ${m.raHours.toFixed(1)}h · Dec ${m.decDeg >= 0 ? "+" : ""}${m.decDeg.toFixed(1)}°`,
          tone: "info",
        })
      }
      className="max-w-md"
    />
  );
}

function OrreryDemo({
  speed,
  showConjunctions,
}: {
  speed: number;
  showConjunctions: boolean;
}) {
  const { notify } = useStarToast();
  return (
    <OrrerySchedule
      speed={speed}
      showConjunctions={showConjunctions}
      onSelectTask={(t) =>
        notify({
          title: `任务轨道 · ${t.name}`,
          description: `${t.cadence}${t.nextRun ? ` · ${t.nextRun}` : ""}`,
          tone: "success",
        })
      }
      className="max-w-xl"
    />
  );
}

function StarBadgeDemo({
  variant,
  tone,
  size,
  selectable,
  removable,
}: {
  variant: "pulsar" | "spark" | "coordinate";
  tone: "accent" | "emerald" | "amber" | "rose" | "neutral";
  size: StarBadgeSize;
  selectable: boolean;
  removable: boolean;
}) {
  const [selected, setSelected] = useState(true);
  const [visible, setVisible] = useState(true);

  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {visible ? (
        <StarBadge
          variant={variant}
          tone={tone}
          size={size}
          selectable={selectable}
          selected={selectable ? selected : undefined}
          onSelectedChange={selectable ? setSelected : undefined}
          removable={removable}
          onRemove={removable ? () => setVisible(false) : undefined}
        >
          {variant === "coordinate" ? "RA 18h 36m · Dec +38° 47'" : "轨道链路已同步"}
        </StarBadge>
      ) : (
        <StarButton variant="glass" size="sm" onClick={() => setVisible(true)}>
          恢复徽章
        </StarButton>
      )}
      <StarCountBadge count={128} max={99} tone={tone}>
        <span className="rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] px-3 py-1.5 text-[12px] text-[var(--star-text-muted)]">
          遥测通知
        </span>
      </StarCountBadge>
    </div>
  );
}

function EclipseCoronaDemo({
  status,
  size,
  flareAngle,
}: {
  status: EclipseAvatarStatus;
  size: EclipseAvatarSize;
  flareAngle: number;
}) {
  const [active, setActive] = useState(false);
  return (
    <div className="relative flex min-h-[260px] w-full flex-col items-center justify-center gap-5 overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)] p-6">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <EclipseAvatar
          status={status}
          size={size}
          flareAngle={flareAngle}
          initials="SV"
          label={status === "totality" ? "全食钻石环" : status === "partial" ? "日偏食边缘" : "纯日冕流光"}
        />
        <div className="flex flex-col items-center gap-2">
          <EclipseAvatarGroup
            size="sm"
            max={3}
            avatars={[
              { id: "a1", initials: "AL", label: "主控观测员", status: "totality" },
              { id: "a2", src: "https://invalid.example.invalid/avatar.png", initials: "MK", label: "坏链回退示例", status: "partial" },
              { id: "a3", initials: "SY", label: "光谱分析员", status: "corona" },
              { id: "a4", initials: "RN", label: "射电值班员" },
              { id: "a5", initials: "ZH", label: "轨道校准员" },
            ]}
          />
          <span className="text-[11px] text-[var(--star-text-faint)]">
            头像组溢出 + 破图自动回退首字母
          </span>
        </div>
      </div>
      <StarButton variant="orbit" size="sm" onClick={() => setActive(true)} disabled={active}>
        播放容器内全食转场
      </StarButton>
      <EclipseTransition
        active={active}
        mode="contained"
        targetLabel="全食峰值 · 钻石环闪耀"
        onComplete={() => setActive(false)}
      />
    </div>
  );
}

function EclipseSwitchDemo({ disabled }: { disabled: boolean }) {
  const [checked, setChecked] = useState(true);
  return (
    <EclipseSwitch
      checked={checked}
      onChange={setChecked}
      disabled={disabled}
      label={checked ? "星芒照明已开启" : "已进入日蚀静默"}
      description="点击或聚焦后按 Space / Enter 切换"
    />
  );
}

function ConstellationStepperDemo({
  layout,
  showStatusStates,
}: {
  layout: "linear" | "constellation";
  showStatusStates: boolean;
}) {
  const [step, setStep] = useState(1);
  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-5">
      <ConstellationStepper
        layout={layout}
        currentStep={step}
        onStepChange={setStep}
        steps={[
          { id: "s1", title: "校准星盘", description: "载入星域令牌" },
          {
            id: "s2",
            title: "锁定星座",
            description: showStatusStates ? "导星信噪比偏低" : "连接交互原语",
            status: showStatusStates ? "error" : "default",
          },
          {
            id: "s3",
            title: "点燃星轨",
            description: showStatusStates ? "已跳过预检" : "启用分层动效",
            status: showStatusStates ? "skipped" : "default",
          },
          { id: "s4", title: "准备跃迁", description: "交付生产构建" },
        ]}
      />
      <div className="flex items-center gap-2.5">
        <StarButton variant="glass" size="sm" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          上一步
        </StarButton>
        <StarButton variant="orbit" size="sm" disabled={step === 3} onClick={() => setStep((s) => Math.min(3, s + 1))}>
          下一步
        </StarButton>
      </div>
    </div>
  );
}

function CelestialDockDemo() {
  const [active, setActive] = useState("orbit");
  return (
    <div className="flex flex-col items-center gap-4 pt-6">
      <CelestialDock
        items={[
          { id: "compass", label: "星图导航", icon: <Compass className="h-5 w-5" />, active: active === "compass", onClick: () => setActive("compass") },
          { id: "orbit", label: "轨道视图", icon: <Orbit className="h-5 w-5" />, active: active === "orbit", onClick: () => setActive("orbit") },
          { id: "scope", label: "天文望远镜", icon: <Telescope className="h-5 w-5" />, active: active === "scope", onClick: () => setActive("scope") },
          { id: "signal", label: "脉冲信号", icon: <Radio className="h-5 w-5" />, active: active === "signal", onClick: () => setActive("signal") },
          { id: "spark", label: "星尘收藏", icon: <Sparkles className="h-5 w-5" />, active: active === "spark", onClick: () => setActive("spark") },
        ]}
      />
      <p className="text-[13px] text-[var(--star-text-muted)]">移动指针体验磁吸缩放，点击切换激活星点</p>
    </div>
  );
}

export const COMPONENT_REGISTRY: RegistryEntry[] = [
  // Ambient (7)
  {
    id: "starfield",
    name: "Starfield",
    zhName: "光学拟真星场",
    category: "ambient",
    description: "离屏高斯 PSF 恒星精灵 + 银河斜带 + 黑体色温与幂律星等，支持双频大气微闪与缓慢天球漂移。",
    fileName: "starfield.tsx",
    loadSource: raw(() => import("@/components/star-ui/starfield.tsx?raw")),
    usageCode: `import { Starfield } from "@/components/star-ui/starfield";

export function CosmicCanvas() {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-[var(--star-bg)]">
      <Starfield density={1.1} parallaxStrength={20} showMilkyWay drift interactive />
    </div>
  );
}`,
    controls: [
      { key: "density", label: "星点密度", type: "range", min: 0.4, max: 2, step: 0.2, defaultValue: 1.2 },
      { key: "parallaxStrength", label: "视差强度", type: "range", min: 0, max: 40, step: 4, defaultValue: 20 },
      { key: "showMilkyWay", label: "银河斜带与暗尘", type: "boolean", defaultValue: true },
      { key: "drift", label: "天球缓慢漂移", type: "boolean", defaultValue: true },
      { key: "interactive", label: "指针视差联动", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="relative h-72 w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)]">
        <Starfield
          density={Number(p.density)}
          parallaxStrength={Number(p.parallaxStrength)}
          showMilkyWay={Boolean(p.showMilkyWay)}
          drift={Boolean(p.drift)}
          interactive={Boolean(p.interactive)}
        />
      </div>
    ),
  },
  {
    id: "meteor-shower",
    name: "MeteorShower",
    zhName: "大气烧蚀流星雨",
    category: "ambient",
    description: "辐射点微散角、三层锥形电离尾迹、峰值爆亮火流星与灼热火星剥落碎屑。",
    fileName: "meteor-shower.tsx",
    loadSource: raw(() => import("@/components/star-ui/meteor-shower.tsx?raw")),
    usageCode: `import { MeteorShower } from "@/components/star-ui/meteor-shower";

export function MeteorLayer() {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-[var(--star-bg)]">
      <MeteorShower frequency="normal" angle={32} speed={1} bolideChance={0.25} />
    </div>
  );
}`,
    controls: [
      {
        key: "frequency",
        label: "出现频率",
        type: "select",
        options: [
          { label: "稀疏 (low)", value: "low" },
          { label: "适中 (normal)", value: "normal" },
          { label: "密集 (high)", value: "high" },
        ],
        defaultValue: "high",
      },
      { key: "angle", label: "辐射倾角", type: "range", min: 15, max: 65, step: 5, defaultValue: 32 },
      { key: "speed", label: "流星速度", type: "range", min: 0.6, max: 1.8, step: 0.2, defaultValue: 1 },
      { key: "bolideChance", label: "火流星概率", type: "range", min: 0, max: 0.6, step: 0.1, defaultValue: 0.3 },
    ],
    renderPreview: (p) => (
      <div className="relative h-72 w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)]">
        <Starfield className="absolute inset-0" density={0.8} interactive={false} />
        <MeteorShower
          className="absolute inset-0"
          frequency={p.frequency as "low" | "normal" | "high"}
          angle={Number(p.angle)}
          speed={Number(p.speed)}
          bolideChance={Number(p.bolideChance)}
        />
      </div>
    ),
  },
  {
    id: "deep-space-shader",
    name: "DeepSpaceShader",
    zhName: "WebGL2 体积星云",
    category: "ambient",
    description: "零依赖原生 WebGL2 / GLSL ES 3.00 域扭曲 FBM 体积星云、暗尘带与 ACES 色调映射。",
    fileName: "deep-space-shader.tsx",
    loadSource: raw(() => import("@/components/star-ui/deep-space-shader.tsx?raw")),
    usageCode: `import { DeepSpaceShader } from "@/components/star-ui/deep-space-shader";

export function VolumetricSpace() {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-[var(--star-bg)]">
      <DeepSpaceShader speed={1} nebulaIntensity={1.1} starIntensity={1} interactive />
    </div>
  );
}`,
    controls: [
      { key: "speed", label: "星云流动速度", type: "range", min: 0.2, max: 2.5, step: 0.1, defaultValue: 1 },
      { key: "nebulaIntensity", label: "星云浓度", type: "range", min: 0.4, max: 1.8, step: 0.1, defaultValue: 1.1 },
      { key: "starIntensity", label: "星光亮度", type: "range", min: 0.4, max: 1.8, step: 0.1, defaultValue: 1 },
      { key: "interactive", label: "指针视差联动", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="relative h-72 w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)]">
        <DeepSpaceShader
          speed={Number(p.speed)}
          nebulaIntensity={Number(p.nebulaIntensity)}
          starIntensity={Number(p.starIntensity)}
          interactive={Boolean(p.interactive)}
        />
      </div>
    ),
  },
  {
    id: "aurora-curtain",
    name: "AuroraCurtain",
    zhName: "磁力线极光帷幕",
    category: "ambient",
    description: "原生 WebGL2 三层垂直丝绸极光幕，底部亮锐电离边缘随指针微风起伏摆动，离屏自动暂停。",
    fileName: "aurora-curtain.tsx",
    loadSource: raw(() => import("@/components/star-ui/aurora-curtain.tsx?raw")),
    usageCode: `import { AuroraCurtain } from "@/components/star-ui/aurora-curtain";

export function PolarHero() {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-[var(--star-bg)]">
      <AuroraCurtain speed={1} intensity={1.05} interactive />
    </div>
  );
}`,
    controls: [
      { key: "speed", label: "极光摆动速度", type: "range", min: 0.3, max: 2.4, step: 0.1, defaultValue: 1 },
      { key: "intensity", label: "光幕亮度", type: "range", min: 0.5, max: 1.6, step: 0.1, defaultValue: 1.05 },
      { key: "interactive", label: "指针微风牵引", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="relative h-72 w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)]">
        <AuroraCurtain
          speed={Number(p.speed)}
          intensity={Number(p.intensity)}
          interactive={Boolean(p.interactive)}
        />
      </div>
    ),
  },
  {
    id: "nebula-backdrop",
    name: "NebulaBackdrop",
    zhName: "星云极光层",
    category: "ambient",
    description: "纯 CSS 合成层缓动星云氛围光晕，可直接叠放在 Hero 或卡片容器下方。",
    fileName: "nebula-backdrop.tsx",
    loadSource: raw(() => import("@/components/star-ui/nebula-backdrop.tsx?raw")),
    usageCode: `import { NebulaBackdrop } from "@/components/star-ui/nebula-backdrop";

export function HeroGlow() {
  return (
    <section className="relative min-h-[360px] overflow-hidden bg-[var(--star-bg)]">
      <NebulaBackdrop variant="aurora" intensity="balanced" />
    </section>
  );
}`,
    controls: [
      {
        key: "variant",
        label: "光晕构图",
        type: "select",
        options: [
          { label: "地平线 (horizon)", value: "horizon" },
          { label: "极光带 (aurora)", value: "aurora" },
          { label: "星核 (core)", value: "core" },
        ],
        defaultValue: "aurora",
      },
      {
        key: "intensity",
        label: "辉光强度",
        type: "select",
        options: [
          { label: "柔和 (soft)", value: "soft" },
          { label: "均衡 (balanced)", value: "balanced" },
          { label: "浓郁 (intense)", value: "intense" },
        ],
        defaultValue: "intense",
      },
    ],
    renderPreview: (p) => (
      <div className="relative flex h-64 w-full items-center justify-center overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)]">
        <NebulaBackdrop
          variant={p.variant as "horizon" | "aurora" | "core"}
          intensity={p.intensity as "soft" | "balanced" | "intense"}
        />
        <p className="font-star-display relative z-10 text-2xl font-medium text-[var(--star-text)]">
          深空星云氛围光晕
        </p>
      </div>
    ),
  },
  {
    id: "star-cursor",
    name: "StarCursor",
    zhName: "星尘光标彗尾",
    category: "ambient",
    description: "顶层指针星尘拖尾与点击迸发画布，默认仅在 Vivid 澎湃模式或显式开启时启用。",
    fileName: "star-cursor.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-cursor.tsx?raw")),
    usageCode: `import { StarCursor } from "@/components/star-ui/star-cursor";

export function AppRoot() {
  return <StarCursor forceEnabled={false} />;
}`,
    controls: [
      { key: "forceEnabled", label: "在此预览中临时强制开启", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <div className="flex flex-col items-center gap-3 text-center">
        {p.forceEnabled ? <StarCursor forceEnabled /> : null}
        <Sparkles className="h-7 w-7 text-[var(--star-accent)]" aria-hidden="true" />
        <p className="max-w-md text-sm leading-relaxed text-[var(--star-text-muted)]">
          {p.forceEnabled
            ? "已临时激活星尘光标彗尾：在页面任意位置移动指针或点击即可看到星芒迸发。"
            : "默认在标准模式下关闭全屏光标拖尾以保持低干扰；开启上方开关或切换顶部「澎湃」模式即可体验。"}
        </p>
      </div>
    ),
  },
  {
    id: "spacetime-grid",
    name: "SpacetimeGrid",
    zhName: "引力波时空曲率网格",
    category: "ambient",
    description: "高 DPI Canvas 2D 广义相对论时空经纬网，指针压弯质量井，点击触发 LIGO cos(2θ) 四极引力波。",
    fileName: "spacetime-grid.tsx",
    loadSource: raw(() => import("@/components/star-ui/spacetime-grid.tsx?raw")),
    usageCode: `import { SpacetimeGrid } from "@/components/star-ui/spacetime-grid";

export function GravityStage() {
  return (
    <SpacetimeGrid variant="cartesian" massStrength={1} waveAmplitude={1} autoPulse className="h-72 p-6">
      <p>移动鼠标或点击释放四极引力波</p>
    </SpacetimeGrid>
  );
}`,
    controls: [
      {
        key: "variant",
        label: "网格坐标系",
        type: "select",
        options: [
          { label: "笛卡尔经纬 (cartesian)", value: "cartesian" },
          { label: "极坐标径向 (polar)", value: "polar" },
        ],
        defaultValue: "cartesian",
      },
      { key: "massStrength", label: "质量井深度", type: "range", min: 0.4, max: 2, step: 0.2, defaultValue: 1 },
      { key: "waveAmplitude", label: "引力波振幅", type: "range", min: 0.4, max: 2, step: 0.2, defaultValue: 1 },
      { key: "autoPulse", label: "自动并合脉冲", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <SpacetimeGrid
        variant={p.variant as "cartesian" | "polar"}
        massStrength={Number(p.massStrength)}
        waveAmplitude={Number(p.waveAmplitude)}
        autoPulse={Boolean(p.autoPulse)}
        className="flex h-64 w-full items-center justify-center p-6 text-center"
      >
        <p className="pointer-events-none rounded-full border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_76%,transparent)] px-4 py-1.5 text-[13px] text-[var(--star-text)] backdrop-blur-md">
          移动指针压弯时空 · 点击任意处释放 LIGO 四极引力波
        </p>
      </SpacetimeGrid>
    ),
  },

  // Core Interactive, Forms & Overlays (13 existing + 22 P0 merged below)
  {
    id: "star-button",
    name: "StarButton",
    zhName: "流光星轨按钮",
    category: "core",
    description: "五变体星空按钮，内置 1px 旋转流光星轨、危险语义色、纯图标正方形与点击星尘微粒迸发。",
    fileName: "star-button.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-button.tsx?raw")),
    usageCode: `import { StarButton } from "@/components/star-ui/star-button";

export function Actions() {
  return <StarButton variant="orbit" size="md" sparkOnClick>启动星轨引擎</StarButton>;
}`,
    controls: [
      {
        key: "variant",
        label: "外观变体",
        type: "select",
        options: [
          { label: "星轨流光 (orbit)", value: "orbit" },
          { label: "星云主钮 (nebula)", value: "nebula" },
          { label: "深空玻璃 (glass)", value: "glass" },
          { label: "星图细线 (celestial)", value: "celestial" },
          { label: "危险警示 (destructive)", value: "destructive" },
        ],
        defaultValue: "orbit",
      },
      {
        key: "size",
        label: "尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "md",
      },
      { key: "loading", label: "加载态", type: "boolean", defaultValue: false },
      { key: "iconOnly", label: "仅图标方形", type: "boolean", defaultValue: false },
      { key: "fullWidth", label: "通栏宽度", type: "boolean", defaultValue: false },
      { key: "sparkOnClick", label: "点击星尘迸发", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className={p.fullWidth ? "w-full max-w-sm" : undefined}>
        <StarButton
          variant={p.variant as "orbit" | "nebula" | "glass" | "celestial" | "destructive"}
          size={p.size as "sm" | "md" | "lg"}
          loading={Boolean(p.loading)}
          iconOnly={Boolean(p.iconOnly)}
          fullWidth={Boolean(p.fullWidth)}
          sparkOnClick={Boolean(p.sparkOnClick)}
          aria-label={p.iconOnly ? "星标操作" : undefined}
          leftIcon={p.iconOnly ? undefined : <Star className="h-4 w-4" aria-hidden="true" />}
        >
          {p.iconOnly ? <Star className="h-4 w-4" aria-hidden="true" /> : "点击触发星尘"}
        </StarButton>
      </div>
    ),
  },
  {
    id: "star-card",
    name: "StarCard",
    zhName: "星光聚光卡片",
    category: "core",
    description: "指针追踪星光聚光灯容器（零 React 重渲染），随主题切换十字星标与轨道角标装饰。",
    fileName: "star-card.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-card.tsx?raw")),
    usageCode: `import { StarCard } from "@/components/star-ui/star-card";

export function FeatureCard() {
  return (
    <StarCard orbitalBorder interactive>
      <h3 className="text-base font-semibold">深空渲染管线</h3>
      <p className="mt-2 text-sm text-[var(--star-text-muted)]">CSS 变量驱动 60fps 聚光。</p>
    </StarCard>
  );
}`,
    controls: [
      { key: "orbitalBorder", label: "流动星轨边框", type: "boolean", defaultValue: true },
      { key: "interactive", label: "悬停交互高亮", type: "boolean", defaultValue: true },
      { key: "hoverLift", label: "悬停微抬升 (hoverLift)", type: "boolean", defaultValue: true },
      { key: "spotlight", label: "指针星光聚光", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <StarCard
        orbitalBorder={Boolean(p.orbitalBorder)}
        interactive={Boolean(p.interactive)}
        hoverLift={Boolean(p.hoverLift)}
        spotlight={Boolean(p.spotlight)}
        className="w-full max-w-md"
      >
        <p className="font-star-display text-lg font-medium text-[var(--star-text)]">织女星观测舱</p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--star-text-muted)]">
          移动鼠标在卡片表面滑过，感受随主题色调自适应的星光聚光灯与边角天文装饰。
        </p>
      </StarCard>
    ),
  },
  {
    id: "star-input",
    name: "StarInput",
    zhName: "星辉聚焦输入框",
    category: "forms",
    description: "内置 label 与错误说明无障碍关联，聚焦时点亮底部星轨光带与右侧星芒指示。",
    fileName: "star-input.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-input.tsx?raw")),
    usageCode: `import { StarInput } from "@/components/star-ui/star-input";
import { Search } from "lucide-react";

export function CoordinateSearch() {
  return <StarInput label="星体检索" placeholder="M31..." leftIcon={<Search className="h-4 w-4" />} />;
}`,
    controls: [
      {
        key: "size",
        label: "尺寸 (size)",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "md",
      },
      { key: "clearable", label: "可一键清空", type: "boolean", defaultValue: true },
      { key: "passwordToggle", label: "密码显隐切换", type: "boolean", defaultValue: false },
      { key: "showError", label: "显示校验错误态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-sm">
        <StarInput
          label={p.passwordToggle ? "观测站密钥" : "目标天体坐标"}
          size={p.size as "sm" | "md" | "lg"}
          clearable={Boolean(p.clearable)}
          passwordToggle={Boolean(p.passwordToggle)}
          defaultValue={p.passwordToggle ? "polaris-key" : "M31"}
          placeholder="例如 M31 或 RA 00h 42m"
          leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
          helperText="点击输入框体验底部星轨光带展开"
          error={p.showError ? "未找到匹配的星表坐标，请检查赤经格式。" : undefined}
        />
      </div>
    ),
  },
  {
    id: "star-badge",
    name: "StarBadge",
    zhName: "脉冲星语义徽章",
    category: "core",
    description: "面向真实状态与天文坐标的语义标签，支持脉冲星点、星芒与等宽坐标三种形态。",
    fileName: "star-badge.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-badge.tsx?raw")),
    usageCode: `import { StarBadge, StarCountBadge, type StarBadgeSize } from "@/components/star-ui/star-badge";

export function StatusRow() {
  return <StarBadge variant="pulsar" tone="emerald">信号稳定</StarBadge>;
}`,
    controls: [
      {
        key: "variant",
        label: "形态",
        type: "select",
        options: [
          { label: "脉冲星点 (pulsar)", value: "pulsar" },
          { label: "四角星芒 (spark)", value: "spark" },
          { label: "天文坐标 (coordinate)", value: "coordinate" },
        ],
        defaultValue: "pulsar",
      },
      {
        key: "tone",
        label: "语义色调",
        type: "select",
        options: [
          { label: "主题星辉 (accent)", value: "accent" },
          { label: "稳定 (emerald)", value: "emerald" },
          { label: "警示 (amber)", value: "amber" },
          { label: "异常 (rose)", value: "rose" },
          { label: "中性 (neutral)", value: "neutral" },
        ],
        defaultValue: "accent",
      },
      {
        key: "size",
        label: "尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "md",
      },
      { key: "selectable", label: "可切换选中态", type: "boolean", defaultValue: false },
      { key: "removable", label: "可移除按钮", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <StarBadgeDemo
        variant={p.variant as "pulsar" | "spark" | "coordinate"}
        tone={p.tone as "accent" | "emerald" | "amber" | "rose" | "neutral"}
        size={p.size as StarBadgeSize}
        selectable={Boolean(p.selectable)}
        removable={Boolean(p.removable)}
      />
    ),
  },
  {
    id: "eclipse-switch",
    name: "EclipseSwitch",
    zhName: "星蚀月相开关",
    category: "forms",
    description: "语义化开关原语，切换时阴影圆盘划过发光星体，呈现日蚀与盈月的细腻过渡。",
    fileName: "eclipse-switch.tsx",
    loadSource: raw(() => import("@/components/star-ui/eclipse-switch.tsx?raw")),
    usageCode: `import { useState } from "react";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";

export function NightToggle() {
  const [on, setOn] = useState(true);
  return <EclipseSwitch checked={on} onChange={setOn} label="开启星芒照明" />;
}`,
    controls: [{ key: "disabled", label: "禁用状态", type: "boolean", defaultValue: false }],
    renderPreview: (p) => <EclipseSwitchDemo disabled={Boolean(p.disabled)} />,
  },
  {
    id: "lunar-slider",
    name: "LunarSlider",
    zhName: "月相晨昏线滑块",
    category: "forms",
    description: "原生 <input type='range'> 联动物理光照月相球体，实时计算晨昏线椭圆与八大月相名。",
    fileName: "lunar-slider.tsx",
    loadSource: raw(() => import("@/components/star-ui/lunar-slider.tsx?raw")),
    usageCode: `import { useState } from "react";
import { LunarSlider } from "@/components/star-ui/lunar-slider";

export function MoonControl() {
  const [phase, setPhase] = useState(50);
  return <LunarSlider value={phase} onChange={setPhase} label="观测月相" />;
}`,
    controls: [
      {
        key: "size",
        label: "月体尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "lg",
      },
      { key: "showMarks", label: "显示刻度标记 (marks)", type: "boolean", defaultValue: true },
      { key: "disabled", label: "禁用状态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <LunarSliderDemo
        size={p.size as "sm" | "md" | "lg"}
        showMarks={Boolean(p.showMarks)}
        disabled={Boolean(p.disabled)}
      />
    ),
  },
  {
    id: "orbit-tabs",
    name: "OrbitTabs",
    zhName: "星轨滑动标签",
    category: "core",
    description: "支持方向键与 Home/End 漫游焦点，Motion 共享布局驱动星轨胶囊平滑滑动。",
    fileName: "orbit-tabs.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbit-tabs.tsx?raw")),
    usageCode: `import { OrbitTabs } from "@/components/star-ui/orbit-tabs";

export function SectorTabs() {
  return (
    <OrbitTabs
      items={[
        { id: "inner", label: "内太阳系", content: "水星至火星轨道观测数据" },
        { id: "outer", label: "外行星带", content: "气态巨行星与冰卫星档案" },
      ]}
    />
  );
}`,
    controls: [
      {
        key: "variant",
        label: "视觉变体",
        type: "select",
        options: [
          { label: "星轨胶囊 (pill)", value: "pill" },
          { label: "下划线 (underline)", value: "underline" },
        ],
        defaultValue: "pill",
      },
      {
        key: "orientation",
        label: "排列方向",
        type: "select",
        options: [
          { label: "水平 (horizontal)", value: "horizontal" },
          { label: "垂直 (vertical)", value: "vertical" },
        ],
        defaultValue: "horizontal",
      },
    ],
    renderPreview: (p) => (
      <OrbitTabs
        className="w-full max-w-md"
        variant={p.variant as "pill" | "underline"}
        orientation={p.orientation as "horizontal" | "vertical"}
        items={[
          {
            id: "galaxy",
            label: "银河系",
            content: (
              <p className="rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] p-4 text-sm text-[var(--star-text-muted)]">
                棒旋星系，直径约十万光年，包含逾千亿颗恒星与密集星际尘埃。
              </p>
            ),
          },
          {
            id: "andromeda",
            label: "仙女座",
            content: (
              <p className="rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] p-4 text-sm text-[var(--star-text-muted)]">
                距离地球约 254 万光年的邻近巨型旋涡星系，梅西耶编号 M31。
              </p>
            ),
          },
          {
            id: "orion",
            label: "猎户座星云",
            content: (
              <p className="rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] p-4 text-sm text-[var(--star-text-muted)]">
                最明亮的弥漫星云之一，也是夜空中活跃的恒星诞生摇篮。
              </p>
            ),
          },
        ]}
      />
    ),
  },
  {
    id: "warp-dialog",
    name: "WarpDialog",
    zhName: "星门跃迁弹窗",
    category: "overlays",
    description: "基于原生 <dialog> 构建，支持默认跃迁模式与 alert 告警确认模式（WarpAlertDialog）。",
    fileName: "warp-dialog.tsx",
    loadSource: raw(() => import("@/components/star-ui/warp-dialog.tsx?raw")),
    usageCode: `import { useState } from "react";
import { WarpDialog } from "@/components/star-ui/warp-dialog";
import { StarButton } from "@/components/star-ui/star-button";

export function LaunchModal() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <StarButton onClick={() => setOpen(true)}>打开星门弹窗</StarButton>
      <WarpDialog open={open} onOpenChange={setOpen} title="确认跃迁指令">
        目标航道已就绪，随时可以出发。
      </WarpDialog>
    </>
  );
}`,
    controls: [
      {
        key: "variant",
        label: "弹窗模式",
        type: "select",
        options: [
          { label: "默认 (default)", value: "default" },
          { label: "告警确认 (alert)", value: "alert" },
        ],
        defaultValue: "default",
      },
      {
        key: "tone",
        label: "告警色调",
        type: "select",
        options: [
          { label: "警示 (warning)", value: "warning" },
          { label: "危险 (danger)", value: "danger" },
        ],
        defaultValue: "warning",
      },
      {
        key: "size",
        label: "尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "md",
      },
      { key: "closeOnBackdrop", label: "允许点击背景关闭", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <WarpDialogDemo
        closeOnBackdrop={Boolean(p.closeOnBackdrop)}
        variant={p.variant as "default" | "alert"}
        tone={p.tone as "warning" | "danger"}
        size={p.size as "sm" | "md" | "lg"}
      />
    ),
  },
  {
    id: "supernova-toast",
    name: "SupernovaToast",
    zhName: "超新星通知系统",
    category: "overlays",
    description: "渐进式 popover='manual' 顶层通知栈，配 ariaNotify 播报、超新星微爆环与悬停暂停倒计时。",
    fileName: "supernova-toast.tsx",
    loadSource: raw(() => import("@/components/star-ui/supernova-toast.tsx?raw")),
    usageCode: `import { useStarToast } from "@/components/star-ui/supernova-toast";

export function NotifyButton() {
  const { notify } = useStarToast();
  return (
    <button onClick={() => notify({ title: "跃迁校准完成", tone: "success" })}>
      发送通知
    </button>
  );
}`,
    controls: [
      {
        key: "tone",
        label: "通知语义",
        type: "select",
        options: [
          { label: "信息 (info)", value: "info" },
          { label: "成功 (success)", value: "success" },
          { label: "警示 (warning)", value: "warning" },
          { label: "异常 (error)", value: "error" },
        ],
        defaultValue: "success",
      },
    ],
    renderPreview: (p) => (
      <SupernovaToastDemo tone={p.tone as "info" | "success" | "warning" | "error"} />
    ),
  },
  {
    id: "star-command",
    name: "StarCommand",
    zhName: "星表命令面板",
    category: "overlays",
    description: "基于原生 <dialog> 的 ⌘K / Ctrl+K 快捷命令面板，支持模糊检索、分组与键盘漫游选择。",
    fileName: "star-command.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-command.tsx?raw")),
    usageCode: `import { StarCommand } from "@/components/star-ui/star-command";

export function CommandPalette({ open, setOpen, items }) {
  return <StarCommand open={open} onOpenChange={setOpen} items={items} />;
}`,
    controls: [],
    renderPreview: () => <StarCommandDemo />,
  },
  {
    id: "star-tooltip",
    name: "StarTooltip",
    zhName: "星光提示气泡",
    category: "overlays",
    description: "遵循 WCAG 1.4.13 规范：支持聚焦与悬停显示、指针移入气泡保持可见、Esc 一键关闭。",
    fileName: "star-tooltip.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-tooltip.tsx?raw")),
    usageCode: `import { StarTooltip } from "@/components/star-ui/star-tooltip";
import { StarButton } from "@/components/star-ui/star-button";

export function HintButton() {
  return (
    <StarTooltip side="top" content="按 Esc 可立即收起提示">
      <StarButton variant="glass">悬停或聚焦查看</StarButton>
    </StarTooltip>
  );
}`,
    controls: [
      {
        key: "side",
        label: "弹出方位",
        type: "select",
        options: [
          { label: "上方 (top)", value: "top" },
          { label: "下方 (bottom)", value: "bottom" },
          { label: "左侧 (left)", value: "left" },
          { label: "右侧 (right)", value: "right" },
        ],
        defaultValue: "top",
      },
    ],
    renderPreview: (p) => (
      <StarTooltip
        side={p.side as "top" | "bottom" | "left" | "right"}
        content="猎户座腰带三颗亮星：参宿一、参宿二、参宿三"
      >
        <StarButton variant="glass">悬停或键盘聚焦</StarButton>
      </StarTooltip>
    ),
  },
  {
    id: "spectral-bar",
    name: "SpectralBar",
    zhName: "恒星光谱与吸收线进度条",
    category: "core",
    description: "基于原生 <progress> 的 O-B-A-F-G-K-M 黑体连续光谱条，叠刻夫琅禾费吸收谱线并支持红移/蓝移实时偏移。",
    fileName: "spectral-bar.tsx",
    loadSource: raw(() => import("@/components/star-ui/spectral-bar.tsx?raw")),
    usageCode: `import { SpectralBar } from "@/components/star-ui/spectral-bar";

export function SpectrumMeter() {
  return <SpectralBar value={78} redshift={0.02} showFraunhofer showScale />;
}`,
    controls: [
      { key: "value", label: "进度读数 (%)", type: "range", min: 0, max: 100, step: 2, defaultValue: 78 },
      { key: "redshift", label: "红移/蓝移 (z)", type: "range", min: -0.12, max: 0.12, step: 0.01, defaultValue: 0.02 },
      { key: "showFraunhofer", label: "夫琅禾费吸收线", type: "boolean", defaultValue: true },
      { key: "indeterminate", label: "不定态光谱扫描", type: "boolean", defaultValue: false },
      { key: "segmented", label: "分类堆叠分布模式", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) =>
      p.segmented ? (
        <SpectralBar
          className="max-w-lg"
          redshift={Number(p.redshift)}
          showFraunhofer={Boolean(p.showFraunhofer)}
          label="星系恒星光谱型分布"
          segments={[
            { id: "o", label: "O/B 蓝巨星", value: 18, spectralClass: "B" },
            { id: "a", label: "A 白矮星", value: 24, spectralClass: "A" },
            { id: "g", label: "G 黄矮星", value: 32, spectralClass: "G" },
            { id: "m", label: "K/M 红矮星", value: 26, spectralClass: "M" },
          ]}
        />
      ) : (
        <SpectralBar
          className="max-w-lg"
          value={Number(p.value)}
          redshift={Number(p.redshift)}
          showFraunhofer={Boolean(p.showFraunhofer)}
          indeterminate={Boolean(p.indeterminate)}
        />
      ),
  },
  {
    id: "comet-scroll-track",
    name: "CometScrollTrack",
    zhName: "双尾彗星阅读进度",
    category: "core",
    description: "原生 CSS scroll-timeline 合成层进度轨，前端携带笔直蓝离子尾与微弯金尘埃尾双尾彗星（全站顶边已常驻）。",
    fileName: "comet-scroll-track.tsx",
    loadSource: raw(() => import("@/components/star-ui/comet-scroll-track.tsx?raw")),
    usageCode: `import { CometScrollTrack } from "@/components/star-ui/comet-scroll-track";

export function ReadingLayout() {
  return <CometScrollTrack mode="fixed" position="top" showDustTail />;
}`,
    controls: [
      { key: "progress", label: "预览进度", type: "range", min: 0.08, max: 0.96, step: 0.02, defaultValue: 0.66 },
      { key: "tailScale", label: "彗尾长度倍率", type: "range", min: 0.5, max: 1.8, step: 0.1, defaultValue: 1 },
      { key: "showDustTail", label: "II 型暖金尘埃尾", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="flex w-full max-w-xl flex-col gap-3">
        <CometScrollTrack
          mode="contained"
          progress={Number(p.progress)}
          tailScale={Number(p.tailScale)}
          showDustTail={Boolean(p.showDustTail)}
        />
        <p className="text-center text-[13px] text-[var(--star-text-muted)]">
          拖动「预览进度」滑块，或直接上下滚动本页观察顶部常驻彗星双尾
        </p>
      </div>
    ),
  },

  // Signature Celestial (15)
  {
    id: "black-hole-dropzone",
    name: "BlackHoleDropzone",
    zhName: "黑洞引力投递口",
    category: "signature",
    description: "原生 WebGL2 史瓦西测地线光线追踪黑洞、双相开普勒吸积盘、多普勒相对论增亮与爱因斯坦星环透镜。",
    fileName: "black-hole-dropzone.tsx",
    loadSource: raw(() => import("@/components/star-ui/black-hole-dropzone.tsx?raw")),
    usageCode: `import { BlackHoleDropzone, type BlackHoleUploadItem } from "@/components/star-ui/black-hole-dropzone";

export function CosmicUpload() {
  return (
    <BlackHoleDropzone
      spinSpeed={1}
      inclination={0.14}
      onDropFiles={(files) => console.log(files)}
      onConsume={(name) => console.log("consumed:", name)}
    />
  );
}`,
    controls: [
      { key: "spinSpeed", label: "吸积盘角速度", type: "range", min: 0.3, max: 2.2, step: 0.1, defaultValue: 1 },
      { key: "inclination", label: "观测倾角 (rad)", type: "range", min: 0.06, max: 0.42, step: 0.02, defaultValue: 0.14 },
      { key: "showQueue", label: "显示上传队列", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <BlackHoleDemo
        spinSpeed={Number(p.spinSpeed)}
        inclination={Number(p.inclination)}
        showQueue={Boolean(p.showQueue)}
      />
    ),
  },
  {
    id: "solar-orb",
    name: "SolarOrb",
    zhName: "日冕 AI 能量球",
    category: "ai",
    description: "透明背景 WebGL2 3D 球面等离子对流、临边昏暗与耀斑日冕，内置四态 AI 语音交互状态。",
    fileName: "solar-orb.tsx",
    loadSource: raw(() => import("@/components/star-ui/solar-orb.tsx?raw")),
    usageCode: `import { SolarOrb } from "@/components/star-ui/solar-orb";

export function AssistantOrb() {
  return <SolarOrb status="thinking" size={200} interactive />;
}`,
    controls: [
      {
        key: "status",
        label: "星核状态",
        type: "select",
        options: [
          { label: "静默 (idle)", value: "idle" },
          { label: "倾听 (listening)", value: "listening" },
          { label: "思考 (thinking)", value: "thinking" },
          { label: "播报 (speaking)", value: "speaking" },
        ],
        defaultValue: "listening",
      },
      { key: "size", label: "光球尺寸 (px)", type: "range", min: 120, max: 260, step: 20, defaultValue: 200 },
      { key: "interactive", label: "指针视线跟随", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <SolarOrb
        status={p.status as SolarOrbStatus}
        size={Number(p.size)}
        interactive={Boolean(p.interactive)}
      />
    ),
  },
  {
    id: "hyperspace-warp",
    name: "HyperspaceWarp",
    zhName: "超空间跃迁转场",
    category: "signature",
    description: "原生 WebGL2 3D 体积虫洞与多普勒色散光速星柱引擎，支持四幕式蓄能/冲刺/巡航/急刹。",
    fileName: "hyperspace-warp.tsx",
    loadSource: raw(() => import("@/components/star-ui/hyperspace-warp.tsx?raw")),
    usageCode: `import { useState } from "react";
import { HyperspaceWarp } from "@/components/star-ui/hyperspace-warp";

export function JumpTransition({ onSwitchTheme }) {
  const [warping, setWarping] = useState(false);
  return (
    <HyperspaceWarp
      active={warping}
      variant="wormhole"
      durationMs={1650}
      mode="fullscreen"
      targetLabel="已抵达 · 天文星图 Observatory"
      onPeak={onSwitchTheme}
      onComplete={() => setWarping(false)}
    />
  );
}`,
    controls: [
      {
        key: "variant",
        label: "跃迁形态",
        type: "select",
        options: [
          { label: "虫洞隧道 (wormhole)", value: "wormhole" },
          { label: "光速星柱 (hyperjump)", value: "hyperjump" },
        ],
        defaultValue: "wormhole",
      },
      { key: "durationMs", label: "跃迁时长 (ms)", type: "range", min: 900, max: 2400, step: 150, defaultValue: 1650 },
      {
        key: "mode",
        label: "预览模式",
        type: "select",
        options: [
          { label: "容器内 (contained)", value: "contained" },
          { label: "全屏 (fullscreen)", value: "fullscreen" },
        ],
        defaultValue: "contained",
      },
    ],
    renderPreview: (p) => (
      <HyperspaceWarpDemo
        durationMs={Number(p.durationMs)}
        mode={p.mode as "fullscreen" | "contained"}
        variant={p.variant as HyperspaceWarpVariant}
      />
    ),
  },
  {
    id: "astrolabe-dial",
    name: "AstrolabeDial",
    zhName: "黄道星盘旋钮",
    category: "signature",
    description: "多层 SVG 浑天仪与赤经刻度盘，支持圆周拖拽、点击磁吸与完整 role='slider' 键盘控制。",
    fileName: "astrolabe-dial.tsx",
    loadSource: raw(() => import("@/components/star-ui/astrolabe-dial.tsx?raw")),
    usageCode: `import { useState } from "react";
import { AstrolabeDial } from "@/components/star-ui/astrolabe-dial";

export function DialControl() {
  const [deg, setDeg] = useState(45);
  return <AstrolabeDial value={deg} onChange={setDeg} step={5} />;
}`,
    controls: [
      {
        key: "step",
        label: "步进吸附角度",
        type: "select",
        options: [
          { label: "1° 精密", value: "1" },
          { label: "5° 常用", value: "5" },
          { label: "15° 时角", value: "15" },
        ],
        defaultValue: "1",
      },
    ],
    renderPreview: (p) => <AstrolabeDialDemo step={Number(p.step)} />,
  },
  {
    id: "pulsar-chart",
    name: "PulsarChart",
    zhName: "CP1919 脉冲星叠峰图",
    category: "signature",
    description: "致敬人类首颗脉冲星 CP1919 的经典多轨射电波形图，带真实遮挡深度与指针谐振高亮。",
    fileName: "pulsar-chart.tsx",
    loadSource: raw(() => import("@/components/star-ui/pulsar-chart.tsx?raw")),
    usageCode: `import { PulsarChart } from "@/components/star-ui/pulsar-chart";

export function RadioMonitor() {
  return <PulsarChart rows={12} animated label="CP1919 射电脉冲" />;
}`,
    controls: [
      { key: "rows", label: "叠峰轨数", type: "range", min: 6, max: 18, step: 2, defaultValue: 12 },
      { key: "animated", label: "实时射电脉动", type: "boolean", defaultValue: true },
      { key: "externalData", label: "使用外部数据序列 (data)", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <PulsarChart
        rows={Number(p.rows)}
        animated={Boolean(p.animated)}
        data={
          p.externalData
            ? [
                [0.1, 0.25, 0.52, 0.88, 0.44, 0.18, 0.08],
                [0.08, 0.22, 0.64, 1.0, 0.58, 0.26, 0.12],
                [0.14, 0.36, 0.72, 0.65, 0.31, 0.15, 0.09],
                [0.06, 0.18, 0.48, 0.92, 0.49, 0.21, 0.11],
                [0.12, 0.28, 0.61, 0.77, 0.42, 0.19, 0.08],
                [0.09, 0.24, 0.55, 0.84, 0.38, 0.16, 0.07],
              ]
            : undefined
        }
        className="max-w-lg"
      />
    ),
  },
  {
    id: "constellation-stepper",
    name: "ConstellationStepper",
    zhName: "星座连线步骤条",
    category: "signature",
    description: "将流程步骤映射为星辰节点，通过 SVG 路径动态描绘已完成星座连线。",
    fileName: "constellation-stepper.tsx",
    loadSource: raw(() => import("@/components/star-ui/constellation-stepper.tsx?raw")),
    usageCode: `import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";

export function LaunchSteps({ step, setStep }) {
  return <ConstellationStepper currentStep={step} onStepChange={setStep} steps={[]} />;
}`,
    controls: [
      {
        key: "layout",
        label: "星图排布",
        type: "select",
        options: [
          { label: "星座交错 (constellation)", value: "constellation" },
          { label: "直线轨道 (linear)", value: "linear" },
        ],
        defaultValue: "constellation",
      },
      { key: "showStatusStates", label: "演示 error / skipped 状态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <ConstellationStepperDemo
        layout={p.layout as "linear" | "constellation"}
        showStatusStates={Boolean(p.showStatusStates)}
      />
    ),
  },
  {
    id: "orbit-loader",
    name: "OrbitLoader",
    zhName: "星象轨道加载器",
    category: "signature",
    description: "语义化 role='status' 加载态，提供双轨行星、脉冲星波纹与星座点亮三种星象。",
    fileName: "orbit-loader.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbit-loader.tsx?raw")),
    usageCode: `import { OrbitLoader } from "@/components/star-ui/orbit-loader";

export function LoadingState() {
  return <OrbitLoader variant="planetary" size="md" showLabel label="正在计算星历..." />;
}`,
    controls: [
      {
        key: "variant",
        label: "星象形态",
        type: "select",
        options: [
          { label: "行星公转 (planetary)", value: "planetary" },
          { label: "脉冲星 (pulsar)", value: "pulsar" },
          { label: "星座连点 (constellation)", value: "constellation" },
        ],
        defaultValue: "planetary",
      },
      {
        key: "size",
        label: "尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "lg",
      },
      { key: "showLabel", label: "显示状态文字", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <OrbitLoader
        variant={p.variant as "planetary" | "pulsar" | "constellation"}
        size={p.size as "sm" | "md" | "lg"}
        showLabel={Boolean(p.showLabel)}
        label="正在同步深空星历..."
      />
    ),
  },
  {
    id: "celestial-dock",
    name: "CelestialDock",
    zhName: "磁吸星光导航栏",
    category: "signature",
    description: "基于 Motion MotionValue 驱动零重渲染磁吸缩放，底部附带激活星点与微光倒影。",
    fileName: "celestial-dock.tsx",
    loadSource: raw(() => import("@/components/star-ui/celestial-dock.tsx?raw")),
    usageCode: `import { CelestialDock } from "@/components/star-ui/celestial-dock";

export function DockBar({ items }) {
  return <CelestialDock items={items} />;
}`,
    controls: [],
    renderPreview: () => <CelestialDockDemo />,
  },
  {
    id: "telemetry-card",
    name: "TelemetryCard",
    zhName: "星际遥测数据卡",
    category: "signature",
    description: "集成 tabular-nums 数值排版、趋势状态、天文坐标与 SVG 脉冲信号曲线。",
    fileName: "telemetry-card.tsx",
    loadSource: raw(() => import("@/components/star-ui/telemetry-card.tsx?raw")),
    usageCode: `import { TelemetryCard } from "@/components/star-ui/telemetry-card";

export function SignalMetric() {
  return <TelemetryCard label="信噪比" value="98.4" unit="dB" trend="+4.2%" />;
}`,
    controls: [
      {
        key: "trendDirection",
        label: "趋势方向",
        type: "select",
        options: [
          { label: "上升 (up)", value: "up" },
          { label: "持平 (flat)", value: "flat" },
          { label: "下降 (down)", value: "down" },
        ],
        defaultValue: "up",
      },
      { key: "animateValue", label: "数值滚动动画", type: "boolean", defaultValue: true },
      { key: "interactiveSparkline", label: "可交互折线十字标", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <TelemetryCard
        className="w-full max-w-sm"
        label="深空射电信号信噪比"
        value="98.4"
        unit="dB"
        trend={p.trendDirection === "up" ? "+4.2%" : p.trendDirection === "down" ? "-1.8%" : "0.0%"}
        trendDirection={p.trendDirection as "up" | "down" | "flat"}
        coordinates="RA 18h 36m · Dec +38° 47'"
        animateValue={Boolean(p.animateValue)}
        interactiveSparkline={Boolean(p.interactiveSparkline)}
      />
    ),
  },
  {
    id: "star-divider",
    name: "StarDivider",
    zhName: "流光星轨分割线",
    category: "signature",
    description: "1px 渐变星轨分隔线，中央点缀四角星芒徽记与间歇划过的微光流星高光。",
    fileName: "star-divider.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-divider.tsx?raw")),
    usageCode: `import { StarDivider } from "@/components/star-ui/star-divider";

export function SectionBreak() {
  return <StarDivider withStar glint />;
}`,
    controls: [
      { key: "withStar", label: "显示中央星芒", type: "boolean", defaultValue: true },
      { key: "glint", label: "流光掠过动画", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-lg py-6">
        <StarDivider withStar={Boolean(p.withStar)} glint={Boolean(p.glint)} />
      </div>
    ),
  },
  {
    id: "saturn-ring-gauge",
    name: "SaturnRingGauge",
    zhName: "土星光环多维配额仪",
    category: "signature",
    description: "四层深度排序 Canvas 2D 行星环仪表，含卡西尼暗缝、冰晶微闪与行星投射在后环上的真实本影。",
    fileName: "saturn-ring-gauge.tsx",
    loadSource: raw(() => import("@/components/star-ui/saturn-ring-gauge.tsx?raw")),
    usageCode: `import { SaturnRingGauge } from "@/components/star-ui/saturn-ring-gauge";

export function QuotaWidget() {
  return <SaturnRingGauge tilt={0.36} showShadow animated />;
}`,
    controls: [
      { key: "tilt", label: "光环倾角", type: "range", min: 0.16, max: 0.58, step: 0.02, defaultValue: 0.36 },
      { key: "showShadow", label: "行星本影遮挡", type: "boolean", defaultValue: true },
      { key: "animated", label: "冰晶缓慢旋转", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <SaturnRingGauge
        tilt={Number(p.tilt)}
        showShadow={Boolean(p.showShadow)}
        animated={Boolean(p.animated)}
        size={250}
        className="max-w-md"
      />
    ),
  },
  {
    id: "binary-transfer",
    name: "BinaryTransfer",
    zhName: "双星洛希瓣传输桥",
    category: "signature",
    description: "WebGL2 实时渲染黑洞风格大小双星与开普勒旋涡吸积盘，流动离子束与磁丝自大星顶部切线涌出，沿 S 型曲线汇入小星底部吸积盘边缘。",
    fileName: "binary-transfer.tsx",
    loadSource: raw(() => import("@/components/star-ui/binary-transfer.tsx?raw")),
    usageCode: `import { BinaryTransfer } from "@/components/star-ui/binary-transfer";

export function SyncPanel() {
  return <BinaryTransfer progress={68} throughputMbps={420} status="transferring" />;
}`,
    controls: [
      { key: "progress", label: "同步进度 (%)", type: "range", min: 0, max: 100, step: 2, defaultValue: 68 },
      { key: "throughputMbps", label: "吞吐速率 (MB/s)", type: "range", min: 80, max: 960, step: 40, defaultValue: 420 },
      {
        key: "status",
        label: "传输状态",
        type: "select",
        options: [
          { label: "传输中 (transferring)", value: "transferring" },
          { label: "已暂停 (paused)", value: "paused" },
          { label: "待命 (idle)", value: "idle" },
          { label: "已完成 (completed)", value: "completed" },
        ],
        defaultValue: "transferring",
      },
    ],
    renderPreview: (p) => (
      <BinaryTransfer
        progress={Number(p.progress)}
        throughputMbps={Number(p.throughputMbps)}
        status={p.status as BinaryTransferStatus}
        className="min-h-[340px] max-w-2xl"
      />
    ),
  },
  {
    id: "celestial-globe",
    name: "CelestialGlobe",
    zhName: "3D 交互天球仪",
    category: "signature",
    description: "零 Three.js 纯 3D 球面投影 Canvas，含 RA/Dec 经纬网、23.4° 黄道线、6 组经典星座与惯性拖拽旋转。",
    fileName: "celestial-globe.tsx",
    loadSource: raw(() => import("@/components/star-ui/celestial-globe.tsx?raw")),
    usageCode: `import { CelestialGlobe } from "@/components/star-ui/celestial-globe";

export function SkyNavigator() {
  return <CelestialGlobe showConstellations showEcliptic autoRotate />;
}`,
    controls: [
      { key: "showConstellations", label: "经典星座连线", type: "boolean", defaultValue: true },
      { key: "showEcliptic", label: "23.4° 黄道虚线", type: "boolean", defaultValue: true },
      { key: "autoRotate", label: "恒星日自转", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <CelestialGlobeDemo
        showConstellations={Boolean(p.showConstellations)}
        showEcliptic={Boolean(p.showEcliptic)}
        autoRotate={Boolean(p.autoRotate)}
      />
    ),
  },
  {
    id: "orrery-schedule",
    name: "OrrerySchedule",
    zhName: "太阳系机械星象仪",
    category: "signature",
    description: "开普勒多轨道周期排期盘，自动检测行星合相/冲日共振并亮起连线，悬停可减速查看任务详情。",
    fileName: "orrery-schedule.tsx",
    loadSource: raw(() => import("@/components/star-ui/orrery-schedule.tsx?raw")),
    usageCode: `import { OrrerySchedule } from "@/components/star-ui/orrery-schedule";

export function CronOrrery() {
  return <OrrerySchedule speed={1} showConjunctions />;
}`,
    controls: [
      { key: "speed", label: "公转倍速", type: "range", min: 0.2, max: 2.4, step: 0.2, defaultValue: 1 },
      { key: "showConjunctions", label: "合相共振连线", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <OrreryDemo
        speed={Number(p.speed)}
        showConjunctions={Boolean(p.showConjunctions)}
      />
    ),
  },
  {
    id: "eclipse-corona",
    name: "EclipseCorona",
    zhName: "日全食钻石环头像与转场",
    category: "signature",
    description: "单文件导出 EclipseAvatar（径向日冕丝流 + 贝利珠钻石环头像框）与 EclipseTransition（食既切主题过场）。",
    fileName: "eclipse-corona.tsx",
    loadSource: raw(() => import("@/components/star-ui/eclipse-corona.tsx?raw")),
    usageCode: `import { EclipseAvatar, EclipseTransition } from "@/components/star-ui/eclipse-corona";

export function SolarProfile() {
  return <EclipseAvatar size="lg" status="totality" initials="SV" flareAngle={-42} />;
}`,
    controls: [
      {
        key: "status",
        label: "日食阶段",
        type: "select",
        options: [
          { label: "全食钻石环 (totality)", value: "totality" },
          { label: "偏食亮边 (partial)", value: "partial" },
          { label: "纯日冕流光 (corona)", value: "corona" },
        ],
        defaultValue: "totality",
      },
      {
        key: "size",
        label: "头像尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
          { label: "特大 (xl)", value: "xl" },
        ],
        defaultValue: "lg",
      },
      { key: "flareAngle", label: "钻石环方位角 (°)", type: "range", min: -180, max: 180, step: 6, defaultValue: -42 },
    ],
    renderPreview: (p) => (
      <EclipseCoronaDemo
        status={p.status as EclipseAvatarStatus}
        size={p.size as EclipseAvatarSize}
        flareAngle={Number(p.flareAngle)}
      />
    ),
  },
  ...P0_REGISTRY_ENTRIES,
  ...P1_REGISTRY_ENTRIES,
  ...P2_REGISTRY_ENTRIES,
  ...P3_REGISTRY_ENTRIES,
  ...P6_REGISTRY_ENTRIES,
  ...P7_REGISTRY_ENTRIES,
  ...P9_REGISTRY_ENTRIES,
  ...P11_NODE_REGISTRY,
];

export const CATEGORY_LABELS: Record<"all" | ComponentCategory, string> = {
  all: "全部组件",
  ambient: "环境星场",
  core: "基础交互",
  forms: "表单控件",
  overlays: "浮层反馈",
  data: "数据导航",
  ai: "AI 星核",
  motion: "动效排版",
  signature: "星空招牌",
};
