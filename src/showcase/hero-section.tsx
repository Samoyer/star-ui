import { ArrowDownRight, ArrowRight } from "lucide-react";
import { Starfield } from "@/components/star-ui/starfield";
import { MeteorShower } from "@/components/star-ui/meteor-shower";
import { StarButton } from "@/components/star-ui/star-button";
import { COMPONENT_REGISTRY } from "./registry";

const CATALOGUE_META = [
  { label: "组件", value: String(COMPONENT_REGISTRY.length) },
  { label: "星域主题", value: "4" },
  { label: "渲染", value: "WebGL2 · Canvas · SVG" },
  { label: "参考坐标", value: "RA 18h 36m · Dec +38° 47′" },
];

export function HeroSection() {
  return (
    <section
      id="top"
      className="relative isolate flex min-h-[92dvh] flex-col overflow-hidden"
    >
      {/* Living night sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <Starfield density={1} parallaxStrength={14} showMilkyWay drift interactive />
        <MeteorShower
          className="absolute inset-0"
          frequency="low"
          angle={28}
          speed={0.9}
          bolideChance={0.15}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 85% 65% at 28% 72%, transparent 0%, color-mix(in oklab, var(--star-bg) 50%, transparent) 70%, var(--star-bg) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-40"
          style={{
            background: "linear-gradient(to bottom, transparent 0%, var(--star-bg) 100%)",
          }}
        />
      </div>

      {/* Left-aligned editorial catalogue header */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-4 pt-36 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="max-w-5xl">
          <p className="font-star-mono flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[var(--star-text-faint)]">
            <span>Star UI</span>
            <span aria-hidden="true" className="h-px w-10 bg-[var(--star-hairline-strong)]" />
            <span>星表 · 第三卷</span>
          </p>

          <h1 className="font-star-display mt-8 text-[clamp(2.125rem,6.2vw,5.75rem)] leading-[1.04] font-normal tracking-[-0.02em] text-[var(--star-text)]">
            为界面，
            <br />
            <span className="text-[var(--star-text-muted)]">留一片真实的夜空。</span>
          </h1>

          <p className="mt-8 max-w-[36rem] text-[17px] leading-[1.75] text-[var(--star-text-muted)]">
            {`${COMPONENT_REGISTRY.length} 个可直接复制的 React 组件，从史瓦西黑洞、日全食到星历排程。四套星域，三档动效，并始终尊重系统的减弱动效偏好。`}
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <StarButton
              variant="nebula"
              size="lg"
              rightIcon={<ArrowDownRight className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                document.getElementById("scenes")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              浏览标本
            </StarButton>

            <a
              href="#playground"
              className="group inline-flex items-center gap-2 text-[15px] text-[var(--star-text-muted)] transition-colors hover:text-[var(--star-text)]"
            >
              <span>打开组件展台</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        <dl className="mt-20 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--star-hairline)] pt-5 sm:grid-cols-4">
          {CATALOGUE_META.map((item, idx) => (
            <div key={item.label} className={idx === 3 ? "col-span-2 sm:col-span-1" : undefined}>
              <dt className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
                {item.label}
              </dt>
              <dd className="font-star-mono mt-1.5 text-[13px] text-[var(--star-text)]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
