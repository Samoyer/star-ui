# Star UI · 星域动效组件库

为现代 Web 界面打造的深空与天文美学 React 组件库。从史瓦西黑洞透镜、洛希瓣双星物质流、日全食钻石环，到星历排程、脉冲星波形与「星图暗房」图像节点工作流，129 个组件模块共享同一套星域设计令牌与无障碍动效体系。

## 核心特性

- **129 个组件模块（126 项交互展台标本）**：覆盖环境星场、基础交互、表单控件、浮层反馈、数据导航、AI 星核、动效排版、星空招牌、24 栏响应式布局与图像节点工作流。
- **四维全局设计轴**：
  - **4 套星域主题（`theme`）**：`deep-space`（深空星尘）、`observatory`（天文星图）、`nebula`（璀璨极光）、`orbital`（轨道仪表）
  - **3 种表面材质（`surface`）**：`void`（无界星图）、`glass`（星穹玻璃）、`plate`（观测实底）
  - **3 档界面密度（`density`）**：`compact`、`standard`、`relaxed`
  - **3 档动效等级（`motionLevel`）**：`standard`、`vivid`、`reduced`（原生联动系统 `prefers-reduced-motion` 与高对比度 `forced-colors`）
- **多渲染管线协同**：WebGL2 片元着色器、Canvas 2D 粒子场、SVG 精密轨道几何、原生 Top-Layer（`<dialog>` / Popover API）与 Motion 物理弹簧。
- **零额外运行时臃肿**：基于 React 19 + TypeScript (strict) + Tailwind CSS v4 + Motion + Lucide Icons。

## 快速开始

```bash
pnpm install
pnpm dev
```

常用脚本：

```bash
pnpm typecheck   # TypeScript 严格类型检查
pnpm test        # Vitest + Testing Library 单元测试
pnpm build       # Vite 生产构建与按需分块检查
```

## 设计系统规范

完整的色彩令牌（`oklab` 混色）、排版比例尺、同心圆角、24 栏容器查询栅格与组件目录请参阅 [DESIGN.md](./DESIGN.md)。
