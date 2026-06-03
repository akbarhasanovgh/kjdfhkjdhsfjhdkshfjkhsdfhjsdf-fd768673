import { SeasonalAtmosphere } from "@/components/landing/SeasonalAtmosphere";
import { SpaceBackdrop } from "@/components/SpaceBackdrop";
import { BlackHoleBackdrop } from "@/components/BlackHoleBackdrop";
import { cn } from "@/lib/utils";
import { useSeasonalAnimations } from "@/hooks/useSeasonalAnimations";

/**
 * SeasonalBackdrop — global ambient layer for "chill" surfaces
 * (Profile, Sozlamalar, Pricing, Explore, Home).
 *
 * Switches between three modes based on user preference:
 *   "off"      → renders nothing
 *   "seasonal" → SeasonalAtmosphere (snow/petal/leaf/sunray)
 *   "space"    → SpaceBackdrop (quiet starfield, Grok-inspired)
 *
 * Render this as the FIRST child inside a `relative` container; siblings
 * should sit on `relative z-10`.
 */
export interface SeasonalBackdropProps {
  className?: string;
  intensity?: "lively" | "subtle";
}

export function SeasonalBackdrop({
  className,
  intensity = "lively",
}: SeasonalBackdropProps) {
  const { mode } = useSeasonalAnimations();
  if (mode === "off") return null;
  if (mode === "space") return <SpaceBackdrop className={className} intensity={intensity} />;
  if (mode === "blackhole") return <BlackHoleBackdrop className={className} intensity={intensity} />;
  return (
    <SeasonalAtmosphere
      intensity="subtle"
      className={cn(
        "!fixed inset-0 -z-0",
        intensity === "lively" ? "opacity-[0.85]" : "opacity-100",
        className,
      )}
    />
  );
}
