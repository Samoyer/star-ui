import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StarProvider } from "@/components/star-ui/star-provider";
import type { SectorTreeNode } from "@/components/star-ui/sector-file-tree";
import { SectorTreeSelect } from "@/components/star-ui/sector-tree-select";
import {
  QuadrantCascader,
  type QuadrantCascaderOption,
} from "@/components/star-ui/quadrant-cascader";
import {
  OrbitalMention,
  type OrbitalMentionEntry,
  type OrbitalMentionTrigger,
} from "@/components/star-ui/orbital-mention";
import {
  computeLineDiff,
  SpectrumDiffViewer,
} from "@/components/star-ui/spectrum-diff-viewer";
import {
  DeepSpaceInbox,
  type DeepSpaceNotification,
} from "@/components/star-ui/deep-space-inbox";
import {
  FleetAssigner,
  type FleetAssignerItem,
} from "@/components/star-ui/fleet-assigner";
import {
  OrbitalSortable,
  type OrbitalSortableItem,
} from "@/components/star-ui/orbital-sortable";
import {
  MissionKanban,
  type MissionKanbanCard,
  type MissionKanbanColumn,
} from "@/components/star-ui/mission-kanban";
import {
  StarBarChart,
  StarDonutChart,
  StarLineChart,
  StarRadarChart,
} from "@/components/star-ui/star-charts";
import {
  CATEGORY_LABELS,
  COMPONENT_REGISTRY,
} from "@/showcase/registry";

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

