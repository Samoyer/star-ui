import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface AirlockDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  side?: "left" | "right" | "bottom";
  size?: "sm" | "md" | "lg";
  closeOnBackdrop?: boolean;
  hideCloseButton?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const HORIZONTAL_SIZES: Record<"sm" | "md" | "lg", string> = {
  sm: "min(340px, calc(100vw - 1.5rem))",
  md: "min(440px, calc(100vw - 1.5rem))",
  lg: "min(640px, calc(100vw - 1.5rem))",
};

const BOTTOM_MAX_HEIGHTS: Record<"sm" | "md" | "lg", string> = {
  sm: "min(42dvh, 340px)",
  md: "min(62dvh, 520px)",
  lg: "min(86dvh, 720px)",
};

export function AirlockDrawer({
  open,
  onOpenChange,
  title,
  description,
  side = "right",
  size = "md",
  closeOnBackdrop = true,
  hideCloseButton = false,
  footer,
  children,
  className,
}: AirlockDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Native close event sync + stale returnValue reset
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onOpenChange(false);
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onOpenChange]);

  // Safari fallback for `closedby="any"` using bounding rect + press-and-release outside check
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !closeOnBackdrop) return;
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [closeOnBackdrop]);

  const sizeStyle: React.CSSProperties =
    side === "bottom"
      ? { maxHeight: BOTTOM_MAX_HEIGHTS[size] }
      : { width: HORIZONTAL_SIZES[size] };

  const edgeHairlineClass =
    side === "right"
      ? "inset-y-0 left-0 w-px"
      : side === "left"
        ? "inset-y-0 right-0 w-px"
        : "inset-x-0 top-0 h-px";

  const edgeGradient =
    side === "bottom"
      ? "linear-gradient(90deg, transparent 0%, var(--star-accent) 36%, var(--star-spark) 50%, var(--star-accent-2) 64%, transparent 100%)"
      : "linear-gradient(180deg, transparent 0%, var(--star-accent) 36%, var(--star-spark) 50%, var(--star-accent-2) 64%, transparent 100%)";

  return (
    <dialog
      ref={dialogRef}
      data-side={side}
      data-size={size}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      style={sizeStyle}
      {...({ closedby: closeOnBackdrop ? "any" : "closerequest" } as Record<string, string>)}
      className={cn("star-airlock-drawer", className)}
    >
      {/* Glowing inner airlock edge hairline */}
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute z-10", edgeHairlineClass)}
        style={{
          background: edgeGradient,
          boxShadow: "0 0 14px color-mix(in oklab, var(--star-accent) 55%, transparent)",
        }}
      />

      {side === "bottom" ? (
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--star-border-strong)]"
        />
      ) : null}

      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--star-border)] px-6 py-5">
        <div className="min-w-0 space-y-1">
          <h2
            id={titleId}
            className="font-star-display text-xl font-semibold tracking-tight text-[var(--star-text)]"
          >
            {title}
          </h2>
          {description ? (
            <p id={descId} className="text-sm leading-relaxed text-[var(--star-text-muted)]">
              {description}
            </p>
          ) : null}
        </div>

        {!hideCloseButton ? (
          <button
            type="button"
            aria-label="关闭抽屉"
            onClick={() => dialogRef.current?.close()}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] transition-[color,border-color,background-color] duration-150 hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[var(--star-text)]">
        {children}
      </div>

      {footer ? (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_65%,transparent)] px-6 py-4">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
