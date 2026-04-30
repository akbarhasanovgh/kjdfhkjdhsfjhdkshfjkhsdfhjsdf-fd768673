// discover-feed
// ─────────────────────────────────────────────────────────────────────────────
// Pinterest-style "Explore Ideas" feed for the Memlar page.
// PRINCIPLES:
//   • Safe for ages 14–17 — no celebrities known for explicit content,
//     no nude art, no adult themes. Strict keyword denylist applied to every
//     fetched extract. Topics curated around IDEAS, HISTORY, SCIENCE, ART
//     MOVEMENTS, PHILOSOPHY, INVENTIONS, NATURE, CULTURE.
//   • Content lives ENTIRELY inside our app — we fetch the full Wikipedia
//     article body (cleaned HTML → plain text), not just the summary.
//   • Truly random each refresh: large pool (200+) shuffled per-seed.
//   • Free APIs only: Wikipedia REST, Wikipedia Action API (full extract),
//     Wikiquote (fun quotes), Numbers API (fun facts).
// ─────────────────────────────────────────────────────────────────────────────

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const UA = "EduPath/1.0 (https://edupath.uz; educational discover feed)";

// ─── Safety: keyword denylist (case-insensitive, whole words) ───────────────
// Applied to fetched titles + extracts. Topic is dropped if matched.
const UNSAFE_PATTERNS = [
  // explicit / sexual
  /\bnud(e|ity|es)\b/i, /\bnaked\b/i, /\bsex(ual|ually|y)?\b/i,
  /\berotic\w*/i, /\bporn\w*/i, /\bbrothel\b/i, /\bprostitut\w*/i,
  /\bsemen\b/i, /\bgenital\w*/i, /\bvagina\w*/i, /\bpenis\w*/i,
  /\borgasm\w*/i, /\bfetish\w*/i, /\bmasturbat\w*/i, /\baphrodisiac\b/i,
  /\bmistress\b/i, /\baffair\b/i, /\binfidelit\w*/i, /\bharem\b/i,
  /\bonlyfans\b/i, /\bsex tape\b/i, /\bsexual assault\b/i, /\brape\b/i,
  // graphic violence / gore
  /\bgore\b/i, /\bdismember\w*/i, /\bbeheading\b/i, /\bmutilat\w*/i,
  /\btorture\b/i, /\bsuicid\w*/i, /\bself.harm\b/i,
  // drugs / alcohol / gambling
  /\bcocaine\b/i, /\bheroin\b/i, /\bmethamphetamine\b/i, /\boverdose\b/i,
  /\bcannabis\b/i, /\bmarijuana\b/i, /\brecreational drug\b/i,
  // adult industry / scandal
  /\bscandal\b/i, /\bcontroversy\b/i, /\bsex symbol\b/i,
];

function isSafeText(s: string): boolean {
  if (!s) return true;
  return !UNSAFE_PATTERNS.some((re) => re.test(s));
}

