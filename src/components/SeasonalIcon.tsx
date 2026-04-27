import { Flower2, Sun, Snowflake, Leaf, type LucideProps } from "lucide-react";
import { useSeasonOverride } from "@/hooks/useSeasonOverride";
import type { Season } from "@/lib/season";

/**
 * SeasonalIcon — swaps a Lucide icon based on the active season.
 *
 *   spring → Flower2  (cute circle blossom)
 *   summer → Sun      (warm radial)
 *   autumn → Leaf     (gentle leaf)
 *   winter → Snowflake (crystal)
 *
 * Use anywhere we'd otherwise hard-code Sparkles for a "magic" CTA —
 * it ties small actions back into the same seasonal language as the
 * ambient backdrop and seasonal-burst microinteractions.
 */
export interface SeasonalIconProps extends LucideProps {
  /** Optional override — useful for previews or theming admin UI */
  season?: Season;
}

const ICON_BY_SEASON = {
  spring: Flower2,
  summer: Sun,
  autumn: Leaf,
  winter: Snowflake,
} as const;

export function SeasonalIcon({ season, ...props }: SeasonalIconProps) {
  const { effectiveSeason } = useSeasonOverride();
  const Icon = ICON_BY_SEASON[season ?? effectiveSeason];
  return <Icon {...props} />;
}
