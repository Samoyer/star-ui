import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";
import {
  CATEGORY_LABELS,
  COMPONENT_REGISTRY,
  type ComponentCategory,
  type RegistryEntry,
} from "./registry";
import { CodeViewer } from "./code-viewer";
import { SectionHeading } from "./section-heading";
import { RegistrationMarks } from "./plate";

const CATEGORY_ORDER: ComponentCategory[] = [
  "ambient",
  "core",
  "forms",
  "overlays",
  "data",
  "ai",
  "motion",
  "signature",
];

function buildDefaultProps(entry: RegistryEntry): Record<string, string | boolean | number> {
  const values: Record<string, string | boolean | number> = {};
  for (const ctrl of entry.controls) {
    values[ctrl.key] = ctrl.defaultValue;
  }
  return values;
}

function padNum(n: number) {
  return String(n).padStart(2, "0");
}

export interface ComponentPlaygroundJumpRequest {
  id: string;
  nonce: number;
}

export interface ComponentPlaygroundProps {
  jumpRequest?: ComponentPlaygroundJumpRequest | null;
}

export function ComponentPlayground({ jumpRequest }: ComponentPlaygroundProps = {}) {
  const [category, setCategory] = useState<"all" | ComponentCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("star-button");
  const [propsMap, setPropsMap] = useState<Record<string, Record<string, string | boolean | number>>>({});

  useEffect(() => {
    if (!jumpRequest) return;
    const target = COMPONENT_REGISTRY.find((item) => item.id === jumpRequest.id);
    if (!target) return;
    setCategory((prev) => (prev === "all" || prev === target.category ? prev : target.category));
    setSelectedId(target.id);
  }, [jumpRequest]);

  const indexMap = useMemo(() => {
    const map = new Map<string, number>();
    COMPONENT_REGISTRY.forEach((item, idx) => map.set(item.id, idx + 1));
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COMPONENT_REGISTRY.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.zhName.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  const grouped = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => ({
      cat,
      items: filtered.filter((item) => item.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  const activeEntry =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? COMPONENT_REGISTRY[0];
  const activeNum = padNum(indexMap.get(activeEntry.id) ?? 1);
  const activeProps = propsMap[activeEntry.id] ?? buildDefaultProps(activeEntry);

  const updateProp = (key: string, value: string | boolean | number) => {
    setPropsMap((prev) => ({
      ...prev,
      [activeEntry.id]: {
        ...(prev[activeEntry.id] ?? buildDefaultProps(activeEntry)),
        [key]: value,
      },
    }));
  };

  return (
    <section
      id="playground"
      className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32"
    >
      <SectionHeading
        index="02"
        eyebrow="Playground"
        title="组件展台"
        description={`全部 ${COMPONENT_REGISTRY.length} 件组件。调节参数即时预览，源码按需加载、未经改写，复制即可使用。`}
      />

      <div className="mt-12 flex items-end justify-between gap-4 border-b border-[var(--star-hairline)]">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <OrbitTabs
            variant="underline"
            ariaLabel="筛选组件分类"
            value={category}
            onChange={(id) => {
              const nextCat = id as "all" | ComponentCategory;
              setCategory(nextCat);
              const nextList =
                nextCat === "all"
                  ? COMPONENT_REGISTRY
                  : COMPONENT_REGISTRY.filter((item) => item.category === nextCat);
              if (!nextList.some((item) => item.id === selectedId) && nextList[0]) {
                setSelectedId(nextList[0].id);
              }
            }}
            items={(["all", ...CATEGORY_ORDER] as const).map((cat) => ({
              id: cat,
              label: CATEGORY_LABELS[cat],
            }))}
          />
        </div>
        <span className="font-star-mono shrink-0 pb-3 pl-4 text-[12px] text-[var(--star-text-faint)]">
          {filtered.length} / {COMPONENT_REGISTRY.length}
        </span>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Component index sidebar (horizontal strip on mobile) */}
        <aside
          aria-label="组件列表"
          className="flex flex-col gap-3 lg:col-span-3 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:pb-4"
        >
          <search className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--star-text-faint)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="检索组件..."
              aria-label="检索组件"
              className="h-9 w-full rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] pr-3 pl-9 text-[13px] text-[var(--star-text)] placeholder:text-[var(--star-text-faint)] transition-colors focus:border-[var(--star-accent)] focus:bg-[var(--star-surface-elevated)] focus:outline-none"
            />
          </search>

          <div className="flex gap-1 overflow-x-auto pb-2 max-lg:[scrollbar-width:none] max-lg:[&::-webkit-scrollbar]:hidden lg:block lg:pb-0">
            {grouped.length === 0 ? (
              <p className="py-4 pl-2 text-[13px] text-[var(--star-text-faint)]">
                未找到匹配「{searchQuery}」的组件
              </p>
            ) : (
              grouped.map((group) => (
                <div key={group.cat} className="contents lg:block">
                  <p className="font-star-mono mt-5 mb-1 hidden pl-4 text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)] first:mt-0 lg:block">
                    {CATEGORY_LABELS[group.cat]} · {group.items.length}
                  </p>
                  {group.items.map((item) => {
                    const isSelected = item.id === activeEntry.id;
                    const num = padNum(indexMap.get(item.id) ?? 1);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        aria-current={isSelected ? "true" : undefined}
                        className={cn(
                          "relative flex shrink-0 cursor-pointer items-baseline gap-2.5 overflow-hidden py-2 pr-3 pl-4 text-left transition-colors duration-150 lg:w-full lg:pr-2 lg:pl-3",
                          isSelected
                            ? "text-[var(--star-text)]"
                            : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                        )}
                      >
                        {isSelected ? (
                          <span
                            aria-hidden="true"
                            className="absolute top-2 bottom-2 left-0 w-px bg-[var(--star-accent)]"
                          />
                        ) : null}
                        <span className="font-star-mono shrink-0 text-[11px] text-[var(--star-text-faint)] tabular-nums">
                          {num}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span
                            title={item.name}
                            className="font-star-mono text-[12.5px] whitespace-nowrap lg:truncate"
                          >
                            {item.name}
                          </span>
                          <span className="text-[12px] whitespace-nowrap text-[var(--star-text-faint)] lg:truncate">
                            {item.zhName}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main stage + props inspector + source code */}
        <div className="flex flex-col gap-5 lg:col-span-9">
          <div className="overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[var(--star-plate)]">
            {/* Component header */}
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--star-hairline)] px-6 py-5">
              <div className="space-y-1.5">
                <h3 className="font-star-display text-3xl font-normal text-[var(--star-text)]">
                  {activeEntry.name}
                  <span className="ml-3 text-[16px] font-normal text-[var(--star-text-muted)]">
                    {activeEntry.zhName}
                  </span>
                </h3>
                <p className="text-[14px] text-[var(--star-text-muted)]">{activeEntry.description}</p>
              </div>
              <span className="font-star-mono shrink-0 text-[11px] uppercase tracking-[0.14em] text-[var(--star-text-faint)]">
                FIG. {activeNum} · {CATEGORY_LABELS[activeEntry.category]}
              </span>
            </div>

            {/* Live stage + controls */}
            <div className="grid grid-cols-1 xl:grid-cols-12">
              <div className="relative flex min-h-[280px] items-center justify-center p-6 sm:p-10 xl:col-span-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.22]"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--star-border-strong) 70%, transparent) 1px, transparent 0)",
                    backgroundSize: "24px 24px",
                  }}
                />
                <RegistrationMarks />
                <div className="relative z-10 flex w-full items-center justify-center">
                  {activeEntry.renderPreview(activeProps)}
                </div>
              </div>

              {/* Props inspector */}
              <div className="border-t border-[var(--star-hairline)] p-5 xl:col-span-4 xl:border-t-0 xl:border-l">
                <p className="font-star-mono mb-4 text-[11px] uppercase tracking-[0.16em] text-[var(--star-text-faint)]">
                  参数
                </p>
                {activeEntry.controls.length === 0 ? (
                  <p className="text-[13px] leading-relaxed text-[var(--star-text-muted)]">
                    此组件交互已在左侧舞台直接呈现，可尝试悬停、点击或切换顶部四套星域主题感受联动效果。
                  </p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {activeEntry.controls.map((ctrl) => {
                      const val = activeProps[ctrl.key];
                      if (ctrl.type === "boolean") {
                        return (
                          <div key={ctrl.key} className="flex items-center justify-between gap-3">
                            <span className="text-[12px] text-[var(--star-text-muted)]">
                              {ctrl.label}
                            </span>
                            <EclipseSwitch
                              checked={Boolean(val)}
                              onChange={(checked) => updateProp(ctrl.key, checked)}
                            />
                          </div>
                        );
                      }
                      if (ctrl.type === "select") {
                        return (
                          <label key={ctrl.key} className="flex flex-col gap-1.5">
                            <span className="text-[12px] text-[var(--star-text-muted)]">
                              {ctrl.label}
                            </span>
                            <span className="star-select-wrap relative block w-full">
                              <select
                                name={ctrl.key}
                                value={String(val)}
                                onChange={(e) => updateProp(ctrl.key, e.target.value)}
                                className="star-select"
                              >
                                {ctrl.options.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown
                                aria-hidden="true"
                                className="star-select-fallback-icon pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[var(--star-text-muted)]"
                              />
                            </span>
                          </label>
                        );
                      }
                      return (
                        <label key={ctrl.key} className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="text-[var(--star-text-muted)]">{ctrl.label}</span>
                            <span className="font-star-mono text-[var(--star-text)]">{String(val)}</span>
                          </div>
                          <input
                            type="range"
                            min={ctrl.min}
                            max={ctrl.max}
                            step={ctrl.step}
                            value={Number(val)}
                            onChange={(e) => updateProp(ctrl.key, Number(e.target.value))}
                            className="h-1.5 w-full cursor-pointer accent-[var(--star-accent)]"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <CodeViewer
            fileName={`src/components/star-ui/${activeEntry.fileName}`}
            usageCode={activeEntry.usageCode}
            loadSource={activeEntry.loadSource}
          />
        </div>
      </div>
    </section>
  );
}
