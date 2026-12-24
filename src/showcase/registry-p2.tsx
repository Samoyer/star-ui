import { useRef, useState } from "react";
import {
  Archive,
  Bookmark,
  Compass,
  Copy,
  Download,
  Eye,
  Grid,
  Orbit,
  Plus,
  Radio,
  RotateCw,
  Satellite,
  Share2,
  Sparkles,
  Telescope,
  Trash2,
} from "lucide-react";

import type { RegistryEntry } from "./registry";
import { StarButton } from "@/components/star-ui/star-button";
import { StarBadge } from "@/components/star-ui/star-badge";
import { useStarToast } from "@/components/star-ui/supernova-toast";
import type { StarMenuEntry } from "@/components/star-ui/star-menu";

import { StarContextMenu } from "@/components/star-ui/star-context-menu";
import {
  StarMenubar,
  StarToolbar,
  StarToolbarGroup,
  StarToolbarItem,
} from "@/components/star-ui/star-toolbar";
import { OrbitalSplitter } from "@/components/star-ui/orbital-splitter";
import {
  CelestialFrame,
  type CelestialFrameRatio,
} from "@/components/star-ui/celestial-frame";
import { StarMapToc, type StarMapTocItem } from "@/components/star-ui/starmap-toc";
import {
  AscendBeacon,
  OrbitalFloatGroup,
} from "@/components/star-ui/ascend-beacon";
import { SelectionDock } from "@/components/star-ui/selection-dock";

import { SiderealTimePicker } from "@/components/star-ui/sidereal-time-picker";
import { SpectrumColorPicker } from "@/components/star-ui/spectrum-color-picker";
import { ConstellationTagsInput } from "@/components/star-ui/constellation-tags-input";
import { OrbitalCarousel } from "@/components/star-ui/orbital-carousel";
import { TelescopeImage } from "@/components/star-ui/telescope-image";
import {
  StarAlmanacCalendar,
  type AlmanacEvent,
} from "@/components/star-ui/star-almanac-calendar";
import { InlineStarEdit } from "@/components/star-ui/inline-star-edit";
import {
  StarLocaleProvider,
  useStarLocale,
  type StarLocaleCode,
} from "@/components/star-ui/star-locale-provider";

import { SplitFlapBoard } from "@/components/star-ui/split-flap-board";
import { CelestialLensCard } from "@/components/star-ui/celestial-lens-card";
import {
  HorizonExpandCard,
  type HorizonCardItem,
} from "@/components/star-ui/horizon-expand-card";
import {
  OrbitCardDeck,
  type OrbitDeckItem,
} from "@/components/star-ui/orbit-card-deck";
import {
  StellarScrollStage,
  type StellarChapter,
} from "@/components/star-ui/stellar-scroll-stage";
import { ProgressiveNebulaMask } from "@/components/star-ui/progressive-nebula-mask";
import {
  TransmissionDeck,
  type TransmissionItem,
} from "@/components/star-ui/transmission-deck";
import {
  HyperspaceChecklist,
  type HyperspaceTask,
} from "@/components/star-ui/hyperspace-checklist";
import { SpectralFocusText } from "@/components/star-ui/spectral-focus-text";
import { GeodesicMap, type GeodesicNode } from "@/components/star-ui/geodesic-map";
import { ScrubToReveal } from "@/components/star-ui/scrub-to-reveal";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

const NEBULA_ART_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
    <defs>
      <radialGradient id="g1" cx="42%" cy="46%" r="52%">
        <stop offset="0%" stop-color="#f0abfc" stop-opacity="0.82"/>
        <stop offset="32%" stop-color="#7c9cff" stop-opacity="0.52"/>
        <stop offset="68%" stop-color="#1e1b4b" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#05070e" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="g2" cx="65%" cy="56%" r="44%">
        <stop offset="0%" stop-color="#fde68a" stop-opacity="0.72"/>
        <stop offset="40%" stop-color="#38bdf8" stop-opacity="0.36"/>
        <stop offset="100%" stop-color="#05070e" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="core" cx="50%" cy="50%" r="18%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
        <stop offset="45%" stop-color="#bae6fd" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#7c9cff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="500" fill="#05070e"/>
    <ellipse cx="340" cy="240" rx="340" ry="200" fill="url(#g1)"/>
    <ellipse cx="520" cy="285" rx="280" ry="185" fill="url(#g2)"/>
    <circle cx="412" cy="252" r="96" fill="url(#core)"/>
    <circle cx="120" cy="90" r="1.6" fill="#dbe7ff"/>
    <circle cx="215" cy="145" r="1.2" fill="#fff2cf"/>
    <circle cx="670" cy="112" r="2.1" fill="#e0f2fe"/>
    <circle cx="590" cy="390" r="1.5" fill="#fde68a"/>
    <circle cx="165" cy="382" r="1.8" fill="#c4b5fd"/>
    <circle cx="486" cy="95" r="1.3" fill="#ffffff"/>
    <circle cx="722" cy="312" r="1.4" fill="#dbe7ff"/>
    <circle cx="310" cy="422" r="1.2" fill="#bae6fd"/>
    <text x="28" y="468" fill="#9aa1b5" font-family="ui-monospace,monospace" font-size="14" letter-spacing="2">M42 · ORION NEBULA · Ha/OIII SYNTHETIC PLATE</text>
  </svg>`,
)}`;

function StarContextMenuDemo({ showTriggerButton }: { showTriggerButton: boolean }) {
  const { notify } = useStarToast();
  const [gridEnabled, setGridEnabled] = useState(true);
  const [band, setBand] = useState<"opt" | "ir" | "radio">("opt");

  const items: StarMenuEntry[] = [
    {
      type: "item",
      id: "lock",
      label: "锁定赤经坐标",
      shortcut: "⌘L",
      icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" />,
      onSelect: () => notify({ title: "已锁定目标坐标", description: "M31 · RA 00h 42m", tone: "success" }),
    },
    {
      type: "checkbox",
      id: "grid",
      label: "显示经纬星网",
      checked: gridEnabled,
      onCheckedChange: setGridEnabled,
    },
    {
      type: "separator",
    },
    {
      type: "radio-group",
      id: "band-group",
      label: "成像波段",
      value: band,
      onValueChange: (v) => setBand(v as "opt" | "ir" | "radio"),
      options: [
        { value: "opt", label: "光学波段" },
        { value: "ir", label: "近红外波段" },
        { value: "radio", label: "射电波段" },
      ],
    },
    {
      type: "submenu",
      id: "export",
      label: "导出星图",
      icon: <Download className="h-3.5 w-3.5" aria-hidden="true" />,
      items: [
        {
          type: "item",
          id: "fits",
          label: "FITS 原始帧",
          onSelect: () => notify({ title: "已导出 FITS 序列", tone: "info" }),
        },
        {
          type: "item",
          id: "csv",
          label: "CSV 星表数据",
          onSelect: () => notify({ title: "已导出 CSV 星表", tone: "info" }),
        },
      ],
    },
    {
      type: "separator",
    },
    {
      type: "item",
      id: "purge",
      label: "清除缓存帧",
      danger: true,
      icon: <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />,
      onSelect: () => notify({ title: "已清空观测缓存", tone: "warning" }),
    },
  ];

  return (
    <StarContextMenu
      items={items}
      showTriggerButton={showTriggerButton}
      triggerLabel="打开视场菜单"
      className="w-full max-w-md"
    >
      <div className="flex flex-col items-center justify-center gap-2 rounded-[var(--star-radius)] border border-dashed border-[var(--star-border-strong)] bg-[var(--star-surface)] px-6 py-10 text-center">
        <Telescope className="h-6 w-6 text-[var(--star-accent)]" aria-hidden="true" />
        <p className="text-sm font-medium text-[var(--star-text)]">右键点击此处唤起星图菜单</p>
        <p className="font-star-mono text-[11px] text-[var(--star-text-faint)]">
          波段：{band.toUpperCase()} · 星网：{gridEnabled ? "ON" : "OFF"} · Shift+F10 可达
        </p>
      </div>
    </StarContextMenu>
  );
}

