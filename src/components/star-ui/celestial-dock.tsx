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

function DockIcon({
  item,
  mouseX,
  magnify,
}: {
  item: CelestialDockItem;
  mouseX: MotionValue<number>;
  magnify: boolean;
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 140;
    return val - (bounds.left + bounds.width / 2);
  });

  const widthSync = useTransform(distance, [-120, 0, 120], [44, magnify ? 62 : 44, 44]);
  const width = useSpring(widthSync, { mass: 0.14, stiffness: 260, damping: 18 });

  return (
    <div className="relative flex flex-col items-center">
      {hovered ? (
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14 }}
          className="pointer-events-none absolute -top-9 rounded-md border border-[var(--star-border-strong)] bg-[var(--star-surface-elevated)] px-2 py-1 text-[12px] whitespace-nowrap text-[var(--star-text)] shadow-lg"
        >
          {item.label}
        </motion.span>
      ) : null}

      <motion.button
        ref={ref}
        type="button"
        aria-label={item.label}
        aria-pressed={item.active}
        style={{ width, height: width }}
        onClick={item.onClick}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className={cn(
          "relative flex cursor-pointer items-center justify-center rounded-2xl border backdrop-blur-md",
          "transition-[border-color,background-color,color,box-shadow] duration-200",
          item.active
            ? "border-[var(--star-accent)] bg-[color-mix(in_oklab,var(--star-accent)_22%,var(--star-surface-elevated))] text-[var(--star-spark)] shadow-[0_0_22px_-6px_var(--star-accent)]"
            : "border-[var(--star-border)] bg-[var(--star-surface-elevated)] text-[var(--star-text-muted)] hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
        )}
      >
        <span className="scale-100">{item.icon}</span>
      </motion.button>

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
  const mouseX = useMotionValue(Infinity);
  const { isReduced } = useStarMotion();

  return (
    <nav
      aria-label="星光快捷栏"
      onPointerMove={(e) => {
        if (!isReduced) mouseX.set(e.clientX);
      }}
      onPointerLeave={() => mouseX.set(Infinity)}
      className={cn(
        "relative inline-flex items-end gap-2 rounded-2xl border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-surface)_86%,black_14%)] px-3 pt-2.5 pb-1.5 backdrop-blur-xl",
        "shadow-[0_18px_48px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_color-mix(in_oklab,var(--star-spark)_20%,transparent)]",
        className,
      )}
    >
      {items.map((item) => (
        <DockIcon key={item.id} item={item} mouseX={mouseX} magnify={!isReduced} />
      ))}
    </nav>
  );
}
