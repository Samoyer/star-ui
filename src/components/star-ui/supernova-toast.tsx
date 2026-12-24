import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type StarToastTone = "info" | "success" | "warning" | "error";

export interface StarToastAction {
  label: string;
  onClick: () => void;
}

export interface StarToastInput {
  title: string;
  description?: string;
  tone?: StarToastTone;
  durationMs?: number;
  action?: StarToastAction;
}

interface StarToastItem extends StarToastInput {
  id: string;
  tone: StarToastTone;
  durationMs: number;
  createdAt: number;
}

interface StarToastContextValue {
  toasts: StarToastItem[];
  notify: (toast: StarToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

const StarToastContext = createContext<StarToastContextValue | null>(null);

const TONE_STYLES: Record<
  StarToastTone,
  { border: string; iconColor: string; bar: string; burstRgb: string; Icon: React.FC<{ className?: string }> }
> = {
  info: {
    border: "border-[var(--star-border-strong)]",
    iconColor: "text-[var(--star-accent)]",
    bar: "bg-[var(--star-accent)]",
    burstRgb: "124, 156, 255",
    Icon: Info,
  },
  success: {
    border: "border-emerald-400/45",
    iconColor: "text-emerald-300",
    bar: "bg-emerald-400",
    burstRgb: "52, 211, 153",
    Icon: CheckCircle2,
  },
  warning: {
    border: "border-amber-300/45",
    iconColor: "text-amber-300",
    bar: "bg-amber-300",
    burstRgb: "252, 211, 77",
    Icon: AlertTriangle,
  },
  error: {
    border: "border-rose-400/45",
    iconColor: "text-rose-300",
    bar: "bg-rose-400",
    burstRgb: "251, 113, 133",
    Icon: XCircle,
  },
};

interface EjectaKnot {
  angle: number;
  speed: number;
  len: number;
  size: number;
  alpha: number;
}

function createEjecta(count: number): EjectaKnot[] {
  const arr: EjectaKnot[] = [];
  for (let i = 0; i < count; i++) {
    const s = Math.sin(i * 43.17 + 5.3) * 43758.5453;
    const r = s - Math.floor(s);
    arr.push({
      angle: (i / count) * Math.PI * 2 + (r - 0.5) * 0.34,
      speed: 0.65 + r * 0.72,
      len: 4 + (i % 3) * 3.5,
      size: 0.8 + (i % 2) * 0.55,
      alpha: 0.55 + r * 0.4,
    });
  }
  return arr;
}

const SUPERNOVA_EJECTA = createEjecta(14);

function SupernovaBurst({ rgb }: { rgb: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const start = performance.now();
    const duration = 950;
    let rafId = 0;

    const draw = (now: number) => {
      if (!ctx) return;
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);

      const ox = 25 * dpr;
      const oy = 25 * dpr;
      const maxR = Math.max(w, h) * 0.44;
      // Sedov-Taylor decelerating shock expansion R(t) ~ t^0.45
      const shockR = Math.pow(t, 0.45) * maxR;
      const shellFade = Math.pow(1 - t, 1.35);

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // Stage 1: Ionized reverse-shock nebula bloom warming left corner
      const nebulaR = Math.max(8 * dpr, shockR * 1.18);
      const nebula = ctx.createRadialGradient(ox, oy, 0, ox, oy, nebulaR);
      nebula.addColorStop(0, `rgba(255, 255, 255, ${(Math.max(0, 1 - t * 3.5) * 0.65).toFixed(3)})`);
      nebula.addColorStop(0.28, `rgba(${rgb}, ${(shellFade * 0.36).toFixed(3)})`);
      nebula.addColorStop(0.7, `rgba(${rgb}, ${(shellFade * 0.08).toFixed(3)})`);
      nebula.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = nebula;
      ctx.beginPath();
      ctx.arc(ox, oy, nebulaR, 0, Math.PI * 2);
      ctx.fill();

      // Stage 2: Organic filamentary Sedov-Taylor blast front (not a plain CSS border ring)
      if (shockR > 2 * dpr) {
        const segs = 48;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const warp = 1 + 0.08 * Math.sin(a * 5 + t * 4) + 0.05 * Math.cos(a * 9 - t * 3);
          const px = ox + Math.cos(a) * shockR * warp;
          const py = oy + Math.sin(a) * shockR * warp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${rgb}, ${(shellFade * 0.55).toFixed(3)})`;
        ctx.lineWidth = (7 * (1 - t * 0.55)) * dpr;
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 255, 255, ${(shellFade * 0.72).toFixed(3)})`;
        ctx.lineWidth = 1.3 * dpr;
        ctx.stroke();

        // Inner trailing secondary shell
        const innerR = shockR * 0.68;
        ctx.beginPath();
        ctx.arc(ox, oy, innerR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, ${(shellFade * 0.28).toFixed(3)})`;
        ctx.lineWidth = 2.4 * dpr;
        ctx.stroke();
      }

      // Stage 3: Incandescent core ignition spike (0..280ms)
      const flash = Math.max(0, 1 - t / 0.3);
      if (flash > 0.02) {
        const spike = (12 + (1 - flash) * 20) * dpr;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(flash * 0.92).toFixed(3)})`;
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(ox - spike, oy);
        ctx.lineTo(ox + spike, oy);
        ctx.moveTo(ox, oy - spike);
        ctx.lineTo(ox, oy + spike);
        ctx.stroke();
      }

      // 14 radial micro-ejecta spark knots with short glowing trails
      for (let i = 0; i < SUPERNOVA_EJECTA.length; i++) {
        const ej = SUPERNOVA_EJECTA[i];
        const dist = Math.pow(t, 0.58) * maxR * 0.92 * ej.speed;
        const tail = Math.max(0, dist - ej.len * dpr);
        const ex = ox + Math.cos(ej.angle) * dist;
        const ey = oy + Math.sin(ej.angle) * dist;
        const tx = ox + Math.cos(ej.angle) * tail;
        const ty = oy + Math.sin(ej.angle) * tail;
        const alpha = shellFade * ej.alpha;
        ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.8).toFixed(3)})`;
        ctx.lineWidth = ej.size * dpr;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, ej.size * 0.85 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      if (t < 1) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        setDone(true);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [rgb]);

  if (done) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

export function StarToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<StarToastItem[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const seqRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setToasts([]);
  }, []);

  const notify = useCallback((input: StarToastInput) => {
    seqRef.current += 1;
    const id = `star-toast-${seqRef.current}`;
    const item: StarToastItem = {
      id,
      title: input.title,
      description: input.description,
      tone: input.tone ?? "info",
      durationMs: input.durationMs ?? 4800,
      action: input.action,
      createdAt: Date.now(),
    };

    setToasts((prev) => [...prev.slice(-4), item]);

    const message = [
      input.title,
      input.description,
      input.action ? "可执行快捷操作" : "",
    ]
      .filter(Boolean)
      .join("，");

    // Progressive Modern Web Guidance: prefer native ariaNotify(), fallback to live region
    const docWithNotify = document as Document & {
      ariaNotify?: (text: string, options?: { priority?: "normal" | "high" }) => void;
    };
    if (typeof docWithNotify.ariaNotify === "function") {
      try {
        docWithNotify.ariaNotify(message, {
          priority: item.tone === "error" ? "high" : "normal",
        });
      } catch {
        setAnnouncement(message);
      }
    } else {
      setAnnouncement(message);
    }

    return id;
  }, []);

  return (
    <StarToastContext.Provider value={{ toasts, notify, dismiss, clear }}>
      {children}
      {/* Persistent fallback live region for browsers without ariaNotify() */}
      <p className="sr-only">星域通知播报</p>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </StarToastContext.Provider>
  );
}

export function useStarToast() {
  const ctx = useContext(StarToastContext);
  if (!ctx) {
    return {
      toasts: [] as StarToastItem[],
      notify: () => "",
      dismiss: () => {},
      clear: () => {},
    };
  }
  return ctx;
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: StarToastItem;
  onDismiss: (id: string) => void;
}) {
  const { isReduced } = useStarMotion();
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.durationMs);
  const startedRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (item.durationMs <= 0 || paused) return;
    startedRef.current = performance.now();
    timerRef.current = window.setTimeout(() => {
      onDismiss(item.id);
    }, Math.max(200, remainingRef.current));

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (performance.now() - startedRef.current),
      );
    };
  }, [item.durationMs, item.id, onDismiss, paused]);

  const style = TONE_STYLES[item.tone];
  const Icon = style.Icon;

  return (
    <motion.div
      layout
      initial={isReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={isReduced ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.95 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className={cn(
        "pointer-events-auto relative w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-[var(--star-radius)] border bg-[color-mix(in_oklab,var(--star-surface-elevated)_94%,black_6%)] p-4 shadow-[0_20px_54px_-18px_rgba(0,0,0,0.85)] backdrop-blur-xl",
        style.border,
      )}
    >
      {/* Photorealistic miniature Sedov-Taylor supernova blast wave on entrance */}
      {!isReduced ? <SupernovaBurst rgb={style.burstRgb} /> : null}

      <div className="relative z-10 flex items-start gap-3">
        <Icon className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", style.iconColor)} aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium text-[var(--star-text)]">{item.title}</p>
          {item.description ? (
            <p className="text-[13px] leading-snug text-[var(--star-text-muted)]">
              {item.description}
            </p>
          ) : null}
          {item.action ? (
            <button
              type="button"
              onClick={() => {
                item.action?.onClick();
                onDismiss(item.id);
              }}
              className="mt-1.5 inline-flex cursor-pointer text-[13px] font-medium text-[var(--star-accent)] underline-offset-4 hover:underline"
            >
              {item.action.label}
            </button>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="关闭通知"
          onClick={() => onDismiss(item.id)}
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--star-text-muted)] transition-colors hover:bg-[var(--star-surface)] hover:text-[var(--star-text)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Star-rail auto-dismiss progress bar */}
      {item.durationMs > 0 ? (
        <span
          aria-hidden="true"
          className={cn("absolute inset-x-0 bottom-0 h-[2px] origin-left opacity-80", style.bar)}
          style={{
            animation: `star-toast-progress ${item.durationMs}ms linear forwards`,
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      ) : null}
    </motion.div>
  );
}

export function SupernovaToaster({ className }: { className?: string }) {
  const { toasts, dismiss } = useStarToast();
  const stackRef = useRef<HTMLDivElement | null>(null);
  const supportsPopover =
    typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "popover");

  useEffect(() => {
    const el = stackRef.current;
    if (!el || !supportsPopover) return;
    try {
      if (toasts.length > 0) {
        if (!el.matches(":popover-open")) {
          (el as HTMLDivElement & { showPopover?: () => void }).showPopover?.();
        }
      } else if (el.matches(":popover-open")) {
        (el as HTMLDivElement & { hidePopover?: () => void }).hidePopover?.();
      }
    } catch {
      // ignore popover state errors in older engines
    }
  }, [supportsPopover, toasts.length]);

  return (
    <div
      ref={stackRef}
      role="region"
      aria-label="星域通知"
      {...(supportsPopover ? ({ popover: "manual" } as Record<string, string>) : {})}
      className={cn(
        supportsPopover
          ? "star-toast-stack"
          : "pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2.5",
        className,
      )}
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}
