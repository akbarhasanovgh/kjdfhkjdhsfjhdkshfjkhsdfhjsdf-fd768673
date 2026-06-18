// flashcard-image — server-side image resolver for vocabulary flashcards.
//
// Pipeline (cache-first):
//   1. DB cache (vocabulary_images table) — instant, free, shared across users.
//   2. Lovable AI (Nano Banana) — generates a clean, vivid illustration that
//      visualises the MEANING of the word. Cost is paid ONCE per word/sense
//      and reused forever via the DB cache.
//   3. If generation fails, cache a "none" entry so we don't retry endlessly
//      (only for admin-curated words; user words can retry later).
//
// Wikipedia has been removed entirely — every flashcard now gets a custom
// AI-generated illustration so the visual style is consistent and on-brand.
//
// Safety: the same blocklist as the client (religion, politics, real
// people, weapons, NSFW, drugs, gore) is enforced here before any AI call.
// Banned terms never produce an image.
//
// Auth: this function is callable by anyone (no JWT required) so the
// public dictionary can warm the cache. Writes use the service role.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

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

function contentTokens(def: string): string[] {
  return cleanDefinition(def)
    .toLowerCase()
    .split(/[^a-z'-]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/**
 * Normalized, stable per-sense fingerprint of a definition for cache keying.
 * Mirrored in src/hooks/useFlashcardImage.ts.
 */
function definitionFingerprint(def: string): string {
  const tokens = contentTokens(def);
  if (tokens.length === 0) return "";
  const unique = Array.from(new Set(tokens)).sort();
  return unique.slice(0, 8).join(" ").slice(0, 80);
}

// ---------------------------------------------------------------------------
// Lovable AI image generation — visualises the meaning of every word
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

  const meaning = params.definition?.trim() || params.term;
  const exampleHint = params.example
    ? `\nUsage example: "${params.example}"`
    : "";
  const posHint = params.partOfSpeech ? ` (${params.partOfSpeech})` : "";

  const prompt = `Create ONE stunning, museum-quality educational flashcard illustration that visually expresses the MEANING of the English vocabulary word "${params.term}"${posHint}.

Meaning: ${meaning}${exampleHint}

Visual direction:
- Modern editorial illustration with soft 3D depth — think a refined blend of flat illustration and isometric/clay 3D iconography
- Rich, vivid yet tasteful color palette with smooth gradients and gentle, directional lighting
- A single clear hero subject, beautifully composed and centered, with generous breathing room
- Clean, minimal background (subtle gradient or soft solid) — no clutter, no patterns, no borders
- High craft: polished surfaces, soft cast shadows, refined details, premium "Apple-keynote" finish
- Conceptually unmistakable — a learner should grasp the meaning of "${params.term}" in under a second, without any text

Strict constraints:
- NO text, NO letters, NO words, NO numbers, NO labels, NO captions anywhere in the image
- NO real people, NO faces, NO celebrities, NO public figures
- NO religious symbols, NO political imagery, NO weapons, NO violence, NO drugs, NO NSFW content
- Safe and appropriate for students of all ages
- Square 1:1 composition, centered subject, suitable as a flashcard hero image`;

  // Retry up to 3 times — Nano Banana occasionally returns text-only or
  // hits transient rate limits. Exponential backoff between attempts.
  for (let attempt = 0; attempt < 3; attempt++) {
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
            model: "google/gemini-2.5-flash-image",
            messages: [{ role: "user", content: prompt }],
            modalities: ["image", "text"],
          }),
        },
      );
      if (!resp.ok) {
        const text = await resp.text();
        console.error(`AI gen failed (attempt ${attempt + 1}/3):`, resp.status, text);
        // Rate-limited or server error — wait and retry
        if (resp.status === 429 || resp.status >= 500) {
          await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
          continue;
        }
        // 4xx (other than 429) — don't bother retrying
        return null;
      }
      const data = await resp.json();
      const url = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      if (typeof url === "string" && url.startsWith("data:image/")) {
        return url;
      }
      console.warn(`AI returned no image (attempt ${attempt + 1}/3) for "${params.term}"`);
      // No image in response — retry
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    } catch (e) {
      console.error(`AI gen error (attempt ${attempt + 1}/3):`, e);
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Storage helper — persist AI base64 images to Supabase Storage so the
// cached URL stays small and CDN-served.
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
    const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) return null;
    const [, mime, b64] = match;
    const ext = mime.split("/")[1].replace("+xml", "");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const safeWord = word.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
    const path = `${safeWord}-${fingerprint.slice(0, 12).replace(/[^a-z0-9]+/g, "")}-${Date.now()}.${ext}`;

    const { error: upErr } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .upload(path, bytes, {
        contentType: mime,
        upsert: true,
        // 1 year + immutable: filename is uniquely keyed by (word, fingerprint, timestamp)
        // so the URL is effectively content-addressed → safe to cache forever at the CDN.
        cacheControl: "31536000, immutable",
      });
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
    // ── AUTH GATE — JWT required (cost protection: bots cannot trigger AI gen)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await userClient.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) {
      return new Response(
        JSON.stringify({ error: "Invalid authentication" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const userId = claimsData.claims.sub as string;

    const body = await req.json().catch(() => ({}));
    const term: string = (body.term ?? "").toString().trim().slice(0, 80);
    const definition: string = (body.definition ?? "").toString().trim().slice(0, 500);
    const example: string | null = body.example ? String(body.example).slice(0, 500) : null;
    const partOfSpeech: string | null = body.partOfSpeech
      ? String(body.partOfSpeech).slice(0, 30)
      : null;

    const vocabWordId: string | null = typeof body.vocabWordId === "string"
      ? body.vocabWordId
      : null;

    // Generation is admin-only. The admin pre-gen tool sets allowGenerate=true.
    const allowGenerate = body.allowGenerate === true;

    if (!term) {
      return new Response(
        JSON.stringify({ url: null, source: "none", reason: "no_term" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (violatesPolicy(term, definition, example, partOfSpeech)) {
      return new Response(
        JSON.stringify({ url: null, source: "none", reason: "policy" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    // Treat admin-curated words as fully approved for AI generation.
    let isAdminCurated = false;
    let adminDefinition: string | null = null;
    if (vocabWordId && /^[0-9a-f-]{32,36}$/i.test(vocabWordId)) {
      const { data: vw } = await admin
        .from("vocab_words")
        .select("id, word, definition, set_id, vocab_sets!inner(id, is_active)")
        .eq("id", vocabWordId)
        .maybeSingle();

      if (
        vw &&
        vw.word?.toLowerCase() === term.toLowerCase() &&
        // deno-lint-ignore no-explicit-any
        (vw as any).vocab_sets?.is_active === true
      ) {
        isAdminCurated = true;
        adminDefinition = (vw as { definition: string | null }).definition ?? null;
      }
    }

    // Images only exist for admin-curated collections (SAT/IELTS must-know,
    // etc.). User-added words never have an image — refuse early.
    if (!isAdminCurated) {
      return new Response(
        JSON.stringify({ url: null, source: "none", reason: "not_admin_curated" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Prefer the admin-curated definition so the cache key matches the
    // pre-generated row when a user re-saves a SAT/IELTS word with a
    // different (dictionary-API) definition.
    const fingerprintSource = adminDefinition && adminDefinition.trim().length > 0
      ? adminDefinition
      : definition;
    const fingerprint = definitionFingerprint(fingerprintSource);
    const wordLc = term.toLowerCase();

    // Helper: read the cached row.
    const readCache = async () =>
      (await admin
        .from("vocabulary_images")
        .select("image_url, source")
        .eq("word", wordLc)
        .eq("definition_fingerprint", fingerprint)
        .maybeSingle()).data;

    // 1) Cache lookup — always try first. Cache is shared across ALL users:
    //    once an admin has pre-generated an image for this word/sense,
    //    every learner gets the same illustration for free.
    const cached = await readCache();

    if (cached && cached.image_url && cached.source === "ai") {
      return new Response(
        JSON.stringify({
          url: cached.image_url,
          source: cached.source,
          cached: true,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Generation is admin-only. Regular learners only ever read the cache —
    // if it's empty, they see no image until an admin runs the pre-gen tool.
    if (!allowGenerate) {
      return new Response(
        JSON.stringify({ url: null, source: "none", reason: "generation_admin_only" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Verify the caller is actually an admin before spending AI credits.
    const { data: isAdmin } = await admin.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (isAdmin !== true) {
      return new Response(
        JSON.stringify({ error: "Admin only" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }


    // 2) Concurrency lock — prevent two parallel calls (different users
    //    opening the same word at the same moment) from both spending AI
    //    credits. We try to insert a lock row keyed by (word, fingerprint).
    //    Whoever wins generates; the loser waits, polls the cache, and
    //    returns the shared image.
    const LOCK_TTL_MS = 60_000; // stale locks expire after 60s
    const nowIso = new Date().toISOString();
    const staleCutoff = new Date(Date.now() - LOCK_TTL_MS).toISOString();

    // Sweep stale locks (best-effort; safe to ignore failures).
    await admin
      .from("vocabulary_image_locks")
      .delete()
      .lt("locked_at", staleCutoff);

    const { error: lockErr } = await admin
      .from("vocabulary_image_locks")
      .insert({
        word: wordLc,
        definition_fingerprint: fingerprint,
        locked_at: nowIso,
      });

    const weHoldLock = !lockErr;

    if (!weHoldLock) {
      // Someone else is generating right now. Poll the cache for up to ~25s.
      for (let i = 0; i < 25; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        const row = await readCache();
        if (row && row.image_url) {
          return new Response(
            JSON.stringify({
              url: row.image_url,
              source: row.source,
              cached: true,
              waited: true,
            }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
      }
      // Other generator timed out / failed. Fall through and try ourselves
      // (the lock has likely expired by now).
    }

    // 3) AI generation — every word gets a custom illustration. Always
    //    release the lock at the end, success or failure.
    let imageUrl: string | null = null;
    let source: "ai" | "none" = "none";

    try {
      if (definition.length >= 4 || term.length >= 2) {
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

      // 4) Persist ONLY successful results so every other user reuses this
      //    image forever. NEVER cache failures — they are usually transient
      //    (Nano Banana rate limits, timeouts, or text-only responses) and
      //    we want the next user (or the same user on retry) to try again.
      if (imageUrl) {
        await admin.from("vocabulary_images").upsert(
          {
            word: wordLc,
            definition_fingerprint: fingerprint,
            image_url: imageUrl,
            source,
          },
          { onConflict: "word,definition_fingerprint" },
        );
      }
    } finally {
      // Release the lock (best-effort).
      if (weHoldLock) {
        await admin
          .from("vocabulary_image_locks")
          .delete()
          .eq("word", wordLc)
          .eq("definition_fingerprint", fingerprint);
      }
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
