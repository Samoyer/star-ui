import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDown, Sparkles, User } from "lucide-react";
import { cn } from "@/lib/cn";
import { StarCopyButton } from "./star-button-group";
import { useStarMotion } from "./star-provider";

export interface StreamingTransmitterProps {
  text: string;
  streaming?: boolean;
  speedMs?: number;
  chunkSize?: number;
  showCursor?: boolean;
  photonGlow?: boolean;
  onComplete?: () => void;
  className?: string;
}

export function StreamingTransmitter({
  text,
  streaming = false,
  speedMs = 18,
  chunkSize = 2,
  showCursor = true,
  photonGlow = true,
  onComplete,
  className,
}: StreamingTransmitterProps) {
  const { isReduced } = useStarMotion();
  const shouldAnimate = streaming && speedMs > 0 && !isReduced;
  const safeChunk = Math.max(1, Math.floor(chunkSize));

  const [revealedCount, setRevealedCount] = useState<number>(() =>
    shouldAnimate ? 0 : text.length,
  );
  const completedLengthRef = useRef<number>(-1);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!shouldAnimate) {
      setRevealedCount(text.length);
      return;
    }

    setRevealedCount((prev) => (prev > text.length ? text.length : prev));
  }, [shouldAnimate, text.length]);

  useEffect(() => {
    if (!shouldAnimate) return;
    if (revealedCount >= text.length) {
      if (text.length > 0 && completedLengthRef.current !== text.length) {
        completedLengthRef.current = text.length;
        onCompleteRef.current?.();
      }
      return;
    }

    const timer = window.setTimeout(() => {
      setRevealedCount((prev) => Math.min(text.length, prev + safeChunk));
    }, speedMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [revealedCount, safeChunk, shouldAnimate, speedMs, text.length]);

  const displayed = shouldAnimate ? text.slice(0, revealedCount) : text;
  const showWavefront =
    shouldAnimate && streaming && revealedCount < text.length && photonGlow && displayed.length > 0;
  const settled = showWavefront ? displayed.slice(0, -6) : displayed;
  const wavefront = showWavefront ? displayed.slice(-6) : "";

  return (
    <span className={cn("whitespace-pre-wrap break-words", className)}>
      {showWavefront ? (
        <>
          <span>{settled}</span>
          <span
            data-photon-wavefront="true"
            className="text-[var(--star-spark)] [text-shadow:0_0_10px_color-mix(in_oklab,var(--star-spark)_72%,transparent),0_0_4px_color-mix(in_oklab,var(--star-accent)_65%,transparent)] forced-colors:text-[CanvasText] forced-colors:[text-shadow:none]"
          >
            {wavefront}
          </span>
        </>
      ) : (
        displayed
      )}
      {streaming && showCursor ? (
        <span aria-hidden="true" className="star-stream-cursor" />
      ) : null}
    </span>
  );
}

export interface StarMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: React.ReactNode;
  copyText?: string;
  timestamp?: string;
  model?: string;
  status?: "streaming" | "done" | "error";
  actions?: React.ReactNode;
}

export interface StarConversationProps {
  messages: StarMessage[];
  autoScroll?: boolean;
  showCopyButton?: boolean;
  emptyState?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
}

const NEAR_BOTTOM_THRESHOLD = 72;

