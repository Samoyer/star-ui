import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Info, LoaderCircle, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export type StarToastTone = "info" | "success" | "warning" | "error";

export type StarToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface StarToastAction {
  label: string;
  onClick: () => void;
}

export interface StarToastInput {
  title: string;
  description?: string;
  tone?: StarToastTone;
  durationMs?: number;
  loading?: boolean;
  action?: StarToastAction;
}

export interface StarToastPromiseMessages<T> {
  loading: string;
  success: string | ((data: T) => string);
  error: string | ((err: unknown) => string);
}

interface StarToastItem extends StarToastInput {
  id: string;
  tone: StarToastTone;
  durationMs: number;
  loading: boolean;
  createdAt: number;
  revision: number;
}

export interface StarToastContextValue {
  toasts: StarToastItem[];
  position: StarToastPosition;
  maxVisible: number;
  notify: (toast: StarToastInput) => string;
  update: (id: string, patch: Partial<StarToastInput>) => void;
  dismiss: (id: string) => void;
  clear: () => void;
  promise: <T>(p: Promise<T>, msgs: StarToastPromiseMessages<T>) => Promise<T>;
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
    border: "border-[color-mix(in_oklab,var(--star-success)_45%,transparent)]",
    iconColor: "text-[color-mix(in_oklab,var(--star-success)_84%,var(--star-text))]",
    bar: "bg-[var(--star-success)]",
    burstRgb: "52, 211, 153",
    Icon: CheckCircle2,
  },
  warning: {
    border: "border-[color-mix(in_oklab,var(--star-warning)_45%,transparent)]",
    iconColor: "text-[color-mix(in_oklab,var(--star-warning)_84%,var(--star-text))]",
    bar: "bg-[var(--star-warning)]",
    burstRgb: "252, 211, 77",
    Icon: AlertTriangle,
  },
  error: {
    border: "border-[color-mix(in_oklab,var(--star-danger)_45%,transparent)]",
    iconColor: "text-[color-mix(in_oklab,var(--star-danger)_84%,var(--star-text))]",
    bar: "bg-[var(--star-danger)]",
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

export interface StarToastProviderProps {
  children: React.ReactNode;
  position?: StarToastPosition;
  maxVisible?: number;
}

export function StarToastProvider({
  children,
  position = "bottom-right",
  maxVisible = 4,
}: StarToastProviderProps) {
  const [toasts, setToasts] = useState<StarToastItem[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const seqRef = useRef(0);
  const safeMaxVisible = Math.max(1, Math.floor(maxVisible));

  const announce = useCallback((message: string, priority: "normal" | "high" = "normal") => {
    const docWithNotify = document as Document & {
      ariaNotify?: (text: string, options?: { priority?: "normal" | "high" }) => void;
    };
    if (typeof docWithNotify.ariaNotify === "function") {
      try {
        docWithNotify.ariaNotify(message, { priority });
      } catch {
        setAnnouncement(message);
      }
    } else {
      setAnnouncement(message);
    }
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setToasts([]);
  }, []);

  const notify = useCallback(
    (input: StarToastInput) => {
      seqRef.current += 1;
      const id = `star-toast-${seqRef.current}`;
      const isLoading = Boolean(input.loading);
      const item: StarToastItem = {
        id,
        title: input.title,
        description: input.description,
        tone: input.tone ?? "info",
        durationMs: isLoading ? 0 : (input.durationMs ?? 4800),
        loading: isLoading,
        action: input.action,
        createdAt: Date.now(),
        revision: 0,
      };

      setToasts((prev) => [...prev.slice(-(safeMaxVisible - 1)), item]);

      const message = [
        input.title,
        input.description,
        input.action ? "可执行快捷操作" : "",
      ]
        .filter(Boolean)
        .join("，");

      announce(message, item.tone === "error" ? "high" : "normal");

      return id;
    },
    [announce, safeMaxVisible],
  );

  const update = useCallback(
    (id: string, patch: Partial<StarToastInput>) => {
      setToasts((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextLoading = patch.loading ?? item.loading;
          const nextDuration =
            patch.durationMs !== undefined
              ? patch.durationMs
              : nextLoading
                ? 0
                : item.loading && !nextLoading
                  ? 4800
                  : item.durationMs;
          const nextTone = patch.tone ?? item.tone;
          const nextTitle = patch.title ?? item.title;
          const nextDesc = patch.description !== undefined ? patch.description : item.description;
          return {
            ...item,
            ...patch,
            title: nextTitle,
            description: nextDesc,
            tone: nextTone,
            loading: nextLoading,
            durationMs: nextLoading ? 0 : nextDuration,
            revision: item.revision + 1,
          };
        }),
      );

      if (patch.title || patch.description) {
        const message = [patch.title, patch.description].filter(Boolean).join("，");
        announce(message, patch.tone === "error" ? "high" : "normal");
      }
    },
    [announce],
  );

  const promise = useCallback(
    async <T,>(p: Promise<T>, msgs: StarToastPromiseMessages<T>): Promise<T> => {
      const id = notify({
        title: msgs.loading,
        tone: "info",
        loading: true,
        durationMs: 0,
      });
      try {
        const data = await p;
        const successTitle = typeof msgs.success === "function" ? msgs.success(data) : msgs.success;
        update(id, {
          title: successTitle,
          tone: "success",
          loading: false,
          durationMs: 4800,
        });
        return data;
      } catch (err) {
        const errorTitle = typeof msgs.error === "function" ? msgs.error(err) : msgs.error;
        update(id, {
          title: errorTitle,
          tone: "error",
          loading: false,
          durationMs: 5600,
        });
        throw err;
      }
    },
    [notify, update],
  );

  return (
    <StarToastContext.Provider
      value={{ toasts, position, maxVisible: safeMaxVisible, notify, update, dismiss, clear, promise }}
    >
      {children}
      {/* Persistent fallback live region for browsers without ariaNotify() */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </StarToastContext.Provider>
  );
}

export function useStarToast(): StarToastContextValue {
  const ctx = useContext(StarToastContext);
  if (!ctx) {
    return {
      toasts: [] as StarToastItem[],
      position: "bottom-right",
      maxVisible: 4,
      notify: () => "",
      update: () => {},
      dismiss: () => {},
      clear: () => {},
      promise: <T,>(p: Promise<T>) => p,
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
    remainingRef.current = item.durationMs;
  }, [item.durationMs, item.loading, item.revision]);

  useEffect(() => {
    if (item.loading || item.durationMs <= 0 || paused) return;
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
  }, [item.durationMs, item.id, item.loading, item.revision, onDismiss, paused]);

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
        "pointer-events-auto relative w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-[var(--star-radius)] border bg-[color-mix(in_oklab,var(--star-surface-elevated)_94%,black_6%)] p-4 shadow-[0_20px_54px_-18px_rgba(0,0,0,0.85)] backdrop-blur-xl forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        style.border,
      )}
    >
      {/* Photorealistic miniature Sedov-Taylor supernova blast wave on entrance */}
      {!isReduced && !item.loading ? <SupernovaBurst rgb={style.burstRgb} /> : null}

      <div className="relative z-10 flex items-start gap-3">
        {item.loading ? (
          <LoaderCircle
            className={cn(
              "mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--star-accent)]",
              !isReduced && "animate-spin",
            )}
            aria-hidden="true"
          />
        ) : (
          <Icon className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", style.iconColor)} aria-hidden="true" />
        )}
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
      {!item.loading && item.durationMs > 0 ? (
        <span
          key={item.revision}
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

const POSITION_STYLES: Record<StarToastPosition, React.CSSProperties> = {
  "top-left": { inset: "calc(1rem + var(--star-safe-top)) auto auto calc(1rem + var(--star-safe-left))" },
  "top-center": { inset: "calc(1rem + var(--star-safe-top)) auto auto 50%", transform: "translateX(-50%)" },
  "top-right": { inset: "calc(1rem + var(--star-safe-top)) calc(1rem + var(--star-safe-right)) auto auto" },
  "bottom-left": { inset: "auto auto calc(1rem + var(--star-safe-bottom)) calc(1rem + var(--star-safe-left))" },
  "bottom-center": { inset: "auto auto calc(1rem + var(--star-safe-bottom)) 50%", transform: "translateX(-50%)" },
  "bottom-right": { inset: "auto calc(1rem + var(--star-safe-right)) calc(1rem + var(--star-safe-bottom)) auto" },
};

export interface SupernovaToasterProps {
  className?: string;
  position?: StarToastPosition;
  maxVisible?: number;
}

export function SupernovaToaster({
  className,
  position: propPosition,
  maxVisible: propMaxVisible,
}: SupernovaToasterProps) {
  const { toasts, dismiss, position: ctxPosition, maxVisible: ctxMaxVisible } = useStarToast();
  const resolvedPosition = propPosition ?? ctxPosition;
  const resolvedMaxVisible = Math.max(1, Math.floor(propMaxVisible ?? ctxMaxVisible));
  const visibleToasts = toasts.slice(-resolvedMaxVisible);

  const stackRef = useRef<HTMLDivElement | null>(null);
  const supportsPopover =
    typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "popover");

  useEffect(() => {
    const el = stackRef.current;
    if (!el || !supportsPopover) return;
    try {
      if (visibleToasts.length > 0) {
        if (!el.matches(":popover-open")) {
          (el as HTMLDivElement & { showPopover?: () => void }).showPopover?.();
        }
      } else if (el.matches(":popover-open")) {
        (el as HTMLDivElement & { hidePopover?: () => void }).hidePopover?.();
      }
    } catch {
      // ignore popover state errors in older engines
    }
  }, [supportsPopover, visibleToasts.length]);

  const isTop = resolvedPosition.startsWith("top-");

  return (
    <div
      ref={stackRef}
      role="region"
      aria-label="星域通知"
      data-position={resolvedPosition}
      style={POSITION_STYLES[resolvedPosition]}
      {...(supportsPopover ? ({ popover: "manual" } as Record<string, string>) : {})}
      className={cn(
        supportsPopover
          ? "star-toast-stack"
          : "pointer-events-none fixed z-50 flex flex-col gap-2.5",
        isTop && "flex-col-reverse",
        className,
      )}
    >
      <AnimatePresence initial={false}>
        {visibleToasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}
