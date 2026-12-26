# Star UI — DESIGN.md

> 遵循 [`VoltAgent/awesome-design-md`](https://github.com/VoltAgent/awesome-design-md) 9 节结构规范的 AI-Ready 设计系统说明书。
> 真相源（Source of Truth）：[`src/styles/star-tokens.css`](src/styles/star-tokens.css)、[`src/components/star-ui/star-provider.tsx`](src/components/star-ui/star-provider.tsx)、[`src/components/star-ui/index.ts`](src/components/star-ui/index.ts)。

---

## 1. Visual Theme & Atmosphere（视觉主题与氛围）

Star UI 是一套面向 **React 19 + Tailwind CSS v4** 的**深空天文台精密仪器美学**（Deep-Space Observatory Precision Instrument）组件与布局系统。设计目标是让高密度遥测控制台、AI 观测工作台与空间叙事页面同时具备克制的光学精度、稳定的阅读对比度与一致的物理阻尼。

### 1.1 四维正交设计轴（4 Orthogonal Axes）

全站状态由 `StarProvider`（持久化键 `star-ui:prefs:v1`）统一调度，四轴彼此正交、可自由组合，且均支持局部容器覆盖：

| 正交轴 | Root 属性 | 局部覆盖属性 | 可选值 | 默认值 | 设计职责 |
| --- | --- | --- | --- | --- | --- |
| **主题（Theme）** | `data-star-theme` | — | `deep-space` / `observatory` / `nebula` / `orbital` | `deep-space` | 定义深空基底、强调色谱系、星云氛围与语义状态色 |
| **材质（Surface）** | `data-star-surface` | `data-surface` | `void` / `glass` / `plate` | `glass` | 控制面板透明度、毛玻璃模糊、边框显隐与顶边高光 |
| **动效等级（Motion）** | `data-star-motion` | — | `standard` / `vivid` / `reduced` | `standard`（系统偏好减少动效时自动为 `reduced`） | 缩放持续时间矩阵并开关环境/装饰性动画 |
| **密度（Density）** | `data-star-density` | `data-density` | `compact` / `standard` / `relaxed` | `standard` | 统一驱动控件高度、表格单元格内边距、面板留白与堆叠间距因子 |

### 1.2 克制发光原则（Restrained Illumination）

- **拒绝廉价霓虹辉光**：禁止对大面积容器或正文使用高饱和度 `box-shadow` 外发光，强调光晕仅用于聚焦环、顶边 1px 镜面高光（specular top hairline）与微弱的星云环境层（`opacity 0.08–0.28`）。
- **光学层级优先于装饰**：用明度阶梯（`--star-bg` → `--star-bg-elevated` → `--star-surface-elevated`）与发丝细线（`--star-hairline`）构建秩序，而不是堆叠重阴影。
- **衬线展示 + 无衬线正文 + 等宽遥测**：古典衬线标题营造天文星图气质，几何无衬线承载高效阅读，等宽数字确保遥测跳变不抖动。
- **零新增运行时依赖**：严格维持既有轻量栈（`react`、`react-dom`、`motion`、`lucide-react`、`clsx`、`tailwind-merge`），全部逻辑与样式以原生 CSS / Web Platform API 为优先。

---

## 2. Color Palette & Roles（色彩体系与语义角色）

所有主题均以 `color-scheme: dark` 为基底。切换 `data-star-theme` 时，以下语义 Token 自动同步。数值直接来自 [`src/styles/star-tokens.css`](src/styles/star-tokens.css#L78-L188)。

### 2.1 四大主题完整语义色表

| Token | `deep-space`（深空星尘，默认） | `observatory`（天文星图） | `nebula`（璀璨极光） | `orbital`（轨道仪表） | 语义角色 |
| --- | --- | --- | --- | --- | --- |
| `--star-bg` | `#05070e` | `#08090d` | `#09060f` | `#04080d` | 页面底层深空背景 |
| `--star-bg-elevated` | `#0a0d17` | `#0e1016` | `#110b1a` | `#08101a` | 一级抬升容器 / 面板基底 |
| `--star-surface` | `rgba(255, 255, 255, 0.028)` | `rgba(246, 239, 226, 0.03)` | `rgba(245, 240, 255, 0.03)` | `rgba(230, 244, 255, 0.028)` | 嵌入式卡片 / 次级表面填充 |
| `--star-surface-elevated` | `rgba(16, 20, 34, 0.96)` | `rgba(20, 21, 27, 0.96)` | `rgba(22, 15, 32, 0.96)` | `rgba(10, 20, 32, 0.96)` | 浮层 / 菜单 / 对话框实底表面 |
| `--star-border` | `rgba(226, 232, 255, 0.09)` | `rgba(230, 200, 140, 0.11)` | `rgba(220, 200, 255, 0.1)` | `rgba(186, 230, 253, 0.1)` | 常规描边 |
| `--star-border-strong` | `rgba(226, 232, 255, 0.18)` | `rgba(230, 200, 140, 0.24)` | `rgba(220, 200, 255, 0.2)` | `rgba(186, 230, 253, 0.2)` | 悬停 / 激活态强调描边 |
| `--star-hairline` | `rgba(226, 232, 255, 0.08)` | `rgba(230, 200, 140, 0.1)` | `rgba(220, 200, 255, 0.09)` | `rgba(186, 230, 253, 0.09)` | 1px 分隔发丝线 / condensed 网格缝 |
| `--star-hairline-strong` | `rgba(226, 232, 255, 0.16)` | `rgba(230, 200, 140, 0.22)` | `rgba(220, 200, 255, 0.18)` | `rgba(186, 230, 253, 0.18)` | 强调发丝线 / 内嵌边框 |
| `--star-text` | `#e8eaf2` | `#f1ece1` | `#f1edf8` | `#e6f1fa` | 主正文 / 标题文字 |
| `--star-text-muted` | `#9aa1b5` | `#a9a291` | `#b6add0` | `#93a9bc` | 次级说明 / 副标题 |
| `--star-text-faint` | `#8b93ab` | `#918a79` | `#988eb0` | `#7d93a6` | 辅助注释 / 坐标刻度 / 占位符 |
| `--star-accent` | `#7c9cff` | `#e6c07b` | `#c084fc` | `#38bdf8` | 主强调色 / 聚焦环 / 选中态 |
| `--star-accent-2` | `#a78bfa` | `#9fb4d9` | `#22d3ee` | `#e2f1ff` | 辅强调色 / 轨道渐变搭档 |
| `--star-accent-fg` | `#050816` | `#070b14` | `#090517` | `#030912` | 主强调色实底按钮上的前景色 |
| `--star-spark` | `#dbe7ff` | `#fff2cf` | `#f0abfc` | `#bae6fd` | 星芒高光 / 顶边 specular hairline 基色 |
| `--star-info` | `#7c9cff` | `#9fb4d9` | `#22d3ee` | `#38bdf8` | 信息状态 |
| `--star-success` | `#34d399` | `#4ade80` | `#34d399` | `#2dd4bf` | 成功 / 正常在线 |
| `--star-warning` | `#fbbf24` | `#e6c07b` | `#facc15` | `#f59e0b` | 警告 / 需要注意 |
| `--star-danger` | `#fb7185` | `#f87171` | `#fb7185` | `#fb7185` | 危险 / 错误 / 破坏性操作 |
| `--star-nebula-1` | `rgba(124, 156, 255, 0.22)` | `rgba(230, 192, 123, 0.14)` | `rgba(192, 132, 252, 0.28)` | `rgba(56, 189, 248, 0.18)` | 星云背景主光层 |
| `--star-nebula-2` | `rgba(167, 139, 250, 0.16)` | `rgba(159, 180, 217, 0.14)` | `rgba(34, 211, 238, 0.22)` | `rgba(14, 165, 233, 0.12)` | 星云背景次光层 |
| `--star-nebula-3` | `rgba(56, 189, 248, 0.1)` | `rgba(190, 150, 90, 0.08)` | `rgba(244, 114, 182, 0.18)` | `rgba(226, 241, 255, 0.08)` | 星云背景远景光层 |

### 2.2 语义差异、拖拽与多普勒光谱 Token

| 类别 | Token | 定义值 | 用途 |
| --- | --- | --- | --- |
| Diff 新增 | `--star-diff-add-bg` | `color-mix(in oklab, var(--star-success) 13%, transparent)` | 常规代码差异新增行底色 |
| Diff 新增（强） | `--star-diff-add-strong` | `color-mix(in oklab, var(--star-success) 28%, transparent)` | 差异新增字符高亮 |
| Diff 删除 | `--star-diff-del-bg` | `color-mix(in oklab, var(--star-danger) 13%, transparent)` | 常规代码差异删除行底色 |
| Diff 删除（强） | `--star-diff-del-strong` | `color-mix(in oklab, var(--star-danger) 28%, transparent)` | 差异删除字符高亮 |
| 拖拽标记 | `--star-drop-marker` | `var(--star-accent)` | `OrbitalSortable` 等拖拽插入指示线 |
| 多普勒蓝移 | `--star-doppler-blue` | `#38bdf8` | 色盲友好谱线对比 — 新增 / 趋近 |
| 多普勒蓝移底色 | `--star-doppler-blue-bg` | `color-mix(in oklab, #38bdf8 14%, transparent)` | 蓝移弱背景 |
| 多普勒蓝移强调 | `--star-doppler-blue-strong` | `color-mix(in oklab, #38bdf8 30%, transparent)` | 蓝移强高亮 |
| 多普勒红移 | `--star-doppler-red` | `#fb7185` | 色盲友好谱线对比 — 删除 / 远离 |
| 多普勒红移底色 | `--star-doppler-red-bg` | `color-mix(in oklab, #fb7185 14%, transparent)` | 红移弱背景 |
| 多普勒红移强调 | `--star-doppler-red-strong` | `color-mix(in oklab, #fb7185 30%, transparent)` | 红移强高亮 |

### 2.3 图像工作流节点状态 Token 与克制材质（`--star-node-*`）

图像工作流节点套件（Image Node Suite）遵循暗夜观测仪器的极简克制美学：静谧黑曜半透底板、1px 语义细线、单行标题、边缘空心环端口与 2px 精密滑块，全部颜色通过 `var()` 与 `color-mix(in oklab, ...)` 派生（定义于 [`src/styles/star-tokens.css`](src/styles/star-tokens.css#L150-L153)）：

| 类别 | Token / 模式 | 定义值 / 表现 | 用途 |
| --- | --- | --- | --- |
| 节点状态 | `--star-node-selected-ring` | `0 0 0 1px color-mix(in oklab, var(--star-warning) 75%, var(--star-spark) 25%), 0 10px 28px -16px rgba(0, 0, 0, 0.85)` | 选中态星金细边框与克制投影 |
| 节点状态 | `--star-node-running-border` | `color-mix(in oklab, var(--star-success) 52%, var(--star-border-strong))` | 运行中节点细边框提示 |
| 节点状态 | `--star-node-running-glow` | `0 10px 28px -16px rgba(0, 0, 0, 0.85)` | 克制深度投影（无炫光噪点） |
| 风格 1 | `observatory`（默认黑曜玻璃） | 静谧深空半透底板 + 1px 语义细框 + 单行标题 + 2px 精密滑块与细进度条 | 默认生产态，高信息密度且不喧宾夺主 |
| 风格 2 | `constellation`（极简星图线框） | 更轻透的线框卡片底色，适合纯拓扑审阅 | 轻量化视图备选 |

### 2.4 混色规则与 WCAG 对比度底线

- **唯一允许的混色函数**：全仓库 CSS 只能使用 `color-mix(in oklab, ...)`，**严禁使用 `color-mix(in oklch, ...)`**（避免极端色相插值偏移与跨浏览器色域不一致）。
- **WCAG AA 对比度底线**：
  - 正文与辅助文本（`--star-text` / `--star-text-muted` / `--star-text-faint`）相对 `--star-bg` 与 `--star-bg-elevated` 须维持 **≥ 4.5:1** 对比度。
  - 大号标题（≥ 24px 或 ≥ 18.66px 粗体）、图表关键线段、交互控件边界与聚焦环维持 **≥ 3:1** 对比度。
  - 主强调色按钮上的文本始终使用 `--star-accent-fg` 而非纯白，确保金色（`observatory`）与青色（`orbital`）主题下仍清晰可读。
  - **禁止仅靠颜色传达状态**：Diff、告警与表单校验必须同时结合文字标签、图标或线型（如 `forced-colors: active` 下新增用实线 `outline`、删除用虚线 `outline`）。

---

## 3. Typography Rules（字体排版规范）

### 3.1 三家族字体体系

| Token | 工具类 | 字体栈（ verbatim from `star-tokens.css` ） | 职责 |
| --- | --- | --- | --- |
| `--star-font-display` | `.font-star-display` | `"Instrument Serif", "Noto Serif SC", "Songti SC", "STSong", Georgia, serif` | 英雄区标题、章节大标题、星图叙事引言 |
| `--star-font-body` | （`html` 默认） | `"Plus Jakarta Sans", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", system-ui, -apple-system, sans-serif` | 正文、表单标签、导航、按钮与 UI 文案 |
| `--star-font-mono` | `.font-star-mono` | `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace` | 遥测读数、坐标、时间戳、代码、计数徽标 |

### 3.2 八阶字号比例尺（8-Step Type Scale）

| Token | 计算值 | 像素等效（16px 基准） | 推荐用途 |
| --- | --- | --- | --- |
| `--star-text-2xs` | `0.6875rem` | `11px` | 微型刻度标签、图表轴注、角标（严禁用于长段落） |
| `--star-text-xs` | `0.75rem` | `12px` | 徽标、辅助元信息、等宽计数、表格表头 |
| `--star-text-sm` | `0.8125rem` | `13px` | 紧凑控件文字、菜单项、检查器字段 |
| `--star-text-base` | `0.875rem` | `14px` | 默认正文、标准输入框与按钮文字 |
| `--star-text-lg` | `1rem` | `16px` | 卡片标题、强调正文、列表主标题 |
| `--star-text-xl` | `1.25rem` | `20px` | 面板主标题、对话框标题 |
| `--star-text-2xl` | `1.5rem` | `24px` | 区块标题、关键 KPI 主数字 |
| `--star-text-display` | `clamp(2rem, 4vw, 3.25rem)` | `32px – 52px` | 页面级 Hero Display 标题（流体缩放） |

### 3.3 排版细则

- **遥测等宽对齐（`tabular-nums`）**：`.font-star-mono` 已内置 `font-variant-numeric: tabular-nums`。所有动态数字、仪表盘读数、倒计时、表格数值列、进度百分比均须启用 `tabular-nums`，防止数值刷新引发水平抖动。
- **禁止伪粗体衬线**：`.font-star-display` 内置 `font-synthesis-weight: none`，避免浏览器对 `Instrument Serif` 合成失真的假粗体。
- **智能换行**：
  - 短标题与英雄区文案（`h1`–`h3`）使用 `text-wrap: balance`，消除末行孤字。
  - 正文段落、空状态说明与提示文案使用 `text-wrap: pretty`，改善中文与西文混排的段尾平衡。
- **抗锯齿渲染**：`html` 默认启用 `-webkit-font-smoothing: antialiased` 与 `-moz-osx-font-smoothing: grayscale`。

---

## 4. Component Stylings（组件样式规范）

### 4.1 密度三档与控件高度映射（Density × Control Height）

密度轴支持根节点（`data-star-density`）与局部容器（`data-density`）双重生效。未显式设置时默认 `standard`：

| Token | `compact`（紧凑观测） | `standard`（标准巡航，默认） | `relaxed`（舒展星图） | 说明 |
| --- | --- | --- | --- | --- |
| `--star-density-scale` | `0.78` | `1` | `1.18` | 连续缩放因子（如 `StarCard` 内边距按基准值乘该系数，确保 `standard` 精确保持原有尺寸） |
| `--star-control-h-sm` | `28px` | `32px` | `36px` | 小尺寸按钮 / 输入框 / 选择器 |
| `--star-control-h-md` | `34px` | `40px` | `44px` | 默认尺寸控件 |
| `--star-control-h-lg` | `40px` | `44px` | `50px` | 主操作按钮 / 大型搜索栏 |
| `--star-cell-py` | `6px` | `10px` | `14px` | 表格与参数表单元格垂直内边距 |
| `--star-cell-px` | `10px` | `14px` | `18px` | 表格与参数表单元格水平内边距 |
| `--star-panel-pad` | `14px` | `20px` | `28px` | 观测面板推荐内边距 |
| `--star-stack-gap-factor` | `0.75` | `1` | `1.25` | `StarStack` 开启 `densityAware` 时的间距乘子 |

### 4.2 Apple HIG 同心圆角公式（Concentric Radius）

嵌套容器的内外圆角必须满足光学同心关系，避免视觉上的“内圆角过胖或过尖”：

```text
innerRadius = max(0px, outerRadius - padding)
```

- 例：外层卡片 `--star-radius-lg`（`12px`），内边距 `--star-space-1`（`4px`）→ 内层选中块使用 `--star-radius-md`（`8px`）。
- 例：外层面板 `--star-radius-xl`（`16px`），内边距 `--star-space-2`（`8px`）→ 内层控件使用 `--star-radius-md`（`8px`）。

| Token | 值 | 兼容别名 | 典型应用 |
| --- | --- | --- | --- |
| `--star-radius-none` | `0px` | — | `condensed` 1px 微网格单元、全出血分栏 |
| `--star-radius-xs` | `4px` | — | 徽标、代码片段、紧贴外框的小指示块 |
| `--star-radius-sm` | `6px` | — | 内嵌标签、下拉菜单项 |
| `--star-radius-md` | `8px` | `--star-radius-control` | 按钮、输入框、分段控件 |
| `--star-radius-lg` | `12px` | `--star-radius` | 常规卡片、信息板、工具面板 |
| `--star-radius-xl` | `16px` | — | 对话框、大尺寸 Bento 舱位、脚手架容器 |
| `--star-radius-full` | `9999px` | — | 药丸按钮、状态点、头像、轨道环 |

### 4.3 描边宽度与焦点环（Strokes & `:focus-visible`）

| Token | 值 | 用途 |
| --- | --- | --- |
| `--star-stroke-hairline` | `1px` | 面板边框、分割线、表格网格线 |
| `--star-stroke-medium` | `1.5px` | 图标描边、强调型输入框、图表主曲线 |
| `--star-stroke-focus` | `2px` | 键盘焦点环、拖拽插入标记 |

全局焦点样式（位于 `@layer base`）：

```css
:focus-visible {
  outline: 2px solid var(--star-accent);
  outline-offset: 2px;
}
```

> 禁止使用 `outline: none` 且不提供等效高对比替代方案。

### 4.4 动效时长与缓动矩阵（Motion Matrix）

| Token | 标准值 | Reduced-Motion 值 | 典型用途 |
| --- | --- | --- | --- |
| `--star-duration-instant` | `90ms` | `0ms` | 按压反馈、开关微位 |
| `--star-duration-fast` | `150ms` | `40ms` | 悬停色彩过渡、Tooltip 显隐 |
| `--star-duration-normal` | `240ms` | `80ms` | 面板展开、标签页滑块、下拉菜单 |
| `--star-duration-slow` | `380ms` | `120ms` | 对话框/抽屉进出场、路由切换 |
| `--star-duration-dramatic` | `560ms` | `140ms` | 粒子爆发、日食/跃迁等仪式感转场 |

| 缓动 Token | 曲线 | 别名/用途 |
| --- | --- | --- |
| `--star-ease-standard` | `cubic-bezier(0.22, 1, 0.36, 1)` | `--star-ease` 默认别名；常规位移与布局变化 |
| `--star-ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | 元素入场（快速到达，柔缓落位） |
| `--star-ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | 元素退场（干脆利落离开视口） |
| `--star-ease-orbital` | `cubic-bezier(0.34, 1.45, 0.64, 1)` | 弹性微过冲（仅用于徽标弹出与星轨卡扣） |

### 4.5 组件速查目录（8 大分类 · 129 模块 · 含 P9 布局套件与 P11 星图暗房图像工作流套件）

[`src/components/star-ui/index.ts`](src/components/star-ui/index.ts) 导出 129 个组件模块（Showcase 注册表 126 项 + `StarProvider` + `star-node-presets` + `star-node-cosmos`），另含浮层定位工具 `@/lib/orbital-floating` 与响应式断点工具 `@/lib/star-breakpoints`：

| 分类（`ComponentCategory`） | 数量 | 模块列表 |
| --- | --- | --- |
| **环境星场 `ambient`** | 7 | `Starfield`, `MeteorShower`, `DeepSpaceShader`, `AuroraCurtain`, `NebulaBackdrop`, `StarCursor`, `SpacetimeGrid` |
| **基础交互 `core`** | 17 (+1) | `StarProvider`（根配置器）, `ParallaxAccordion`, `StarButtonGroup`, `DeepScrollArea`, `StarToolbar`, `OrbitalSplitter`, `CelestialFrame`, `StarLocaleProvider`, `PulsarStatus`, `StarButton`, `StarCard`, `StarBadge`, `OrbitTabs`, `SpectralBar`, `CometScrollTrack`, `StarLayoutPrimitives`, `StarGrid`, `StarNodeCard` |
| **表单控件 `forms`** | 21 | `StarFormField`, `ConstellationCheckbox`, `OrbitalRadioGroup`, `StarTextarea`, `OrbitSelect`, `PhaseSegmented`, `LaunchCodeInput`, `StarfieldCombobox`, `VernierNumberInput`, `EphemerisPicker`, `MagnitudeRating`, `SiderealTimePicker`, `SpectrumColorPicker`, `ConstellationTagsInput`, `InlineStarEdit`, `SectorTreeSelect`, `QuadrantCascader`, `OrbitalMention`, `StarInput`, `EclipseSwitch`, `LunarSlider` |
| **浮层反馈 `overlays`** | 17 | `CoronaPopover`, `StarMenu`, `AirlockDrawer`, `BeaconAlert`, `NebulaSkeleton`, `DeepVoidEmpty`, `RichStarPreview`, `ConstellationTour`, `StarContextMenu`, `AscendBeacon`, `SelectionDock`, `DeepSpaceInbox`, `MissionResult`, `WarpDialog`, `SupernovaToast`, `StarCommand`, `StarTooltip` |
| **数据导航 `data`** | 23 | `CatalogTable`, `OrbitPagination`, `ConstellationBreadcrumb`, `BridgeSidebar`, `StarmapTimeline`, `EphemerisSpecs`, `SectorFileTree`, `StarChartCode`, `StarMapToc`, `OrbitalCarousel`, `TelescopeImage`, `StarAlmanacCalendar`, `SpectrumDiffViewer`, `FleetAssigner`, `OrbitalSortable`, `MissionKanban`, `StarCharts`, `StarHistogram`, `PulsarUptimeStrip`, `CoreLoadMatrix`, `GpuReactorGauge`, `ComputeTelemetryBar`, `ObservatoryScaffold` |
| **AI 星核 `ai`** | 6 | `MissionPromptBox`, `ThoughtNebula`, `StreamingTransmitter`, `PulsarWaveform`, `ProbeExecutionLog`, `SolarOrb` |
| **动效排版 `motion`** | 19 | `TelemetryCipher`, `NebulaHeadline`, `OdometerEpoch`, `DopplerWordCycle`, `GyroCard`, `OrbitalMarquee`, `EclipseCompare`, `LaserTransitBeam`, `GravityMagnet`, `SplitFlapBoard`, `CelestialLensCard`, `HorizonExpandCard`, `OrbitCardDeck`, `StellarScrollStage`, `ProgressiveNebulaMask`, `TransmissionDeck`, `HyperspaceChecklist`, `SpectralFocusText`, `ScrubToReveal` |
| **星空招牌 `signature`** | 16 | `GeodesicMap`, `BlackHoleDropzone`, `HyperspaceWarp`, `AstrolabeDial`, `PulsarChart`, `ConstellationStepper`, `OrbitLoader`, `CelestialDock`, `TelemetryCard`, `StarDivider`, `SaturnRingGauge`, `BinaryTransfer`, `CelestialGlobe`, `OrrerySchedule`, `EclipseCorona`, `StarNodeCanvas` |
| **P9 布局套件（Layout Suite）** | 4 文件 | `src/lib/star-breakpoints.ts`（断点与容器 Hook）、`StarBox` / `StarStack` / `StarInline` / `StarContainer`（原子布局原语）、`StarGrid` / `StarRow` / `StarCol`（24 列栅格与 Subgrid）、`ObservatoryScaffold`（M3 经典工作台脚手架） |
| **P11 星图暗房图像工作流套件（Star-Chart Darkroom Suite）** | 4 模块 | [`star-node-card.tsx`](src/components/star-ui/star-node-card.tsx)（独立深空色板 `StarNodeCard`、四芒星标记 `StarGlyph`、星插座 `StarNodePort` 与发光星核参数行）、[`star-node-presets.tsx`](src/components/star-ui/star-node-presets.tsx)（5 类图像工作流节点：`StarImageSourceNode` 序列载入 / `StarImageProcessNode` 图像处理 / `StarImageSequenceNode` 18 星帧轨与巡轨彗星批处理容器 / `StarImagePreviewNode` 矩形图片预览网格 / `StarImageBatchOutputNode` 批处理归档预演）、[`star-node-canvas.tsx`](src/components/star-ui/star-node-canvas.tsx)（银河与视差星场 `StarNodeCanvas`、DOM 端口锚定星座连线 `StarNodeEdgeLayer`、严格贴合弯折轨迹的分段光尾 `StarCometTrail` 与曲率跃迁星轨）、[`star-node-cosmos.tsx`](src/components/star-ui/star-node-cosmos.tsx)（`StarCosmicBlackHole` 事件视界与爱因斯坦引力透镜环、`StarSupernova` 超新星激波爆发、`StarSpacetimeRipple` 引力波涟漪、`StarMeteorLayer` 流星、`StarStarshipLayer` 巡航星舰、`StarThreeBodyGlyph` 三日凌空 8 字周期轨道、`StarDarkForestCountdown` 宇宙倒计时） |

---

## 5. Layout Principles（布局原理与栅格系统）

### 5.1 4/8px 间距比例尺（15 Tokens）

对齐 IBM Carbon 13 步节奏并采用 Atlassian 倍数命名法（`1` = `4px`，`05` = `2px` 半步）：

| Token | 像素值 | Carbon / 语义用途 |
| --- | --- | --- |
| `--star-space-0` | `0px` | 无间距 / `condensed` 微网格默认间隙 |
| `--star-space-05` | `2px` | 图标微调、紧凑角标偏移 |
| `--star-space-1` | `4px` | 极紧凑组件内间距、徽标与文字间距 |
| `--star-space-15` | `6px` | 紧凑表格垂直呼吸、密集标签间距 |
| `--star-space-2` | `8px` | 控件内元素间距、默认 `StarInline` 间距 |
| `--star-space-3` | `12px` | 表单标签与输入框、紧凑卡片子项间距 |
| `--star-space-4` | `16px` | 默认 `StarStack` 间距、`narrow` 栅格槽宽、移动端安全边距 |
| `--star-space-5` | `20px` | 标准面板内边距 `--star-panel-pad` |
| `--star-space-6` | `24px` | `wide` 栅格槽宽、分栏主间隙（Expanded+） |
| `--star-space-8` | `32px` | 卡片组之间、子区块分隔 |
| `--star-space-10` | `40px` | 页面级区块缓冲 |
| `--star-space-12` | `48px` | 大型仪表盘模块分组 |
| `--star-space-16` | `64px` | 章节上下留白 |
| `--star-space-20` | `80px` | 叙事落地页段落间距 |
| `--star-space-24` | `96px` | Hero 区与重磅展示区纵深留白 |

### 5.2 24 列 `StarGrid` 栅格与 Carbon 三模式

`StarGrid`（别名 `StarRow`）与 `StarCol` 构建在原生 CSS Grid 之上，遵循 **`16 + 8n` 槽宽公式**（`16px`、`24px`、`32px`…），并支持 Ant Design 响应式 `span` / `offset`（`1..24` / `0..23`）：

| `mode` | 默认 Gutter | 视觉特征与场景 |
| --- | --- | --- |
| `wide`（默认） | `"6"`（`24px`） | 标准多栏仪表盘、卡片展示网格 |
| `narrow` | `"4"`（`16px`） | 侧栏检查器、表单多列排布、紧凑工作台 |
| `condensed` | `"0"`（CSS `gap: 1px`） | IBM Carbon 风格 1px 天文微网格；容器底色取 `--star-hairline`，子单元底色取 `--star-bg-elevated`，无缝拼合 |

- 调试辅助：开启 `showGuides` 可渲染 `aria-hidden="true"` 的 24 列天文坐标参考线，不影响文档流与栅格计算。
- 自适应网格：传入 `autoFitMinWidth="240px"` 时自动切换为 `repeat(auto-fit, minmax(240px, 1fr))`。
- 秩序红线：`StarCol` 刻意**不暴露** `order` 或 `grid-auto-flow: dense`，确保视觉顺序与 DOM / Tab 焦点顺序严格一致。

### 5.3 CSS Subgrid 对齐

当同行卡片需要标题、指标数值、底部操作条跨列水平对齐时，在 `StarCol` 上使用 `subgrid` 属性（均已先声明非 `subgrid` 降级轨道）：

| 类名 | `StarCol` 属性 | 作用 |
| --- | --- | --- |
| `.star-subgrid-rows` | `subgrid` 或 `subgrid="rows"` | 继承父行轨道（降级 `grid-template-rows: auto 1fr`） |
| `.star-subgrid-cols` | `subgrid="columns"` | 继承父 24 列轨道 |
| `.star-subgrid-both` | `subgrid="both"` | 同时继承行列轨道 |

### 5.4 M3 窗口尺寸等级（Window Size Classes）

| 等级（`StarWindowClass`） | 宽度区间 | 典型设备 | 布局策略 |
| --- | --- | --- | --- |
| `compact` | `< 600px` | 手机竖屏 | 单栏流式；辅助面板折叠至 `AirlockDrawer`；列表/详情单屏切换 |
| `medium` | `600 – 839px` | 小尺寸平板 / 折叠屏内屏 | 单栏为主或紧凑抽屉；`ObservatoryScaffold` 默认折叠辅助区 |
| `expanded` | `840 – 1199px` | 平板横屏 / 轻薄笔记本 | 双栏并排；`ObservatoryScaffold` 展开主区与辅助区（`24px` gap） |
| `large` | `1200 – 1599px` | 桌面显示器 | 完整 24 列工作台、固定导航轨与双侧辅助栏 |
| `xlarge` | `≥ 1600px` | 宽屏 / 超宽观测屏 | `StarContainer` 默认 `1280px` / `2xl: 1440px` 限宽防行长失控，大屏看板可放开至 `full` |

### 5.5 原子布局原语（Layout Primitives）

| 组件 | 核心 Props | 设计意图 |
| --- | --- | --- |
| **`StarBox`** | `as`, `p/px/py/pt/pr/pb/pl`, `radius`, `elevation`, `surface`, `density`, `safeArea`, `containerName` | 多态原子盒，内置 `min-w-0` 防溢出，可随时创建局部材质/密度作用域与 CSS 容器 |
| **`StarStack`** | `direction`, `gap`（默认 `"4"`）, `densityAware`, `align`, `justify`, `safeAlign`, `divider` | 单轴堆叠原语；`safeAlign` 使用 `safe center`/`safe end` 防小屏裁切；`divider` 自动插入 `--star-hairline` 分隔线 |
| **`StarInline`** | `gap`（默认 `"2"`）, `rowGap`, `align`, `justify`, `wrap`, `balance` | 行内流式组；`balance` 应用 `.star-inline-balance`（`flex-wrap: wrap; flex-wrap: balance;`）均衡标签与操作组换行 |
| **`StarContainer`** | `maxWidth`（`sm:640` / `md:768` / `lg:1024` / `xl:1280` / `2xl:1440` / `full:100%`）, `px`, `safeArea`, `centered` | 页面内容限宽居中容器，内置水平安全区退让 |

### 5.6 `ObservatoryScaffold` 三大经典布局

基于 Material Design 3 Canonical Layouts，支持 `previewMode="auto" | "compact" | "expanded"`（默认 `"auto"` 跟随视口断点）：

| `pattern` | Expanded 桌面布局 | Compact / Medium 折叠布局 |
| --- | --- | --- |
| **`supporting-pane`**（默认） | 主画布 + 右侧检查器（默认 `320px`，`24px` 间距）并排 | 主画布全宽 + 顶栏触发按钮打开右侧 `AirlockDrawer` |
| **`list-detail`** | 左侧列表（默认 `320px`）+ 右侧详情并排 | 无选中显示 `list`；有选中切换为 `detail` 并提供粘性顶部“返回列表”按钮 |
| **`dashboard`** | 顶部导航栏（`chromeSurface="glass"`）+ 左侧导航轨 + 主画布（`contentSurface="plate"`，`24px` 间距） | 顶部导航栏 + 全宽主画布（`16px` 间距），自适应单栏流式 |

---

## 6. Depth & Elevation（景深、海拔与材质分层）

### 6.1 Fluent 2 五级海拔阶梯（5-Tier Elevation Ramp）

深色界面中纯黑投影辨识度弱，因此每一级海拔都由 **Key Shadow（近场压暗）+ Ambient Shadow（环境扩散）+ Dark-Mode Specular Top Hairline（顶边 1px 星芒高光）** 三层复合组成：

| Token | CSS 定义值 | 典型层级 |
| --- | --- | --- |
| `--star-elevation-0` | `none` | 嵌入式基准面、平铺背景、表格行 |
| `--star-elevation-1` | `0 2px 8px -2px rgba(0, 0, 0, 0.45), inset 0 1px 0 color-mix(in oklab, var(--star-spark) 7%, transparent)` | 常规卡片、次级面板、分组底槽 |
| `--star-elevation-2` | `0 10px 28px -14px rgba(0, 0, 0, 0.65), inset 0 1px 0 color-mix(in oklab, var(--star-spark) 11%, transparent)` | 悬停抬升卡片、浮动工具条、固定底部 `SelectionDock` |
| `--star-elevation-3` | `0 18px 46px -22px rgba(0, 0, 0, 0.78), 0 2px 6px -1px rgba(0, 0, 0, 0.45), inset 0 1px 0 color-mix(in oklab, var(--star-spark) 15%, transparent)` | 下拉菜单、`CoronaPopover`、上下文菜单、Toast 通知 |
| `--star-elevation-4` | `0 28px 72px -24px rgba(0, 0, 0, 0.88), 0 4px 14px -4px rgba(0, 0, 0, 0.55), inset 0 1px 0 color-mix(in oklab, var(--star-spark) 20%, transparent)` | 模态 `WarpDialog`、`AirlockDrawer`、全局 `StarCommand` |

### 6.2 三种材质模式与 Apple HIG 分层原则

| 材质 | `--star-panel-bg` | `--star-panel-blur` | `--star-panel-border` | `--star-corner-opacity` |
| --- | --- | --- | --- | --- |
| `glass`（默认） | `color-mix(in oklab, var(--star-bg-elevated) 46%, transparent)` | `14px` | `color-mix(in oklab, var(--star-border) 78%, transparent)` | `0.75` |
| `void` | `transparent` | `0px` | `transparent` | `0.95` |
| `plate` | `color-mix(in oklab, var(--star-bg-elevated) 90%, black 10%)` | `0px` | `var(--star-hairline)` | `0.55` |

**Apple HIG 材质分层铁律**：
- **内容层（Content Layer）优先 `plate` 或 `void`**：高密度数据表、文档阅读区、主工作画布应使用实底高对比 `plate` 或无界 `void`，减少多层模糊叠加导致的视觉疲劳与 GPU 开销。
- **浮动导航与控制层（Floating Chrome）使用 `glass`**：顶栏、`CelestialDock`、`SelectionDock`、浮层检查器与命令面板使用半透 `glass`，通过背景折射强化空间景深。

### 6.3 原生 Top-Layer `<dialog>` / `popover` 规范

- 模态框（`WarpDialog`）与抽屉（`AirlockDrawer`）优先使用原生 `<dialog>.showModal()` 渲染至浏览器 Top Layer，天然解决 `z-index` 层叠战争与焦点陷阱（Focus Trap）。
- 非模态浮层（菜单 / Popover / Tooltip）优先结合原生 `popover` 与 `@/lib/orbital-floating` 锚点定位。
- 必须兼容 `@media (forced-colors: active)`：在高对比度模式下移除毛玻璃模糊与星芒阴影，改用 `Canvas` / `CanvasText` / `Highlight` 系统色与实/虚线边框。

---

## 7. Do's and Don'ts（工程红线与禁忌）

| 规则 | ✅ DO（必须这样做） | ❌ DON'T（严禁这样做） |
| --- | --- | --- |
| **色彩混合空间** | 始终使用 `color-mix(in oklab, var(--star-accent) 20%, transparent)` | **严禁** `color-mix(in oklch, ...)`（任意文件中出现 0 次） |
| **毛玻璃前缀顺序** | 始终将 `-webkit-backdrop-filter` 写在标准 `backdrop-filter` **之前** | 只写 `backdrop-filter` 或把 `-webkit-backdrop-filter` 放在后面 |
| **双路减少动效对等** | 同时在 `:root[data-star-motion="reduced"]` 与 `@media (prefers-reduced-motion: reduce)` 中对称缩减 `--star-duration-*` 并关闭装饰动画 | 只适配系统 `@media` 而漏掉应用内 `data-star-motion="reduced"`（或反之） |
| **React 19 `ref` 读取** | 在克隆/检查子元素时读取 `element.props.ref` | **严禁**读取已移除的 `element.ref` |
| **DOM 与 Tab 顺序** | 按真实交互逻辑排列 JSX 顺序，用响应式 `span` / `offset` 调整布局 | **严禁**对可交互项使用 CSS `order` 或 `grid-auto-flow: dense` |
| **零新增依赖与分包** | 仅使用现有 6 个运行时依赖；保持全部 JS 分包 **`< 250 kB`** | 为简单工具/布局引入重型第三方 UI/网格库或导致单个 chunk 超标 |
| **材质分层** | 内容主区设 `data-surface="plate"` 或 `"void"`，顶栏/浮层设 `"glass"` | 在多个嵌套子面板里层层叠加 `backdrop-filter: blur(...)` |
| **数字稳定性** | 为遥测值、计时器、表格数值添加 `.font-star-mono`（含 `tabular-nums`） | 使用比例字体渲染每秒跳动的监控读数 |
| **焦点可访问性** | 保留或增强 `:focus-visible` 2px `--star-accent` 焦点环 | 随意写 `focus:outline-none` 且无替代可见指示 |
| **无障碍语义** | 装饰性坐标线/星云层设置 `aria-hidden="true"`；状态变化辅以文本/图标 | 仅通过红绿颜色差异传达报错或 Diff 状态 |

---

## 8. Responsive Behavior（响应式行为与触控安全区）

### 8.1 AntD 6 断点 × M3 5 窗口尺寸等级映射

定义于 [`src/lib/star-breakpoints.ts`](src/lib/star-breakpoints.ts)，供 JS Hook（`useStarBreakpoint` / `useContainerBreakpoint`）与 CSS `@media` / `@container` 共享：

| AntD 断点（`StarBreakpoint`） | 阈值范围 | M3 窗口尺寸等级（`StarWindowClass`） | 栅格与脚手架行为 |
| --- | --- | --- | --- |
| `xs` | `< 576px` | `compact`（`< 600px`） | 默认 24 列全宽堆叠；单屏切换；底部安全区优先 |
| `sm` | `≥ 576px` | `compact`（`576–599px`）/ `medium`（`600–767px`） | 宽松手机横屏 / 小平板；卡片可升为 12 列双栏 |
| `md` | `≥ 768px` | `medium`（`768–839px`） | 平板竖屏；`ObservatoryScaffold` 仍维持抽屉折叠 |
| `lg` | `≥ 992px` | `expanded`（`840–1199px`） | 桌面/平板横屏；双栏展开，`24px` 分栏间距 |
| `xl` | `≥ 1200px` | `large`（`1200–1599px`） | 完整桌面观测台；默认 `StarContainer` 限宽 `1280px` |
| `xxl` | `≥ 1600px` | `xlarge`（`≥ 1600px`） | 宽屏/超宽屏；`2xl` 容器 `1440px`，看板可设 `full` |

> `resolveResponsiveValue({ xs: 24, md: 12 }, "xl", 24)` 会从当前断点向下回退查找，因此在 `lg`/`xl`/`xxl` 上均正确解析为 `12`。

### 8.2 `@container star-grid` vs `@media` 职责切分

| 查询方式 | 触发源 | 适用场景 |
| --- | --- | --- |
| `@media (min-width: ...)`（`queryMode="viewport"`，默认） | 浏览器视口宽度 | 页面骨架、`ObservatoryScaffold` 折叠/展开、导航轨切换 |
| `@container star-grid (inline-size >= ...)`（`queryMode="container"`） | 父级 `.star-grid-container` 宽度 | 可复用业务组件、侧边栏内嵌套卡片、可拖拽分栏（`OrbitalSplitter`）中的自适应列数 |

### 8.3 安全区、触控热区与零溢出底线

- **刘海屏 / Home Indicator 安全区**：
  - `index.html` 的 `<meta name="viewport">` 必须包含 `viewport-fit=cover`。
  - 使用 Token：`--star-safe-top` / `--star-safe-right` / `--star-safe-bottom` / `--star-safe-left`（均回退至 `0px`，桌面端零视觉差异）。
  - `html` 预设 `scroll-padding-top: calc(4rem + var(--star-safe-top))`，防止锚点跳转被固定顶栏遮挡。
  - `SelectionDock`、`SupernovaToast`、`AirlockDrawer` 已接入安全区退让。
- **粗指针触控热区（`pointer: coarse`）**：
  - 默认 `--star-target-size: 24px`；在 `@media (pointer: coarse)` 下自动提升至 **`44px`（44×44px 最小触控目标）**。
  - 小型图标按钮可附加 `.star-hit-target` 工具类，通过 `::after { inset: -8px; }` 在不改变视觉尺寸的前提下外扩可点击热区。
- **`390×844` 零水平溢出底线**：
  - `body` 设置 `overflow-x: clip`（保留 `position: sticky` 可用）。
  - 所有 Flex/Grid 子项容器默认带 `min-w-0`，严禁在 `390×844` 移动端视口出现 `> 0px` 的横向滚动条。

---

## 9. Agent Prompt Guide（AI Agent 提示词指南）

可将下方提示词直接复制至 **Cursor / Claude Code / Antigravity / Google Stitch**，帮助 AI 严格遵循 Star UI P9 规范生成代码：

### 9.1 通用系统提示词（English + Bilingual Context）

```markdown
You are building UI for **Star UI** (React 19 + Tailwind CSS v4, deep-space observatory precision instrument aesthetic).
Before writing any code, strictly follow `DESIGN.md` and read tokens from `src/styles/star-tokens.css`:

1. **4 Orthogonal Axes**: Respect `theme` (`deep-space` | `observatory` | `nebula` | `orbital`), `surface` (`void` | `glass` | `plate`), `motionLevel` (`standard` | `vivid` | `reduced`), and `density` (`compact` | `standard` | `relaxed`). Never hardcode theme hex colors—always use `--star-*` CSS variables.
2. **Surface Layering (Apple HIG)**: Content canvases and dense data tables use `data-surface="plate"` (or `"void"`); floating navigation bars, docks, and popovers use `data-surface="glass"`. Pair shadows with `--star-elevation-0..4` (includes dark-mode specular top hairline).
3. **Typography**: Display headings use `.font-star-display` + `text-wrap: balance`; body uses `--star-font-body` + `text-wrap: pretty`; telemetry numbers, timestamps, and counters use `.font-star-mono` (`tabular-nums`). Use the 8-step scale `--star-text-2xs`..`--star-text-display`.
4. **P9 Layout Primitives**: Prefer `ObservatoryScaffold` (`supporting-pane` | `list-detail` | `dashboard`), `StarGrid`/`StarRow`/`StarCol` (24-col, `mode="wide" | "narrow" | "condensed"`, optional `queryMode="container"` and `subgrid`), `StarBox`, `StarStack`, `StarInline`, and `StarContainer` over ad-hoc divs.
5. **Spacing, Radius & Controls**: Use `--star-space-0`..`--star-space-24`, concentric radii (`innerRadius = outerRadius - padding`, `--star-radius-none..full`), and density-aware control heights (`--star-control-h-sm/md/lg`).
6. **Hard Engineering Redlines**:
   - ONLY `color-mix(in oklab, ...)` — NEVER `in oklch`.
   - ALWAYS place `-webkit-backdrop-filter` BEFORE `backdrop-filter`.
   - Keep `[data-star-motion="reduced"]` and `@media (prefers-reduced-motion: reduce)` strictly symmetrical.
   - React 19: read `element.props.ref`, NEVER `element.ref`.
   - NEVER use CSS `order` or `grid-auto-flow: dense` on interactive items (preserve DOM/Tab order).
   - Zero new runtime dependencies; keep JS chunks `< 250 kB`.
   - Guarantee `0px` horizontal overflow at `390×844` (`min-w-0` on flex/grid children) and 44×44px touch targets under `pointer: coarse` (`.star-hit-target`).
```

### 9.2 场景化短指令模板

- **新建观测工作台页面**：
  > 请按 `DESIGN.md` 第 5、6 节实现一个深空遥测工作台：外层用 `ObservatoryScaffold pattern="supporting-pane"`，主画布 `contentSurface="plate"`，顶栏 `chromeSurface="glass"`；主区使用 `StarGrid mode="narrow" queryMode="container"` 与 `StarCol span={{ xs: 24, md: 12, xl: 8 }} subgrid="rows"`；所有数值启用 `.font-star-mono`；不得新增依赖。
- **新建紧凑数据表格区块**：
  > 请按 `DESIGN.md` 第 4.1 与 5.2 节创建一个局部 `data-density="compact"` 的参数面板：外层 `StarBox p="4" radius="lg" elevation={1}`，内部嵌套控件遵循同心圆角公式（`innerRadius = outerRadius - padding`），表格单元格使用 `--star-cell-py` / `--star-cell-px`，在 `390×844` 下保持 0px 横向溢出。
- **新建或审查自定义组件**：
  > 请依据 `DESIGN.md` 第 2、7、8 节审查该组件：检查是否存在 `color-mix(in oklch, ...)`、`-webkit-backdrop-filter` 顺序错误、React 19 `element.ref`、双路 `reduced-motion` 不对称、`order`/`grid-auto-flow: dense` 破坏 Tab 顺序，以及触控热区/安全区缺失。