async function flushAnimationFrames() {
  await act(async () => {
    await new Promise<void>((resolve) => {
      if (typeof window.requestAnimationFrame === "function") {
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
      } else {
        window.setTimeout(resolve, 0);
      }
    });
  });
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  document.body.classList.remove("star-dragging-cursor");
  delete document.documentElement.dataset.starMotion;
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*                                Test Fixtures                               */
/* -------------------------------------------------------------------------- */

const SAMPLE_TREE: SectorTreeNode[] = [
  {
    id: "orion",
    label: "猎户旋臂",
    type: "folder",
    children: [
      { id: "m42", label: "M42 星云", type: "file", meta: "1,344 ly" },
      { id: "rigel", label: "参宿七", type: "file", meta: "863 ly" },
      { id: "belt-locked", label: "封锁星区", type: "file", disabled: true },
    ],
  },
  {
    id: "cygnus",
    label: "天鹅座",
    type: "folder",
    children: [
      { id: "deneb", label: "天津四", type: "file", meta: "2,616 ly" },
      { id: "vega", label: "织女星", type: "file", meta: "25 ly" },
    ],
  },
];

const SAMPLE_CASCADER: QuadrantCascaderOption[] = [
  {
    value: "milky-way",
    label: "银河系",
    children: [
      {
        value: "orion-arm",
        label: "猎户臂",
        children: [
          { value: "sol", label: "太阳系" },
          { value: "alpha-cen", label: "半人马座α" },
        ],
      },
      {
        value: "sagittarius-arm",
        label: "人马臂",
        disabled: true,
        children: [{ value: "m8", label: "礁湖星云" }],
      },
    ],
  },
  {
    value: "andromeda",
    label: "仙女座",
    children: [{ value: "ngc-224", label: "M31 核心" }],
  },
];

const MENTION_TRIGGERS: OrbitalMentionTrigger[] = [
  {
    char: "@",
    label: "值守船员",
    options: [
      { id: "cmd-lin", label: "林曜", handle: "lin", meta: "舰长" },
      { id: "eng-zhou", label: "周衡", handle: "zhou", meta: "总工" },
      { id: "off-lock", label: "休眠舱", handle: "sleep", disabled: true },
    ],
  },
  {
    char: "#",
    label: "星区频道",
    options: [
      { id: "ch-nav", label: "导航通道", handle: "nav", meta: "频道" },
      { id: "ch-alert", label: "告警广播", handle: "alert", meta: "频道" },
    ],
  },
];

const SAMPLE_NOTIFICATIONS: DeepSpaceNotification[] = [
  {
    id: "n1",
    title: "引力波异常峰",
    description: "猎户扇区检测到 4.2σ 脉冲",
    timestamp: "刚刚",
    severity: "danger",
    read: false,
    category: "雷达",
  },
  {
    id: "n2",
    title: "能源矩阵预警",
    description: "3 号反应堆输出波动",
    timestamp: "5 分钟前",
    severity: "warning",
    read: false,
    category: "动力",
  },
  {
    id: "n3",
    title: "航线校验完成",
    description: "跃迁轨道已同步至主控台",
    timestamp: "1 小时前",
    severity: "success",
    read: true,
    category: "导航",
  },
];

const SAMPLE_FLEET: FleetAssignerItem[] = [
  { id: "s1", label: "天枢号", description: "重型巡洋舰", meta: "CV-01" },
  { id: "s2", label: "天璇号", description: "侦察护卫舰", meta: "FF-02" },
  { id: "s3", label: "天玑号", description: "工程支援舰", meta: "AR-03", disabled: true },
  { id: "s4", label: "玉衡号", description: "科学观测舰", meta: "SV-04" },
];

const SAMPLE_SORTABLE: OrbitalSortableItem[] = [
  { id: "a", label: "点火自检" },
  { id: "b", label: "轨道校准" },
  { id: "c", label: "通信握手" },
];

const SAMPLE_COLUMNS: MissionKanbanColumn[] = [
  { id: "todo", title: "待办", wipLimit: 2, tone: "neutral" },
  { id: "doing", title: "进行中", wipLimit: 1, tone: "accent" },
  { id: "done", title: "已完成", tone: "emerald" },
];

const SAMPLE_CARDS: MissionKanbanCard[] = [
  { id: "c1", columnId: "todo", title: "检查推进器", priority: "high", assignee: "林曜" },
  { id: "c2", columnId: "todo", title: "同步星图", priority: "normal", assignee: "周衡" },
  { id: "c3", columnId: "doing", title: "校准光谱仪", priority: "critical", assignee: "苏澜" },
  { id: "c4", columnId: "doing", title: "复核遥测帧", priority: "low", assignee: "陈默" },
];

/* -------------------------------------------------------------------------- */
/*                            1. SectorTreeSelect                             */
/* -------------------------------------------------------------------------- */

describe("SectorTreeSelect", () => {
  it("supports single selection and updates trigger display", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <SectorTreeSelect
        label="目标星区"
        nodes={SAMPLE_TREE}
        defaultExpandedIds={["orion"]}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "目标星区" });
    await user.click(trigger);

    const tree = screen.getByRole("tree");
    expect(tree).toBeInTheDocument();

    await user.click(within(tree).getByText("M42 星云"));
    expect(onValueChange).toHaveBeenCalledWith("m42");
    expect(trigger).toHaveTextContent("M42 星云");
    await waitFor(() => {
      expect(screen.queryByRole("tree")).not.toBeInTheDocument();
    });
  });

  it("supports multi selection, maxTagCount overflow, and sibling clear button", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <SectorTreeSelect
        label="多选星区"
        nodes={SAMPLE_TREE}
        multiple
        clearable
        maxTagCount={1}
        defaultExpandedIds={["orion"]}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "多选星区" });
    await user.click(trigger);
    const tree = screen.getByRole("tree");
    await user.click(within(tree).getByText("M42 星云"));
    await user.click(within(tree).getByText("参宿七"));

    expect(onValueChange).toHaveBeenLastCalledWith(["m42", "rigel"]);
    expect(trigger).toHaveTextContent("M42 星云");
    expect(trigger).toHaveTextContent("+1");

    // Clear button must be a sibling (not nested inside combobox)
    const clearBtn = screen.getByRole("button", { name: "清空选择" });
    expect(trigger.contains(clearBtn)).toBe(false);
    await user.click(clearBtn);
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("supports checkStrategy='leaf' skipping folder and disabled IDs", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <SectorTreeSelect
        label="仅叶子"
        nodes={SAMPLE_TREE}
        multiple
        checkStrategy="leaf"
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "仅叶子" }));
    await user.click(within(screen.getByRole("tree")).getByText("猎户旋臂"));
    expect(onValueChange).toHaveBeenLastCalledWith(["m42", "rigel"]);
  });

  it("filters tree nodes and auto-expands matching branches", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <SectorTreeSelect label="搜索星区" nodes={SAMPLE_TREE} searchable />,
    );

    await user.click(screen.getByRole("combobox", { name: "搜索星区" }));
    const searchInput = screen.getByRole("searchbox");
    await user.type(searchInput, "织女");

    const tree = screen.getByRole("tree");
    expect(within(tree).getByText("天鹅座")).toBeInTheDocument();
    expect(within(tree).getByText("织女星")).toBeInTheDocument();
    expect(within(tree).queryByText("猎户旋臂")).not.toBeInTheDocument();
  });

  it("supports keyboard navigation and IME composition guard in search", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <SectorTreeSelect
        label="键盘星区"
        nodes={SAMPLE_TREE}
        searchable
        defaultExpandedIds={["orion"]}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "键盘星区" }));
    const searchInput = screen.getByRole("searchbox");
    await user.type(searchInput, "M42");

    // Enter during IME composition must NOT select
    fireEvent.keyDown(searchInput, { key: "Enter", isComposing: true });
    expect(onValueChange).not.toHaveBeenCalled();

    // Navigate inside tree via ArrowDown + Enter on the focused treeitem
    const tree = screen.getByRole("tree");
    const items = within(tree).getAllByRole("treeitem");
    act(() => {
      items[0].focus();
      fireEvent.keyDown(items[0], { key: "ArrowDown" });
    });
    expect(items[1]).toHaveTextContent("M42 星云");
    act(() => {
      fireEvent.keyDown(items[1], { key: "Enter" });
    });
    expect(onValueChange).toHaveBeenCalledWith("m42");
  });

  it("closes popover on Escape", async () => {
    const user = userEvent.setup();
    renderWithStar(<SectorTreeSelect label="ESC测试" nodes={SAMPLE_TREE} />);
    const trigger = screen.getByRole("combobox", { name: "ESC测试" });
    await user.click(trigger);
    expect(screen.getByRole("tree")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("tree"), { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("tree")).not.toBeInTheDocument();
    });
  });

  it("does not select disabled nodes on click", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <SectorTreeSelect
        label="禁用节点"
        nodes={SAMPLE_TREE}
        defaultExpandedIds={["orion"]}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "禁用节点" }));
    await user.click(within(screen.getByRole("tree")).getByText("封锁星区"));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

