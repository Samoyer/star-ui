// @ts-expect-error -- @types/node is intentionally absent; Vitest runs in Node and resolves node:fs
import { readFileSync } from "node:fs";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import telemetryCardSrc from "@/components/star-ui/telemetry-card.tsx?raw";

const starTokensCss: string = readFileSync("src/styles/star-tokens.css", "utf8");

import { StarProvider } from "@/components/star-ui/star-provider";
import { DeepVoidEmpty, type DeepVoidEmptyPreset } from "@/components/star-ui/deep-void-empty";
import { AstrolabeDial } from "@/components/star-ui/astrolabe-dial";
import { CelestialFrame } from "@/components/star-ui/celestial-frame";
import { EphemerisSpecs } from "@/components/star-ui/ephemeris-specs";
import { StarField, StarForm } from "@/components/star-ui/star-form-field";
import { LunarSlider } from "@/components/star-ui/lunar-slider";
import { MagnitudeRating } from "@/components/star-ui/magnitude-rating";
import { HyperspaceChecklist } from "@/components/star-ui/hyperspace-checklist";
import { ConstellationTagsInput } from "@/components/star-ui/constellation-tags-input";
import { OrbitalMention, type OrbitalMentionTrigger } from "@/components/star-ui/orbital-mention";
import { StarAlmanacCalendar } from "@/components/star-ui/star-almanac-calendar";
import { SectorFileTree, type SectorTreeNode } from "@/components/star-ui/sector-file-tree";
import { TelescopeImage } from "@/components/star-ui/telescope-image";
import { PulsarUptimeStrip, type UptimeDayEntry } from "@/components/star-ui/pulsar-uptime-strip";
import { TelemetryCard } from "@/components/star-ui/telemetry-card";
import { CatalogTable, type CatalogColumn } from "@/components/star-ui/catalog-table";
import { InlineStarEdit } from "@/components/star-ui/inline-star-edit";
import { VernierNumberInput } from "@/components/star-ui/vernier-number-input";

const P8_MOTION_CLASSES = [
  "star-radar-sweep",
  "star-breathe",
  "star-shimmer-rail",
  "star-flare-burst",
  "star-alert-shake",
  "star-aperture-in",
  "star-line-draw",
  "star-step-pop",
  "star-month-slide-next",
  "star-month-slide-prev",
] as const;

function renderWithMotion(
  ui: React.ReactElement,
  motion: "standard" | "vivid" | "reduced" = "standard",
) {
  return render(
    <StarProvider defaultMotionLevel={motion} defaultSurface="glass">
      {ui}
    </StarProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.starTheme;
  delete document.documentElement.dataset.starMotion;
  delete document.documentElement.dataset.starSurface;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*                      1. star-tokens.css static audit                       */
/* -------------------------------------------------------------------------- */

describe("P8 star-tokens.css static audit", () => {
  it("defines @keyframes and CSS rules for all 10 P8 motion primitives", () => {
    for (const cls of P8_MOTION_CLASSES) {
      expect(starTokensCss, `missing @keyframes ${cls}`).toMatch(
        new RegExp(`@keyframes\\s+${cls}\\s*\\{`),
      );
      expect(starTokensCss, `missing .${cls} rule`).toMatch(
        new RegExp(`\\.${cls}\\s*\\{[^}]*animation:\\s*${cls}\\b`),
      );
    }
  });

  it("includes all 10 P8 motion classes in both [data-star-motion=\"reduced\"] and @media (prefers-reduced-motion: reduce) with zero drift", () => {
    const dataReducedIdx = starTokensCss.indexOf('[data-star-motion="reduced"]');
    const mediaReducedIdx = starTokensCss.indexOf("@media (prefers-reduced-motion: reduce)");
    const forcedColorsIdx = starTokensCss.indexOf("@media (forced-colors: active)");

    expect(dataReducedIdx).toBeGreaterThan(-1);
    expect(mediaReducedIdx).toBeGreaterThan(dataReducedIdx);
    expect(forcedColorsIdx).toBeGreaterThan(mediaReducedIdx);

    const dataReducedBlock = starTokensCss.slice(dataReducedIdx, mediaReducedIdx);
    const mediaReducedBlock = starTokensCss.slice(mediaReducedIdx, forcedColorsIdx);

    for (const cls of P8_MOTION_CLASSES) {
      const dataRe = new RegExp(`\\[data-star-motion="reduced"\\]\\s+\\.${cls}\\b`);
      const mediaRe = new RegExp(`\\.${cls}\\b`);
      expect(dataReducedBlock, `missing ${cls} in [data-star-motion="reduced"]`).toMatch(dataRe);
      expect(mediaReducedBlock, `missing ${cls} in prefers-reduced-motion`).toMatch(mediaRe);
    }

    // Verify all 10 are paired in a single animation: none; rule in both blocks
    const dataP8Rule = dataReducedBlock.match(
      /\[data-star-motion="reduced"\]\s+\.star-radar-sweep[\s\S]*?animation:\s*none;/,
    );
    const mediaP8Rule = mediaReducedBlock.match(
      /\.star-radar-sweep[\s\S]*?animation:\s*none;/,
    );
    expect(dataP8Rule).not.toBeNull();
    expect(mediaP8Rule).not.toBeNull();
    for (const cls of P8_MOTION_CLASSES) {
      expect(dataP8Rule![0]).toContain(`.${cls}`);
      expect(mediaP8Rule![0]).toContain(`.${cls}`);
    }
  });

  it("contains zero `in oklch` and zero unprefixed-only backdrop-filter declarations", () => {
    expect(starTokensCss).not.toMatch(/in[\s_]oklch/i);

    const lines = starTokensCss.split("\n");
    const unprefixedOnly: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*backdrop-filter\s*:/.test(lines[i])) {
        const context = lines.slice(Math.max(0, i - 3), Math.min(lines.length, i + 4)).join("\n");
        if (!/-webkit-backdrop-filter\s*:/.test(context)) {
          unprefixedOnly.push(`L${i + 1}: ${lines[i].trim()}`);
        }
      }
    }
    expect(unprefixedOnly).toEqual([]);
  });
});

