import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { CoronaPopover } from "./corona-popover";
import { useStarField } from "./star-form-field";

export interface SpectrumColorPickerProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (color: string) => void;
  showAlpha?: boolean;
  presets?: string[];
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
}

interface Hsva {
  h: number; // 0-360
  s: number; // 0-1
  v: number; // 0-1
  a: number; // 0-1
}

interface Rgba {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
  a: number; // 0-1
}

const DEFAULT_PRESETS = [
  "#7c9cff",
  "#a78bfa",
  "#e6c07b",
  "#22d3ee",
  "#38bdf8",
  "#c084fc",
  "#f472b6",
  "#34d399",
];

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hsvaToRgba({ h, s, v, a }: Hsva): Rgba {
  const hue = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = v - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: clamp255((r1 + m) * 255),
    g: clamp255((g1 + m) * 255),
    b: clamp255((b1 + m) * 255),
    a: clamp01(a),
  };
}

function rgbaToHsva({ r, g, b, a }: Rgba): Hsva {
  const r1 = clamp255(r) / 255;
  const g1 = clamp255(g) / 255;
  const b1 = clamp255(b) / 255;
  const max = Math.max(r1, g1, b1);
  const min = Math.min(r1, g1, b1);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r1) {
      h = 60 * (((g1 - b1) / d) % 6);
    } else if (max === g1) {
      h = 60 * ((b1 - r1) / d + 2);
    } else {
      h = 60 * ((r1 - g1) / d + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max, a: clamp01(a) };
}

function byteToHex(n: number): string {
  return clamp255(n).toString(16).padStart(2, "0");
}

function rgbaToHex({ r, g, b, a }: Rgba, includeAlpha: boolean): string {
  const base = `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`;
  if (includeAlpha && a < 1) {
    return `${base}${byteToHex(a * 255)}`;
  }
  return base;
}

function rgbaToCss({ r, g, b, a }: Rgba, includeAlpha: boolean): string {
  if (includeAlpha && a < 1) {
    return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(2))})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

function parseColor(raw: string | undefined): Rgba | null {
  if (!raw) return null;
  const s = raw.trim();

  const hex3 = s.match(/^#?([0-9a-f]{3})$/i);
  if (hex3) {
    const [r, g, b] = hex3[1].split("").map((ch) => parseInt(ch + ch, 16));
    return { r, g, b, a: 1 };
  }

  const hex4 = s.match(/^#?([0-9a-f]{4})$/i);
  if (hex4) {
    const [r, g, b, a] = hex4[1].split("").map((ch) => parseInt(ch + ch, 16));
    return { r, g, b, a: Number((a / 255).toFixed(2)) };
  }

  const hex6 = s.match(/^#?([0-9a-f]{6})$/i);
  if (hex6) {
    const v = hex6[1];
    return {
      r: parseInt(v.slice(0, 2), 16),
      g: parseInt(v.slice(2, 4), 16),
      b: parseInt(v.slice(4, 6), 16),
      a: 1,
    };
  }

  const hex8 = s.match(/^#?([0-9a-f]{8})$/i);
  if (hex8) {
    const v = hex8[1];
    return {
      r: parseInt(v.slice(0, 2), 16),
      g: parseInt(v.slice(2, 4), 16),
      b: parseInt(v.slice(4, 6), 16),
      a: Number((parseInt(v.slice(6, 8), 16) / 255).toFixed(2)),
    };
  }

  const rgbMatch = s.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(\d*\.?\d+))?\s*\)$/i,
  );
  if (rgbMatch) {
    return {
      r: clamp255(Number(rgbMatch[1])),
      g: clamp255(Number(rgbMatch[2])),
      b: clamp255(Number(rgbMatch[3])),
      a: rgbMatch[4] !== undefined ? clamp01(Number(rgbMatch[4])) : 1,
    };
  }

  return null;
}

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(45deg, rgba(255,255,255,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.12) 75%)",
  backgroundSize: "8px 8px",
  backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
};