/* -------------------------------------------------------------------------- */
/*                            2. QuadrantCascader                             */
/* -------------------------------------------------------------------------- */

describe("QuadrantCascader", () => {
  it("supports multi-column drill-down and selects leaf path", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <QuadrantCascader
        label="星区级联"
        options={SAMPLE_CASCADER}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "星区级联" });
    await user.click(trigger);

    await user.click(within(screen.getByRole("listbox", { name: "第 1 级星区" })).getByText("银河系"));
    await user.click(within(screen.getByRole("listbox", { name: "第 2 级星区" })).getByText("猎户臂"));
    await user.click(within(screen.getByRole("listbox", { name: "第 3 级星区" })).getByText("太阳系"));

    expect(onValueChange).toHaveBeenCalledWith(
      ["milky-way", "orion-arm", "sol"],
      expect.arrayContaining([expect.objectContaining({ value: "sol" })]),
    );
    expect(trigger).toHaveTextContent("银河系 / 猎户臂 / 太阳系");
    await waitFor(() => {
      expect(screen.queryByRole("listbox", { name: "第 1 级星区" })).not.toBeInTheDocument();
    });
  });

  it("commits intermediate parent nodes when changeOnSelect is enabled", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <QuadrantCascader
        label="任意级"
        options={SAMPLE_CASCADER}
        changeOnSelect
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "任意级" }));
    await user.click(within(screen.getByRole("listbox", { name: "第 1 级星区" })).getByText("银河系"));

    expect(onValueChange).toHaveBeenCalledWith(
      ["milky-way"],
      [expect.objectContaining({ value: "milky-way" })],
    );
  });

  it("searches flattened paths with highlighted matches and clears selection", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <QuadrantCascader
        label="搜索级联"
        options={SAMPLE_CASCADER}
        searchable
        clearable
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "搜索级联" });
    await user.click(trigger);
    const searchInput = screen.getByRole("searchbox");
    await user.type(searchInput, "M31");

    const results = screen.getByRole("listbox", { name: "搜索结果" });
    const opt = within(results).getByRole("option");
    expect(opt.querySelector("mark")?.textContent).toBe("M31");

    // IME Enter must not select
    fireEvent.keyDown(searchInput, { key: "Enter", isComposing: true });
    expect(onValueChange).not.toHaveBeenCalled();

    // Non-composing Enter selects top result
    fireEvent.keyDown(searchInput, { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith(
      ["andromeda", "ngc-224"],
      expect.any(Array),
    );

    // Clear sibling button
    const clearBtn = screen.getByRole("button", { name: "清空选择" });
    expect(trigger.contains(clearBtn)).toBe(false);
    await user.click(clearBtn);
    expect(onValueChange).toHaveBeenLastCalledWith([], []);
  });

  it("supports ArrowRight, ArrowLeft, Enter, and Escape keyboard navigation", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderWithStar(
      <QuadrantCascader
        label="键盘级联"
        options={SAMPLE_CASCADER}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "键盘级联" }));
    const col1 = screen.getByRole("listbox", { name: "第 1 级星区" });
    const milkyOption = within(col1).getByRole("option", { name: /银河系/ });
    act(() => {
      milkyOption.focus();
      fireEvent.keyDown(milkyOption, { key: "ArrowRight" });
    });
    await flushAnimationFrames();

    const col2 = screen.getByRole("listbox", { name: "第 2 级星区" });
    const orionOption = within(col2).getByRole("option", { name: /猎户臂/ });
    expect(orionOption).toHaveFocus();

    act(() => {
      fireEvent.keyDown(orionOption, { key: "ArrowLeft" });
    });
    expect(milkyOption).toHaveFocus();

    act(() => {
      fireEvent.keyDown(milkyOption, { key: "ArrowRight" });
    });
    await flushAnimationFrames();

    const orionAgain = within(screen.getByRole("listbox", { name: "第 2 级星区" })).getByRole(
      "option",
      { name: /猎户臂/ },
    );
    act(() => {
      fireEvent.keyDown(orionAgain, { key: "ArrowRight" });
    });
    await flushAnimationFrames();

    const solOption = within(screen.getByRole("listbox", { name: "第 3 级星区" })).getByRole(
      "option",
      { name: /太阳系/ },
    );
    fireEvent.keyDown(solOption, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith(
      ["milky-way", "orion-arm", "sol"],
      expect.any(Array),
    );

    // Reopen and Escape
    await user.click(screen.getByRole("combobox", { name: "键盘级联" }));
    const reopened = await screen.findByRole("listbox", { name: "第 1 级星区" });
    fireEvent.keyDown(reopened, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("listbox", { name: "第 1 级星区" })).not.toBeInTheDocument();
    });
  });

  it("uses custom separator when formatting selected path", () => {
    renderWithStar(
      <QuadrantCascader
        label="自定义分隔"
        options={SAMPLE_CASCADER}
        separator=" › "
        defaultValue={["milky-way", "orion-arm", "sol"]}
      />,
    );
    expect(screen.getByRole("combobox", { name: "自定义分隔" })).toHaveTextContent(
      "银河系 › 猎户臂 › 太阳系",
    );
  });
});