/* -------------------------------------------------------------------------- */
/*                            2. DeepVoidEmpty                                */
/* -------------------------------------------------------------------------- */

describe("P8 DeepVoidEmpty", () => {
  const presets: Array<{
    preset: DeepVoidEmptyPreset;
    expectedClasses: string[];
  }> = [
    { preset: "search", expectedClasses: [".star-radar-sweep", ".star-breathe"] },
    { preset: "404", expectedClasses: [".star-spin-slower-rev", ".star-breathe"] },
    { preset: "empty", expectedClasses: [".star-breathe"] },
    { preset: "success", expectedClasses: [".star-breathe"] },
    { preset: "error", expectedClasses: [".star-breathe"] },
  ];

  it.each(presets)(
    "preset=$preset renders expected motion classes in standard and suppresses all in reduced",
    ({ preset, expectedClasses }) => {
      const { container, unmount } = renderWithMotion(
        <DeepVoidEmpty preset={preset} />,
        "standard",
      );
      for (const selector of expectedClasses) {
        expect(container.querySelector(selector), `${preset} should render ${selector}`).not.toBeNull();
      }
      unmount();

      const reduced = renderWithMotion(<DeepVoidEmpty preset={preset} />, "reduced");
      expect(reduced.container.querySelector(".star-radar-sweep")).toBeNull();
      expect(reduced.container.querySelector(".star-spin-slower-rev")).toBeNull();
      expect(reduced.container.querySelector(".star-breathe")).toBeNull();
    },
  );
});

/* -------------------------------------------------------------------------- */
/*                            3. AstrolabeDial                                */
/* -------------------------------------------------------------------------- */

describe("P8 AstrolabeDial", () => {
  it("keeps aria-valuenow exact across 359 -> 0 wrap and renders flare burst in standard", () => {
    function Harness() {
      const [deg, setDeg] = useState(359);
      return <AstrolabeDial value={deg} onChange={setDeg} step={1} />;
    }

    const { container } = renderWithMotion(<Harness />, "standard");
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuenow", "359");

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider).toHaveAttribute("aria-valuenow", "0");

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", "359");

    fireEvent.pointerEnter(slider);
    expect(container.querySelector(".star-breathe")).not.toBeNull();

    fireEvent.pointerDown(slider, { pointerId: 1, clientX: 100, clientY: 10 });
    expect(container.querySelector(".star-flare-burst")).not.toBeNull();
  });

  it("suppresses star flare/burst in reduced and guards throwing setPointerCapture", () => {
    const onChange = vi.fn();
    const { container } = renderWithMotion(
      <AstrolabeDial value={90} onChange={onChange} />,
      "reduced",
    );
    const slider = screen.getByRole("slider");
    Object.defineProperty(slider, "setPointerCapture", {
      configurable: true,
      value: () => {
        throw new Error("synthetic capture error");
      },
    });

    expect(() => {
      fireEvent.pointerEnter(slider);
      fireEvent.pointerDown(slider, { pointerId: 42, clientX: 120, clientY: 20 });
      fireEvent.pointerUp(slider, { pointerId: 42 });
    }).not.toThrow();

    expect(container.querySelector(".star-breathe")).toBeNull();
    expect(container.querySelector(".star-flare-burst")).toBeNull();
    expect(onChange).toHaveBeenCalled();
  });
});

