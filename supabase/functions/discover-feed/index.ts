// discover-feed
// ─────────────────────────────────────────────────────────────────────────────
// Generates a Pinterest-style "explore & learn" feed for the Memlar page.
// Mixes:
//   • admin-curated memes (from `memes` table)
//   • Wikipedia summaries for famous people / art / history / science
//   • Wikimedia Commons images (already in summary thumbnail)
// Returns vocab `glosses` matched against the `vocab_words` table so the
// reader can underline saveable words. Free APIs only — no provider keys.
// ─────────────────────────────────────────────────────────────────────────────

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const UA = "EduPath/1.0 (https://edupath.uz; discover feed)";

// Curated topic pool — mixes people, art, history, science, modern figures.
// Each entry = wikipedia article title + hashtag(s).
const TOPIC_POOL: Array<{ title: string; tags: string[]; lang?: "en" | "uz" }> = [
  // Modern figures
  { title: "Donald Trump", tags: ["#politics", "#news"] },
  { title: "Elon Musk", tags: ["#tech", "#science"] },
  { title: "Steve Jobs", tags: ["#tech", "#design"] },
  { title: "Taylor Swift", tags: ["#music", "#culture"] },
  { title: "Cristiano Ronaldo", tags: ["#sport"] },
  { title: "Lionel Messi", tags: ["#sport"] },
  { title: "Barack Obama", tags: ["#politics", "#history"] },
  { title: "Oprah Winfrey", tags: ["#culture"] },
  // History & rulers
  { title: "Amir Timur", tags: ["#history", "#uzbek"] },
  { title: "Mirzo Ulug'bek", tags: ["#history", "#uzbek", "#science"] },
  { title: "Alisher Navoi", tags: ["#literature", "#uzbek"] },
  { title: "Genghis Khan", tags: ["#history"] },
  { title: "Napoleon", tags: ["#history"] },
  { title: "Cleopatra", tags: ["#history"] },
  { title: "House of Medici", tags: ["#history", "#art"] },
  { title: "Julius Caesar", tags: ["#history"] },
  { title: "Alexander the Great", tags: ["#history"] },
  // Art & culture
  { title: "Mona Lisa", tags: ["#art"] },
  { title: "The Starry Night", tags: ["#art"] },
  { title: "The Persistence of Memory", tags: ["#art"] },
  { title: "Vincent van Gogh", tags: ["#art"] },
  { title: "Pablo Picasso", tags: ["#art"] },
  { title: "Frida Kahlo", tags: ["#art"] },
  { title: "Leonardo da Vinci", tags: ["#art", "#science"] },
  { title: "Michelangelo", tags: ["#art"] },
  // Science & thinkers
  { title: "Albert Einstein", tags: ["#science", "#physics"] },
  { title: "Isaac Newton", tags: ["#science", "#physics"] },
  { title: "Marie Curie", tags: ["#science"] },
  { title: "Stephen Hawking", tags: ["#science"] },
  { title: "Nikola Tesla", tags: ["#science"] },
  { title: "Charles Darwin", tags: ["#science"] },
  { title: "Ada Lovelace", tags: ["#tech", "#science"] },
  // Philosophy & literature
  { title: "Friedrich Nietzsche", tags: ["#philosophy"] },
  { title: "Plato", tags: ["#philosophy"] },
  { title: "Aristotle", tags: ["#philosophy"] },
  { title: "William Shakespeare", tags: ["#literature"] },
  { title: "Fyodor Dostoevsky", tags: ["#literature"] },
  // Iconic ideas / phenomena
  { title: "Black hole", tags: ["#science", "#space"] },
  { title: "Renaissance", tags: ["#history", "#art"] },
  { title: "French Revolution", tags: ["#history"] },
  { title: "Silk Road", tags: ["#history", "#uzbek"] },
  { title: "Samarkand", tags: ["#uzbek", "#history"] },
];

