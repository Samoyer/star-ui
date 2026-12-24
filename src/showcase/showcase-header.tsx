import { useEffect, useState } from "react";
import { Menu, Pause, Play, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  STAR_THEMES,
  useStarMotion,
  useStarTheme,
  type StarMotionLevel,
} from "@/components/star-ui/star-provider";

const MOTION_OPTIONS: Array<{ id: StarMotionLevel; label: string; icon: React.ReactNode }> = [
  { id: "standard", label: "标准", icon: <Play className="h-3 w-3" aria-hidden="true" /> },
  { id: "vivid", label: "澎湃", icon: <Sparkles className="h-3 w-3" aria-hidden="true" /> },
  { id: "reduced", label: "静态", icon: <Pause className="h-3 w-3" aria-hidden="true" /> },
];

const NAV_LINKS = [
  { href: "#scenes", label: "场景组合" },
  { href: "#playground", label: "组件展台" },
  { href: "#quickstart", label: "快速接入" },
];

export function ShowcaseHeader() {
  const { theme, setTheme } = useStarTheme();
  const { motionLevel, setMotionLevel } = useStarMotion();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-250 ease-[var(--star-ease)]",
        scrolled || menuOpen
          ? "border-b border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_84%,transparent)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Wordmark */}
        <a
          href="#top"
          className="inline-flex shrink-0 items-center gap-2.5 text-[var(--star-text)]"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface))] text-[var(--star-spark)]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
              <path d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z" />
            </svg>
          </span>
          <span className="font-star-display text-xl font-semibold tracking-tight">
            Star UI
          </span>
        </a>

        {/* Desktop nav */}
        <nav aria-label="主导航" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium whitespace-nowrap text-[var(--star-text-muted)] transition-colors duration-150 hover:text-[var(--star-text)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop theme + motion controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          {/* Four theme swatches */}
          <div
            role="radiogroup"
            aria-label="星域主题"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] p-1 backdrop-blur-md"
          >
            {STAR_THEMES.map((item) => {
              const active = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={`${item.zhName} (${item.name})`}
                  aria-label={`${item.zhName} 主题`}
                  onClick={() => setTheme(item.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-medium transition-[background-color,color] duration-150",
                    active
                      ? "bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-surface-elevated))] text-[var(--star-text)]"
                      : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${item.swatch}, ${item.accent2})`,
                      boxShadow: active ? `0 0 8px ${item.swatch}` : "none",
                    }}
                  />
                  <span className="hidden 2xl:inline">{item.zhName}</span>
                </button>
              );
            })}
          </div>

          {/* Three-level motion toggle (doubles as WCAG 2.2.2 motion pause) */}
          <div
            role="radiogroup"
            aria-label="动效强度"
            className="inline-flex items-center gap-0.5 rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] p-1 backdrop-blur-md"
          >
            {MOTION_OPTIONS.map((opt) => {
              const active = motionLevel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMotionLevel(opt.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-medium whitespace-nowrap transition-[background-color,color] duration-150",
                    active
                      ? "bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-surface-elevated))] text-[var(--star-text)]"
                      : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                  )}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label={menuOpen ? "收起菜单" : "展开菜单"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text)] md:hidden"
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen ? (
        <div className="border-t border-[var(--star-border)] bg-[var(--star-bg-elevated)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2.5 pb-4" aria-label="移动端导航">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-[var(--star-text)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="space-y-3 border-t border-[var(--star-border)] pt-4">
            <div className="space-y-1.5">
              <p className="text-[13px] text-[var(--star-text-muted)]">星域主题</p>
              <div className="grid grid-cols-2 gap-2">
                {STAR_THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-medium",
                      theme === item.id
                        ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface))] text-[var(--star-text)]"
                        : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${item.swatch}, ${item.accent2})`,
                      }}
                    />
                    <span>{item.zhName}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[13px] text-[var(--star-text-muted)]">动效强度</p>
              <div className="grid grid-cols-3 gap-2">
                {MOTION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMotionLevel(opt.id)}
                    className={cn(
                      "inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[13px] font-medium",
                      motionLevel === opt.id
                        ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface))] text-[var(--star-text)]"
                        : "border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
                    )}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