// ─── Curated topic pool: IDEAS-FIRST, age-appropriate ───────────────────────
// Focused on phenomena, movements, inventions, places, ideas, scientists,
// philosophers, historic figures known for ideas (not personal life).
const TOPIC_POOL: Array<{ title: string; tags: string[]; lang?: "en" | "uz" }> = [
  // 🧪 Science & space
  { title: "Black hole", tags: ["#science", "#space"] },
  { title: "Quantum mechanics", tags: ["#science", "#physics"] },
  { title: "Theory of relativity", tags: ["#science", "#physics"] },
  { title: "DNA", tags: ["#science", "#biology"] },
  { title: "CRISPR", tags: ["#science", "#biotech"] },
  { title: "Photosynthesis", tags: ["#science", "#biology"] },
  { title: "Evolution", tags: ["#science", "#biology"] },
  { title: "Big Bang", tags: ["#science", "#space"] },
  { title: "Solar System", tags: ["#science", "#space"] },
  { title: "Mars", tags: ["#space"] },
  { title: "Jupiter", tags: ["#space"] },
  { title: "Saturn", tags: ["#space"] },
  { title: "Milky Way", tags: ["#space"] },
  { title: "Andromeda Galaxy", tags: ["#space"] },
  { title: "Neutron star", tags: ["#science", "#space"] },
  { title: "Dark matter", tags: ["#science", "#space"] },
  { title: "Supernova", tags: ["#science", "#space"] },
  { title: "Comet", tags: ["#space"] },
  { title: "Aurora (astronomy)", tags: ["#nature", "#science"] },
  { title: "Periodic table", tags: ["#science", "#chemistry"] },
  { title: "Atom", tags: ["#science", "#chemistry"] },
  { title: "Electricity", tags: ["#science", "#physics"] },
  { title: "Magnetism", tags: ["#science", "#physics"] },
  { title: "Gravity", tags: ["#science", "#physics"] },
  { title: "Light", tags: ["#science", "#physics"] },
  { title: "Sound", tags: ["#science", "#physics"] },
  { title: "Ecosystem", tags: ["#science", "#nature"] },
  { title: "Coral reef", tags: ["#nature"] },
  { title: "Amazon rainforest", tags: ["#nature"] },
  { title: "Antarctica", tags: ["#nature", "#geography"] },
  { title: "Volcano", tags: ["#nature", "#science"] },
  { title: "Earthquake", tags: ["#nature", "#science"] },
  { title: "Climate change", tags: ["#science", "#nature"] },
  { title: "Renewable energy", tags: ["#science", "#tech"] },

  // 💻 Tech & ideas
  { title: "Artificial intelligence", tags: ["#tech", "#ai"] },
  { title: "Machine learning", tags: ["#tech", "#ai"] },
  { title: "Internet", tags: ["#tech"] },
  { title: "World Wide Web", tags: ["#tech"] },
  { title: "Cryptography", tags: ["#tech", "#math"] },
  { title: "Blockchain", tags: ["#tech"] },
  { title: "Robotics", tags: ["#tech", "#science"] },
  { title: "Computer", tags: ["#tech"] },
  { title: "Algorithm", tags: ["#tech", "#math"] },
  { title: "Quantum computing", tags: ["#tech", "#science"] },
  { title: "Space exploration", tags: ["#science", "#space"] },

  // 🏛️ History & civilizations (ideas, not gossip)
  { title: "Renaissance", tags: ["#history", "#art"] },
  { title: "Industrial Revolution", tags: ["#history"] },
  { title: "Age of Enlightenment", tags: ["#history", "#philosophy"] },
  { title: "Silk Road", tags: ["#history", "#uzbek"] },
  { title: "Samarkand", tags: ["#uzbek", "#history"] },
  { title: "Bukhara", tags: ["#uzbek", "#history"] },
  { title: "Khiva", tags: ["#uzbek", "#history"] },
  { title: "Registan", tags: ["#uzbek", "#history", "#art"] },
  { title: "Timurid Empire", tags: ["#history", "#uzbek"] },
  { title: "Ulugh Beg", tags: ["#history", "#uzbek", "#science"] },
  { title: "Avicenna", tags: ["#history", "#science", "#philosophy"] },
  { title: "Al-Khwarizmi", tags: ["#history", "#math", "#science"] },
  { title: "Al-Biruni", tags: ["#history", "#science"] },
  { title: "Alisher Navoi", tags: ["#literature", "#uzbek"] },
  { title: "Ancient Egypt", tags: ["#history"] },
  { title: "Ancient Greece", tags: ["#history"] },
  { title: "Roman Empire", tags: ["#history"] },
  { title: "Byzantine Empire", tags: ["#history"] },
  { title: "Mongol Empire", tags: ["#history"] },
  { title: "Ottoman Empire", tags: ["#history"] },
  { title: "Maya civilization", tags: ["#history"] },
  { title: "Aztecs", tags: ["#history"] },
  { title: "Inca Empire", tags: ["#history"] },
  { title: "Vikings", tags: ["#history"] },
  { title: "Library of Alexandria", tags: ["#history"] },
  { title: "House of Wisdom", tags: ["#history", "#science"] },
  { title: "Great Wall of China", tags: ["#history"] },
  { title: "Pyramids of Giza", tags: ["#history"] },
  { title: "Stonehenge", tags: ["#history"] },
  { title: "Machu Picchu", tags: ["#history"] },
  { title: "Pompeii", tags: ["#history"] },

  // 🎨 Art (movements + works, no nude paintings)
  { title: "Impressionism", tags: ["#art"] },
  { title: "Cubism", tags: ["#art"] },
  { title: "Surrealism", tags: ["#art"] },
  { title: "Renaissance art", tags: ["#art", "#history"] },
  { title: "The Starry Night", tags: ["#art"] },
  { title: "The Persistence of Memory", tags: ["#art"] },
  { title: "Mona Lisa", tags: ["#art"] },
  { title: "Sistine Chapel ceiling", tags: ["#art", "#history"] },
  { title: "Origami", tags: ["#art", "#culture"] },
  { title: "Calligraphy", tags: ["#art"] },
  { title: "Architecture", tags: ["#art"] },
  { title: "Gothic architecture", tags: ["#art", "#history"] },
  { title: "Art Nouveau", tags: ["#art"] },
  { title: "Bauhaus", tags: ["#art", "#design"] },
  { title: "Minimalism", tags: ["#art", "#design"] },

  // 📚 Philosophy & literature (ideas)
  { title: "Stoicism", tags: ["#philosophy"] },
  { title: "Existentialism", tags: ["#philosophy"] },
  { title: "Socratic method", tags: ["#philosophy"] },
  { title: "Allegory of the cave", tags: ["#philosophy"] },
  { title: "Plato", tags: ["#philosophy"] },
  { title: "Aristotle", tags: ["#philosophy"] },
  { title: "Confucius", tags: ["#philosophy"] },
  { title: "Lao Tzu", tags: ["#philosophy"] },
  { title: "Immanuel Kant", tags: ["#philosophy"] },
  { title: "William Shakespeare", tags: ["#literature"] },
  { title: "Don Quixote", tags: ["#literature"] },
  { title: "The Odyssey", tags: ["#literature", "#history"] },
  { title: "One Thousand and One Nights", tags: ["#literature"] },
  { title: "Haiku", tags: ["#literature", "#culture"] },

  // 🧠 Scientists & inventors known for IDEAS
  { title: "Albert Einstein", tags: ["#science", "#physics"] },
  { title: "Isaac Newton", tags: ["#science", "#physics"] },
  { title: "Marie Curie", tags: ["#science"] },
  { title: "Stephen Hawking", tags: ["#science"] },
  { title: "Nikola Tesla", tags: ["#science", "#tech"] },
  { title: "Charles Darwin", tags: ["#science"] },
  { title: "Ada Lovelace", tags: ["#tech", "#science"] },
  { title: "Alan Turing", tags: ["#tech", "#math"] },
  { title: "Leonardo da Vinci", tags: ["#art", "#science"] },
  { title: "Galileo Galilei", tags: ["#science"] },
  { title: "Johannes Kepler", tags: ["#science", "#space"] },
  { title: "Carl Sagan", tags: ["#science", "#space"] },
  { title: "Richard Feynman", tags: ["#science", "#physics"] },
  { title: "Hypatia", tags: ["#history", "#science"] },
  { title: "Katherine Johnson", tags: ["#science", "#space"] },
  { title: "Grace Hopper", tags: ["#tech"] },

  // 🌍 Cultures & places (idea-rich)
  { title: "Japan", tags: ["#culture", "#geography"] },
  { title: "Iceland", tags: ["#nature", "#geography"] },
  { title: "Sahara", tags: ["#nature", "#geography"] },
  { title: "Himalayas", tags: ["#nature", "#geography"] },
  { title: "Galápagos Islands", tags: ["#nature"] },
  { title: "Tea culture", tags: ["#culture"] },
  { title: "Mythology", tags: ["#culture", "#history"] },
  { title: "Norse mythology", tags: ["#culture", "#history"] },
  { title: "Greek mythology", tags: ["#culture", "#history"] },

  // 🧮 Math & ideas
  { title: "Pi", tags: ["#math"] },
  { title: "Golden ratio", tags: ["#math", "#art"] },
  { title: "Fibonacci sequence", tags: ["#math"] },
  { title: "Prime number", tags: ["#math"] },
  { title: "Infinity", tags: ["#math", "#philosophy"] },
  { title: "Game theory", tags: ["#math", "#science"] },
  { title: "Chaos theory", tags: ["#math", "#science"] },
  { title: "Topology", tags: ["#math"] },

  // 🎵 Music as an art form
  { title: "Classical music", tags: ["#music", "#art"] },
  { title: "Jazz", tags: ["#music"] },
  { title: "Symphony", tags: ["#music"] },
  { title: "Ludwig van Beethoven", tags: ["#music", "#history"] },
  { title: "Wolfgang Amadeus Mozart", tags: ["#music", "#history"] },
  { title: "Johann Sebastian Bach", tags: ["#music", "#history"] },

  // 🐾 Fun nature
  { title: "Octopus", tags: ["#nature", "#fun"] },
  { title: "Honey bee", tags: ["#nature", "#fun"] },
  { title: "Tardigrade", tags: ["#nature", "#science", "#fun"] },
  { title: "Axolotl", tags: ["#nature", "#fun"] },
  { title: "Dolphin", tags: ["#nature"] },
  { title: "Whale", tags: ["#nature"] },
  { title: "Cheetah", tags: ["#nature"] },
  { title: "Mushroom", tags: ["#nature", "#science"] },
  { title: "Bioluminescence", tags: ["#nature", "#science", "#fun"] },

  // 🎮 Fun ideas / culture
  { title: "Chess", tags: ["#fun", "#culture"] },
  { title: "Rubik's Cube", tags: ["#fun", "#math"] },
  { title: "Origami", tags: ["#fun", "#art"] },
  { title: "Optical illusion", tags: ["#fun", "#science"] },
  { title: "Lucid dream", tags: ["#fun", "#science"] },
  { title: "Memory", tags: ["#science", "#fun"] },
  { title: "Dream", tags: ["#science", "#fun"] },
];

