import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface AstrolabeDialProps {
  value: number; // 0..359
  onChange: (degrees: number) => void;
  step?: number;
  size?: number;
  label?: string;
  formatValue?: (degrees: number) => string;
  className?: string;
}

function defaultFormatRA(deg: number): string {
  const totalMinutes = Math.round(((deg % 360) + 360) % 360 * 4); // 360 deg = 24h = 1440 min
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `RA ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
}

export function AstrolabeDial({
  value,
  onChange,
  step = 1,
  size = 200,
  label = "黄道星盘赤经旋钮",
  formatValue = defaultFormatRA,
  className,
}: AstrolabeDialProps) {
  const { isReduced } = useStarMotion();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [flareKey, setFlareKey] = useState(0);

  const normalized = ((Math.round(value) % 360) + 360) % 360;
  const unwrappedAngleRef = useRef<number>(normalized);
  const prevNormalizedRef = useRef<number>(normalized);

  const angleMv = useMotionValue(normalized);
  const springAngle = useSpring(angleMv, {
    stiffness: 340,
    damping: 32,
    mass: 0.6,
  });
  const alidadeTransform = useTransform(springAngle, (a) => `rotate(${a} 100 100)`);
  const eclipticTransform = useTransform(springAngle, (a) => `rotate(${a * -0.5} 100 100)`);

  useEffect(() => {
    const prevMod = prevNormalizedRef.current;
    if (prevMod === normalized) return;
    const delta = ((normalized - prevMod + 540) % 360) - 180;
    const nextUnwrapped = unwrappedAngleRef.current + delta;
    unwrappedAngleRef.current = nextUnwrapped;
    prevNormalizedRef.current = normalized;

    if (draggingRef.current || isReduced) {
      angleMv.jump(nextUnwrapped);
      springAngle.jump(nextUnwrapped);
    } else {
      angleMv.set(nextUnwrapped);
    }
  }, [normalized, isReduced, angleMv, springAngle]);

  const snapAngle = useCallback(
    (rawDeg: number) => {
      const wrapped = ((rawDeg % 360) + 360) % 360;
      const snapped = Math.round(wrapped / step) * step;
      return ((snapped % 360) + 360) % 360;
    },
    [step],
  );

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      // 0 deg at 12 o'clock, increasing clockwise
      const rad = Math.atan2(clientY - cy, clientX - cx);
      const deg = (rad * 180) / Math.PI + 90;
      onChange(snapAngle(deg));
    },
    [onChange, snapAngle],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next = normalized;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = normalized + step;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = normalized - step;
    else if (e.key === "PageUp") next = normalized + 15;
    else if (e.key === "PageDown") next = normalized - 15;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 360 - step;
    else return;
    e.preventDefault();
    onChange(snapAngle(next));
  };

  const showJewelFlare = (isHovered || isDragging) && !isReduced;

  return (
    <div className={cn("inline-flex flex-col items-center gap-3", className)}>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={normalized}
        aria-valuetext={`${normalized}°，${formatValue(normalized)}`}
        onKeyDown={handleKeyDown}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onPointerDown={(e) => {
          draggingRef.current = true;
          setIsDragging(true);
          if (!isReduced) {
            setFlareKey((k) => k + 1);
          }
          if (typeof e.currentTarget.setPointerCapture === "function") {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore synthetic/unsupported pointer capture errors.
            }
          }
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) {
            updateFromPointer(e.clientX, e.clientY);
          }
        }}
        onPointerUp={() => {
          draggingRef.current = false;
          setIsDragging(false);
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
          setIsDragging(false);
        }}
        style={{ width: size, height: size }}
        className="relative cursor-grab rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)] active:cursor-grabbing forced-colors:border forced-colors:border-[CanvasText] forced-colors:outline-[Highlight]"
      >
        <svg ref={svgRef} viewBox="0 0 200 200" className="h-full w-full overflow-visible">
          {/* Outer celestial bezel */}
          <circle
            cx="100"
            cy="100"
            r="92"
            fill="color-mix(in oklab, var(--star-surface) 88%, black 12%)"
            stroke="var(--star-border-strong)"
            strokeWidth="1.2"
            className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
          />

          {/* 360° graduated ticks */}
          {Array.from({ length: 72 }, (_, i) => {
            const deg = i * 5;
            const a = ((deg - 90) * Math.PI) / 180;
            const isMajor = deg % 90 === 0;
            const isMid = deg % 30 === 0;
            const rOuter = 89;
            const rInner = isMajor ? 77 : isMid ? 81 : 84.5;
            return (
              <line
                key={deg}
                x1={100 + Math.cos(a) * rInner}
                y1={100 + Math.sin(a) * rInner}
                x2={100 + Math.cos(a) * rOuter}
                y2={100 + Math.sin(a) * rOuter}
                stroke={isMajor ? "var(--star-accent)" : "var(--star-border-strong)"}
                strokeWidth={isMajor ? 1.8 : 0.9}
              />
            );
          })}

          {/* Rotating offset ecliptic armillary ring */}
          <motion.g transform={eclipticTransform}>
            <ellipse
              cx="100"
              cy="94"
              rx="62"
              ry="52"
              fill="none"
              stroke="color-mix(in oklab, var(--star-accent-2) 55%, transparent)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
          </motion.g>

          {/* Inner meridian ring */}
          <circle
            cx="100"
            cy="100"
            r="46"
            fill="color-mix(in oklab, var(--star-bg-elevated) 92%, transparent)"
            stroke="var(--star-border)"
            strokeWidth="1"
          />

          {/* Active arc indicator from 0° to current angle */}
          <circle
            cx="100"
            cy="100"
            r="76"
            fill="none"
            stroke="var(--star-border)"
            strokeWidth="1.5"
          />

          {/* Cardinal RA hour labels */}
          {[
            { text: "0h", x: 100, y: 69 },
            { text: "6h", x: 135, y: 104 },
            { text: "12h", x: 100, y: 139 },
            { text: "18h", x: 65, y: 104 },
          ].map((lbl) => (
            <text
              key={lbl.text}
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              fill="var(--star-text-muted)"
              fontSize="10"
              className="font-star-mono"
            >
              {lbl.text}
            </text>
          ))}

          {/* Alidade glowing pointer bar & jewel handle */}
          <motion.g transform={alidadeTransform}>
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="24"
              stroke="var(--star-accent)"
              strokeWidth="1.8"
              style={{ filter: "drop-shadow(0 0 6px var(--star-accent))" }}
            />

            {showJewelFlare ? (
              <g aria-hidden="true" className="pointer-events-none forced-colors:hidden">
                <path
                  d="M100 10L102 22L114 24L102 26L100 38L98 26L86 24L98 22Z"
                  fill="var(--star-spark)"
                  className="star-breathe"
                  style={{ transformOrigin: "100px 24px" }}
                />
                {flareKey > 0 ? (
                  <circle
                    key={flareKey}
                    cx="100"
                    cy="24"
                    r="11"
                    fill="none"
                    stroke="var(--star-accent)"
                    strokeWidth="1.5"
                    className="star-flare-burst"
                    style={{ transformOrigin: "100px 24px" }}
                  />
                ) : null}
              </g>
            ) : null}

            {/* Jewel handle on outer ring */}
            <circle
              cx="100"
              cy="24"
              r="6.5"
              fill="var(--star-spark)"
              stroke="var(--star-accent)"
              strokeWidth="2"
              style={{ filter: "drop-shadow(0 0 10px var(--star-accent))" }}
            />
          </motion.g>
          <circle cx="100" cy="100" r="3.5" fill="var(--star-spark)" />
        </svg>
      </div>

      <div className="space-y-0.5 text-center">
        <p className="font-star-mono text-base font-medium text-[var(--star-text)]">
          {formatValue(normalized)}
        </p>
        <p className="font-star-mono text-[13px] text-[var(--star-text-muted)]">
          方位角 {normalized}°
        </p>
      </div>
    </div>
  );
}