function StarToolbarDemo({ orientation }: { orientation: "horizontal" | "vertical" }) {
  const { notify } = useStarToast();
  const [grid, setGrid] = useState(true);
  const [tracking, setTracking] = useState(false);

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-5">
      <StarMenubar
        menus={[
          {
            id: "file",
            label: "文件",
            items: [
              { type: "item", id: "new", label: "新建观测脚本", shortcut: "⌘N", onSelect: () => notify({ title: "已新建观测脚本", tone: "info" }) },
              { type: "item", id: "exp", label: "导出 FITS", onSelect: () => notify({ title: "已加入导出队列", tone: "success" }) },
            ],
          },
          {
            id: "view",
            label: "视图",
            items: [
              { type: "checkbox", id: "m-grid", label: "赤道经纬网", checked: grid, onCheckedChange: setGrid },
              { type: "checkbox", id: "m-track", label: "自动导星锁定", checked: tracking, onCheckedChange: setTracking },
            ],
          },
        ]}
      />

      <StarToolbar
        orientation={orientation}
        ariaLabel="天文台工具栏"
        overflowItems={[
          { type: "item", id: "ov-share", label: "分享坐标", icon: <Share2 className="h-3.5 w-3.5" aria-hidden="true" />, onSelect: () => notify({ title: "坐标链接已复制", tone: "success" }) },
          { type: "item", id: "ov-archive", label: "归档日志", icon: <Archive className="h-3.5 w-3.5" aria-hidden="true" />, onSelect: () => notify({ title: "日志已归档", tone: "info" }) },
        ]}
      >
        <StarToolbarGroup ariaLabel="观测模式">
          <StarToolbarItem
            label="星网"
            icon={<Grid className="h-3.5 w-3.5" aria-hidden="true" />}
            pressed={grid}
            onPressedChange={setGrid}
            announcement={grid ? "已关闭星网" : "已开启星网"}
          />
          <StarToolbarItem
            label="导星"
            icon={<Orbit className="h-3.5 w-3.5" aria-hidden="true" />}
            pressed={tracking}
            onPressedChange={setTracking}
            announcement={tracking ? "已暂停自动导星" : "已开启自动导星"}
          />
        </StarToolbarGroup>
        <StarToolbarGroup ariaLabel="快捷操作">
          <StarToolbarItem
            label="校准"
            icon={<RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => notify({ title: "星盘校准完成", tone: "success" })}
          />
          <StarToolbarItem
            label="导出"
            icon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
            disabled
          />
        </StarToolbarGroup>
      </StarToolbar>
    </div>
  );
}

function StarMapTocDemo() {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const items: StarMapTocItem[] = [
    { id: "toc-sec-1", label: "观测概述", level: 1 },
    { id: "toc-sec-1a", label: "口径与视场", level: 2 },
    { id: "toc-sec-2", label: "窄带滤镜配置", level: 1 },
    { id: "toc-sec-2a", label: "Ha / OIII 通道", level: 2 },
    { id: "toc-sec-3", label: "归档校验流程", level: 1 },
  ];

  return (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-[180px_1fr]">
      <StarMapToc items={items} containerRef={scrollRef} ariaLabel="观测手册目录" />
      <div
        ref={scrollRef}
        className="star-scroll-area h-56 space-y-6 overflow-y-auto rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] p-4 text-sm text-[var(--star-text-muted)]"
      >
        {items.map((item) => (
          <section key={item.id} id={item.id} className="scroll-mt-3 space-y-1.5">
            <h4 className="font-medium text-[var(--star-text)]">{item.label}</h4>
            <p className="text-[12.5px] leading-relaxed">
              滚动右侧日志容器，左侧目录会自动通过 scroll-target-group 与 IntersectionObserver 双路径同步当前章节指示器与 aria-current 状态。
            </p>
            <div className="h-12 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[var(--star-bg-elevated)]/70" />
          </section>
        ))}
      </div>
    </div>
  );
}

function AscendBeaconDemo() {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const { notify } = useStarToast();

  return (
    <div className="relative h-64 w-full max-w-xl overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)]">
      <div
        ref={boxRef}
        className="star-scroll-area h-full space-y-4 overflow-y-auto p-5 pr-20"
      >
        <p className="text-xs text-[var(--star-text-faint)]">向下滚动容器触发 AscendBeacon 进度环返顶按钮</p>
        {Array.from({ length: 8 }, (_, idx) => (
          <div
            key={idx}
            className="rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[var(--star-bg-elevated)] p-3.5 text-sm text-[var(--star-text-muted)]"
          >
            遥测记录帧 #{String(idx + 1).padStart(2, "0")} · 视宁度 0.{(78 + idx).toString()}″
          </div>
        ))}
      </div>
      <AscendBeacon contained containerRef={boxRef} threshold={80} className="bottom-4 left-4 right-auto" />
      <OrbitalFloatGroup
        contained
        ariaLabel="快速天文操作"
        className="bottom-4 right-4"
        actions={[
          {
            id: "mark",
            label: "添加星标",
            icon: <Bookmark className="h-4 w-4" aria-hidden="true" />,
            onSelect: () => notify({ title: "已加入收藏星表", tone: "success" }),
          },
          {
            id: "copy",
            label: "复制赤经",
            icon: <Copy className="h-4 w-4" aria-hidden="true" />,
            onSelect: () => notify({ title: "已复制 RA 18h 36m", tone: "info" }),
          },
          {
            id: "new",
            label: "新建观测任务",
            icon: <Plus className="h-4 w-4" aria-hidden="true" />,
            onSelect: () => notify({ title: "已创建观测草案", tone: "info" }),
          },
        ]}
      />
    </div>
  );
}

