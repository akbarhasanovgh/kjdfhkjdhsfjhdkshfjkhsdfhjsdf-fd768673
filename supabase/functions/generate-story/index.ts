// generate-story — admin-only edge function that drafts an AI story for the
// "Eksperimentlar" hub. Cost is paid ONCE per story by the admin who clicks
// generate, then every user reads it for free (no per-user AI cost).
//
// Pipeline:
//   1. Auth gate: caller must be admin (RLS-mirrored check via has_role).
//   2. Pick target words (admin sends an array OR we sample from vocab_words).
//   3. Gemini 2.5 Pro writes a 250-450 word story that naturally weaves in
//      every target word at least once. Returns story body + per-word glosses
//      (definition, Uzbek translation, IPA, example sentence).
//   4. We DO NOT generate images here — the user-side reader looks up
//      vocabulary_images cache for each word; if a flashcard image already
//      exists, the hover popover shows it for free. Otherwise text only.
//
// The function only DRAFTS — admin reviews and presses Publish in the UI.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Gloss {
  word: string;
  definition_en: string;
  translation_uz: string;
  ipa: string;
  example: string;
  vocab_word_id?: string | null;
  image_url?: string | null;
  audio_url?: string | null;
}

interface DraftResponse {
  body: string;
  glosses: Gloss[];
  title: string;
  word_count: number;
  reading_time_seconds: number;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ── AUTH: admin only
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await userClient.auth
      .getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Invalid auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    // Check admin role server-side
    const { data: adminCheck } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!adminCheck) {
      return new Response(JSON.stringify({ error: "Admin only" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── INPUT
    const body = await req.json().catch(() => ({}));
    const examType: "sat" | "ielts" | "general" = body.examType ?? "sat";
    const difficulty: "easy" | "medium" | "hard" = body.difficulty ?? "medium";
    const vibe: string = body.vibe ?? "cinematic";
    const targetWordsInput: string[] = Array.isArray(body.words)
      ? body.words.filter((w: unknown) => typeof w === "string" && w.length > 1)
        .slice(0, 140)
      : [];
    const setIds: string[] = Array.isArray(body.setIds) ? body.setIds : [];
    const count = Math.max(100, Math.min(140, Number(body.count) || 120));

    // Fetch vocab rows for the chosen words / sets
    let vocabQuery = admin
      .from("vocab_words")
      .select(
        "id, word, definition, uzbek_translation, pronunciation, example_sentence, part_of_speech, set_id",
      );

    if (targetWordsInput.length > 0) {
      vocabQuery = vocabQuery.in(
        "word",
        targetWordsInput.map((w) => w.toLowerCase()),
      );
    } else if (setIds.length > 0) {
      vocabQuery = vocabQuery.in("set_id", setIds).limit(count * 8);
    } else {
      const dbExam = examType === "sat" ? "SAT" : examType === "ielts" ? "IELTS" : null;
      if (dbExam) {
        const { data: sets, error: setsErr } = await admin
          .from("vocab_sets")
          .select("id")
          .eq("exam_type", dbExam)
          .eq("is_active", true);
        if (setsErr) throw setsErr;
        const activeSetIds = (sets ?? []).map((set) => set.id).filter(Boolean);
        if (activeSetIds.length > 0) vocabQuery = vocabQuery.in("set_id", activeSetIds);
      }
      vocabQuery = vocabQuery.eq("difficulty", difficulty).limit(Math.max(count * 3, 180));
    }

    let { data: vocabRows, error: vocabErr } = await vocabQuery;
    if (vocabErr) throw vocabErr;
    if (!vocabRows || vocabRows.length < count) {
      const existingRows = vocabRows ?? [];
      const existingWords = new Set(existingRows.map((row) => row.word.toLowerCase()));
      let fallbackQuery = admin
        .from("vocab_words")
        .select("id, word, definition, uzbek_translation, pronunciation, example_sentence, part_of_speech, set_id")
        .limit(Math.max(count * 3, 180));
      const dbExam = examType === "sat" ? "SAT" : examType === "ielts" ? "IELTS" : null;
      if (dbExam) {
        const { data: sets, error: setsErr } = await admin
          .from("vocab_sets")
          .select("id")
          .eq("exam_type", dbExam)
          .eq("is_active", true);
        if (setsErr) throw setsErr;
        const activeSetIds = (sets ?? []).map((set) => set.id).filter(Boolean);
        if (activeSetIds.length > 0) fallbackQuery = fallbackQuery.in("set_id", activeSetIds);
      }
      const { data: fallbackRows, error: fallbackErr } = await fallbackQuery;
      if (fallbackErr) throw fallbackErr;
      vocabRows = [
        ...existingRows,
        ...((fallbackRows ?? []).filter((row) => !existingWords.has(row.word.toLowerCase()))),
      ];
    }
    if (!vocabRows || vocabRows.length === 0) {
      return new Response(JSON.stringify({ error: "No words found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const shuffledRows = [...vocabRows];
    for (let i = shuffledRows.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledRows[i], shuffledRows[j]] = [shuffledRows[j], shuffledRows[i]];
    }

    // The AI must see a large vocab bank before writing. If the admin typed
    // manual words, pin them first, then fill the rest from the random bank.
    const inputWordSet = new Set(targetWordsInput.map((w) => w.toLowerCase()));
    const pinnedRows = shuffledRows.filter((row) => inputWordSet.has(row.word.toLowerCase()));
    const randomRows = shuffledRows.filter((row) => !inputWordSet.has(row.word.toLowerCase()));
    const target = [...pinnedRows, ...randomRows].slice(0, count);

    // ── PROMPT
    const activeWords = target.slice(0, 100).map((w) => w.word.toLowerCase());
    const wordHints = target.map((w, i) =>
      `${i + 1}. "${w.word}" (${w.part_of_speech ?? "?"}) — ${w.definition ?? "—"}`
    ).join("\n");
    const activeWordList = activeWords.join(", ");

    const vibeBrief: Record<string, string> = {
      cinematic:
        "feels like a short film scene — vivid sensory detail, atmospheric pacing",
      memes:
        "Gen-Z internet-poetry — Discord pings, 3 a.m. doomscrolls, half-deleted drafts, screenshots, Spotify Wrapped reveals, 'no thoughts head empty', 'we live in a society' silences. Subtle, never cringe, never explained. The meme is the texture, not the point.",
      casual: "warm, conversational, slice-of-life",
      mystery: "intriguing, suspenseful, with a small hook at the end",
      romance: "tender, emotionally observant, no explicit content",
      sci_fi: "near-future, imaginative, grounded sci-fi",
    };

    const examBrief = examType === "sat"
      ? "uses an SAT-appropriate register (academic but accessible)"
      : examType === "ielts"
      ? "uses an IELTS reading register (slightly formal, clear)"
      : "uses a general English register";

    const length = difficulty === "easy"
      ? "480-560 words"
      : difficulty === "hard"
      ? "560-620 words"
      : "500-590 words";

    const prompt =
      `You are the world's most captivating short-story writer for teenagers (ages 14–18). You write with the soul of Orhan Pamuk, the moral weight of Dostoevsky, the cool absurdism of Camus, and the bruised honesty of Bukowski — but with the punch of Malcolm Gladwell, the clarity of Ryan Holiday, the simplicity of James Clear, the rhythm of Seth Godin, and the intellect of Paul Graham.

The story ${examBrief}. Vibe: ${vibeBrief[vibe] ?? vibeBrief.cinematic}.

ABSOLUTE RULES — non-negotiable:
- NO fluff, NO filler, NO corporate speak, NO "digital CEO" platitudes, NO motivational poster lines.
- Every sentence earns its place. If it's boring, it doesn't exist.
- Show, don't tell. Concrete over abstract. Specifics > adjectives.
  Bad: "He was nervous." Good: "His leg bounced. He checked his phone six times in two minutes."
- Hook ruthlessly: the first sentence must STOP the scroll. Start mid-action, mid-thought, mid-collapse. No throat-clearing.
- Write like you talk: use "you" and "I" where natural. Contractions. Short sentences create rhythm; vary length for music.
- One idea per paragraph. White space is your ally. Let ideas breathe.
- Cut mercilessly: "in order to" → "to". "the fact that" → delete. "very" → stronger word. "really" → delete. "that" → usually unnecessary.
- Structure: Setup → Tension → Payoff. Each paragraph pulls the reader deeper. End strong — the last line must linger like a bruise.
- Emotional truth. Teenagers feel everything at maximum volume — write like you remember.

MEME / INTERNET TEXTURE (because vibe is "${vibe}"):
- Weave in 1–3 natural Gen-Z internet beats: a Discord ping, a 3 a.m. doomscroll, a half-deleted draft, a "no thoughts head empty" moment, a "we live in a society" silence, a Spotify Wrapped reveal, a screenshot that ruins everything. Subtle, never cringe. Never explain the meme.
- The story can reference the internet but must be ABOUT something real: shame, longing, fathers, first love, ambition, betrayal, the quiet terror of mediocrity, the joke you laughed at to keep from crying.

LENGTH: ${length}. Use paragraph breaks (\\n\\n). Write like Grokipedia entries feel — every line crafted, designed, intentional.

VOCABULARY INTEGRATION (this is critical):
- Use the ACTIVE VOCABULARY SPINE below as hard constraints, not inspiration.
- The final story must contain at least 100 exact database-word occurrences. For a 500-word story, that is 20%+.
- Use 55–80 unique vocabulary lemmas from the active spine. Repeat natural words when needed, but never spam one word.
- Use exact lemmas when possible. Inflections are allowed only if they sound natural.
- Words must feel inevitable in context — never shoehorned. A reader should be able to GUESS the meaning from the sentence around it.
- Do NOT bold, italic, or mark the words. They should disappear into the prose.

ACTIVE VOCABULARY SPINE (use these exact words throughout the story; aim for 100+ total occurrences):
${activeWordList}

Full database context (${target.length} words):
${wordHints}

Output STRICT JSON only, no prose, no markdown, matching this shape:
{
  "title": "short evocative title (max 60 chars, no quotes)",
  "body": "the full story as a single string with normal paragraph breaks (\\n\\n between paragraphs)",
  "used_words": ["exact lemmas from the database bank that appear in the story"]
}

Do NOT write definitions, translations, IPA, or examples. The server already has those. This keeps generation fast.`;

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

    const aiResp = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content:
                "You are a meticulous ESL story writer. Always return strict valid JSON, no markdown fences.",
            },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
          max_tokens: 3200,
        }),
      },
    );

    if (!aiResp.ok) {
      const t = await aiResp.text();
      console.error("AI gateway error", aiResp.status, t);
      if (aiResp.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limited, try again shortly" }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      if (aiResp.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted" }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      throw new Error(`AI ${aiResp.status}`);
    }

    const aiData = await aiResp.json();
    const raw = aiData?.choices?.[0]?.message?.content ?? "{}";
    let parsed: { title?: string; body?: string; used_words?: string[]; glosses?: Gloss[] };
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Strip ```json fences if model added them
      const cleaned = raw.replace(/^```json\n?|\n?```$/g, "").trim();
      parsed = JSON.parse(cleaned);
    }

    if (!parsed.body || !parsed.title) {
      throw new Error("AI returned malformed story");
    }

    const wordCount = parsed.body.trim().split(/\s+/).length;
    const readingTime = Math.max(30, Math.round((wordCount / 200) * 60));

    // ── COVERAGE CHECK: at least 20% of body's words must be target vocab.
    // Counts occurrences (including simple inflections: +s, +es, +ed, +d, +ing).
    const bodyLc = parsed.body.toLowerCase();
    let coverageHits = 0;
    const usedLemmas = new Set<string>();
    for (const tw of target) {
      const lemma = tw.word.toLowerCase();
      // word-boundary match with optional common English suffixes
      const re = new RegExp(
        `\\b${lemma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:s|es|ed|d|ing|ly|er|est)?\\b`,
        "g",
      );
      const matches = bodyLc.match(re);
      if (matches && matches.length > 0) {
        coverageHits += matches.length;
        usedLemmas.add(lemma);
      }
    }
    const requiredHits = Math.ceil(wordCount * 0.20);
    const meetsCoverage = coverageHits >= requiredHits && usedLemmas.size >= Math.min(20, target.length);

    // ── ENRICH glosses locally from the database instead of asking AI to
    // generate 100+ definitions/translations. This is much faster and steadier.
    const wordById = new Map(target.map((w) => [w.word.toLowerCase(), w]));
    const aiUsedWords = Array.isArray(parsed.used_words)
      ? parsed.used_words.map((w) => String(w).toLowerCase().trim()).filter(Boolean)
      : [];
    const glossWords = Array.from(new Set([...aiUsedWords, ...Array.from(usedLemmas)]))
      .filter((word) => wordById.has(word));

    const imageMap = new Map<string, string>();
    if (glossWords.length > 0) {
      const { data: cachedImgs } = await admin
        .from("vocabulary_images")
        .select("word, image_url")
        .in("word", glossWords)
        .eq("source", "ai")
        .not("image_url", "is", null);
      for (const row of cachedImgs ?? []) {
        if (row.image_url && !imageMap.has(row.word)) {
          imageMap.set(row.word, row.image_url);
        }
      }
    }

    const enrichedGlosses: Gloss[] = glossWords.map((word) => {
      const vw = wordById.get(word)!;
      return {
        word,
        definition_en: String(vw.definition ?? "").slice(0, 200),
        translation_uz: String(vw.uzbek_translation ?? "").slice(0, 80),
        ipa: String(vw.pronunciation ?? "").slice(0, 60),
        example: String(vw.example_sentence ?? "").slice(0, 240),
        vocab_word_id: vw.id ?? null,
        image_url: imageMap.get(word) ?? null,
        audio_url: null,
      };
    });

    const result: DraftResponse & { coverage?: unknown } = {
      title: parsed.title.slice(0, 80),
      body: parsed.body,
      glosses: enrichedGlosses,
      word_count: wordCount,
      reading_time_seconds: readingTime,
      coverage: {
        hits: coverageHits,
        required: requiredHits,
        unique_lemmas_used: usedLemmas.size,
        target_words: target.length,
        meets_threshold: meetsCoverage,
      },
    };

    if (!meetsCoverage) {
      return new Response(
        JSON.stringify({
          error: `Vocabulary coverage too low: ${coverageHits}/${requiredHits} target-word occurrences (${usedLemmas.size}/${target.length} unique). Retry.`,
          coverage: result.coverage,
          retryable: true,
        }),
        {
          status: 422,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-story error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
