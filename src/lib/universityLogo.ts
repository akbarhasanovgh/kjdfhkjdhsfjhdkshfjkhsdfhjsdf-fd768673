/**
 * Resolve verified, real university logos using their official domain.
 *
 * Strategy (all free, no API key, zero DB cost):
 *   1. Clearbit Logo API — pulls the official logo straight from the
 *      university's own domain. Highest accuracy for modern wordmark/seal logos.
 *   2. Google high-res favicon — guaranteed fallback if Clearbit returns 404.
 *
 * Because both endpoints are deterministic from the domain, we don't need
 * to backfill the database — the URL is computed at render time and cached
 * by the browser/CDN.
 */

/**
 * Extract the bare hostname from a website URL.
 * Strips protocol, "www.", path, query, and trailing slashes.
 *
 * "https://www.mit.edu/admissions" -> "mit.edu"
 */
export function extractDomain(website: string | null | undefined): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    return url.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

/** Clearbit Logo API — official logo of the org owning the domain. */
export function clearbitLogoUrl(domain: string, size = 128): string {
  return `https://logo.clearbit.com/${domain}?size=${size}`;
}

/** Google's high-res favicon endpoint — works for ~100% of live domains. */
export function googleFaviconUrl(domain: string, size = 128): string {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
}

/**
 * Build the primary + fallback logo URLs for a university website.
 * Returns null if no usable domain can be derived.
 */
export function getUniversityLogo(website: string | null | undefined, size = 128) {
  const domain = extractDomain(website);
  if (!domain) return null;
  return {
    domain,
    primary: clearbitLogoUrl(domain, size),
    fallback: googleFaviconUrl(domain, size),
  };
}
