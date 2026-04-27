import { useState, memo } from "react";
import { Building2, Award } from "lucide-react";
import { cn } from "@/lib/utils";

interface EntityLogoProps {
  logoUrl: string | null | undefined;
  name: string;
  className?: string;
  /** Fallback icon variant */
  variant?: "university" | "scholarship";
}

/**
 * Circular logo for universities or scholarships. Renders the permanent CDN
 * URL stored on the row. Falls back to a clean lucide icon if the row hasn't
 * been backfilled yet or the image fails to load.
 */
export const EntityLogo = memo(function EntityLogo({
  logoUrl,
  name,
  className,
  variant = "university",
}: EntityLogoProps) {
  const [errored, setErrored] = useState(false);

  if (!logoUrl || errored) {
    const FallbackIcon = variant === "scholarship" ? Award : Building2;
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-full bg-secondary text-muted-foreground shrink-0 ring-1 ring-border/40",
          className,
        )}
        aria-hidden
      >
        <FallbackIcon className="h-1/2 w-1/2" strokeWidth={2} />
      </div>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={`${name} logo`}
      loading="lazy"
      decoding="async"
      onError={() => setErrored(true)}
      className={cn(
        "rounded-full object-contain bg-white shrink-0 ring-1 ring-border/40 p-0.5",
        className,
      )}
    />
  );
});
