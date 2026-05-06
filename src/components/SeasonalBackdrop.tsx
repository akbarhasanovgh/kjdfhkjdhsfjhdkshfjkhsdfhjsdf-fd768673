import { SeasonalAtmosphere } from "@/components/landing/SeasonalAtmosphere";
import { cn } from "@/lib/utils";
import { useSeasonalAnimations } from "@/hooks/useSeasonalAnimations";

/**
 * SeasonalBackdrop — global ambient seasonal layer for "chill" surfaces
 * (Profile, Sozlamalar, Pricing, Explore, Home).
 *
 * Wraps `SeasonalAtmosphere` in `intensity="subtle"` mode but with a slight
 * opacity bump for surfaces that have a lot of breathing room. Particles
 * (spring petals, autumn leaves, winter snow, summer sunrays) auto-detect
 * from the device season — same engine as /home, same vocabulary as the
 * `triggerSeasonalBurst` microinteractions, so the whole platform shares
 * one cohesive seasonal language.
 *
 * Render this as the FIRST child inside a `relative` container; its content
 * siblings should sit on `relative z-10`.
 */
export interface SeasonalBackdropProps {
  className?: string;
  /**
   * `lively` — for big empty pages (Profile, Settings, Pricing). +25% opacity.
   * `subtle` — matches /home exactly. Use on dense list pages.
   */
  intensity?: "lively" | "subtle";
}

export function SeasonalBackdrop({
  className,
  intensity = "lively",
}: SeasonalBackdropProps) {
  const { enabled } = useSeasonalAnimations();
  if (!enabled) return null;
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