/* -------------------------------------------------------------------------- */
/*                             3. OrbitalMention                              */
/* -------------------------------------------------------------------------- */

describe("OrbitalMention", () => {
  it("opens listbox for @ and # triggers, inserts handle via ArrowDown + Enter, and reports parsed mentions", async () => {
    const user = userEvent.setup();
    const onMentionsChange = vi.fn<(mentions: OrbitalMentionEntry[]) => void>();
    renderWithStar(
      <OrbitalMention
        label="指令输入框"
        triggers={MENTION_TRIGGERS}
        onMentionsChange={onMentionsChange}
      />,
    );

    const input = screen.getByRole("combobox", { name: "指令输入框" });
    await user.type(input, "@");

    const listbox = screen.getByRole("listbox", { name: "值守船员" });
    expect(within(listbox).getByText("林曜")).toBeInTheDocument();
    expect(within(listbox).getByText("周衡")).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(input).toHaveValue("@zhou ");
    await waitFor(() => {
      expect(onMentionsChange).toHaveBeenCalledWith([
        expect.objectContaining({ trigger: "@", handle: "zhou", id: "eng-zhou" }),
      ]);
    });

    // Now test `#` trigger
    await user.type(input, "#na");
    const chListbox = screen.getByRole("listbox", { name: "星区频道" });
    expect(within(chListbox).getByText("导航通道")).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Enter" });

    expect(input).toHaveValue("@zhou #nav ");
    // Mention chips strip shows both parsed mentions
    const strip = screen.getByLabelText("已引用标记");
    expect(strip).toHaveTextContent("@zhou");
    expect(strip).toHaveTextContent("#nav");
  });

  it("ignores Enter/Tab when IME is composing", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithStar(
      <OrbitalMention
        label="IME输入"
        triggers={MENTION_TRIGGERS}
        multiline={false}
        onSubmit={onSubmit}
      />,
    );

    const input = screen.getByRole("combobox", { name: "IME输入" });
    await user.type(input, "@l");
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    // IME composition Enter/Tab must not insert option or submit
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Tab", keyCode: 229 });
    expect(input).toHaveValue("@l");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits on Enter in single-line mode when listbox is closed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithStar(
      <OrbitalMention
        label="单行指令"
        triggers={MENTION_TRIGGERS}
        multiline={false}
        onSubmit={onSubmit}
      />,
    );

    const input = screen.getByRole("combobox", { name: "单行指令" });
    await user.type(input, "航向正常");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledWith("航向正常", []);
  });

  it("submits on Ctrl+Enter in multiline mode", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithStar(
      <OrbitalMention
        label="多行指令"
        triggers={MENTION_TRIGGERS}
        multiline
        onSubmit={onSubmit}
      />,
    );

    const input = screen.getByRole("combobox", { name: "多行指令" });
    await user.type(input, "日志已归档");
    fireEvent.keyDown(input, { key: "Enter", ctrlKey: true });
    expect(onSubmit).toHaveBeenCalledWith("日志已归档", []);
  });
});

/* -------------------------------------------------------------------------- */
/*                     4. SpectrumDiffViewer & computeLineDiff                */
/* -------------------------------------------------------------------------- */

