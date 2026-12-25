import { useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { ArrowLeft, PanelRightOpen } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarBreakpoint } from "@/lib/star-breakpoints";
import { AirlockDrawer } from "./airlock-drawer";
import type { StarSurfaceStyle } from "./star-provider";

export type ObservatoryPattern = "supporting-pane" | "list-detail" | "dashboard";

export interface ObservatoryScaffoldProps extends HTMLAttributes<HTMLDivElement> {
  pattern?: ObservatoryPattern;
  previewMode?: "auto" | "compact" | "expanded";
  topBar?: ReactNode;
  navigation?: ReactNode;
  primary?: ReactNode;
  supporting?: ReactNode;
  supportingTitle?: string;
  supportingWidth?: number | string;
  supportingOpen?: boolean;
  defaultSupportingOpen?: boolean;
  onSupportingOpenChange?: (open: boolean) => void;
  list?: ReactNode;
  detail?: ReactNode;
  listWidth?: number | string;
  hasSelection?: boolean;
  onBackToList?: () => void;
  backLabel?: string;
  chromeSurface?: StarSurfaceStyle;
  contentSurface?: StarSurfaceStyle;
}

function toCssDimension(value: number | string): string {
  return typeof value === "number" ? `${value}px` : value;
}

export function ObservatoryScaffold({
  pattern = "supporting-pane",
  previewMode = "auto",
  topBar,
  navigation,
  primary,
  supporting,
  supportingTitle = "遥测检查器",
  supportingWidth = 320,
  supportingOpen,
  defaultSupportingOpen = false,
  onSupportingOpenChange,
  list,
  detail,
  listWidth = 320,
  hasSelection = false,
  onBackToList,
  backLabel = "返回列表",
  chromeSurface = "glass",
  contentSurface = "plate",
  className,
  style,
  children,
  ...rest
}: ObservatoryScaffoldProps) {
  const bp = useStarBreakpoint();
  const [internalOpen, setInternalOpen] = useState<boolean>(defaultSupportingOpen);

  const isControlled = supportingOpen !== undefined;
  const resolvedSupportingOpen = isControlled ? supportingOpen : internalOpen;

  const setSupportingOpen = (next: boolean) => {
    if (!isControlled) {
      setInternalOpen(next);
    }
    onSupportingOpenChange?.(next);
  };

  const isCompactLayout =
    previewMode === "compact"
      ? true
      : previewMode === "expanded"
        ? false
        : bp.isCompact || bp.isMedium;

  const paneGap = isCompactLayout ? "var(--star-space-4, 16px)" : "var(--star-space-6, 24px)";

  const renderTopBar = () => {
    if (!topBar) return null;
    return (
      <header
        data-surface={chromeSurface}
        data-scaffold-pane="topbar"
        className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] px-4 py-3"
      >
        {topBar}
      </header>
    );
  };

  const renderSupportingToggleButton = () => (
    <button
      type="button"
      aria-expanded={resolvedSupportingOpen}
      onClick={() => setSupportingOpen(true)}
      className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-[var(--star-radius-md,8px)] border border-[var(--star-border-strong)] bg-[var(--star-surface)] px-3 py-1.5 text-xs font-medium text-[var(--star-text)] transition-[color,border-color,background-color] duration-150 hover:border-[var(--star-accent)] hover:text-[var(--star-spark)]"
    >
      <PanelRightOpen className="h-3.5 w-3.5 text-[var(--star-accent)]" aria-hidden="true" />
      <span>{supportingTitle}</span>
    </button>
  );

  const renderBody = () => {
    if (pattern === "supporting-pane") {
      if (isCompactLayout) {
        return (
          <>
            {supporting ? (
              <div className="flex min-w-0 items-center justify-end">
                {renderSupportingToggleButton()}
              </div>
            ) : null}
            <main
              data-surface={contentSurface}
              data-scaffold-pane="primary"
              className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-4"
            >
              {primary}
              {children}
            </main>
            {supporting ? (
              <AirlockDrawer
                open={resolvedSupportingOpen}
                onOpenChange={setSupportingOpen}
                side="right"
                title={supportingTitle}
              >
                {supporting}
              </AirlockDrawer>
            ) : null}
          </>
        );
      }

      const expandedGridStyle: CSSProperties = {
        display: "grid",
        gridTemplateColumns: supporting
          ? `minmax(0, 1fr) ${toCssDimension(supportingWidth)}`
          : "minmax(0, 1fr)",
        gap: "var(--star-space-6, 24px)",
        alignItems: "start",
      };

      return (
        <div className="min-w-0" style={expandedGridStyle}>
          <main
            data-surface={contentSurface}
            data-scaffold-pane="primary"
            className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-5"
          >
            {primary}
            {children}
          </main>
          {supporting ? (
            <aside
              data-surface={chromeSurface}
              data-scaffold-pane="supporting"
              aria-label={supportingTitle}
              className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-4"
            >
              {supporting}
            </aside>
          ) : null}
        </div>
      );
    }

    if (pattern === "list-detail") {
      if (isCompactLayout) {
        if (!hasSelection) {
          return (
            <section
              data-surface={chromeSurface}
              data-scaffold-pane="list"
              className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-4"
            >
              {list}
              {children}
            </section>
          );
        }

        return (
          <section
            data-surface={contentSurface}
            data-scaffold-pane="detail"
            className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)]"
          >
            <div
              data-surface={chromeSurface}
              className="sticky top-0 z-10 flex items-center border-b border-[var(--star-hairline)] bg-[var(--star-panel-bg)] px-3 py-2"
              style={{
                WebkitBackdropFilter: "blur(var(--star-panel-blur, 14px))",
                backdropFilter: "blur(var(--star-panel-blur, 14px))",
              }}
            >
              <button
                type="button"
                onClick={onBackToList}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[var(--star-radius-md,8px)] border border-[var(--star-border)] bg-[var(--star-surface)] px-3 py-1.5 text-xs font-medium text-[var(--star-text)] transition-[color,border-color,background-color] duration-150 hover:border-[var(--star-accent)] hover:text-[var(--star-spark)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{backLabel}</span>
              </button>
            </div>
            <div className="min-w-0 p-4">
              {detail}
              {children}
            </div>
          </section>
        );
      }

      const listDetailGridStyle: CSSProperties = {
        display: "grid",
        gridTemplateColumns: `${toCssDimension(listWidth)} minmax(0, 1fr)`,
        gap: "var(--star-space-6, 24px)",
        alignItems: "start",
      };

      return (
        <div className="min-w-0" style={listDetailGridStyle}>
          <section
            data-surface={chromeSurface}
            data-scaffold-pane="list"
            className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-4"
          >
            {list}
          </section>
          <section
            data-surface={contentSurface}
            data-scaffold-pane="detail"
            className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-5"
          >
            {detail}
            {children}
          </section>
        </div>
      );
    }

    // pattern === "dashboard"
    if (isCompactLayout) {
      return (
        <div className="flex min-w-0 flex-col" style={{ gap: paneGap }}>
          {navigation ? (
            <nav
              data-surface={chromeSurface}
              data-scaffold-pane="navigation"
              className="star-surface-panel min-w-0 overflow-x-auto rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-3"
            >
              {navigation}
            </nav>
          ) : null}
          <main
            data-surface={contentSurface}
            data-scaffold-pane="primary"
            className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-4"
          >
            {primary}
            {children}
          </main>
        </div>
      );
    }

    return (
      <div
        className="min-w-0"
        style={{
          display: "grid",
          gridTemplateColumns: navigation ? "auto minmax(0, 1fr)" : "minmax(0, 1fr)",
          gap: paneGap,
          alignItems: "start",
        }}
      >
        {navigation ? (
          <nav
            data-surface={chromeSurface}
            data-scaffold-pane="navigation"
            className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-4"
          >
            {navigation}
          </nav>
        ) : null}
        <main
          data-surface={contentSurface}
          data-scaffold-pane="primary"
          className="star-surface-panel min-w-0 rounded-[var(--star-radius-lg,12px)] border border-[var(--star-panel-border)] p-5"
        >
          {primary}
          {children}
        </main>
      </div>
    );
  };

  return (
    <div
      data-scaffold-pattern={pattern}
      data-scaffold-mode={isCompactLayout ? "compact" : "expanded"}
      className={cn("flex w-full min-w-0 flex-col", className)}
      style={{ gap: paneGap, ...style }}
      {...rest}
    >
      {renderTopBar()}
      {renderBody()}
    </div>
  );
}
