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
});