export function StarConversation({
  messages,
  autoScroll = true,
  showCopyButton = true,
  emptyState,
  ariaLabel = "对话记录",
  className,
}: StarConversationProps) {
  const { isReduced } = useStarMotion();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const nearBottomRef = useRef<boolean>(true);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const checkNearBottom = useCallback((el: HTMLDivElement) => {
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distance <= NEAR_BOTTOM_THRESHOLD;
    nearBottomRef.current = near;
    setShowScrollButton(!near);
  }, []);

  const scrollToBottom = useCallback(
    (forceSmooth = false) => {
      const el = scrollRef.current;
      if (!el) return;
      const top = el.scrollHeight;
      if (typeof el.scrollTo === "function") {
        el.scrollTo({
          top,
          behavior: !isReduced && forceSmooth ? "smooth" : "auto",
        });
      } else {
        el.scrollTop = top;
      }
      nearBottomRef.current = true;
      setShowScrollButton(false);
    },
    [isReduced],
  );

  useEffect(() => {
    if (!autoScroll || messages.length === 0) return;
    if (nearBottomRef.current) {
      scrollToBottom(false);
    }
  }, [autoScroll, messages, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    checkNearBottom(el);
  };

  return (
    <div className={cn("relative flex min-h-0 flex-1 flex-col", className)}>
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label={ariaLabel}
        onScroll={handleScroll}
        className="star-scroll-area flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4 sm:px-4"
      >
        {messages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center py-10 text-center text-sm text-[var(--star-text-muted)]">
            {emptyState ?? (
              <div className="flex flex-col items-center gap-2">
                <Sparkles
                  className="h-5 w-5 text-[var(--star-accent)] opacity-80"
                  aria-hidden="true"
                />
                <span>暂无对话记录，向星核发送第一条指令</span>
              </div>
            )}
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === "system") {
              return (
                <div
                  key={msg.id}
                  className="flex justify-center py-1"
                >
                  <div
                    className={cn(
                      "inline-flex max-w-[90%] flex-wrap items-center justify-center gap-2 rounded-full",
                      "border border-[var(--star-hairline-strong)] bg-[color-mix(in_oklab,var(--star-surface)_72%,transparent)]",
                      "px-3.5 py-1 text-center text-xs text-[var(--star-text-muted)]",
                      "forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                    )}
                  >
                    <span>{msg.content}</span>
                    {msg.timestamp ? (
                      <span className="font-star-mono text-[11px] text-[var(--star-text-faint)] tabular-nums">
                        {msg.timestamp}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            }

            const isUser = msg.role === "user";
            const copyValue =
              msg.copyText ?? (typeof msg.content === "string" ? msg.content : undefined);
            const canCopy = !isUser && showCopyButton && copyValue !== undefined && copyValue.length > 0;

            return (
              <article
                key={msg.id}
                aria-label={isUser ? "用户消息" : "助手回复"}
                className={cn(
                  "flex w-full gap-3",
                  isUser ? "justify-end" : "justify-start",
                )}
              >
                {!isUser ? (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                      "border border-[color-mix(in_oklab,var(--star-accent)_40%,var(--star-border))]",
                      "bg-[color-mix(in_oklab,var(--star-accent)_14%,var(--star-bg-elevated))]",
                      "text-[var(--star-accent)]",
                      "forced-colors:border-[CanvasText]",
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                ) : null}

                <div
                  className={cn(
                    "flex max-w-[85%] min-w-0 flex-col gap-1.5 sm:max-w-[78%]",
                    isUser && "items-end",
                  )}
                >
                  <div
                    className={cn(
                      "w-fit max-w-full rounded-[var(--star-radius)] px-3.5 py-2.5 text-sm leading-relaxed",
                      isUser
                        ? "border border-[color-mix(in_oklab,var(--star-accent)_38%,var(--star-border))] bg-[color-mix(in_oklab,var(--star-accent)_16%,var(--star-surface-elevated))] text-[var(--star-text)]"
                        : msg.status === "error"
                          ? "border border-[color-mix(in_oklab,var(--star-danger)_48%,var(--star-border))] bg-[color-mix(in_oklab,var(--star-danger)_10%,var(--star-surface))] text-[var(--star-text)]"
                          : "border border-[var(--star-border)] bg-[var(--star-surface-elevated)] text-[var(--star-text)]",
                      "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                    )}
                  >
                    {msg.content}
                  </div>

                  <div
                    className={cn(
                      "flex flex-wrap items-center gap-2 px-1 text-[11px] text-[var(--star-text-faint)]",
                      isUser && "justify-end",
                    )}
                  >
                    {!isUser && msg.model ? (
                      <span className="font-star-mono rounded-[calc(var(--star-radius-control)-2px)] border border-[var(--star-hairline)] px-1.5 py-0.5 text-[10px] text-[var(--star-text-muted)]">
                        {msg.model}
                      </span>
                    ) : null}

                    {!isUser && msg.status === "streaming" ? (
                      <span className="inline-flex items-center gap-1 text-[var(--star-accent)]">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-1.5 w-1.5 rounded-full bg-[var(--star-accent)]",
                            !isReduced && "star-pulsar-dot",
                          )}
                        />
                        <span>生成中</span>
                      </span>
                    ) : null}

                    {!isUser && msg.status === "error" ? (
                      <span className="inline-flex items-center gap-1 text-[var(--star-danger)]">
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        <span>生成异常</span>
                      </span>
                    ) : null}

                    {msg.timestamp ? (
                      <span className="font-star-mono tabular-nums">{msg.timestamp}</span>
                    ) : null}

                    {canCopy ? (
                      <StarCopyButton
                        value={copyValue}
                        iconOnly
                        variant="celestial"
                        size="sm"
                        className="h-6 w-6"
                        aria-label="复制回复内容"
                      />
                    ) : null}

                    {msg.actions}
                  </div>
                </div>

                {isUser ? (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                      "border border-[var(--star-hairline-strong)] bg-[var(--star-surface)] text-[var(--star-text-muted)]",
                      "forced-colors:border-[CanvasText]",
                    )}
                  >
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>

      {showScrollButton && messages.length > 0 ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            className={cn(
              "pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full",
              "border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--star-text)]",
              "shadow-[0_8px_24px_-8px_rgba(0,0,0,0.65)] backdrop-blur-md",
              "transition-colors duration-150 hover:border-[var(--star-accent)] hover:text-[var(--star-accent)]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
              "forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace] forced-colors:text-[ButtonText]",
            )}
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>回到底部</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
