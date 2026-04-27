import { useState, memo } from "react";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface UniversityLogoProps {
  logoUrl: string | null | undefined;
  name: string;
  className?: string;
}

/**
 * Circular university logo. Renders the permanent CDN URL stored in
 * `universities.logo_url` (backfilled once via the
 * `backfill-university-logos` edge function). Falls back to a clean
 * Building icon if the row hasn't been backfilled yet or the image fails
 * to load.
 */
export const UniversityLogo = memo(function UniversityLogo({
  logoUrl,
  name,
  className,
}: UniversityLogoProps) {
  const [errored, setErrored] = useState(false);

  if (!logoUrl || errored) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-full bg-secondary text-muted-foreground shrink-0 ring-1 ring-border/40",
          className,
        )}
        aria-hidden
      >
        <Building2 className="h-1/2 w-1/2" strokeWidth={2} />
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
