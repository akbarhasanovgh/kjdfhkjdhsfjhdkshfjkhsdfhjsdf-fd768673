import { SeasonalAtmosphere } from "@/components/landing/SeasonalAtmosphere";
import { SpaceBackdrop } from "@/components/SpaceBackdrop";
import { BlackHoleBackdrop } from "@/components/BlackHoleBackdrop";
import {
  AuroraBackdrop,
  NebulaBackdrop,
  SunsetBackdrop,
  MeshBackdrop,
  OceanBackdrop,
} from "@/components/AmbientScenes";
import { cn } from "@/lib/utils";
import { useSeasonalAnimations } from "@/hooks/useSeasonalAnimations";

/**
 * SeasonalBackdrop — global ambient layer. Mounted ONCE at the app root so
 * it persists across route changes (no canvas re-init / no flash on
 * navigation). Pages should NOT render this themselves.
 *
 * Default is "off" (clean white surface) — only the user can opt in from
 * Sozlamalar.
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
  if (mode === "aurora") return <AuroraBackdrop className={className} intensity={intensity} />;
  if (mode === "nebula") return <NebulaBackdrop className={className} intensity={intensity} />;
  if (mode === "sunset") return <SunsetBackdrop className={className} intensity={intensity} />;
  if (mode === "mesh") return <MeshBackdrop className={className} intensity={intensity} />;
  if (mode === "ocean") return <OceanBackdrop className={className} intensity={intensity} />;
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
