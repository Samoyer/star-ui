import React, { useState } from "react";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";
import { CoronaPopover } from "./corona-popover";

export interface BreadcrumbItem {
  id?: string;
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: React.ReactNode;
}

export interface ConstellationBreadcrumbProps {
  items: BreadcrumbItem[];
  separator?: "star" | "chevron" | "slash" | React.ReactNode;
  maxItems?: number;
  ariaLabel?: string;
  className?: string;
}

function BreadcrumbSeparator({ separator }: { separator: ConstellationBreadcrumbProps["separator"] }) {
  if (separator === "chevron") {
    return (
      <span aria-hidden="true" className="mx-0.5 inline-flex items-center text-[var(--star-text-faint)]">
        <ChevronRight className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (separator === "slash") {
    return (
      <span
        aria-hidden="true"
        className="mx-1 font-star-mono text-xs text-[var(--star-text-faint)] select-none"
      >
        /
      </span>
    );
  }
  if (separator === "star" || separator === undefined) {
    return (
      <span
        aria-hidden="true"
        className="mx-1 inline-flex items-center gap-1 text-[var(--star-accent)]/70 select-none"
      >
        <span className="h-px w-1.5 bg-[var(--star-border-strong)]" />
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 fill-current">
          <path d="M6 0.5L7.15 4.85L11.5 6L7.15 7.15L6 11.5L4.85 7.15L0.5 6L4.85 4.85L6 0.5Z" />
        </svg>
        <span className="h-px w-1.5 bg-[var(--star-border-strong)]" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="mx-1 inline-flex items-center text-[var(--star-text-faint)]">
      {separator}
    </span>
  );
}

function EllipsisPopover({ hiddenItems }: { hiddenItems: BreadcrumbItem[] }) {
  const [open, setOpen] = useState(false);

  return (
    <CoronaPopover
      open={open}
      onOpenChange={setOpen}
      side="bottom"
      align="start"
      offset={6}
      ariaLabel="更多路径节点"
      contentClassName="min-w-[168px] p-1.5"
      trigger={
        <button
          type="button"
          aria-label="显示隐藏路径"
          className="inline-flex h-6 w-7 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] transition-colors duration-150 hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]"
        >
          <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      <ul className="flex flex-col gap-0.5">
        {hiddenItems.map((item, idx) => {
          const key = item.id ?? `${item.label}-${idx}`;
          const rowClass =
            "flex w-full cursor-pointer items-center gap-2 rounded-[calc(var(--star-radius-control)-2px)] px-2.5 py-1.5 text-left text-[13px] text-[var(--star-text-muted)] transition-colors duration-120 hover:bg-[color-mix(in_oklab,var(--star-accent)_14%,transparent)] hover:text-[var(--star-text)]";
          return (
            <li key={key}>
              {item.href ? (
                <a
                  href={item.href}
                  className={rowClass}
                  onClick={() => {
                    item.onClick?.();
                    setOpen(false);
                  }}
                >
                  {item.icon ? (
                    <span aria-hidden="true" className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="truncate">{item.label}</span>
                </a>
              ) : item.onClick ? (
                <button
                  type="button"
                  className={rowClass}
                  onClick={() => {
                    item.onClick?.();
                    setOpen(false);
                  }}
                >
                  {item.icon ? (
                    <span aria-hidden="true" className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="truncate">{item.label}</span>
                </button>
              ) : (
                <span className={cn(rowClass, "cursor-default hover:bg-transparent")}>
                  {item.icon ? (
                    <span aria-hidden="true" className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="truncate">{item.label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </CoronaPopover>
  );
}

export function ConstellationBreadcrumb({
  items,
  separator = "star",
  maxItems,
  ariaLabel = "面包屑导航",
  className,
}: ConstellationBreadcrumbProps) {
  if (items.length === 0) return null;

  const shouldCollapse =
    maxItems !== undefined && maxItems >= 2 && items.length > maxItems;

  const tailCount = shouldCollapse ? Math.max(1, maxItems - 2) : 0;
  const hiddenItems = shouldCollapse
    ? items.slice(1, items.length - tailCount)
    : [];
  const trailingItems = shouldCollapse
    ? items.slice(items.length - tailCount)
    : items.slice(1);

  const renderItem = (item: BreadcrumbItem, isCurrent: boolean) => {
    const content = (
      <>
        {item.icon ? (
          <span aria-hidden="true" className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
            {item.icon}
          </span>
        ) : null}
        <span>{item.label}</span>
      </>
    );

    if (isCurrent) {
      return (
        <span
          aria-current="page"
          className="inline-flex items-center gap-1.5 font-medium text-[var(--star-text)]"
        >
          {content}
        </span>
      );
    }

    const linkClass =
      "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--star-radius-control)] px-1 py-0.5 text-[var(--star-text-muted)] transition-colors duration-150 hover:text-[var(--star-text)]";

    if (item.href) {
      return (
        <a href={item.href} onClick={item.onClick} className={linkClass}>
          {content}
        </a>
      );
    }

    if (item.onClick) {
      return (
        <button type="button" onClick={item.onClick} className={linkClass}>
          {content}
        </button>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 text-[var(--star-text-muted)]">
        {content}
      </span>
    );
  };

  return (
    <nav aria-label={ariaLabel} className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-[13px]">
        <li className="inline-flex items-center">
          {renderItem(items[0], items.length === 1)}
        </li>

        {shouldCollapse && hiddenItems.length > 0 ? (
          <li className="inline-flex items-center">
            <BreadcrumbSeparator separator={separator} />
            <EllipsisPopover hiddenItems={hiddenItems} />
          </li>
        ) : null}

        {trailingItems.map((item, idx) => {
          const isCurrent = idx === trailingItems.length - 1;
          const key = item.id ?? `${item.label}-${idx}`;
          return (
            <li key={key} className="inline-flex items-center">
              <BreadcrumbSeparator separator={separator} />
              {renderItem(item, isCurrent)}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
