// @ts-expect-error -- @types/node is intentionally absent; Vitest runs in Node and resolves node:fs
import { readFileSync } from "node:fs";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import indexHtml from "../../index.html?raw";
import progressiveNebulaMaskSrc from "@/components/star-ui/progressive-nebula-mask.tsx?raw";
import eclipseCoronaSrc from "@/components/star-ui/eclipse-corona.tsx?raw";
import hyperspaceWarpSrc from "@/components/star-ui/hyperspace-warp.tsx?raw";

const STORAGE_KEY = "star-ui:prefs:v1";

import {
  StarProvider,
  useStarMotion,
  useStarSurface,
  useStarTheme,
} from "@/components/star-ui/star-provider";
import { ProgressiveNebulaMask } from "@/components/star-ui/progressive-nebula-mask";
import { OrbitalLayer, useOrbitalFloating } from "@/lib/orbital-floating";
import { OrrerySchedule, type OrreryTask } from "@/components/star-ui/orrery-schedule";
import { CometScrollTrack } from "@/components/star-ui/comet-scroll-track";
import { AstrolabeDial } from "@/components/star-ui/astrolabe-dial";
import { ConstellationStepper } from "@/components/star-ui/constellation-stepper";
import { StarCommand } from "@/components/star-ui/star-command";
import { SectorTreeSelect } from "@/components/star-ui/sector-tree-select";
import { StarField, StarForm } from "@/components/star-ui/star-form-field";
import { FleetAssigner } from "@/components/star-ui/fleet-assigner";
import { ConstellationTour } from "@/components/star-ui/constellation-tour";
import { SiderealTimePicker } from "@/components/star-ui/sidereal-time-picker";
import { StarInput } from "@/components/star-ui/star-input";
import { TelemetryCard } from "@/components/star-ui/telemetry-card";
import { StarDonutChart } from "@/components/star-ui/star-charts";
import { StarAlmanacCalendar } from "@/components/star-ui/star-almanac-calendar";
import { ObservatoryStatusBoard } from "@/components/star-ui/pulsar-uptime-strip";
import { MissionResult } from "@/components/star-ui/mission-result";
import { SystemResourceMonitor } from "@/components/star-ui/compute-telemetry-bar";
import { ComponentPlayground } from "@/showcase/component-playground";
import { ShowcaseHeader } from "@/showcase/showcase-header";

function hexLuminance(hex: string): number {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
  delete document.documentElement.dataset.starSurface;
});

