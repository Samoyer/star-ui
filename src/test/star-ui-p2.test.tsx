import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StarProvider } from "@/components/star-ui/star-provider";
import { StarContextMenu } from "@/components/star-ui/star-context-menu";
import {
  StarMenubar,
  StarToolbar,
  StarToolbarGroup,
  StarToolbarItem,
} from "@/components/star-ui/star-toolbar";
import { OrbitalSplitter } from "@/components/star-ui/orbital-splitter";
import { CelestialFrame } from "@/components/star-ui/celestial-frame";
import { StarMapToc } from "@/components/star-ui/starmap-toc";
import { AscendBeacon, OrbitalFloatGroup } from "@/components/star-ui/ascend-beacon";
import { SelectionDock } from "@/components/star-ui/selection-dock";
import { SiderealTimePicker } from "@/components/star-ui/sidereal-time-picker";
import { SpectrumColorPicker } from "@/components/star-ui/spectrum-color-picker";
import { ConstellationTagsInput } from "@/components/star-ui/constellation-tags-input";
import { OrbitalCarousel } from "@/components/star-ui/orbital-carousel";
import { TelescopeImage } from "@/components/star-ui/telescope-image";
import { StarAlmanacCalendar } from "@/components/star-ui/star-almanac-calendar";
import { InlineStarEdit } from "@/components/star-ui/inline-star-edit";
import { StarLocaleProvider, useStarLocale } from "@/components/star-ui/star-locale-provider";
import { SplitFlapBoard } from "@/components/star-ui/split-flap-board";
import { CelestialLensCard } from "@/components/star-ui/celestial-lens-card";
import { HorizonExpandCard } from "@/components/star-ui/horizon-expand-card";
import { OrbitCardDeck } from "@/components/star-ui/orbit-card-deck";
import { StellarScrollStage } from "@/components/star-ui/stellar-scroll-stage";
import { ProgressiveNebulaMask } from "@/components/star-ui/progressive-nebula-mask";
import { TransmissionDeck } from "@/components/star-ui/transmission-deck";
import { HyperspaceChecklist } from "@/components/star-ui/hyperspace-checklist";
import { SpectralFocusText } from "@/components/star-ui/spectral-focus-text";
import { GeodesicMap } from "@/components/star-ui/geodesic-map";
import { ScrubToReveal } from "@/components/star-ui/scrub-to-reveal";
import { StarInput } from "@/components/star-ui/star-input";
import { LunarSlider } from "@/components/star-ui/lunar-slider";
import { OrbitTabs } from "@/components/star-ui/orbit-tabs";
import {
  StarToastProvider,
  SupernovaToaster,
  useStarToast,
} from "@/components/star-ui/supernova-toast";
import {
  StarCard,
  StarCardBody,
  StarCardFooter,
  StarCardHeader,
} from "@/components/star-ui/star-card";
import { PulsarChart } from "@/components/star-ui/pulsar-chart";
import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";

function renderWithStar(
  ui: React.ReactElement,
  motion: "standard" | "vivid" | "reduced" = "standard",
) {
  window.localStorage.setItem(
    "star-ui:prefs:v1",
    JSON.stringify({ theme: "deep-space", motionLevel: motion }),
  );
  document.documentElement.dataset.starMotion = motion;
  return render(<StarProvider defaultMotionLevel={motion}>{ui}</StarProvider>);
}

function ensureDialogPolyfill() {
  if (typeof HTMLElement !== "undefined" && !HTMLElement.prototype.scrollTo) {
    HTMLElement.prototype.scrollTo = function scrollTo(
      this: HTMLElement,
      optionsOrX?: ScrollToOptions | number,
      y?: number,
    ) {
      if (typeof optionsOrX === "object" && optionsOrX !== null) {
        if (optionsOrX.top !== undefined) this.scrollTop = optionsOrX.top;
        if (optionsOrX.left !== undefined) this.scrollLeft = optionsOrX.left;
      } else {
        if (typeof optionsOrX === "number") this.scrollLeft = optionsOrX;
        if (typeof y === "number") this.scrollTop = y;
      }
    };
  }
  if (typeof HTMLDialogElement === "undefined") return;
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
}

