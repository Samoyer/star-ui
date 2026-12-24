import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StarProvider } from "@/components/star-ui/star-provider";
import { MissionPromptBox } from "@/components/star-ui/mission-prompt-box";
import { ThoughtNebula } from "@/components/star-ui/thought-nebula";
import {
  StarConversation,
  StreamingTransmitter,
} from "@/components/star-ui/streaming-transmitter";
import { PulsarWaveform } from "@/components/star-ui/pulsar-waveform";
import { ProbeExecutionLog } from "@/components/star-ui/probe-execution-log";
import { StarmapTimeline } from "@/components/star-ui/starmap-timeline";
import { EphemerisSpecs } from "@/components/star-ui/ephemeris-specs";
import { MagnitudeRating } from "@/components/star-ui/magnitude-rating";
import { SectorFileTree, type SectorTreeNode } from "@/components/star-ui/sector-file-tree";
import { DeepScrollArea } from "@/components/star-ui/deep-scroll-area";
import {
  RichStarPreview,
  StarPopconfirm,
} from "@/components/star-ui/rich-star-preview";
import { ConstellationTour } from "@/components/star-ui/constellation-tour";
import { StarChartCode, StarKbd } from "@/components/star-ui/star-chart-code";
import { StarBadge, StarCountBadge } from "@/components/star-ui/star-badge";
import { EclipseAvatar, EclipseAvatarGroup } from "@/components/star-ui/eclipse-corona";
import { BlackHoleDropzone } from "@/components/star-ui/black-hole-dropzone";
import { TelemetryCard } from "@/components/star-ui/telemetry-card";
import { TelemetryCipher } from "@/components/star-ui/telemetry-cipher";
import { NebulaHeadline } from "@/components/star-ui/nebula-headline";
import { EpochCountdown, OdometerEpoch } from "@/components/star-ui/odometer-epoch";
import { DopplerWordCycle, StarlightShimmer } from "@/components/star-ui/doppler-word-cycle";
import {
  ConstellationBento,
  ConstellationBentoItem,
  GyroCard,
  OrbitalBorder,
} from "@/components/star-ui/gyro-card";
import { OrbitalMarquee } from "@/components/star-ui/orbital-marquee";
import { EclipseCompare } from "@/components/star-ui/eclipse-compare";
import { LagrangeOrbit, LaserTransitBeam } from "@/components/star-ui/laser-transit-beam";
import {
  GravityMagnet,
  IgnitionHoldButton,
  SignalFeed,
} from "@/components/star-ui/gravity-magnet";

function renderWithStar(ui: React.ReactElement, motion: "standard" | "vivid" | "reduced" = "standard") {
  window.localStorage.setItem(
    "star-ui:prefs:v1",
    JSON.stringify({ theme: "deep-space", motionLevel: motion }),
  );
  document.documentElement.dataset.starMotion = motion;
  return render(<StarProvider defaultMotionLevel={motion}>{ui}</StarProvider>);
}