function SelectionDockDemo({ position }: { position: "inline" | "sticky" | "fixed" }) {
  const [selected, setSelected] = useState<string[]>(["M31", "M42"]);
  const { notify } = useStarToast();
  const rows = ["M31", "M42", "M45", "M51"];

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {rows.map((id) => {
          const active = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(id)}
              className={`rounded-[var(--star-radius-control)] border px-3 py-2.5 text-sm transition-colors ${
                active
                  ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,transparent)] text-[var(--star-text)]"
                  : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)]"
              }`}
            >
              <span className="font-star-mono">{id}</span>
            </button>
          );
        })}
      </div>
      <SelectionDock
        count={selected.length}
        totalCount={rows.length}
        position={position}
        onSelectAll={() => setSelected(rows)}
        onClear={() => setSelected([])}
        actions={
          <StarButton
            size="sm"
            variant="nebula"
            onClick={() => notify({ title: `已导出 ${selected.length} 个天体`, tone: "success" })}
          >
            批量导出
          </StarButton>
        }
      />
    </div>
  );
}

function SiderealTimePickerDemo({
  format,
  showSeconds,
}: {
  format: "24h" | "12h";
  showSeconds: boolean;
}) {
  const [time, setTime] = useState<string | null>("21:35:00");
  return (
    <div className="w-full max-w-xs space-y-2">
      <SiderealTimePicker
        label="观测窗口时刻"
        value={time}
        onValueChange={setTime}
        format={format}
        showSeconds={showSeconds}
        clearable
        presets={["00:00:00", "21:30:00", "23:45:00"]}
      />
      <p className="font-star-mono text-[11px] text-[var(--star-text-faint)]">
        当前值：{time ?? "未设置"}
      </p>
    </div>
  );
}

function SpectrumColorPickerDemo({ showAlpha }: { showAlpha: boolean }) {
  const [color, setColor] = useState("#7c9cff");
  return (
    <div className="w-full max-w-xs space-y-2">
      <SpectrumColorPicker
        label="星云伪彩通道"
        value={color}
        onValueChange={setColor}
        showAlpha={showAlpha}
        helperText="支持 2D 饱和度/明度面板、色相与 Hex/RGB 切换"
      />
      <div className="flex items-center gap-2 font-star-mono text-[11px] text-[var(--star-text-faint)]">
        <span
          className="inline-block h-3 w-3 rounded-full border border-[var(--star-border-strong)]"
          style={{ backgroundColor: color }}
        />
        {color}
      </div>
    </div>
  );
}

function ConstellationTagsDemo() {
  const [tags, setTags] = useState(["猎户座", "Ha窄带", "M42"]);
  return (
    <div className="w-full max-w-md">
      <ConstellationTagsInput
        label="观测目标标签"
        value={tags}
        onValueChange={setTags}
        maxTags={6}
        helperText="回车或逗号添加，支持批量粘贴与 IME 中文输入法"
      />
    </div>
  );
}

const DEMO_EVENTS: AlmanacEvent[] = [
  { id: "e1", date: new Date(2026, 11, 24), title: "猎户座过中天", tone: "accent", time: "21:40" },
  { id: "e2", date: new Date(2026, 11, 26), title: "满月校准窗口", tone: "warning", time: "03:15" },
  { id: "e3", date: new Date(2026, 11, 28), title: "双子座归档", tone: "success", time: "19:00" },
  { id: "e4", date: new Date(2026, 11, 30), title: "射电维护", tone: "danger", time: "09:00" },
];

function StarAlmanacDemo({
  showLunarPhase,
  showCelestialEvents,
  showJulianFooter,
}: {
  showLunarPhase: boolean;
  showCelestialEvents: boolean;
  showJulianFooter: boolean;
}) {
  const [selected, setSelected] = useState<Date | null>(() => new Date(2026, 11, 21));
  const { notify } = useStarToast();

  return (
    <StarAlmanacCalendar
      defaultMonth={new Date(2026, 11, 1)}
      selectedDate={selected}
      onSelectDate={setSelected}
      events={DEMO_EVENTS}
      showLunarPhase={showLunarPhase}
      showCelestialEvents={showCelestialEvents}
      showJulianFooter={showJulianFooter}
      onSelectEvent={(ev) =>
        notify({ title: ev.title, description: ev.time ? `计划时刻 ${ev.time}` : undefined, tone: "info" })
      }
      className="w-full max-w-2xl"
    />
  );
}

function InlineStarEditDemo({ triggerMode, multiline }: { triggerMode: "click" | "dblclick"; multiline: boolean }) {
  const [val, setVal] = useState("M42 · 猎户座大星云深空序列");
  return (
    <div className="w-full max-w-sm rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] p-4">
      <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-[var(--star-text-faint)]">
        观测目标标题（{triggerMode === "click" ? "单击" : "双击"}编辑）
      </p>
      <InlineStarEdit
        value={val}
        onSave={setVal}
        triggerMode={triggerMode}
        multiline={multiline}
        ariaLabel="观测目标标题"
        validate={(next) => (next.trim().length < 2 ? "标题至少需要 2 个字符" : null)}
      />
    </div>
  );
}

function LocalePreviewInner() {
  const { locale, messages } = useStarLocale();
  return (
    <div className="w-full max-w-md space-y-3 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] p-4">
      <div className="flex items-center justify-between">
        <span className="font-star-mono text-xs text-[var(--star-spark)]">{locale}</span>
        <StarBadge variant="pulsar" tone="accent">{messages.loading}</StarBadge>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-[var(--star-text-muted)]">
        <span>{messages.confirm}</span>
        <span>{messages.cancel}</span>
        <span>{messages.prevMonth}</span>
        <span>{messages.nextMonth}</span>
        <span>{messages.today}</span>
        <span>{messages.selectPlaceholder}</span>
      </div>
    </div>
  );
}

function LocaleProviderDemo({ locale }: { locale: StarLocaleCode }) {
  return (
    <StarLocaleProvider locale={locale}>
      <LocalePreviewInner />
    </StarLocaleProvider>
  );
}

function SplitFlapDemo({ size }: { size: "sm" | "md" | "lg" }) {
  const messages = ["ORION M42", "VEGA 1836", "SIRIUS OK"];
  const [idx, setIdx] = useState(0);

  return (
    <div className="flex flex-col items-center gap-4">
      <SplitFlapBoard
        value={messages[idx]}
        size={size}
        label={`航站翻牌显示：${messages[idx]}`}
      />
      <StarButton
        variant="orbit"
        size="sm"
        onClick={() => setIdx((i) => (i + 1) % messages.length)}
      >
        切换星门班次
      </StarButton>
    </div>
  );
}