describe("Wave 2 Audit Fixes — Foundation & CSS", () => {
  it("StarProvider preserves both setTheme and setSurface in localStorage when called in the same tick and keeps setter identities stable", () => {
    const snapshots: Array<{
      theme: string;
      surface: string;
      motionLevel: string;
      setTheme: (v: "deep-space" | "observatory" | "nebula" | "orbital") => void;
      setSurface: (v: "void" | "glass" | "plate") => void;
      setMotionLevel: (v: "standard" | "vivid" | "reduced") => void;
    }> = [];

    function Harness() {
      const { theme, setTheme } = useStarTheme();
      const { surface, setSurface } = useStarSurface();
      const { motionLevel, setMotionLevel } = useStarMotion();
      snapshots.push({ theme, surface, motionLevel, setTheme, setSurface, setMotionLevel });
      return (
        <div>
          <span data-testid="state">{`${theme}|${surface}|${motionLevel}`}</span>
          <button
            type="button"
            onClick={() => {
              setTheme("nebula");
              setSurface("void");
            }}
          >
            batch-update
          </button>
          <button type="button" onClick={() => setMotionLevel("vivid")}>
            set-motion
          </button>
        </div>
      );
    }

    render(
      <StarProvider defaultTheme="deep-space" defaultSurface="glass" defaultMotionLevel="standard">
        <Harness />
      </StarProvider>,
    );

    const first = snapshots[0];
    fireEvent.click(screen.getByRole("button", { name: "batch-update" }));

    expect(screen.getByTestId("state")).toHaveTextContent("nebula|void|standard");
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!)).toEqual({
      theme: "nebula",
      motionLevel: "standard",
      surface: "void",
    });

    fireEvent.click(screen.getByRole("button", { name: "set-motion" }));
    const last = snapshots[snapshots.length - 1];
    expect(last.setTheme).toBe(first.setTheme);
    expect(last.setSurface).toBe(first.setSurface);
    expect(last.setMotionLevel).toBe(first.setMotionLevel);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!)).toEqual({
      theme: "nebula",
      motionLevel: "vivid",
      surface: "void",
    });
  });

  it("ProgressiveNebulaMask sets WebkitBackdropFilter immediately before backdropFilter", () => {
    const webkitIdx = progressiveNebulaMaskSrc.indexOf("WebkitBackdropFilter:");
    const stdIdx = progressiveNebulaMaskSrc.indexOf("backdropFilter:");
    expect(webkitIdx).toBeGreaterThan(-1);
    expect(stdIdx).toBeGreaterThan(webkitIdx);
    expect(stdIdx - webkitIdx).toBeLessThan(120);

    const { container } = render(<ProgressiveNebulaMask layers={3} maxBlur={10} />);
    const mask = container.querySelector('[data-edge="bottom"]');
    expect(mask).not.toBeNull();
    const layers = mask!.querySelectorAll(":scope > div");
    // 3 blur layers + 1 atmospheric tint layer
    expect(layers.length).toBe(4);
    expect(layers[0].getAttribute("style")).toContain("mask-image");
  });

  it("star-tokens.css precedes every backdrop-filter declaration with -webkit-backdrop-filter and lifts nebula/observatory faint text hexes", () => {
    const css = readFileSync("src/styles/star-tokens.css", "utf8");
    const lines = css.split(/\r?\n/);
    const matches: number[] = [];

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (/^backdrop-filter\s*:/.test(trimmed)) {
        matches.push(i);
        const prev = (lines[i - 1] ?? "").trim();
        expect(prev, `Expected -webkit-backdrop-filter before line ${i + 1}: "${trimmed}"`).toMatch(
          /^-webkit-backdrop-filter\s*:/,
        );
      }
    }
    expect(matches.length).toBeGreaterThanOrEqual(7);

    const obsBlock = css.match(/\[data-star-theme="observatory"\][\s\S]*?--star-text-faint:\s*(#[0-9a-fA-F]{3,6})/);
    const nebBlock = css.match(/\[data-star-theme="nebula"\][\s\S]*?--star-text-faint:\s*(#[0-9a-fA-F]{3,6})/);
    expect(obsBlock?.[1]).toBeTruthy();
    expect(nebBlock?.[1]).toBeTruthy();
    expect(obsBlock![1].toLowerCase()).not.toBe("#807a6b");
    expect(nebBlock![1].toLowerCase()).not.toBe("#7b7290");
    expect(hexLuminance(obsBlock![1])).toBeGreaterThan(hexLuminance("#807a6b"));
    expect(hexLuminance(nebBlock![1])).toBeGreaterThan(hexLuminance("#7b7290"));
  });

  it("index.html sets default data-star-surface=\"glass\" and restores parsed.surface pre-paint", () => {
    const html = indexHtml;
    expect(html).toMatch(/<html[^>]*data-star-surface="glass"/);
    expect(html).toContain("parsed.surface");
    expect(html).toContain('setAttribute("data-star-surface"');
  });

  it("orbital-floating ignores IME Escape composition events", () => {
    const onOpenChange = vi.fn();
    function FloatingHarness() {
      const floating = useOrbitalFloating({ open: true, onOpenChange, closeOnEscape: true });
      return (
        <div>
          <button type="button" ref={floating.setAnchorRef}>
            anchor
          </button>
          <div ref={floating.setFloatingRef} role="dialog" aria-label="floating">
            panel
          </div>
        </div>
      );
    }

    render(<FloatingHarness />);

    const imeEsc1 = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    Object.defineProperty(imeEsc1, "isComposing", { value: true });
    document.dispatchEvent(imeEsc1);
    expect(onOpenChange).not.toHaveBeenCalled();

    const imeEsc2 = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    Object.defineProperty(imeEsc2, "keyCode", { value: 229 });
    document.dispatchEvent(imeEsc2);
    expect(onOpenChange).not.toHaveBeenCalled();

    const realEsc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    document.dispatchEvent(realEsc);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("OrbitalLayer falls back cleanly without popover attribute when showPopover throws", () => {
    const originalShow = (HTMLElement.prototype as { showPopover?: () => void }).showPopover;
    const originalHide = (HTMLElement.prototype as { hidePopover?: () => void }).hidePopover;
    const originalMatches = HTMLElement.prototype.matches;

    Object.defineProperty(HTMLElement.prototype, "showPopover", {
      configurable: true,
      writable: true,
      value: vi.fn(() => {
        throw new DOMException("NotSupportedError", "NotSupportedError");
      }),
    });
    Object.defineProperty(HTMLElement.prototype, "hidePopover", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
    Object.defineProperty(HTMLElement.prototype, "matches", {
      configurable: true,
      writable: true,
      value: function (this: HTMLElement, selector: string) {
        if (selector === ":popover-open") return false;
        return originalMatches.call(this, selector);
      },
    });

    try {
      expect(() =>
        render(
          <OrbitalLayer open ariaLabel="fallback-layer">
            <span>inside</span>
          </OrbitalLayer>,
        ),
      ).not.toThrow();

      const layer = screen.getByLabelText("fallback-layer");
      expect(layer).toBeInTheDocument();
      expect(layer.hasAttribute("popover")).toBe(false);
      expect(layer.parentElement).toBe(document.body);
    } finally {
      if (originalShow === undefined) {
        delete (HTMLElement.prototype as { showPopover?: () => void }).showPopover;
      } else {
        Object.defineProperty(HTMLElement.prototype, "showPopover", {
          configurable: true,
          writable: true,
          value: originalShow,
        });
      }
      if (originalHide === undefined) {
        delete (HTMLElement.prototype as { hidePopover?: () => void }).hidePopover;
      } else {
        Object.defineProperty(HTMLElement.prototype, "hidePopover", {
          configurable: true,
          writable: true,
          value: originalHide,
        });
      }
      Object.defineProperty(HTMLElement.prototype, "matches", {
        configurable: true,
        writable: true,
        value: originalMatches,
      });
    }
  });

  it("useOrbitalFloating cancels pending focus-restore rAF on unmount", () => {
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 4242);

    let closeFn: ((opts?: { restoreFocus?: boolean }) => void) | null = null;
    function UnmountHarness() {
      const floating = useOrbitalFloating({ open: true, onOpenChange: () => {} });
      closeFn = floating.close;
      return (
        <button type="button" ref={floating.setAnchorRef}>
          anchor
        </button>
      );
    }

    const { unmount } = render(<UnmountHarness />);
    rafSpy.mockClear();
    cancelSpy.mockClear();

    act(() => {
      closeFn?.({ restoreFocus: true });
    });
    expect(rafSpy).toHaveBeenCalledTimes(1);

    unmount();
    expect(cancelSpy).toHaveBeenCalledWith(4242);
  });
});

describe("Wave 2 Audit Fixes — Shaders & Canvas", () => {
  it("EclipseCorona contains zero color-mix(in srgb inside Canvas 2D addColorStop calls", () => {
    expect(eclipseCoronaSrc).not.toMatch(/addColorStop\([\s\S]{0,120}color-mix\(\s*in srgb/);
    expect(eclipseCoronaSrc).toContain("hexToRgba(");
  });

  it("HyperspaceWarp mounts a keyed canvas for fallback2D switching and clears safetyTimerRef", () => {
    expect(hyperspaceWarpSrc).toMatch(/<canvas[\s\S]*?key=\{\s*fallback2D\s*\?/);
    expect(hyperspaceWarpSrc).toContain("safetyTimerRef");
    expect(hyperspaceWarpSrc).toMatch(/clearTimeout\(\s*safetyTimerRef\.current\s*\)/);
  });

  it("OrrerySchedule produces zero NaN in SVG transform attributes when tasks grow from 2 to 4", () => {
    const twoTasks: OrreryTask[] = [
      { id: "t1", name: "星历", cadence: "15m", periodSec: 10, phaseDeg: 10 },
      { id: "t2", name: "光谱", cadence: "1h", periodSec: 20, phaseDeg: 120 },
    ];
    const fourTasks: OrreryTask[] = [
      ...twoTasks,
      { id: "t3", name: "归档", cadence: "1d", periodSec: 30, phaseDeg: 220 },
      { id: "t4", name: "巡天", cadence: "1w", periodSec: 40 },
    ];

    const { container, rerender } = render(
      <StarProvider defaultMotionLevel="reduced">
        <OrrerySchedule tasks={twoTasks} />
      </StarProvider>,
    );

    rerender(
      <StarProvider defaultMotionLevel="reduced">
        <OrrerySchedule tasks={fourTasks} />
      </StarProvider>,
    );

    const transforms = Array.from(container.querySelectorAll("svg [transform]")).map((el) =>
      el.getAttribute("transform"),
    );
    expect(transforms.length).toBeGreaterThanOrEqual(4);
    for (const t of transforms) {
      expect(t).not.toContain("NaN");
      expect(t).not.toContain("undefined");
    }
  });

  it("CometScrollTrack in mode=\"fixed\" under reduced motion does not start an idle rAF loop", () => {
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 101);
    render(
      <StarProvider defaultMotionLevel="reduced">
        <CometScrollTrack mode="fixed" />
      </StarProvider>,
    );
    expect(rafSpy).not.toHaveBeenCalled();
  });
});

describe("Wave 2 Audit Fixes — Inputs, Overlays & A11y", () => {
  it("AstrolabeDial does not throw on pointerDown when setPointerCapture is absent or throws", () => {
    const onChange = vi.fn();
    const { rerender } = render(<AstrolabeDial value={0} onChange={onChange} label="星盘" />);
    const slider = screen.getByRole("slider", { name: "星盘" });

    // Case 1: absent setPointerCapture
    Object.defineProperty(slider, "setPointerCapture", {
      configurable: true,
      value: undefined,
    });
    expect(() => {
      fireEvent.pointerDown(slider, { clientX: 120, clientY: 50, pointerId: 1 });
    }).not.toThrow();

    // Case 2: throwing setPointerCapture
    Object.defineProperty(slider, "setPointerCapture", {
      configurable: true,
      value: () => {
        throw new DOMException("No active pointer", "NotFoundError");
      },
    });
    rerender(<AstrolabeDial value={30} onChange={onChange} label="星盘" />);
    expect(() => {
      fireEvent.pointerDown(slider, { clientX: 140, clientY: 80, pointerId: 2 });
    }).not.toThrow();
  });

  it("ConstellationStepper gives every desktop and mobile step button a non-empty accessible name", () => {
    const steps = [
      { id: "s1", title: "准备轨道", description: "校验坐标" },
      { id: "s2", title: "点火加速", status: "error" as const },
      { id: "s3", title: "跳过校正", status: "skipped" as const },
      { id: "s4", title: "入轨锁定" },
    ];
    const { container } = render(<ConstellationStepper steps={steps} currentStep={1} />);
    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons.length).toBeGreaterThanOrEqual(8); // desktop + mobile
    for (const btn of buttons) {
      expect(btn).toHaveAccessibleName();
      expect((btn.getAttribute("aria-label") || btn.textContent || "").trim().length).toBeGreaterThan(0);
    }
  });

  it("StarCommand ignores IME Enter, labels combobox, uses h2 sr-only heading, and sets option tabIndex=-1", () => {
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <StarCommand
        open
        onOpenChange={onOpenChange}
        placeholder="搜索指令"
        items={[
          { id: "cmd-1", label: "跃迁星图", group: "导航", onSelect },
          { id: "cmd-2", label: "切换主题", group: "外观", onSelect: () => {} },
        ]}
      />,
    );

    expect(document.querySelector("dialog h1")).toBeNull();
    const h2 = document.querySelector("dialog h2");
    expect(h2).not.toBeNull();

    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveAccessibleName("搜索指令");

    const options = screen.getAllByRole("option");
    expect(options.length).toBe(2);
    for (const opt of options) {
      expect(opt.getAttribute("tabindex")).toBe("-1");
    }

    fireEvent.keyDown(combobox, { key: "Enter", isComposing: true });
    fireEvent.keyDown(combobox, { key: "Enter", keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("SectorTreeSelect renders label without invalid htmlFor targeting div[role=combobox]", () => {
    const { container } = render(
      <SectorTreeSelect
        label="目标星区"
        nodes={[{ id: "alpha", label: "半人马座" }]}
      />,
    );
    const label = container.querySelector("label");
    expect(label).not.toBeNull();
    expect(label!.hasAttribute("for")).toBe(false);
    const combobox = screen.getByRole("combobox");
    expect(combobox.tagName).toBe("DIV");
    expect(combobox).toHaveAccessibleName("目标星区");
  });

  it("FleetAssigner inside StarField renders span heading instead of label, and StarForm focuses descendant of invalid group", () => {
    const onValidSubmit = vi.fn();
    const { container } = render(
      <StarForm onValidSubmit={onValidSubmit}>
        <StarField label="舰队编组" error="请至少分配一艘舰船">
          <FleetAssigner items={[{ id: "f1", label: "天狼号" }]} />
        </StarField>
        <button type="submit">提交编组</button>
      </StarForm>,
    );

    // No <label> pointing to the role="group" div
    const group = container.querySelector('[role="group"]');
    expect(group).not.toBeNull();
    const labelledById = group!.getAttribute("aria-labelledby");
    expect(labelledById).toBeTruthy();
    const headingEl = document.getElementById(labelledById!);
    expect(headingEl).not.toBeNull();
    expect(headingEl!.tagName).toBe("SPAN");

    // Submit form -> focuses a focusable descendant inside the invalid role="group"
    fireEvent.click(screen.getByRole("button", { name: "提交编组" }));
    expect(onValidSubmit).not.toHaveBeenCalled();
    expect(group!.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(group);
  });

  it("ConstellationTour traps Tab and Shift+Tab focus inside the dialog card", () => {
    render(
      <ConstellationTour
        open
        onOpenChange={() => {}}
        steps={[
          { id: "a", title: "第一步", description: "说明 A" },
          { id: "b", title: "第二步", description: "说明 B" },
        ]}
      />,
    );

    const dialog = screen.getByRole("dialog");
    const buttons = within(dialog).getAllByRole("button");
    expect(buttons.length).toBeGreaterThanOrEqual(2);
    const first = buttons[0];
    const last = buttons[buttons.length - 1];

    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("SiderealTimePicker uses roving tabIndex per column, supports AM/PM ArrowDown/ArrowUp, and ignores IME Enter in draft input", () => {
    const onValueChange = vi.fn();
    render(
      <SiderealTimePicker
        format="12h"
        defaultValue="09:30"
        onValueChange={onValueChange}
        label="观测时刻"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /观测时刻|09:30/i }));

    const listboxes = screen.getAllByRole("listbox");
    expect(listboxes.length).toBe(3); // hour, minute, AM/PM
    for (const lb of listboxes) {
      const opts = within(lb).getAllByRole("option");
      const tabZero = opts.filter((el) => el.getAttribute("tabindex") === "0");
      expect(tabZero.length).toBe(1);
    }

    const periodBox = screen.getByRole("listbox", { name: "上午或下午" });
    const amBtn = within(periodBox).getByRole("option", { name: "AM" });
    amBtn.focus();
    fireEvent.keyDown(amBtn, { key: "ArrowDown" });
    expect(onValueChange).toHaveBeenLastCalledWith("21:30");

    const pmBtn = within(periodBox).getByRole("option", { name: "PM" });
    fireEvent.keyDown(pmBtn, { key: "ArrowUp" });
    expect(onValueChange).toHaveBeenLastCalledWith("09:30");

    const draft = screen.getByRole("textbox");
    fireEvent.change(draft, { target: { value: "11:45 PM" } });
    // Clear after change (handleDraftChange auto-commits valid times); Enter while composing must be ignored
    onValueChange.mockClear();
    fireEvent.keyDown(draft, { key: "Enter", isComposing: true });
    fireEvent.keyDown(draft, { key: "Enter", keyCode: 229 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("StarInput hides clear button when readOnly and dispatches bubbling input event on uncontrolled clear", () => {
    const { rerender } = render(
      <StarInput aria-label="舰船代号" defaultValue="VOY-1" clearable readOnly />,
    );
    expect(screen.queryByRole("button", { name: "清空输入" })).toBeNull();

    rerender(<StarInput aria-label="舰船代号" defaultValue="VOY-1" clearable />);
    const input = screen.getByRole("textbox", { name: "舰船代号" }) as HTMLInputElement;
    const inputListener = vi.fn();
    input.parentElement?.addEventListener("input", inputListener);

    fireEvent.click(screen.getByRole("button", { name: "清空输入" }));
    expect(input.value).toBe("");
    expect(inputListener).toHaveBeenCalledTimes(1);
  });
});

describe("Wave 2 Audit Fixes — Data Bounds & embedded", () => {
  it("TelemetryCard renders zero NaN and zero broken L 100 38 path for empty or NaN series", () => {
    const { container, rerender } = render(
      <TelemetryCard label="通量" value="42" series={[]} />,
    );
    expect(container.querySelector("svg")).toBeNull();
    expect(container.innerHTML).not.toContain(" L 100 38");

    rerender(<TelemetryCard label="通量" value="42" series={[Number.NaN, 12]} />);
    const svg = container.querySelector("svg");
    if (svg) {
      expect(svg.outerHTML).not.toContain("NaN");
      expect(svg.outerHTML).not.toContain(" L 100 38");
    }
    expect(container.innerHTML).not.toContain(" L 100 38");
  });

  it("StarDonutChart sanitizes negative and NaN slice values with zero NaN and zero >100% text", () => {
    const { container } = render(
      <StarDonutChart
        title="能谱分布"
        data={[
          { label: "负值异常", value: -10 },
          { label: "有效段", value: 20 },
          { label: "空值", value: Number.NaN },
        ]}
      />,
    );
    expect(container.innerHTML).not.toContain("NaN");
    const pctElements = screen.getAllByText(/\d+(?:\.\d+)?%/);
    expect(pctElements.length).toBeGreaterThan(0);
    for (const el of pctElements) {
      const tokens = (el.textContent ?? "").match(/\d+(?:\.\d+)?%/g) ?? [];
      for (const token of tokens) {
        expect(Number.parseFloat(token)).toBeLessThanOrEqual(100);
      }
    }
  });

  it("StarAlmanacCalendar renders without RangeError when passed invalid Date props", () => {
    expect(() =>
      render(
        <StarAlmanacCalendar
          defaultMonth={new Date("invalid")}
          selectedDate={new Date("invalid")}
        />,
      ),
    ).not.toThrow();
  });

  it("ObservatoryStatusBoard, MissionResult, and SystemResourceMonitor omit .star-surface-panel when embedded and keep it by default", () => {
    const boardServices = [
      {
        id: "api",
        name: "遥测网关",
        days: [{ date: "2026-12-01", status: "operational" as const }],
      },
    ];
    const cpuProps = { cores: [{ id: "c0", load: 42 }] };
    const memProps = { totalGb: 64, usedGb: 24 };

    const { container: c1, rerender: r1 } = render(
      <ObservatoryStatusBoard services={boardServices} embedded />,
    );
    expect(c1.querySelector('[data-embedded="true"]')).not.toBeNull();
    expect(c1.firstElementChild?.classList.contains("star-surface-panel")).toBe(false);
    r1(<ObservatoryStatusBoard services={boardServices} />);
    expect(c1.firstElementChild?.classList.contains("star-surface-panel")).toBe(true);

    const { container: c2, rerender: r2 } = render(
      <MissionResult status="success" title="同步完成" embedded />,
    );
    expect(c2.querySelector('[data-embedded="true"]')).not.toBeNull();
    expect(c2.firstElementChild?.classList.contains("star-surface-panel")).toBe(false);
    r2(<MissionResult status="success" title="同步完成" />);
    expect(c2.firstElementChild?.classList.contains("star-surface-panel")).toBe(true);

    const { container: c3, rerender: r3 } = render(
      <SystemResourceMonitor cpu={cpuProps} memory={memProps} embedded />,
    );
    expect(c3.querySelector('[data-embedded="true"]')).not.toBeNull();
    expect(c3.firstElementChild?.classList.contains("star-surface-panel")).toBe(false);
    r3(<SystemResourceMonitor cpu={cpuProps} memory={memProps} />);
    expect(c3.firstElementChild?.classList.contains("star-surface-panel")).toBe(true);
  });
});

describe("Wave 2 Audit Fixes — Showcase", () => {
  it("ComponentPlayground boolean controls expose accessible names via EclipseSwitch", () => {
    render(
      <StarProvider defaultMotionLevel="reduced">
        <ComponentPlayground />
      </StarProvider>,
    );
    const switches = screen.getAllByRole("switch");
    expect(switches.length).toBeGreaterThan(0);
    for (const sw of switches) {
      expect(sw).toHaveAccessibleName();
    }
  });

  it("ShowcaseHeader mobile drawer exposes radiogroup, radio, and aria-checked for theme and motion selectors", () => {
    render(
      <StarProvider defaultTheme="deep-space" defaultMotionLevel="standard">
        <ShowcaseHeader onOpenCommand={() => {}} />
      </StarProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "展开菜单" }));

    const mobileNav = screen.getByRole("navigation", { name: "移动端导航" });
    const mobileDrawer = mobileNav.parentElement!;

    const themeGroup = within(mobileDrawer).getByRole("radiogroup", { name: "星域主题" });
    const themeRadios = within(themeGroup).getAllByRole("radio");
    expect(themeRadios.length).toBe(4);
    expect(themeRadios.filter((el) => el.getAttribute("aria-checked") === "true").length).toBe(1);

    const motionGroup = within(mobileDrawer).getByRole("radiogroup", { name: "动效强度" });
    const motionRadios = within(motionGroup).getAllByRole("radio");
    expect(motionRadios.length).toBe(3);
    expect(motionRadios.filter((el) => el.getAttribute("aria-checked") === "true").length).toBe(1);
  });
});
