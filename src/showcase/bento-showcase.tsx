import { useEffect, useState } from "react";
import { Compass, Orbit, Radio, Search, Sparkles, Sun, Telescope } from "lucide-react";
import { STAR_THEMES, useStarMotion, useStarTheme, type StarThemeMeta } from "@/components/star-ui/star-provider";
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
  const [binaryStatus, setBinaryStatus] = useState<BinaryTransferStatus>("transferring");
  const [binaryProgress, setBinaryProgress] = useState(38);
  const [binaryRate, setBinaryRate] = useState(540);
  const [redshift, setRedshift] = useState(0.02);
  const [eclipsing, setEclipsing] = useState(false);
  const [eclipseTarget, setEclipseTarget] = useState<StarThemeMeta | null>(null);
  const [missionTarget, setMissionTarget] = useState("M42");
  const [missionDate, setMissionDate] = useState<Date | null>(() => new Date(2026, 11, 24));

  useEffect(() => {
    if (binaryStatus !== "transferring" || motionLevel === "reduced") return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      setBinaryProgress((p) => (p >= 96 ? 18 : Number((p + 0.7).toFixed(1))));
      setBinaryRate(Math.round(520 + Math.sin(tick * 0.45) * 65 + Math.cos(tick * 0.9) * 28));
    }, 140);
    return () => window.clearInterval(id);
  }, [binaryStatus, motionLevel]);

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

  return (
    <section id="scenes" className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
      <SectionHeading
        index="01"
        eyebrow="Specimens"
        title="标本陈列"
        description="组件不是孤立的按钮，而是同一片夜空里的天体。下面每一件都在真实场景中运行，共享同一套星域令牌与动效节律。"
        aside={
          <span className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
            15 件陈列 · {COMPONENT_REGISTRY.length} 件馆藏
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

        <Plate
          fig="03"
          title="洛希瓣物质交换"
          name="BinaryTransfer"
          meta="WebGL2 · Accretion"
          className="lg:col-span-7"
          stageClassName="p-0 sm:p-0"
        >
          <BinaryTransfer
            progress={binaryProgress}
            throughputMbps={binaryRate}
            status={binaryStatus}
            className="min-h-[390px] rounded-none border-0"
            onTogglePause={() =>
              setBinaryStatus((s) => (s === "paused" ? "transferring" : "paused"))
            }
          />
        </Plate>

        <Plate
          fig="04"
          title="土星环配额"
          name="SaturnRingGauge"
          meta="Canvas 2D"
          className="lg:col-span-5"
        >
          <SaturnRingGauge size={248} showHeader={false} />
        </Plate>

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
          <div className="flex justify-end">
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
          stageClassName="flex flex-col items-center justify-center gap-6 py-12"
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
