import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUp, Mic, MicOff, Paperclip, Square, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { OrbitSelect } from "./orbit-select";
import { useStarDensity, useStarMotion, type StarSurfaceStyle } from "./star-provider";

export interface MissionPromptModelOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface MissionPromptPayload {
  text: string;
  files: File[];
  model?: string;
}

export interface MissionPromptBoxProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onSubmit: (payload: MissionPromptPayload) => void;
  onStop?: () => void;
  streaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  models?: MissionPromptModelOption[];
  selectedModel?: string;
  onModelChange?: (model: string) => void;
  allowAttachments?: boolean;
  showVoiceButton?: boolean;
  listening?: boolean;
  onVoiceToggle?: () => void;
  ariaLabel?: string;
  surface?: StarSurfaceStyle;
  className?: string;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

function getFileKey(file: File, index: number): string {
  return `${file.name}-${file.size}-${file.lastModified}-${index}`;
}

export function MissionPromptBox({
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  onSubmit,
  onStop,
  streaming = false,
  disabled = false,
  placeholder = "向星核发送指令，Enter 发送 · Shift+Enter 换行…",
  maxLength,
  models,
  selectedModel: controlledModel,
  onModelChange,
  allowAttachments = true,
  showVoiceButton = false,
  listening = false,
  onVoiceToggle,
  ariaLabel = "任务指令输入框",
  surface,
  className,
}: MissionPromptBoxProps) {
  const autoId = useId();
  const textareaId = `${autoId}-textarea`;
  const fileInputId = `${autoId}-files`;
  const counterId = maxLength !== undefined ? `${autoId}-counter` : undefined;
  const { isReduced } = useStarMotion();
  const { density } = useStarDensity();

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const textValue = isControlled ? controlledValue : uncontrolledValue;

  const isModelControlled = controlledModel !== undefined;
  const [uncontrolledModel, setUncontrolledModel] = useState<string>(
    () => models?.[0]?.value ?? "",
  );
  const activeModel = useMemo(() => {
    if (!models || models.length === 0) return undefined;
    if (isModelControlled) return controlledModel;
    if (models.some((m) => m.value === uncontrolledModel)) return uncontrolledModel;
    return models[0].value;
  }, [controlledModel, isModelControlled, models, uncontrolledModel]);

  const [files, setFiles] = useState<File[]>([]);

  const syncTextareaHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const parsedMin =
      typeof window !== "undefined" ? parseFloat(window.getComputedStyle(el).minHeight) : NaN;
    const minHeight = Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : 52;
    const nextHeight = Math.min(Math.max(el.scrollHeight, minHeight), 220);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 220 ? "auto" : "hidden";
  }, []);

  useEffect(() => {
    syncTextareaHeight();
  }, [density, syncTextareaHeight, textValue]);

  const updateText = useCallback(
    (next: string) => {
      if (!isControlled) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const handleModelChange = useCallback(
    (nextModel: string) => {
      if (!isModelControlled) {
        setUncontrolledModel(nextModel);
      }
      onModelChange?.(nextModel);
    },
    [isModelControlled, onModelChange],
  );

  const trimmed = textValue.trim();
  const canSubmit = !disabled && !streaming && (trimmed.length > 0 || files.length > 0);
  const isNearLimit = maxLength !== undefined && textValue.length >= maxLength * 0.85;
  const isAtLimit = maxLength !== undefined && textValue.length >= maxLength;

  const triggerSubmit = useCallback(() => {
    if (disabled || streaming) return;
    if (textValue.trim().length === 0 && files.length === 0) return;

    const payload: MissionPromptPayload = {
      text: textValue,
      files: [...files],
      ...(activeModel !== undefined ? { model: activeModel } : {}),
    };
    onSubmit(payload);
    if (!isControlled) {
      setUncontrolledValue("");
    }
    setFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [activeModel, disabled, files, isControlled, onSubmit, streaming, textValue]);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    triggerSubmit();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    event.preventDefault();
    if (canSubmit) {
      triggerSubmit();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files;
    if (!selected || selected.length === 0) return;
    const incoming = Array.from(selected);
    setFiles((prev) => [...prev, ...incoming]);
    event.target.value = "";
  };

  const removeFileAt = (targetIndex: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== targetIndex));
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      data-surface={surface}
      className={cn(
        "star-surface-panel relative flex w-full flex-col gap-[calc(0.5rem*var(--star-density-scale))] rounded-[var(--star-radius)] p-[calc(0.75rem*var(--star-density-scale))]",
        "focus-within:border-[var(--star-accent)]!",
        "focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_18%,transparent),0_12px_36px_-18px_color-mix(in_oklab,var(--star-accent)_45%,transparent)]!",
        disabled && "opacity-65",
        "forced-colors:border-[ButtonText]! forced-colors:bg-[Canvas] forced-colors:shadow-none!",
        className,
      )}
    >
      <label htmlFor={textareaId} className="sr-only">
        {ariaLabel}
      </label>

      {files.length > 0 ? (
        <ul
          aria-label="已添加的附件"
          className="flex flex-wrap items-center gap-1.5 pb-[calc(0.25rem*var(--star-density-scale))]"
        >
          {files.map((file, index) => (
            <li
              key={getFileKey(file, index)}
              className={cn(
                "inline-flex max-w-full items-center gap-1.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)]",
                "bg-[var(--star-bg-elevated)] py-1 pr-1 pl-2.5 text-xs text-[var(--star-text)]",
                "forced-colors:border-[ButtonText]",
              )}
            >
              <Paperclip
                className="h-3 w-3 shrink-0 text-[var(--star-accent)]"
                aria-hidden="true"
              />
              <span className="max-w-[180px] truncate font-medium" title={file.name}>
                {file.name}
              </span>
              <span className="font-star-mono shrink-0 text-[11px] text-[var(--star-text-muted)] tabular-nums">
                {formatFileSize(file.size)}
              </span>
              <button
                type="button"
                aria-label="移除附件"
                disabled={disabled}
                onClick={() => removeFileAt(index)}
                className={cn(
                  "inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[calc(var(--star-radius-control)-3px)]",
                  "text-[var(--star-text-muted)] transition-colors duration-150",
                  "hover:bg-[color-mix(in_oklab,var(--star-danger)_18%,transparent)] hover:text-[var(--star-danger)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--star-accent)]",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <textarea
        ref={textareaRef}
        id={textareaId}
        rows={1}
        value={textValue}
        disabled={disabled}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-describedby={counterId}
        onChange={(e) => updateText(e.target.value)}
        onKeyDown={handleKeyDown}
        className={cn(
          "star-scroll-area min-h-[calc(52px*var(--star-density-scale))] w-full resize-none overflow-y-hidden bg-transparent px-[calc(0.25rem*var(--star-density-scale))] py-[calc(0.375rem*var(--star-density-scale))] text-sm leading-relaxed text-[var(--star-text)]",
          "placeholder:text-[color-mix(in_oklab,var(--star-text-muted)_78%,transparent)]",
          "focus:outline-none disabled:cursor-not-allowed",
        )}
      />

      <div className="flex flex-wrap items-center justify-between gap-[calc(0.5rem*var(--star-density-scale))] border-t border-[var(--star-hairline)] pt-[calc(0.5rem*var(--star-density-scale))]">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {allowAttachments ? (
            <>
              <input
                ref={fileInputRef}
                id={fileInputId}
                type="file"
                multiple
                disabled={disabled}
                onChange={handleFileChange}
                className="sr-only"
              />
              <button
                type="button"
                aria-label="添加附件"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)]",
                  "border border-[var(--star-hairline-strong)] bg-transparent text-[var(--star-text-muted)]",
                  "transition-colors duration-150 hover:border-[var(--star-border-strong)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  "forced-colors:border-[ButtonText] forced-colors:text-[ButtonText]",
                )}
              >
                <Paperclip className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : null}

          {showVoiceButton ? (
            <button
              type="button"
              aria-label={listening ? "停止语音输入" : "开始语音输入"}
              aria-pressed={listening}
              disabled={disabled}
              onClick={onVoiceToggle}
              className={cn(
                "relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--star-radius-control)] px-2.5 text-xs font-medium",
                "border transition-colors duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                "disabled:cursor-not-allowed disabled:opacity-50",
                listening
                  ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_18%,transparent)] text-[var(--star-accent)]"
                  : "border-[var(--star-hairline-strong)] bg-transparent text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)] hover:text-[var(--star-text)]",
                "forced-colors:border-[ButtonText]",
              )}
            >
              {listening ? (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-1.5 w-1.5 rounded-full bg-[var(--star-accent)]",
                      !isReduced && "star-pulsar-dot",
                    )}
                  />
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="sr-only sm:not-sr-only">
                {listening ? "正在倾听" : "语音"}
              </span>
            </button>
          ) : null}

          {models && models.length > 0 ? (
            <div className="min-w-[148px] max-w-[220px]">
              <OrbitSelect
                options={models}
                value={activeModel}
                onValueChange={handleModelChange}
                size="sm"
                disabled={disabled}
                aria-label="选择模型"
              />
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {maxLength !== undefined ? (
            <span
              id={counterId}
              className={cn(
                "font-star-mono text-[11px] tabular-nums",
                isAtLimit
                  ? "text-[var(--star-danger)]"
                  : isNearLimit
                    ? "text-[var(--star-warning)]"
                    : "text-[var(--star-text-faint)]",
              )}
            >
              {textValue.length}/{maxLength}
            </span>
          ) : null}

          {streaming ? (
            <button
              type="button"
              aria-label="停止生成"
              onClick={onStop}
              className={cn(
                "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)]",
                "border border-[color-mix(in_oklab,var(--star-danger)_55%,transparent)]",
                "bg-[color-mix(in_oklab,var(--star-danger)_18%,var(--star-bg-elevated))]",
                "text-[var(--star-text)] transition-colors duration-150",
                "hover:border-[var(--star-danger)] hover:bg-[color-mix(in_oklab,var(--star-danger)_28%,var(--star-bg-elevated))]",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-danger)]",
                "forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace] forced-colors:text-[ButtonText]",
              )}
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="发送指令"
              disabled={!canSubmit}
              className={cn(
                "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--star-radius-control)]",
                "bg-[var(--star-text)] text-[var(--star-bg)] transition-[transform,opacity,background-color] duration-150 ease-[var(--star-ease)]",
                "hover:bg-[color-mix(in_oklab,var(--star-text)_86%,var(--star-accent))] active:scale-[0.96]",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                "disabled:cursor-not-allowed disabled:opacity-35",
                "forced-colors:border forced-colors:border-[ButtonText] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
              )}
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
