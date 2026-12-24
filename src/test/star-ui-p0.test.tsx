import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { StarProvider } from "@/components/star-ui/star-provider";
import { CoronaPopover } from "@/components/star-ui/corona-popover";
import { StarTooltip } from "@/components/star-ui/star-tooltip";
import { StarField, StarForm } from "@/components/star-ui/star-form-field";
import { StarInput } from "@/components/star-ui/star-input";
import {
  ConstellationCheckbox,
  ConstellationCheckboxGroup,
} from "@/components/star-ui/constellation-checkbox";
import { OrbitalRadioGroup } from "@/components/star-ui/orbital-radio-group";
import { StarTextarea } from "@/components/star-ui/star-textarea";
import { OrbitNativeSelect, OrbitSelect } from "@/components/star-ui/orbit-select";
import { PhaseSegmented, StarToggle } from "@/components/star-ui/phase-segmented";
import { StarMenu } from "@/components/star-ui/star-menu";
import { AirlockDrawer } from "@/components/star-ui/airlock-drawer";
import { WarpAlertDialog, WarpDialog } from "@/components/star-ui/warp-dialog";
import { BeaconAlert } from "@/components/star-ui/beacon-alert";
import { NebulaSkeleton, NebulaSkeletonRow } from "@/components/star-ui/nebula-skeleton";
import { DeepVoidEmpty } from "@/components/star-ui/deep-void-empty";
import { ParallaxAccordion, StarCollapsible } from "@/components/star-ui/parallax-accordion";
import { LaunchCodeInput } from "@/components/star-ui/launch-code-input";
import { CatalogTable, type CatalogColumn } from "@/components/star-ui/catalog-table";
import { OrbitPagination } from "@/components/star-ui/orbit-pagination";
import { ConstellationBreadcrumb } from "@/components/star-ui/constellation-breadcrumb";
import { BridgeSidebar, StarNavMenu } from "@/components/star-ui/bridge-sidebar";
import { StarfieldCombobox } from "@/components/star-ui/starfield-combobox";
import { VernierNumberInput } from "@/components/star-ui/vernier-number-input";
import { EphemerisPicker, type EphemerisRange } from "@/components/star-ui/ephemeris-picker";
import { StarButton } from "@/components/star-ui/star-button";
import { StarButtonGroup, StarCopyButton } from "@/components/star-ui/star-button-group";

