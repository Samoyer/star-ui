import { StarChartCode } from "@/components/star-ui/star-chart-code";
import { SectionHeading } from "./section-heading";

const INSTALL_CMD = "pnpm add motion lucide-react clsx tailwind-merge";

const PROVIDER_SNIPPET = `import "./styles/star-tokens.css";
import { StarProvider } from "@/components/star-ui/star-provider";
import { StarCursor } from "@/components/star-ui/star-cursor";

export function App() {
  return (
    <StarProvider
      defaultTheme="deep-space"
      defaultMotionLevel="standard"
      defaultSurface="glass"
      defaultDensity="standard"
    >
      <StarCursor />
      {/* 你的应用界面 */}
    </StarProvider>
  );
}`;

export function QuickStartSection() {
  return (
    <section
      id="quickstart"
      className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32"
    >
      <SectionHeading
        index="03"
        eyebrow="Install"
        title="三步接入"
        description="没有黑盒依赖包。复制令牌、包裹 Provider，再按需复制单个组件文件。"
      />

      <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3">
        <div className="min-w-0 space-y-3 border-t border-[var(--star-hairline)] pt-5">
          <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
            STEP 01
          </p>
          <h3 className="font-star-display mt-3 text-xl font-normal text-[var(--star-text)]">
            安装轻量依赖
          </h3>
          <p className="text-[14px] leading-relaxed text-[var(--star-text-muted)]">
            整套组件仅依赖动效库、图标与样式合并工具。
          </p>
          <StarChartCode
            variant="terminal"
            language="sh"
            fileName="install"
            code={INSTALL_CMD}
            maxHeight="none"
            wrap
          />
        </div>

        <div className="space-y-3 border-t border-[var(--star-hairline)] pt-5">
          <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
            STEP 02
          </p>
          <h3 className="font-star-display mt-3 text-xl font-normal text-[var(--star-text)]">
            引入四星域令牌
          </h3>
          <p className="text-[14px] leading-relaxed text-[var(--star-text-muted)]">
            复制{" "}
            <code className="font-star-mono text-[13px] text-[var(--star-text)]">
              src/styles/star-tokens.css
            </code>{" "}
            与{" "}
            <code className="font-star-mono text-[13px] text-[var(--star-text)]">
              src/lib/cn.ts
            </code>
            ，立即获得四套主题变量与无障碍过渡规则。
          </p>
        </div>

        <div className="space-y-3 border-t border-[var(--star-hairline)] pt-5">
          <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
            STEP 03
          </p>
          <h3 className="font-star-display mt-3 text-xl font-normal text-[var(--star-text)]">
            包裹 StarProvider
          </h3>
          <p className="text-[14px] leading-relaxed text-[var(--star-text-muted)]">
            在应用根节点接入主题与三档动效上下文，再从上方展台复制任意组件源码使用。
          </p>
        </div>
      </div>

      <div className="mt-10">
        <StarChartCode
          variant="code"
          language="tsx"
          fileName="src/App.tsx"
          code={PROVIDER_SNIPPET}
        />
      </div>

      <footer className="mt-24 flex flex-col gap-6 border-t border-[var(--star-hairline)] pt-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-star-display text-2xl font-normal text-[var(--star-text)]">Star UI</p>
          <p className="text-[13px] text-[var(--star-text-muted)]">为界面，留一片真实的夜空。</p>
        </div>
        <div className="font-star-mono space-y-1 text-[11px] uppercase tracking-[0.12em] text-[var(--star-text-faint)] sm:text-right">
          <p>Deep Space · Observatory · Nebula · Orbital</p>
          <p>React 19 · Tailwind v4 · Motion · 2026</p>
        </div>
      </footer>
    </section>
  );
}
