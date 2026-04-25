// useFlashcardImage — fetches a single related image for a vocabulary term.
//
// Sources (all free, no API key, no per-app quotas, CORS-enabled):
//   1. Wikipedia REST `page/summary` — direct hit if the word IS a page title
//      ("strength" → strength page). Best semantic match.
//   2. Wikipedia REST search → first hit's summary thumbnail. Catches words
//      that are not page titles (e.g. "attributable" → "Attribution"-style
//      hit, "running" → marathon, etc.).
//   3. Openverse Creative Commons image search as a final fallback. We bias
//      toward photographs and dedupe obviously bad noise.
//
// Caching:
//   In-memory + sessionStorage. Failures are also cached so we don't hammer
//   the API for words with no good picture.
import { useEffect, useState } from "react";

const MEM_CACHE = new Map<string, string | null>();
const SS_PREFIX = "flashcard-img-v2:"; // bump version to drop bad v1 cache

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

/** Direct page summary — hits if the word itself is a Wikipedia page title. */
async function fetchWikipediaSummary(term: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(term)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    type?: string;
    thumbnail?: { source?: string };
    originalimage?: { source?: string };
  };
  // Skip disambiguation pages — they rarely have a useful image.
  if (json.type === "disambiguation") return null;
  return json.thumbnail?.source || json.originalimage?.source || null;
}

/** Search Wikipedia, then pull the summary thumbnail of the top hit. */
async function fetchWikipediaSearchThumb(term: string): Promise<string | null> {
  const searchUrl =
    `https://en.wikipedia.org/w/api.php?` +
    `action=query&list=search&format=json&origin=*&srlimit=3&srsearch=${encodeURIComponent(term)}`;
  const res = await fetch(searchUrl);
  if (!res.ok) return null;
  const json = (await res.json()) as {
    query?: { search?: Array<{ title?: string }> };
  };
  const hits = json.query?.search ?? [];
  for (const hit of hits) {
    if (!hit.title) continue;
    const thumb = await fetchWikipediaSummary(hit.title);
    if (thumb) return thumb;
  }
  return null;
}

/**
 * Openverse fallback. We request only photographs (better match for vocabulary)
 * and skip results without a thumbnail.
 */
async function fetchOpenverse(term: string): Promise<string | null> {
  const url =
    `https://api.openverse.org/v1/images/?` +
    `q=${encodeURIComponent(term)}&page_size=5&mature=false&category=photograph&license_type=commercial`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    results?: Array<{ thumbnail?: string; url?: string; title?: string }>;
  };
  for (const r of json.results ?? []) {
    const u = r.thumbnail || r.url;
    if (u) return u;
  }
  return null;
}

/** Try resolution strategies in order; first non-null wins. */
async function resolveImage(term: string): Promise<string | null> {
  try {
    const direct = await fetchWikipediaSummary(term);
    if (direct) return direct;
  } catch {
    /* keep falling through */
  }
  try {
    const searched = await fetchWikipediaSearchThumb(term);
    if (searched) return searched;
  } catch {
    /* keep falling through */
  }
  try {
    return await fetchOpenverse(term);
  } catch {
    return null;
  }
}

/**
 * Returns `{ url, loading }` for a given term. `url` is null when no image
 * could be found (we still cache the null so we don't keep retrying).
 */
export function useFlashcardImage(term: string | null | undefined) {
  const key = (term ?? "").trim().toLowerCase();
  const initial = key
    ? MEM_CACHE.has(key)
      ? MEM_CACHE.get(key)!
      : readSessionCache(key)
    : undefined;
  const [url, setUrl] = useState<string | null | undefined>(initial);

  useEffect(() => {
    if (!key) {
      setUrl(null);
      return;
    }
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
      const result = await resolveImage(key);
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
