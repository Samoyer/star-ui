import { useState } from "react";
import type { RegistryEntry } from "./registry";
import type { StarDensity } from "@/components/star-ui/star-provider";
import {
  StarBox,
  StarContainer,
  StarInline,
  StarStack,
  starSpaceVar,
  type StarElevation,
  type StarSpaceToken,
} from "@/components/star-ui/star-layout-primitives";
import {
  StarCol,
  StarGrid,
  type StarGridMode,
  type StarGridQueryMode,
} from "@/components/star-ui/star-grid";
import {
  ObservatoryScaffold,
  type ObservatoryPattern,
} from "@/components/star-ui/observatory-scaffold";
import { StarBadge } from "@/components/star-ui/star-badge";

const raw = (loader: () => Promise<{ default: string }>) => () =>
  loader().then((m) => m.default);

const SPACE_DEMO_TOKENS: Array<{ token: StarSpaceToken; px: string }> = [
  { token: "1", px: "4px" },
  { token: "2", px: "8px" },
  { token: "3", px: "12px" },
  { token: "4", px: "16px" },
  { token: "6", px: "24px" },
  { token: "8", px: "32px" },
];

const INLINE_PILLS = [
  "RA 18h 36m",
  "Dec +38° 47'",
  "Vega · A0V",
  "Seeing 0.86″",
  "SNR 32.4 dB",
  "Ha / OIII",
];

const GRID_DEMO_CARDS = [
  {
    id: "vega",
    title: "织女星 · Vega",
    tag: "A0V",
    body: "天琴座最亮主序星，距离地球约 25 光年，常作为星等零点基准。",
    footer: "RA 18h 36m",
  },
  {
    id: "m42",
    title: "猎户座大星云 · M42",
    tag: "H II",
    body: "北天最明亮的发射星云之一，正在形成大量年轻 O/B 型大质量恒星，适合双窄带深空长曝光与 HDR 合成。",
    footer: "RA 05h 35m",
  },
  {
    id: "m31",
    title: "仙女座星系 · M31",
    tag: "SA(s)b",
    body: "距银河系最近的大型旋涡星系，视直径超过 3°。",
    footer: "RA 00h 42m",
  },
];

const SCAFFOLD_TARGETS = [
  { id: "m42", name: "M42 猎户座大星云", coord: "05h 35m · -05° 23'", mag: "4.0 mag" },
  { id: "m31", name: "M31 仙女座星系", coord: "00h 42m · +41° 16'", mag: "3.4 mag" },
  { id: "m45", name: "M45 昴宿星团", coord: "03h 47m · +24° 07'", mag: "1.6 mag" },
];

