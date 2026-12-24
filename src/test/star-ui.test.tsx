import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import {
  StarProvider,
  useStarMotion,
  useStarTheme,
} from "@/components/star-ui/star-provider";
import { StarButton } from "@/components/star-ui/star-button";
import { StarInput } from "@/components/star-ui/star-input";
import { EclipseSwitch } from "@/components/star-ui/eclipse-switch";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import { WarpDialog } from "@/components/star-ui/warp-dialog";
import { StarTooltip } from "@/components/star-ui/star-tooltip";
import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";
import { OrbitLoader } from "@/components/star-ui/orbit-loader";
import { Starfield } from "@/components/star-ui/starfield";
import { MeteorShower } from "@/components/star-ui/meteor-shower";
import { DeepSpaceShader } from "@/components/star-ui/deep-space-shader";
import { HyperspaceWarp } from "@/components/star-ui/hyperspace-warp";
import { BlackHoleDropzone } from "@/components/star-ui/black-hole-dropzone";
import { AuroraCurtain } from "@/components/star-ui/aurora-curtain";
import { SolarOrb } from "@/components/star-ui/solar-orb";
import { StarToastProvider, SupernovaToaster, useStarToast } from "@/components/star-ui/supernova-toast";
import { LunarSlider } from "@/components/star-ui/lunar-slider";
import { AstrolabeDial } from "@/components/star-ui/astrolabe-dial";
import { PulsarChart } from "@/components/star-ui/pulsar-chart";
import { StarCommand } from "@/components/star-ui/star-command";
import { ComponentPlayground } from "@/showcase/component-playground";
import { SaturnRingGauge } from "@/components/star-ui/saturn-ring-gauge";
import { BinaryTransfer } from "@/components/star-ui/binary-transfer";
import { SpacetimeGrid } from "@/components/star-ui/spacetime-grid";
import { CelestialGlobe } from "@/components/star-ui/celestial-globe";
import { SpectralBar } from "@/components/star-ui/spectral-bar";
import { CometScrollTrack } from "@/components/star-ui/comet-scroll-track";
import { OrrerySchedule } from "@/components/star-ui/orrery-schedule";
import { EclipseAvatar, EclipseTransition } from "@/components/star-ui/eclipse-corona";

function ThemeHarness() {
  const { theme, setTheme } = useStarTheme();
  const { motionLevel, setMotionLevel } = useStarMotion();
  return (
    <div>
      <span data-testid="theme-val">{theme}</span>
      <span data-testid="motion-val">{motionLevel}</span>
      <button onClick={() => setTheme("observatory")}>Set Observatory</button>
      <button onClick={() => setTheme("nebula")}>Set Nebula</button>
      <button onClick={() => setTheme("orbital")}>Set Orbital</button>
      <button onClick={() => setMotionLevel("vivid")}>Set Vivid</button>
      <button onClick={() => setMotionLevel("reduced")}>Set Reduced</button>
    </div>
  );
}

