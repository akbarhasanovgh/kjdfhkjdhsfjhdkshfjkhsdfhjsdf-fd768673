// useFlashcardImage — fetches a single related image for a given word/term.
//
// Source: Openverse API (https://api.openverse.org/) — Creative Commons
// search across Wikimedia, Flickr, museums, etc. It is fully public, requires
// no API key, has no per-app quotas, and supports CORS from the browser.
//
// Strategy:
//   1. Try Openverse first — license-safe, broad catalogue, fast.
//   2. Fall back to the SerpApi-free Wikipedia REST summary, which returns a
//      thumbnail for most concrete nouns and avoids any auth.
//   3. Memoize results in-memory + sessionStorage so we never hit the network
//      twice for the same term inside a session. Failures are also cached so
//      we don't hammer the API for words with no good picture.
import { useEffect, useState } from "react";

const MEM_CACHE = new Map<string, string | null>();
const SS_PREFIX = "flashcard-img:";

function readSessionCache(key: string): string | null | undefined {
  try {
    const raw = sessionStorage.getItem(SS_PREFIX + key);
    if (raw === null) return undefined;
    return raw === "" ? null : raw;
  } catch {
    return undefined;
  }
}
function writeSessionCache(key: string, value: string | null) {
  try {
    sessionStorage.setItem(SS_PREFIX + key, value ?? "");
  } catch {
    /* quota — ignore */
  }
}

async function fetchOpenverse(term: string): Promise<string | null> {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
    term,
  )}&page_size=1&mature=false&license_type=commercial`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const json = (await res.json()) as { results?: Array<{ thumbnail?: string; url?: string }> };
  const first = json.results?.[0];
  return first?.thumbnail || first?.url || null;
}

async function fetchWikipediaThumb(term: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    term,
  )}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    thumbnail?: { source?: string };
    originalimage?: { source?: string };
  };
  return json.thumbnail?.source || json.originalimage?.source || null;
}

/**
 * Returns `{ url, loading }` for a given term. `url` is null when no image
 * could be found (we still cache the null so we don't keep retrying).
 */
export function useFlashcardImage(term: string | null | undefined) {
  const key = (term ?? "").trim().toLowerCase();
  const initial = key ? (MEM_CACHE.has(key) ? MEM_CACHE.get(key)! : readSessionCache(key)) : undefined;
  const [url, setUrl] = useState<string | null | undefined>(initial);

  useEffect(() => {
    if (!key) {
      setUrl(null);
      return;
    }
    // Already known (from this hook instance state, or from caches)
    if (MEM_CACHE.has(key)) {
      setUrl(MEM_CACHE.get(key) ?? null);
      return;
    }
    const cached = readSessionCache(key);
    if (cached !== undefined) {
      MEM_CACHE.set(key, cached);
      setUrl(cached);
      return;
    }

    let cancelled = false;
    setUrl(undefined); // loading
    (async () => {
      let result: string | null = null;
      try {
        result = await fetchOpenverse(key);
        if (!result) result = await fetchWikipediaThumb(key);
      } catch {
        result = null;
      }
      if (cancelled) return;
      MEM_CACHE.set(key, result);
      writeSessionCache(key, result);
      setUrl(result);
    })();

    return () => {
      cancelled = true;
    };
  }, [key]);

  return { url: url ?? null, loading: url === undefined };
}