function shuffleSeeded<T>(arr: T[], seed: number): T[] {
  const a = arr.slice();
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function fetchWikiSummary(title: string, lang: "en" | "uz" = "en") {
  try {
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) return null;
    const j = await r.json();
    return {
      title: j?.title ?? title,
      extract: j?.extract ?? "",
      thumbnail: j?.thumbnail?.source ?? j?.originalimage?.source ?? null,
      url:
        j?.content_urls?.desktop?.page ??
        `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      description: j?.description ?? null,
    };
  } catch (_) {
    return null;
  }
}

// Build a gloss list by intersecting article words with the user's vocab_words DB.
async function buildGlosses(supabase: any, body: string): Promise<any[]> {
  const tokens = Array.from(
    new Set(
      (body.toLowerCase().match(/[a-z']+/g) ?? []).filter((w) => w.length > 3),
    ),
  ).slice(0, 200);
  if (tokens.length === 0) return [];
  const { data, error } = await supabase
    .from("vocab_words")
    .select("id, word, definition, uzbek_translation, pronunciation, example_sentence")
    .in("word", tokens)
    .limit(40);
  if (error || !data) return [];
  return data.map((w: any) => ({
    word: String(w.word).toLowerCase(),
    definition_en: w.definition ?? "",
    translation_uz: w.uzbek_translation ?? "",
    ipa: w.pronunciation ?? "",
    example: w.example_sentence ?? "",
    vocab_word_id: w.id,
  }));
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const seed = Number(body?.seed) || Date.now();
    const limit = Math.max(4, Math.min(24, Number(body?.limit) || 12));
    const tag: string | null = body?.tag && typeof body.tag === "string" ? String(body.tag).toLowerCase() : null;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // 1) Pull a handful of admin memes (random shuffle by seed)
    const { data: memes } = await supabase
      .from("memes")
      .select("id, title, image_url, caption, explanation, theme, glosses, view_count")
      .eq("is_published", true)
      .limit(40);

    const memeItems = (memes ?? []).map((m: any) => ({
      kind: "meme" as const,
      id: `meme:${m.id}`,
      title: m.title,
      image: m.image_url,
      summary: m.caption,
      body: m.explanation || m.caption,
      hashtags: ["#memes", `#${m.theme || "learn"}`],
      glosses: Array.isArray(m.glosses) ? m.glosses : [],
      source_url: null as string | null,
      source_label: "EduPath",
      view_count: m.view_count ?? 0,
    }));

    // 2) Pick wiki topics (filtered by tag if requested)
    const filteredPool = tag
      ? TOPIC_POOL.filter((t) => t.tags.some((x) => x.toLowerCase() === tag))
      : TOPIC_POOL;
    const wikiTopics = shuffleSeeded(filteredPool, seed).slice(0, limit);

    // 3) Fetch summaries in parallel (cap concurrency)
    const wikiResults = await Promise.all(
      wikiTopics.map(async (t) => {
        const s = await fetchWikiSummary(t.title, t.lang ?? "en");
        if (!s || !s.extract) return null;
        const glosses = await buildGlosses(supabase, s.extract);
        return {
          kind: "wiki" as const,
          id: `wiki:${t.title}`,
          title: s.title,
          image: s.thumbnail,
          summary: s.description,
          body: s.extract,
          hashtags: t.tags,
          glosses,
          source_url: s.url,
          source_label: "Wikipedia",
          view_count: 0,
        };
      }),
    );

    const wikiItems = wikiResults.filter(Boolean);

    // 4) Interleave: ~1 meme per 3 wiki items
    const merged: any[] = [];
    const memeShuffled = shuffleSeeded(memeItems, seed);
    let mi = 0;
    let wi = 0;
    while (mi < memeShuffled.length || wi < wikiItems.length) {
      if (wi < wikiItems.length) merged.push(wikiItems[wi++]);
      if (wi < wikiItems.length) merged.push(wikiItems[wi++]);
      if (wi < wikiItems.length) merged.push(wikiItems[wi++]);
      if (mi < memeShuffled.length) merged.push(memeShuffled[mi++]);
    }

    // Collect all hashtags for the chip filter
    const allTags = Array.from(
      new Set(merged.flatMap((it) => it.hashtags ?? [])),
    ).sort();

    return new Response(
      JSON.stringify({ items: merged.slice(0, limit + 6), tags: allTags }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("[discover-feed] error", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "feed error", items: [], tags: [] }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
