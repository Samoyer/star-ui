import React, { useState } from "react";
import { Compass, Orbit, Radio, Search, Sparkles, Star, Telescope } from "lucide-react";

import { Starfield } from "@/components/star-ui/starfield";
import { MeteorShower } from "@/components/star-ui/meteor-shower";
import { NebulaBackdrop } from "@/components/star-ui/nebula-backdrop";
import { StarCursor } from "@/components/star-ui/star-cursor";
import { StarButton } from "@/components/star-ui/star-button";
import { StarCard } from "@/components/star-ui/star-card";
import { StarInput } from "@/components/star-ui/star-input";
import { StarBadge } from "@/components/star-ui/star-badge";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import { WarpDialog } from "@/components/star-ui/warp-dialog";
import { StarTooltip } from "@/components/star-ui/star-tooltip";
import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";
import { OrbitLoader } from "@/components/star-ui/orbit-loader";
import { CelestialDock } from "@/components/star-ui/celestial-dock";
import { TelemetryCard } from "@/components/star-ui/telemetry-card";
import { StarDivider } from "@/components/star-ui/star-divider";

// Verbatim source imports via Vite ?raw (zero drift)
import starfieldSource from "@/components/star-ui/starfield.tsx?raw";
import meteorShowerSource from "@/components/star-ui/meteor-shower.tsx?raw";
import nebulaBackdropSource from "@/components/star-ui/nebula-backdrop.tsx?raw";
import starCursorSource from "@/components/star-ui/star-cursor.tsx?raw";
import starButtonSource from "@/components/star-ui/star-button.tsx?raw";
import starCardSource from "@/components/star-ui/star-card.tsx?raw";
import starInputSource from "@/components/star-ui/star-input.tsx?raw";
import starBadgeSource from "@/components/star-ui/star-badge.tsx?raw";
import eclipseSwitchSource from "@/components/star-ui/eclipse-switch.tsx?raw";
import orbitTabsSource from "@/components/star-ui/orbit-tabs.tsx?raw";
import warpDialogSource from "@/components/star-ui/warp-dialog.tsx?raw";
import starTooltipSource from "@/components/star-ui/star-tooltip.tsx?raw";
import constellationStepperSource from "@/components/star-ui/constellation-stepper.tsx?raw";
import orbitLoaderSource from "@/components/star-ui/orbit-loader.tsx?raw";
import celestialDockSource from "@/components/star-ui/celestial-dock.tsx?raw";
import telemetryCardSource from "@/components/star-ui/telemetry-card.tsx?raw";
import starDividerSource from "@/components/star-ui/star-divider.tsx?raw";

export type ComponentCategory = "ambient" | "core" | "signature";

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
  sourceCode: string;
  usageCode: string;
  controls: PropControl[];
  renderPreview: (props: Record<string, string | boolean | number>) => React.ReactNode;
}