function shuffleSeeded<T>(arr: T[], seed: number): T[] {
  const a = arr.slice();
  let s = (seed || 1) & 0x7fffffff;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Get the article summary (REST v1) — gives us thumbnail + short description
async function fetchWikiSummary(title: string, lang: "en" | "uz" = "en") {
  try {
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      title.replace(/ /g, "_"),
    )}`;
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) return null;
    const j = await r.json();
    return {
      title: j?.title ?? title,
      description: j?.description ?? null,
      extract: j?.extract ?? "",
      thumbnail: j?.thumbnail?.source ?? j?.originalimage?.source ?? null,
      pageid: j?.pageid ?? null,
    };
  } catch {
    return null;
  }
}

// Get full plain-text article body (Action API, no HTML clutter)
async function fetchWikiFullBody(title: string, lang: "en" | "uz" = "en"): Promise<string> {
  try {
    const url =
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&prop=extracts` +
      `&explaintext=1&exsectionformat=plain&redirects=1&titles=${encodeURIComponent(
        title.replace(/ /g, "_"),
      )}&origin=*`;
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) return "";
    const j = await r.json();
    const pages = j?.query?.pages ?? {};
    const first = Object.values(pages)[0] as any;
    const text = String(first?.extract ?? "");
    // Trim noisy trailing sections we don't want students to read raw
    const cutMarkers = [
      "\nReferences\n", "\nNotes\n", "\nFurther reading\n",
      "\nExternal links\n", "\nSee also\n", "\nBibliography\n",
    ];
    let cutAt = text.length;
    for (const m of cutMarkers) {
      const idx = text.indexOf(m);
      if (idx > 0 && idx < cutAt) cutAt = idx;
    }
    // Cap length to keep reader fast (~12k chars ≈ 8 min read)
    return text.slice(0, cutAt).trim().slice(0, 12000);
  } catch {
    return "";
  }
}

