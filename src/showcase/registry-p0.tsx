import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Compass,
  Copy,
  Download,
  Eye,
  Filter,
  Globe,
  Layers,
  MoreHorizontal,
  Orbit,
  Radio,
  RefreshCw,
  Rocket,
  Settings,
  Sparkles,
  Star,
  Telescope,
  Trash2,
} from "lucide-react";

import type { RegistryEntry } from "./registry";
import { StarButton } from "@/components/star-ui/star-button";
import { StarButtonGroup, StarCopyButton } from "@/components/star-ui/star-button-group";
import { StarInput } from "@/components/star-ui/star-input";
import { StarBadge } from "@/components/star-ui/star-badge";
import { useStarToast } from "@/components/star-ui/supernova-toast";
import { CoronaPopover } from "@/components/star-ui/corona-popover";
import { StarMenu } from "@/components/star-ui/star-menu";
import { AirlockDrawer, type AirlockDrawerReveal } from "@/components/star-ui/airlock-drawer";
import {
  BeaconAlert,
  type BeaconAlertTone,
  type BeaconAlertVariant,
} from "@/components/star-ui/beacon-alert";
import {
  NebulaSkeleton,
  type NebulaSkeletonVariant,
} from "@/components/star-ui/nebula-skeleton";
import {
  DeepVoidEmpty,
  type DeepVoidEmptyPreset,
  type DeepVoidEmptySize,
} from "@/components/star-ui/deep-void-empty";
import {
  StarField,
  StarFieldset,
  StarForm,
} from "@/components/star-ui/star-form-field";
import {
  ConstellationCheckbox,
  ConstellationCheckboxGroup,
} from "@/components/star-ui/constellation-checkbox";
import { OrbitalRadioGroup } from "@/components/star-ui/orbital-radio-group";
import { StarTextarea } from "@/components/star-ui/star-textarea";
import { OrbitNativeSelect, OrbitSelect } from "@/components/star-ui/orbit-select";
import { PhaseSegmented, StarToggle } from "@/components/star-ui/phase-segmented";
import { LaunchCodeInput } from "@/components/star-ui/launch-code-input";
import { StarfieldCombobox } from "@/components/star-ui/starfield-combobox";
import { VernierNumberInput } from "@/components/star-ui/vernier-number-input";
import {
  EphemerisPicker,
  type EphemerisRange,
} from "@/components/star-ui/ephemeris-picker";
import {
  CatalogTable,
  type CatalogColumn,
} from "@/components/star-ui/catalog-table";
import { OrbitPagination } from "@/components/star-ui/orbit-pagination";
import { ConstellationBreadcrumb } from "@/components/star-ui/constellation-breadcrumb";
import { BridgeSidebar, StarNavMenu } from "@/components/star-ui/bridge-sidebar";
import {
  ParallaxAccordion,
  StarCollapsible,
} from "@/components/star-ui/parallax-accordion";
import type { OrbitalSide } from "@/lib/orbital-floating";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

export interface MessierObject {
  id: string;
  name: string;
  constellation: string;
  type: string;
  magnitude: number;
  distanceKly: number;
  coords: string;
}

export const MESSIER_CATALOG: MessierObject[] = [
  { id: "M31", name: "仙女座星系", constellation: "仙女座", type: "旋涡星系", magnitude: 3.4, distanceKly: 2540, coords: "RA 00h 42m · Dec +41° 16'" },
  { id: "M42", name: "猎户座大星云", constellation: "猎户座", type: "发射星云", magnitude: 4.0, distanceKly: 1.34, coords: "RA 05h 35m · Dec -05° 23'" },
  { id: "M45", name: "昴宿星团", constellation: "金牛座", type: "疏散星团", magnitude: 1.6, distanceKly: 0.44, coords: "RA 03h 47m · Dec +24° 07'" },
  { id: "M1", name: "蟹状星云", constellation: "金牛座", type: "超新星遗迹", magnitude: 8.4, distanceKly: 6.5, coords: "RA 05h 34m · Dec +22° 01'" },
  { id: "M13", name: "武仙座球状星团", constellation: "武仙座", type: "球状星团", magnitude: 5.8, distanceKly: 22.2, coords: "RA 16h 41m · Dec +36° 28'" },
  { id: "M51", name: "涡状星系", constellation: "猎犬座", type: "旋涡星系", magnitude: 8.4, distanceKly: 23000, coords: "RA 13h 29m · Dec +47° 12'" },
  { id: "M57", name: "环状星云", constellation: "天琴座", type: "行星状星云", magnitude: 8.8, distanceKly: 2.57, coords: "RA 18h 53m · Dec +33° 02'" },
  { id: "M87", name: "室女座 A 星系", constellation: "室女座", type: "椭圆星系", magnitude: 8.6, distanceKly: 53500, coords: "RA 12h 30m · Dec +12° 23'" },
  { id: "M104", name: "草帽星系", constellation: "室女座", type: "旋涡星系", magnitude: 8.0, distanceKly: 29300, coords: "RA 12h 39m · Dec -11° 37'" },
];

function formatDistance(kly: number) {
  return kly >= 1000 ? `${(kly / 1000).toFixed(1)} Mly` : `${kly.toFixed(2)} kly`;
}

export const MESSIER_COLUMNS: CatalogColumn<MessierObject>[] = [
  {
    key: "id",
    header: "编号",
    sortable: true,
    mono: true,
    width: "84px",
    cell: (row) => <span className="font-semibold text-[var(--star-accent)]">{row.id}</span>,
  },
  {
    key: "name",
    header: "天体名称",
    sortable: true,
    cell: (row) => (
      <div className="min-w-0">
        <p className="truncate font-medium text-[var(--star-text)]">{row.name}</p>
        <p className="truncate text-[12px] text-[var(--star-text-faint)]">{row.constellation}</p>
      </div>
    ),
  },
  {
    key: "type",
    header: "类型",
    sortable: true,
    cell: (row) => (
      <StarBadge variant="spark" tone="neutral" className="whitespace-nowrap">
        {row.type}
      </StarBadge>
    ),
  },
  {
    key: "magnitude",
    header: "视星等",
    sortable: true,
    align: "right",
    mono: true,
    sortValue: (row) => row.magnitude,
    cell: (row) => row.magnitude.toFixed(1),
  },
  {
    key: "distanceKly",
    header: "距离",
    sortable: true,
    align: "right",
    mono: true,
    sortValue: (row) => row.distanceKly,
    cell: (row) => formatDistance(row.distanceKly),
  },
];

/* -------------------------------------------------------------------------- */
/* Demo Wrappers                                                              */
/* -------------------------------------------------------------------------- */

