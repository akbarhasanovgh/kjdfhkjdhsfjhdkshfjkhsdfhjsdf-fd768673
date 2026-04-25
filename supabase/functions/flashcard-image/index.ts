// flashcard-image — server-side image resolver for vocabulary flashcards.
//
// Hybrid pipeline (cache-first, then waterfall):
//   1. DB cache (vocabulary_images table) — instant, free, shared across users.
//   2. Wikipedia REST API — free, instant, great for concrete nouns.
//   3. Lovable AI (Nano Banana) — generates a clean illustration / 3D icon
//      for abstract words Wikipedia can't cover. Cost is paid ONCE per word
//      and reused forever via the DB cache.
//   4. If everything fails, cache a "none" entry so we don't retry.
//
// Safety: the same blocklist as the client (religion, politics, real
// people, weapons, NSFW, drugs, gore) is enforced here before any
// network/AI call. Banned terms never produce an image.
//
// Auth: this function is callable by anyone (no JWT required) so the
// public dictionary can warm the cache. Writes use the service role.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ---------------------------------------------------------------------------
// Safety blocklist (mirror of the client policy)
// ---------------------------------------------------------------------------
const SENSITIVE_BLOCKLIST = [
  /\bqur'?an\b/i, /\bquran\b/i, /\bislam\b/i, /\bmuslim\b/i, /\bmosque\b/i,
  /\bbible\b/i, /\bchristian\b/i, /\bchurch\b/i, /\bjesus\b/i, /\bcrucifix/i,
  /\btorah\b/i, /\bjewish\b/i, /\bjudaism\b/i, /\bsynagogue\b/i,
  /\bhindu\b/i, /\bbuddh/i, /\bsikh\b/i, /\breligion\b/i, /\bdeity\b/i,
  /\bprophet\b/i, /\bsaint\b/i,
  /\bpolitician\b/i, /\bpresident of\b/i, /\bprime minister\b/i,
  /\bdictator\b/i, /\bregime\b/i, /\belection\b/i, /\bparliament\b/i,
  /\bgovernment of\b/i, /\bpolitical party\b/i, /\bideolog/i,
  /\bcommunis/i, /\bfascis/i, /\bnazi\b/i,
  /\bmonarch\b/i, /\bking of\b/i, /\bqueen of\b/i, /\bemperor\b/i,
  /\bweapon\b/i, /\bfirearm\b/i, /\bpistol\b/i, /\brifle\b/i, /\bgun\b/i,
  /\bmissile\b/i, /\bbomb\b/i, /\bgrenade\b/i, /\bammunition\b/i,
  /\bwar\b/i, /\bbattle of\b/i, /\bgenocide\b/i, /\bmassacre\b/i,
  /\bterroris/i, /\bisis\b/i, /\btaliban\b/i, /\bal-qaeda\b/i,
  /\bcocaine\b/i, /\bheroin\b/i, /\bcannabis\b/i, /\bmarijuana\b/i,
  /\bnarcotic\b/i, /\bopioid\b/i, /\billicit drug\b/i,
  /\bnude\b/i, /\bnudity\b/i, /\berotic\b/i, /\bporn/i, /\bsexual\b/i,
  /\bgenital\b/i, /\bvulva\b/i, /\bpenis\b/i, /\bvagina\b/i,
  /\bintimate\b/i, /\bintercourse\b/i, /\bfetish\b/i, /\bprostitut/i,
  /\bcorpse\b/i, /\bcadaver\b/i, /\bgore\b/i, /\bexecution\b/i,
  /\btorture\b/i, /\bsuicide\b/i, /\bself-harm\b/i,
  /\bracis/i, /\bsupremac/i, /\bextremis/i,
];

function violatesPolicy(...parts: (string | null | undefined)[]) {
  const blob = parts.filter(Boolean).join(" ").toLowerCase();
  if (!blob.trim()) return false;
  return SENSITIVE_BLOCKLIST.some((re) => re.test(blob));
}

// ---------------------------------------------------------------------------
// Helpers — definition processing
// ---------------------------------------------------------------------------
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