const HORIZON_ITEMS: HorizonCardItem[] = [
  {
    id: "h1",
    eyebrow: "CHANNEL 01",
    title: "光学主镜",
    description: "400mm f/4 消像差折反系统，视场角 1.8°。",
    badge: "READY",
  },
  {
    id: "h2",
    eyebrow: "CHANNEL 02",
    title: "近红外阵列",
    description: "低温制冷传感器，穿透分子云尘埃核心。",
    badge: "LOCKED",
  },
  {
    id: "h3",
    eyebrow: "CHANNEL 03",
    title: "射电干涉",
    description: "基线跨度 12km，持续捕获脉冲星周期。",
    badge: "SYNC",
  },
];

const DECK_ITEMS: OrbitDeckItem[] = [
  {
    id: "d1",
    eyebrow: "LOG #01",
    title: "猎户座 M42",
    badge: "Ha",
    description: "曝光 18 × 300s · 大气视宁度 0.85″，信噪比达到归档标准。",
  },
  {
    id: "d2",
    eyebrow: "LOG #02",
    title: "仙女座 M31",
    badge: "LRGB",
    description: "外围旋臂尘埃带纹理清晰，建议补拍核心 HDR 短曝帧。",
  },
  {
    id: "d3",
    eyebrow: "LOG #03",
    title: "涡状星系 M51",
    badge: "OIII",
    description: "伴星系潮汐桥对比度优异，已完成星等零点标定。",
  },
];

const STAGE_CHAPTERS: StellarChapter[] = [
  {
    id: "ch1",
    index: "01",
    title: "赤道校准",
    description: "读取当地恒星时与经纬度，消除极轴微偏。",
    visual: (
      <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] p-6">
        <Compass className="h-8 w-8 text-[var(--star-accent)]" aria-hidden="true" />
        <p className="font-star-mono text-xs text-[var(--star-spark)]">POLAR ALIGNMENT · 0.02°</p>
      </div>
    ),
  },
  {
    id: "ch2",
    index: "02",
    title: "导星锁定",
    description: "双轴微调闭环跟踪目标星，将抖动压制在 0.4″ 以内。",
    visual: (
      <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] p-6">
        <Satellite className="h-8 w-8 text-[var(--star-accent-2)]" aria-hidden="true" />
        <p className="font-star-mono text-xs text-[var(--star-spark)]">AUTO GUIDING · RMS 0.36″</p>
      </div>
    ),
  },
  {
    id: "ch3",
    index: "03",
    title: "深空积分",
    description: "自动堆叠暗场平场并输出线性 32-bit FITS 数据。",
    visual: (
      <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] p-6">
        <Sparkles className="h-8 w-8 text-[var(--star-spark)]" aria-hidden="true" />
        <p className="font-star-mono text-xs text-[var(--star-spark)]">STACKING · 36 FRAMES</p>
      </div>
    ),
  },
];

const DEMO_TRANSMISSIONS: TransmissionItem[] = [
  {
    id: "tx1",
    frequency: "1420.4 MHz",
    callsign: "POLARIS-01",
    timestamp: "21:35:04 UTC",
    signalStrength: 5,
    title: "氢线谱峰锁定",
    body: "检测到中性氢 21cm 辐射稳定抬升，银盘旋臂速度场匹配成功。",
    tone: "success",
  },
  {
    id: "tx2",
    frequency: "8412.8 MHz",
    callsign: "SIRIUS-RELAY",
    timestamp: "21:36:19 UTC",
    signalStrength: 4,
    title: "深空中继切换",
    body: "链路已从天鹅座节点平滑迁移至天狼星高增益天线阵列。",
    tone: "info",
  },
  {
    id: "tx3",
    frequency: "2295.0 MHz",
    callsign: "VEGA-ARRAY",
    timestamp: "21:37:52 UTC",
    signalStrength: 2,
    title: "太阳风噪声警示",
    body: "高能粒子流带来轻微底噪波动，已启用自适应滤波降噪。",
    tone: "warning",
  },
];

const CHECKLIST_TASKS: HyperspaceTask[] = [
  { id: "t1", label: "校对赤道仪极轴与水准泡", meta: "STEP 01", checked: true },
  { id: "t2", label: "开启相机制冷至 -10°C", meta: "STEP 02", checked: false },
  { id: "t3", label: "拍摄 20 帧平场与偏置校准帧", meta: "STEP 03", checked: false },
  { id: "t4", label: "同步 FITS 元数据至归档仓库", meta: "STEP 04", checked: false },
];

function GeodesicMapDemo({ animated }: { animated: boolean }) {
  const [selected, setSelected] = useState<GeodesicNode | null>(null);
  return (
    <div className="w-full max-w-2xl space-y-2">
      <GeodesicMap
        animated={animated}
        selectedNodeId={selected?.id}
        onSelectNode={setSelected}
      />
      {selected ? (
        <p className="font-star-mono text-[11px] text-[var(--star-text-faint)]">
          已选中航标：{selected.name} ({selected.sector})
        </p>
      ) : null}
    </div>
  );
}

