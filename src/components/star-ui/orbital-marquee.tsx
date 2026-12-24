import React from "react";
import { cn } from "@/lib/cn";
import { useStarMotion } from "./star-provider";

export interface OrbitalMarqueeProps {
  children: React.ReactNode;
  direction?: "left" | "right" | "up" | "down";
  speedSec?: number;
  pauseOnHover?: boolean;
  fadeEdges?: boolean;
  gap?: string;
  className?: string;
}

export function OrbitalMarquee({
  children,
  direction = "left",
  speedSec = 26,
  pauseOnHover = true,
  fadeEdges = true,
  gap = "1.25rem",
  className,
}: OrbitalMarqueeProps) {
  const { isReduced } = useStarMotion();
  const isVertical = direction === "up" || direction === "down";
  const isReverse = direction === "right" || direction === "down";

  const trackStyle: React.CSSProperties & { "--star-marquee-duration": string } = {
    "--star-marquee-duration": `${Math.max(2, speedSec)}s`,
  };

  const groupStyle: React.CSSProperties = isVertical
    ? { gap, paddingBlockEnd: isReduced ? undefined : gap }
    : { gap, paddingInlineEnd: isReduced ? undefined : gap };

  return (
    <div
      className={cn(
        "relative",
        isReduced
          ? cn("star-scroll-area", isVertical ? "overflow-y-auto" : "overflow-x-auto")
          : "overflow-hidden",
        fadeEdges &&
          !isReduced &&
          (isVertical
            ? "[mask-image:linear-gradient(to_bottom,transparent_0%,#000_8%,#000_92%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,#000_8%,#000_92%,transparent_100%)] forced-colors:[mask-image:none] forced-colors:[-webkit-mask-image:none]"
            : "[mask-image:linear-gradient(to_right,transparent_0%,#000_8%,#000_92%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,#000_8%,#000_92%,transparent_100%)] forced-colors:[mask-image:none] forced-colors:[-webkit-mask-image:none]"),
        className,
      )}
    >
      <div
        data-orientation={isVertical ? "vertical" : "horizontal"}
        data-reverse={isReverse ? "true" : "false"}
        data-pause-hover={pauseOnHover ? "true" : "false"}
        style={trackStyle}
        className={cn(
          "star-marquee-track flex",
          isVertical ? "h-max flex-col" : "w-max flex-row items-center",
          isReduced && "animate-none will-change-auto",
        )}
      >
        <div
          style={groupStyle}
          className={cn("flex shrink-0", isVertical ? "flex-col" : "flex-row items-center")}
        >
          {children}
        </div>
        {!isReduced && (
          <div
            aria-hidden="true"
            inert
            style={groupStyle}
            className={cn("flex shrink-0", isVertical ? "flex-col" : "flex-row items-center")}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
