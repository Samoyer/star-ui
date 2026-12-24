import React, { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface WarpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  className?: string;
}

export function WarpDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  closeOnBackdrop = true,
  className,
}: WarpDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();
  const [openCycle, setOpenCycle] = useState(0);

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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...({ closedby: closeOnBackdrop ? "any" : "closerequest" } as Record<string, string>)}
      className={cn("star-warp-dialog relative overflow-hidden", className)}
    >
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

      {/* Top warp-gate starlight hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, var(--star-accent) 40%, var(--star-spark) 50%, var(--star-accent-2) 60%, transparent 100%)",
        }}
      />

      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1
              id={titleId}
              className="font-star-display text-xl font-semibold tracking-tight text-[var(--star-text)]"
            >
              {title}
            </h1>
            {description ? (
              <p id={descId} className="text-sm leading-relaxed text-[var(--star-text-muted)]">
                {description}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            aria-label="关闭弹窗"
            onClick={() => dialogRef.current?.close()}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--star-border)] bg-[var(--star-surface)] text-[var(--star-text-muted)] transition-[color,border-color,background-color] duration-150 hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 text-sm leading-relaxed text-[var(--star-text)]">{children}</div>

        {footer ? (
          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--star-border)] pt-4">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