describe("Star UI P0 component suite", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.starTheme = "deep-space";
    document.documentElement.dataset.starMotion = "standard";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. CoronaPopover opens on trigger click, closes on outside click, and restores focus on Escape", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <div>
          <CoronaPopover trigger={<button type="button">打开星冕</button>}>
            <p>星冕浮层内容</p>
          </CoronaPopover>
          <button type="button">外部区域</button>
        </div>
      </StarProvider>,
    );

    const trigger = screen.getByRole("button", { name: "打开星冕" });
    await user.click(trigger);
    expect(screen.getByRole("dialog")).toHaveTextContent("星冕浮层内容");

    await user.click(screen.getByRole("button", { name: "外部区域" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("2. StarTooltip opens immediately on focus, dismisses on Escape, and portals out of overflow-hidden", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <StarProvider>
        <div className="overflow-hidden" data-testid="clipped-box">
          <StarTooltip content="星轨坐标说明">
            <button type="button">坐标按钮</button>
          </StarTooltip>
        </div>
      </StarProvider>,
    );

    const trigger = screen.getByRole("button", { name: "坐标按钮" });
    act(() => {
      trigger.focus();
    });

    const tooltip = screen.getByRole("tooltip");
    expect(tooltip).toHaveTextContent("星轨坐标说明");
    const clippedBox = container.querySelector('[data-testid="clipped-box"]');
    expect(clippedBox?.contains(tooltip)).toBe(false);
    expect(document.body.contains(tooltip)).toBe(true);

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });

  it("3. StarField + StarForm associates ARIA metadata and focuses the first invalid control on submit", async () => {
    const user = userEvent.setup();
    const onValidSubmit = vi.fn();

    render(
      <StarProvider>
        <StarForm onValidSubmit={onValidSubmit}>
          <StarField label="舰船代号" error="代号不能为空" required>
            <StarInput name="ship" />
          </StarField>
          <StarField label="任务日志" description="请输入观测摘要">
            <StarTextarea name="log" />
          </StarField>
          <button type="submit">提交指令</button>
        </StarForm>
      </StarProvider>,
    );

    const shipInput = screen.getByLabelText(/舰船代号/);
    const logTextarea = screen.getByLabelText(/任务日志/);
    const err = screen.getByRole("alert");

    expect(shipInput).toHaveAttribute("aria-invalid", "true");
    expect(shipInput).toHaveAttribute("aria-describedby", expect.stringContaining(err.id));
    expect(logTextarea).toHaveAttribute("aria-describedby");

    await user.click(screen.getByRole("button", { name: "提交指令" }));
    expect(onValidSubmit).not.toHaveBeenCalled();
    expect(shipInput).toHaveFocus();
  });

  it("4. ConstellationCheckbox handles checked, indeterminate DOM sync, and group multi-select", async () => {
    const user = userEvent.setup();
    const onGroupChange = vi.fn();

    const { rerender } = render(
      <StarProvider>
        <ConstellationCheckbox label="全选星域" checked="indeterminate" onCheckedChange={() => {}} />
      </StarProvider>,
    );

    const indBox = screen.getByLabelText("全选星域") as HTMLInputElement;
    expect(indBox.indeterminate).toBe(true);
    expect(indBox).toHaveAttribute("aria-checked", "mixed");

    rerender(
      <StarProvider>
        <ConstellationCheckboxGroup
          label="观测波段"
          defaultValue={["optical"]}
          onValueChange={onGroupChange}
          options={[
            { value: "optical", label: "可见光" },
            { value: "radio", label: "射电" },
            { value: "xray", label: "X 射线" },
          ]}
        />
      </StarProvider>,
    );

    const optical = screen.getByLabelText("可见光");
    const radio = screen.getByLabelText("射电");
    expect(optical).toBeChecked();
    expect(radio).not.toBeChecked();

    await user.click(radio);
    expect(radio).toBeChecked();
    expect(onGroupChange).toHaveBeenCalledWith(["optical", "radio"]);
  });

  it("5. OrbitalRadioGroup exposes radiogroup semantics and navigates via arrow keys", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <StarProvider>
        <OrbitalRadioGroup
          label="推进模式"
          defaultValue="ion"
          onValueChange={onValueChange}
          options={[
            { value: "ion", label: "离子推进" },
            { value: "fusion", label: "聚变引擎" },
            { value: "warp", label: "曲速跃迁" },
          ]}
        />
      </StarProvider>,
    );

    expect(screen.getByRole("radiogroup", { name: "推进模式" })).toBeInTheDocument();
    const ion = screen.getByRole("radio", { name: "离子推进" });
    ion.focus();
    await user.keyboard("{ArrowDown}");
    const fusion = screen.getByRole("radio", { name: "聚变引擎" });
    expect(fusion).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith("fusion");
  });

  it("6. StarTextarea shows font-star-mono telemetry counter and error state", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <StarTextarea
          label="遥测备注"
          maxLength={10}
          showCount
          error="超出安全字符预算"
        />
      </StarProvider>,
    );

    const textarea = screen.getByLabelText("遥测备注");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("超出安全字符预算");
    expect(screen.getByText("0 / 10")).toHaveClass("font-star-mono");

    await user.type(textarea, "123456789");
    expect(screen.getByText("9 / 10")).toBeInTheDocument();
  });

  it("7. OrbitSelect supports keyboard open, skips disabled, typeahead, clearable, and OrbitNativeSelect", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <StarProvider>
        <div>
          <OrbitSelect
            label="目标星系"
            clearable
            onValueChange={onValueChange}
            options={[
              { value: "alpha", label: "Alpha 星系" },
              { value: "beta", label: "Beta 禁航区", disabled: true },
              { value: "gamma", label: "Gamma 枢纽" },
              { value: "vega", label: "Vega 天琴座" },
            ]}
          />
          <OrbitNativeSelect
            label="原生通道"
            defaultValue="b"
            options={[
              { value: "a", label: "通道 A" },
              { value: "b", label: "通道 B" },
            ]}
          />
        </div>
      </StarProvider>,
    );

    const combo = screen.getByRole("combobox", { name: "目标星系" });
    combo.focus();
    await user.keyboard("{ArrowDown}");
    expect(combo).toHaveAttribute("aria-expanded", "true");

    // First enabled is Alpha; ArrowDown skips disabled Beta -> Gamma
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("gamma");
    expect(combo).toHaveTextContent("Gamma 枢纽");

    // Typeahead opens & selects Vega
    await user.keyboard("v");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("vega");

    // Clearable button resets value
    await user.click(screen.getByRole("button", { name: "清除选择" }));
    expect(onValueChange).toHaveBeenCalledWith("");

    expect(screen.getByLabelText("原生通道")).toHaveValue("b");
  });

  it("8. PhaseSegmented supports single radiogroup roving keys, multiple group toggles, and StarToggle", async () => {
    const user = userEvent.setup();
    const onSingle = vi.fn();
    const onMulti = vi.fn();
    const onToggle = vi.fn();

    render(
      <StarProvider>
        <div>
          <PhaseSegmented
            ariaLabel="观测模式"
            defaultValue="day"
            onValueChange={onSingle}
            items={[
              { value: "day", label: "白昼" },
              { value: "dusk", label: "暮光" },
              { value: "night", label: "深夜" },
            ]}
          />
          <PhaseSegmented
            type="multiple"
            ariaLabel="叠加图层"
            defaultValue={["grid"]}
            onValueChange={onMulti}
            items={[
              { value: "grid", label: "经纬网" },
              { value: "names", label: "星名" },
            ]}
          />
          <StarToggle onPressedChange={onToggle}>锁定北极</StarToggle>
        </div>
      </StarProvider>,
    );

    const radioGroup = screen.getByRole("radiogroup", { name: "观测模式" });
    const dayRadio = within(radioGroup).getByRole("radio", { name: "白昼" });
    dayRadio.focus();
    await user.keyboard("{ArrowRight}");
    expect(within(radioGroup).getByRole("radio", { name: "暮光" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(onSingle).toHaveBeenCalledWith("dusk");

    const group = screen.getByRole("group", { name: "叠加图层" });
    const namesBtn = within(group).getByRole("button", { name: "星名" });
    await user.click(namesBtn);
    expect(namesBtn).toHaveAttribute("aria-pressed", "true");
    expect(onMulti).toHaveBeenCalledWith(["grid", "names"]);

    const toggle = screen.getByRole("button", { name: "锁定北极" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it("9. StarMenu supports keyboard open, submenu ArrowRight/Escape isolation, and checkbox Space/Enter rules", async () => {
    const user = userEvent.setup();
    function MenuHost() {
      const [checked, setChecked] = useState(false);
      return (
        <StarMenu
          trigger={<button type="button">指令菜单</button>}
          items={[
            { type: "item", id: "scan", label: "开始扫描" },
            {
              type: "checkbox",
              id: "grid",
              label: "显示星格",
              checked,
              onCheckedChange: setChecked,
            },
            {
              type: "submenu",
              id: "more",
              label: "高级选项",
              items: [{ type: "item", id: "export", label: "导出星图" }],
            },
          ]}
        />
      );
    }

    render(
      <StarProvider>
        <MenuHost />
      </StarProvider>,
    );

    const trigger = screen.getByRole("button", { name: "指令菜单" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    const scanItem = await screen.findByRole("menuitem", { name: "开始扫描" });
    await waitFor(() => expect(scanItem).toHaveFocus());

    // ArrowDown to checkbox; Space toggles keeping menu open
    await user.keyboard("{ArrowDown}");
    const gridCheckbox = screen.getByRole("menuitemcheckbox", { name: "显示星格" });
    expect(gridCheckbox).toHaveFocus();
    await user.keyboard(" ");
    expect(gridCheckbox).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    // ArrowDown to submenu; ArrowRight opens submenu; Escape closes ONLY submenu
    await user.keyboard("{ArrowDown}");
    const subTrigger = screen.getByRole("menuitem", { name: "高级选项" });
    expect(subTrigger).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    const exportItem = await screen.findByRole("menuitem", { name: "导出星图" });
    await waitFor(() => expect(exportItem).toHaveFocus());

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menuitem", { name: "导出星图" })).not.toBeInTheDocument());
    expect(subTrigger).toBeInTheDocument();
    await waitFor(() => expect(subTrigger).toHaveFocus());

    // ArrowUp back to checkbox; Enter toggles AND closes menu
    await user.keyboard("{ArrowUp}");
    expect(gridCheckbox).toHaveFocus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  });

  it("10. AirlockDrawer opens and closes native <dialog> via 关闭抽屉 button", async () => {
    const user = userEvent.setup();
    function DrawerHost() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>打开气闸</button>
          <AirlockDrawer open={open} onOpenChange={setOpen} title="气闸舱设置">
            <p>压力平衡完成</p>
          </AirlockDrawer>
        </>
      );
    }

    render(
      <StarProvider>
        <DrawerHost />
      </StarProvider>,
    );

    await user.click(screen.getByRole("button", { name: "打开气闸" }));
    const drawer = screen.getByRole("dialog", { name: "气闸舱设置" });
    expect(drawer).toHaveAttribute("open");
    expect(screen.getByText("压力平衡完成")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "关闭抽屉" }));
    expect(drawer).not.toHaveAttribute("open");
  });

  it("11. WarpDialog variant=alert and WarpAlertDialog use alertdialog and ignore backdrop clicks", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    function AlertHost() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <WarpDialog open={false} onOpenChange={() => {}} variant="alert" title="隐藏警报">
            <p>hidden</p>
          </WarpDialog>
          <WarpAlertDialog
            open={open}
            onOpenChange={setOpen}
            title="销毁航标"
            description="此操作不可撤销"
            tone="danger"
            confirmLabel="确认销毁"
            onConfirm={onConfirm}
          />
        </>
      );
    }

    render(
      <StarProvider>
        <AlertHost />
      </StarProvider>,
    );

    const alertDialog = screen.getByRole("alertdialog", { name: "销毁航标" });
    expect(alertDialog).toHaveAttribute("open");

    // Backdrop pointerdown/up on dialog element outside bounds must NOT close
    fireEvent.pointerDown(alertDialog, { clientX: -10, clientY: -10 });
    fireEvent.pointerUp(alertDialog, { clientX: -10, clientY: -10 });
    fireEvent.click(alertDialog, { clientX: -10, clientY: -10 });
    expect(alertDialog).toHaveAttribute("open");

    await user.click(screen.getByRole("button", { name: "确认销毁" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("12. BeaconAlert assigns role=alert for danger/warning, role=status for info/success, and handles dismiss", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <StarProvider>
        <div>
          <BeaconAlert tone="danger" title="反应堆过热" dismissible onDismiss={onDismiss} />
          <BeaconAlert tone="warning" title="电量偏低" />
          <BeaconAlert tone="info" title="轨道同步中" />
          <BeaconAlert tone="success" title="校准完成" />
        </div>
      </StarProvider>,
    );

    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(screen.getAllByRole("status")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "关闭提示" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("13. NebulaSkeleton and NebulaSkeletonRow render aria-hidden placeholders", () => {
    const { container } = render(
      <StarProvider>
        <div>
          <NebulaSkeleton variant="card" />
          <table>
            <tbody>
              <NebulaSkeletonRow columns={3} />
            </tbody>
          </table>
        </div>
      </StarProvider>,
    );

    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    expect(container.querySelectorAll("tbody tr td")).toHaveLength(3);
  });

  it("14. DeepVoidEmpty renders presets (empty, 404, success, error) and action button", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<DeepVoidEmpty preset="empty" />);
    expect(screen.getByText("此星域暂无观测数据")).toBeInTheDocument();

    rerender(<DeepVoidEmpty preset="404" />);
    expect(screen.getByText("跃迁航道未收录")).toBeInTheDocument();

    rerender(<DeepVoidEmpty preset="success" />);
    expect(screen.getByText("轨道指令已完成")).toBeInTheDocument();

    rerender(
      <DeepVoidEmpty
        preset="error"
        action={<button type="button" onClick={onRetry}>重新连接</button>}
      />,
    );
    expect(screen.getByText("信号接收异常")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "重新连接" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("15. ParallaxAccordion handles single/multiple modes and StarCollapsible toggles", async () => {
    const user = userEvent.setup();
    const items = [
      { id: "a", title: "第一项", content: <div>内容甲</div> },
      { id: "b", title: "第二项", content: <div>内容乙</div> },
    ];

    const { rerender } = render(
      <StarProvider>
        <ParallaxAccordion type="single" items={items} defaultValue="a" />
      </StarProvider>,
    );

    const summaryA = screen.getByText("第一项").closest("details")!;
    const summaryB = screen.getByText("第二项").closest("details")!;
    expect(summaryA).toHaveAttribute("open");
    expect(summaryB).not.toHaveAttribute("open");

    await user.click(screen.getByText("第二项"));
    expect(summaryA).not.toHaveAttribute("open");
    expect(summaryB).toHaveAttribute("open");

    rerender(
      <StarProvider>
        <div>
          <ParallaxAccordion type="multiple" items={items} defaultValue={["a"]} />
          <StarCollapsible trigger="展开详情">
            <p>折叠面板正文</p>
          </StarCollapsible>
        </div>
      </StarProvider>,
    );

    const detailsList = screen.getAllByText(/第一项|第二项/).map((el) => el.closest("details")!);
    await user.click(screen.getByText("第二项"));
    expect(detailsList[0]).toHaveAttribute("open");
    expect(detailsList[1]).toHaveAttribute("open");

    const collapsible = screen.getByText("展开详情").closest("details")!;
    expect(collapsible).not.toHaveAttribute("open");
    await user.click(screen.getByText("展开详情"));
    expect(collapsible).toHaveAttribute("open");
  });

  it("16. LaunchCodeInput uses a single one-time-code input and completes on paste", () => {
    const onComplete = vi.fn();
    render(
      <StarProvider>
        <LaunchCodeInput label="发射口令" length={6} onComplete={onComplete} />
      </StarProvider>,
    );

    const input = screen.getByLabelText("发射口令");
    expect(input).toHaveAttribute("autocomplete", "one-time-code");
    fireEvent.paste(input, {
      clipboardData: { getData: () => "482910" },
    });
    expect(onComplete).toHaveBeenCalledWith("482910");
  });

  it("17. CatalogTable sorts with exclusive aria-sort, handles selection/indeterminate, search empty state, and live status", async () => {
    const user = userEvent.setup();
    interface StarRow {
      id: string;
      name: string;
      mag: number;
    }
    const rows: StarRow[] = [
      { id: "m31", name: "仙女座星系", mag: 3.4 },
      { id: "m42", name: "猎户座星云", mag: 4.0 },
      { id: "m45", name: "昴星团", mag: 1.6 },
    ];
    const columns: CatalogColumn<StarRow>[] = [
      { key: "name", header: "名称", sortable: true, sortValue: (r) => r.name },
      { key: "mag", header: "视星等", sortable: true, sortValue: (r) => r.mag },
    ];

    render(
      <StarProvider>
        <CatalogTable
          caption="梅西耶星表"
          columns={columns}
          data={rows}
          rowKey={(r) => r.id}
          selectable
          searchable
        />
      </StarProvider>,
    );

    const table = screen.getByRole("table");
    const status = screen.getByRole("status");
    expect(table.contains(status)).toBe(false);

    // Initially no th has aria-sort
    const headers = screen.getAllByRole("columnheader");
    expect(headers.every((th) => !th.hasAttribute("aria-sort"))).toBe(true);

    // Click magnitude sort button
    await user.click(screen.getByRole("button", { name: /视星等/ }));
    const magHeader = screen.getByRole("columnheader", { name: /视星等/ });
    const nameHeader = screen.getByRole("columnheader", { name: /名称/ });
    expect(magHeader).toHaveAttribute("aria-sort", "ascending");
    expect(nameHeader).not.toHaveAttribute("aria-sort");

    // Select one row -> header checkbox indeterminate
    const checkboxes = within(table).getAllByRole("checkbox");
    const selectAll = checkboxes[0] as HTMLInputElement;
    await user.click(checkboxes[1]);
    expect(selectAll.indeterminate).toBe(true);
    expect(selectAll).toHaveAttribute("aria-checked", "mixed");

    await user.click(selectAll);
    expect(selectAll).toBeChecked();

    // Search yields empty state
    const searchInput = screen.getByRole("searchbox");
    await user.type(searchInput, "不存在天体XYZ");
    expect(screen.getByText(/未找到匹配天体/)).toBeInTheDocument();
  });

  it("18. OrbitPagination renders nav aria-label, aria-current=page, and boundary disables", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const { rerender } = render(
      <StarProvider>
        <OrbitPagination page={1} totalPages={5} onPageChange={onPageChange} />
      </StarProvider>,
    );

    const nav = screen.getByRole("navigation", { name: "分页导航" });
    expect(within(nav).getByRole("button", { name: "第 1 页" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("button", { name: /上一页/ })).toBeDisabled();

    await user.click(within(nav).getByRole("button", { name: /下一页/ }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    rerender(
      <StarProvider>
        <OrbitPagination page={5} totalPages={5} onPageChange={onPageChange} />
      </StarProvider>,
    );
    expect(screen.getByRole("button", { name: /下一页/ })).toBeDisabled();
  });

  it("19. ConstellationBreadcrumb marks final item aria-current=page and collapses middle items", async () => {
    const user = userEvent.setup();
    render(
      <StarProvider>
        <ConstellationBreadcrumb
          maxItems={3}
          items={[
            { id: "1", label: "总控", href: "#1" },
            { id: "2", label: "星域 A", href: "#2" },
            { id: "3", label: "扇区 7", href: "#3" },
            { id: "4", label: "观测站" },
          ]}
        />
      </StarProvider>,
    );

    expect(screen.getByText("观测站").closest("[aria-current='page']")).toBeInTheDocument();
    const expandBtn = screen.getByRole("button", { name: "显示隐藏路径" });
    await user.click(expandBtn);
    expect(await screen.findByText("星域 A")).toBeInTheDocument();
  });

  it("20. BridgeSidebar toggles rail collapse and StarNavMenu uses zero role=menu", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <StarProvider>
        <div>
          <BridgeSidebar
            activeId="overview"
            groups={[
              {
                id: "main",
                title: "核心",
                items: [{ id: "overview", label: "总览" }],
              },
            ]}
          />
          <StarNavMenu
            ariaLabel="站点导航"
            items={[
              { id: "home", label: "首页", href: "#home" },
              {
                id: "docs",
                label: "文档",
                children: [{ id: "guide", label: "指南", href: "#guide" }],
              },
            ]}
          />
        </div>
      </StarProvider>,
    );

    const aside = container.querySelector("aside")!;
    expect(aside).toHaveAttribute("data-collapsed", "false");
    await user.click(screen.getByRole("button", { name: "折叠侧边栏" }));
    expect(aside).toHaveAttribute("data-collapsed", "true");

    const siteNav = screen.getByRole("navigation", { name: "站点导航" });
    expect(siteNav.querySelector('[role="menu"]')).toBeNull();
    expect(siteNav.querySelector('[role="menuitem"]')).toBeNull();
  });

  it("21. StarfieldCombobox filters, supports single/multi chips with Backspace remove, and toggles chevron cleanly", async () => {
    const user = userEvent.setup();
    const onMultiChange = vi.fn();

    function MultiComboHost() {
      const [val, setVal] = useState<string[]>([]);
      return (
        <StarfieldCombobox
          multiple
          label="星系标签"
          value={val}
          onValueChange={(next) => {
            setVal(next);
            onMultiChange(next);
          }}
          options={[
            { value: "m31", label: "Andromeda" },
            { value: "m42", label: "Orion" },
            { value: "m45", label: "Pleiades" },
          ]}
        />
      );
    }

    render(
      <StarProvider>
        <MultiComboHost />
      </StarProvider>,
    );

    const combo = screen.getByRole("combobox", { name: "星系标签" });
    const openBtn = screen.getByRole("button", { name: "展开选项" });
    await user.click(openBtn);
    expect(combo).toHaveAttribute("aria-expanded", "true");

    // Chevron closes cleanly when already open!
    const closeBtn = screen.getByRole("button", { name: "收起选项" });
    await user.click(closeBtn);
    expect(combo).toHaveAttribute("aria-expanded", "false");

    // Type to filter & select Andromeda (<mark> splits inline text node in ARIA name computation)
    await user.type(combo, "Andro");
    expect(screen.getByRole("option", { name: /Andro\s*meda/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Pleiades/ })).not.toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(onMultiChange).toHaveBeenLastCalledWith(["m31"]);
    expect(screen.getByRole("button", { name: "移除 Andromeda" })).toBeInTheDocument();

    // Backspace on empty query removes last chip
    await user.keyboard("{Backspace}");
    expect(onMultiChange).toHaveBeenLastCalledWith([]);
  });

  it("22. VernierNumberInput handles spinbutton keyboard steps, Shift step, Home/End, and blur clamp", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <StarProvider>
        <VernierNumberInput
          label="焦距"
          defaultValue={10}
          min={0}
          max={100}
          step={1}
          shiftStep={10}
          onValueChange={onValueChange}
        />
      </StarProvider>,
    );

    const spin = screen.getByRole("spinbutton", { name: "焦距" });
    expect(spin).toHaveAttribute("aria-valuenow", "10");
    spin.focus();

    await user.keyboard("{ArrowUp}");
    expect(spin).toHaveAttribute("aria-valuenow", "11");

    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(spin).toHaveAttribute("aria-valuenow", "21");

    await user.keyboard("{Home}");
    expect(spin).toHaveAttribute("aria-valuenow", "0");

    await user.keyboard("{End}");
    expect(spin).toHaveAttribute("aria-valuenow", "100");

    await user.clear(spin);
    await user.type(spin, "999");
    await user.tab();
    expect(spin).toHaveAttribute("aria-valuenow", "100");
  });

  it("23. EphemerisPicker supports single selection, range selection, and grid ArrowRight/PageDown/Enter nav", async () => {
    const user = userEvent.setup();
    const onSingle = vi.fn();
    const onRange = vi.fn();

    function PickerHost() {
      const [single, setSingle] = useState<Date | null>(new Date(2026, 4, 10));
      const [range, setRange] = useState<EphemerisRange>({ start: null, end: null });
      return (
        <div>
          <EphemerisPicker
            label="发射日期"
            value={single}
            onValueChange={(d) => {
              setSingle(d);
              onSingle(d);
            }}
          />
          <EphemerisPicker
            mode="range"
            label="观测窗口"
            defaultValue={{ start: new Date(2026, 4, 5), end: null }}
            value={range}
            onValueChange={(r) => {
              setRange(r);
              onRange(r);
            }}
          />
        </div>
      );
    }

    render(
      <StarProvider>
        <PickerHost />
      </StarProvider>,
    );

    const singleBtn = screen.getByLabelText("发射日期");
    await user.click(singleBtn);
    const day10 = screen.getByRole("button", { name: "2026/05/10" });
    day10.focus();
    await user.keyboard("{ArrowRight}");
    await user.keyboard("{PageDown}");
    await user.keyboard("{Enter}");
    expect(onSingle).toHaveBeenCalledTimes(1);
    const picked = onSingle.mock.calls[0][0] as Date;
    expect(picked.getMonth()).toBe(5); // June (moved from May via PageDown)
    expect(picked.getDate()).toBe(11); // 10 + ArrowRight

    const rangeBtn = screen.getByLabelText("观测窗口");
    await user.click(rangeBtn);
    const dialog = screen.getByRole("dialog", { name: "观测窗口" });
    const dayButtons = within(dialog).getAllByRole("button", { name: /\/12$/ });
    const day15Buttons = within(dialog).getAllByRole("button", { name: /\/15$/ });
    await user.click(dayButtons[0]);
    await user.click(day15Buttons[0]);
    expect(onRange).toHaveBeenLastCalledWith({
      start: expect.any(Date),
      end: expect.any(Date),
    });
  });

  it("24. StarButton variants, StarButtonGroup, and StarCopyButton clipboard + aria-live status", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <StarProvider>
        <div>
          <StarButton variant="destructive" fullWidth>
            中止任务
          </StarButton>
          <StarButton variant="glass" iconOnly aria-label="图标操作">
            <span>★</span>
          </StarButton>
          <StarButtonGroup ariaLabel="工具组">
            <StarButton variant="glass" size="sm">左侧</StarButton>
            <StarCopyButton value="NGC-7000" />
          </StarButtonGroup>
        </div>
      </StarProvider>,
    );

    const destructiveBtn = screen.getByRole("button", { name: "中止任务" });
    expect(destructiveBtn).toHaveClass("w-full");
    expect(screen.getByRole("button", { name: "图标操作" })).toBeInTheDocument();

    const group = screen.getByRole("group", { name: "工具组" });
    const copyBtn = within(group).getByRole("button", { name: "复制" });
    await user.click(copyBtn);

    expect(writeText).toHaveBeenCalledWith("NGC-7000");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("已复制"));
  });
});