function cleanDefinition(def: string): string {
  return def
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(noun|verb|adjective|adverb|n\.|v\.|adj\.|adv\.)\b/gi, " ")
    .replace(/[;:].*$/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract content tokens (lowercased, stop-words removed, length > 2). */
function contentTokens(def: string): string[] {
  return cleanDefinition(def)
    .toLowerCase()
    .split(/[^a-z'-]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function conceptPhrase(def: string): string | null {
  const words = contentTokens(def);
  if (words.length === 0) return null;
  return words.slice(0, 4).join(" ");
}

/**
 * Normalized, stable per-sense fingerprint of a definition for cache keying.
 *
 * Strategy:
 *   1. Strip parentheticals, POS markers, trailing clauses.
 *   2. Lowercase & tokenize.
 *   3. Drop stop-words and short tokens.
 *   4. Sort alphabetically + dedupe (so "a high point" and "the highest
 *      point" hash to the same sense).
 *   5. Cap to 8 tokens / 80 chars to keep keys bounded.
 *
 * This is shared with the client (mirrored in src/hooks/useFlashcardImage.ts)
 * so MEM/session cache keys line up with the server cache keys.
 */
function definitionFingerprint(def: string): string {
  const tokens = contentTokens(def);
  if (tokens.length === 0) return "";
  const unique = Array.from(new Set(tokens)).sort();
  return unique.slice(0, 8).join(" ").slice(0, 80);
}

// ---------------------------------------------------------------------------
// Wikipedia source
// ---------------------------------------------------------------------------
const PRODUCT_HINTS = [
  /\bvideo game\b/i, /\bfirst-person shooter\b/i, /\bbattle royale\b/i,
  /\bdeveloped by\b/i, /\bpublished by\b/i,
  /\b(film|movie) (directed|released|starring)\b/i,
  /\b(album|single|song|ep) by\b/i, /\brock band\b/i, /\bband formed\b/i,
  /\btelevision series\b/i, /\btv series\b/i, /\bmanga series\b/i,
  /\banime series\b/i, /\bnovel by\b/i, /\bcomic book\b/i,
  /\bbrand of\b/i, /\bmanufacturer\b/i,
];

function thumbUrlLooksRisky(url: string): boolean {
  const u = url.toLowerCase();
  return (
    /quran|bible|torah|jesus|muhammad|prophet/.test(u) ||
    /putin|trump|biden|xi_jinping|kim_jong/.test(u) ||
    /nude|porn|erotic|sex/.test(u) ||
    /weapon|pistol|rifle|gun_|missile|bomb/.test(u)
  );
}

interface WikiPage {
  title: string;
  description: string;
  extract: string;
  thumb: string | null;
}

async function wikiSummary(title: string): Promise<WikiPage | null> {
  try {
    const r = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      { headers: { Accept: "application/json" } },
    );
    if (!r.ok) return null;
    const j = await r.json();
    if (j.type === "disambiguation") return null;
    return {
      title: j.title ?? title,
      description: j.description ?? "",
      extract: j.extract ?? "",
      thumb: j.thumbnail?.source || j.originalimage?.source || null,
    };
  } catch {
    return null;
  }
}

async function wikiSearch(query: string, limit = 4): Promise<string[]> {
  try {
    const r = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=${limit}&srsearch=${encodeURIComponent(query)}`,
    );
    if (!r.ok) return [];
    const j = await r.json();
    return (j.query?.search ?? [])
      .map((h: { title?: string }) => h.title)
      .filter(Boolean);
  } catch {
    return [];
  }
}

function scoreWikiPage(
  page: WikiPage,
  ctx: { term: string; concept: string; defWords: Set<string> },
): number | null {
  const blob = `${page.description} ${page.extract}`.toLowerCase();
  const titleLc = page.title.toLowerCase();
  const termLc = ctx.term.toLowerCase();

  if (violatesPolicy(titleLc, blob)) return null;
  if (page.thumb && thumbUrlLooksRisky(page.thumb)) return null;
  if (PRODUCT_HINTS.some((re) => re.test(blob))) return null;
  if (!page.thumb) return null;

  let score = 0;
  let signals = 0;

  if (titleLc === termLc) { score += 4; signals++; }
  else if (titleLc.split(/\s|\(|\)/).includes(termLc)) { score += 3; signals++; }
  else if (titleLc.includes(termLc)) { score += 1; }

  if (blob.includes(termLc)) { score += 3; signals++; }

  let overlap = 0;
  ctx.defWords.forEach((w) => {
    if (w.length > 3 && blob.includes(w)) overlap += 1;
  });
  if (overlap > 0) { score += Math.min(overlap, 4); signals++; }

  if (blob.includes(ctx.concept)) { score += 3; signals++; }

  if (signals < 2 || score < 6) return null;
  return score;
}

async function tryWikipedia(
  term: string,
  concept: string,
  defWords: Set<string>,
): Promise<string | null> {
  const queries = [`${term} ${concept}`, concept];
  const results = await Promise.all(queries.map((q) => wikiSearch(q, 4)));
  const titles: string[] = [];
  const seen = new Set<string>();
  for (const hits of results) {
    for (const t of hits) {
      const k = t.toLowerCase();
      if (!seen.has(k)) { seen.add(k); titles.push(t); }
    }
  }
  const top = titles.slice(0, 8);
  const pages = await Promise.all(top.map((t) => wikiSummary(t)));
  let best: { score: number; thumb: string } | null = null;
  for (const page of pages) {
    if (!page?.thumb) continue;
    const s = scoreWikiPage(page, { term, concept, defWords });
    if (s === null) continue;
    if (!best || s > best.score) best = { score: s, thumb: page.thumb };
  }
  return best?.thumb ?? null;
}

// ---------------------------------------------------------------------------
// Lovable AI image generation — fallback for abstract / no-Wikipedia words
// ---------------------------------------------------------------------------
async function generateAiImage(params: {
  term: string;
  partOfSpeech: string | null;
  definition: string;
  example: string | null;
}): Promise<string | null> {
  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) {
    console.error("LOVABLE_API_KEY missing");
    return null;
  }

  // Style: "illustration and 3D" per user choice. Keep prompt tight so the
  // model stays focused on the *meaning*, not the word as text.
  const meaning = params.definition?.trim() || params.term;
  const exampleHint = params.example
    ? `\nUsage example: "${params.example}"`
    : "";
  const posHint = params.partOfSpeech ? ` (${params.partOfSpeech})` : "";

  const prompt = `Create a single, clean educational flashcard illustration that visually represents the MEANING of the English vocabulary word "${params.term}"${posHint}.

Meaning: ${meaning}${exampleHint}

Style requirements:
- Modern flat illustration combined with subtle 3D depth (isometric or soft 3D icon style)
- Vibrant but tasteful colors, soft gradients, gentle shadows
- Centered subject on a clean, minimal background
- NO text, NO letters, NO words, NO labels, NO captions in the image
- NO people, NO faces, NO real persons
- NO religious symbols, NO political imagery, NO weapons, NO violence
- Safe, family-friendly, suitable for students of all ages
- Square 1:1 composition

The image should help a student instantly grasp the concept of "${params.term}" without needing words.`;

  try {
    const resp = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image", // Nano Banana — cheapest
          messages: [{ role: "user", content: prompt }],
          modalities: ["image", "text"],
        }),
      },
    );
    if (!resp.ok) {
      console.error("AI gen failed:", resp.status, await resp.text());
      return null;
    }
    const data = await resp.json();
    const url = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    return typeof url === "string" && url.startsWith("data:image/")
      ? url
      : null;
  } catch (e) {
    console.error("AI gen error:", e);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Storage helper — persist AI base64 images to Supabase Storage so the
// cached URL stays small and CDN-served (we don't want to store
// multi-hundred-KB base64 in a TEXT column).
// ---------------------------------------------------------------------------
const STORAGE_BUCKET = "flashcard-images";

// deno-lint-ignore no-explicit-any
async function uploadAiImage(
  supabaseAdmin: any,
  word: string,
  fingerprint: string,
  dataUrl: string,
): Promise<string | null> {
  try {
    // dataUrl: "data:image/png;base64,...."
    const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) return null;
    const [, mime, b64] = match;
    const ext = mime.split("/")[1].replace("+xml", "");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const safeWord = word.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
    const path = `${safeWord}-${fingerprint.slice(0, 12).replace(/[^a-z0-9]+/g, "")}-${Date.now()}.${ext}`;

    const { error: upErr } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .upload(path, bytes, { contentType: mime, upsert: true });
    if (upErr) {
      console.error("storage upload failed:", upErr);
      return null;
    }
    const { data: pub } = supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(path);
    return pub?.publicUrl ?? null;
  } catch (e) {
    console.error("uploadAiImage error:", e);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const term: string = (body.term ?? "").toString().trim();
    const definition: string = (body.definition ?? "").toString().trim();
    const example: string | null = body.example ? String(body.example) : null;
    const partOfSpeech: string | null = body.partOfSpeech
      ? String(body.partOfSpeech)
      : null;
    // Server-verified gating for AI generation. The client passes the
    // `vocabWordId` (a row id from `public.vocab_words`). We verify the row
    // exists AND belongs to an active, admin-curated `vocab_sets` row.
    // Only then can we spend AI credits to generate a new image.
    //
    // Why server-verified? `vocab_sets`/`vocab_words` are insert/update
    // restricted to admins via RLS, so the *existence* of a vocab_words row
    // is itself proof of admin approval. We never trust a client-supplied
    // "allow" boolean — that would be trivially spoofed by calling the
    // edge function directly.
    const vocabWordId: string | null = typeof body.vocabWordId === "string"
      ? body.vocabWordId
      : null;

    if (!term) {
      return new Response(
        JSON.stringify({ url: null, source: "none", reason: "no_term" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Hard safety gate
    if (violatesPolicy(term, definition, example, partOfSpeech)) {
      return new Response(
        JSON.stringify({ url: null, source: "none", reason: "policy" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    // Verify the word actually belongs to an active admin-curated set
    // before allowing AI generation. UUID format check first to avoid
    // querying with junk input.
    let allowAiGeneration = false;
    if (vocabWordId && /^[0-9a-f-]{32,36}$/i.test(vocabWordId)) {
      const { data: vw } = await admin
        .from("vocab_words")
        .select("id, word, set_id, vocab_sets!inner(id, is_active)")
        .eq("id", vocabWordId)
        .maybeSingle();

      if (
        vw &&
        vw.word?.toLowerCase() === term.toLowerCase() &&
        // deno-lint-ignore no-explicit-any
        (vw as any).vocab_sets?.is_active === true
      ) {
        allowAiGeneration = true;
      }
    }

    const fingerprint = definitionFingerprint(definition);
    const wordLc = term.toLowerCase();

    // 1) Cache lookup — always try, regardless of allowAiGeneration. If an
    //    admin set has already paid to generate an image for this sense,
    //    user-added words for the same sense get it for free.
    const { data: cached } = await admin
      .from("vocabulary_images")
      .select("image_url, source")
      .eq("word", wordLc)
      .eq("definition_fingerprint", fingerprint)
      .maybeSingle();

    if (cached) {
      return new Response(
        JSON.stringify({
          url: cached.image_url ?? null,
          source: cached.source,
          cached: true,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 2) Wikipedia (free, allowed for everyone)
    const concept = conceptPhrase(definition);
    let imageUrl: string | null = null;
    let source: "wikipedia" | "ai" | "none" = "none";

    if (concept) {
      const defWords = new Set(
        cleanDefinition(definition)
          .toLowerCase()
          .split(/[^a-z'-]+/)
          .filter((w) => w.length > 2 && !STOPWORDS.has(w)),
      );
      const wiki = await tryWikipedia(term, concept, defWords);
      if (wiki) {
        imageUrl = wiki;
        source = "wikipedia";
      }
    }

    // 3) AI generation — only for admin-curated sets (allowAiGeneration).
    //    User-added words skip this entirely; they fall back to emoji on the
    //    client side.
    if (!imageUrl && allowAiGeneration && definition.length >= 8) {
      const aiData = await generateAiImage({
        term,
        partOfSpeech,
        definition,
        example,
      });
      if (aiData) {
        const stored = await uploadAiImage(admin, term, fingerprint, aiData);
        if (stored) {
          imageUrl = stored;
          source = "ai";
        }
      }
    }

    // 4) Persist results.
    //    - For admin sets: cache anything (including misses) so we don't
    //      retry expensive lookups.
    //    - For user-added words: only cache POSITIVE Wikipedia hits. Never
    //      write a "none" row — otherwise that row would block a future
    //      admin-set lookup from generating an AI image for the same sense.
    if (allowAiGeneration || imageUrl) {
      await admin.from("vocabulary_images").upsert(
        {
          word: wordLc,
          definition_fingerprint: fingerprint,
          image_url: imageUrl,
          source: imageUrl ? source : "none",
        },
        { onConflict: "word,definition_fingerprint" },
      );
    }

    return new Response(
      JSON.stringify({ url: imageUrl, source, cached: false }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("flashcard-image error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