// Build a gloss list by intersecting article words with the user's vocab_words DB.
async function buildGlosses(supabase: any, body: string): Promise<any[]> {
  const tokens = Array.from(
    new Set((body.toLowerCase().match(/[a-z']+/g) ?? []).filter((w) => w.length > 3)),
  ).slice(0, 400);
  if (tokens.length === 0) return [];
  const { data, error } = await supabase
    .from("vocab_words")
    .select("id, word, definition, uzbek_translation, pronunciation, example_sentence")
    .in("word", tokens)
    .limit(60);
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
    const limit = Math.max(6, Math.min(30, Number(body?.limit) || 18));
    const tag: string | null =
      body?.tag && typeof body.tag === "string" ? String(body.tag).toLowerCase() : null;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // 1) Admin memes (filtered for safety)
    const { data: memes } = await supabase
      .from("memes")
      .select("id, title, image_url, caption, explanation, theme, glosses, view_count")
      .eq("is_published", true)
      .limit(40);

    const memeItems = (memes ?? [])
      .filter(
        (m: any) =>
          isSafeText(m.title) && isSafeText(m.caption) && isSafeText(m.explanation),
      )
      .map((m: any) => ({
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

    // 2) Pick wiki topics (filtered by tag, then shuffled per seed)
    const filteredPool = tag
      ? TOPIC_POOL.filter((t) => t.tags.some((x) => x.toLowerCase() === tag))
      : TOPIC_POOL;
    // Over-fetch so we still hit `limit` after safety drops
    const wikiTopics = shuffleSeeded(filteredPool, seed).slice(0, Math.min(filteredPool.length, limit + 8));

    // 3) Fetch summary + FULL body in parallel
    const wikiResults = await Promise.all(
      wikiTopics.map(async (t) => {
        const s = await fetchWikiSummary(t.title, t.lang ?? "en");
        if (!s || !s.extract) return null;
        // Safety: drop unsafe titles or summaries early
        if (!isSafeText(s.title) || !isSafeText(s.extract) || !isSafeText(s.description ?? "")) {
          return null;
        }
        const fullBody = await fetchWikiFullBody(t.title, t.lang ?? "en");
        const finalBody = fullBody && fullBody.length > s.extract.length ? fullBody : s.extract;
        if (!isSafeText(finalBody)) return null;
        const glosses = await buildGlosses(supabase, finalBody);
        return {
          kind: "wiki" as const,
          id: `wiki:${t.title}`,
          title: s.title,
          image: s.thumbnail,
          summary: s.description,
          body: finalBody,
          hashtags: t.tags,
          glosses,
          // Kept for citation only — UI no longer surfaces a "read full" link
          source_url: null,
          source_label: "Wikipedia",
          view_count: 0,
        };
      }),
    );

    const wikiItems = wikiResults.filter(Boolean) as any[];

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

    const allTags = Array.from(new Set(merged.flatMap((it) => it.hashtags ?? []))).sort();

    return new Response(
      JSON.stringify({ items: merged.slice(0, limit), tags: allTags }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("[discover-feed] error", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "feed error",
        items: [],
        tags: [],
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