describe("SpectrumDiffViewer & computeLineDiff", () => {
  it("computes exact added, removed, and unchanged lines", () => {
    const diff = computeLineDiff("a\nb\nc\n", "a\nB\nc\nd\n");
    expect(diff).toEqual([
      { type: "context", content: "a", oldLineNumber: 1, newLineNumber: 1 },
      { type: "del", content: "b", oldLineNumber: 2 },
      { type: "add", content: "B", newLineNumber: 2 },
      { type: "context", content: "c", oldLineNumber: 3, newLineNumber: 3 },
      { type: "add", content: "d", newLineNumber: 4 },
    ]);
  });

  it("handles empty inputs gracefully", () => {
    expect(computeLineDiff("", "")).toEqual([]);
  });

  it("falls back safely in O(N) for large inputs exceeding MAX_LCS_CELLS", () => {
    const makeLines = (prefix: string, count: number) =>
      Array.from({ length: count }, (_, i) => `${prefix}-${i}`).join("\n");
    const original = makeLines("old", 500);
    const modified = makeLines("new", 500);
    // 500 * 500 = 250,000 > 200,000 triggers fallback
    const diff = computeLineDiff(original, modified);
    expect(diff.length).toBe(1000);
    expect(diff.filter((l) => l.type === "del")).toHaveLength(500);
    expect(diff.filter((l) => l.type === "add")).toHaveLength(500);
  });

  it("renders stats badges, toggles Unified/Split, and expands collapsed unchanged hunks", async () => {
    const user = userEvent.setup();
    const onViewModeChange = vi.fn();
    const unchanged = Array.from({ length: 12 }, (_, i) => `const line${i} = ${i};`).join("\n");
    const original = `const top = 1;\n${unchanged}\nconst end = 0;`;
    const modified = `const top = 2;\n${unchanged}\nconst end = 0;\nconst extra = true;`;

    renderWithStar(
      <SpectrumDiffViewer
        fileName="telemetry.ts"
        original={original}
        modified={modified}
        contextLines={1}
        onViewModeChange={onViewModeChange}
      />,
    );

    expect(screen.getByLabelText("新增 2 行，删除 1 行")).toBeInTheDocument();

    const unifiedBtn = screen.getByRole("button", { name: "Unified" });
    const splitBtn = screen.getByRole("button", { name: "Split" });
    expect(unifiedBtn).toHaveAttribute("aria-pressed", "true");
    expect(splitBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(splitBtn);
    expect(onViewModeChange).toHaveBeenCalledWith("split");
    expect(splitBtn).toHaveAttribute("aria-pressed", "true");

    // Collapsed hunk button should exist and expand on click
    const expandBtn = screen.getByRole("button", { name: /展开 \d+ 行未变更/ });
    await user.click(expandBtn);
    expect(screen.getByText(/已展开 \d+ 行未变更上下文/)).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                            5. DeepSpaceInbox                               */
/* -------------------------------------------------------------------------- */

describe("DeepSpaceInbox", () => {
  it("shows unread count badge, filters tabs, marks single & all read, and dismisses to empty state", async () => {
    const user = userEvent.setup();
    renderWithStar(<DeepSpaceInbox defaultNotifications={SAMPLE_NOTIFICATIONS} />);

    const trigger = screen.getByRole("button", { name: /打开通知中心.*2/ });
    expect(trigger).toBeInTheDocument();
    await user.click(trigger);

    // Filter tabs: 全部 / 未读 / 告警
    const tablist = screen.getByRole("tablist", { name: "通知筛选" });
    await user.click(within(tablist).getByRole("tab", { name: /告警/ }));
    expect(screen.getByText("引力波异常峰")).toBeInTheDocument();
    expect(screen.getByText("能源矩阵预警")).toBeInTheDocument();
    expect(screen.queryByText("航线校验完成")).not.toBeInTheDocument();

    await user.click(within(tablist).getByRole("tab", { name: /全部/ }));
    // Mark single read
    const markReadBtns = screen.getAllByRole("button", { name: /标为已读/ });
    await user.click(markReadBtns[0]);
    expect(screen.getByRole("status")).toHaveTextContent(/已读|标为已读/);

    // Mark all read
    await user.click(screen.getByRole("button", { name: "全部标为已读" }));
    expect(screen.getByRole("status")).toHaveTextContent(/全部标为已读/);

    // Dismiss all items to DeepVoidEmpty
    const archiveButtons = screen.getAllByRole("button", { name: /归档通知/ });
    for (const btn of archiveButtons) {
      await user.click(btn);
    }
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByText("深空收件箱为空")).toBeInTheDocument();
  });

  it("opens and closes in drawer mode without stealing focus on closed mount", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <div>
        <button type="button">外部焦点</button>
        <DeepSpaceInbox
          mode="drawer"
          title="航行告警抽屉"
          defaultNotifications={SAMPLE_NOTIFICATIONS}
        />
      </div>,
    );

    const outside = screen.getByRole("button", { name: "外部焦点" });
    outside.focus();
    expect(outside).toHaveFocus();

    const trigger = screen.getByRole("button", { name: /打开通知中心/ });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("open");
    expect(within(dialog).getByText("航行告警抽屉")).toBeInTheDocument();

    // Close via drawer close button (jsdom does not synthesize native dialog cancel on Escape)
    await user.click(within(dialog).getByRole("button", { name: "关闭抽屉" }));
    expect(dialog).not.toHaveAttribute("open");
  });

  it("invokes item action callback when clicking notification action button", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    renderWithStar(
      <DeepSpaceInbox
        onAction={onAction}
        defaultNotifications={[
          { id: "act-1", title: "待审批跃迁", actionLabel: "查看航线", read: false },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /打开通知中心/ }));
    await user.click(screen.getByRole("button", { name: "查看航线" }));
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ id: "act-1" }));
  });
});

/* -------------------------------------------------------------------------- */
/*                             6. FleetAssigner                               */
/* -------------------------------------------------------------------------- */

