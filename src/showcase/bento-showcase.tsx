import { useState } from "react";
import { Compass, Orbit, Radio, Search, Sparkles, Telescope } from "lucide-react";
import { StarCard } from "@/components/star-ui/star-card";
import { StarButton } from "@/components/star-ui/star-button";
import { StarInput } from "@/components/star-ui/star-input";
import { StarBadge } from "@/components/star-ui/star-badge";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import { WarpDialog } from "@/components/star-ui/warp-dialog";
import { StarTooltip } from "@/components/star-ui/star-tooltip";
import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";
import { OrbitLoader, type OrbitLoaderVariant } from "@/components/star-ui/orbit-loader";
import { CelestialDock } from "@/components/star-ui/celestial-dock";
import { TelemetryCard } from "@/components/star-ui/telemetry-card";

const LAUNCH_STEPS = [
  { id: "align", title: "校准星盘", description: "同步四套主题令牌" },
  { id: "lock", title: "锁定星座", description: "装载无障碍原语" },
  { id: "ignite", title: "点燃星轨", description: "启动分层动效" },
  { id: "warp", title: "准备跃迁", description: "确认发布航道" },
];

export function BentoShowcase() {
  const [step, setStep] = useState(2);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loaderMode, setLoaderMode] = useState<OrbitLoaderVariant>("planetary");
  const [deepScan, setDeepScan] = useState(true);
  const [dockActive, setDockActive] = useState("orbit");

  return (
    <section id="scenes" className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
      <div className="mb-12 max-w-2xl">
        <h2 className="font-star-display text-3xl font-semibold tracking-tight text-[var(--star-text)] sm:text-4xl">
          组件组合后的真实星域质感
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[var(--star-text-muted)]">
          所有组件共享同一套 CSS 星域令牌与动效节奏，切换到任意主题都保持统一对比度与光影层次。
        </p>
      </div>

      {/* Asymmetric editorial layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Wide mission launch card */}
        <StarCard orbitalBorder padding="lg" className="flex flex-col justify-between gap-8 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h3 className="font-star-display text-xl font-medium text-[var(--star-text)]">
                深空任务跃迁序列
              </h3>
              <p className="text-sm text-[var(--star-text-muted)]">
                点击任意星辰节点推进航程，完成后可开启原生星门弹窗确认执行。
              </p>
            </div>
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--star-border)] pt-5">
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
        </StarCard>

        {/* Observatory telemetry column */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <TelemetryCard
            label="深空射电信号信噪比"
            value="98.4"
            unit="dB"
            trend="+4.2%"
            trendDirection="up"
            coordinates="RA 18h 36m · Dec +38° 47'"
          />

          <StarCard padding="md" className="flex flex-1 flex-col justify-between gap-5">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-medium text-[var(--star-text)]">轨道同步状态</h3>
                <p className="text-[13px] text-[var(--star-text-muted)]">切换三种星象加载器</p>
              </div>
              <OrbitLoader
                variant={loaderMode}
                size="md"
                label={`当前加载模式 ${loaderMode}`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--star-border)] pt-4">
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
        </div>

        {/* Lower celestial workbench */}
        <StarCard padding="lg" className="lg:col-span-7">
          <div className="mb-5 space-y-1">
            <h3 className="font-star-display text-xl font-medium text-[var(--star-text)]">
              星表检索与交互原语
            </h3>
            <p className="text-sm text-[var(--star-text-muted)]">
              极简依赖自研原语，键盘导航、聚焦光带与错误反馈全部开箱可用。
            </p>
          </div>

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
                        <StarButton variant="celestial" className="w-full">
                          悬停查看无障碍说明
                        </StarButton>
                      </StarTooltip>
                      <p className="text-[13px] text-[var(--star-text-muted)]">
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
                  <div className="divide-y divide-[var(--star-border)] pt-2">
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
        </StarCard>

        {/* Floating Celestial Dock stage */}
        <StarCard
          padding="lg"
          className="flex flex-col items-center justify-between gap-6 text-center lg:col-span-5"
        >
          <div className="space-y-1.5">
            <h3 className="font-star-display text-xl font-medium text-[var(--star-text)]">
              磁吸星光浮动栏
            </h3>
            <p className="text-sm text-[var(--star-text-muted)]">
              使用 MotionValue 驱动邻近图标磁吸缩放，移动指针期间零 React 重渲染。
            </p>
          </div>

          <div className="py-4">
            <CelestialDock
              items={[
                { id: "compass", label: "星图导航", icon: <Compass className="h-5 w-5" />, active: dockActive === "compass", onClick: () => setDockActive("compass") },
                { id: "orbit", label: "轨道视图", icon: <Orbit className="h-5 w-5" />, active: dockActive === "orbit", onClick: () => setDockActive("orbit") },
                { id: "scope", label: "望远镜", icon: <Telescope className="h-5 w-5" />, active: dockActive === "scope", onClick: () => setDockActive("scope") },
                { id: "radio", label: "脉冲波段", icon: <Radio className="h-5 w-5" />, active: dockActive === "radio", onClick: () => setDockActive("radio") },
                { id: "spark", label: "星尘收藏", icon: <Sparkles className="h-5 w-5" />, active: dockActive === "spark", onClick: () => setDockActive("spark") },
              ]}
            />
          </div>

          <p className="text-[13px] text-[var(--star-text-muted)]">
            当前激活节点：<span className="font-star-mono text-[var(--star-text)]">{dockActive}</span>
          </p>
        </StarCard>
      </div>

      <WarpDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="确认执行星门跃迁"
        description="基于原生 <dialog> 的顶层跃迁弹窗，支持 Esc 关闭与 Safari 点击外部关闭降级。"
        footer={
          <>
            <StarButton variant="glass" size="sm" onClick={() => setDialogOpen(false)}>
              取消
            </StarButton>
            <StarButton
              variant="nebula"
              size="sm"
              onClick={() => {
                setStep(LAUNCH_STEPS.length - 1);
                setDialogOpen(false);
              }}
            >
              确认跃迁
            </StarButton>
          </>
        }
      >
        <p className="text-[var(--star-text-muted)]">
          当前准备执行步骤「{LAUNCH_STEPS[step]?.title}」。点击背景遮罩、右上角关闭按钮或按下{" "}
          <kbd className="font-star-mono rounded border border-[var(--star-border-strong)] px-1.5 py-0.5 text-[12px] text-[var(--star-text)]">
            Esc
          </kbd>{" "}
          即可平滑退回当前轨道。
        </p>
      </WarpDialog>
    </section>
  );
}