export function SpectrumColorPicker({
  value: controlledValue,
  defaultValue = "#7c9cff",
  onValueChange,
  showAlpha = false,
  presets = DEFAULT_PRESETS,
  label,
  helperText,
  error,
  disabled,
  name,
  id,
  className,
}: SpectrumColorPickerProps) {
  const autoId = useId();
  const field = useStarField();
  const controlId = id ?? field?.id ?? autoId;
  const ownDescId = error ? `${controlId}-error` : helperText ? `${controlId}-helper` : undefined;
  const mergedDescribedBy = Array.from(
    new Set(
      [ownDescId, field?.describedBy]
        .flatMap((val) => (val ? val.split(/\s+/) : []))
        .filter(Boolean),
    ),
  ).join(" ");

  const isInvalid = Boolean(error || field?.invalid);
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedRequired = field?.required ?? false;

  const isControlled = controlledValue !== undefined;
  const [uncontrolledColor, setUncontrolledColor] = useState(defaultValue);
  const activeColorString = isControlled ? controlledValue : uncontrolledColor;

  const [hsva, setHsva] = useState<Hsva>(() => {
    const parsed = parseColor(activeColorString) ?? { r: 124, g: 156, b: 255, a: 1 };
    return rgbaToHsva(parsed);
  });

  // Sync external controlled value changes without clobbering hue when s=0/v=0
  useEffect(() => {
    const parsed = parseColor(activeColorString);
    if (!parsed) return;
    setHsva((prev) => {
      const prevRgba = hsvaToRgba(prev);
      if (
        prevRgba.r === parsed.r &&
        prevRgba.g === parsed.g &&
        prevRgba.b === parsed.b &&
        Math.abs(prevRgba.a - parsed.a) < 0.01
      ) {
        return prev;
      }
      const next = rgbaToHsva(parsed);
      // Preserve hue if grayscale
      if (next.s === 0) next.h = prev.h;
      return next;
    });
  }, [activeColorString]);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"hex" | "rgb">("hex");
  const [textDraft, setTextDraft] = useState("");
  const [draftInvalid, setDraftInvalid] = useState(false);

  const rgba = useMemo(() => hsvaToRgba(hsva), [hsva]);
  const hexOutput = useMemo(() => rgbaToHex(rgba, showAlpha), [rgba, showAlpha]);
  const rgbOutput = useMemo(() => rgbaToCss(rgba, showAlpha), [rgba, showAlpha]);
  const displayOutput = mode === "rgb" ? rgbOutput : hexOutput;

  useEffect(() => {
    setTextDraft(mode === "rgb" ? rgbOutput : hexOutput);
    setDraftInvalid(false);
  }, [mode, hexOutput, rgbOutput]);

  const commitHsva = useCallback(
    (next: Hsva) => {
      setHsva(next);
      const nextRgba = hsvaToRgba(next);
      const formatted = rgbaToHex(nextRgba, showAlpha);
      if (!isControlled) {
        setUncontrolledColor(formatted);
      }
      onValueChange?.(formatted);
    },
    [isControlled, onValueChange, showAlpha],
  );

  // Interactive 2D Saturation / Value plane
  const svPlaneRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateSvFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const plane = svPlaneRef.current;
      if (!plane) return;
      const rect = plane.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const s = clamp01((clientX - rect.left) / rect.width);
      const v = clamp01(1 - (clientY - rect.top) / rect.height);
      commitHsva({ ...hsva, s, v });
    },
    [commitHsva, hsva],
  );

  const handleSvPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (resolvedDisabled) return;
    event.preventDefault();
    draggingRef.current = true;
    event.currentTarget.focus();
    if (typeof event.currentTarget.setPointerCapture === "function") {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // ignore synthetic pointer events
      }
    }
    updateSvFromPoint(event.clientX, event.clientY);
  };

  const handleSvPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSvFromPoint(event.clientX, event.clientY);
  };

  const handleSvPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (
      typeof event.currentTarget.hasPointerCapture === "function" &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleSvKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    let nextS = hsva.s;
    let nextV = hsva.v;
    switch (event.key) {
      case "ArrowRight":
        nextS = clamp01(hsva.s + step);
        break;
      case "ArrowLeft":
        nextS = clamp01(hsva.s - step);
        break;
      case "ArrowUp":
        nextV = clamp01(hsva.v + step);
        break;
      case "ArrowDown":
        nextV = clamp01(hsva.v - step);
        break;
      default:
        return;
    }
    event.preventDefault();
    commitHsva({ ...hsva, s: nextS, v: nextV });
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setTextDraft(next);
    const parsed = parseColor(next);
    if (parsed) {
      setDraftInvalid(false);
      const nextHsva = rgbaToHsva(parsed);
      if (nextHsva.s === 0) nextHsva.h = hsva.h;
      if (!showAlpha) nextHsva.a = 1;
      commitHsva(nextHsva);
    } else {
      setDraftInvalid(true);
    }
  };

  const handleTextBlur = () => {
    if (draftInvalid) {
      setTextDraft(mode === "rgb" ? rgbOutput : hexOutput);
      setDraftInvalid(false);
    }
  };

  const handlePresetSelect = (preset: string) => {
    const parsed = parseColor(preset);
    if (!parsed) return;
    const next = rgbaToHsva(parsed);
    if (next.s === 0) next.h = hsva.h;
    if (!showAlpha) next.a = 1;
    commitHsva(next);
  };

  const pureHueColor = `hsl(${Math.round(hsva.h)}, 100%, 50%)`;
  const opaqueHex = rgbaToHex({ ...rgba, a: 1 }, false);

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label ? (
        <label htmlFor={controlId} className="text-sm font-medium text-[var(--star-text)]">
          {label}
          {resolvedRequired ? (
            <>
              <span aria-hidden="true" className="ml-1 text-[11px] text-[var(--star-accent)]">
                ✦
              </span>
              <span className="sr-only">（必填）</span>
            </>
          ) : null}
        </label>
      ) : null}

      <div className="relative flex w-full items-center">
        <CoronaPopover
          open={open}
          onOpenChange={(next) => {
            if (resolvedDisabled && next) return;
            setOpen(next);
          }}
          side="bottom"
          align="start"
          offset={6}
          role="dialog"
          ariaLabel={label ?? "光谱取色器"}
          contentClassName="w-[268px] p-3"
          trigger={
            <button
              id={controlId}
              type="button"
              disabled={resolvedDisabled}
              aria-invalid={isInvalid ? true : undefined}
              aria-required={resolvedRequired ? true : undefined}
              aria-describedby={mergedDescribedBy || undefined}
              className={cn(
                "flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-[var(--star-radius-control)] border bg-[var(--star-surface)] px-3 text-left text-sm backdrop-blur-md",
                "transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--star-ease)]",
                "focus-visible:outline-none focus-visible:bg-[var(--star-surface-elevated)] disabled:cursor-not-allowed disabled:opacity-55",
                isInvalid
                  ? "border-[color-mix(in_oklab,var(--star-danger)_78%,transparent)]"
                  : open
                    ? "border-[var(--star-accent)] bg-[var(--star-surface-elevated)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]"
                    : "border-[var(--star-border)] hover:border-[var(--star-border-strong)] focus-visible:border-[var(--star-accent)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--star-accent)_22%,transparent)]",
              )}
            >
              <span
                className="relative h-6 w-6 shrink-0 overflow-hidden rounded-[6px] border border-[var(--star-border-strong)]"
                style={CHECKERBOARD_STYLE}
                aria-hidden="true"
              >
                <span
                  className="absolute inset-0"
                  style={{ backgroundColor: hexOutput }}
                />
              </span>
              <span className="font-star-mono min-w-0 flex-1 truncate text-[13px] text-[var(--star-text)]">
                {displayOutput}
              </span>
              <span className="rounded bg-[var(--star-surface-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--star-text-faint)] uppercase">
                {mode}
              </span>
            </button>
          }
        >
          <div className="flex flex-col gap-3">
            {/* 2D Saturation / Value Plane */}
            <div
              ref={svPlaneRef}
              role="slider"
              tabIndex={0}
              aria-label="饱和度与明度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hsva.s * 100)}
              aria-valuetext={`饱和度 ${Math.round(hsva.s * 100)}%，明度 ${Math.round(hsva.v * 100)}%`}
              onPointerDown={handleSvPointerDown}
              onPointerMove={handleSvPointerMove}
              onPointerUp={handleSvPointerUp}
              onPointerCancel={handleSvPointerUp}
              onKeyDown={handleSvKeyDown}
              className="relative h-36 w-full cursor-crosshair touch-none overflow-hidden rounded-[var(--star-radius-control)] border border-[var(--star-border)] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]"
              style={{
                backgroundColor: pureHueColor,
                backgroundImage:
                  "linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, transparent)",
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.65),0_2px_6px_rgba(0,0,0,0.5)]"
                style={{
                  left: `${hsva.s * 100}%`,
                  top: `${(1 - hsva.v) * 100}%`,
                  backgroundColor: opaqueHex,
                }}
              />
            </div>

            {/* Hue Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-[var(--star-text-faint)]">
                <label htmlFor={`${controlId}-hue`}>色相</label>
                <span className="font-star-mono">{Math.round(hsva.h)}°</span>
              </div>
              <div
                className="relative flex h-3.5 items-center rounded-full border border-[var(--star-border)]"
                style={{
                  background:
                    "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
                }}
              >
                <input
                  id={`${controlId}-hue`}
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={Math.round(hsva.h)}
                  onChange={(e) => commitHsva({ ...hsva, h: Number(e.target.value) })}
                  aria-label="色相"
                  className="h-full w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[var(--star-bg)] [&::-webkit-slider-thumb]:shadow-[0_0_4px_rgba(0,0,0,0.7)]"
                />
              </div>
            </div>

            {/* Optional Alpha Slider */}
            {showAlpha ? (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-[var(--star-text-faint)]">
                  <label htmlFor={`${controlId}-alpha`}>透明度</label>
                  <span className="font-star-mono">{Math.round(hsva.a * 100)}%</span>
                </div>
                <div
                  className="relative flex h-3.5 items-center overflow-hidden rounded-full border border-[var(--star-border)]"
                  style={CHECKERBOARD_STYLE}
                >
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(to right, transparent, ${opaqueHex})`,
                    }}
                  />
                  <input
                    id={`${controlId}-alpha`}
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(hsva.a * 100)}
                    onChange={(e) =>
                      commitHsva({ ...hsva, a: clamp01(Number(e.target.value) / 100) })
                    }
                    aria-label="透明度"
                    className="relative z-10 h-full w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[var(--star-bg)] [&::-webkit-slider-thumb]:shadow-[0_0_4px_rgba(0,0,0,0.7)]"
                  />
                </div>
              </div>
            ) : null}

            {/* Input + Mode Toggle */}
            <div className="flex items-center gap-1.5">
              <span
                className="relative h-8 w-8 shrink-0 overflow-hidden rounded-[var(--star-radius-control)] border border-[var(--star-border-strong)]"
                style={CHECKERBOARD_STYLE}
                aria-hidden="true"
              >
                <span className="absolute inset-0" style={{ backgroundColor: hexOutput }} />
              </span>
              <input
                type="text"
                value={textDraft}
                onChange={handleTextChange}
                onBlur={handleTextBlur}
                aria-label={mode === "hex" ? "HEX 色值" : "RGB 色值"}
                aria-invalid={draftInvalid ? true : undefined}
                className={cn(
                  "font-star-mono h-8 min-w-0 flex-1 rounded-[var(--star-radius-control)] border bg-[var(--star-bg-elevated)] px-2 text-xs text-[var(--star-text)] focus-visible:outline-none",
                  draftInvalid
                    ? "border-[var(--star-danger)]"
                    : "border-[var(--star-border)] focus-visible:border-[var(--star-accent)]",
                )}
              />
              <button
                type="button"
                onClick={() => setMode((prev) => (prev === "hex" ? "rgb" : "hex"))}
                aria-label="切换色值格式"
                className="h-8 shrink-0 cursor-pointer rounded-[var(--star-radius-control)] border border-[var(--star-border)] bg-[var(--star-surface)] px-2 text-[11px] font-medium text-[var(--star-text-muted)] uppercase transition-colors hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)] focus-visible:outline-2 focus-visible:outline-[var(--star-accent)]"
              >
                {mode === "hex" ? "RGB" : "HEX"}
              </button>
            </div>

            {/* Astronomical Swatch Presets */}
            {presets.length > 0 ? (
              <div className="grid grid-cols-8 gap-1.5 border-t border-[var(--star-hairline)] pt-2.5">
                {presets.map((swatch) => {
                  const isActive =
                    swatch.toLowerCase() === opaqueHex.toLowerCase() ||
                    swatch.toLowerCase() === hexOutput.toLowerCase();
                  return (
                    <button
                      key={swatch}
                      type="button"
                      aria-label={`选择色板 ${swatch}`}
                      aria-pressed={isActive}
                      onClick={() => handlePresetSelect(swatch)}
                      className={cn(
                        "h-6 w-6 cursor-pointer rounded-[6px] border transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
                        isActive
                          ? "border-white ring-2 ring-[var(--star-accent)]"
                          : "border-[var(--star-border-strong)]",
                      )}
                      style={{ backgroundColor: swatch }}
                    />
                  );
                })}
              </div>
            ) : null}
          </div>
        </CoronaPopover>

        {name ? <input type="hidden" name={name} value={hexOutput} /> : null}
      </div>

      {error ? (
        <p
          id={ownDescId}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] text-[var(--star-danger)]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={ownDescId} className="text-[13px] text-[var(--star-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
