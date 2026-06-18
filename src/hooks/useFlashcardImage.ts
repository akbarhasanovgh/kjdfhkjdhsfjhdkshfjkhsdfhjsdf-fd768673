// useFlashcardImage — fetches a contextually relevant image for a vocabulary
// flashcard via the `flashcard-image` edge function.
//
// The server runs a hybrid waterfall:
//   1. DB cache (vocabulary_images) — instant, free, shared across users
//   2. Wikipedia REST API — concrete nouns
//   3. Lovable AI image generation (Nano Banana) — illustration + 3D style
//      for abstract words. Result is uploaded to storage and cached forever.
//
// The same safe-image policy as before (religion, politics, real people,
// weapons, NSFW, drugs, gore) is enforced on both client and server.

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface FlashcardImageContext {
  term: string | null | undefined;
  partOfSpeech?: string | null;
  definition?: string | null;
  example?: string | null;
  /**
   * Row id from `public.vocab_words` if this card comes from an admin-curated
   * "to'plam". The server uses this id to verify the word belongs to an
   * ACTIVE admin set before allowing image lookup. Saved SAT/IELTS words in
   * "Mening so'zlarim" should pass the matching admin word id so they reuse
   * the same curated image cache.
   *
   * The server NEVER trusts a client-supplied "allow" flag. Approval is
   * derived from the existence of this row id in the admin-only
   * `vocab_words` table (writes are RLS-restricted to admins).
   */
  vocabWordId?: string | null;
}

const MEM_CACHE = new Map<string, string | null>();
// In-flight promise dedup: if two callers ask for the same word at the same
// time, they share a single backend request instead of firing two.
const INFLIGHT = new Map<string, Promise<string | null>>();
const SS_PREFIX = "flashcard-img-v9:"; // v9: stop caching null results

// --- session cache ---------------------------------------------------------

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

// --- client-side safety mirror --------------------------------------------
// Short-circuit before even calling the function for clearly banned content.
const SENSITIVE_BLOCKLIST = [
  /\bqur'?an\b/i, /\bquran\b/i, /\bislam\b/i, /\bmuslim\b/i, /\bmosque\b/i,
  /\bbible\b/i, /\bchristian\b/i, /\bchurch\b/i, /\bjesus\b/i,
  /\btorah\b/i, /\bjewish\b/i, /\bjudaism\b/i, /\bhindu\b/i, /\bbuddh/i,
  /\bsikh\b/i, /\breligion\b/i, /\bprophet\b/i, /\bsaint\b/i,
  /\bpolitician\b/i, /\bpresident of\b/i, /\bprime minister\b/i,
  /\bdictator\b/i, /\belection\b/i, /\bparliament\b/i, /\bnazi\b/i,
  /\bmonarch\b/i, /\bking of\b/i, /\bqueen of\b/i, /\bemperor\b/i,
  /\bweapon\b/i, /\bfirearm\b/i, /\bpistol\b/i, /\brifle\b/i, /\bgun\b/i,
  /\bmissile\b/i, /\bbomb\b/i, /\bgrenade\b/i, /\bwar\b/i,
  /\bgenocide\b/i, /\bmassacre\b/i, /\bterroris/i,
  /\bcocaine\b/i, /\bheroin\b/i, /\bcannabis\b/i, /\bmarijuana\b/i,
  /\bnude\b/i, /\bnudity\b/i, /\berotic\b/i, /\bporn/i, /\bsexual\b/i,
  /\bgenital\b/i, /\bvulva\b/i, /\bpenis\b/i, /\bvagina\b/i,
  /\bintimate\b/i, /\bintercourse\b/i, /\bfetish\b/i, /\bprostitut/i,
  /\bcorpse\b/i, /\bgore\b/i, /\bexecution\b/i, /\btorture\b/i,
  /\bsuicide\b/i, /\bself-harm\b/i,
  /\bracis/i, /\bsupremac/i, /\bextremis/i,
];

function violatesSafePolicy(ctx: FlashcardImageContext): boolean {
  const blob = [
    ctx.term ?? "",
    ctx.definition ?? "",
    ctx.example ?? "",
    ctx.partOfSpeech ?? "",
  ].join(" ").toLowerCase();
  if (!blob.trim()) return false;
  return SENSITIVE_BLOCKLIST.some((re) => re.test(blob));
}

// --- prewarm ---------------------------------------------------------------