function ObservatoryScaffoldDemo({
  pattern,
  previewMode,
}: {
  pattern: ObservatoryPattern;
  previewMode: "expanded" | "compact";
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    previewMode === "expanded" ? "m42" : null,
  );
  const selected = SCAFFOLD_TARGETS.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="w-full max-w-4xl min-w-0">
      <ObservatoryScaffold
        pattern={pattern}
        previewMode={previewMode}
        supportingTitle="遥测检查器"
        supportingWidth={240}
        listWidth={240}
        hasSelection={selected !== null}
        onBackToList={() => setSelectedId(null)}
        backLabel="返回星表"
        topBar={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-muted)]">
              Observatory · {pattern}
            </span>
            <StarBadge variant="pulsar" tone={previewMode === "compact" ? "amber" : "emerald"} size="sm">
              {previewMode === "compact" ? "Compact · 折叠态" : "Expanded · 分栏态"}
            </StarBadge>
          </div>
        }
        navigation={
          <nav aria-label="骨架导航示例" className="flex flex-row gap-1.5 md:flex-col">
            {["概览", "星历", "阵列", "日志"].map((label, idx) => (
              <span
                key={label}
                className="rounded-[var(--star-radius-sm)] px-2.5 py-1.5 text-xs whitespace-nowrap"
                style={{
                  color: idx === 0 ? "var(--star-text)" : "var(--star-text-muted)",
                  backgroundColor:
                    idx === 0
                      ? "color-mix(in oklab, var(--star-accent) 16%, transparent)"
                      : "transparent",
                }}
              >
                {label}
              </span>
            ))}
          </nav>
        }
        primary={
          <div className="space-y-2">
            <p className="text-sm font-medium text-[var(--star-text)]">主观测视图区域</p>
            <p className="text-xs leading-relaxed text-[var(--star-text-muted)]">
              {previewMode === "compact"
                ? "当前处于 Compact 视口模式：辅助检查面板已折叠进 AirlockDrawer 抽屉，点击右上角按钮即可呼出。"
                : "当前处于 Expanded 宽屏模式：主视图与辅助检查器 / 导航栏并排展示，共享统一的表面材质层级。"}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
              {[
                { label: "视宁度", value: "0.86″" },
                { label: "信噪比", value: "32.4 dB" },
                { label: "赤经漂移", value: "0.12 px" },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-[var(--star-radius-md)] border border-[var(--star-hairline)] p-2.5"
                  style={{ backgroundColor: "color-mix(in oklab, var(--star-text) 3%, transparent)" }}
                >
                  <p className="text-[11px] text-[var(--star-text-faint)]">{m.label}</p>
                  <p className="font-star-mono text-sm text-[var(--star-text)]">{m.value}</p>
                </div>
              ))}
            </div>
          </div>
        }
        supporting={
          <div className="space-y-2.5">
            <p className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
              Inspector Panel
            </p>
            <p className="text-xs leading-relaxed text-[var(--star-text-muted)]">
              辅助遥测检查器支持在宽屏侧栏与移动端 AirlockDrawer 之间无损切换。
            </p>
            <div className="space-y-1.5 border-t border-[var(--star-hairline)] pt-2 text-xs text-[var(--star-text-muted)]">
              <div className="flex items-center justify-between gap-2">
                <span>曝光序列</span>
                <span className="font-star-mono text-[var(--star-text)]">Ha · 300s</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>导星残差</span>
                <span className="font-star-mono text-[var(--star-text)]">0.18″ RMS</span>
              </div>
            </div>
          </div>
        }
        list={
          <div className="space-y-2">
            <p className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
              点击选择观测目标
            </p>
            <div className="flex flex-col gap-1.5">
              {SCAFFOLD_TARGETS.map((item) => {
                const active = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedId(item.id)}
                    className="flex cursor-pointer flex-col items-start gap-0.5 rounded-[var(--star-radius-md)] border px-3 py-2 text-left transition-colors"
                    style={{
                      borderColor: active ? "var(--star-accent)" : "var(--star-hairline)",
                      backgroundColor: active
                        ? "color-mix(in oklab, var(--star-accent) 14%, transparent)"
                        : "transparent",
                    }}
                  >
                    <span className="text-xs font-medium text-[var(--star-text)]">{item.name}</span>
                    <span className="font-star-mono text-[11px] text-[var(--star-text-faint)]">
                      {item.coord}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        }
        detail={
          selected ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-[var(--star-text)]">{selected.name}</p>
              <p className="font-star-mono text-xs text-[var(--star-spark)]">{selected.coord}</p>
              <p className="text-xs text-[var(--star-text-muted)]">
                视星等 {selected.mag}。在 Compact 模式下可通过顶部「返回星表」栏随时回到列表视图。
              </p>
            </div>
          ) : (
            <p className="text-xs text-[var(--star-text-muted)]">请从左侧星表选择一项观测目标查看详情。</p>
          )
        }
      />
    </div>
  );
}