describe("Star UI components", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.starTheme = "deep-space";
    document.documentElement.dataset.starMotion = "standard";
  });

  it("StarProvider manages all 4 themes and 3 motion levels", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <ThemeHarness />
      </StarProvider>,
    );

    expect(screen.getByTestId("theme-val")).toHaveTextContent("deep-space");
    expect(document.documentElement.dataset.starTheme).toBe("deep-space");

    await user.click(screen.getByText("Set Observatory"));
    expect(document.documentElement.dataset.starTheme).toBe("observatory");

    await user.click(screen.getByText("Set Nebula"));
    expect(document.documentElement.dataset.starTheme).toBe("nebula");

    await user.click(screen.getByText("Set Orbital"));
    expect(document.documentElement.dataset.starTheme).toBe("orbital");

    await user.click(screen.getByText("Set Vivid"));
    expect(document.documentElement.dataset.starMotion).toBe("vivid");

    await user.click(screen.getByText("Set Reduced"));
    expect(document.documentElement.dataset.starMotion).toBe("reduced");
  });

  it("StarProvider honors prefers-reduced-motion when no stored preference exists", () => {
    const orig = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion: reduce"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    try {
      render(
        <StarProvider>
          <ThemeHarness />
        </StarProvider>,
      );
      expect(screen.getByTestId("motion-val")).toHaveTextContent("reduced");
      expect(document.documentElement.dataset.starMotion).toBe("reduced");
    } finally {
      window.matchMedia = orig;
    }
  });

  it("StarButton fires onClick and disables when loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(
      <StarProvider>
        <StarButton onClick={onClick}>发射</StarButton>
      </StarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "发射" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <StarProvider>
        <StarButton loading onClick={onClick}>
          发射
        </StarButton>
      </StarProvider>,
    );
    const btn = screen.getByRole("button", { name: "发射" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("StarInput associates label and exposes error semantics", () => {
    render(
      <StarInput
        label="星体编号"
        error="编号格式错误"
        placeholder="M31"
      />,
    );
    const input = screen.getByLabelText("星体编号");
    expect(input).toHaveAttribute("aria-invalid", "true");
    const err = screen.getByRole("alert");
    expect(err).toHaveTextContent("编号格式错误");
    expect(input).toHaveAttribute("aria-describedby", err.id);
  });

  it("EclipseSwitch toggles via click and keyboard Space/Enter", async () => {
    const user = userEvent.setup();
    function SwitchHost() {
      const [checked, setChecked] = useState(false);
      return <EclipseSwitch checked={checked} onChange={setChecked} label="星光开关" />;
    }
    render(<SwitchHost />);

    const sw = screen.getByRole("switch", { name: "星光开关" });
    expect(sw).toHaveAttribute("aria-checked", "false");

    await user.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");

    sw.focus();
    await user.keyboard(" ");
    expect(sw).toHaveAttribute("aria-checked", "false");

    await user.keyboard("{Enter}");
    expect(sw).toHaveAttribute("aria-checked", "true");
  });

  it("OrbitTabs supports roving ArrowRight / ArrowLeft keyboard navigation", async () => {
    const user = userEvent.setup();
    render(
      <OrbitTabs
        ariaLabel="星系标签"
        items={[
          { id: "a", label: "银河", content: <div>银河内容</div> },
          { id: "b", label: "仙女", content: <div>仙女内容</div> },
          { id: "c", label: "猎户", content: <div>猎户内容</div> },
        ]}
      />,
    );

    const first = screen.getByRole("tab", { name: "银河" });
    first.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "仙女" })).toHaveFocus();
    expect(screen.getByText("仙女内容")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(first).toHaveFocus();
    expect(screen.getByText("银河内容")).toBeInTheDocument();
  });

  it("WarpDialog opens and closes native <dialog> with labelled heading", async () => {
    const user = userEvent.setup();
    function DialogHost() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>打开星门</button>
          <WarpDialog open={open} onOpenChange={setOpen} title="跃迁确认">
            <p>确认进入目标航道</p>
          </WarpDialog>
        </>
      );
    }

    render(<DialogHost />);
    await user.click(screen.getByRole("button", { name: "打开星门" }));

    const dialog = screen.getByRole("dialog", { name: "跃迁确认" });
    expect(dialog).toHaveAttribute("open");
    expect(screen.getByText("确认进入目标航道")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "关闭弹窗" }));
    expect(dialog).not.toHaveAttribute("open");
  });

  it("StarTooltip shows on focus and dismisses on Escape", async () => {
    const user = userEvent.setup();
    render(
      <StarTooltip content="星图提示内容">
        <button type="button">触发按钮</button>
      </StarTooltip>,
    );

    const trigger = screen.getByRole("button", { name: "触发按钮" });
    await act(async () => {
      trigger.focus();
    });
    await waitFor(() => expect(screen.getByRole("tooltip")).toHaveTextContent("星图提示内容"));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });

  it("ConstellationStepper handles step selection and OrbitLoader exposes role='status'", async () => {
    const user = userEvent.setup();
    const onStepChange = vi.fn();
    render(
      <div>
        <ConstellationStepper
          currentStep={0}
          onStepChange={onStepChange}
          steps={[
            { id: "1", title: "校准" },
            { id: "2", title: "锁定" },
            { id: "3", title: "跃迁" },
          ]}
        />
        <OrbitLoader label="星历同步中" />
      </div>,
    );

    expect(screen.getByRole("status", { name: "星历同步中" })).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    await user.click(buttons[1]);
    expect(onStepChange).toHaveBeenCalledWith(1);
  });

  it("Starfield, MeteorShower, and DeepSpaceShader fallback mount cleanly", () => {
    const { unmount } = render(
      <StarProvider>
        <div className="relative h-40 w-40">
          <Starfield showMilkyWay drift />
          <MeteorShower bolideChance={0.3} />
          <DeepSpaceShader />
        </div>
      </StarProvider>,
    );
    expect(() => unmount()).not.toThrow();
  });

  it("HyperspaceWarp invokes onPeak and onComplete cleanly", async () => {
    const onPeak = vi.fn();
    const onComplete = vi.fn();
    render(
      <StarProvider defaultMotionLevel="reduced">
        <HyperspaceWarp active durationMs={1000} onPeak={onPeak} onComplete={onComplete} />
      </StarProvider>,
    );

    await waitFor(() => expect(onPeak).toHaveBeenCalledTimes(1), { timeout: 1000 });
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1), { timeout: 1000 });
  });

  it("BlackHoleDropzone, AuroraCurtain, and SolarOrb fallback render and unmount cleanly", async () => {
    const user = userEvent.setup();
    const onConsume = vi.fn();
    const { unmount } = render(
      <StarProvider>
        <div className="h-40 w-40">
          <BlackHoleDropzone onConsume={onConsume} />
          <AuroraCurtain />
          <SolarOrb status="thinking" />
        </div>
      </StarProvider>,
    );

    expect(screen.getByRole("status", { name: /日冕能量球/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "投递星尘样本" }));
    expect(onConsume).toHaveBeenCalledWith("nebula-archive.tar.gz");
    expect(() => unmount()).not.toThrow();
  });

  it("SupernovaToast displays notifications and allows manual dismissal", async () => {
    const user = userEvent.setup();
    function ToastHost() {
      const { notify } = useStarToast();
      return (
        <button onClick={() => notify({ title: "星际测试通知", description: "信号正常", tone: "success" })}>
          发送通知
        </button>
      );
    }

    render(
      <StarProvider>
        <StarToastProvider>
          <ToastHost />
          <SupernovaToaster />
        </StarToastProvider>
      </StarProvider>,
    );

    expect(screen.getByRole("region", { name: "星域通知" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "发送通知" }));
    expect(screen.getByText("星际测试通知")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "关闭通知" }));
    await waitFor(() => expect(screen.queryByText("星际测试通知")).not.toBeInTheDocument());
  });

  it("LunarSlider updates phase aria-valuetext", async () => {
    function SliderHost() {
      const [val, setVal] = useState(0);
      return <LunarSlider value={val} onChange={setVal} label="月相" />;
    }
    const { fireEvent } = await import("@testing-library/react");
    render(<SliderHost />);
    const slider = screen.getByRole("slider", { name: "月相" });
    expect(slider).toHaveAttribute("aria-valuetext", expect.stringContaining("新月"));
    fireEvent.change(slider, { target: { value: "50" } });
    expect(slider).toHaveAttribute("aria-valuetext", expect.stringContaining("满月"));
  });

  it("AstrolabeDial supports keyboard ArrowRight, Home, and End navigation", async () => {
    const user = userEvent.setup();
    function DialHost() {
      const [deg, setDeg] = useState(10);
      return <AstrolabeDial value={deg} onChange={setDeg} step={5} label="星盘" />;
    }
    render(<DialHost />);
    const dial = screen.getByRole("slider", { name: "星盘" });
    dial.focus();
    await user.keyboard("{ArrowRight}");
    expect(dial).toHaveAttribute("aria-valuenow", "15");
    await user.keyboard("{Home}");
    expect(dial).toHaveAttribute("aria-valuenow", "0");
    await user.keyboard("{End}");
    expect(dial).toHaveAttribute("aria-valuenow", "355");
  });

  it("PulsarChart renders accessible ridge plot", () => {
    render(
      <StarProvider defaultMotionLevel="reduced">
        <PulsarChart rows={8} label="CP1919 测试图" />
      </StarProvider>,
    );
    expect(screen.getByRole("img", { name: /CP1919 测试图/ })).toBeInTheDocument();
  });

  it("StarCommand opens on Ctrl+K, filters items, and executes on Enter", async () => {
    const user = userEvent.setup();
    const onAurora = vi.fn();
    function CommandHost() {
      const [open, setOpen] = useState(false);
      return (
        <StarCommand
          open={open}
          onOpenChange={setOpen}
          items={[
            { id: "1", label: "AuroraCurtain", subtitle: "极光帷幕", group: "环境", onSelect: onAurora },
            { id: "2", label: "LunarSlider", subtitle: "月相滑块", group: "基础", onSelect: () => {} },
          ]}
        />
      );
    }

    render(<CommandHost />);
    await user.keyboard("{Control>}k{/Control}");
    const input = screen.getByRole("combobox");
    await waitFor(() => expect(input).toBeVisible());

    await user.type(input, "Aurora");
    expect(screen.getByRole("option", { name: /AuroraCurtain/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /LunarSlider/ })).not.toBeInTheDocument();

    await user.keyboard("{Enter}");
    await waitFor(() => expect(onAurora).toHaveBeenCalledTimes(1));
  });

  it("ComponentPlayground preserves active category tab when clicking sidebar components", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <StarToastProvider>
          <ComponentPlayground />
        </StarToastProvider>
      </StarProvider>,
    );

    const coreTab = screen.getByRole("tab", { name: "基础交互" });
    await user.click(coreTab);
    expect(coreTab).toHaveAttribute("aria-selected", "true");

    await user.click(screen.getByRole("button", { name: /StarCard/ }));
    expect(coreTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "全部组件" })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("heading", { name: /StarCard/ })).toBeInTheDocument();
  });

  it("SaturnRingGauge exposes summary label and toggles legend aria-pressed", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <SaturnRingGauge />
      </StarProvider>,
    );
    expect(screen.getByRole("img", { name: /土星光环多维配额仪/ })).toBeInTheDocument();
    const computeBtn = screen.getByRole("button", { name: /算力核心/ });
    expect(computeBtn).toHaveAttribute("aria-pressed", "false");
    await user.click(computeBtn);
    expect(computeBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("BinaryTransfer renders throughput status and fires onTogglePause", async () => {
    const user = userEvent.setup();
    const onTogglePause = vi.fn();
    render(
      <StarProvider>
        <BinaryTransfer progress={74} throughputMbps={560} status="transferring" onTogglePause={onTogglePause} />
      </StarProvider>,
    );
    expect(screen.getByText(/74%/)).toBeInTheDocument();
    expect(screen.getByText(/560 MB\/s/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "暂停流桥" }));
    expect(onTogglePause).toHaveBeenCalledTimes(1);
  });

  it("SpacetimeGrid mounts, dispatches click wave, and unmounts cleanly", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <StarProvider>
        <SpacetimeGrid>
          <button type="button">发射波纹</button>
        </SpacetimeGrid>
      </StarProvider>,
    );
    await user.click(screen.getByRole("button", { name: "发射波纹" }));
    expect(() => unmount()).not.toThrow();
  });

  it("CelestialGlobe lets keyboard users select star markers", async () => {
    const user = userEvent.setup();
    const onSelectMarker = vi.fn();
    render(
      <StarProvider>
        <CelestialGlobe onSelectMarker={onSelectMarker} />
      </StarProvider>,
    );
    const siriusBtn = screen.getByRole("button", { name: "天狼星" });
    await user.click(siriusBtn);
    expect(onSelectMarker).toHaveBeenCalledWith(expect.objectContaining({ id: "sirius" }));
    expect(siriusBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("SpectralBar supports native <progress>, indeterminate, and segmented modes", () => {
    const { rerender } = render(<SpectralBar value={64} max={100} redshift={0.04} label="测试光谱" />);
    const bar = screen.getByRole("progressbar", { name: "测试光谱" });
    expect(bar).toHaveAttribute("value", "64");
    expect(bar).toHaveAttribute("max", "100");
    expect(screen.getByText(/红移/)).toBeInTheDocument();

    rerender(<SpectralBar indeterminate label="扫描光谱" />);
    expect(screen.getByRole("progressbar", { name: "扫描光谱" })).not.toHaveAttribute("value");

    rerender(
      <SpectralBar
        label="分类光谱"
        segments={[
          { id: "b", label: "B 型星", value: 40, spectralClass: "B" },
          { id: "g", label: "G 型星", value: 60, spectralClass: "G" },
        ]}
      />,
    );
    expect(screen.getByRole("list", { name: "分类光谱" })).toBeInTheDocument();
  });

  it("CometScrollTrack mounts fixed and contained modes with aria-hidden", () => {
    const { container, rerender, unmount } = render(
      <StarProvider>
        <CometScrollTrack mode="fixed" position="top" />
      </StarProvider>,
    );
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");

    rerender(
      <StarProvider>
        <CometScrollTrack mode="contained" progress={0.5} showDustTail />
      </StarProvider>,
    );
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    expect(() => unmount()).not.toThrow();
  });

  it("OrrerySchedule fires onSelectTask when selecting a schedule orbit", async () => {
    const user = userEvent.setup();
    const onSelectTask = vi.fn();
    render(
      <StarProvider>
        <OrrerySchedule onSelectTask={onSelectTask} />
      </StarProvider>,
    );
    await user.click(screen.getByRole("button", { name: /光谱校准/ }));
    expect(onSelectTask).toHaveBeenCalledWith(expect.objectContaining({ id: "spectra" }));
  });

  it("EclipseAvatar renders and EclipseTransition fires callbacks in reduced motion", async () => {
    const onTotality = vi.fn();
    const onComplete = vi.fn();
    render(
      <StarProvider defaultMotionLevel="reduced">
        <EclipseAvatar initials="SV" status="totality" label="全食头像" />
        <EclipseTransition
          active
          mode="contained"
          targetLabel="全食切换"
          onTotality={onTotality}
          onComplete={onComplete}
        />
      </StarProvider>,
    );
    expect(screen.getByText("全食头像")).toBeInTheDocument();
    await waitFor(() => expect(onTotality).toHaveBeenCalledTimes(1), { timeout: 1000 });
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1), { timeout: 1000 });
  });

  it("EclipseTransition mounts canvas immediately when active in standard motion", () => {
    const { container, unmount } = render(
      <StarProvider defaultMotionLevel="standard">
        <EclipseTransition active mode="contained" targetLabel="全食播放中" />
      </StarProvider>,
    );
    expect(container.querySelector("canvas")).toBeInTheDocument();
    expect(screen.getByText("全食播放中")).toBeInTheDocument();
    expect(() => unmount()).not.toThrow();
  });
});
