import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";
import { StarButton, type StarButtonSize, type StarButtonVariant } from "./star-button";
import { useStarMotion } from "./star-provider";

export interface StarButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  attached?: boolean;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

export function StarButtonGroup({
  orientation = "horizontal",
  attached = true,
  ariaLabel,
  className,
  children,
  ...rest
}: StarButtonGroupProps) {
  const isVertical = orientation === "vertical";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-orientation={orientation}
      data-attached={attached ? "true" : "false"}
      className={cn(
        "inline-flex",
        isVertical ? "flex-col items-stretch" : "flex-row items-center",
        !attached && "gap-2",
        attached && [
          "[&>*]:rounded-none",
          "[&>*:hover]:z-10 [&>*:focus-visible]:z-20",
          isVertical
            ? "[&>*:first-child]:rounded-t-[var(--star-radius-control)] [&>*:last-child]:rounded-b-[var(--star-radius-control)] [&>*:only-child]:rounded-[var(--star-radius-control)] [&>*:not(:first-child)]:-mt-px [&>*:not(:first-child)]:shadow-[inset_0_1px_0_var(--star-hairline-strong)]"
            : "[&>*:first-child]:rounded-l-[var(--star-radius-control)] [&>*:last-child]:rounded-r-[var(--star-radius-control)] [&>*:only-child]:rounded-[var(--star-radius-control)] [&>*:not(:first-child)]:-ml-px [&>*:not(:first-child)]:shadow-[inset_1px_0_0_var(--star-hairline-strong)]",
        ],
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === "undefined" || !document.body) {
    return false;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);

  let ok = false;
  try {
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    ok = typeof document.execCommand === "function" ? document.execCommand("copy") : false;
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

export interface StarCopyButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value" | "onCopy"> {
  value: string;
  copiedDuration?: number;
  label?: string;
  copiedLabel?: string;
  iconOnly?: boolean;
  variant?: StarButtonVariant;
  size?: StarButtonSize;
  onCopied?: (value: string) => void;
  className?: string;
}

export function StarCopyButton({
  value,
  copiedDuration = 1800,
  label = "复制",
  copiedLabel = "已复制",
  iconOnly = false,
  variant = "glass",
  size = "sm",
  onCopied,
  onClick,
  disabled,
  className,
  "aria-label": ariaLabel,
  ...rest
}: StarCopyButtonProps) {
  const { isReduced } = useStarMotion();
  const [copied, setCopied] = useState(false);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(() =>
    typeof document !== "undefined" ? document.body : null,
  );
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      const btn = event.currentTarget;
      onClick?.(event);
      if (event.defaultPrevented || disabled) return;

      const ok = await copyTextToClipboard(value);
      if (!ok) return;

      if (typeof document !== "undefined") {
        setPortalTarget(btn.closest("dialog") ?? document.body);
      }
      setCopied(true);
      onCopied?.(value);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, copiedDuration);
    },
    [copiedDuration, disabled, onClick, onCopied, value],
  );

  const iconNode = (
    <span className="relative inline-flex h-3.5 w-3.5 items-center justify-center">
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="copied"
            initial={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            transition={{ duration: isReduced ? 0.08 : 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center justify-center text-[var(--star-success)]"
            style={{
              filter: "drop-shadow(0 0 6px color-mix(in oklab, var(--star-success) 65%, transparent))",
            }}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            transition={{ duration: isReduced ? 0.08 : 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center justify-center"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );

  return (
    <>
      <StarButton
        variant={variant}
        size={size}
        iconOnly={iconOnly}
        disabled={disabled}
        aria-label={ariaLabel ?? (iconOnly ? (copied ? copiedLabel : label) : undefined)}
        onClick={(e) => {
          void handleClick(e);
        }}
        className={cn(
          copied &&
            "border-[color-mix(in_oklab,var(--star-success)_55%,var(--star-hairline-strong))] text-[var(--star-success)] shadow-[0_0_14px_-4px_color-mix(in_oklab,var(--star-success)_60%,transparent)]",
          className,
        )}
        leftIcon={iconOnly ? undefined : iconNode}
        {...rest}
      >
        {iconOnly ? iconNode : copied ? copiedLabel : label}
      </StarButton>
      {portalTarget
        ? createPortal(
            <span role="status" aria-live="polite" className="sr-only">
              {copied ? "已复制" : ""}
            </span>,
            portalTarget,
          )
        : null}
    </>
  );
}
