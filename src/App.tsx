import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { Layers, Palette, SlidersHorizontal, Sparkles, Sun, Telescope, Zap } from "lucide-react";
import {
  STAR_DENSITIES,
  STAR_SURFACES,
  STAR_THEMES,
  StarProvider,
  useStarDensity,
  useStarMotion,
  useStarSurface,
  useStarTheme,
  type StarThemeMeta,
} from "@/components/star-ui/star-provider";
import { StarCursor } from "@/components/star-ui/star-cursor";
import { StarToastProvider, SupernovaToaster, useStarToast } from "@/components/star-ui/supernova-toast";
import { StarCommand, type StarCommandItem } from "@/components/star-ui/star-command";
import { HyperspaceWarp } from "@/components/star-ui/hyperspace-warp";
import { CometScrollTrack } from "@/components/star-ui/comet-scroll-track";
import { EclipseTransition } from "@/components/star-ui/eclipse-corona";
import { ShowcaseHeader } from "@/showcase/showcase-header";
import { HeroSection } from "@/showcase/hero-section";
import { BentoShowcase } from "@/showcase/bento-showcase";
import { ComponentPlayground, type ComponentPlaygroundJumpRequest } from "@/showcase/component-playground";
import { QuickStartSection } from "@/showcase/quick-start";
import { COMPONENT_REGISTRY } from "@/showcase/registry";

