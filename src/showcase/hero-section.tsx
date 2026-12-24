import { useState } from "react";
import { ArrowDownRight, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import {
  STAR_THEMES,
  useStarMotion,
  useStarTheme,
  type StarMotionLevel,
} from "@/components/star-ui/star-provider";
import { Starfield } from "@/components/star-ui/starfield";
import { MeteorShower } from "@/components/star-ui/meteor-shower";
import { NebulaBackdrop } from "@/components/star-ui/nebula-backdrop";
import { StarButton } from "@/components/star-ui/star-button";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";

export function HeroSection() {
  const { theme, setTheme } = useStarTheme();
  const { motionLevel, setMotionLevel } = useStarMotion();
  const [meteorsOn, setMeteorsOn] = useState(true);
  const currentMeta = STAR_THEMES.find((t) => t.id === theme) ?? STAR_THEMES[0];

  const motionItems: Array<{ id: StarMotionLevel; label: string }> = [
    { id: "standard", label: "Standard" },
    { id: "vivid", label: "Vivid" },
    { id: "reduced", label: "Reduced" },
  ];

  return (
    <section
      id="top"
      className="relative flex min-h-[96dvh] w-full flex-col justify-between overflow-hidden pt-28 pb-12 sm:pt-36 sm:pb-16"
    >
      {/* Full-bleed living cosmic stage to y=0 */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <NebulaBackdrop variant="aurora" intensity="balanced" />
        <Starfield density={1.15} parallaxStrength={22} interactive />
        {meteorsOn ? (
          <MeteorShower className="absolute inset-0" frequency="normal" angle={30} speed={1} />
        ) : null}
        {/* Subtle bottom fade into page canvas */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-32"
          style={{
            background: "linear-gradient(to bottom, transparent 0%, var(--star-bg) 100%)",
          }}
        />
      </div>

      {/* Centered monumental headline */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 text-center sm:px-6">
        <motion.h1
          initial={{ opacity: 0.92, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="font-star-display max-w-6xl text-[clamp(2.4rem,5.4vw,5.25rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-[var(--star-text)]"
          style={{
            textShadow: "0 0 42px color-mix(in oklab, var(--star-accent) 32%, transparent)",
          }}
        >
          把整片星空写进界面交互里
        </motion.h1>

        <motion.p
          initial={{ opacity: 0.92, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 max-w-xl text-base leading-relaxed text-[var(--star-text-muted)] sm:text-lg"
        >
          四套深空星域主题、分层渲染动效与 17 个单文件可复制 React 组件。
        </motion.p>

        <motion.div
          initial={{ opacity: 0.95, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="mt-9"
        >
          <StarButton
            variant="nebula"
            size="lg"
            rightIcon={<ArrowDownRight className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              document.getElementById("playground")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            进入组件展台
          </StarButton>
        </motion.div>
      </div>

      {/* Wide interactive theme console embedded above the fold */}
      <div className="relative z-10 mx-auto mt-14 w-full max-w-6xl px-4 sm:px-6">
        <div
          className="rounded-[calc(var(--star-radius)+4px)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-surface)_78%,transparent)] p-4 backdrop-blur-xl sm:p-5"
          style={{
            boxShadow:
              "0 20px 64px -28px rgba(0, 0, 0, 0.85), inset 0 1px 0 color-mix(in oklab, var(--star-spark) 22%, transparent)",
          }}
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            {/* Theme switcher */}
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-sm font-medium text-[var(--star-text)]">
                  当前星域：{currentMeta.zhName}
                </span>
                <span className="text-[13px] text-[var(--star-text-muted)]">
                  {currentMeta.description}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="切换星域风格"
                className="flex flex-wrap items-center gap-2"
              >
                {STAR_THEMES.map((item) => {
                  const active = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setTheme(item.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-[border-color,background-color,color,box-shadow] duration-200",
                        active
                          ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_20%,var(--star-surface-elevated))] text-[var(--star-text)] shadow-[0_0_20px_-8px_var(--star-accent)]"
                          : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          background: `linear-gradient(135deg, ${item.swatch}, ${item.accent2})`,
                        }}
                      />
                      <span>{item.zhName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live controls */}
            <div className="flex shrink-0 flex-wrap items-center gap-3.5 border-t border-[var(--star-border)] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
              <div
                role="radiogroup"
                aria-label="动效档位"
                className="inline-flex items-center rounded-full border border-[var(--star-border)] bg-[var(--star-bg-elevated)] p-0.5"
              >
                {motionItems.map((m) => {
                  const active = motionLevel === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setMotionLevel(m.id)}
                      className={cn(
                        "cursor-pointer rounded-full px-3 py-1 text-[13px] font-medium transition-colors duration-150",
                        active
                          ? "bg-[color-mix(in_oklab,var(--star-accent)_24%,var(--star-surface-elevated))] text-[var(--star-text)]"
                          : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                      )}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <EclipseSwitch
                checked={meteorsOn}
                onChange={setMeteorsOn}
                label="流星雨"
              />

              <StarButton
                variant="orbit"
                size="sm"
                leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                星尘试玩
              </StarButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