function CoronaPopoverDemo({
  side,
  showArrow,
}: {
  side: OrbitalSide;
  showArrow: boolean;
}) {
  const [exposure, setExposure] = useState("120s");
  return (
    <div className="flex flex-col items-center gap-3">
      <CoronaPopover
        side={side}
        showArrow={showArrow}
        ariaLabel="深空曝光参数"
        trigger={
          <StarButton variant="orbit" leftIcon={<Filter className="h-4 w-4" aria-hidden="true" />}>
            打开星冕浮层
          </StarButton>
        }
        contentClassName="w-72"
      >
        <div className="space-y-3">
          <div>
            <p className="text-sm font-medium text-[var(--star-text)]">深空曝光参数</p>
            <p className="text-[12px] text-[var(--star-text-muted)]">
              支持原生 Top-Layer 顶层渲染，点击外部或按 Esc 收起。
            </p>
          </div>
          <div className="flex gap-1.5">
            {["30s", "60s", "120s", "300s"].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setExposure(val)}
                className={`font-star-mono flex-1 cursor-pointer rounded-[var(--star-radius-control)] border px-2 py-1 text-[12px] transition-colors ${
                  exposure === val
                    ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)]"
                    : "border-[var(--star-border)] text-[var(--star-text-muted)] hover:text-[var(--star-text)]"
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </CoronaPopover>
      <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">
        当前曝光：{exposure}
      </p>
    </div>
  );
}

function StarMenuDemo() {
  const { notify } = useStarToast();
  const [showGrid, setShowGrid] = useState(true);
  const [autoTrack, setAutoTrack] = useState(false);
  const [projection, setProjection] = useState("eq");

  return (
    <div className="flex flex-col items-center gap-3">
      <StarMenu
        ariaLabel="星图操作菜单"
        trigger={
          <StarButton
            variant="glass"
            rightIcon={<MoreHorizontal className="h-4 w-4" aria-hidden="true" />}
          >
            打开星图菜单
          </StarButton>
        }
        items={[
          { type: "label", label: "观测控制" },
          {
            type: "item",
            id: "export",
            label: "导出星历 CSV",
            icon: <Download className="h-4 w-4" />,
            shortcut: "⌘E",
            onSelect: () => notify({ title: "已导出星历 CSV", tone: "success" }),
          },
          {
            type: "item",
            id: "copy-ra",
            label: "复制目标赤经",
            icon: <Copy className="h-4 w-4" />,
            shortcut: "⌘C",
            onSelect: () => notify({ title: "已复制 RA 05h 35m", tone: "info" }),
          },
          { type: "separator" },
          {
            type: "checkbox",
            id: "grid",
            label: "显示赤道经纬网",
            checked: showGrid,
            onCheckedChange: setShowGrid,
          },
          {
            type: "checkbox",
            id: "track",
            label: "自动恒星跟踪",
            checked: autoTrack,
            onCheckedChange: setAutoTrack,
          },
          { type: "separator" },
          {
            type: "submenu",
            id: "proj",
            label: "天球投影模式",
            icon: <Globe className="h-4 w-4" />,
            items: [
              {
                type: "radio-group",
                id: "projection-mode",
                label: "选择投影",
                value: projection,
                onValueChange: setProjection,
                options: [
                  { value: "eq", label: "赤道投影 (Equatorial)" },
                  { value: "ec", label: "黄道投影 (Ecliptic)" },
                  { value: "ga", label: "银道投影 (Galactic)" },
                ],
              },
            ],
          },
          { type: "separator" },
          {
            type: "item",
            id: "abort",
            label: "终止当前观测",
            icon: <Trash2 className="h-4 w-4" />,
            danger: true,
            onSelect: () => notify({ title: "已中断观测任务", tone: "warning" }),
          },
        ]}
      />
      <p className="text-[12px] text-[var(--star-text-muted)]">
        支持方向键漫游、子菜单 Esc 逐级返回、勾选框 Space 保持打开
      </p>
    </div>
  );
}

function AirlockDrawerDemo({
  side,
  size,
  reveal,
  floating,
}: {
  side: "left" | "right" | "bottom";
  size: "sm" | "md" | "lg";
  reveal: AirlockDrawerReveal;
  floating: boolean;
}) {
  const [open, setOpen] = useState(false);
  const triggerWrapRef = useRef<HTMLSpanElement | null>(null);
  return (
    <div className="flex flex-col items-center gap-3">
      <span ref={triggerWrapRef} className="inline-flex">
        <StarButton variant="orbit" onClick={() => setOpen(true)}>
          开启星域抽屉 ({reveal})
        </StarButton>
      </span>
      <p className="text-[12px] text-[var(--star-text-muted)]">
        原生 <code className="font-star-mono text-[var(--star-spark)]">&lt;dialog&gt;</code> Top Layer ·{" "}
        <code className="font-star-mono text-[var(--star-spark)]">{reveal}</code> 弹出 +{" "}
        {floating ? "悬浮星穹舱" : "贴边停靠"}
      </p>
      <AirlockDrawer
        open={open}
        onOpenChange={setOpen}
        side={side}
        size={size}
        reveal={reveal}
        floating={floating}
        triggerRef={triggerWrapRef}
        title="深空探测器检视面板"
        description="Voyager-IX · 当前距日心 164.2 AU"
        footer={
          <>
            <StarButton variant="glass" size="sm" onClick={() => setOpen(false)}>
              收起
            </StarButton>
            <StarButton variant="nebula" size="sm" onClick={() => setOpen(false)}>
              同步参数
            </StarButton>
          </>
        }
      >
        <div className="space-y-4">
          <BeaconAlert
            tone="info"
            variant="bordered"
            title="遥测通道稳定"
            description="往返光时 22 小时 44 分钟，下行信噪比 +14.2 dB。"
          />
          <StarField label="观测备注" description="保存至任务日志归档">
            <StarTextarea placeholder="记录光谱偏移或姿控调整说明…" rows={4} />
          </StarField>
        </div>
      </AirlockDrawer>
    </div>
  );
}

function StarFormFieldDemo({ orientation }: { orientation: "vertical" | "horizontal" }) {
  const { notify } = useStarToast();
  const [target, setTarget] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const targetError = submitted && !target.trim() ? "请填写目标天体编号" : undefined;

  return (
    <StarForm
      className="w-full max-w-lg"
      errorSummary={targetError ? [targetError] : undefined}
      onValidSubmit={(data) => {
        notify({
          title: "观测申请已提交",
          description: `目标：${String(data.get("target") || "未指定")}`,
          tone: "success",
        });
      }}
    >
      <StarFieldset legend="观测任务申报" description="由 StarField 自动关联 label、error 与 aria-describedby">
        <StarField
          label="目标编号"
          description="支持梅西耶 / NGC 编号"
          error={targetError}
          required
          orientation={orientation}
        >
          <StarInput
            name="target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="例如 M42"
          />
        </StarField>
        <StarField label="申请备注" orientation={orientation}>
          <StarTextarea name="notes" placeholder="补充滤光片与曝光需求…" minRows={2} showCount maxLength={120} />
        </StarField>
      </StarFieldset>
      <div className="flex justify-end">
        <StarButton
          type="submit"
          variant="nebula"
          size="sm"
          onClick={() => setSubmitted(true)}
        >
          校验并提交
        </StarButton>
      </div>
    </StarForm>
  );
}

function ConstellationCheckboxDemo() {
  const [bands, setBands] = useState<string[]>(["visible", "infrared"]);
  const [allChecked, setAllChecked] = useState<boolean | "indeterminate">("indeterminate");

  return (
    <div className="w-full max-w-md space-y-5">
      <ConstellationCheckbox
        checked={allChecked}
        onCheckedChange={(checked) => {
          setAllChecked(checked);
          setBands(checked ? ["visible", "infrared", "radio"] : []);
        }}
        label="全波段同步观测"
        description="支持 indeterminate 混合态与星座连线勾选动画"
      />
      <div className="border-t border-[var(--star-hairline)] pt-4">
        <ConstellationCheckboxGroup
          label="启用观测波段"
          value={bands}
          onValueChange={(next) => {
            setBands(next);
            setAllChecked(next.length === 0 ? false : next.length === 3 ? true : "indeterminate");
          }}
          options={[
            { value: "visible", label: "可见光 (400–700 nm)", description: "主力光学口径" },
            { value: "infrared", label: "近红外 (0.7–5 μm)", description: "穿透星际尘埃带" },
            { value: "radio", label: "射电 (21 cm 氢线)", description: "绘制星系旋臂结构" },
          ]}
        />
      </div>
    </div>
  );
}

function OrbitalRadioGroupDemo({
  variant,
  orientation,
}: {
  variant: "default" | "card";
  orientation: "vertical" | "horizontal";
}) {
  const [mode, setMode] = useState("deep");
  return (
    <OrbitalRadioGroup
      label="巡天采集模式"
      description="原生 radio 漫游焦点 + 轨道核心圆点共享布局过渡"
      variant={variant}
      orientation={orientation}
      value={mode}
      onValueChange={setMode}
      options={[
        { value: "quick", label: "快速扫描", description: "单帧 15 秒 · 广域初筛", badge: "15s" },
        { value: "deep", label: "深场叠拍", description: "多帧堆栈 · 极暗天体", badge: "120s" },
        { value: "spectro", label: "高分辨光谱", description: "夫琅禾费谱线精确测速", badge: "R=50k" },
      ]}
      className="w-full max-w-xl"
    />
  );
}

function StarTextareaDemo({
  autoResize,
  showCount,
  showError,
}: {
  autoResize: boolean;
  showCount: boolean;
  showError: boolean;
}) {
  const [val, setVal] = useState("M42 猎户座大星云中心四边形星团视宁度优良，建议继续采集 Hα 窄带帧。");
  return (
    <div className="w-full max-w-md">
      <StarTextarea
        label="观测日志摘要"
        helperText="支持等宽字数遥测计与自动增高"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        autoResize={autoResize}
        showCount={showCount}
        maxLength={120}
        error={showError ? "日志内容超出单帧电文允许长度。" : undefined}
      />
    </div>
  );
}

function OrbitSelectDemo({
  size,
  clearable,
}: {
  size: "sm" | "md" | "lg";
  clearable: boolean;
}) {
  const [target, setTarget] = useState("m31");
  const [nativeVal, setNativeVal] = useState("deep-space");
  return (
    <div className="grid w-full max-w-xl gap-5 sm:grid-cols-2">
      <OrbitSelect
        label="目标星体 (OrbitSelect)"
        size={size}
        clearable={clearable}
        value={target}
        onValueChange={setTarget}
        placeholder="选择深空目标…"
        options={[
          { value: "m31", label: "仙女座星系 M31", description: "2.54 Mly", group: "星系" },
          { value: "m51", label: "涡状星系 M51", description: "23 Mly", group: "星系" },
          { value: "m42", label: "猎户座大星云 M42", description: "1.34 kly", group: "星云" },
          { value: "m57", label: "环状星云 M57", description: "2.57 kly", group: "星云", disabled: true },
        ]}
      />
      <OrbitNativeSelect
        label="原生精简版 (OrbitNativeSelect)"
        value={nativeVal}
        onChange={(e) => setNativeVal(e.target.value)}
        options={[
          { value: "deep-space", label: "深空星尘 (Deep Space)" },
          { value: "observatory", label: "天文星图 (Observatory)" },
          { value: "nebula", label: "璀璨极光 (Nebula)" },
          { value: "orbital", label: "轨道仪表 (Orbital)" },
        ]}
      />
    </div>
  );
}

function PhaseSegmentedDemo({ size }: { size: "sm" | "md" | "lg" }) {
  const [single, setSingle] = useState("month");
  const [multi, setMulti] = useState<string[]>(["left", "center"]);
  const [starred, setStarred] = useState(true);

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-5">
      <PhaseSegmented
        ariaLabel="星历时间尺度"
        size={size}
        value={single}
        onValueChange={setSingle}
        items={[
          { value: "day", label: "恒星日" },
          { value: "month", label: "朔望月" },
          { value: "year", label: "回归年" },
        ]}
      />
      <div className="flex flex-wrap items-center justify-center gap-3">
        <PhaseSegmented
          type="multiple"
          ariaLabel="对齐方式"
          size="sm"
          value={multi}
          onValueChange={setMulti}
          items={[
            { value: "left", label: <AlignLeft className="h-4 w-4" aria-label="左对齐" /> },
            { value: "center", label: <AlignCenter className="h-4 w-4" aria-label="居中对齐" /> },
            { value: "right", label: <AlignRight className="h-4 w-4" aria-label="右对齐" /> },
          ]}
        />
        <StarToggle pressed={starred} onPressedChange={setStarred} size="sm">
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{starred ? "已加星标" : "星标"}</span>
        </StarToggle>
      </div>
    </div>
  );
}

function LaunchCodeInputDemo({
  mask,
  showError,
  showConstellationChain,
}: {
  mask: boolean;
  showError: boolean;
  showConstellationChain: boolean;
}) {
  const { notify } = useStarToast();
  const [code, setCode] = useState("482");
  return (
    <div className="flex flex-col items-center gap-3">
      <LaunchCodeInput
        label="星门解锁口令"
        helperText="支持直接粘贴 6 位数字，完成后触发扫描光带"
        separatorAt={3}
        mask={mask}
        showConstellationChain={showConstellationChain}
        value={code}
        onChange={setCode}
        error={showError ? "口令校验未通过，请重新输入。" : undefined}
        onComplete={(full) =>
          notify({
            title: "口令校验完成",
            description: `已接收解锁码：${full}`,
            tone: "success",
          })
        }
      />
    </div>
  );
}

function StarfieldComboboxDemo({ multiple }: { multiple: boolean }) {
  const [singleVal, setSingleVal] = useState("M42");
  const [multiVal, setMultiVal] = useState<string[]>(["M31", "M45"]);
  const options = MESSIER_CATALOG.map((obj) => ({
    value: obj.id,
    label: `${obj.id} ${obj.name}`,
    subtitle: `${obj.constellation} · ${obj.type}`,
    group: obj.type.includes("星系") ? "河外星系" : "银河系天体",
    keywords: [obj.id, obj.constellation, obj.type],
  }));

  return (
    <div className="w-full max-w-md">
      {multiple ? (
        <StarfieldCombobox
          multiple
          label="批量观测队列（多选）"
          helperText="支持输入筛选、匹配高亮与退格键删除星尘标签"
          options={options}
          value={multiVal}
          onValueChange={setMultiVal}
          creatable
          clearable
        />
      ) : (
        <StarfieldCombobox
          label="快速定位天体（单选）"
          helperText="支持拼音/编号检索与中文输入法合成保护"
          options={options}
          value={singleVal}
          onValueChange={setSingleVal}
          clearable
        />
      )}
    </div>
  );
}

function VernierNumberInputDemo({ scrubbable }: { scrubbable: boolean }) {
  const [ra, setRa] = useState(18.62);
  const [exp, setExp] = useState(120);
  return (
    <div className="grid w-full max-w-lg gap-5 sm:grid-cols-2">
      <VernierNumberInput
        label="赤经微调 (h)"
        helperText="拖拽底部游标尺或 Shift+↑/↓ 快速步进"
        value={ra}
        onValueChange={setRa}
        min={0}
        max={24}
        step={0.05}
        shiftStep={1}
        precision={2}
        prefix="RA"
        suffix="h"
        scrubbable={scrubbable}
      />
      <VernierNumberInput
        label="单帧曝光 (s)"
        helperText="范围 1 – 3600 秒"
        value={exp}
        onValueChange={setExp}
        min={1}
        max={3600}
        step={5}
        shiftStep={30}
        suffix="s"
        scrubbable={scrubbable}
      />
    </div>
  );
}

function EphemerisPickerDemo({
  mode,
  showLunarPhase,
}: {
  mode: "single" | "range";
  showLunarPhase: boolean;
}) {
  const [date, setDate] = useState<Date | null>(() => new Date(2026, 11, 24));
  const [range, setRange] = useState<EphemerisRange>({
    start: new Date(2026, 11, 20),
    end: new Date(2026, 11, 28),
  });
  return (
    <div className="w-full max-w-sm">
      {mode === "range" ? (
        <EphemerisPicker
          mode="range"
          label="深空观测窗口"
          helperText="选择起止日期，内置 J2000 朔望月相指示"
          value={range}
          onValueChange={setRange}
          showLunarPhase={showLunarPhase}
          clearable
        />
      ) : (
        <EphemerisPicker
          mode="single"
          label="目标过中天日期"
          helperText="方向键 ±1/±7 天，PageUp/Down 切换月份"
          value={date}
          onValueChange={setDate}
          showLunarPhase={showLunarPhase}
          clearable
          presets={[
            { label: "今天", value: () => new Date() },
            { label: "7 天后", value: () => new Date(Date.now() + 7 * 86400000) },
          ]}
        />
      )}
    </div>
  );
}

function CatalogTableDemo({
  selectable,
  searchable,
  loading,
  dense,
}: {
  selectable: boolean;
  searchable: boolean;
  loading: boolean;
  dense: boolean;
}) {
  return (
    <div className="w-full">
      <CatalogTable
        caption="梅西耶深空星表样本"
        captionHidden
        data={MESSIER_CATALOG}
        columns={MESSIER_COLUMNS}
        rowKey={(row) => row.id}
        selectable={selectable}
        searchable={searchable}
        loading={loading}
        dense={dense}
        pagination={{ pageSize: 5, showTotal: true }}
      />
    </div>
  );
}

function OrbitPaginationDemo({
  showQuickJumper,
  compact,
}: {
  showQuickJumper: boolean;
  compact: boolean;
}) {
  const [page, setPage] = useState(4);
  const [pageSize, setPageSize] = useState(10);
  return (
    <OrbitPagination
      page={page}
      total={184}
      pageSize={pageSize}
      pageSizeOptions={[10, 20, 50]}
      onPageChange={setPage}
      onPageSizeChange={(next) => {
        setPageSize(next);
        setPage(1);
      }}
      showTotal
      showQuickJumper={showQuickJumper}
      compact={compact}
    />
  );
}

function ConstellationBreadcrumbDemo({
  separator,
  maxItems,
}: {
  separator: "star" | "chevron" | "slash";
  maxItems: number;
}) {
  return (
    <div className="flex flex-col items-center gap-3">
      <ConstellationBreadcrumb
        separator={separator}
        maxItems={maxItems}
        items={[
          { label: "总控台", href: "#top", icon: <Compass className="h-3.5 w-3.5" /> },
          { label: "北天星域", href: "#scenes" },
          { label: "猎户座旋臂", href: "#scenes" },
          { label: "梅西耶星表", href: "#playground" },
          { label: "M42 猎户座大星云" },
        ]}
      />
      <p className="text-[12px] text-[var(--star-text-muted)]">
        调小最大显示节点数可体验自动折叠为可点击星云省略菜单
      </p>
    </div>
  );
}

function BridgeSidebarDemo() {
  const [activeId, setActiveId] = useState("catalog");
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex w-full flex-col gap-4">
      <StarNavMenu
        ariaLabel="顶部星域导航"
        items={[
          { id: "home", label: "总览", active: true, href: "#top" },
          {
            id: "systems",
            label: "星系目录",
            children: [
              { id: "mw", label: "银河系", description: "本星系群主力旋涡星系", icon: <Orbit className="h-4 w-4" /> },
              { id: "m31", label: "仙女座 M31", description: "距地球 254 万光年", icon: <Telescope className="h-4 w-4" /> },
            ],
          },
          { id: "docs", label: "规范手册", href: "#playground" },
        ]}
      />
      <div className="flex h-72 overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-bg-elevated)]">
        <BridgeSidebar
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          activeId={activeId}
          onSelect={(item) => setActiveId(item.id)}
          header={
            <span className="font-star-mono text-[12px] font-semibold tracking-wider text-[var(--star-accent)]">
              {collapsed ? "ST" : "STAR BRIDGE"}
            </span>
          }
          groups={[
            {
              id: "obs",
              title: "观测站",
              items: [
                { id: "catalog", label: "星表总览", icon: <Layers className="h-4 w-4" />, badge: "9" },
                { id: "radio", label: "射电阵列", icon: <Radio className="h-4 w-4" /> },
                { id: "missions", label: "发射排程", icon: <Rocket className="h-4 w-4" /> },
              ],
            },
            {
              id: "sys",
              title: "系统",
              items: [
                { id: "prefs", label: "星域设置", icon: <Settings className="h-4 w-4" /> },
              ],
            },
          ]}
          className="h-full"
        />
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <p className="font-star-mono text-[12px] text-[var(--star-text-faint)]">ACTIVE ROUTE</p>
          <p className="font-star-display text-2xl text-[var(--star-text)]">{activeId}</p>
          <p className="text-[12px] text-[var(--star-text-muted)]">点击左上角按钮收起为窄轨并悬停查看提示</p>
        </div>
      </div>
    </div>
  );
}

function ParallaxAccordionDemo({
  type,
  variant,
}: {
  type: "single" | "multiple";
  variant: "separated" | "bordered" | "flush";
}) {
  return (
    <div className="w-full max-w-lg space-y-4">
      <ParallaxAccordion
        type={type}
        variant={variant}
        defaultValue={type === "single" ? "item-1" : ["item-1"]}
        items={[
          {
            id: "item-1",
            title: "基于原生 <details> 构建",
            subtitle: "平滑 ::details-content 高度过渡",
            content:
              "不劫持方向键、不把标题塞进 <summary>，在支持 interpolate-size 的浏览器上自动获得原生丝滑展开动画。",
          },
          {
            id: "item-2",
            title: "四套星域主题自适应",
            subtitle: "Deep Space · Observatory · Nebula · Orbital",
            content:
              "所有分隔线、星标旋转指示器与文字对比度均由 --star-* 语义令牌驱动，无需额外覆盖样式。",
          },
          {
            id: "item-3",
            title: "减弱动效与高对比度支持",
            subtitle: "prefers-reduced-motion · forced-colors",
            content:
              "系统开启减弱动效或用户切换至「静态」档位后，自动禁用高度过渡与星标旋转。",
          },
        ]}
      />
      <StarCollapsible
        trigger={
          <span className="flex items-center gap-2 text-sm text-[var(--star-text-muted)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--star-accent)]" aria-hidden="true" />
            <span>展开独立折叠区块 (StarCollapsible)</span>
          </span>
        }
      >
        <p className="pt-2 text-[13px] text-[var(--star-text-muted)]">
          适合嵌入表单高级参数或筛选条件折叠区。
        </p>
      </StarCollapsible>
    </div>
  );
}

function StarButtonGroupDemo({
  orientation,
  attached,
}: {
  orientation: "horizontal" | "vertical";
  attached: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-5">
      <StarButtonGroup orientation={orientation} attached={attached} ariaLabel="星图操作组">
        <StarButton variant="glass" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />}>
          预览
        </StarButton>
        <StarButton variant="glass" size="sm" leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
          刷新
        </StarButton>
        <StarButton variant="glass" size="sm" leftIcon={<Download className="h-3.5 w-3.5" />}>
          导出
        </StarButton>
      </StarButtonGroup>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <StarCopyButton value="RA 18h 36m 56.3s · Dec +38° 47′ 01″" label="复制织女星坐标" />
        <StarButton variant="destructive" size="sm" leftIcon={<Trash2 className="h-3.5 w-3.5" />}>
          危险操作
        </StarButton>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* P0 Registry Entries (22 standalone items)                                  */
/* -------------------------------------------------------------------------- */

export const P0_REGISTRY_ENTRIES: RegistryEntry[] = [
  // Overlays & Feedback (6)
  {
    id: "corona-popover",
    name: "CoronaPopover",
    zhName: "星冕玻璃浮层",
    category: "overlays",
    description: "基于原生 Top-Layer popover='manual'（带 portal 回退）的定位浮层，支持自动翻转、箭头与 LIFO Esc 管理。",
    fileName: "corona-popover.tsx",
    loadSource: raw(() => import("@/components/star-ui/corona-popover.tsx?raw")),
    usageCode: `import { CoronaPopover } from "@/components/star-ui/corona-popover";
import { StarButton } from "@/components/star-ui/star-button";

export function PopoverExample() {
  return (
    <CoronaPopover showArrow trigger={<StarButton>打开浮层</StarButton>}>
      <p className="text-sm">深空玻璃浮层内容</p>
    </CoronaPopover>
  );
}`,
    controls: [
      {
        key: "side",
        label: "弹出方向",
        type: "select",
        options: [
          { label: "下方 (bottom)", value: "bottom" },
          { label: "上方 (top)", value: "top" },
          { label: "左侧 (left)", value: "left" },
          { label: "右侧 (right)", value: "right" },
        ],
        defaultValue: "bottom",
      },
      { key: "showArrow", label: "显示指向箭头", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <CoronaPopoverDemo side={p.side as OrbitalSide} showArrow={Boolean(p.showArrow)} />
    ),
  },
  {
    id: "star-menu",
    name: "StarMenu",
    zhName: "星轨下拉菜单",
    category: "overlays",
    description: "完整 WAI-ARIA 键盘操作菜单：支持子菜单、勾选框、单选组、快捷键角标、危险项与 LIFO Esc 逐级关闭。",
    fileName: "star-menu.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-menu.tsx?raw")),
    usageCode: `import { StarMenu } from "@/components/star-ui/star-menu";
import { StarButton } from "@/components/star-ui/star-button";

export function ActionMenu() {
  return (
    <StarMenu
      trigger={<StarButton variant="glass">操作</StarButton>}
      items={[
        { type: "item", id: "copy", label: "复制坐标", shortcut: "⌘C" },
        { type: "separator" },
        { type: "item", id: "del", label: "移除目标", danger: true },
      ]}
    />
  );
}`,
    controls: [],
    renderPreview: () => <StarMenuDemo />,
  },
  {
    id: "airlock-drawer",
    name: "AirlockDrawer",
    zhName: "气闸边缘抽屉",
    category: "overlays",
    description: "基于原生 <dialog> Top Layer 的星域悬浮抽屉，内置星门裂缝、光点跃迁、引力星蚀、望远镜凝结 4 套弹出动效与焦点隔离。",
    fileName: "airlock-drawer.tsx",
    loadSource: raw(() => import("@/components/star-ui/airlock-drawer.tsx?raw")),
    usageCode: `import { useState } from "react";
import { AirlockDrawer } from "@/components/star-ui/airlock-drawer";

export function Inspector() {
  const [open, setOpen] = useState(false);
  return (
    <AirlockDrawer open={open} onOpenChange={setOpen} side="right" reveal="rift" title="检视面板">
      抽屉内容
    </AirlockDrawer>
  );
}`,
    controls: [
      {
        key: "reveal",
        label: "弹出动效",
        type: "select",
        options: [
          { label: "星门裂缝 (rift)", value: "rift" },
          { label: "光点跃迁 (photon)", value: "photon" },
          { label: "引力星蚀 (eclipse)", value: "eclipse" },
          { label: "望远镜凝结 (hologram)", value: "hologram" },
        ],
        defaultValue: "rift",
      },
      {
        key: "side",
        label: "停靠边缘",
        type: "select",
        options: [
          { label: "右侧 (right)", value: "right" },
          { label: "左侧 (left)", value: "left" },
          { label: "底部 (bottom)", value: "bottom" },
        ],
        defaultValue: "right",
      },
      {
        key: "size",
        label: "面板尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "md",
      },
      {
        key: "floating",
        label: "悬浮星穹舱",
        type: "boolean",
        defaultValue: true,
      },
    ],
    renderPreview: (p) => (
      <AirlockDrawerDemo
        side={p.side as "left" | "right" | "bottom"}
        size={p.size as "sm" | "md" | "lg"}
        reveal={p.reveal as AirlockDrawerReveal}
        floating={Boolean(p.floating)}
      />
    ),
  },
  {
    id: "beacon-alert",
    name: "BeaconAlert",
    zhName: "信标状态横幅",
    category: "overlays",
    description: "四色语义内联警告与状态横幅，自动匹配 role='alert' / 'status'，左侧配 2px 光谱条与脉冲星点。",
    fileName: "beacon-alert.tsx",
    loadSource: raw(() => import("@/components/star-ui/beacon-alert.tsx?raw")),
    usageCode: `import { BeaconAlert } from "@/components/star-ui/beacon-alert";

export function SystemBanner() {
  return (
    <BeaconAlert
      tone="warning"
      variant="bordered"
      title="太阳风扰动预警"
      description="未来 2 小时低轨信噪比可能出现短暂波动。"
      dismissible
    />
  );
}`,
    controls: [
      {
        key: "tone",
        label: "语义色调",
        type: "select",
        options: [
          { label: "信息 (info)", value: "info" },
          { label: "成功 (success)", value: "success" },
          { label: "警示 (warning)", value: "warning" },
          { label: "危险 (danger)", value: "danger" },
        ],
        defaultValue: "warning",
      },
      {
        key: "variant",
        label: "视觉样式",
        type: "select",
        options: [
          { label: "柔和 (subtle)", value: "subtle" },
          { label: "描边 (bordered)", value: "bordered" },
          { label: "横幅 (banner)", value: "banner" },
        ],
        defaultValue: "bordered",
      },
      { key: "dismissible", label: "允许关闭", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <BeaconAlert
        className="w-full max-w-lg"
        tone={p.tone as BeaconAlertTone}
        variant={p.variant as BeaconAlertVariant}
        dismissible={Boolean(p.dismissible)}
        title={
          p.tone === "danger"
            ? "推进器燃料压力异常"
            : p.tone === "warning"
              ? "太阳耀斑活动增强"
              : p.tone === "success"
                ? "深空链路已锁定"
                : "星历表同步通知"
        }
        description="所有颜色与描边均绑定 --star-info / success / warning / danger 语义令牌。"
      />
    ),
  },
  {
    id: "nebula-skeleton",
    name: "NebulaSkeleton",
    zhName: "星云流光骨架屏",
    category: "overlays",
    description: "aria-hidden 星云微光占位符，内置文本、矩形、圆形、卡片与表格行（NebulaSkeletonRow）形态。",
    fileName: "nebula-skeleton.tsx",
    loadSource: raw(() => import("@/components/star-ui/nebula-skeleton.tsx?raw")),
    usageCode: `import { NebulaSkeleton } from "@/components/star-ui/nebula-skeleton";

export function LoadingCard() {
  return <NebulaSkeleton variant="card" animated />;
}`,
    controls: [
      {
        key: "variant",
        label: "占位形态",
        type: "select",
        options: [
          { label: "文本行 (text)", value: "text" },
          { label: "卡片 (card)", value: "card" },
          { label: "矩形 (rect)", value: "rect" },
          { label: "圆形 (circle)", value: "circle" },
        ],
        defaultValue: "card",
      },
      { key: "animated", label: "流光扫掠", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="w-full max-w-md">
        <NebulaSkeleton
          variant={p.variant as NebulaSkeletonVariant}
          animated={Boolean(p.animated)}
          lines={3}
          height={p.variant === "rect" ? 120 : p.variant === "circle" ? 72 : undefined}
          width={p.variant === "circle" ? 72 : undefined}
        />
      </div>
    ),
  },
  {
    id: "deep-void-empty",
    name: "DeepVoidEmpty",
    zhName: "深空虚空空状态",
    category: "overlays",
    description: "内置 5 种主题自适应天文线稿 SVG（empty / search / 404 / success / error）与动作按钮插槽。",
    fileName: "deep-void-empty.tsx",
    loadSource: raw(() => import("@/components/star-ui/deep-void-empty.tsx?raw")),
    usageCode: `import { DeepVoidEmpty } from "@/components/star-ui/deep-void-empty";
import { StarButton } from "@/components/star-ui/star-button";

export function EmptyView() {
  return (
    <DeepVoidEmpty
      preset="search"
      action={<StarButton size="sm">重置筛选</StarButton>}
    />
  );
}`,
    controls: [
      {
        key: "preset",
        label: "预设场景",
        type: "select",
        options: [
          { label: "空数据 (empty)", value: "empty" },
          { label: "无搜索结果 (search)", value: "search" },
          { label: "迷航 404 (404)", value: "404" },
          { label: "完成 (success)", value: "success" },
          { label: "故障 (error)", value: "error" },
        ],
        defaultValue: "404",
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
    ],
    renderPreview: (p) => (
      <DeepVoidEmpty
        preset={p.preset as DeepVoidEmptyPreset}
        size={p.size as DeepVoidEmptySize}
        action={<StarButton variant="orbit" size="sm">返回航道</StarButton>}
      />
    ),
  },

  // Forms (10)
  {
    id: "star-form-field",
    name: "StarFormField",
    zhName: "星域表单字段体系",
    category: "forms",
    description: "包含 StarForm、StarField、StarFieldset 与 StarLabel，统一注入 id、aria-invalid、描述关联与首错聚焦。",
    fileName: "star-form-field.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-form-field.tsx?raw")),
    usageCode: `import { StarForm, StarField } from "@/components/star-ui/star-form-field";
import { StarInput } from "@/components/star-ui/star-input";

export function ObservationForm() {
  return (
    <StarForm onValidSubmit={(data) => console.log(Object.fromEntries(data))}>
      <StarField label="目标编号" required>
        <StarInput name="target" placeholder="M31" />
      </StarField>
    </StarForm>
  );
}`,
    controls: [
      {
        key: "orientation",
        label: "字段排布",
        type: "select",
        options: [
          { label: "垂直 (vertical)", value: "vertical" },
          { label: "水平 (horizontal)", value: "horizontal" },
        ],
        defaultValue: "vertical",
      },
    ],
    renderPreview: (p) => (
      <StarFormFieldDemo orientation={p.orientation as "vertical" | "horizontal"} />
    ),
  },
  {
    id: "constellation-checkbox",
    name: "ConstellationCheckbox",
    zhName: "星座连线复选框",
    category: "forms",
    description: "原生 checkbox 驱动三节点星座 SVG 勾选绘制与混合态 (indeterminate)，配套 ConstellationCheckboxGroup。",
    fileName: "constellation-checkbox.tsx",
    loadSource: raw(() => import("@/components/star-ui/constellation-checkbox.tsx?raw")),
    usageCode: `import { ConstellationCheckbox } from "@/components/star-ui/constellation-checkbox";

export function BandToggle() {
  return <ConstellationCheckbox defaultChecked label="启用近红外滤光" />;
}`,
    controls: [],
    renderPreview: () => <ConstellationCheckboxDemo />,
  },
  {
    id: "orbital-radio-group",
    name: "OrbitalRadioGroup",
    zhName: "轨道单选组",
    category: "forms",
    description: "语义化 role='radiogroup' 原生单选组，支持卡片式变体、键盘漫游与共享布局核心星点动画。",
    fileName: "orbital-radio-group.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbital-radio-group.tsx?raw")),
    usageCode: `import { OrbitalRadioGroup } from "@/components/star-ui/orbital-radio-group";

export function ModePicker() {
  return (
    <OrbitalRadioGroup
      variant="card"
      defaultValue="deep"
      options={[
        { value: "quick", label: "快速扫描" },
        { value: "deep", label: "深场叠拍" },
      ]}
    />
  );
}`,
    controls: [
      {
        key: "variant",
        label: "外观变体",
        type: "select",
        options: [
          { label: "默认列表 (default)", value: "default" },
          { label: "卡片磁贴 (card)", value: "card" },
        ],
        defaultValue: "card",
      },
      {
        key: "orientation",
        label: "排布方向",
        type: "select",
        options: [
          { label: "垂直 (vertical)", value: "vertical" },
          { label: "水平 (horizontal)", value: "horizontal" },
        ],
        defaultValue: "vertical",
      },
    ],
    renderPreview: (p) => (
      <OrbitalRadioGroupDemo
        variant={p.variant as "default" | "card"}
        orientation={p.orientation as "vertical" | "horizontal"}
      />
    ),
  },
  {
    id: "star-textarea",
    name: "StarTextarea",
    zhName: "星轨多行文本域",
    category: "forms",
    description: "沿袭 StarInput 玻璃质感与中心展开星轨光带，支持自动增高、等宽字数遥测计与 StarField 上下文联动。",
    fileName: "star-textarea.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-textarea.tsx?raw")),
    usageCode: `import { StarTextarea } from "@/components/star-ui/star-textarea";

export function LogEditor() {
  return <StarTextarea label="观测日志" autoResize showCount maxLength={200} />;
}`,
    controls: [
      { key: "autoResize", label: "自动增高", type: "boolean", defaultValue: true },
      { key: "showCount", label: "显示字数统计", type: "boolean", defaultValue: true },
      { key: "showError", label: "显示错误态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <StarTextareaDemo
        autoResize={Boolean(p.autoResize)}
        showCount={Boolean(p.showCount)}
        showError={Boolean(p.showError)}
      />
    ),
  },
  {
    id: "orbit-select",
    name: "OrbitSelect",
    zhName: "星轨选择器",
    category: "forms",
    description: "基于 CoronaPopover 的可分组下拉选择器（支持键盘漫游、首字母检索与清除），附带原生轻量版 OrbitNativeSelect。",
    fileName: "orbit-select.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbit-select.tsx?raw")),
    usageCode: `import { OrbitSelect } from "@/components/star-ui/orbit-select";

export function TargetSelect() {
  return (
    <OrbitSelect
      label="观测目标"
      clearable
      options={[
        { value: "m31", label: "仙女座星系 M31" },
        { value: "m42", label: "猎户座大星云 M42" },
      ]}
    />
  );
}`,
    controls: [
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
      { key: "clearable", label: "显示清除按钮", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <OrbitSelectDemo size={p.size as "sm" | "md" | "lg"} clearable={Boolean(p.clearable)} />
    ),
  },
  {
    id: "phase-segmented",
    name: "PhaseSegmented",
    zhName: "相位分段控制器",
    category: "forms",
    description: "支持单选 (radiogroup + 滑光胶囊) 与多选 (group + aria-pressed) 模式，附带独立 StarToggle 开关按钮。",
    fileName: "phase-segmented.tsx",
    loadSource: raw(() => import("@/components/star-ui/phase-segmented.tsx?raw")),
    usageCode: `import { PhaseSegmented } from "@/components/star-ui/phase-segmented";

export function ScaleToggle() {
  return (
    <PhaseSegmented
      defaultValue="month"
      items={[
        { value: "day", label: "日" },
        { value: "month", label: "月" },
        { value: "year", label: "年" },
      ]}
    />
  );
}`,
    controls: [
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
    ],
    renderPreview: (p) => <PhaseSegmentedDemo size={p.size as "sm" | "md" | "lg"} />,
  },
  {
    id: "launch-code-input",
    name: "LaunchCodeInput",
    zhName: "星门发射口令框",
    category: "forms",
    description: "单真实 <input autoComplete='one-time-code'> 叠层渲染分格视觉，支持粘贴清洗、完成扫描光带与错误轻抖。",
    fileName: "launch-code-input.tsx",
    loadSource: raw(() => import("@/components/star-ui/launch-code-input.tsx?raw")),
    usageCode: `import { LaunchCodeInput } from "@/components/star-ui/launch-code-input";

export function VerifyCode() {
  return <LaunchCodeInput length={6} separatorAt={3} onComplete={(code) => console.log(code)} />;
}`,
    controls: [
      { key: "mask", label: "掩码隐藏输入", type: "boolean", defaultValue: false },
      { key: "showError", label: "触发错误震动态", type: "boolean", defaultValue: false },
      { key: "showConstellationChain", label: "星座锁链轨迹", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <LaunchCodeInputDemo
        mask={Boolean(p.mask)}
        showError={Boolean(p.showError)}
        showConstellationChain={Boolean(p.showConstellationChain)}
      />
    ),
  },
  {
    id: "starfield-combobox",
    name: "StarfieldCombobox",
    zhName: "星域搜索组合框",
    category: "forms",
    description: "支持模糊匹配高亮、分组、单/多选标签芯片、自定义新建条目、退格删标与中文 IME 输入保护。",
    fileName: "starfield-combobox.tsx",
    loadSource: raw(() => import("@/components/star-ui/starfield-combobox.tsx?raw")),
    usageCode: `import { StarfieldCombobox } from "@/components/star-ui/starfield-combobox";

export function ObjectSearch({ options }) {
  return <StarfieldCombobox multiple label="目标队列" options={options} creatable clearable />;
}`,
    controls: [
      { key: "multiple", label: "多选标签模式", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => <StarfieldComboboxDemo multiple={Boolean(p.multiple)} />,
  },
  {
    id: "vernier-number-input",
    name: "VernierNumberInput",
    zhName: "游标卡尺数值框",
    category: "forms",
    description: "语义化 spinbutton 数值输入，配左右步进按钮、等宽刻度线与可水平拖拽微调的游标尺。",
    fileName: "vernier-number-input.tsx",
    loadSource: raw(() => import("@/components/star-ui/vernier-number-input.tsx?raw")),
    usageCode: `import { VernierNumberInput } from "@/components/star-ui/vernier-number-input";

export function ExposureInput() {
  return <VernierNumberInput label="曝光时长" defaultValue={120} min={1} max={3600} suffix="s" />;
}`,
    controls: [
      { key: "scrubbable", label: "启用拖拽微调", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => <VernierNumberInputDemo scrubbable={Boolean(p.scrubbable)} />,
  },
  {
    id: "ephemeris-picker",
    name: "EphemerisPicker",
    zhName: "星历日期选择器",
    category: "forms",
    description: "纯本地 Date 运算零 UTC 漂移，支持单日/区间模式、J2000 朔望月相微标、快捷预设与完整键盘网格导航。",
    fileName: "ephemeris-picker.tsx",
    loadSource: raw(() => import("@/components/star-ui/ephemeris-picker.tsx?raw")),
    usageCode: `import { EphemerisPicker } from "@/components/star-ui/ephemeris-picker";

export function WindowPicker() {
  return <EphemerisPicker mode="range" label="观测窗口" showLunarPhase clearable />;
}`,
    controls: [
      {
        key: "mode",
        label: "选择模式",
        type: "select",
        options: [
          { label: "单日 (single)", value: "single" },
          { label: "区间 (range)", value: "range" },
        ],
        defaultValue: "range",
      },
      { key: "showLunarPhase", label: "显示月相指示", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <EphemerisPickerDemo
        mode={p.mode as "single" | "range"}
        showLunarPhase={Boolean(p.showLunarPhase)}
      />
    ),
  },

  // Data & Navigation (4)
  {
    id: "catalog-table",
    name: "CatalogTable",
    zhName: "星表数据表格",
    category: "data",
    description: "支持多列自然排序、实时检索、勾选/全选混合态、骨架加载、空状态、分页与实时朗读状态播报。",
    fileName: "catalog-table.tsx",
    loadSource: raw(() => import("@/components/star-ui/catalog-table.tsx?raw")),
    usageCode: `import { CatalogTable } from "@/components/star-ui/catalog-table";

export function StarCatalog({ data, columns }) {
  return <CatalogTable caption="梅西耶星表" data={data} columns={columns} rowKey={(r) => r.id} selectable searchable pagination />;
}`,
    controls: [
      { key: "selectable", label: "显示多选框", type: "boolean", defaultValue: true },
      { key: "searchable", label: "显示检索栏", type: "boolean", defaultValue: true },
      { key: "dense", label: "紧凑行距", type: "boolean", defaultValue: false },
      { key: "loading", label: "骨架加载态", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <CatalogTableDemo
        selectable={Boolean(p.selectable)}
        searchable={Boolean(p.searchable)}
        loading={Boolean(p.loading)}
        dense={Boolean(p.dense)}
      />
    ),
  },
  {
    id: "orbit-pagination",
    name: "OrbitPagination",
    zhName: "星轨分页导航",
    category: "data",
    description: "语义化分页导航，当前页自带共享布局星环高亮，支持总数统计、每页条数切换与快捷跳转输入框。",
    fileName: "orbit-pagination.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbit-pagination.tsx?raw")),
    usageCode: `import { OrbitPagination } from "@/components/star-ui/orbit-pagination";

export function Pager({ page, setPage }) {
  return <OrbitPagination page={page} total={184} pageSize={10} onPageChange={setPage} showTotal showQuickJumper />;
}`,
    controls: [
      { key: "showQuickJumper", label: "显示跳页输入框", type: "boolean", defaultValue: true },
      { key: "compact", label: "紧凑模式", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <OrbitPaginationDemo
        showQuickJumper={Boolean(p.showQuickJumper)}
        compact={Boolean(p.compact)}
      />
    ),
  },
  {
    id: "constellation-breadcrumb",
    name: "ConstellationBreadcrumb",
    zhName: "星链面包屑导航",
    category: "data",
    description: "支持星芒/尖角/斜杠分隔符，超出 maxItems 时自动折叠中间路径为交互式星冕浮层。",
    fileName: "constellation-breadcrumb.tsx",
    loadSource: raw(() => import("@/components/star-ui/constellation-breadcrumb.tsx?raw")),
    usageCode: `import { ConstellationBreadcrumb } from "@/components/star-ui/constellation-breadcrumb";

export function PathNav() {
  return (
    <ConstellationBreadcrumb
      maxItems={4}
      items={[
        { label: "首页", href: "/" },
        { label: "星表", href: "/catalog" },
        { label: "M42" },
      ]}
    />
  );
}`,
    controls: [
      {
        key: "separator",
        label: "分隔符号",
        type: "select",
        options: [
          { label: "四角星芒 (star)", value: "star" },
          { label: "尖括号 (chevron)", value: "chevron" },
          { label: "斜杠 (slash)", value: "slash" },
        ],
        defaultValue: "star",
      },
      { key: "maxItems", label: "最大显示层级", type: "range", min: 2, max: 5, step: 1, defaultValue: 4 },
    ],
    renderPreview: (p) => (
      <ConstellationBreadcrumbDemo
        separator={p.separator as "star" | "chevron" | "slash"}
        maxItems={Number(p.maxItems)}
      />
    ),
  },
  {
    id: "bridge-sidebar",
    name: "BridgeSidebar",
    zhName: "舰桥导航侧栏",
    category: "data",
    description: "可折叠窄轨侧栏（带 tooltip 提示与移动端气闸抽屉），同文件导出水平导航栏 StarNavMenu。",
    fileName: "bridge-sidebar.tsx",
    loadSource: raw(() => import("@/components/star-ui/bridge-sidebar.tsx?raw")),
    usageCode: `import { BridgeSidebar, StarNavMenu } from "@/components/star-ui/bridge-sidebar";

export function AppShell({ groups }) {
  return <BridgeSidebar groups={groups} activeId="catalog" />;
}`,
    controls: [],
    renderPreview: () => <BridgeSidebarDemo />,
  },

  // Core (2)
  {
    id: "parallax-accordion",
    name: "ParallaxAccordion",
    zhName: "视差星轨手风琴",
    category: "core",
    description: "基于原生 <details> + ::details-content 平滑过渡，支持单开/多开及独立 StarCollapsible 折叠块。",
    fileName: "parallax-accordion.tsx",
    loadSource: raw(() => import("@/components/star-ui/parallax-accordion.tsx?raw")),
    usageCode: `import { ParallaxAccordion } from "@/components/star-ui/parallax-accordion";

export function FAQ({ items }) {
  return <ParallaxAccordion type="single" variant="separated" items={items} />;
}`,
    controls: [
      {
        key: "type",
        label: "展开策略",
        type: "select",
        options: [
          { label: "手风琴单开 (single)", value: "single" },
          { label: "自由多开 (multiple)", value: "multiple" },
        ],
        defaultValue: "single",
      },
      {
        key: "variant",
        label: "视觉样式",
        type: "select",
        options: [
          { label: "分离卡片 (separated)", value: "separated" },
          { label: "整框分割 (bordered)", value: "bordered" },
          { label: "极简底线 (flush)", value: "flush" },
        ],
        defaultValue: "separated",
      },
    ],
    renderPreview: (p) => (
      <ParallaxAccordionDemo
        type={p.type as "single" | "multiple"}
        variant={p.variant as "separated" | "bordered" | "flush"}
      />
    ),
  },
  {
    id: "star-button-group",
    name: "StarButtonGroup",
    zhName: "星轨按钮组与复制",
    category: "core",
    description: "支持水平/垂直拼接合并圆角与边框的按钮组，同文件导出带无障碍播报的 StarCopyButton。",
    fileName: "star-button-group.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-button-group.tsx?raw")),
    usageCode: `import { StarButtonGroup, StarCopyButton } from "@/components/star-ui/star-button-group";
import { StarButton } from "@/components/star-ui/star-button";

export function Toolbar() {
  return (
    <StarButtonGroup>
      <StarButton variant="glass" size="sm">预览</StarButton>
      <StarCopyButton value="RA 18h 36m" />
    </StarButtonGroup>
  );
}`,
    controls: [
      {
        key: "orientation",
        label: "排布方向",
        type: "select",
        options: [
          { label: "水平 (horizontal)", value: "horizontal" },
          { label: "垂直 (vertical)", value: "vertical" },
        ],
        defaultValue: "horizontal",
      },
      { key: "attached", label: "拼接合并边框", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <StarButtonGroupDemo
        orientation={p.orientation as "horizontal" | "vertical"}
        attached={Boolean(p.attached)}
      />
    ),
  },
];