// --- per-sense cache key (mirrors server-side definitionFingerprint) ------
// Both client and server normalize the definition the same way so the
// MEM/session cache key matches the row in `vocabulary_images`.
const STOPWORDS = new Set([
  "the","a","an","of","to","in","on","at","by","for","with","and","or","but",
  "is","are","was","were","be","been","being","as","that","this","these",
  "those","it","its","such","any","some","from","into","than","then","so",
  "very","more","most","less","least","not","no","do","does","did","have",
  "has","had","having","can","may","might","will","would","should","shall",
  "could","one","two","many","much","other","another","also","esp",
  "especially","often","usually","typically","something","someone","somebody",
  "anything","anyone","everyone","everything","person","people","thing",
  "things","way","kind","sort","type",
]);

function normalizeDefinition(def: string | null | undefined): string {
  if (!def) return "";
  const cleaned = def
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(noun|verb|adjective|adverb|n\.|v\.|adj\.|adv\.)\b/gi, " ")
    .replace(/[;:].*$/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  const tokens = cleaned
    .split(/[^a-z'-]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  if (tokens.length === 0) return "";
  return Array.from(new Set(tokens)).sort().slice(0, 8).join(" ").slice(0, 80);
}

function buildCacheKey(ctx: FlashcardImageContext): string {
  const term = (ctx.term ?? "").trim().toLowerCase();
  if (!term) return "";
  const sense = normalizeDefinition(ctx.definition);
  return `${term}|${sense}`;
}

// --- prewarm ---------------------------------------------------------------

function prewarmImage(url: string) {
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  } catch {
    /* ignore */
  }
}

// --- backend call ----------------------------------------------------------

async function fetchFromBackend(
  ctx: FlashcardImageContext,
): Promise<string | null> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      url: string | null;
      source: string;
    }>("flashcard-image", {
      body: {
        term: ctx.term,
        definition: ctx.definition,
        example: ctx.example,
        partOfSpeech: ctx.partOfSpeech,
        // Server verifies this id against the admin-only vocab_words table.
        vocabWordId: ctx.vocabWordId ?? null,
      },
    });
    if (error) {
      console.warn("flashcard-image error:", error.message);
      return null;
    }
    return data?.url ?? null;
  } catch (e) {
    console.warn("flashcard-image fetch failed:", e);
    return null;
  }
}

/**
 * Dedup wrapper: if the same key is already being fetched, both callers
 * share the in-flight promise instead of firing two backend requests.
 */
function fetchOnce(key: string, ctx: FlashcardImageContext): Promise<string | null> {
  const existing = INFLIGHT.get(key);
  if (existing) return existing;
  const p = fetchFromBackend(ctx).finally(() => {
    INFLIGHT.delete(key);
  });
  INFLIGHT.set(key, p);
  return p;
}

// --- hook ------------------------------------------------------------------

export function useFlashcardImage(
  termOrCtx: string | null | undefined | FlashcardImageContext,
) {
  const ctx: FlashcardImageContext =
    typeof termOrCtx === "string" || termOrCtx == null
      ? { term: termOrCtx as string | null | undefined }
      : termOrCtx;

  const vocabWordId = ctx.vocabWordId ?? null;
  const policyBlocked = violatesSafePolicy(ctx);
  const key = policyBlocked ? "" : buildCacheKey(ctx);

  const initial = key && vocabWordId
    ? MEM_CACHE.has(key)
      ? MEM_CACHE.get(key)!
      : readSessionCache(key)
    : null;
  const [url, setUrl] = useState<string | null | undefined>(initial);

  useEffect(() => {
    if (!key) {
      setUrl(null);
      return;
    }
    // Images are only served through verified admin vocab ids. Plain manual
    // words stay text-only, but saved SAT/IELTS words receive a resolved id.
    if (!vocabWordId) {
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
      const result = await fetchOnce(key, ctx);
      if (cancelled) return;
      // Only cache positive results — null means generation failed and we
      // want the next mount/visit to retry instead of being stuck.
      if (result) {
        MEM_CACHE.set(key, result);
        writeSessionCache(key, result);
        prewarmImage(result);
      }
      setUrl(result);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, vocabWordId]);

  return { url: url ?? null, loading: url === undefined };
}

/**
 * Background prefetch — call for upcoming flashcards so the image is ready
 * by the time the user advances. Idempotent and cache-aware.
 */
export function prefetchFlashcardImage(ctx: FlashcardImageContext) {
  if (violatesSafePolicy(ctx)) return;
  // Same gate as the hook: only prefetch when a verified admin word id exists.
  if (!ctx.vocabWordId) return;
  const key = buildCacheKey(ctx);
  if (!key) return;
  if (MEM_CACHE.has(key)) return;
  const cached = readSessionCache(key);
  if (cached !== undefined) {
    MEM_CACHE.set(key, cached);
    if (cached) prewarmImage(cached);
    return;
  }
  void fetchOnce(key, ctx).then((result) => {
    if (result) {
      MEM_CACHE.set(key, result);
      writeSessionCache(key, result);
      prewarmImage(result);
    }
  });
}
