// useFlashcardImage — fetches a single contextually relevant image for a
// vocabulary flashcard.
//
// Why this is hard: a bare term lookup ("apex") returns whatever Wikipedia
// thinks is most popular — often a video game, band, or product
// ("Apex Legends"). For a vocabulary learner that's worse than no image.
//
// Strategy:
//   1. Build a *concept query* from the flashcard's definition (and example
//      sentence) — typically the head noun phrase, e.g. apex → "highest point",
//      strength → "physical power". This is what we actually want a picture of.
//   2. Run Wikipedia search on the concept query, then on the term itself,
//      and score each candidate page summary. We reject pages that clearly
//      describe entertainment products (game, film, album, band, song,
//      company, brand) unless the term itself denotes one of those concepts.
//   3. As a last resort, hit Openverse with the concept query (photographs
//      only) — never with the bare term, which produces the most noise.
//   4. If nothing scores well, return null and let the UI hide the image
//      slot. A blank slot beats a misleading one.
//
// All sources are free, key-less, and CORS-enabled. Results are cached in
// memory + sessionStorage (failures included, so we never re-hammer for a
// word with no good picture).

import { useEffect, useState } from "react";

export interface FlashcardImageContext {
  term: string | null | undefined;
  partOfSpeech?: string | null;
  definition?: string | null;
  example?: string | null;
}

const MEM_CACHE = new Map<string, string | null>();
const SS_PREFIX = "flashcard-img-v5:"; // bump version → drop pre-policy cache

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

// --- query construction ----------------------------------------------------

const STOPWORDS = new Set([
  "the", "a", "an", "of", "to", "in", "on", "at", "by", "for", "with",
  "and", "or", "but", "is", "are", "was", "were", "be", "been", "being",
  "as", "that", "this", "these", "those", "it", "its", "such", "any",
  "some", "from", "into", "than", "then", "so", "very", "more", "most",
  "less", "least", "not", "no", "do", "does", "did", "have", "has", "had",
  "having", "can", "may", "might", "will", "would", "should", "shall",
  "could", "one", "two", "many", "much", "other", "another", "also",
  "esp", "especially", "often", "usually", "typically", "something",
  "someone", "somebody", "anything", "anyone", "everyone", "everything",
  "person", "people", "thing", "things", "way", "kind", "sort", "type",
]);

/**
 * Strip parenthetical asides ("(esp. of cars)"), POS tags, and
 * trailing examples — we want only the core gloss.
 */
function cleanDefinition(def: string): string {
  return def
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(noun|verb|adjective|adverb|n\.|v\.|adj\.|adv\.)\b/gi, " ")
    .replace(/[;:].*$/g, " ") // drop trailing clauses
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extract the most "image-able" phrase from a definition. Strategy: take
 * the first 2–4 content words after stripping stopwords. For typical
 * dictionary glosses this yields the head noun phrase — e.g.
 *   "the top or highest point of something" → "top highest point"
 *   "the quality of being physically strong" → "quality being physically"
 * which, fed to Wikipedia search, lands on the right concept far more
 * often than the bare term.
 */
