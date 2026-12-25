import { useEffect, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  STAR_DENSITIES,
  STAR_SURFACES,
  STAR_THEMES,
  useStarDensity,
  useStarMotion,
  useStarSurface,
  useStarTheme,
  type StarMotionLevel,
  type StarSurfaceStyle,
} from "@/components/star-ui/star-provider";

const SURFACE_SHORT_LABELS: Record<StarSurfaceStyle, string> = {
  void: "无界",
  glass: "玻璃",
  plate: "实底",
};

const MOTION_OPTIONS: Array<{ id: StarMotionLevel; label: string }> = [
  { id: "standard", label: "标准" },
  { id: "vivid", label: "澎湃" },
  { id: "reduced", label: "静态" },
];

const NAV_LINKS = [
  { index: "01", href: "#scenes", label: "标本" },
  { index: "02", href: "#playground", label: "展台" },
  { index: "03", href: "#quickstart", label: "接入" },
];

export interface ShowcaseHeaderProps {
  onOpenCommand?: () => void;
}

export function ShowcaseHeader({ onOpenCommand }: ShowcaseHeaderProps) {
  const { theme, setTheme } = useStarTheme();
  const { surface, setSurface } = useStarSurface();
  const { density, setDensity } = useStarDensity();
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
          ? "border-b border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_80%,transparent)] backdrop-blur-md"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Wordmark */}
        <a
          href="#top"
          className="inline-flex shrink-0 items-center gap-2 text-[var(--star-text)]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 fill-current text-[var(--star-text)]"
          >
            <path d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z" />
          </svg>
          <span className="font-star-display text-[20px] font-normal tracking-tight">
            Star UI
          </span>
          <span className="font-star-mono text-[11px] text-[var(--star-text-faint)]">v3</span>
        </a>

        {/* Desktop nav */}
        <nav aria-label="主导航" className="hidden items-center gap-5 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[13px] whitespace-nowrap text-[var(--star-text-muted)] transition-colors duration-150 hover:text-[var(--star-text)]"
            >
              <span className="font-star-mono mr-1.5 text-[11px] text-[var(--star-text-faint)]">
                {link.index}
              </span>
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop theme + motion + surface + command controls */}
        <div className="hidden items-center gap-2 md:flex">
          {onOpenCommand ? (
            <button
              type="button"
              onClick={onOpenCommand}
              aria-label="打开命令面板"
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)] px-2.5 text-[12px] text-[var(--star-text-muted)] transition-colors duration-150 hover:text-[var(--star-text)]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>搜索</span>
              <kbd className="font-star-mono text-[11px] text-[var(--star-text-faint)]">⌘K</kbd>
            </button>
          ) : null}

          {/* Four solid theme swatch dots */}
          <div
            role="radiogroup"
            aria-label="星域主题"
            className="inline-flex items-center gap-1.5 px-1"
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
                  className="grid h-6 w-6 cursor-pointer place-items-center rounded-full"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-2.5 w-2.5 rounded-full transition-opacity duration-150",
                      active
                        ? "outline outline-1 outline-offset-[3px] outline-[var(--star-text)]"
                        : "opacity-75 hover:opacity-100",
                    )}
                    style={{ backgroundColor: item.swatch }}
                  />
                </button>
              );
            })}
          </div>

          {/* Three-level motion toggle (doubles as WCAG 2.2.2 motion pause) */}
          <div
            role="radiogroup"
            aria-label="动效强度"
            className="inline-flex items-center gap-0.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] p-0.5"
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
                    "cursor-pointer rounded-[4px] px-2 py-0.5 text-[12px] whitespace-nowrap transition-[background-color,color] duration-150",
                    active
                      ? "bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] text-[var(--star-text)]"
                      : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Three-mode surface material toggle */}
          <div
            role="radiogroup"
            aria-label="表面材质"
            className="inline-flex items-center gap-0.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] p-0.5"
          >
            {STAR_SURFACES.map((item) => {
              const active = surface === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={`${item.zhName} (${item.name})`}
                  aria-label={`${item.zhName} 材质`}
                  onClick={() => setSurface(item.id)}
                  className={cn(
                    "cursor-pointer rounded-[4px] px-2 py-0.5 text-[12px] whitespace-nowrap transition-[background-color,color] duration-150",
                    active
                      ? "bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] text-[var(--star-text)]"
                      : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                  )}
                >
                  {SURFACE_SHORT_LABELS[item.id]}
                </button>
              );
            })}
          </div>

          {/* Three-level UI density toggle (xl+ only to keep md/lg uncrowded) */}
          <div
            role="radiogroup"
            aria-label="界面密度"
            className="hidden items-center gap-0.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] p-0.5 xl:inline-flex"
          >
            {STAR_DENSITIES.map((item) => {
              const active = density === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={`${item.zhName} (${item.name})`}
                  aria-label={`${item.zhName} 密度`}
                  onClick={() => setDensity(item.id)}
                  className={cn(
                    "cursor-pointer rounded-[4px] px-2 py-0.5 text-[12px] whitespace-nowrap transition-[background-color,color] duration-150",
                    active
                      ? "bg-[color-mix(in_oklab,var(--star-text)_10%,transparent)] text-[var(--star-text)]"
                      : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                  )}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          {onOpenCommand ? (
            <button
              type="button"
              aria-label="打开命令面板"
              onClick={onOpenCommand}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)] text-[var(--star-text)]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            aria-label={menuOpen ? "收起菜单" : "展开菜单"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)] text-[var(--star-text)]"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen ? (
        <div className="border-t border-[var(--star-hairline)] bg-[var(--star-bg-elevated)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3 pb-4" aria-label="移动端导航">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="text-sm text-[var(--star-text)]"
              >
                <span className="font-star-mono mr-2 text-[11px] text-[var(--star-text-faint)]">
                  {link.index}
                </span>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="space-y-4 border-t border-[var(--star-hairline)] pt-4">
            <div className="space-y-2">
              <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
                星域主题
              </p>
              <div role="radiogroup" aria-label="星域主题" className="grid grid-cols-2 gap-2">
                {STAR_THEMES.map((item) => {
                  const active = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`${item.zhName} 主题`}
                      onClick={() => setTheme(item.id)}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-[var(--star-radius-control)] border px-3 py-2 text-[13px]",
                        active
                          ? "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] text-[var(--star-text)]"
                          : "border-[var(--star-hairline)] text-[var(--star-text-muted)]",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.swatch }}
                      />
                      <span>{item.zhName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
                动效强度
              </p>
              <div role="radiogroup" aria-label="动效强度" className="grid grid-cols-3 gap-2">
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
                        "inline-flex cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border px-2 py-2 text-[13px]",
                        active
                          ? "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] text-[var(--star-text)]"
                          : "border-[var(--star-hairline)] text-[var(--star-text-muted)]",
                      )}
                    >
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
                表面材质
              </p>
              <div role="radiogroup" aria-label="表面材质" className="grid grid-cols-3 gap-2">
                {STAR_SURFACES.map((item) => {
                  const active = surface === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`${item.zhName} 材质`}
                      onClick={() => setSurface(item.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border px-2 py-2 text-[13px] whitespace-nowrap",
                        active
                          ? "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] text-[var(--star-text)]"
                          : "border-[var(--star-hairline)] text-[var(--star-text-muted)]",
                      )}
                    >
                      <span>{SURFACE_SHORT_LABELS[item.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-star-mono text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
                界面密度
              </p>
              <div role="radiogroup" aria-label="界面密度" className="grid grid-cols-3 gap-2">
                {STAR_DENSITIES.map((item) => {
                  const active = density === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`${item.zhName} 密度`}
                      onClick={() => setDensity(item.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border px-2 py-2 text-[13px] whitespace-nowrap",
                        active
                          ? "border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-text)_8%,transparent)] text-[var(--star-text)]"
                          : "border-[var(--star-hairline)] text-[var(--star-text-muted)]",
                      )}
                    >
                      <span>{item.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