describe("Star UI P1 component suite", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.starTheme = "deep-space";
    document.documentElement.dataset.starMotion = "standard";
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // ── AI Suite ───────────────────────────────────────────────────────────

  it("1. MissionPromptBox blocks IME Enter, submits normal Enter, and removes attachment chips", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithStar(<MissionPromptBox onSubmit={onSubmit} allowAttachments />);

    const textarea = screen.getByRole("textbox", { name: "任务指令输入框" });
    await user.type(textarea, "分析猎户座星云");

    // IME composing Enter must NOT submit
    fireEvent.keyDown(textarea, { key: "Enter", isComposing: true });
    fireEvent.keyDown(textarea, { key: "Enter", keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();

    // Attach a file and remove its chip
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const sampleFile = new File(["star-data"], "orion.fits", { type: "application/octet-stream" });
    fireEvent.change(fileInput, { target: { files: [sampleFile] } });
    expect(screen.getByText("orion.fits")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "移除附件" }));
    expect(screen.queryByText("orion.fits")).not.toBeInTheDocument();

    // Normal Enter submits payload
    fireEvent.keyDown(textarea, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ text: "分析猎户座星云", files: [] }),
    );
  });

  it("2. ThoughtNebula expands while thinking and auto-collapses when done", () => {
    const { container, rerender } = renderWithStar(
      <ThoughtNebula
        status="thinking"
        autoCollapseOnDone
        steps={[{ id: "s1", label: "解析轨道参数", status: "thinking" }]}
      >
        <p>正在推演星历</p>
      </ThoughtNebula>,
    );

    const details = container.querySelector("details")!;
    expect(details).toHaveAttribute("open");
    expect(screen.getByRole("status")).toBeInTheDocument();

    rerender(
      <StarProvider>
        <ThoughtNebula
          status="done"
          autoCollapseOnDone
          durationMs={1200}
          steps={[{ id: "s1", label: "解析轨道参数", status: "done" }]}
        >
          <p>正在推演星历</p>
        </ThoughtNebula>
      </StarProvider>,
    );

    expect(details).not.toHaveAttribute("open");
  });

  it("3. StreamingTransmitter renders full text immediately when reduced and StarConversation uses role=log with copy", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    renderWithStar(
      <div>
        <StreamingTransmitter text="星际信道已同步" streaming speedMs={40} />
        <StarConversation
          messages={[
            {
              id: "m1",
              role: "assistant",
              content: "遥测确认无异常",
              copyText: "遥测确认无异常",
            },
          ]}
        />
      </div>,
      "reduced",
    );

    expect(screen.getByText("星际信道已同步")).toBeInTheDocument();
    const log = screen.getByRole("log");
    expect(log).toHaveTextContent("遥测确认无异常");

    const copyBtn = within(log).getByRole("button", { name: /复制/ });
    await user.click(copyBtn);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("遥测确认无异常"));
  });

  it("4. PulsarWaveform exposes role=img aria-label and renders SVG baseline in reduced mode", () => {
    const { container } = renderWithStar(
      <PulsarWaveform status="speaking" variant="bars" label="星核声纹波形" bars={12} />,
      "reduced",
    );

    const img = screen.getByRole("img", { name: "星核声纹波形" });
    expect(img).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("5. ProbeExecutionLog expands tool calls, shows Chinese status labels, and renders safe sources", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <ProbeExecutionLog
        calls={[
          {
            id: "c1",
            name: "fetch_ephemeris",
            status: "success",
            input: { target: "M31" },
            output: { ra: "00h42m" },
            durationMs: 240,
          },
          {
            id: "c2",
            name: "calibrate_lens",
            status: "error",
            durationMs: 120,
          },
        ]}
        sources={[{ id: "src1", title: "深空星表数据库", url: "https://example.com/catalog" }]}
      />,
    );

    expect(screen.getByText("已完成")).toBeInTheDocument();
    expect(screen.getByText("异常")).toBeInTheDocument();

    const summary = screen.getByText("fetch_ephemeris");
    await user.click(summary);
    expect(summary.closest("details")).toHaveAttribute("open");
    expect(screen.getByText("深空星表数据库")).toBeInTheDocument();
  });

  // ── DX / Data / Overlays ───────────────────────────────────────────────

  it("6. StarmapTimeline renders semantic list and sets aria-current=step on active item", () => {
    renderWithStar(
      <StarmapTimeline
        ariaLabel="任务里程碑"
        items={[
          { id: "1", title: "点火准备", status: "success" },
          { id: "2", title: "入轨加速", status: "active" },
          { id: "3", title: "深空巡航", status: "default" },
        ]}
      />,
      "reduced",
    );

    const list = screen.getByRole("list", { name: "任务里程碑" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
  });

  it("7. EphemerisSpecs renders semantic dl/dt/dd and copies copyable value", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const { container } = renderWithStar(
      <EphemerisSpecs
        title="轨道星历"
        items={[
          { label: "赤经", value: "05h 35m 17s", mono: true, copyable: true },
          { label: "距离", value: "1344", unit: "ly" },
        ]}
      />,
    );

    expect(container.querySelector("dl")).toBeInTheDocument();
    expect(container.querySelectorAll("dt")).toHaveLength(2);
    expect(container.querySelectorAll("dd")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "复制赤经" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("05h 35m 17s"));
  });

  it("8. MagnitudeRating exposes role=slider and handles ArrowRight, Home, End, and half steps", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <MagnitudeRating
        defaultValue={2}
        max={5}
        allowHalf
        showValue
        label="观测星等"
        onValueChange={onValueChange}
      />,
    );

    const slider = screen.getByRole("slider", { name: "观测星等" });
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(slider).toHaveAttribute("aria-valuenow", "2.5");
    expect(onValueChange).toHaveBeenLastCalledWith(2.5);

    await user.keyboard("{End}");
    expect(slider).toHaveAttribute("aria-valuenow", "5");

    await user.keyboard("{Home}");
    expect(slider).toHaveAttribute("aria-valuenow", "0");
  });

  it("9. SectorFileTree supports tree semantics, ArrowRight expand, ArrowDown move, and Enter select", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const nodes: SectorTreeNode[] = [
      {
        id: "src",
        label: "src",
        type: "folder",
        children: [{ id: "app", label: "App.tsx", type: "file" }],
      },
      { id: "readme", label: "README.md", type: "file" },
    ];

    renderWithStar(<SectorFileTree nodes={nodes} onSelect={onSelect} ariaLabel="星区目录" />);

    expect(screen.getByRole("tree", { name: "星区目录" })).toBeInTheDocument();
    const srcItem = screen.getByRole("treeitem", { name: "src" });
    expect(srcItem).toHaveAttribute("aria-expanded", "false");

    srcItem.focus();
    await user.keyboard("{ArrowRight}");
    expect(srcItem).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{ArrowDown}");
    const appItem = screen.getByRole("treeitem", { name: "App.tsx" });
    expect(appItem).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "app" }));
    expect(appItem).toHaveAttribute("aria-selected", "true");
  });

  it("10. DeepScrollArea sets tabIndex=0, role=region, and star-scroll-area classes", () => {
    renderWithStar(
      <DeepScrollArea ariaLabel="遥测日志滚动区" maxHeight={160} orientation="vertical">
        <div style={{ height: 500 }}>长日志内容</div>
      </DeepScrollArea>,
    );

    const region = screen.getByRole("region", { name: "遥测日志滚动区" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("star-scroll-area", "star-scroll-fade-y");
  });

  it("11. RichStarPreview opens role=tooltip on hover/focus without stealing focus", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <RichStarPreview
        openDelay={20}
        closeDelay={20}
        trigger={<button type="button">织女星</button>}
        content={<div>距地球 25.04 光年</div>}
      />,
      "reduced",
    );

    const trigger = screen.getByRole("button", { name: "织女星" });
    act(() => {
      trigger.focus();
    });

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("距地球 25.04 光年");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-describedby", expect.stringContaining(tooltip.id));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });

  it("12. StarPopconfirm confirms and cancels actions cleanly", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    renderWithStar(
      <StarPopconfirm
        trigger={<button type="button">销毁信标</button>}
        title="确定销毁信标？"
        description="销毁后无法恢复"
        tone="danger"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    await user.click(screen.getByRole("button", { name: "销毁信标" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("确定销毁信标？");

    await user.click(screen.getByRole("button", { name: "取消" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "销毁信标" }));
    await user.click(screen.getByRole("button", { name: "确认" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("13. ConstellationTour navigates next/prev steps and closes on Escape", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();

    function TourHost() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            启动引导
          </button>
          <div id="tour-step-1">第一步目标</div>
          <ConstellationTour
            open={open}
            onOpenChange={setOpen}
            onFinish={onFinish}
            steps={[
              { id: "s1", target: "#tour-step-1", title: "第一步", description: "查看星图" },
              { id: "s2", target: "#missing-target", title: "第二步", description: "居中回退" },
            ]}
          />
        </div>
      );
    }

    renderWithStar(<TourHost />, "reduced");
    await user.click(screen.getByRole("button", { name: "启动引导" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("第一步");

    await user.click(screen.getByRole("button", { name: "下一步" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveTextContent("第二步"));

    await user.click(screen.getByRole("button", { name: "上一步" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveTextContent("第一步"));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("14. StarChartCode renders code with line numbers/highlights, terminal variant, and StarKbd", () => {
    const { container } = renderWithStar(
      <div>
        <StarChartCode
          code={"const x = 42;\nreturn x;"}
          language="ts"
          fileName="calc.ts"
          highlightLines={[2]}
        />
        <StarChartCode
          code={"$ pnpm build --mode prod"}
          variant="terminal"
        />
        <StarKbd keys={["⌘", "K"]} />
      </div>,
    );

    expect(screen.getByText("calc.ts")).toBeInTheDocument();
    expect(container.querySelector('[data-highlighted="true"]')).toBeInTheDocument();
    expect(screen.getByText("terminal")).toBeInTheDocument();
    const kbds = container.querySelectorAll("kbd");
    expect(kbds).toHaveLength(2);
    expect(kbds[0]).toHaveTextContent("⌘");
    expect(kbds[1]).toHaveTextContent("K");
  });

  // ── Upgrades ───────────────────────────────────────────────────────────

  it("15. StarBadge supports selectable aria-pressed, removable button, and StarCountBadge", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    const onRemove = vi.fn();

    renderWithStar(
      <div>
        <StarBadge
          selectable
          selected={false}
          removable
          onSelectedChange={onSelectedChange}
          onRemove={onRemove}
        >
          深空标签
        </StarBadge>
        <StarCountBadge count={120} max={99}>
          <span>通知</span>
        </StarCountBadge>
      </div>,
    );

    const toggle = screen.getByRole("button", { name: "深空标签" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(onSelectedChange).toHaveBeenCalledWith(true);

    const removeBtn = screen.getByRole("button", { name: "移除标签" });
    await user.click(removeBtn);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onSelectedChange).toHaveBeenCalledTimes(1);

    expect(screen.getByText("99+")).toBeInTheDocument();
  });

  it("16. EclipseAvatar falls back to initials on img error and EclipseAvatarGroup renders +N overflow", () => {
    const { container } = renderWithStar(
      <div>
        <EclipseAvatar src="https://invalid.example/broken.png" alt="损坏头像" initials="AB" />
        <EclipseAvatarGroup
          max={2}
          avatars={[
            { initials: "A1", label: "观测员 A" },
            { initials: "B2", label: "观测员 B" },
            { initials: "C3", label: "观测员 C" },
            { initials: "D4", label: "观测员 D" },
          ]}
        />
      </div>,
    );

    const img = container.querySelector("img")!;
    fireEvent.error(img);
    expect(screen.getByText("AB")).toBeInTheDocument();
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("17. BlackHoleDropzone shows validation alert on maxSizeBytes violation and queue remove/retry actions", async () => {
    const user = userEvent.setup();
    const onValidationError = vi.fn();
    const onRemoveFile = vi.fn();
    const onRetryFile = vi.fn();

    renderWithStar(
      <BlackHoleDropzone
        showQueue
        maxSizeBytes={10}
        onValidationError={onValidationError}
        onRemoveFile={onRemoveFile}
        onRetryFile={onRetryFile}
        files={[
          { id: "f1", name: "telemetry.csv", size: 2048, progress: 50, status: "error", error: "校验失败" },
        ]}
      />,
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const huge = new File(["0123456789012345"], "huge.bin", { type: "application/octet-stream" });
    fireEvent.change(input, { target: { files: [huge] } });

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(onValidationError).toHaveBeenCalledTimes(1);

    const retryBtn = screen.getByRole("button", { name: /重试/ });
    const removeBtn = screen.getByRole("button", { name: /移除/ });
    await user.click(retryBtn);
    await user.click(removeBtn);
    expect(onRetryFile).toHaveBeenCalledWith("f1");
    expect(onRemoveFile).toHaveBeenCalledWith("f1");
  });

  it("18. TelemetryCard supports animateValue and interactiveSparkline keyboard readout", async () => {
    const user = userEvent.setup();
    const { container } = renderWithStar(
      <TelemetryCard
        label="信号强度"
        value="94.2%"
        animateValue
        interactiveSparkline
        series={[10, 40, 80]}
      />,
      "reduced",
    );

    expect(screen.getByText("94.2%")).toBeInTheDocument();

    const spark = container.querySelector('[tabindex="0"]') as HTMLElement;
    expect(spark).toBeInTheDocument();
    act(() => {
      spark.focus();
    });
    await user.keyboard("{End}");
    expect(screen.getByText("80")).toBeInTheDocument();
  });

  // ── Kinetic / Creative ─────────────────────────────────────────────────

  it("19. TelemetryCipher exposes aria-label and renders instant text in reduced motion", () => {
    renderWithStar(<TelemetryCipher text="ORBIT-77" />, "reduced");
    const el = screen.getByLabelText("ORBIT-77");
    expect(el).toHaveTextContent("ORBIT-77");
  });

  it("20. NebulaHeadline keeps full text in sr-only for screen readers", () => {
    renderWithStar(<NebulaHeadline text="星海无垠" by="char" as="h2" />, "standard");
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading).toHaveTextContent("星海无垠");
    expect(heading.querySelector(".sr-only")).toHaveTextContent("星海无垠");
  });

  it("21. OdometerEpoch formats final value and EpochCountdown exposes role=timer", () => {
    const onComplete = vi.fn();
    renderWithStar(
      <div>
        <OdometerEpoch value={12345} prefix="+" suffix=" km" />
        <EpochCountdown targetDate={Date.now() - 1000} onComplete={onComplete} />
      </div>,
      "reduced",
    );

    expect(screen.getByLabelText("+12,345 km")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("22. DopplerWordCycle sets aria-live=off and StarlightShimmer applies .star-shimmer-text", () => {
    const { container } = renderWithStar(
      <div>
        <DopplerWordCycle words={["星系", "星云"]} />
        <StarlightShimmer>流光标题</StarlightShimmer>
      </div>,
      "reduced",
    );

    const cycle = screen.getByText("星系");
    expect(cycle).toHaveAttribute("aria-live", "off");
    expect(container.querySelector(".star-shimmer-text")).toHaveTextContent("流光标题");
  });

  it("23. GyroCard, OrbitalBorder, and ConstellationBento render structured content cleanly", () => {
    renderWithStar(
      <ConstellationBento>
        <ConstellationBentoItem colSpan={6} title="陀螺仪卡片">
          <OrbitalBorder>
            <GyroCard>内部载荷</GyroCard>
          </OrbitalBorder>
        </ConstellationBentoItem>
      </ConstellationBento>,
      "reduced",
    );

    expect(screen.getByText("陀螺仪卡片")).toBeInTheDocument();
    expect(screen.getByText("内部载荷")).toBeInTheDocument();
  });

  it("24. OrbitalMarquee marks duplicate sibling aria-hidden in standard motion", () => {
    const { container } = renderWithStar(
      <OrbitalMarquee>
        <span>参宿四</span>
      </OrbitalMarquee>,
      "standard",
    );

    const track = container.querySelector(".star-marquee-track")!;
    expect(track).toBeInTheDocument();
    expect(track.querySelector('[aria-hidden="true"]')).toHaveTextContent("参宿四");
  });

  it("25. EclipseCompare exposes role=slider and updates aria-valuenow on ArrowRight", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <EclipseCompare
        before={<div>光学</div>}
        after={<div>红外</div>}
        defaultValue={50}
        onValueChange={onValueChange}
        ariaLabel="波段对比"
      />,
    );

    const slider = screen.getByRole("slider", { name: "波段对比" });
    expect(slider).toHaveAttribute("aria-valuenow", "50");
    slider.focus();
    await user.keyboard("{ArrowRight}");
    expect(Number(slider.getAttribute("aria-valuenow"))).toBeGreaterThan(50);
    expect(onValueChange).toHaveBeenCalled();
  });

  it("26. LaserTransitBeam and LagrangeOrbit mount safely with refs and upright nodes", () => {
    function BeamHost() {
      const containerRef = useRef<HTMLDivElement | null>(null);
      const fromRef = useRef<HTMLDivElement | null>(null);
      const toRef = useRef<HTMLDivElement | null>(null);
      return (
        <div ref={containerRef}>
          <div ref={fromRef}>A</div>
          <div ref={toRef}>B</div>
          <LaserTransitBeam containerRef={containerRef} fromRef={fromRef} toRef={toRef} />
          <LagrangeOrbit>
            <span>L1</span>
            <span>L2</span>
          </LagrangeOrbit>
        </div>
      );
    }

    renderWithStar(<BeamHost />, "reduced");
    expect(screen.getByText("L1")).toBeInTheDocument();
    expect(screen.getByText("L2")).toBeInTheDocument();
  });

  it("27. GravityMagnet, IgnitionHoldButton pointer hold triggers onIgnite, and SignalFeed uses role=log", () => {
    vi.useFakeTimers();
    const onIgnite = vi.fn();

    renderWithStar(
      <div>
        <GravityMagnet>
          <span>磁吸载荷</span>
        </GravityMagnet>
        <IgnitionHoldButton holdDurationMs={120} onIgnite={onIgnite}>
          长按点火
        </IgnitionHoldButton>
        <SignalFeed
          items={[{ id: "sig1", title: "信标同步", tone: "success" }]}
        />
      </div>,
      "reduced",
    );

    expect(screen.getByText("磁吸载荷")).toBeInTheDocument();
    const log = screen.getByRole("log");
    expect(log).toHaveTextContent("信标同步");

    const igniteBtn = screen.getByRole("button", { name: /长按点火/ });
    fireEvent.pointerDown(igniteBtn, { button: 0, pointerId: 1 });
    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(onIgnite).toHaveBeenCalledTimes(1);
  });
});