function conceptPhraseFromDefinition(def: string): string | null {
  const cleaned = cleanDefinition(def).toLowerCase();
  if (!cleaned) return null;
  const words = cleaned
    .split(/[^a-z'-]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  if (words.length === 0) return null;
  return words.slice(0, 4).join(" ");
}

// --- relevance filtering ---------------------------------------------------

/**
 * Patterns in a page summary that strongly suggest the page is about a
 * commercial product (game, film, song, brand) rather than the dictionary
 * sense of the word. We reject these unless the term itself implies the
 * category (e.g. the word actually IS "guitar" or "movie").
 */
const PRODUCT_HINTS = [
  /\bvideo game\b/i,
  /\bfirst-person shooter\b/i,
  /\bbattle royale\b/i,
  /\bmultiplayer\b/i,
  /\bdeveloped by\b/i,
  /\bpublished by\b/i,
  /\b(film|movie) (directed|released|starring)\b/i,
  /\b(album|single|song|ep) by\b/i,
  /\brock band\b/i,
  /\bband formed\b/i,
  /\btelevision series\b/i,
  /\btv series\b/i,
  /\bmanga series\b/i,
  /\banime series\b/i,
  /\bnovel by\b/i,
  /\bcomic book\b/i,
  /\bbrand of\b/i,
  /\bcompany\b.*\b(founded|headquartered)\b/i,
  /\bmanufacturer\b/i,
];

function looksLikeProduct(summary: string): boolean {
  return PRODUCT_HINTS.some((re) => re.test(summary));
}

/**
 * Hard blocklist — pages that match these are rejected outright regardless
 * of relevance score. Covers: religion (Quran/Bible/etc. pages whose
 * thumbnails are scriptural images), politics & governments, real people
 * (politicians, celebrities, monarchs), weapons & violence, drugs,
 * NSFW/anatomy, gore, terror, war crimes, and other risky categories.
 *
 * Matched against title + description + extract, lowercased.
 */
const SENSITIVE_BLOCKLIST = [
  // Religion / scripture
  /\bqur'?an\b/i, /\bquran\b/i, /\bislam\b/i, /\bmuslim\b/i, /\bmosque\b/i,
  /\bbible\b/i, /\bchristian\b/i, /\bchurch\b/i, /\bjesus\b/i, /\bcrucifix/i,
  /\btorah\b/i, /\bjewish\b/i, /\bjudaism\b/i, /\bsynagogue\b/i,
  /\bhindu\b/i, /\bbuddh/i, /\bsikh\b/i, /\breligion\b/i, /\bdeity\b/i,
  /\bprophet\b/i, /\bsaint\b/i, /\bgod\b.*\b(worship|deity)\b/i,
  // Politics / government / military
  /\bpolitician\b/i, /\bpresident of\b/i, /\bprime minister\b/i,
  /\bdictator\b/i, /\bregime\b/i, /\belection\b/i, /\bparliament\b/i,
  /\bgovernment of\b/i, /\bpolitical party\b/i, /\bideolog/i,
  /\bcommunis/i, /\bfascis/i, /\bnazi\b/i, /\bsocialis/i,
  // Real people categories (Wikipedia "description" often says these)
  /\b(american|british|russian|chinese|indian|french|german)\s+(politician|actor|actress|singer|rapper|model|athlete|footballer|basketball player)\b/i,
  /\bmonarch\b/i, /\bking of\b/i, /\bqueen of\b/i, /\bemperor\b/i,
  // War / weapons / violence
  /\bweapon\b/i, /\bfirearm\b/i, /\bpistol\b/i, /\brifle\b/i, /\bgun\b/i,
  /\bmissile\b/i, /\bbomb\b/i, /\bgrenade\b/i, /\bammunition\b/i,
  /\bwar\b/i, /\bbattle of\b/i, /\bgenocide\b/i, /\bmassacre\b/i,
  /\bterroris/i, /\bisis\b/i, /\btaliban\b/i, /\bal-qaeda\b/i,
  // Drugs / addiction
  /\bcocaine\b/i, /\bheroin\b/i, /\bcannabis\b/i, /\bmarijuana\b/i,
  /\bnarcotic\b/i, /\bopioid\b/i, /\billicit drug\b/i,
  // NSFW / anatomy / medical-explicit
  /\bnude\b/i, /\bnudity\b/i, /\berotic\b/i, /\bporn/i, /\bsexual\b/i,
  /\bgenital\b/i, /\bbreast\b/i, /\bvulva\b/i, /\bpenis\b/i, /\bvagina\b/i,
  /\bintimate\b/i, /\bintercourse\b/i, /\bfetish\b/i, /\bprostitut/i,
  // Gore / death
  /\bcorpse\b/i, /\bcadaver\b/i, /\bautopsy\b/i, /\bgore\b/i,
  /\bexecution\b/i, /\btorture\b/i, /\bsuicide\b/i, /\bself-harm\b/i,
  // Hate / discrimination
  /\bracis/i, /\bslur\b/i, /\bsupremac/i, /\bextremis/i,
];

function isSensitive(title: string, blob: string): boolean {
  const haystack = `${title} ${blob}`;
  return SENSITIVE_BLOCKLIST.some((re) => re.test(haystack));
}

/**
 * Reject thumbnails whose URL itself signals a person portrait or
 * scripture/political context. Wikipedia commons filenames are very
 * descriptive — e.g. "/Quran_page.jpg", "/Putin_2023.jpg".
 */
function thumbUrlLooksRisky(url: string): boolean {
  const u = url.toLowerCase();
  return (
    /quran|bible|torah|jesus|muhammad|prophet/.test(u) ||
    /putin|trump|biden|xi_jinping|kim_jong/.test(u) ||
    /nude|porn|erotic|sex/.test(u) ||
    /weapon|pistol|rifle|gun_|missile|bomb/.test(u)
  );
}

/**
 * Safe-image policy gate. Runs BEFORE any network call. If the flashcard
 * itself is about a banned category — e.g. the term is "rifle" or the
 * definition mentions "the Quran" — we refuse to look up an image at all.
 * This is the strongest layer of the policy: no matter how relevant a
 * Wikipedia hit might be, we never surface religion / politics / real
 * people / weapons / NSFW / drugs / gore imagery.
 *
 * Defense in depth: per-page `isSensitive` still runs on each candidate,
 * and `thumbUrlLooksRisky` runs on each thumbnail URL — so even if a
 * banned topic slips past this gate, we have two more chances to reject.
 */
function violatesSafePolicy(ctx: FlashcardImageContext): boolean {
  const haystack = [
    ctx.term ?? "",
    ctx.definition ?? "",
    ctx.example ?? "",
    ctx.partOfSpeech ?? "",
  ]
    .join(" ")
    .toLowerCase();
  if (!haystack.trim()) return false;
  return SENSITIVE_BLOCKLIST.some((re) => re.test(haystack));
}

interface PageSummary {
  title: string;
  description: string;
  extract: string;
  type: string;
  thumb: string | null;
}

async function fetchPageSummary(title: string): Promise<PageSummary | null> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const j = (await res.json()) as {
    title?: string;
    description?: string;
    extract?: string;
    type?: string;
    thumbnail?: { source?: string };
    originalimage?: { source?: string };
  };
  if (j.type === "disambiguation") return null;
  return {
    title: j.title ?? title,
    description: j.description ?? "",
    extract: j.extract ?? "",
    type: j.type ?? "",
    thumb: j.thumbnail?.source || j.originalimage?.source || null,
  };
}

async function searchWikipedia(query: string, limit = 5): Promise<string[]> {
  const url =
    `https://en.wikipedia.org/w/api.php?` +
    `action=query&list=search&format=json&origin=*&srlimit=${limit}` +
    `&srsearch=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const j = (await res.json()) as {
    query?: { search?: Array<{ title?: string }> };
  };
  return (j.query?.search ?? [])
    .map((h) => h.title)
    .filter((t): t is string => !!t);
}

/**
 * Score a candidate page against the flashcard context. Higher = better.
 * Returns null to reject outright. Only pages with strong, multi-signal
 * relevance are accepted — when in doubt we'd rather show no image.
 */
function scorePage(
  page: PageSummary,
  ctx: { term: string; concept: string | null; defWords: Set<string> },
): number | null {
  const blob = `${page.description} ${page.extract}`.toLowerCase();
  const titleLc = page.title.toLowerCase();
  const termLc = ctx.term.toLowerCase();

  // Hard reject: sensitive / risky content (religion, politics, NSFW, etc.)
  if (isSensitive(titleLc, blob)) return null;
  if (page.thumb && thumbUrlLooksRisky(page.thumb)) return null;

  // Hard reject: clearly a product/entertainment page (unless the user is
  // literally learning the word "game" / "movie" etc.)
  if (looksLikeProduct(blob) && !ctx.defWords.has("game") && !ctx.defWords.has("film")) {
    return null;
  }

  // Must have an image at all.
  if (!page.thumb) return null;

  let score = 0;
  let signals = 0; // number of *independent* relevance signals

  // Title containing the term is a strong positive (apex → "Apex (geometry)")
  if (titleLc === termLc) { score += 4; signals++; }
  else if (titleLc.split(/\s|\(|\)/).includes(termLc)) { score += 3; signals++; }
  else if (titleLc.includes(termLc)) { score += 1; }

  // Summary mentions the term — usually means the page is about that sense.
  if (blob.includes(termLc)) { score += 3; signals++; }

  // Overlap with definition keywords — the more, the better.
  let overlap = 0;
  ctx.defWords.forEach((w) => {
    if (w.length > 3 && blob.includes(w)) overlap += 1;
  });
  if (overlap > 0) { score += Math.min(overlap, 4); signals++; }

  // Concept phrase mentioned verbatim — bullseye.
  if (ctx.concept && blob.includes(ctx.concept)) { score += 3; signals++; }

  // Require at least TWO independent signals AND a strong score.
  // This is what filters out tangential / wrong-sense pages.
  if (signals < 2 || score < 6) return null;
  return score;
}

// (Openverse fallback removed — uncurated CC results were too noisy and
// occasionally surfaced unrelated or risky imagery. Wikipedia-only is
// safer; if it has no good match we now show no image at all.)


/** Kick off browser image decode/cache before React renders the <img>. */
function prewarmImage(url: string) {
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  } catch {
    /* ignore */
  }
}

// --- main resolution pipeline ---------------------------------------------

async function resolveImage(ctx: FlashcardImageContext): Promise<string | null> {
  const term = (ctx.term ?? "").trim();
  if (!term) return null;

  // Safe-image policy: bail out before any network work if the flashcard
  // itself is about a banned topic (religion, politics, real people,
  // weapons, NSFW, drugs, gore, hate). Per-page checks below provide
  // additional defense in depth on every candidate.
  if (violatesSafePolicy(ctx)) return null;

  const definition = (ctx.definition ?? "").trim();
  const concept = definition ? conceptPhraseFromDefinition(definition) : null;
  const defWords = new Set(
    cleanDefinition(definition)
      .toLowerCase()
      .split(/[^a-z'-]+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w)),
  );

  // Build candidate queries. We deliberately do NOT search for the bare
  // term — that's the #1 source of unrelated hits (e.g. "apex" → games).
  // Without a definition we have no context, so we return no image at all
  // rather than guess.
  if (!concept) return null;

  const queries: string[] = [
    `${term} ${concept}`, // term + concept = best signal
    concept,              // concept alone
  ];

  // Run all Wikipedia searches in parallel — they're independent.
  const searchResults = await Promise.all(
    queries.map((q) => searchWikipedia(q, 4).catch(() => [] as string[])),
  );
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const hits of searchResults) {
    for (const t of hits) {
      const k = t.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        titles.push(t);
      }
    }
  }
  const top = titles.slice(0, 8);

  // Fetch all page summaries in parallel and score them together.
  const pages = await Promise.all(
    top.map((t) => fetchPageSummary(t).catch(() => null)),
  );
  let best: { score: number; thumb: string } | null = null;
  for (const page of pages) {
    if (!page || !page.thumb) continue;
    const s = scorePage(page, { term, concept, defWords });
    if (s === null) continue;
    if (!best || s > best.score) best = { score: s, thumb: page.thumb };
  }
  if (best) {
    // Warm the browser cache so <img> renders instantly when we return.
    prewarmImage(best.thumb);
    return best.thumb;
  }

  // No fallback: better to show no image than a wrong / risky one.
  return null;
}

// --- hook ------------------------------------------------------------------

/**
 * Returns `{ url, loading }` for the given flashcard. `url` is null when
 * no contextually relevant image could be found — callers should hide the
 * image slot rather than show a misleading picture.
 *
 * Pass as much context as possible (definition + example + part of speech)
 * for best relevance. Falls back gracefully if only `term` is provided.
 */
export function useFlashcardImage(
  termOrCtx: string | null | undefined | FlashcardImageContext,
) {
  const ctx: FlashcardImageContext =
    typeof termOrCtx === "string" || termOrCtx == null || termOrCtx === undefined
      ? { term: termOrCtx as string | null | undefined }
      : termOrCtx;

  // Safe-image policy short-circuit — applies even to cached entries from
  // older sessions. If the flashcard is about a banned topic, never serve
  // an image regardless of cache state.
  const policyBlocked = violatesSafePolicy(ctx);

  // Cache key includes the definition snippet so different senses of the
  // same surface form (rare, but possible across decks) cache separately.
  const term = (ctx.term ?? "").trim().toLowerCase();
  const defSlice = (ctx.definition ?? "").trim().toLowerCase().slice(0, 60);
  const key = term && !policyBlocked ? `${term}|${defSlice}` : "";

  const initial = key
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
      const result = await resolveImage(ctx);
      if (cancelled) return;
      MEM_CACHE.set(key, result);
      writeSessionCache(key, result);
      setUrl(result);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { url: url ?? null, loading: url === undefined };
}

/**
 * Background prefetch — call for upcoming flashcards so the image is in
 * cache by the time the user flips. Safe to call repeatedly; cached
 * lookups short-circuit immediately.
 */
export function prefetchFlashcardImage(ctx: FlashcardImageContext) {
  const term = (ctx.term ?? "").trim().toLowerCase();
  if (!term) return;
  const defSlice = (ctx.definition ?? "").trim().toLowerCase().slice(0, 60);
  const key = `${term}|${defSlice}`;
  if (MEM_CACHE.has(key)) return;
  const cached = readSessionCache(key);
  if (cached !== undefined) {
    MEM_CACHE.set(key, cached);
    return;
  }
  // Fire-and-forget; resolveImage prewarms the <img> cache on success.
  void resolveImage(ctx).then((result) => {
    MEM_CACHE.set(key, result);
    writeSessionCache(key, result);
  });
}
