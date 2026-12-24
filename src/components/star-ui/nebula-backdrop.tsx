import { cn } from "@/lib/cn";

export interface NebulaBackdropProps {
  className?: string;
  intensity?: "soft" | "balanced" | "intense";
  variant?: "horizon" | "aurora" | "core";
}

const INTENSITY_OPACITY = {
  soft: "opacity-60",
  balanced: "opacity-90",
  intense: "opacity-100",
};

export function NebulaBackdrop({
  className,
  intensity = "balanced",
  variant = "horizon",
}: NebulaBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        INTENSITY_OPACITY[intensity],
        className,
      )}
    >
      <div
        className={cn(
          "star-nebula-cloud-a absolute rounded-full blur-3xl",
          variant === "core"
            ? "-top-24 left-1/2 h-[34rem] w-[52rem] -translate-x-1/2"
            : variant === "aurora"
              ? "-left-32 top-0 h-[36rem] w-[54rem]"
              : "-top-40 left-[12%] h-[34rem] w-[46rem]",
        )}
        style={{
          background:
            "radial-gradient(closest-side, var(--star-nebula-1) 0%, transparent 72%)",
        }}
      />
      <div
        className={cn(
          "star-nebula-cloud-b absolute rounded-full blur-3xl",
          variant === "core"
            ? "bottom-[-10rem] right-[12%] h-[30rem] w-[44rem]"
            : variant === "aurora"
              ? "right-[-8rem] top-[14%] h-[32rem] w-[48rem]"
              : "right-[8%] top-[8%] h-[32rem] w-[44rem]",
        )}
        style={{
          background:
            "radial-gradient(closest-side, var(--star-nebula-2) 0%, transparent 72%)",
        }}
      />
      <div
        className="absolute bottom-[-12rem] left-1/2 h-[28rem] w-[62rem] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, var(--star-nebula-3) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}