describe("FleetAssigner", () => {
  it("filters each pane independently and supports select-all/indeterminate skipping disabled items", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithStar(
      <FleetAssigner
        items={SAMPLE_FLEET}
        defaultTargetKeys={[]}
        searchable
        showMoveAll
        onChange={onChange}
      />,
    );

    const sourceSelectAll = screen.getByRole("checkbox", { name: "全选待命舰队" }) as HTMLInputElement;
    await user.click(sourceSelectAll);
    expect(sourceSelectAll.checked).toBe(true);

    // Move selected (must exclude disabled s3)
    await user.click(screen.getByRole("button", { name: "将已选移入目标舰队" }));
    expect(onChange).toHaveBeenLastCalledWith(["s1", "s2", "s4"], "right", ["s1", "s2", "s4"]);
    expect(screen.getByRole("status")).toHaveTextContent("已将 3 项移入");

    // Search in target pane
    const targetSearch = screen.getByLabelText("搜索目标舰队");
    await user.type(targetSearch, "玉衡");
    expect(screen.getByText("玉衡号")).toBeInTheDocument();
    expect(screen.queryByText("天枢号")).not.toBeInTheDocument();

    // Clear search and move one to test indeterminate checkbox
    await user.click(screen.getByRole("button", { name: "清空目标舰队搜索" }));
    await user.click(screen.getByRole("checkbox", { name: /天枢号/ }));
    const targetSelectAll = screen.getByRole("checkbox", { name: "全选目标舰队" }) as HTMLInputElement;
    expect(targetSelectAll.indeterminate).toBe(true);

    // Move left
    await user.click(screen.getByRole("button", { name: "将已选移回待命舰队" }));
    expect(onChange).toHaveBeenLastCalledWith(["s2", "s4"], "left", ["s1"]);

    // Move all back -> target pane shows DeepVoidEmpty
    await user.click(screen.getByRole("button", { name: "将全部移回待命舰队" }));
    expect(onChange).toHaveBeenLastCalledWith([], "left", ["s2", "s4"]);
    expect(screen.getByText("目标舰队暂无单元")).toBeInTheDocument();
  });

  it("shows empty state when search yields no matches", async () => {
    const user = userEvent.setup();
    renderWithStar(<FleetAssigner items={SAMPLE_FLEET} searchable />);
    await user.type(screen.getByLabelText("搜索待命舰队"), "不存在的舰船");
    expect(screen.getByText("无匹配单元")).toBeInTheDocument();
  });

  it("moves all enabled items to target via showMoveAll right button", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithStar(
      <FleetAssigner items={SAMPLE_FLEET} defaultTargetKeys={[]} showMoveAll onChange={onChange} />,
    );
    await user.click(screen.getByRole("button", { name: "将全部移入目标舰队" }));
    expect(onChange).toHaveBeenCalledWith(["s1", "s2", "s4"], "right", ["s1", "s2", "s4"]);
  });
});

/* -------------------------------------------------------------------------- */
/*                             7. OrbitalSortable                             */
/* -------------------------------------------------------------------------- */

