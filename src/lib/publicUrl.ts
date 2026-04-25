/**
 * Returns the canonical public origin for share links / OG tags.
 * Always points to the production custom domain (edupath.uz),
 * regardless of whether the user is on a Lovable preview URL,
 * a *.lovable.app subdomain, or localhost during development.
 */
const PRODUCTION_ORIGIN = "https://edupath.uz";

export function getPublicOrigin(): string {
  if (typeof window === "undefined") return PRODUCTION_ORIGIN;

  const host = window.location.hostname;

  // On the real production domain, use whatever protocol/host we're on.
  if (host === "edupath.uz" || host.endsWith(".edupath.uz")) {
    return window.location.origin;
  }

  // On any Lovable preview / staging origin, force the public domain
  // so shared links point to edupath.uz instead of the preview URL.
  return PRODUCTION_ORIGIN;
}

export function getPublicUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${getPublicOrigin()}${cleanPath}`;
}
