import { useState, memo } from "react";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getUniversityLogo } from "@/lib/universityLogo";

interface UniversityLogoProps {
  website: string | null | undefined;
  name: string;
  className?: string;
  size?: number;
}

/**
 * Circular university logo. Pulls the verified, real logo from the
 * university's own domain via Clearbit, falls back to a high-res favicon,
 * and finally to a clean building icon if the domain is missing or both
 * sources 404.
 */
export const UniversityLogo = memo(function UniversityLogo({
  website,
  name,
  className,
  size = 128,
}: UniversityLogoProps) {
  const logo = getUniversityLogo(website, size);
  // 0 = clearbit, 1 = google favicon, 2 = icon fallback
  const [stage, setStage] = useState<0 | 1 | 2>(logo ? 0 : 2);

  if (!logo || stage === 2) {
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

  const src = stage === 0 ? logo.primary : logo.fallback;

  return (
    <img
      src={src}
      alt={`${name} logo`}
      loading="lazy"
      decoding="async"
      onError={() => setStage((s) => (s === 0 ? 1 : 2))}
      className={cn(
        "rounded-full object-contain bg-white shrink-0 ring-1 ring-border/40 p-0.5",
        className,
      )}
    />
  );
});
