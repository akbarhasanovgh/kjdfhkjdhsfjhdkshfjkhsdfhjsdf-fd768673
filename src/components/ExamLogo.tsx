import { cn } from "@/lib/utils";

/**
 * Exam wordmark badges — simple, recognizable, brand-colored marks
 * used as inline "logos" next to SAT / IELTS picker cards.
 *
 * These are abstract wordmarks (not official trademarks), styled in the
 * brand colors users associate with each exam:
 *   - SAT   : College Board navy/blue
 *   - IELTS : British Council red
 */

type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, { box: string; text: string; sub: string }> = {
  sm: { box: "h-9 w-12 rounded-md", text: "text-[11px]", sub: "text-[7px]" },
  md: { box: "h-11 w-14 rounded-lg", text: "text-[13px]", sub: "text-[8px]" },
  lg: { box: "h-14 w-[72px] rounded-xl", text: "text-[17px]", sub: "text-[9px]" },
};

export function SatLogo({ size = "md", className }: { size?: Size; className?: string }) {
  const s = SIZE[size];
  return (
    <div
      className={cn(
        "inline-flex flex-col items-center justify-center font-extrabold leading-none tracking-tight text-white shadow-xs select-none",
        s.box,
        className,
      )}
      style={{ background: "#0b3d8c" }}
      aria-label="SAT"
    >
      <span className={cn("font-black tracking-[0.04em]", s.text)}>SAT</span>
      <span className={cn("mt-0.5 font-semibold opacity-80", s.sub)}>EXAM</span>
    </div>
  );
}

export function IeltsLogo({ size = "md", className }: { size?: Size; className?: string }) {
  const s = SIZE[size];
  return (
    <div
      className={cn(
        "inline-flex flex-col items-center justify-center font-extrabold leading-none tracking-tight text-white shadow-xs select-none",
        s.box,
        className,
      )}
      style={{ background: "#c8102e" }}
      aria-label="IELTS"
    >
      <span className={cn("font-black tracking-[0.02em]", s.text)}>IELTS</span>
      <span className={cn("mt-0.5 font-semibold opacity-85", s.sub)}>EXAM</span>
    </div>
  );
}
