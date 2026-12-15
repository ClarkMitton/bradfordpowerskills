import { Art } from "./Art";
import { cn } from "@/lib/utils";

/** "Power" in ink, "ED" on a highlighter stroke, with the Common Thread beneath. */
export function Wordmark({ className, size = "text-3xl", light = false }: { className?: string; size?: string; light?: boolean }) {
  return (
    <span
      className={cn("relative inline-block font-heading font-extrabold leading-none tracking-tight", size, light ? "text-white" : "text-foreground", className)}
    >
      Power
      <span className="rounded-sm px-[0.08em] text-[#2B1E52]" style={{ background: "linear-gradient(transparent 56%, #FFD93D 56%, #FFD93D 92%, transparent 92%)" }}>
        ED
      </span>
      <svg viewBox="0 0 340 14" preserveAspectRatio="none" aria-hidden="true" className="absolute left-0 right-0 -bottom-2 h-2 w-full">
        <path d="M2 8C40-2 78 16 116 8S192-2 230 8 306 16 338 8" fill="none" stroke={light ? "#FFFFFF" : "#5B3FD1"} strokeOpacity={0.7} strokeWidth={2.5} strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Lockup({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Art name="tile" className="w-11 shrink-0" />
      <Wordmark light={light} />
    </div>
  );
}
