import { useMemo, useState } from "react";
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

function buildDefaultProps(entry: RegistryEntry): Record<string, string | boolean | number> {
  const values: Record<string, string | boolean | number> = {};
  for (const ctrl of entry.controls) {
    values[ctrl.key] = ctrl.defaultValue;
  }
  return values;
}

export function ComponentPlayground() {
  const [category, setCategory] = useState<"all" | ComponentCategory>("all");
  const [selectedId, setSelectedId] = useState<string>("star-button");
  const [propsMap, setPropsMap] = useState<Record<string, Record<string, string | boolean | number>>>({});

  const filtered = useMemo(() => {
    if (category === "all") return COMPONENT_REGISTRY;
    return COMPONENT_REGISTRY.filter((item) => item.category === category);
  }, [category]);

  const activeEntry =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? COMPONENT_REGISTRY[0];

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
      className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-star-display text-3xl font-semibold tracking-tight text-[var(--star-text)] sm:text-4xl">
            组件交互展台
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--star-text-muted)]">
            按分类浏览全部 17 个组件，实时调节参数并直接复制未经改写的组件源码。
          </p>
        </div>

        <OrbitTabs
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
          items={(["all", "ambient", "core", "signature"] as const).map((cat) => ({
            id: cat,
            label: CATEGORY_LABELS[cat],
          }))}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Component index sidebar (horizontal strip on mobile) */}
        <aside
          aria-label="组件列表"
          className="flex gap-2 overflow-x-auto pb-2 lg:col-span-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0"
        >
          {filtered.map((item) => {
            const isSelected = item.id === activeEntry.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                aria-current={isSelected ? "true" : undefined}
                className={cn(
                  "flex shrink-0 cursor-pointer flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-[border-color,background-color,color] duration-150 lg:w-full",
                  isSelected
                    ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface-elevated))] text-[var(--star-text)] shadow-[0_0_24px_-14px_var(--star-accent)]"
                    : "border-transparent bg-transparent text-[var(--star-text-muted)] hover:border-[var(--star-border)] hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]",
                )}
              >
                <span className="font-star-mono text-[13px] font-medium whitespace-nowrap">
                  {item.name}
                </span>
                <span className="text-[13px] whitespace-nowrap opacity-85">{item.zhName}</span>
              </button>
            );
          })}
        </aside>

        {/* Main stage + props inspector + source code */}
        <div className="flex flex-col gap-5 lg:col-span-9">
          <div className="overflow-hidden rounded-[calc(var(--star-radius)+2px)] border border-[var(--star-border)] bg-[var(--star-surface)] backdrop-blur-xl">
            {/* Component header */}
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--star-border)] px-6 py-4">
              <div className="space-y-1">
                <h3 className="font-star-display text-2xl font-medium text-[var(--star-text)]">
                  {activeEntry.name}
                  <span className="ml-2.5 text-base font-normal text-[var(--star-text-muted)]">
                    {activeEntry.zhName}
                  </span>
                </h3>
                <p className="text-sm text-[var(--star-text-muted)]">{activeEntry.description}</p>
              </div>
              <span className="font-star-mono text-[13px] text-[var(--star-text-muted)]">
                {CATEGORY_LABELS[activeEntry.category]}
              </span>
            </div>

            {/* Live stage + controls */}
            <div className="grid grid-cols-1 xl:grid-cols-12">
              <div className="relative flex min-h-[280px] items-center justify-center p-6 sm:p-10 xl:col-span-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-45"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--star-border-strong) 70%, transparent) 1px, transparent 0)",
                    backgroundSize: "24px 24px",
                  }}
                />
                <div className="relative z-10 flex w-full items-center justify-center">
                  {activeEntry.renderPreview(activeProps)}
                </div>
              </div>

              {/* Props inspector */}
              <div className="border-t border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_68%,transparent)] p-5 xl:col-span-4 xl:border-t-0 xl:border-l">
                <p className="mb-4 text-sm font-medium text-[var(--star-text)]">实时参数调试</p>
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
                            <span className="text-[13px] text-[var(--star-text-muted)]">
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
                            <span className="text-[13px] text-[var(--star-text-muted)]">
                              {ctrl.label}
                            </span>
                            <select
                              value={String(val)}
                              onChange={(e) => updateProp(ctrl.key, e.target.value)}
                              className="h-9 rounded-lg border border-[var(--star-border)] bg-[var(--star-surface)] px-2.5 text-[13px] text-[var(--star-text)] focus:border-[var(--star-accent)] focus:outline-none"
                            >
                              {ctrl.options.map((opt) => (
                                <option
                                  key={opt.value}
                                  value={opt.value}
                                  className="bg-[#0b1022] text-[#eef2ff]"
                                >
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        );
                      }
                      return (
                        <label key={ctrl.key} className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-[13px]">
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
            sourceCode={activeEntry.sourceCode}
          />
        </div>
      </div>
    </section>
  );
}