/* -------------------------------------------------------------------------- */
/*                            4. CelestialFrame                               */
/* -------------------------------------------------------------------------- */

describe("P8 CelestialFrame", () => {
  it.each(["standard", "vivid"] as const)(
    "reticle renders .star-shimmer-rail and .star-breathe in %s",
    (motion) => {
      const { container } = renderWithMotion(
        <CelestialFrame reticle cornerLabel="NGC-7000">
          <div>frame content</div>
        </CelestialFrame>,
        motion,
      );
      expect(container.querySelector(".star-shimmer-rail")).not.toBeNull();
      expect(container.querySelector(".star-breathe")).not.toBeNull();
    },
  );

  it("reticle suppresses .star-shimmer-rail and .star-breathe in reduced", () => {
    const { container } = renderWithMotion(
      <CelestialFrame reticle>
        <div>frame content</div>
      </CelestialFrame>,
      "reduced",
    );
    expect(container.querySelector(".star-shimmer-rail")).toBeNull();
    expect(container.querySelector(".star-breathe")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                            5. EphemerisSpecs                               */
/* -------------------------------------------------------------------------- */

describe("P8 EphemerisSpecs", () => {
  const specs = [
    { label: "RA", value: "05h 35m 17s", mono: true },
    { label: "Dec", value: "-05° 23′ 28″", mono: true },
  ];

  it("bordered renders .star-shimmer-rail in standard and suppresses it in reduced", () => {
    const { container, unmount } = renderWithMotion(
      <EphemerisSpecs title="M42 星历" items={specs} bordered />,
      "standard",
    );
    expect(container.querySelector(".star-shimmer-rail")).not.toBeNull();
    unmount();

    const reduced = renderWithMotion(
      <EphemerisSpecs title="M42 星历" items={specs} bordered />,
      "reduced",
    );
    expect(reduced.container.querySelector(".star-shimmer-rail")).toBeNull();
  });

  it("omits .star-shimmer-rail when bordered is false", () => {
    const { container } = renderWithMotion(
      <EphemerisSpecs items={specs} bordered={false} />,
      "standard",
    );
    expect(container.querySelector(".star-shimmer-rail")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                       6. StarFormField + StarForm                          */
/* -------------------------------------------------------------------------- */

describe("P8 StarFormField & StarForm", () => {
  it("applies .star-alert-shake to inline error and errorSummary in standard", () => {
    renderWithMotion(
      <StarForm errorSummary={["请修正表单错误"]}>
        <StarField label="目标天体" error="不能为空">
          <input id="target-input" type="text" />
        </StarField>
      </StarForm>,
      "standard",
    );

    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(2);
    for (const alert of alerts) {
      expect(alert).toHaveClass("star-alert-shake");
    }
  });

  it("suppresses .star-alert-shake on inline error and errorSummary in reduced", () => {
    renderWithMotion(
      <StarForm errorSummary={["请修正表单错误"]}>
        <StarField label="目标天体" error="不能为空">
          <input id="target-input" type="text" />
        </StarField>
      </StarForm>,
      "reduced",
    );

    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(2);
    for (const alert of alerts) {
      expect(alert).not.toHaveClass("star-alert-shake");
    }
  });
});

/* -------------------------------------------------------------------------- */
/*                              7. LunarSlider                                */
/* -------------------------------------------------------------------------- */

describe("P8 LunarSlider", () => {
  it.each(["standard", "vivid"] as const)(
    "moonSphere renders .star-breathe halo in %s and mark clicks invoke onChange without throwing",
    (motion) => {
      const onChange = vi.fn();
      const { container } = renderWithMotion(
        <LunarSlider
          value={25}
          onChange={onChange}
          marks={[
            { value: 0, label: "新月" },
            { value: 50, label: "满月" },
            { value: 100, label: "朔望" },
          ]}
        />,
        motion,
      );

      expect(container.querySelector(".star-breathe")).not.toBeNull();
      expect(() => {
        fireEvent.click(screen.getByRole("button", { name: "满月" }));
      }).not.toThrow();
      expect(onChange).toHaveBeenCalledWith(50);
    },
  );

  it("suppresses .star-breathe halo in reduced", () => {
    const { container } = renderWithMotion(
      <LunarSlider
        value={50}
        onChange={vi.fn()}
        marks={[{ value: 50, label: "满月" }]}
      />,
      "reduced",
    );
    expect(container.querySelector(".star-breathe")).toBeNull();
    expect(() => {
      fireEvent.click(screen.getByRole("button", { name: "满月" }));
    }).not.toThrow();
  });
});

/* -------------------------------------------------------------------------- */
/*                            8. MagnitudeRating                              */
/* -------------------------------------------------------------------------- */

describe("P8 MagnitudeRating", () => {
  it("renders .star-flare-burst when committing a star rating in standard", () => {
    const onValueChange = vi.fn();
    const { container } = renderWithMotion(
      <MagnitudeRating defaultValue={1} onValueChange={onValueChange} />,
      "standard",
    );

    const stars = container.querySelectorAll("[data-spectral-class]");
    expect(stars.length).toBe(5);
    fireEvent.click(stars[3]);

    expect(onValueChange).toHaveBeenCalledWith(4);
    expect(container.querySelector(".star-flare-burst")).not.toBeNull();
  });

  it("suppresses .star-flare-burst when committing a star rating in reduced", () => {
    const onValueChange = vi.fn();
    const { container } = renderWithMotion(
      <MagnitudeRating defaultValue={1} onValueChange={onValueChange} />,
      "reduced",
    );

    const stars = container.querySelectorAll("[data-spectral-class]");
    fireEvent.click(stars[4]);

    expect(onValueChange).toHaveBeenCalledWith(5);
    expect(container.querySelector(".star-flare-burst")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                          9. HyperspaceChecklist                            */
/* -------------------------------------------------------------------------- */

describe("P8 HyperspaceChecklist", () => {
  const baseTasks = [
    { id: "fuel", label: "燃料加注校验" },
    { id: "nav", label: "星图导航同步" },
  ];

  it("triggers .star-flare-burst on check and sets data-all-complete + .star-shimmer-rail when all checked in standard", () => {
    const { container } = renderWithMotion(
      <HyperspaceChecklist title="航前清单" items={baseTasks} />,
      "standard",
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).not.toHaveAttribute("data-all-complete");
    expect(container.querySelector(".star-shimmer-rail")).toBeNull();

    const boxes = screen.getAllByRole("checkbox");
    fireEvent.click(boxes[0]);
    expect(container.querySelector(".star-flare-burst")).not.toBeNull();
    expect(root).not.toHaveAttribute("data-all-complete");

    fireEvent.click(boxes[1]);
    expect(root).toHaveAttribute("data-all-complete", "true");
    expect(container.querySelector(".star-shimmer-rail")).not.toBeNull();
  });

  it("sets data-all-complete without burst or shimmer rail in reduced", () => {
    const { container } = renderWithMotion(
      <HyperspaceChecklist title="航前清单" items={baseTasks} />,
      "reduced",
    );

    const root = container.firstElementChild as HTMLElement;
    const boxes = screen.getAllByRole("checkbox");
    fireEvent.click(boxes[0]);
    expect(container.querySelector(".star-flare-burst")).toBeNull();

    fireEvent.click(boxes[1]);
    expect(root).toHaveAttribute("data-all-complete", "true");
    expect(container.querySelector(".star-shimmer-rail")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                        10. ConstellationTagsInput                          */
/* -------------------------------------------------------------------------- */

describe("P8 ConstellationTagsInput", () => {
  it("adds/removes duplicate-safe tags and shakes inline error in standard", async () => {
    const user = userEvent.setup();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onValueChange = vi.fn();

    renderWithMotion(
      <ConstellationTagsInput
        label="观测标签"
        allowDuplicates
        defaultValue={["M31"]}
        onValueChange={onValueChange}
      />,
      "standard",
    );

    const input = screen.getByLabelText("观测标签");
    await user.type(input, "M31{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["M31", "M31"]);

    // Verify no duplicate-key React warnings
    const keyWarnings = errorSpy.mock.calls.filter((args) =>
      String(args[0]).includes("same key"),
    );
    expect(keyWarnings).toEqual([]);

    const removeButtons = screen.getAllByRole("button", { name: "移除标签 M31" });
    expect(removeButtons).toHaveLength(2);
    await user.click(removeButtons[0]);
    expect(onValueChange).toHaveBeenLastCalledWith(["M31"]);
  });

  it("applies .star-alert-shake on duplicate error in standard and suppresses in reduced", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithMotion(
      <ConstellationTagsInput label="星域标签" defaultValue={["Orion"]} />,
      "standard",
    );

    const input = screen.getByLabelText("星域标签");
    await user.type(input, "Orion{Enter}");
    expect(screen.getByRole("alert")).toHaveClass("star-alert-shake");
    unmount();

    renderWithMotion(
      <ConstellationTagsInput label="星域标签" defaultValue={["Orion"]} />,
      "reduced",
    );
    const reducedInput = screen.getByLabelText("星域标签");
    await user.type(reducedInput, "Orion{Enter}");
    expect(screen.getByRole("alert")).not.toHaveClass("star-alert-shake");
  });
});

/* -------------------------------------------------------------------------- */
/*                           11. OrbitalMention                               */
/* -------------------------------------------------------------------------- */

describe("P8 OrbitalMention", () => {
  const triggers: OrbitalMentionTrigger[] = [
    {
      char: "@",
      label: "舰桥成员",
      options: [
        { id: "alice", label: "Alice Chen", handle: "alice", meta: "CDR" },
        { id: "bob", label: "Bob Lin", handle: "bob", meta: "NAV" },
      ],
    },
  ];

  it.each(["standard", "reduced"] as const)(
    "opens listbox on @, highlights option, and inserts mention chip cleanly in %s",
    async (motion) => {
      const user = userEvent.setup();
      renderWithMotion(
        <OrbitalMention label="通信指令" triggers={triggers} multiline={false} />,
        motion,
      );

      const input = screen.getByRole("combobox", { name: "通信指令" });
      await user.type(input, "@");

      const listbox = await screen.findByRole("listbox");
      const options = within(listbox).getAllByRole("option");
      expect(options).toHaveLength(2);
      expect(options[0]).toHaveAttribute("aria-selected", "true");

      await user.keyboard("{ArrowDown}");
      expect(options[1]).toHaveAttribute("aria-selected", "true");

      await user.click(options[1]);
      expect(input).toHaveValue("@bob ");

      const strip = screen.getByLabelText("已引用标记");
      expect(within(strip).getByText("@bob")).toBeInTheDocument();
    },
  );
});

/* -------------------------------------------------------------------------- */
/*                        12. StarAlmanacCalendar                             */
/* -------------------------------------------------------------------------- */

describe("P8 StarAlmanacCalendar", () => {
  it("applies .star-month-slide-next, .star-month-slide-prev, and .star-aperture-in in standard", () => {
    const { container } = renderWithMotion(
      <StarAlmanacCalendar defaultMonth={new Date(2026, 5, 1)} />,
      "standard",
    );

    fireEvent.click(screen.getByRole("button", { name: "下个月" }));
    expect(container.querySelector(".star-month-slide-next")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "上个月" }));
    expect(container.querySelector(".star-month-slide-prev")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "回到今日" }));
    expect(container.querySelector(".star-aperture-in")).not.toBeNull();
  });

  it("suppresses calendar slide/aperture animations in reduced", () => {
    const { container } = renderWithMotion(
      <StarAlmanacCalendar defaultMonth={new Date(2026, 5, 1)} />,
      "reduced",
    );

    fireEvent.click(screen.getByRole("button", { name: "下个月" }));
    expect(container.querySelector(".star-month-slide-next")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "上个月" }));
    expect(container.querySelector(".star-month-slide-prev")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "回到今日" }));
    expect(container.querySelector(".star-aperture-in")).toBeNull();
  });

  it("remains crash-free when given invalid Date props or events", () => {
    expect(() =>
      renderWithMotion(
        <StarAlmanacCalendar
          month={new Date("invalid")}
          selectedDate={new Date(NaN)}
          events={[{ id: "bad", date: new Date("bad"), title: "异常日期事件" }]}
        />,
        "standard",
      ),
    ).not.toThrow();
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                           13. SectorFileTree                               */
/* -------------------------------------------------------------------------- */

describe("P8 SectorFileTree", () => {
  const treeNodes: SectorTreeNode[] = [
    {
      id: "sector-a",
      label: "Sector A",
      type: "folder",
      children: [{ id: "map-1", label: "starmap.json", type: "file" }],
    },
  ];

  it.each(["standard", "reduced"] as const)(
    "expands and collapses role=group cleanly when toggling folder in %s",
    async (motion) => {
      renderWithMotion(<SectorFileTree nodes={treeNodes} />, motion);

      const folderItem = screen.getByRole("treeitem", { name: /Sector A/ });
      expect(folderItem).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("group")).toBeNull();

      // Expand
      fireEvent.click(within(folderItem).getByText("Sector A"));
      expect(folderItem).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("group")).toBeInTheDocument();
      expect(screen.getByText("starmap.json")).toBeInTheDocument();

      // Collapse
      fireEvent.click(within(folderItem).getByText("Sector A"));
      expect(folderItem).toHaveAttribute("aria-expanded", "false");
      await waitFor(() => {
        expect(screen.queryByRole("group")).toBeNull();
      });
    },
  );
});

/* -------------------------------------------------------------------------- */
/*                           14. TelescopeImage                               */
/* -------------------------------------------------------------------------- */

describe("P8 TelescopeImage", () => {
  it("applies aperture, rotating reticle, breathing FOV dot, and band-switch flare in standard", () => {
    const { container } = renderWithMotion(
      <TelescopeImage src="/nebula.png" alt="猎户座星云" defaultReticle />,
      "standard",
    );

    const img = screen.getByRole("img", { name: "猎户座星云" });
    fireEvent.load(img);

    fireEvent.click(screen.getByRole("button", { name: "放大查看 猎户座星云" }));

    const dialog = container.querySelector("dialog")!;
    expect(dialog.querySelector(".star-aperture-in")).not.toBeNull();
    expect(dialog.querySelector(".star-spin-slower-rev")).not.toBeNull();
    expect(dialog.querySelector(".star-breathe")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "切换观测波段" }));
    expect(dialog.querySelector(".star-flare-burst")).not.toBeNull();
  });

  it("suppresses all lightbox motion classes in reduced", () => {
    const { container } = renderWithMotion(
      <TelescopeImage src="/nebula.png" alt="猎户座星云" defaultReticle />,
      "reduced",
    );

    const img = screen.getByRole("img", { name: "猎户座星云" });
    fireEvent.load(img);

    fireEvent.click(screen.getByRole("button", { name: "放大查看 猎户座星云" }));

    const dialog = container.querySelector("dialog")!;
    expect(dialog.querySelector(".star-aperture-in")).toBeNull();
    expect(dialog.querySelector(".star-spin-slower-rev")).toBeNull();
    expect(dialog.querySelector(".star-breathe")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "切换观测波段" }));
    expect(dialog.querySelector(".star-flare-burst")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*                          15. PulsarUptimeStrip                             */
/* -------------------------------------------------------------------------- */

describe("P8 PulsarUptimeStrip", () => {
  const days: UptimeDayEntry[] = [
    { date: "2026-12-01", status: "operational" },
    { date: "2026-12-02", status: "operational" },
    { date: "2026-12-03", status: "degraded" },
    { date: "2026-12-04", status: "operational" },
    { date: "2026-12-05", status: "operational" },
  ];

  it("elevates active bar and immediate neighbors on hover in standard", () => {
    renderWithMotion(<PulsarUptimeStrip name="深空网关" days={days} />, "standard");

    const group = screen.getByRole("group");
    const bars = within(group).getAllByRole("button");
    fireEvent.pointerEnter(bars[2]);

    expect(bars[2]).toHaveClass("-translate-y-[2.5px]");
    expect(bars[1]).toHaveClass("-translate-y-[1px]");
    expect(bars[3]).toHaveClass("-translate-y-[1px]");
    expect(bars[0]).not.toHaveClass("-translate-y-[1px]");
    expect(bars[4]).not.toHaveClass("-translate-y-[1px]");
  });

  it("suppresses wave elevation on hover in reduced", () => {
    renderWithMotion(<PulsarUptimeStrip name="深空网关" days={days} />, "reduced");

    const group = screen.getByRole("group");
    const bars = within(group).getAllByRole("button");
    fireEvent.pointerEnter(bars[2]);

    expect(bars[2]).not.toHaveClass("-translate-y-[2.5px]");
    expect(bars[1]).not.toHaveClass("-translate-y-[1px]");
    expect(bars[3]).not.toHaveClass("-translate-y-[1px]");
  });
});

/* -------------------------------------------------------------------------- */
/*                            16. TelemetryCard                               */
/* -------------------------------------------------------------------------- */

describe("P8 TelemetryCard", () => {
  it("renders .star-line-draw with pathLength=100 and 4-point guiding star in standard", () => {
    const { container } = renderWithMotion(
      <TelemetryCard
        label="下行带宽"
        value="4.8"
        unit="Gbps"
        trend="+12%"
        trendDirection="up"
        series={[10, 20, 30]}
      />,
      "standard",
    );

    const drawPath = container.querySelector("path.star-line-draw");
    expect(drawPath).not.toBeNull();
    expect(drawPath).toHaveAttribute("pathLength", "100");
    // 4-point diffraction star path
    expect(container.querySelector('path[d*="M 0 -5.5"]')).not.toBeNull();
    expect(container.querySelector(".star-breathe")).not.toBeNull();
  });

  it("omits .star-line-draw and .star-breathe in reduced", () => {
    const { container } = renderWithMotion(
      <TelemetryCard
        label="下行带宽"
        value="4.8"
        unit="Gbps"
        trend="-3%"
        trendDirection="down"
        series={[10, 20, 30]}
      />,
      "reduced",
    );

    expect(container.querySelector("path.star-line-draw")).toBeNull();
    expect(container.querySelector(".star-breathe")).toBeNull();
  });

  it("omits broken diagonal areaPath for single valid point series={[NaN, 12]}", () => {
    const { container } = renderWithMotion(
      <TelemetryCard label="单点采样" value="12" series={[NaN, 12]} />,
      "standard",
    );

    expect(container.querySelector("path.star-line-draw")).toBeNull();
    expect(container.querySelector('path[fill^="url(#"]')).toBeNull();
    expect(container.querySelector('path[d*="M 0 -5.5"]')).not.toBeNull();
  });

  it("uses semantic --star-success/--star-danger tokens with zero emerald/rose classes", () => {
    expect(telemetryCardSrc).not.toMatch(/\b(emerald|rose)\b/i);

    const { unmount } = renderWithMotion(
      <TelemetryCard label="上行" value="1.2" trend="+5%" trendDirection="up" />,
      "standard",
    );
    const upPill = screen.getByText("+5%").parentElement!;
    expect(upPill.className).toContain("--star-success");
    expect(upPill.className).not.toMatch(/emerald|rose/i);
    unmount();

    renderWithMotion(
      <TelemetryCard label="丢包" value="0.2" trend="-1%" trendDirection="down" />,
      "standard",
    );
    const downPill = screen.getByText("-1%").parentElement!;
    expect(downPill.className).toContain("--star-danger");
    expect(downPill.className).not.toMatch(/emerald|rose/i);
  });
});

/* -------------------------------------------------------------------------- */
/*                             17. CatalogTable                               */
/* -------------------------------------------------------------------------- */

describe("P8 CatalogTable", () => {
  interface StarRow {
    id: string;
    name: string;
    mag: number;
  }

  const columns: CatalogColumn<StarRow>[] = [
    { key: "name", header: "天体", sortable: true },
    { key: "mag", header: "星等", sortable: true, align: "right" },
  ];

  const rows: StarRow[] = [
    { id: "1", name: "Sirius", mag: -1.46 },
    { id: "2", name: "Vega", mag: 0.03 },
    { id: "3", name: "Polaris", mag: 1.98 },
    { id: "4", name: "Altair", mag: 0.77 },
  ];

  it("triggers .star-aperture-in on tbody on sort/page changes in standard and keeps valid tr children", () => {
    const { container } = renderWithMotion(
      <CatalogTable
        caption="恒星目录"
        columns={columns}
        data={rows}
        rowKey={(r) => r.id}
        pagination={{ pageSize: 2 }}
      />,
      "standard",
    );

    // No initial mount flash
    expect(container.querySelector("tbody")).not.toHaveClass("star-aperture-in");

    // Sort triggers aperture-in
    fireEvent.click(screen.getByRole("button", { name: "星等" }));
    expect(container.querySelector("tbody")).toHaveClass("star-aperture-in");

    // Strict <tr> child validation
    const trs = container.querySelectorAll("tr");
    expect(trs.length).toBeGreaterThan(0);
    for (const tr of trs) {
      for (const child of Array.from(tr.children)) {
        expect(["TD", "TH"]).toContain(child.tagName);
      }
    }

    // Page change triggers aperture-in
    fireEvent.click(screen.getByRole("button", { name: "下一页" }));
    expect(container.querySelector("tbody")).toHaveClass("star-aperture-in");
  });

  it("suppresses .star-aperture-in on tbody in reduced", () => {
    const { container } = renderWithMotion(
      <CatalogTable
        caption="恒星目录"
        columns={columns}
        data={rows}
        rowKey={(r) => r.id}
        pagination={{ pageSize: 2 }}
      />,
      "reduced",
    );

    fireEvent.click(screen.getByRole("button", { name: "星等" }));
    expect(container.querySelector("tbody")).not.toHaveClass("star-aperture-in");

    fireEvent.click(screen.getByRole("button", { name: "下一页" }));
    expect(container.querySelector("tbody")).not.toHaveClass("star-aperture-in");
  });
});

/* -------------------------------------------------------------------------- */
/*                            18. InlineStarEdit                              */
/* -------------------------------------------------------------------------- */

describe("P8 InlineStarEdit", () => {
  it("applies .star-aperture-in when entering edit mode and .star-alert-shake on validation error in standard", () => {
    const { container } = renderWithMotion(
      <InlineStarEdit
        defaultValue="NGC-224"
        onSave={vi.fn()}
        validate={(v) => (v.trim() ? null : "编号不能为空")}
      />,
      "standard",
    );

    expect(container.firstElementChild).not.toHaveClass("star-aperture-in");

    fireEvent.click(screen.getByRole("button", { name: /编辑内容/ }));
    expect(container.firstElementChild).toHaveClass("star-aperture-in");

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(screen.getByRole("alert")).toHaveClass("star-alert-shake");
  });

  it("suppresses .star-aperture-in and .star-alert-shake in reduced", () => {
    const { container } = renderWithMotion(
      <InlineStarEdit
        defaultValue="NGC-224"
        onSave={vi.fn()}
        validate={(v) => (v.trim() ? null : "编号不能为空")}
      />,
      "reduced",
    );

    fireEvent.click(screen.getByRole("button", { name: /编辑内容/ }));
    expect(container.firstElementChild).not.toHaveClass("star-aperture-in");

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(screen.getByRole("alert")).not.toHaveClass("star-alert-shake");
  });
});

/* -------------------------------------------------------------------------- */
/*                          19. VernierNumberInput                            */
/* -------------------------------------------------------------------------- */

describe("P8 VernierNumberInput", () => {
  it("applies .star-step-pop on +/- click, shifts vernier backgroundPositionX, and shakes error in standard", () => {
    const { container } = renderWithMotion(
      <VernierNumberInput
        label="曝光时间"
        defaultValue={1}
        min={0}
        max={10}
        step={1}
        error="超出标定范围"
      />,
      "standard",
    );

    const ruler = container.querySelector('[style*="repeating-linear-gradient"]') as HTMLElement;
    expect(ruler).not.toBeNull();
    const initialPosX = ruler.style.backgroundPositionX;

    fireEvent.click(screen.getByRole("button", { name: "增加" }));
    const spin = screen.getByRole("spinbutton");
    expect(spin).toHaveClass("star-step-pop");
    expect(container.querySelectorAll(".star-step-pop").length).toBeGreaterThanOrEqual(1);
    expect(ruler.style.backgroundPositionX).not.toBe(initialPosX);

    const nextPosX = ruler.style.backgroundPositionX;
    fireEvent.click(screen.getByRole("button", { name: "减少" }));
    expect(ruler.style.backgroundPositionX).not.toBe(nextPosX);

    expect(screen.getByRole("alert")).toHaveClass("star-alert-shake");
  });

  it("suppresses .star-step-pop and .star-alert-shake in reduced", () => {
    const { container } = renderWithMotion(
      <VernierNumberInput
        label="曝光时间"
        defaultValue={2}
        min={0}
        max={10}
        step={1}
        error="超出标定范围"
      />,
      "reduced",
    );

    fireEvent.click(screen.getByRole("button", { name: "增加" }));
    expect(screen.getByRole("spinbutton")).not.toHaveClass("star-step-pop");
    expect(container.querySelector(".star-step-pop")).toBeNull();
    expect(screen.getByRole("alert")).not.toHaveClass("star-alert-shake");
  });
});
