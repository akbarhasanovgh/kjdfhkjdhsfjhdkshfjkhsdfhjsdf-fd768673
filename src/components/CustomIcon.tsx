import { cn } from "@/lib/utils";
import { useCustomIconUrl, type IconKey } from "@/hooks/useCustomIcons";
import type { LucideIcon } from "lucide-react";

interface Props {
  /** Stable key (e.g. "sidebar.home"). If admin has uploaded an override, the image is rendered instead of the fallback Lucide icon. */
  iconKey: IconKey;
  fallback: LucideIcon;
  className?: string;
  strokeWidth?: number;
}

/**
 * Renders either an admin-uploaded image (from `custom_icons`) or the
 * provided Lucide fallback. Sized purely via className so callers keep
 * full layout control.
 */
export function CustomIcon({ iconKey, fallback: Fallback, className, strokeWidth = 2 }: Props) {
  const url = useCustomIconUrl(iconKey);
  if (url) {
    return (
      <img
        src={url}
        alt=""
        aria-hidden
        className={cn("object-contain", className)}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return <Fallback className={className} strokeWidth={strokeWidth} />;
}
