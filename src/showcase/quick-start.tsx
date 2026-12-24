import { useState } from "react";
import { Check, Copy } from "lucide-react";

const INSTALL_CMD = "pnpm add motion lucide-react clsx tailwind-merge";

const PROVIDER_SNIPPET = `import "./styles/star-tokens.css";
import { StarProvider } from "@/components/star-ui/star-provider";
import { StarCursor } from "@/components/star-ui/star-cursor";

export function App() {
  return (
    <StarProvider defaultTheme="deep-space" defaultMotionLevel="standard">
      <StarCursor />
      {/* 你的应用界面 */}
    </StarProvider>
  );
}`;

export function QuickStartSection() {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="quickstart"
      className="mx-auto max-w-7xl px-4 pt-20 pb-24 sm:px-6 lg:px-8 lg:pt-24"
    >
      <div className="mb-12 max-w-2xl">
        <h2 className="font-star-display text-3xl font-semibold tracking-tight text-[var(--star-text)] sm:text-4xl">
          三步接入你的 React 项目
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[var(--star-text-muted)]">
          无需安装庞大的组件库黑盒包，只保留轻量依赖，按需复制单个组件文件即可定制。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        <div className="space-y-3 border-t border-[var(--star-border-strong)] pt-5">
          <h3 className="text-base font-semibold text-[var(--star-text)]">安装轻量依赖</h3>
          <p className="text-sm leading-relaxed text-[var(--star-text-muted)]">
            整套组件仅依赖动效库、图标与样式合并工具。
          </p>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--star-border)] bg-[var(--star-surface)] px-3 py-2.5">
            <code className="font-star-mono truncate text-[13px] text-[var(--star-text)]">
              {INSTALL_CMD}
            </code>
            <button
              type="button"
              aria-label="复制安装命令"
              onClick={copyCommand}
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--star-border)] bg-[var(--star-bg-elevated)] text-[var(--star-text-muted)] transition-colors hover:text-[var(--star-text)]"
            >
              {copiedCmd ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--star-border-strong)] pt-5">
          <h3 className="text-base font-semibold text-[var(--star-text)]">引入四星域令牌</h3>
          <p className="text-sm leading-relaxed text-[var(--star-text-muted)]">
            复制 <code className="font-star-mono text-[var(--star-text)]">src/styles/star-tokens.css</code>{" "}
            与 <code className="font-star-mono text-[var(--star-text)]">src/lib/cn.ts</code>，立即获得四套主题变量与无障碍过渡规则。
          </p>
        </div>

        <div className="space-y-3 border-t border-[var(--star-border-strong)] pt-5">
          <h3 className="text-base font-semibold text-[var(--star-text)]">包裹 StarProvider</h3>
          <p className="text-sm leading-relaxed text-[var(--star-text-muted)]">
            在应用根节点接入主题与三档动效上下文，再从上方展台复制任意组件源码使用。
          </p>
        </div>
      </div>

      <div className="mt-10 overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_90%,black_10%)]">
        <pre className="font-star-mono overflow-x-auto p-5 text-[13px] leading-relaxed text-[#dbe4ff]">
          <code>{PROVIDER_SNIPPET}</code>
        </pre>
      </div>

      <footer className="mt-16 flex flex-col items-start justify-between gap-3 border-t border-[var(--star-border)] pt-8 text-[13px] text-[var(--star-text-muted)] sm:flex-row sm:items-center">
        <p>Star UI · 星域动效组件库（React + TypeScript + Tailwind v4 + Motion）</p>
        <p className="font-star-mono">Deep Space · Observatory · Nebula · Orbital</p>
      </footer>
    </section>
  );
}