function WarpDialogDemo({ closeOnBackdrop }: { closeOnBackdrop: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <StarButton variant="orbit" onClick={() => setOpen(true)}>
        开启星门跃迁弹窗
      </StarButton>
      <p className="text-[13px] text-[var(--star-text-muted)]">
        原生 dialog 顶层渲染，支持 Esc 与点击背景关闭
      </p>
      <WarpDialog
        open={open}
        onOpenChange={setOpen}
        title="确认进入猎户座星域"
        description="跃迁通道已校验完成，所有主题令牌与动画状态将自动同步。"
        closeOnBackdrop={closeOnBackdrop}
        footer={
          <>
            <StarButton variant="glass" size="sm" onClick={() => setOpen(false)}>
              保持当前轨道
            </StarButton>
            <StarButton variant="nebula" size="sm" onClick={() => setOpen(false)}>
              立即跃迁
            </StarButton>
          </>
        }
      >
        <p className="text-[var(--star-text-muted)]">
          该组件基于原生 <code className="font-star-mono text-[var(--star-spark)]">&lt;dialog&gt;</code>{" "}
          实现，无需额外焦点陷阱库，原生保障键盘 Tab 循环、背景惰性化和焦点回退。
        </p>
      </WarpDialog>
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

function ConstellationStepperDemo({ layout }: { layout: "linear" | "constellation" }) {
  const [step, setStep] = useState(1);
  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-5">
      <ConstellationStepper
        layout={layout}
        currentStep={step}
        onStepChange={setStep}
        steps={[
          { id: "s1", title: "校准星盘", description: "载入星域令牌" },
          { id: "s2", title: "锁定星座", description: "连接交互原语" },
          { id: "s3", title: "点燃星轨", description: "启用分层动效" },
          { id: "s4", title: "准备跃迁", description: "交付生产构建" },
        ]}
      />
      <div className="flex items-center gap-2.5">
        <StarButton
          variant="glass"
          size="sm"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          上一步
        </StarButton>
        <StarButton
          variant="orbit"
          size="sm"
          disabled={step === 3}
          onClick={() => setStep((s) => Math.min(3, s + 1))}
        >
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
  // Ambient (4)
  {
    id: "starfield",
    name: "Starfield",
    zhName: "视差星场",
    category: "ambient",
    description: "高 DPR Canvas 2D 多层视差星场，随四套星域主题自动切换星点、星座连线与轨道网格。",
    fileName: "starfield.tsx",
    sourceCode: starfieldSource,
    usageCode: `import { Starfield } from "@/components/star-ui/starfield";

export function CosmicCanvas() {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-[var(--star-bg)]">
      <Starfield density={1.1} parallaxStrength={20} interactive />
    </div>
  );
}`,
    controls: [
      { key: "density", label: "星点密度", type: "range", min: 0.4, max: 2, step: 0.2, defaultValue: 1.2 },
      { key: "parallaxStrength", label: "视差强度", type: "range", min: 0, max: 40, step: 4, defaultValue: 20 },
      { key: "interactive", label: "指针视差联动", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="relative h-64 w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)]">
        <Starfield
          density={Number(p.density)}
          parallaxStrength={Number(p.parallaxStrength)}
          interactive={Boolean(p.interactive)}
        />
        <div className="pointer-events-none absolute inset-0 flex items-end p-4">
          <span className="font-star-mono text-[13px] text-[var(--star-text-muted)]">
            Canvas 2D · 主题联动实时渲染
          </span>
        </div>
      </div>
    ),
  },
  {
    id: "meteor-shower",
    name: "MeteorShower",
    zhName: "流星雨",
    category: "ambient",
    description: "带渐变尾迹的轻量 Canvas 2D 流星雨，频率与辉光随主题与动效档位自动适配。",
    fileName: "meteor-shower.tsx",
    sourceCode: meteorShowerSource,
    usageCode: `import { MeteorShower } from "@/components/star-ui/meteor-shower";

export function MeteorLayer() {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-[var(--star-bg)]">
      <MeteorShower frequency="normal" angle={32} speed={1} />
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
      { key: "angle", label: "划落倾角", type: "range", min: 15, max: 65, step: 5, defaultValue: 32 },
      { key: "speed", label: "流星速度", type: "range", min: 0.6, max: 1.8, step: 0.2, defaultValue: 1 },
    ],
    renderPreview: (p) => (
      <div className="relative h-64 w-full overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg)]">
        <Starfield density={0.6} interactive={false} />
        <MeteorShower
          className="absolute inset-0"
          frequency={p.frequency as "low" | "normal" | "high"}
          angle={Number(p.angle)}
          speed={Number(p.speed)}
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
    sourceCode: nebulaBackdropSource,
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
    sourceCode: starCursorSource,
    usageCode: `import { StarCursor } from "@/components/star-ui/star-cursor";

// 挂载于应用顶层；默认跟随 motionLevel === "vivid" 自动启停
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

  // Core Interactive (8)
  {
    id: "star-button",
    name: "StarButton",
    zhName: "流光星轨按钮",
    category: "core",
    description: "四变体星空按钮，内置 1px 旋转流光星轨、悬停星光聚光灯与点击星尘微粒迸发。",
    fileName: "star-button.tsx",
    sourceCode: starButtonSource,
    usageCode: `import { StarButton } from "@/components/star-ui/star-button";

export function Actions() {
  return (
    <StarButton variant="orbit" size="md" sparkOnClick>
      启动星轨引擎
    </StarButton>
  );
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
      { key: "sparkOnClick", label: "点击星尘迸发", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <StarButton
        variant={p.variant as "orbit" | "nebula" | "glass" | "celestial"}
        size={p.size as "sm" | "md" | "lg"}
        loading={Boolean(p.loading)}
        sparkOnClick={Boolean(p.sparkOnClick)}
        leftIcon={<Star className="h-4 w-4" aria-hidden="true" />}
      >
        点击触发星尘
      </StarButton>
    ),
  },
  {
    id: "star-card",
    name: "StarCard",
    zhName: "星光聚光卡片",
    category: "core",
    description: "指针追踪星光聚光灯容器（零 React 重渲染），随主题切换十字星标与轨道角标装饰。",
    fileName: "star-card.tsx",
    sourceCode: starCardSource,
    usageCode: `import { StarCard } from "@/components/star-ui/star-card";

export function FeatureCard() {
  return (
    <StarCard orbitalBorder interactive>
      <h3 className="text-base font-semibold">深空渲染管线</h3>
      <p className="mt-2 text-sm text-[var(--star-text-muted)]">
        通过 CSS 变量实时更新聚光灯坐标，保持 60fps 丝滑响应。
      </p>
    </StarCard>
  );
}`,
    controls: [
      { key: "orbitalBorder", label: "流动星轨边框", type: "boolean", defaultValue: true },
      { key: "interactive", label: "悬停微抬升", type: "boolean", defaultValue: true },
      { key: "spotlight", label: "指针星光聚光", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <StarCard
        orbitalBorder={Boolean(p.orbitalBorder)}
        interactive={Boolean(p.interactive)}
        spotlight={Boolean(p.spotlight)}
        className="w-full max-w-md"
      >
        <p className="font-star-display text-lg font-medium text-[var(--star-text)]">
          织女星观测舱
        </p>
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
    category: "core",
    description: "内置 label 与错误说明无障碍关联，聚焦时点亮底部星轨光带与右侧星芒指示。",
    fileName: "star-input.tsx",
    sourceCode: starInputSource,
    usageCode: `import { StarInput } from "@/components/star-ui/star-input";
import { Search } from "lucide-react";

export function CoordinateSearch() {
  return (
    <StarInput
      label="星体检索"
      placeholder="输入星座名称或赤经坐标..."
      leftIcon={<Search className="h-4 w-4" />}
      helperText="支持中文名、英文名与梅西耶编号"
    />
  );
}`,
    controls: [
      { key: "showError", label: "显示校验错误态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-sm">
        <StarInput
          label="目标天体坐标"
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
    sourceCode: starBadgeSource,
    usageCode: `import { StarBadge } from "@/components/star-ui/star-badge";

export function StatusRow() {
  return (
    <div className="flex gap-2">
      <StarBadge variant="pulsar" tone="emerald">信号稳定</StarBadge>
      <StarBadge variant="coordinate" tone="neutral">RA 18h 36m</StarBadge>
    </div>
  );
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
    ],
    renderPreview: (p) => (
      <StarBadge
        variant={p.variant as "pulsar" | "spark" | "coordinate"}
        tone={p.tone as "accent" | "emerald" | "amber" | "rose" | "neutral"}
      >
        {p.variant === "coordinate" ? "RA 18h 36m · Dec +38° 47'" : "轨道链路已同步"}
      </StarBadge>
    ),
  },
  {
    id: "eclipse-switch",
    name: "EclipseSwitch",
    zhName: "星蚀月相开关",
    category: "core",
    description: "语义化开关原语，切换时阴影圆盘划过发光星体，呈现日蚀与盈月的细腻过渡。",
    fileName: "eclipse-switch.tsx",
    sourceCode: eclipseSwitchSource,
    usageCode: `import { useState } from "react";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";

export function NightToggle() {
  const [on, setOn] = useState(true);
  return <EclipseSwitch checked={on} onChange={setOn} label="开启星芒照明" />;
}`,
    controls: [
      { key: "disabled", label: "禁用状态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => <EclipseSwitchDemo disabled={Boolean(p.disabled)} />,
  },
  {
    id: "orbit-tabs",
    name: "OrbitTabs",
    zhName: "星轨滑动标签",
    category: "core",
    description: "支持方向键与 Home/End 漫游焦点，Motion 共享布局驱动星轨胶囊平滑滑动。",
    fileName: "orbit-tabs.tsx",
    sourceCode: orbitTabsSource,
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
    controls: [],
    renderPreview: () => (
      <OrbitTabs
        className="w-full max-w-md"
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
    category: "core",
    description: "基于原生 <dialog> 与 showModal() 构建，自带 Safari 轻关闭降级与星门缩放过渡。",
    fileName: "warp-dialog.tsx",
    sourceCode: warpDialogSource,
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
      { key: "closeOnBackdrop", label: "允许点击背景关闭", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => <WarpDialogDemo closeOnBackdrop={Boolean(p.closeOnBackdrop)} />,
  },
  {
    id: "star-tooltip",
    name: "StarTooltip",
    zhName: "星光提示气泡",
    category: "core",
    description: "遵循 WCAG 1.4.13 规范：支持聚焦与悬停显示、指针移入气泡保持可见、Esc 一键关闭。",
    fileName: "star-tooltip.tsx",
    sourceCode: starTooltipSource,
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

  // Signature Celestial (5)
  {
    id: "constellation-stepper",
    name: "ConstellationStepper",
    zhName: "星座连线步骤条",
    category: "signature",
    description: "将流程步骤映射为星辰节点，通过 SVG 路径动态描绘已完成星座连线。",
    fileName: "constellation-stepper.tsx",
    sourceCode: constellationStepperSource,
    usageCode: `import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";

export function LaunchSteps({ step, setStep }) {
  return (
    <ConstellationStepper
      layout="constellation"
      currentStep={step}
      onStepChange={setStep}
      steps={[
        { id: "1", title: "校准星盘" },
        { id: "2", title: "锁定星座" },
        { id: "3", title: "点燃星轨" },
      ]}
    />
  );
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
    ],
    renderPreview: (p) => (
      <ConstellationStepperDemo layout={p.layout as "linear" | "constellation"} />
    ),
  },
  {
    id: "orbit-loader",
    name: "OrbitLoader",
    zhName: "星象轨道加载器",
    category: "signature",
    description: "语义化 role='status' 加载态，提供双轨行星、脉冲星波纹与星座点亮三种星象。",
    fileName: "orbit-loader.tsx",
    sourceCode: orbitLoaderSource,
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
    sourceCode: celestialDockSource,
    usageCode: `import { CelestialDock } from "@/components/star-ui/celestial-dock";
import { Compass, Orbit } from "lucide-react";

export function DockBar() {
  return (
    <CelestialDock
      items={[
        { id: "nav", label: "星图导航", icon: <Compass className="h-5 w-5" /> },
        { id: "orbit", label: "轨道视图", icon: <Orbit className="h-5 w-5" />, active: true },
      ]}
    />
  );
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
    sourceCode: telemetryCardSource,
    usageCode: `import { TelemetryCard } from "@/components/star-ui/telemetry-card";

export function SignalMetric() {
  return (
    <TelemetryCard
      label="射电信号信噪比"
      value="98.4"
      unit="dB"
      trend="+4.2%"
      trendDirection="up"
      coordinates="RA 18h 36m · Dec +38° 47'"
    />
  );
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
    ],
    renderPreview: (p) => (
      <TelemetryCard
        className="w-full max-w-sm"
        label="深空射电信号信噪比"
        value="98.4"
        unit="dB"
        trend={
          p.trendDirection === "up"
            ? "+4.2%"
            : p.trendDirection === "down"
              ? "-1.8%"
              : "0.0%"
        }
        trendDirection={p.trendDirection as "up" | "down" | "flat"}
        coordinates="RA 18h 36m · Dec +38° 47'"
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
    sourceCode: starDividerSource,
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
];

export const CATEGORY_LABELS: Record<"all" | ComponentCategory, string> = {
  all: "全部组件",
  ambient: "环境星场",
  core: "基础交互",
  signature: "星空招牌",
};