describe("OrbitalSortable", () => {
  function SortableHarness({
    orientation = "vertical",
    onOrderChange,
  }: {
    orientation?: "vertical" | "horizontal";
    onOrderChange?: (ids: string[]) => void;
  }) {
    const [items, setItems] = useState(SAMPLE_SORTABLE);
    return (
      <OrbitalSortable
        orientation={orientation}
        items={items}
        ariaLabel="启动序列"
        onChange={(next) => {
          setItems(next);
          onOrderChange?.(next.map((i) => i.id));
        }}
        renderItem={(item) => <span>{item.label}</span>}
      />
    );
  }

  it("reorders vertically via keyboard Space -> ArrowDown -> Space and announces politely", async () => {
    const onOrderChange = vi.fn();
    renderWithStar(<SortableHarness onOrderChange={onOrderChange} />);

    const handles = screen.getAllByRole("button");
    act(() => {
      handles[0].focus();
      fireEvent.keyDown(handles[0], { key: " " });
    });
    expect(screen.getByRole("status")).toHaveTextContent("已抓取「点火自检」");

    act(() => {
      fireEvent.keyDown(handles[0], { key: "ArrowDown" });
    });
    await flushAnimationFrames();
    expect(onOrderChange).toHaveBeenLastCalledWith(["b", "a", "c"]);

    const movedHandle = screen.getByRole("button", { name: /点火自检/ });
    act(() => {
      fireEvent.keyDown(movedHandle, { key: " " });
    });
    expect(movedHandle).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("status")).toHaveTextContent(/落位|已放/);
  });

  it("restores original order when Escape cancels keyboard drag", async () => {
    const onOrderChange = vi.fn();
    renderWithStar(<SortableHarness onOrderChange={onOrderChange} />);

    const handles = screen.getAllByRole("button");
    act(() => {
      handles[0].focus();
      fireEvent.keyDown(handles[0], { key: " " });
    });
    act(() => {
      fireEvent.keyDown(handles[0], { key: "ArrowDown" });
    });
    await flushAnimationFrames();
    expect(onOrderChange).toHaveBeenLastCalledWith(["b", "a", "c"]);

    const movedHandle = screen.getByRole("button", { name: /点火自检/ });
    act(() => {
      fireEvent.keyDown(movedHandle, { key: "Escape" });
    });
    await flushAnimationFrames();
    expect(onOrderChange).toHaveBeenLastCalledWith(["a", "b", "c"]);
    expect(screen.getByRole("button", { name: /点火自检/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("status")).toHaveTextContent(/取消/);
  });

  it("reorders horizontally via ArrowRight", async () => {
    const onOrderChange = vi.fn();
    renderWithStar(<SortableHarness orientation="horizontal" onOrderChange={onOrderChange} />);

    const handles = screen.getAllByRole("button");
    act(() => {
      handles[0].focus();
      fireEvent.keyDown(handles[0], { key: " " });
    });
    act(() => {
      fireEvent.keyDown(handles[0], { key: "ArrowRight" });
    });
    await flushAnimationFrames();

    const movedHandle = screen.getByRole("button", { name: /点火自检/ });
    act(() => {
      fireEvent.keyDown(movedHandle, { key: " " });
    });
    expect(onOrderChange).toHaveBeenLastCalledWith(["b", "a", "c"]);
  });

  it("supports reduced motion mode without dragging cursor leaks", () => {
    renderWithStar(<SortableHarness />, "reduced");
    expect(document.body.classList.contains("star-dragging-cursor")).toBe(false);
    expect(screen.getByRole("list", { name: "启动序列" })).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                              8. MissionKanban                              */
/* -------------------------------------------------------------------------- */

describe("MissionKanban", () => {
  function KanbanHarness({
    onCardsSnapshot,
    onAddCard,
  }: {
    onCardsSnapshot?: (cards: MissionKanbanCard[]) => void;
    onAddCard?: (columnId: string, title: string) => void;
  }) {
    const [cards, setCards] = useState(SAMPLE_CARDS);
    return (
      <MissionKanban
        columns={SAMPLE_COLUMNS}
        cards={cards}
        allowQuickAdd
        showWipLimit
        onCardsChange={(next) => {
          setCards(next);
          onCardsSnapshot?.(next);
        }}
        onAddCard={(colId, title) => {
          onAddCard?.(colId, title);
          setCards((prev) => [...prev, { id: `new-${prev.length}`, columnId: colId, title }]);
        }}
      />
    );
  }

  it("moves cards within a column via ArrowDown and across columns via ArrowRight", async () => {
    const onCardsSnapshot = vi.fn();
    renderWithStar(<KanbanHarness onCardsSnapshot={onCardsSnapshot} />);

    const grabBtn = screen.getByRole("button", { name: /检查推进器/ });
    act(() => {
      grabBtn.focus();
      fireEvent.keyDown(grabBtn, { key: " " });
    });
    expect(screen.getByRole("status")).toHaveTextContent("已抓取「检查推进器」");

    // Within column swap c1 <-> c2
    act(() => {
      fireEvent.keyDown(grabBtn, { key: "ArrowDown" });
    });
    await flushAnimationFrames();
    let last = onCardsSnapshot.mock.calls.at(-1)?.[0] as MissionKanbanCard[];
    expect(last.filter((c) => c.columnId === "todo").map((c) => c.id)).toEqual(["c2", "c1"]);

    // Cross column move c1 -> doing
    const inTodoHandle = screen.getByRole("button", { name: /检查推进器/ });
    act(() => {
      fireEvent.keyDown(inTodoHandle, { key: "ArrowRight" });
    });
    await flushAnimationFrames();
    last = onCardsSnapshot.mock.calls.at(-1)?.[0] as MissionKanbanCard[];
    expect(last.find((c) => c.id === "c1")?.columnId).toBe("doing");

    // Re-query the remounted handle in the destination column before dropping
    const inDoingHandle = screen.getByRole("button", { name: /检查推进器/ });
    expect(inDoingHandle).toHaveFocus();
    act(() => {
      fireEvent.keyDown(inDoingHandle, { key: " " });
    });
    expect(inDoingHandle).toHaveAttribute("aria-pressed", "false");
  });

  it("moves a card via the accessible quick column OrbitSelect", async () => {
    const user = userEvent.setup();
    const onCardsSnapshot = vi.fn();
    renderWithStar(<KanbanHarness onCardsSnapshot={onCardsSnapshot} />);

    const trigger = screen.getByRole("combobox", { name: "移动「同步星图」到列" });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "已完成" }));
    const last = onCardsSnapshot.mock.calls.at(-1)?.[0] as MissionKanbanCard[];
    expect(last.find((c) => c.id === "c2")?.columnId).toBe("done");
    expect(screen.getByRole("status")).toHaveTextContent(/已完成/);
  });

  it("displays WIP limit warning when column count exceeds wipLimit", () => {
    renderWithStar(<KanbanHarness />);
    // Column "doing" has 2 cards and wipLimit=1 -> exceeded
    const doingCol = screen.getByLabelText(/进行中 列，2 项任务，WIP 上限 1/);
    expect(doingCol).toHaveTextContent("2/1");
  });

  it("adds cards inline while guarding IME Enter composition", async () => {
    const user = userEvent.setup();
    const onAddCard = vi.fn();
    renderWithStar(<KanbanHarness onAddCard={onAddCard} />);

    const addButtons = screen.getAllByRole("button", { name: /新增任务/ });
    await user.click(addButtons[0]);

    const input = screen.getByLabelText("在「待办」新增任务");
    await user.type(input, "校准雷达");

    // IME Enter must NOT submit prematurely
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onAddCard).not.toHaveBeenCalled();

    // Regular form submit commits the task
    fireEvent.submit(input.closest("form")!);
    expect(onAddCard).toHaveBeenCalledWith("todo", "校准雷达");
    expect(screen.getByRole("status")).toHaveTextContent("校准雷达");
  });

  it("cancels inline quick-add on Escape without adding card", async () => {
    const user = userEvent.setup();
    const onAddCard = vi.fn();
    renderWithStar(<KanbanHarness onAddCard={onAddCard} />);

    await user.click(screen.getAllByRole("button", { name: /新增任务/ })[0]);
    const input = screen.getByLabelText("在「待办」新增任务");
    await user.type(input, "临时草稿");
    fireEvent.keyDown(input, { key: "Escape" });

    expect(onAddCard).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("在「待办」新增任务")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*                               9. StarCharts                                */
/* -------------------------------------------------------------------------- */

describe("StarCharts", () => {
  const categories = ["Q1", "Q2", "Q3"];
  const series = [
    { id: "uplink", label: "上行带宽", data: [120, 180, 150] },
    { id: "downlink", label: "下行带宽", data: [200, 240, 210] },
  ];

  it("renders StarBarChart grouped and stacked modes with accessible SVG", () => {
    const { rerender } = renderWithStar(
      <StarBarChart
        title="信道吞吐"
        categories={categories}
        series={series}
        showDataTableToggle
      />,
    );
    expect(screen.getByRole("img", { name: /信道吞吐/ })).toBeInTheDocument();

    rerender(
      <StarProvider>
        <StarBarChart
          title="信道吞吐堆叠"
          categories={categories}
          series={series}
          stacked
        />
      </StarProvider>,
    );
    expect(screen.getByRole("img", { name: /信道吞吐堆叠/ })).toBeInTheDocument();
  });

  it("renders StarLineChart smooth + area mode and toggles semantic data table", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <StarLineChart
        title="轨道遥测"
        categories={categories}
        series={series}
        smooth
        area
        showDataTableToggle
      />,
    );

    expect(screen.getByRole("img", { name: /轨道遥测/ })).toBeInTheDocument();

    const toggleBtn = screen.getByRole("button", { name: /数据表/ });
    await user.click(toggleBtn);
    const table = screen.getByRole("table");
    expect(within(table).getByText("轨道遥测")).toBeInTheDocument(); // <caption>
    expect(table.querySelectorAll('th[scope="col"]').length).toBeGreaterThanOrEqual(3);
    expect(table.querySelectorAll('th[scope="row"]').length).toBe(3);
  });

  it("toggles legend series visibility and resets from all-hidden empty state", async () => {
    const user = userEvent.setup();
    renderWithStar(
      <StarBarChart
        title="可切换图例"
        categories={categories}
        series={series}
        showLegend
      />,
    );

    const uplinkBtn = screen.getByRole("button", { name: /上行带宽/ });
    const downlinkBtn = screen.getByRole("button", { name: /下行带宽/ });
    expect(uplinkBtn).toHaveAttribute("aria-pressed", "true");

    await user.click(uplinkBtn);
    expect(uplinkBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(downlinkBtn);
    const resetBtn = screen.getByRole("button", { name: "显示全部序列" });
    expect(resetBtn).toBeInTheDocument();

    await user.click(resetBtn);
    expect(uplinkBtn).toHaveAttribute("aria-pressed", "true");
    expect(downlinkBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("renders StarDonutChart with center metric and StarRadarChart", () => {
    renderWithStar(
      <>
        <StarDonutChart
          title="能源占比"
          data={[
            { label: "聚变堆", value: 60 },
            { label: "太阳能", value: 40 },
          ]}
          centerLabel="总功率"
          centerValue="100 GW"
        />
        <StarRadarChart
          title="舰船性能"
          axes={[
            { id: "speed", label: "航速" },
            { id: "shield", label: "护盾" },
            { id: "sensor", label: "探测" },
            { id: "range", label: "航程" },
          ]}
          series={[{ id: "alpha", label: "天枢号", data: [85, 72, 90, 68] }]}
        />
      </>,
    );

    expect(screen.getByText("总功率")).toBeInTheDocument();
    expect(screen.getByText("100 GW")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /能源占比/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /舰船性能/ })).toBeInTheDocument();
  });

  it("renders StarDonutChart single-slice 100% pie mode without NaN geometry", () => {
    renderWithStar(
      <StarDonutChart
        title="单切片饼图"
        innerRadiusRatio={0}
        data={[{ label: "核心能源", value: 100 }]}
      />,
    );
    const svg = screen.getByRole("img", { name: /单切片饼图/ });
    expect(svg.innerHTML).not.toContain("NaN");
  });
});

/* -------------------------------------------------------------------------- */
/*                           10. Registry Integrity                           */
/* -------------------------------------------------------------------------- */

describe("COMPONENT_REGISTRY integrity (P3)", () => {
  it("contains at least 114 unique entries across 8 categories with StarCard in core", () => {
    expect(COMPONENT_REGISTRY.length).toBeGreaterThanOrEqual(114);

    const ids = new Set(COMPONENT_REGISTRY.map((entry) => entry.id));
    expect(ids.size).toBe(COMPONENT_REGISTRY.length);

    const categories = new Set(COMPONENT_REGISTRY.map((entry) => entry.category));
    expect(categories.size).toBe(8);

    expect(CATEGORY_LABELS.core).toBe("基础交互");

    const starCard = COMPONENT_REGISTRY.find(
      (entry) => entry.name === "StarCard" || entry.id === "star-card",
    );
    expect(starCard).toBeDefined();
    expect(starCard?.category).toBe("core");

    // Verify all 9 P3 entries are registered
    const p3Ids = [
      "sector-tree-select",
      "quadrant-cascader",
      "orbital-mention",
      "spectrum-diff-viewer",
      "deep-space-inbox",
      "fleet-assigner",
      "orbital-sortable",
      "mission-kanban",
      "star-charts",
    ];
    for (const id of p3Ids) {
      expect(ids).toContain(id);
    }
  });
});