describe("Star UI P2 component & upgrade suite", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.starTheme = "deep-space";
    document.documentElement.dataset.starMotion = "standard";
    ensureDialogPolyfill();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // ── Layout & Interaction (7) ───────────────────────────────────────────

  it("1. StarContextMenu opens on right-click and trigger button, closes on Escape", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    renderWithStar(
      <StarContextMenu
        ariaLabel="星图上下文菜单"
        showTriggerButton
        triggerLabel="打开星图菜单"
        items={[
          { type: "item", id: "pin", label: "置顶星标", onSelect },
          { type: "separator" },
          { type: "item", id: "export", label: "导出坐标" },
        ]}
      >
        <div data-testid="ctx-target">星区画布</div>
      </StarContextMenu>,
    );

    const target = screen.getByTestId("ctx-target");
    fireEvent.contextMenu(target, { clientX: 80, clientY: 60 });
    expect(await screen.findByRole("menu", { name: "星图上下文菜单" })).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "打开星图菜单" }));
    const menuItem = await screen.findByRole("menuitem", { name: "置顶星标" });
    await user.click(menuItem);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("2. StarToolbar supports roving arrow navigation, aria-pressed on toggle only, and StarMenubar", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    const onDisabledClick = vi.fn();

    renderWithStar(
      <div>
        <StarToolbar ariaLabel="观测工具栏">
          <StarToolbarGroup ariaLabel="模式">
            <StarToolbarItem label="聚焦">聚焦</StarToolbarItem>
            <StarToolbarItem label="网格" pressed={false} onPressedChange={onPressedChange}>
              网格
            </StarToolbarItem>
            <StarToolbarItem label="锁定" disabled onClick={onDisabledClick}>
              锁定
            </StarToolbarItem>
          </StarToolbarGroup>
        </StarToolbar>
        <StarMenubar
          ariaLabel="星舰菜单栏"
          menus={[
            {
              id: "file",
              label: "档案",
              items: [{ type: "item", id: "open", label: "载入星历" }],
            },
            {
              id: "view",
              label: "视图",
              items: [{ type: "item", id: "zoom", label: "放大天球" }],
            },
          ]}
        />
      </div>,
    );

    const toolbar = screen.getByRole("toolbar", { name: "观测工具栏" });
    const focusBtn = within(toolbar).getByRole("button", { name: "聚焦" });
    const gridBtn = within(toolbar).getByRole("button", { name: "网格" });
    const lockBtn = within(toolbar).getByRole("button", { name: "锁定" });

    expect(focusBtn).not.toHaveAttribute("aria-pressed");
    expect(gridBtn).toHaveAttribute("aria-pressed", "false");
    expect(lockBtn).toHaveAttribute("aria-disabled", "true");

    focusBtn.focus();
    fireEvent.keyDown(focusBtn, { key: "ArrowRight" });
    expect(gridBtn).toHaveFocus();

    fireEvent.keyDown(gridBtn, { key: "ArrowRight" });
    expect(lockBtn).toHaveFocus();

    await user.click(gridBtn);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    await user.click(lockBtn);
    expect(onDisabledClick).not.toHaveBeenCalled();

    const menubar = screen.getByRole("menubar", { name: "星舰菜单栏" });
    expect(within(menubar).getByRole("menuitem", { name: "档案" })).toBeInTheDocument();
  });

  it("3. OrbitalSplitter exposes role=separator and responds to ArrowRight, Home, and End", () => {
    const onSizeChange = vi.fn();

    renderWithStar(
      <OrbitalSplitter
        ariaLabel="主视口分割条"
        defaultSize={50}
        minSize={20}
        maxSize={80}
        step={5}
        onSizeChange={onSizeChange}
        first={<div>左面板</div>}
        second={<div>右面板</div>}
      />,
    );

    const separator = screen.getByRole("separator", { name: "主视口分割条" });
    expect(separator).toHaveAttribute("aria-valuenow", "50");

    fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(separator).toHaveAttribute("aria-valuenow", "55");
    expect(onSizeChange).toHaveBeenLastCalledWith(55);

    fireEvent.keyDown(separator, { key: "Home" });
    expect(separator).toHaveAttribute("aria-valuenow", "20");

    fireEvent.keyDown(separator, { key: "End" });
    expect(separator).toHaveAttribute("aria-valuenow", "80");
  });

  it("4. CelestialFrame applies aspectRatio and optional reticle corner label", () => {
    const { container } = renderWithStar(
      <CelestialFrame ratio="16/9" reticle cornerLabel="CAM-04">
        <p>星云帧内容</p>
      </CelestialFrame>,
    );

    expect(screen.getByText("星云帧内容")).toBeInTheDocument();
    expect(screen.getByText("CAM-04")).toBeInTheDocument();
    const frame = container.firstElementChild as HTMLElement;
    expect(frame.style.aspectRatio).toBe("16 / 9");
  });

  it("5. StarMapToc marks active link with aria-current and invokes onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    renderWithStar(
      <StarMapToc
        activeId="sec-orbit"
        onSelect={onSelect}
        items={[
          { id: "sec-intro", label: "总览", level: 1 },
          { id: "sec-orbit", label: "轨道参数", level: 2 },
        ]}
      />,
    );

    const introLink = screen.getByRole("link", { name: "总览" });
    const orbitLink = screen.getByRole("link", { name: "轨道参数" });

    expect(orbitLink).toHaveAttribute("aria-current", "true");
    expect(introLink).not.toHaveAttribute("aria-current");

    await user.click(introLink);
    expect(onSelect).toHaveBeenCalledWith("sec-intro", expect.objectContaining({ id: "sec-intro" }));
  });

  it("6. AscendBeacon and OrbitalFloatGroup render contained controls cleanly", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    renderWithStar(
      <div className="relative h-40">
        <AscendBeacon threshold={0} contained />
        <OrbitalFloatGroup
          contained
          ariaLabel="快捷星务"
          actions={[
            { id: "scan", label: "扫描星域", icon: <span>S</span>, onSelect: onAction },
          ]}
        />
      </div>,
    );

    expect(screen.getByRole("button", { name: "返回顶部" })).toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: "快捷星务" });
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.click(screen.getByRole("button", { name: "扫描星域" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("7. SelectionDock shows when count > 0 and updates aria-live status region", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();

    const { rerender } = renderWithStar(
      <SelectionDock
        count={0}
        position="inline"
        onClear={onClear}
        actions={<button type="button">归档</button>}
      />,
    );

    expect(screen.queryByRole("region", { name: "批量操作栏" })).not.toBeInTheDocument();

    rerender(
      <StarProvider>
        <SelectionDock
          count={3}
          totalCount={10}
          position="inline"
          onClear={onClear}
          actions={<button type="button">归档</button>}
        />
      </StarProvider>,
    );

    expect(screen.getByRole("region", { name: "批量操作栏" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("已选择 3 / 10 项");

    await user.click(screen.getByRole("button", { name: "清空选择" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  // ── Forms, Media, Calendar & Locale (8) ────────────────────────────────

  it("8. SiderealTimePicker opens popover and picks a preset time", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    renderWithStar(
      <SiderealTimePicker
        label="观测时刻"
        defaultValue="20:00"
        presets={["22:30", "04:15"]}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("button", { name: "观测时刻" });
    expect(trigger).toHaveTextContent("20:00");

    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: "22:30" }));
    expect(onValueChange).toHaveBeenCalledWith("22:30");
  });

  it("9. SpectrumColorPicker updates color from swatch presets and displays hex input", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    renderWithStar(
      <SpectrumColorPicker
        label="星光色相"
        defaultValue="#7c9cff"
        presets={["#7c9cff", "#22d3ee"]}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: /星光色相/ }));
    expect(await screen.findByRole("slider", { name: /饱和度/ })).toBeInTheDocument();

    const presetBtn = screen.getByRole("button", { name: /#22d3ee/i });
    await user.click(presetBtn);
    expect(onValueChange).toHaveBeenCalledWith("#22d3ee");
  });

  it("10. ConstellationTagsInput adds on Enter, blocks IME Enter, and removes last on Backspace", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    renderWithStar(
      <ConstellationTagsInput
        label="星系标签"
        defaultValue={["猎户座"]}
        onValueChange={onValueChange}
      />,
    );

    const input = screen.getByRole("textbox", { name: "星系标签" });
    await user.type(input, "仙女座");

    // IME composing Enter must not add tag
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith(["猎户座", "仙女座"]);
    expect(screen.getByText("仙女座")).toBeInTheDocument();

    // Backspace on empty input removes last tag
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(onValueChange).toHaveBeenLastCalledWith(["猎户座"]);
  });

  it("11. OrbitalCarousel exposes roledescription=carousel and advances via next/prev buttons", async () => {
    const user = userEvent.setup();

    renderWithStar(
      <OrbitalCarousel
        ariaLabel="深空画廊"
        items={[
          { id: "s1", label: "第一帧", content: <div>幻灯片一</div> },
          { id: "s2", label: "第二帧", content: <div>幻灯片二</div> },
        ]}
      />,
    );

    const carousel = screen.getByRole("region", { name: "深空画廊" });
    expect(carousel).toHaveAttribute("aria-roledescription", "carousel");

    const dot1 = screen.getByRole("button", { name: "切换到第一帧" });
    const dot2 = screen.getByRole("button", { name: "切换到第二帧" });
    expect(dot1).toHaveAttribute("aria-current", "true");

    await user.click(screen.getByRole("button", { name: "下一张" }));
    expect(dot2).toHaveAttribute("aria-current", "true");

    await user.click(screen.getByRole("button", { name: "上一张" }));
    expect(dot1).toHaveAttribute("aria-current", "true");
  });

  it("12. TelescopeImage does not steal focus on mount and opens/closes dialog lightbox with Escape", async () => {
    const user = userEvent.setup();
    const initialButton = document.createElement("button");
    initialButton.textContent = "初始焦点";
    document.body.appendChild(initialButton);
    initialButton.focus();

    renderWithStar(
      <TelescopeImage
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='60'/%3E"
        alt="创生之柱"
      />,
    );

    expect(initialButton).toHaveFocus();
    initialButton.remove();

    const trigger = screen.getByRole("button", { name: /创生之柱/ });
    await user.click(trigger);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("open");

    const closeBtn = within(dialog).getByRole("button", { name: "关闭预览" });
    await user.click(closeBtn);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it("13. StarAlmanacCalendar renders role=grid, selects a date, and fires event click", async () => {
    const user = userEvent.setup();
    const onSelectDate = vi.fn();
    const onSelectEvent = vi.fn();

    renderWithStar(
      <StarAlmanacCalendar
        defaultMonth={new Date(2026, 11, 1)}
        onSelectDate={onSelectDate}
        onSelectEvent={onSelectEvent}
        events={[
          { id: "ev1", date: "2026-12-14", title: "双子座流星雨", tone: "accent" },
        ]}
      />,
    );

    expect(screen.getByRole("grid")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /双子座流星雨/ }));
    expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: "ev1" }));

    const cells = screen.getAllByRole("gridcell");
    expect(cells.length).toBeGreaterThanOrEqual(28);
  });

  it("14. InlineStarEdit includes current value in aria-label, saves on Enter, cancels on Escape", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    renderWithStar(
      <InlineStarEdit
        ariaLabel="任务代号"
        defaultValue="APOLLO-11"
        onSave={onSave}
      />,
    );

    const trigger = screen.getByRole("button", { name: /任务代号.*APOLLO-11/ });
    await user.click(trigger);

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "ARTEMIS-02");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSave).toHaveBeenCalledWith("ARTEMIS-02");

    await user.click(screen.getByRole("button", { name: /任务代号.*ARTEMIS-02/ }));
    const editAgain = screen.getByRole("textbox");
    await user.clear(editAgain);
    await user.type(editAgain, "ABORT");
    fireEvent.keyDown(editAgain, { key: "Escape" });

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /任务代号.*ARTEMIS-02/ })).toBeInTheDocument();
  });

  it("15. StarLocaleProvider defaults to zh-CN and switches dictionaries to en-US", () => {
    function Probe() {
      const { messages } = useStarLocale();
      return <span data-testid="confirm-label">{messages.confirm}</span>;
    }

    const { rerender } = render(<Probe />);
    expect(screen.getByTestId("confirm-label")).toHaveTextContent("确认");

    rerender(
      <StarLocaleProvider locale="en-US">
        <Probe />
      </StarLocaleProvider>,
    );
    expect(screen.getByTestId("confirm-label")).toHaveTextContent("Confirm");
  });

  // ── Creative Motion & Map (11) ─────────────────────────────────────────

  it("16. SplitFlapBoard exposes stable aria-label and updates instantly in reduced motion", () => {
    const { rerender } = renderWithStar(
      <SplitFlapBoard label="航站" value="SOL-01" length={6} />,
      "reduced",
    );

    expect(screen.getByRole("img", { name: "航站: SOL-01" })).toBeInTheDocument();

    rerender(
      <StarProvider defaultMotionLevel="reduced">
        <SplitFlapBoard label="航站" value="VEGA" length={6} />
      </StarProvider>,
    );

    expect(screen.getByRole("img", { name: "航站: VEGA" })).toBeInTheDocument();
  });

  it("17. CelestialLensCard renders content gracefully in reduced motion", () => {
    renderWithStar(
      <CelestialLensCard zoom={1.8} lensSize={120}>
        <div>星表光谱样本</div>
      </CelestialLensCard>,
      "reduced",
    );

    expect(screen.getByText("星表光谱样本")).toBeInTheDocument();
  });

  it("18. HorizonExpandCard toggles aria-expanded and keeps panel as a sibling role=region", async () => {
    const user = userEvent.setup();

    renderWithStar(
      <HorizonExpandCard
        items={[
          {
            id: "a",
            title: "脉冲星",
            description: "高速旋转的中子星",
            content: <button type="button">查看星历</button>,
          },
          {
            id: "b",
            title: "星云",
            description: "电离氢发射区",
          },
        ]}
      />,
    );

    const btnA = screen.getByRole("button", { name: /01/ });
    const btnB = screen.getByRole("button", { name: /02/ });
    expect(btnA).toHaveAttribute("aria-expanded", "true");
    expect(btnB).toHaveAttribute("aria-expanded", "false");

    const panelId = btnA.getAttribute("aria-controls")!;
    const region = document.getElementById(panelId)!;
    expect(region).toHaveAttribute("role", "region");
    expect(btnA.contains(region)).toBe(false);
    expect(within(region).getByRole("button", { name: "查看星历" })).toBeInTheDocument();

    await user.click(btnB);
    expect(btnA).toHaveAttribute("aria-expanded", "false");
    expect(btnB).toHaveAttribute("aria-expanded", "true");
  });

  it("19. OrbitCardDeck advances cards via next/prev buttons and ArrowRight key", async () => {
    const user = userEvent.setup();

    renderWithStar(
      <OrbitCardDeck
        ariaLabel="任务卡组"
        items={[
          { id: "c1", title: "深空探测器" },
          { id: "c2", title: "轨道望远镜" },
          { id: "c3", title: "引力波阵列" },
        ]}
      />,
    );

    const deck = screen.getByRole("region", { name: "任务卡组" });
    expect(deck).toHaveTextContent(/01\s*\/\s*03/);

    await user.click(screen.getByRole("button", { name: "下一张卡片" }));
    expect(deck).toHaveTextContent(/02\s*\/\s*03/);

    fireEvent.keyDown(deck, { key: "ArrowRight" });
    expect(deck).toHaveTextContent(/03\s*\/\s*03/);

    await user.click(screen.getByRole("button", { name: "上一张卡片" }));
    expect(deck).toHaveTextContent(/02\s*\/\s*03/);
  });

  it("20. StellarScrollStage switches chapter via click and marks aria-current=step", async () => {
    const user = userEvent.setup();

    renderWithStar(
      <StellarScrollStage
        height={360}
        chapters={[
          {
            id: "ch1",
            title: "星云坍缩",
            description: "分子云引力收缩",
            visual: <div>视觉阶段一</div>,
          },
          {
            id: "ch2",
            title: "主序点燃",
            description: "氢核聚变平衡",
            visual: <div>视觉阶段二</div>,
          },
        ]}
      />,
    );

    const ch1 = screen.getByRole("button", { name: /星云坍缩/ });
    const ch2 = screen.getByRole("button", { name: /主序点燃/ });
    expect(ch1).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("视觉阶段一")).toBeInTheDocument();

    await user.click(ch2);
    expect(ch2).toHaveAttribute("aria-current", "step");
    expect(await screen.findByText("视觉阶段二")).toBeInTheDocument();
  });

  it("21. ProgressiveNebulaMask renders decorative aria-hidden overlay", () => {
    const { container } = renderWithStar(
      <ProgressiveNebulaMask edge="bottom" size={64} maxBlur={10} layers={4} />,
    );

    const mask = container.firstElementChild as HTMLElement;
    expect(mask).toHaveAttribute("aria-hidden", "true");
    expect(mask).toHaveAttribute("data-edge", "bottom");
    expect(mask.style.height).toBe("64px");
  });

  it("22. TransmissionDeck uses role=group dots with aria-current and toggles pause/play", async () => {
    const user = userEvent.setup();

    renderWithStar(
      <TransmissionDeck
        autoRotate
        transmissions={[
          {
            id: "t1",
            frequency: "1420.4 MHz",
            callsign: "VOYAGER-1",
            timestamp: "UTC 12:00:01",
            signalStrength: 82,
            title: "外太阳层遥测",
            body: "信噪比良好。",
            tone: "success",
          },
          {
            id: "t2",
            frequency: "1665.0 MHz",
            callsign: "JWST-L2",
            timestamp: "UTC 12:05:10",
            signalStrength: 64,
            title: "红移光谱回传",
            body: "已完成定标。",
            tone: "info",
          },
        ]}
      />,
    );

    const dotsGroup = screen.getByRole("group", { name: "选择电报条目" });
    const dots = within(dotsGroup).getAllByRole("button");
    expect(dots[0]).toHaveAttribute("aria-current", "true");

    await user.click(dots[1]);
    expect(dots[1]).toHaveAttribute("aria-current", "true");

    const pauseBtn = screen.getByRole("button", { name: "暂停自动轮播" });
    await user.click(pauseBtn);
    expect(screen.getByRole("button", { name: "开始自动轮播" })).toBeInTheDocument();
  });

  it("23. HyperspaceChecklist toggles native checkbox and updates progress counter", async () => {
    const user = userEvent.setup();

    renderWithStar(
      <HyperspaceChecklist
        title="跃迁前检查"
        items={[
          { id: "k1", label: "主引擎预热" },
          { id: "k2", label: "偏导护盾校准" },
        ]}
      />,
    );

    const checkbox = screen.getByRole("checkbox", { name: /主引擎预热/ });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByText(/1\s*\/\s*2/)).toBeInTheDocument();
  });

  it("24. SpectralFocusText exposes sr-only fullText while animating visual words", () => {
    renderWithStar(
      <SpectralFocusText text="Deep Space Observatory" autoCycle={false} />,
    );

    expect(screen.getByText("Deep Space Observatory")).toHaveClass("sr-only");
  });

  it("25. GeodesicMap selects starport node and updates readout panel", async () => {
    const user = userEvent.setup();
    const onSelectNode = vi.fn();

    renderWithStar(<GeodesicMap onSelectNode={onSelectNode} />);

    const siriusBtn = screen.getByRole("button", { name: /Sirius/i });
    await user.click(siriusBtn);
    expect(onSelectNode).toHaveBeenCalledWith(expect.objectContaining({ id: "sirius" }));
    expect(screen.getByText("天狼星双星导航信标")).toBeInTheDocument();
  });

  it("26. ScrubToReveal exposes role=slider in scrub mode and steps with ArrowRight", () => {
    renderWithStar(
      <ScrubToReveal mode="scrub" defaultValue={30} label="星尘显影">
        <div>隐藏星图</div>
      </ScrubToReveal>,
    );

    const slider = screen.getByRole("slider", { name: "星尘显影" });
    expect(slider).toHaveAttribute("aria-valuenow", "30");

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(Number(slider.getAttribute("aria-valuenow"))).toBeGreaterThan(30);
  });

  // ── Wave 2 Upgrades (6) ────────────────────────────────────────────────

  it("27. StarInput supports passwordToggle aria-pressed and clearable button", async () => {
    const user = userEvent.setup();

    function Controlled() {
      const [val, setVal] = useState("star-secret");
      return (
        <StarInput
          label="发射密钥"
          type="password"
          size="sm"
          passwordToggle
          clearable
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onClear={() => setVal("")}
        />
      );
    }

    renderWithStar(<Controlled />);
    const input = screen.getByLabelText("发射密钥") as HTMLInputElement;
    expect(input.type).toBe("password");

    const toggle = screen.getByRole("button", { name: "显示密码" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle);
    expect(input.type).toBe("text");
    expect(screen.getByRole("button", { name: "隐藏密码" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "清空输入" }));
    expect(input.value).toBe("");
  });

  it("28. LunarSlider renders marks and dual-thumb rangeValue with non-crossing clamping", () => {
    const onRangeChange = vi.fn();

    renderWithStar(
      <LunarSlider
        label="观测窗口"
        rangeValue={[25, 75]}
        onRangeChange={onRangeChange}
        marks={[
          { value: 0, label: "起点" },
          { value: 50, label: "中点" },
          { value: 100, label: "终点" },
        ]}
      />,
    );

    expect(screen.getByText("中点")).toBeInTheDocument();
    const sliders = screen.getAllByRole("slider");
    expect(sliders).toHaveLength(2);

    // Pushing lower thumb past upper thumb clamps cleanly to upper value
    fireEvent.change(sliders[0], { target: { value: "90" } });
    expect(onRangeChange).toHaveBeenCalledWith([75, 75]);
  });

  it("29. OrbitTabs supports vertical orientation ArrowDown and sibling close button", async () => {
    const user = userEvent.setup();
    const onCloseTab = vi.fn();

    renderWithStar(
      <OrbitTabs
        orientation="vertical"
        onCloseTab={onCloseTab}
        items={[
          { id: "t1", label: "星历表", closable: true, content: <div>内容一</div> },
          { id: "t2", label: "轨道图", content: <div>内容二</div> },
        ]}
      />,
    );

    const tablist = screen.getByRole("tablist");
    expect(tablist).toHaveAttribute("aria-orientation", "vertical");

    const tab1 = screen.getByRole("tab", { name: "星历表" });
    const tab2 = screen.getByRole("tab", { name: "轨道图" });
    tab1.focus();
    fireEvent.keyDown(tab1, { key: "ArrowDown" });
    expect(tab2).toHaveFocus();

    const closeBtn = screen.getByRole("button", { name: /关闭.*星历表/ });
    expect(tab1.contains(closeBtn)).toBe(false);
    await user.click(closeBtn);
    expect(onCloseTab).toHaveBeenCalledWith("t1");
  });

  it("30. SupernovaToast promise() transitions loading to success and honors maxVisible", async () => {
    const user = userEvent.setup();

    function Demo() {
      const toast = useStarToast();
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              void toast.promise(Promise.resolve("OK-42"), {
                loading: "正在同步星历…",
                success: (res) => `同步完成：${res}`,
                error: "同步失败",
              });
            }}
          >
            启动同步
          </button>
          <button
            type="button"
            onClick={() => {
              toast.notify({ title: "通知 1" });
              toast.notify({ title: "通知 2" });
              toast.notify({ title: "通知 3" });
            }}
          >
            批量触发
          </button>
        </div>
      );
    }

    renderWithStar(
      <StarToastProvider maxVisible={2}>
        <Demo />
        <SupernovaToaster />
      </StarToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "启动同步" }));
    const toastRegion = await screen.findByRole("region", { name: "星域通知" });
    expect(await within(toastRegion).findByText("同步完成：OK-42")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "批量触发" }));
    await waitFor(() => {
      const region = screen.getByRole("region", { name: "星域通知" });
      expect(within(region).queryByText("通知 3")).toBeInTheDocument();
      expect(within(region).getAllByRole("button", { name: "关闭通知" }).length).toBeLessThanOrEqual(2);
    });
  });

  it("31. StarCard supports hoverLift and compound Header/Body/Footer slots", () => {
    const { container } = renderWithStar(
      <StarCard hoverLift>
        <StarCardHeader>星云档案</StarCardHeader>
        <StarCardBody>观测摘要</StarCardBody>
        <StarCardFooter>操作页脚</StarCardFooter>
      </StarCard>,
    );

    expect(container.firstElementChild?.className).toContain("hover:-translate-y-0.5");
    expect(screen.getByText("星云档案")).toBeInTheDocument();
    expect(screen.getByText("观测摘要")).toBeInTheDocument();
    expect(screen.getByText("操作页脚")).toBeInTheDocument();
  });

  it("32. PulsarChart renders external data series and ConstellationStepper supports error/skipped", () => {
    renderWithStar(
      <div>
        <PulsarChart
          label="外部脉冲星数据"
          data={[
            [0.1, 0.4, 0.9, 0.2],
            [0.2, 0.7, 0.3, 0.1],
          ]}
        />
        <ConstellationStepper
          currentStep={1}
          steps={[
            { id: "s1", title: "点火" },
            { id: "s2", title: "入轨", status: "error" },
            { id: "s3", title: "微调", status: "skipped" },
          ]}
        />
      </div>,
    );

    expect(screen.getByRole("img", { name: /外部脉冲星数据/ })).toBeInTheDocument();
    expect(screen.getAllByText("入轨").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /入轨.*出错/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /微调.*跳过/ }).length).toBeGreaterThan(0);
  });
});