export const P9_REGISTRY_ENTRIES: RegistryEntry[] = [
  {
    id: "star-layout-primitives",
    name: "StarLayoutPrimitives",
    zhName: "星轨布局原语",
    category: "core",
    description:
      "提供 StarBox / StarStack / StarInline / StarContainer 四大语义化布局原语，原生绑定 --star-space-* 间距阶梯、--star-elevation-0..4 景深阴影、density 密度缩放、safe-area 安全区与 text-wrap/flex-wrap 均衡排布。",
    fileName: "star-layout-primitives.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-layout-primitives.tsx?raw")),
    usageCode: `import { StarBox, StarStack, StarInline } from "@/components/star-ui";

export function TelemetryCard() {
  return (
    <StarBox p="5" radius="lg" elevation={2} surface="glass" density="standard">
      <StarStack gap="4" densityAware divider>
        <StarInline gap="2" balance>
          <span>RA 18h 36m</span>
          <span>Dec +38° 47'</span>
        </StarInline>
      </StarStack>
    </StarBox>
  );
}`,
    controls: [
      {
        key: "density",
        label: "局部密度",
        type: "select",
        options: [
          { label: "紧凑 (compact)", value: "compact" },
          { label: "标准 (standard)", value: "standard" },
          { label: "舒展 (relaxed)", value: "relaxed" },
        ],
        defaultValue: "standard",
      },
      { key: "elevation", label: "海拔阴影 (0–4)", type: "range", min: 0, max: 4, step: 1, defaultValue: 2 },
      { key: "divider", label: "Stack 分隔线", type: "boolean", defaultValue: true },
      { key: "balance", label: "Inline 均衡折行", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => {
      const density = p.density as StarDensity;
      const elevation = Number(p.elevation) as StarElevation;
      const divider = Boolean(p.divider);
      const balance = Boolean(p.balance);

      return (
        <StarContainer maxWidth="lg" px="0" className="max-w-2xl">
          <StarBox
            p="5"
            radius="lg"
            elevation={elevation}
            surface="glass"
            density={density}
            className="star-surface-panel border border-[var(--star-panel-border)]"
          >
            <StarStack gap="4" densityAware divider={divider}>
              <div className="space-y-1">
                <p className="font-star-mono text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                  density=&quot;{density}&quot; · elevation={elevation}
                </p>
                <p className="text-sm font-medium text-[var(--star-text)]">
                  间距阶梯与局部密度原语演示
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {SPACE_DEMO_TOKENS.map((item) => (
                  <div key={item.token} className="space-y-1">
                    <div
                      className="h-2.5 rounded-full"
                      style={{
                        width: starSpaceVar(item.token),
                        maxWidth: "100%",
                        backgroundColor: "var(--star-accent)",
                      }}
                    />
                    <p className="font-star-mono text-[10px] text-[var(--star-text-muted)]">
                      {item.token} · {item.px}
                    </p>
                  </div>
                ))}
              </div>

              <StarInline gap="2" balance={balance}>
                {INLINE_PILLS.map((pill) => (
                  <StarBadge key={pill} variant="coordinate" tone="neutral" size="sm">
                    {pill}
                  </StarBadge>
                ))}
              </StarInline>
            </StarStack>
          </StarBox>
        </StarContainer>
      );
    },
  },
  {
    id: "star-grid",
    name: "StarGrid",
    zhName: "24 栏星轨栅格",
    category: "core",
    description:
      "支持 Carbon 三档槽宽模式（wide / narrow / condensed）、viewport 与 CSS @container 双查询模式、可视化参考辅助线，以及基于 CSS Subgrid 的多卡片等高对齐。",
    fileName: "star-grid.tsx",
    loadSource: raw(() => import("@/components/star-ui/star-grid.tsx?raw")),
    usageCode: `import { StarGrid, StarCol } from "@/components/star-ui";

export function AtlasGrid() {
  return (
    <StarGrid mode="wide" queryMode="container" showGuides>
      <StarCol span={{ xs: 24, md: 12, lg: 8 }} subgrid="rows">
        {/* header / body / footer auto-align */}
      </StarCol>
    </StarGrid>
  );
}`,
    controls: [
      {
        key: "mode",
        label: "Carbon 栅格模式",
        type: "select",
        options: [
          { label: "宽松 (wide)", value: "wide" },
          { label: "紧凑 (narrow)", value: "narrow" },
          { label: "极密 (condensed)", value: "condensed" },
        ],
        defaultValue: "wide",
      },
      {
        key: "queryMode",
        label: "断点查询模式",
        type: "select",
        options: [
          { label: "视口 (viewport)", value: "viewport" },
          { label: "容器 (container)", value: "container" },
        ],
        defaultValue: "container",
      },
      { key: "containerWidth", label: "容器宽度 (px)", type: "range", min: 320, max: 960, step: 40, defaultValue: 760 },
      { key: "showGuides", label: "显示 24 栏参考线", type: "boolean", defaultValue: true },
      { key: "showSubgrid", label: "Subgrid 等高对齐", type: "boolean", defaultValue: true },
    ],
    renderPreview: (p) => {
      const mode = p.mode as StarGridMode;
      const queryMode = p.queryMode as StarGridQueryMode;
      const containerWidth = Number(p.containerWidth);
      const showGuides = Boolean(p.showGuides);
      const showSubgrid = Boolean(p.showSubgrid);

      return (
        <div
          className="mx-auto w-full min-w-0 transition-[max-width] duration-200"
          style={queryMode === "container" ? { maxWidth: `${containerWidth}px` } : undefined}
        >
          <StarGrid mode={mode} queryMode={queryMode} showGuides={showGuides} className="p-1">
            {GRID_DEMO_CARDS.map((card) => (
              <StarCol
                key={card.id}
                span={{ xs: 24, md: 12, lg: 8 }}
                rowSpan={showSubgrid ? 3 : undefined}
                subgrid={showSubgrid ? "rows" : undefined}
                className="relative z-10 rounded-[var(--star-radius-lg)] border border-[var(--star-panel-border)] p-3.5"
                style={{
                  backgroundColor: "color-mix(in oklab, var(--star-bg-elevated) 84%, transparent)",
                  display: showSubgrid ? undefined : "flex",
                  flexDirection: showSubgrid ? undefined : "column",
                  gap: "8px",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[var(--star-text)]">
                    {card.title}
                  </span>
                  <StarBadge variant="spark" tone="accent" size="sm">
                    {card.tag}
                  </StarBadge>
                </div>
                <p className="text-xs leading-relaxed text-[var(--star-text-muted)]">{card.body}</p>
                <div className="border-t border-[var(--star-hairline)] pt-2 font-star-mono text-[11px] text-[var(--star-text-faint)]">
                  {card.footer}
                </div>
              </StarCol>
            ))}
          </StarGrid>
        </div>
      );
    },
  },
  {
    id: "observatory-scaffold",
    name: "ObservatoryScaffold",
    zhName: "天文台自适应骨架",
    category: "data",
    description:
      "基于 Material 3 Canonical Layouts 的三大响应式页面骨架：supporting-pane（主辅栏 + AirlockDrawer 折叠）、list-detail（列表详情 + 返回栏）与 dashboard（侧导航 + 主画布）。",
    fileName: "observatory-scaffold.tsx",
    loadSource: raw(() => import("@/components/star-ui/observatory-scaffold.tsx?raw")),
    usageCode: `import { ObservatoryScaffold } from "@/components/star-ui";

export function ConsoleLayout({ main, inspector }) {
  return (
    <ObservatoryScaffold
      pattern="supporting-pane"
      supportingTitle="遥测检查器"
      primary={main}
      supporting={inspector}
    />
  );
}`,
    controls: [
      {
        key: "pattern",
        label: "Canonical 模式",
        type: "select",
        options: [
          { label: "辅助检查栏 (supporting-pane)", value: "supporting-pane" },
          { label: "列表详情 (list-detail)", value: "list-detail" },
          { label: "仪表盘 (dashboard)", value: "dashboard" },
        ],
        defaultValue: "supporting-pane",
      },
      {
        key: "previewMode",
        label: "视口模拟",
        type: "select",
        options: [
          { label: "宽屏分栏 (expanded)", value: "expanded" },
          { label: "紧凑折叠 (compact)", value: "compact" },
        ],
        defaultValue: "expanded",
      },
    ],
    renderPreview: (p) => (
      <ObservatoryScaffoldDemo
        pattern={p.pattern as ObservatoryPattern}
        previewMode={p.previewMode as "expanded" | "compact"}
      />
    ),
  },
];
