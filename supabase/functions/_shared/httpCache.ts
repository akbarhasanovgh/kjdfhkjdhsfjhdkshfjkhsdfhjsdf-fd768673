// Server-side response cache for upstream API calls (Wikipedia, YouTube meta,
// OnThisDay, uselessfacts, etc.). Backed by public.http_response_cache.
//
// Usage:
//   const cached = await cacheGet(supabase, "wiki:page:uz:Toshkent");
//   if (cached) return new Response(JSON.stringify(cached), { headers: cdn(headers, 86400) });
//   const fresh = await doWork();
//   await cacheSet(supabase, "wiki:page:uz:Toshkent", fresh, 60 * 60 * 24 * 30);
//   return new Response(JSON.stringify(fresh), { headers: cdn(headers, 86400) });

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

export async function cacheGet<T = unknown>(
  admin: SupabaseClient,
  key: string,
): Promise<T | null> {
  try {
    const { data, error } = await admin
      .from("http_response_cache")
      .select("payload, expires_at")
      .eq("cache_key", key)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error || !data) return null;
    return data.payload as T;
  } catch {
    return null;
  }
}

export async function cacheSet(
  admin: SupabaseClient,
  key: string,
  payload: unknown,
  ttlSeconds: number,
  namespace = "default",
): Promise<void> {
  try {
    const expires_at = new Date(Date.now() + ttlSeconds * 1000).toISOString();
    await admin.from("http_response_cache").upsert(
      { cache_key: key, namespace, payload, expires_at },
      { onConflict: "cache_key" },
    );
  } catch {
    /* best-effort cache, never fail the request */
  }
}

// Returns a Cache-Control header value tuned for CDN + browser caching.
// max-age: how long the browser caches.
// s-maxage: how long a CDN (Cloudflare/Supabase Smart CDN) caches.
// stale-while-revalidate: serve stale instantly while revalidating in background.
export function cdnCacheControl(maxAgeSec: number, swrSec = maxAgeSec * 2): string {
  return `public, max-age=${maxAgeSec}, s-maxage=${maxAgeSec}, stale-while-revalidate=${swrSec}`;
}

// Weak ETag from a stable JSON serialization.
export async function weakEtag(payload: unknown): Promise<string> {
  const enc = new TextEncoder().encode(JSON.stringify(payload));
  const hash = await crypto.subtle.digest("SHA-1", enc);
  const hex = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `W/"${hex.slice(0, 16)}"`;
}