export const P2_REGISTRY_ENTRIES: RegistryEntry[] = [
  // overlays (3)
  {
    id: "star-context-menu",
    name: "StarContextMenu",
    zhName: "星域右键上下文菜单",
    category: "overlays",
    description: "基于虚拟锚点与 OrbitalLayer 顶层渲染的右键菜单，支持复选/单选/子菜单及 Shift+F10 可选触发按钮。",
    fileName: "star-context-menu.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-context-menu.tsx?raw")),
    usageCode: `import { StarContextMenu } from "@/components/star-ui/star-context-menu";

export function ViewportMenu({ items, children }) {
  return <StarContextMenu items={items} showTriggerButton>{children}</StarContextMenu>;
}`,
    controls: [
      { key: "showTriggerButton", label: "显示触控/键盘触发按钮", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => <StarContextMenuDemo showTriggerButton={Boolean(p.showTriggerButton)} />,
  },
  {
    id: "ascend-beacon",
    name: "AscendBeacon",
    zhName: "升轨返顶与浮动操作组",
    category: "overlays",
    description: "含 AscendBeacon（SVG 滚动进度环返顶）与 OrbitalFloatGroup（可展开悬浮操作簇），支持 contained 容器模式。",
    fileName: "ascend-beacon.tsx",
    loadSource: raw(() => import("@/components/star-ui/ascend-beacon.tsx?raw")),
    usageCode: `import { AscendBeacon, OrbitalFloatGroup } from "@/components/star-ui/ascend-beacon";

export function ScrollActions({ containerRef, actions }) {
  return (
    <>
      <AscendBeacon contained containerRef={containerRef} threshold={80} />
      <OrbitalFloatGroup contained actions={actions} />
    </>
  );
}`,
    controls: [],
    renderPreview: () => <AscendBeaconDemo />,
  },
  {
    id: "selection-dock",
    name: "SelectionDock",
    zhName: "批量选择悬浮操作栏",
    category: "overlays",
    description: "count > 0 时平滑滑入的批量操作栏，内置 aria-live 计数播报、全选与清空控制。",
    fileName: "selection-dock.tsx",
    loadSource: raw(() => import("@/components/star-ui/selection-dock.tsx?raw")),
    usageCode: `import { SelectionDock } from "@/components/star-ui/selection-dock";

export function BatchBar({ count, onClear }) {
  return <SelectionDock count={count} onClear={onClear} position="inline" actions={<button>导出</button>} />;
}`,
    controls: [
      {
        key: "position",
        label: "定位方式",
        type: "select",
        options: [
          { label: "内联 (inline)", value: "inline" },
          { label: "粘性 (sticky)", value: "sticky" },
          { label: "固定 (fixed)", value: "fixed" },
        ],
        defaultValue: "inline",
      },
    ],
    renderPreview: (p) => <SelectionDockDemo position={p.position as "inline" | "sticky" | "fixed"} />,
  },

  // core (4)
  {
    id: "star-toolbar",
    name: "StarToolbar",
    zhName: "星舰工具栏与菜单栏",
    category: "core",
    description: "完整 WAI-ARIA role='toolbar' 漫游焦点工具栏（仅 toggle 项带 aria-pressed）与水平 StarMenubar 应用菜单栏。",
    fileName: "star-toolbar.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-toolbar.tsx?raw")),
    usageCode: `import { StarToolbar, StarToolbarGroup, StarToolbarItem } from "@/components/star-ui/star-toolbar";

export function Controls() {
  return (
    <StarToolbar ariaLabel="观测工具栏">
      <StarToolbarGroup><StarToolbarItem label="导星" pressed={false} /></StarToolbarGroup>
    </StarToolbar>
  );
}`,
    controls: [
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
    renderPreview: (p) => <StarToolbarDemo orientation={p.orientation as "horizontal" | "vertical"} />,
  },
  {
    id: "orbital-splitter",
    name: "OrbitalSplitter",
    zhName: "星轨分栏调节器",
    category: "core",
    description: "支持指针拖拽、双击复位与方向键/Shift×5/Home/End 调节的双面板星光分栏器。",
    fileName: "orbital-splitter.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbital-splitter.tsx?raw")),
    usageCode: `import { OrbitalSplitter } from "@/components/star-ui/orbital-splitter";

export function SplitView({ left, right }) {
  return <OrbitalSplitter first={left} second={right} defaultSize={48} />;
}`,
    controls: [
      {
        key: "orientation",
        label: "切分方向",
        type: "select",
        options: [
          { label: "左右 (horizontal)", value: "horizontal" },
          { label: "上下 (vertical)", value: "vertical" },
        ],
        defaultValue: "horizontal",
      },
      { key: "collapsible", label: "允许键盘折叠", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <div className="h-52 w-full max-w-xl">
        <OrbitalSplitter
          orientation={p.orientation as "horizontal" | "vertical"}
          collapsible={Boolean(p.collapsible)}
          defaultSize={46}
          first={
            <div className="flex h-full items-center justify-center rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-surface)] p-4 text-sm text-[var(--star-text-muted)]">
              星表侧栏面板
            </div>
          }
          second={
            <div className="flex h-full items-center justify-center rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-4 text-sm text-[var(--star-text)]">
              观测主视口（拖动中线或用方向键调节）
            </div>
          }
        />
      </div>
    ),
  },
  {
    id: "celestial-frame",
    name: "CelestialFrame",
    zhName: "天文取景比例框",
    category: "core",
    description: "纯 CSS aspect-ratio 响应视口容器，可选天文台四角取景标尺与坐标角标。",
    fileName: "celestial-frame.tsx",
    loadSource: raw(() => import("@/components/star-ui/celestial-frame.tsx?raw")),
    usageCode: `import { CelestialFrame } from "@/components/star-ui/celestial-frame";

export function Frame() {
  return <CelestialFrame ratio="16/9" reticle cornerLabel="CAM-01">内容</CelestialFrame>;
}`,
    controls: [
      {
        key: "ratio",
        label: "画幅比例",
        type: "select",
        options: [
          { label: "16/9", value: "16/9" },
          { label: "4/3", value: "4/3" },
          { label: "21/9", value: "21/9" },
          { label: "1/1", value: "1/1" },
        ],
        defaultValue: "16/9",
      },
      { key: "reticle", label: "显示取景十字与角标", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <CelestialFrame
        ratio={p.ratio as CelestialFrameRatio}
        reticle={Boolean(p.reticle)}
        cornerLabel="OBS-FRAME · M31"
        className="w-full max-w-md bg-[var(--star-bg-elevated)]"
      >
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-center">
          <Eye className="h-6 w-6 text-[var(--star-accent)]" aria-hidden="true" />
          <span className="font-star-mono text-xs text-[var(--star-text-muted)]">
            ASPECT {String(p.ratio)}
          </span>
        </div>
      </CelestialFrame>
    ),
  },
  {
    id: "star-locale-provider",
    name: "StarLocaleProvider",
    zhName: "多语言星域上下文",
    category: "core",
    description: "内置完整 zh-CN / en-US 字典与部分覆写能力，无包裹时默认优雅回退简体中文。",
    fileName: "star-locale-provider.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-locale-provider.tsx?raw")),
    usageCode: `import { StarLocaleProvider, useStarLocale } from "@/components/star-ui/star-locale-provider";

export function App({ children }) {
  return <StarLocaleProvider locale="en-US">{children}</StarLocaleProvider>;
}`,
    controls: [
      {
        key: "locale",
        label: "语言区域",
        type: "select",
        options: [
          { label: "简体中文 (zh-CN)", value: "zh-CN" },
          { label: "English (en-US)", value: "en-US" },
        ],
        defaultValue: "zh-CN",
      },
    ],
    renderPreview: (p) => <LocaleProviderDemo locale={p.locale as StarLocaleCode} />,
  },

  // data (4)
  {
    id: "starmap-toc",
    name: "StarMapToc",
    zhName: "星图滚动目录导航",
    category: "data",
    description: "渐进式原生 scroll-target-group: auto 配合 IntersectionObserver 回退，双路径高亮当前章节。",
    fileName: "starmap-toc.tsx",
    loadSource: raw(() => import("@/components/star-ui/starmap-toc.tsx?raw")),
    usageCode: `import { StarMapToc } from "@/components/star-ui/starmap-toc";

export function DocsToc({ items, containerRef }) {
  return <StarMapToc items={items} containerRef={containerRef} />;
}`,
    controls: [],
    renderPreview: () => <StarMapTocDemo />,
  },
  {
    id: "orbital-carousel",
    name: "OrbitalCarousel",
    zhName: "星轨贴合轮播",
    category: "data",
    description: "基于原生 CSS scroll-snap 的无依赖轮播容器，支持键盘方向键、悬停暂停与 reduced-motion 保护。",
    fileName: "orbital-carousel.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbital-carousel.tsx?raw")),
    usageCode: `import { OrbitalCarousel } from "@/components/star-ui/orbital-carousel";

export function Slides({ items }) {
  return <OrbitalCarousel items={items} showArrows showDots />;
}`,
    controls: [
      { key: "autoPlay", label: "自动轮播", type: "boolean", defaultValue: false },
      { key: "showArrows", label: "显示左右箭头", type: "boolean", defaultValue: true },
      { key: "showDots", label: "显示指示圆点", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <OrbitalCarousel
        autoPlay={Boolean(p.autoPlay)}
        showArrows={Boolean(p.showArrows)}
        showDots={Boolean(p.showDots)}
        className="w-full max-w-lg"
        items={[
          {
            id: "c1",
            label: "深空星云",
            content: (
              <div className="flex h-40 flex-col items-center justify-center gap-1 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-6 text-center">
                <p className="font-star-mono text-xs text-[var(--star-accent)]">SLIDE 01</p>
                <p className="font-star-display text-xl text-[var(--star-text)]">猎户座大星云 M42</p>
              </div>
            ),
          },
          {
            id: "c2",
            label: "旋涡星系",
            content: (
              <div className="flex h-40 flex-col items-center justify-center gap-1 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-6 text-center">
                <p className="font-star-mono text-xs text-[var(--star-accent-2)]">SLIDE 02</p>
                <p className="font-star-display text-xl text-[var(--star-text)]">仙女座星系 M31</p>
              </div>
            ),
          },
          {
            id: "c3",
            label: "疏散星团",
            content: (
              <div className="flex h-40 flex-col items-center justify-center gap-1 rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-6 text-center">
                <p className="font-star-mono text-xs text-[var(--star-spark)]">SLIDE 03</p>
                <p className="font-star-display text-xl text-[var(--star-text)]">昴星团 M45</p>
              </div>
            ),
          },
        ]}
      />
    ),
  },
  {
    id: "telescope-image",
    name: "TelescopeImage",
    zhName: "望远镜图像灯箱",
    category: "data",
    description: "内置骨架加载、断链回退与原生 <dialog> Top-Layer 缩放/平移/旋转灯箱预览。",
    fileName: "telescope-image.tsx",
    loadSource: raw(() => import("@/components/star-ui/telescope-image.tsx?raw")),
    usageCode: `import { TelescopeImage } from "@/components/star-ui/telescope-image";

export function Photo({ src }) {
  return <TelescopeImage src={src} alt="猎户座大星云" caption="点击进入灯箱预览" zoomable />;
}`,
    controls: [
      { key: "zoomable", label: "启用点击灯箱预览", type: "boolean", defaultValue: true },
      { key: "defaultReticle", label: "默认开启目镜分划尺", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <TelescopeImage
        src={NEBULA_ART_DATA_URI}
        alt="猎户座大星云合成光谱图"
        caption="M42 · 点击开启原生顶层灯箱，支持分划尺、波段滤镜、缩放与旋转"
        zoomable={Boolean(p.zoomable)}
        defaultReticle={Boolean(p.defaultReticle)}
        baseFovArcmin={45}
        aspectRatio="16/10"
        className="w-full max-w-md"
      />
    ),
  },
  {
    id: "star-almanac-calendar",
    name: "StarAlmanacCalendar",
    zhName: "星历月视图事件板",
    category: "data",
    description: "纯本地 Date + J2000 朔望月相微标月历看板，支持多事件胶囊与完整 grid 键盘漫游。",
    fileName: "star-almanac-calendar.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-almanac-calendar.tsx?raw")),
    usageCode: `import { StarAlmanacCalendar } from "@/components/star-ui/star-almanac-calendar";

export function Almanac({ events }) {
  return <StarAlmanacCalendar events={events} showLunarPhase />;
}`,
    controls: [
      { key: "showLunarPhase", label: "显示月相微标", type: "boolean", defaultValue: true },
      { key: "showCelestialEvents", label: "节气与流星雨", type: "boolean", defaultValue: true },
      { key: "showJulianFooter", label: "儒略日星历底栏", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <StarAlmanacDemo
        showLunarPhase={Boolean(p.showLunarPhase)}
        showCelestialEvents={Boolean(p.showCelestialEvents)}
        showJulianFooter={Boolean(p.showJulianFooter)}
      />
    ),
  },

  // forms (4)
  {
    id: "sidereal-time-picker",
    name: "SiderealTimePicker",
    zhName: "恒星时刻选择器",
    category: "forms",
    description: "基于 CoronaPopover 的零依赖滚轮式时分秒选择器，支持 24h/12h、键盘微调与表单域关联。",
    fileName: "sidereal-time-picker.tsx",
    loadSource: raw(() => import("@/components/star-ui/sidereal-time-picker.tsx?raw")),
    usageCode: `import { SiderealTimePicker } from "@/components/star-ui/sidereal-time-picker";

export function TimeField({ value, onChange }) {
  return <SiderealTimePicker label="观测时刻" value={value} onValueChange={onChange} showSeconds />;
}`,
    controls: [
      {
        key: "format",
        label: "时间制式",
        type: "select",
        options: [
          { label: "24 小时制", value: "24h" },
          { label: "12 小时制", value: "12h" },
        ],
        defaultValue: "24h",
      },
      { key: "showSeconds", label: "显示秒列", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <SiderealTimePickerDemo
        format={p.format as "24h" | "12h"}
        showSeconds={Boolean(p.showSeconds)}
      />
    ),
  },
  {
    id: "spectrum-color-picker",
    name: "SpectrumColorPicker",
    zhName: "光谱伪彩拾色器",
    category: "forms",
    description: "零依赖 HSV 2D 色彩平面、色相/透明度滑块、Hex/RGB 切换与天文色板预设。",
    fileName: "spectrum-color-picker.tsx",
    loadSource: raw(() => import("@/components/star-ui/spectrum-color-picker.tsx?raw")),
    usageCode: `import { SpectrumColorPicker } from "@/components/star-ui/spectrum-color-picker";

export function ColorField({ color, setColor }) {
  return <SpectrumColorPicker label="通道伪彩" value={color} onValueChange={setColor} showAlpha />;
}`,
    controls: [
      { key: "showAlpha", label: "显示透明度通道", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => <SpectrumColorPickerDemo showAlpha={Boolean(p.showAlpha)} />,
  },
  {
    id: "constellation-tags-input",
    name: "ConstellationTagsInput",
    zhName: "星座标签输入框",
    category: "forms",
    description: "复用 StarBadge，支持回车/分隔符/粘贴批量录入、IME 中文安全保护与退格删除。",
    fileName: "constellation-tags-input.tsx",
    loadSource: raw(() => import("@/components/star-ui/constellation-tags-input.tsx?raw")),
    usageCode: `import { ConstellationTagsInput } from "@/components/star-ui/constellation-tags-input";

export function TagsField({ tags, setTags }) {
  return <ConstellationTagsInput label="目标标签" value={tags} onValueChange={setTags} maxTags={6} />;
}`,
    controls: [],
    renderPreview: () => <ConstellationTagsDemo />,
  },
  {
    id: "inline-star-edit",
    name: "InlineStarEdit",
    zhName: "行内星光编辑",
    category: "forms",
    description: "单击或双击即刻切换编辑态，IME 安全回车提交、Escape 还原焦点与实时校验提示。",
    fileName: "inline-star-edit.tsx",
    loadSource: raw(() => import("@/components/star-ui/inline-star-edit.tsx?raw")),
    usageCode: `import { InlineStarEdit } from "@/components/star-ui/inline-star-edit";

export function EditableTitle({ value, onSave }) {
  return <InlineStarEdit value={value} onSave={onSave} />;
}`,
    controls: [
      {
        key: "triggerMode",
        label: "触发方式",
        type: "select",
        options: [
          { label: "单击 (click)", value: "click" },
          { label: "双击 (dblclick)", value: "dblclick" },
        ],
        defaultValue: "click",
      },
      { key: "multiline", label: "多行输入", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <InlineStarEditDemo
        triggerMode={p.triggerMode as "click" | "dblclick"}
        multiline={Boolean(p.multiline)}
      />
    ),
  },

  // motion (10)
  {
    id: "split-flap-board",
    name: "SplitFlapBoard",
    zhName: "机械航站翻牌板",
    category: "motion",
    description: "3D CSS 上下半叶机械翻牌动画，等宽字体与完整 aria-label 读屏语义。",
    fileName: "split-flap-board.tsx",
    loadSource: raw(() => import("@/components/star-ui/split-flap-board.tsx?raw")),
    usageCode: `import { SplitFlapBoard } from "@/components/star-ui/split-flap-board";

export function Departure() {
  return <SplitFlapBoard value="ORION M42" size="md" />;
}`,
    controls: [
      {
        key: "size",
        label: "翻牌尺寸",
        type: "select",
        options: [
          { label: "小 (sm)", value: "sm" },
          { label: "中 (md)", value: "md" },
          { label: "大 (lg)", value: "lg" },
        ],
        defaultValue: "md",
      },
    ],
    renderPreview: (p) => <SplitFlapDemo size={p.size as "sm" | "md" | "lg"} />,
  },
  {
    id: "celestial-lens-card",
    name: "CelestialLensCard",
    zhName: "光学放大镜卡片",
    category: "motion",
    description: "细指针 rAF 驱动圆形光学透镜，带十字刻度线与高光折射环，触控端与 reduced 自动降级。",
    fileName: "celestial-lens-card.tsx",
    loadSource: raw(() => import("@/components/star-ui/celestial-lens-card.tsx?raw")),
    usageCode: `import { CelestialLensCard } from "@/components/star-ui/celestial-lens-card";

export function Inspect({ children }) {
  return <CelestialLensCard zoom={1.7} lensSize={130}>{children}</CelestialLensCard>;
}`,
    controls: [
      { key: "zoom", label: "放大倍率", type: "range", min: 1.2, max: 2.5, step: 0.1, defaultValue: 1.7 },
    ],
    renderPreview: (p) => (
      <CelestialLensCard zoom={Number(p.zoom)} lensSize={132} className="w-full max-w-md">
        <div className="rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-6">
          <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-accent)]">
            RA 05h 35m 17s · DEC -05° 23′ 28″
          </p>
          <p className="mt-2 font-star-display text-2xl text-[var(--star-text)]">猎户座分子云星表</p>
          <p className="mt-1.5 text-sm text-[var(--star-text-muted)]">
            将鼠标移入卡片表面，通过圆形天文放大镜检视微缩坐标与星等标注。
          </p>
        </div>
      </CelestialLensCard>
    ),
  },
  {
    id: "horizon-expand-card",
    name: "HorizonExpandCard",
    zhName: "地平线展开画廊",
    category: "motion",
    description: "桌面横向 flex-grow 丝滑展开画廊（移动端纵向堆叠），触发按钮与内容 region 语义分离。",
    fileName: "horizon-expand-card.tsx",
    loadSource: raw(() => import("@/components/star-ui/horizon-expand-card.tsx?raw")),
    usageCode: `import { HorizonExpandCard } from "@/components/star-ui/horizon-expand-card";

export function Gallery({ items }) {
  return <HorizonExpandCard items={items} expandOnHover />;
}`,
    controls: [
      { key: "expandOnHover", label: "鼠标悬停展开", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <HorizonExpandCard
        items={HORIZON_ITEMS}
        expandOnHover={Boolean(p.expandOnHover)}
        className="w-full max-w-2xl"
      />
    ),
  },
  {
    id: "orbit-card-deck",
    name: "OrbitCardDeck",
    zhName: "星轨叠卡手势组",
    category: "motion",
    description: "支持 pointer-capture 拖拽切卡、弹簧回弹、左右按钮、圆点导航与方向键切换的三层叠卡。",
    fileName: "orbit-card-deck.tsx",
    loadSource: raw(() => import("@/components/star-ui/orbit-card-deck.tsx?raw")),
    usageCode: `import { OrbitCardDeck } from "@/components/star-ui/orbit-card-deck";

export function Deck({ items }) {
  return <OrbitCardDeck items={items} />;
}`,
    controls: [],
    renderPreview: () => <OrbitCardDeck items={DECK_ITEMS} className="w-full max-w-sm" />,
  },
  {
    id: "stellar-scroll-stage",
    name: "StellarScrollStage",
    zhName: "星辰叙事分栏舞台",
    category: "motion",
    description: "双栏滚动同步叙事舞台，左侧章节按钮与右侧 AnimatePresence 视觉画布联动。",
    fileName: "stellar-scroll-stage.tsx",
    loadSource: raw(() => import("@/components/star-ui/stellar-scroll-stage.tsx?raw")),
    usageCode: `import { StellarScrollStage } from "@/components/star-ui/stellar-scroll-stage";

export function Narrative({ chapters }) {
  return <StellarScrollStage chapters={chapters} height={260} />;
}`,
    controls: [],
    renderPreview: () => (
      <StellarScrollStage chapters={STAGE_CHAPTERS} height={240} className="w-full max-w-2xl" />
    ),
  },
  {
    id: "progressive-nebula-mask",
    name: "ProgressiveNebulaMask",
    zhName: "渐进星云模糊遮罩",
    category: "motion",
    description: "多层阶梯 backdrop-filter 与 mask-image 羽化边沿叠加层，支持上下左右四边方向。",
    fileName: "progressive-nebula-mask.tsx",
    loadSource: raw(() => import("@/components/star-ui/progressive-nebula-mask.tsx?raw")),
    usageCode: `import { ProgressiveNebulaMask } from "@/components/star-ui/progressive-nebula-mask";

export function MaskedList({ children }) {
  return (
    <div className="relative overflow-hidden">
      {children}
      <ProgressiveNebulaMask edge="bottom" size={72} maxBlur={10} />
    </div>
  );
}`,
    controls: [
      {
        key: "edge",
        label: "羽化边缘",
        type: "select",
        options: [
          { label: "底部 (bottom)", value: "bottom" },
          { label: "顶部 (top)", value: "top" },
          { label: "左侧 (left)", value: "left" },
          { label: "右侧 (right)", value: "right" },
        ],
        defaultValue: "bottom",
      },
      { key: "maxBlur", label: "最大模糊 (px)", type: "range", min: 2, max: 16, step: 2, defaultValue: 10 },
    ],
    renderPreview: (p) => (
      <div className="relative h-48 w-full max-w-md overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-5">
        <div className="space-y-3 text-sm text-[var(--star-text-muted)]">
          <p className="font-star-mono text-xs text-[var(--star-spark)]">01 · NEBULA LOG</p>
          <p>猎户座星云 Ha 通道曝光完成，当前视宁度保持稳定。</p>
          <p>自动导星均方根误差低于 0.4 角秒，继续积分第 14 帧。</p>
          <p>检测到边缘区域星点椭圆度正常，准备归档。</p>
          <p>下一目标：仙女座星系 M31 宽场马赛克拼接。</p>
        </div>
        <ProgressiveNebulaMask
          edge={p.edge as "top" | "bottom" | "left" | "right"}
          size={88}
          maxBlur={Number(p.maxBlur)}
        />
      </div>
    ),
  },
  {
    id: "transmission-deck",
    name: "TransmissionDeck",
    zhName: "深空电报堆叠卡",
    category: "motion",
    description: "分层深空电报卡片栈，内置 5 格信号强度表、播放暂停控制、圆点指示与键盘切换。",
    fileName: "transmission-deck.tsx",
    loadSource: raw(() => import("@/components/star-ui/transmission-deck.tsx?raw")),
    usageCode: `import { TransmissionDeck } from "@/components/star-ui/transmission-deck";

export function Dispatches({ items }) {
  return <TransmissionDeck transmissions={items} />;
}`,
    controls: [
      { key: "autoRotate", label: "自动轮播电报", type: "boolean", defaultValue: false },
    ],
    renderPreview: (p) => (
      <TransmissionDeck
        transmissions={DEMO_TRANSMISSIONS}
        autoRotate={Boolean(p.autoRotate)}
        className="w-full max-w-md"
      />
    ),
  },
  {
    id: "hyperspace-checklist",
    name: "HyperspaceChecklist",
    zhName: "超空间划除清单",
    category: "motion",
    description: "原生复选框配合 .star-hyperspace-strike 星光划除动效与可选 SpectralBar 进度条。",
    fileName: "hyperspace-checklist.tsx",
    loadSource: raw(() => import("@/components/star-ui/hyperspace-checklist.tsx?raw")),
    usageCode: `import { HyperspaceChecklist } from "@/components/star-ui/hyperspace-checklist";

export function Preflight({ items }) {
  return <HyperspaceChecklist title="发射前自检" items={items} showProgress />;
}`,
    controls: [
      { key: "showProgress", label: "显示完成进度条", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => (
      <HyperspaceChecklist
        title="观测前自检清单"
        items={CHECKLIST_TASKS}
        showProgress={Boolean(p.showProgress)}
        className="w-full max-w-md"
      />
    ),
  },
  {
    id: "spectral-focus-text",
    name: "SpectralFocusText",
    zhName: "光谱焦点取景文字",
    category: "motion",
    description: "Motion LayoutGroup 共享四角取景框与邻词柔焦模糊，保留完整 sr-only 语义文本。",
    fileName: "spectral-focus-text.tsx",
    loadSource: raw(() => import("@/components/star-ui/spectral-focus-text.tsx?raw")),
    usageCode: `import { SpectralFocusText } from "@/components/star-ui/spectral-focus-text";

export function Headline() {
  return <SpectralFocusText text="Deep Space Precision" />;
}`,
    controls: [
      { key: "autoCycle", label: "自动轮巡焦点词", type: "boolean", defaultValue: true },
      { key: "blurAmount", label: "失焦柔化 (px)", type: "range", min: 0, max: 8, step: 1, defaultValue: 3 },
    ],
    renderPreview: (p) => (
      <SpectralFocusText
        words={["Starlight", "Telemetry", "Precision", "Horizon"]}
        autoCycle={Boolean(p.autoCycle)}
        blurAmount={Number(p.blurAmount)}
        className="text-2xl sm:text-3xl"
      />
    ),
  },
  {
    id: "scrub-to-reveal",
    name: "ScrubToReveal",
    zhName: "星尘擦除揭示",
    category: "motion",
    description: "支持拖拽滑块 (scrub) 与滚动驱动 (scroll) 两种模式的星尘扫描线揭示容器。",
    fileName: "scrub-to-reveal.tsx",
    loadSource: raw(() => import("@/components/star-ui/scrub-to-reveal.tsx?raw")),
    usageCode: `import { ScrubToReveal } from "@/components/star-ui/scrub-to-reveal";

export function Reveal({ children }) {
  return <ScrubToReveal mode="scrub" defaultValue={38}>{children}</ScrubToReveal>;
}`,
    controls: [],
    renderPreview: () => (
      <ScrubToReveal mode="scrub" defaultValue={42} className="w-full max-w-md">
        <div className="rounded-[var(--star-radius)] border border-[var(--star-border-strong)] bg-[var(--star-bg-elevated)] p-6 text-center">
          <Radio className="mx-auto h-6 w-6 text-[var(--star-accent)]" aria-hidden="true" />
          <p className="mt-2 font-star-display text-xl text-[var(--star-text)]">深空信标已解码</p>
          <p className="mt-1 font-star-mono text-xs text-[var(--star-text-muted)]">
            SNR +18.4 dB · SECTOR ORION-07
          </p>
        </div>
      </ScrubToReveal>
    ),
  },

  // signature (1)
  {
    id: "geodesic-map",
    name: "GeodesicMap",
    zhName: "测地线星域航线图",
    category: "signature",
    description: "零 WebGL 纯 SVG 测地线星网航线图，内置脉冲光弧动画、经纬网格与可交互节点按钮。",
    fileName: "geodesic-map.tsx",
    loadSource: raw(() => import("@/components/star-ui/geodesic-map.tsx?raw")),
    usageCode: `import { GeodesicMap } from "@/components/star-ui/geodesic-map";

export function SectorMap() {
  return <GeodesicMap animated onSelectNode={(n) => console.log(n.id)} />;
}`,
    controls: [
      { key: "animated", label: "航线脉冲光弧", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => <GeodesicMapDemo animated={Boolean(p.animated)} />,
  },
];