function StarShell() {
  const { theme, setTheme } = useStarTheme();
  const { setSurface } = useStarSurface();
  const { setDensity } = useStarDensity();
  const { motionLevel } = useStarMotion();
  const { notify } = useStarToast();
  const [commandOpen, setCommandOpen] = useState(false);
  const [playgroundJump, setPlaygroundJump] = useState<ComponentPlaygroundJumpRequest | null>(null);
  const [warping, setWarping] = useState(false);
  const [warpTarget, setWarpTarget] = useState<StarThemeMeta | null>(null);
  const [eclipsing, setEclipsing] = useState(false);
  const [eclipseTarget, setEclipseTarget] = useState<StarThemeMeta | null>(null);

  const switchThemeSmooth = (nextId: StarThemeMeta["id"]) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (motionLevel !== "reduced" && typeof doc.startViewTransition === "function") {
      try {
        doc.startViewTransition(() => {
          flushSync(() => setTheme(nextId));
        });
      } catch {
        setTheme(nextId);
      }
    } else {
      setTheme(nextId);
    }
  };

  const commandItems = useMemo<StarCommandItem[]>(() => {
    const themeActions: StarCommandItem[] = STAR_THEMES.map((t) => ({
      id: `theme-${t.id}`,
      label: `切换至 ${t.zhName}`,
      subtitle: t.name,
      group: "星域主题",
      keywords: [t.id, t.name, t.zhName, "theme", "主题"],
      icon: <Palette className="h-4 w-4" />,
      onSelect: () => {
        setTheme(t.id);
        notify({ title: `已切换至 ${t.zhName}`, description: t.description, tone: "info" });
      },
    }));

    const surfaceActions: StarCommandItem[] = STAR_SURFACES.map((s) => ({
      id: `surface-${s.id}`,
      label: `切换至 ${s.zhName}`,
      subtitle: s.name,
      group: "表面材质",
      keywords: [s.id, s.name, s.zhName, "surface", "材质", "无界", "玻璃", "实底", "void", "glass", "plate"],
      icon: <Layers className="h-4 w-4" />,
      onSelect: () => {
        setSurface(s.id);
        notify({ title: `已切换至 ${s.zhName}`, description: s.description, tone: "info" });
      },
    }));

    const densityActions: StarCommandItem[] = STAR_DENSITIES.map((d) => ({
      id: `density-${d.id}`,
      label: `切换至 ${d.zhName}`,
      subtitle: d.name,
      group: "界面密度",
      keywords: [d.id, d.name, d.zhName, d.shortLabel, "density", "密度", "紧凑", "标准", "舒展"],
      icon: <SlidersHorizontal className="h-4 w-4" />,
      onSelect: () => {
        setDensity(d.id);
        notify({ title: `已切换至 ${d.zhName}`, description: d.description, tone: "info" });
      },
    }));

    const quickActions: StarCommandItem[] = [
      {
        id: "action-warp",
        label: "启动全屏虫洞跃迁",
        subtitle: "跳转至下一个星域主题",
        group: "快捷指令",
        keywords: ["warp", "跃迁", "虫洞", "hyperspace"],
        icon: <Zap className="h-4 w-4" />,
        onSelect: () => {
          const idx = STAR_THEMES.findIndex((t) => t.id === theme);
          setWarpTarget(STAR_THEMES[(idx + 1) % STAR_THEMES.length]);
          setWarping(true);
        },
      },
      {
        id: "action-eclipse",
        label: "启动日全食钻石环转场",
        subtitle: "以日冕食既耀斑切换下一个星域",
        group: "快捷指令",
        keywords: ["eclipse", "日全食", "钻石环", "corona", "transition"],
        icon: <Sun className="h-4 w-4" />,
        onSelect: () => {
          const idx = STAR_THEMES.findIndex((t) => t.id === theme);
          setEclipseTarget(STAR_THEMES[(idx + 1) % STAR_THEMES.length]);
          setEclipsing(true);
        },
      },
      {
        id: "action-toast",
        label: "触发超新星通知",
        subtitle: "演示 SupernovaToast 顶层提醒",
        group: "快捷指令",
        keywords: ["toast", "通知", "supernova"],
        icon: <Sparkles className="h-4 w-4" />,
        onSelect: () =>
          notify({
            title: "深空信号已捕获",
            description: "来自天琴座方向 · RA 18h 36m",
            tone: "success",
          }),
      },
    ];

    const componentActions: StarCommandItem[] = COMPONENT_REGISTRY.map((entry) => ({
      id: `comp-${entry.id}`,
      label: entry.name,
      subtitle: entry.zhName,
      group: "直达组件",
      keywords: [entry.id, entry.name, entry.zhName, entry.category],
      icon: <Telescope className="h-4 w-4" />,
      onSelect: () => {
        setPlaygroundJump({ id: entry.id, nonce: Date.now() });
        window.setTimeout(() => {
          document.getElementById("playground")?.scrollIntoView({ behavior: "smooth" });
        }, 40);
      },
    }));

    return [...quickActions, ...themeActions, ...surfaceActions, ...densityActions, ...componentActions];
  }, [notify, setDensity, setSurface, setTheme, theme]);

  return (
    <div className="relative min-h-dvh bg-[var(--star-bg)] text-[var(--star-text)]">
      <div aria-hidden="true" className="star-ambient-cosmos pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="star-ambient-stars absolute inset-0" />
      </div>
      <CometScrollTrack mode="fixed" position="top" tailScale={0.7} showDustTail={false} />
      <StarCursor />
      <ShowcaseHeader onOpenCommand={() => setCommandOpen(true)} />
      <main className="relative z-10">
        <HeroSection />
        <BentoShowcase />
        <ComponentPlayground jumpRequest={playgroundJump} />
        <QuickStartSection />
      </main>

      <StarCommand open={commandOpen} onOpenChange={setCommandOpen} items={commandItems} />
      <SupernovaToaster />
      <HyperspaceWarp
        active={warping}
        variant="wormhole"
        mode="fullscreen"
        targetLabel={warpTarget ? `已抵达 · ${warpTarget.zhName} ${warpTarget.name}` : undefined}
        onPeak={() => {
          if (warpTarget) setTheme(warpTarget.id);
        }}
        onComplete={() => {
          setWarping(false);
          setWarpTarget(null);
        }}
      />
      <EclipseTransition
        active={eclipsing}
        mode="fullscreen"
        targetLabel={eclipseTarget ? `日全食切换 · ${eclipseTarget.zhName}` : undefined}
        onTotality={() => {
          if (eclipseTarget) switchThemeSmooth(eclipseTarget.id);
        }}
        onComplete={() => {
          setEclipsing(false);
          setEclipseTarget(null);
        }}
      />
    </div>
  );
}

export function App() {
  return (
    <StarProvider defaultTheme="deep-space" defaultMotionLevel="standard">
      <StarToastProvider>
        <StarShell />
      </StarToastProvider>
    </StarProvider>
  );
}

export default App;
