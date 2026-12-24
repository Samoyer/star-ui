import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, ShieldAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { StarButton } from "./star-button";

export interface WarpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  variant?: "default" | "alert";
  tone?: "warning" | "danger";
  size?: "sm" | "md" | "lg";
  hideCloseButton?: boolean;
  className?: string;
}

const DIALOG_MAX_WIDTHS: Record<"sm" | "md" | "lg", string> = {
  sm: "min(400px, calc(100vw - 2rem))",
  md: "min(560px, calc(100vw - 2rem))",
  lg: "min(720px, calc(100vw - 2rem))",
};

export function WarpDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  closeOnBackdrop,
  variant = "default",
  tone,
  size = "md",
  hideCloseButton = false,
  className,
}: WarpDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();
  const [openCycle, setOpenCycle] = useState(0);

  const isAlert = variant === "alert";
  const effectiveTone: "warning" | "danger" | undefined = isAlert
    ? (tone ?? "warning")
    : undefined;
  const effectiveCloseOnBackdrop = closeOnBackdrop ?? !isAlert;
  const closedByValue = isAlert
    ? effectiveCloseOnBackdrop
      ? "any"
      : "none"
    : effectiveCloseOnBackdrop
      ? "any"
      : "closerequest";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setOpenCycle((c) => c + 1);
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

  // Prevent Escape cancellation on alert dialogs when not explicitly overridable
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isAlert || effectiveCloseOnBackdrop) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("keydown", handleKeyDown, true);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isAlert, effectiveCloseOnBackdrop]);

  // Safari fallback for `closedby="any"` using bounding rect + press-and-release outside check
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !effectiveCloseOnBackdrop) return;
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
  }, [effectiveCloseOnBackdrop]);

  const topHairlineBackground =
    effectiveTone === "danger"
      ? "linear-gradient(90deg, transparent 0%, var(--star-danger) 42%, color-mix(in oklab, var(--star-danger) 65%, white) 50%, var(--star-danger) 58%, transparent 100%)"
      : effectiveTone === "warning"
        ? "linear-gradient(90deg, transparent 0%, var(--star-warning) 42%, color-mix(in oklab, var(--star-warning) 65%, white) 50%, var(--star-warning) 58%, transparent 100%)"
        : "linear-gradient(90deg, transparent 0%, var(--star-accent) 40%, var(--star-spark) 50%, var(--star-accent-2) 60%, transparent 100%)";

  return (
    <dialog
      ref={dialogRef}
      role={isAlert ? "alertdialog" : undefined}
      data-variant={isAlert ? "alert" : undefined}
      data-tone={effectiveTone}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      style={{ maxWidth: DIALOG_MAX_WIDTHS[size] }}
      {...({ closedby: closedByValue } as Record<string, string>)}
      className={cn("star-warp-dialog overflow-hidden", className)}
    >
      <div className="relative overflow-hidden rounded-[inherit]">
      {/* Portal opening shockwave ring & horizontal energy scan on each open */}
      {openCycle > 0 ? (
        <div
          key={openCycle}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        >
          <span className="star-warp-gate-pulse" />
          <span className="star-warp-gate-scan" />
        </div>
      ) : null}

      {/* Top warp-gate starlight / alert spectral hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ background: topHairlineBackground }}
      />

      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5">
            {isAlert ? (
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
                  effectiveTone === "danger"
                    ? "border-[color-mix(in_oklab,var(--star-danger)_45%,transparent)] bg-[color-mix(in_oklab,var(--star-danger)_14%,transparent)] text-[var(--star-danger)]"
                    : "border-[color-mix(in_oklab,var(--star-warning)_45%,transparent)] bg-[color-mix(in_oklab,var(--star-warning)_14%,transparent)] text-[var(--star-warning)]",
                )}
              >
                {effectiveTone === "danger" ? (
                  <ShieldAlert className="h-4.5 w-4.5" />
                ) : (
                  <AlertTriangle className="h-4.5 w-4.5" />
                )}
              </span>
            ) : null}

            <div className="min-w-0 space-y-1.5">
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
          </div>

          {!hideCloseButton ? (
            <button
              type="button"
              aria-label="关闭弹窗"
              onClick={() => dialogRef.current?.close()}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] transition-[color,border-color,background-color] duration-150 hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="mt-5 text-sm leading-relaxed text-[var(--star-text)]">{children}</div>

        {footer ? (
          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--star-border)] pt-4">
            {footer}
          </div>
        ) : null}
      </div>
      </div>
    </dialog>
  );
}

export interface WarpAlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  tone?: "warning" | "danger";
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  loading?: boolean;
  children?: React.ReactNode;
  className?: string;
}

export function WarpAlertDialog({
  open,
  onOpenChange,
  title,
  description,
  tone = "warning",
  confirmLabel = "确认",
  cancelLabel = "取消",
  onConfirm,
  loading = false,
  children,
  className,
}: WarpAlertDialogProps) {
  return (
    <WarpDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      variant="alert"
      tone={tone}
      size="sm"
      closeOnBackdrop={false}
      hideCloseButton={true}
      className={className}
      footer={
        <>
          <StarButton
            variant="glass"
            size="sm"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </StarButton>
          <StarButton
            variant={tone === "danger" ? "destructive" : "nebula"}
            size="sm"
            loading={loading}
            onClick={() => {
              void onConfirm();
            }}
          >
            {confirmLabel}
          </StarButton>
        </>
      }
    >
      {children}
    </WarpDialog>
  );
}
