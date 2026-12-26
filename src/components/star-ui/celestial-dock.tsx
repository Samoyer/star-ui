import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface CelestialDockItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export interface CelestialDockProps {
  items: CelestialDockItem[];
  className?: string;
}

const SLOT_SIZE = 44;
const SLOT_GAP = 12;
const NAV_PAD_X = 14;

function DockIcon({
  item,
  index,
  mouseLocalX,
  magnify,
  navRef,
}: {
  item: CelestialDockItem;
  index: number;
  mouseLocalX: MotionValue<number>;
  magnify: boolean;
  navRef: React.RefObject<HTMLElement | null>;
}) {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);

  // Measure distance strictly against the stationary layout slot (zero feedback loop)
  const distance = useTransform(mouseLocalX, (val) => {
    if (!Number.isFinite(val)) return 180;
    const slot = slotRef.current;
    const nav = navRef.current;
    const center =
      slot && nav && slot.offsetWidth > 0
        ? slot.offsetLeft + slot.offsetWidth / 2
        : NAV_PAD_X + index * (SLOT_SIZE + SLOT_GAP) + SLOT_SIZE / 2;
    return val - center;
  });

  const scaleSync = useTransform(distance, [-110, 0, 110], [1, magnify ? 1.32 : 1, 1]);
  const ySync = useTransform(distance, [-110, 0, 110], [0, magnify ? -6 : 0, 0]);
  const scale = useSpring(scaleSync, { mass: 0.14, stiffness: 320, damping: 22 });
  const y = useSpring(ySync, { mass: 0.14, stiffness: 320, damping: 22 });

  return (
    <div ref={slotRef} className="relative flex w-11 shrink-0 flex-col items-center">
      {hovered ? (
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14 }}
          className="pointer-events-none absolute -top-14 z-30 rounded-[var(--star-radius-sm)] border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-2 py-1 text-[12px] whitespace-nowrap text-[var(--star-text)] shadow-lg"
        >
          {item.label}
        </motion.span>
      ) : null}

      {/* Stationary 44×44 layout box: dock outer border never resizes or jitters */}
      <div className="relative h-11 w-11 shrink-0">
        <motion.button
          type="button"
          aria-label={item.label}
          aria-pressed={item.active}
          style={{
            scale: magnify ? scale : 1,
            y: magnify ? y : 0,
            transformOrigin: "50% 100%",
          }}
          onClick={item.onClick}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          className={cn(
            "relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--star-radius-xl)] border backdrop-blur-md outline-none will-change-transform",
            "transition-[border-color,background-color,color,box-shadow] duration-200",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--star-accent)]",
            hovered ? "z-20" : "z-10",
            item.active
              ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-surface-elevated))] text-[var(--star-spark)] shadow-[0_0_22px_-6px_var(--star-accent)]"
              : "border-[var(--star-border)] bg-[var(--star-surface-elevated)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
          )}
        >
          <span>{item.icon}</span>
        </motion.button>
      </div>

      <span
        aria-hidden="true"
        className={cn(
          "mt-1.5 h-1 w-1 rounded-full transition-opacity duration-200",
          item.active
            ? "bg-[var(--star-spark)] opacity-100 shadow-[0_0_8px_var(--star-accent)]"
            : "bg-[var(--star-text-muted)] opacity-0",
        )}
      />
    </div>
  );
}

export function CelestialDock({ items, className }: CelestialDockProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const mouseLocalX = useMotionValue(Infinity);
  const { isReduced } = useStarMotion();

  const updatePointer = (clientX: number) => {
    if (isReduced || !navRef.current) return;
    const rect = navRef.current.getBoundingClientRect();
    mouseLocalX.set(clientX - rect.left);
  };

  return (
    <nav
      ref={navRef}
      aria-label="星光快捷栏"
      onPointerEnter={(e) => updatePointer(e.clientX)}
      onPointerMove={(e) => updatePointer(e.clientX)}
      onPointerLeave={() => mouseLocalX.set(Infinity)}
      className={cn(
        "relative inline-flex items-end gap-3 rounded-[var(--star-radius-xl)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-surface)_86%,black_14%)] px-3.5 pt-2.5 pb-1.5 backdrop-blur-xl",
        "shadow-[0_18px_48px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_color-mix(in_oklab,var(--star-spark)_20%,transparent)]",
        className,
      )}
    >
      {items.map((item, idx) => (
        <DockIcon
          key={item.id}
          item={item}
          index={idx}
          mouseLocalX={mouseLocalX}
          magnify={!isReduced}
          navRef={navRef}
        />
      ))}
    </nav>
  );
}
