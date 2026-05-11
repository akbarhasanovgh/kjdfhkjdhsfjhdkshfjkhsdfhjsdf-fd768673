// chat-enrich
// ─────────────────────────────────────────────────────────────────────────────
// Lightweight per-message enrichment for the AI Advisor chat.
// Given the user's question (Uzbek or English), returns:
//   • items:      up to 2 related visuals — each is either an image (Wikimedia
//                 photo URL) or a link card (Wikipedia article URL + title).
//   • whiteboard: { topic } when an interactive workspace would actually help
//
// Strategy: one cheap Gemini Flash Lite call extracts a clean English topic
// + classification flags, then we try Wikimedia images first and fall back
// to Wikipedia article summaries so we never render empty placeholders.
//
// Designed to be CHEAP and FAST — runs in parallel with the chat stream and
// silently returns empty results on any failure (the chat must never wait).
// ─────────────────────────────────────────────────────────────────────────────

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type EnrichItem =
  | { kind: "image"; url: string }
  | { kind: "link"; url: string; title: string; description?: string };

interface EnrichResult {
  items: EnrichItem[];
  // Legacy field kept for backward-compat with older clients
  images: string[];
  whiteboard: { topic: string } | null;
}

const EMPTY: EnrichResult = { items: [], images: [], whiteboard: null };

// ─── Classification via Gemini Flash Lite (cheap & fast) ─────────────────────
async function classify(question: string): Promise<{
  topic_en: string;
  is_visual: boolean;
  suggest_whiteboard: boolean;
} | null> {
  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) return null;

  try {
    const resp = await callAIGateway({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        {
          role: "system",
          content:
            "You classify a single student question for an EduPath chat. " +
            "Return ONLY JSON via the tool call. " +
            "Set is_visual=true GENEROUSLY for ANY learning concept — " +
            "academic subjects, science topics, history, geography, biology, " +
            "physics, chemistry, math concepts, places, landmarks, universities, " +
            "people (scientists/historical figures), animals, technology, " +
            "phenomena, art, literature works, languages, cultures, events. " +
            "Set is_visual=FALSE only for: greetings (hi/salom/hey), small talk, " +
            "personal advice, essay writing help, study strategy, schedule planning, " +
            "emotional support, definitions of single common words, yes/no questions, " +
            "questions about the EduPath platform itself. " +
            "When in doubt, prefer is_visual=true. " +
            "Set suggest_whiteboard=true when an interactive workspace clearly helps " +
            "(math problem solving, physics simulations, geometry, chemistry " +
            "structures, step-by-step worked problems, diagrams). " +
            "topic_en must be 2-5 English words naming a Wikipedia-searchable " +
            "subject (lowercase, no punctuation). Prefer the most specific noun " +
            "phrase, e.g. 'black hole', 'photosynthesis', 'french revolution', " +
            "'pythagorean theorem', 'mitochondria'. Empty string only if not visual.",
        },
        { role: "user", content: question },
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "classify",
            description: "Classify the question for chat enrichment.",
            parameters: {
              type: "object",
              properties: {
                topic_en: {
                  type: "string",
                  description:
                    "2-5 English words naming the Wikipedia-searchable subject. Empty if not visual.",
                },
                is_visual: { type: "boolean" },
                suggest_whiteboard: { type: "boolean" },
              },
              required: ["topic_en", "is_visual", "suggest_whiteboard"],
              additionalProperties: false,
            },
          },
        },
      ],
      tool_choice: { type: "function", function: { name: "classify" } },
    });

    if (!resp.ok) {
      console.warn("[chat-enrich] classify failed", resp.status);
      return null;
    }

    const data = await resp.json();
    const call = data?.choices?.[0]?.message?.tool_calls?.[0];
    if (!call?.function?.arguments) return null;
    const args = JSON.parse(call.function.arguments);
    return {
      topic_en: String(args.topic_en ?? "").trim().toLowerCase(),
      is_visual: !!args.is_visual,
      suggest_whiteboard: !!args.suggest_whiteboard,
    };
  } catch (e) {
    console.warn("[chat-enrich] classify error", e);
    return null;
  }
}

// ─── Fetch up to 2 images by delegating to university-images ─────────────────
async function fetchImagesForTopic(topicEn: string, req: Request): Promise<string[]> {
  if (!topicEn || topicEn.length < 2) return [];
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!supabaseUrl) return [];
    const auth = req.headers.get("authorization") ?? "";
    const r = await fetch(`${supabaseUrl}/functions/v1/university-images`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: auth },
      body: JSON.stringify({ topicName: topicEn, topicType: "activity" }),
    });
    if (!r.ok) return [];
    const data = await r.json();
    const imgs: string[] = Array.isArray(data?.images) ? data.images : [];
    return imgs.slice(0, 2);
  } catch (e) {
    console.warn("[chat-enrich] image fetch error", e);
    return [];
  }
}

// ─── Wikipedia article fallback — returns up to 2 link cards ─────────────────
// Used when image fetch returns nothing OR fewer than 2 images, so we never
// render empty space. Uses the public Wikipedia REST + search APIs (no auth).
async function fetchArticleLinks(
  topicEn: string,
  limit: number,
): Promise<Array<{ url: string; title: string; description?: string }>> {
  if (!topicEn || topicEn.length < 2 || limit <= 0) return [];
  try {
    // 1) Search for matching article titles
    const searchUrl =
      `https://en.wikipedia.org/w/api.php?action=query&list=search` +
      `&srsearch=${encodeURIComponent(topicEn)}&srlimit=${Math.min(limit + 2, 5)}` +
      `&format=json&origin=*`;
    const searchResp = await fetch(searchUrl, {
      headers: { "User-Agent": "EduPath/1.0 (https://edupath.uz)" },
    });
    if (!searchResp.ok) return [];
    const searchData = await searchResp.json();
    const hits: Array<{ title: string }> = searchData?.query?.search ?? [];
    if (!hits.length) return [];

    // 2) Fetch summary for each hit (parallel, limit-bounded)
    const top = hits.slice(0, limit);
    const summaries = await Promise.all(
      top.map(async (h) => {
        try {
          const sUrl =
            `https://en.wikipedia.org/api/rest_v1/page/summary/` +
            encodeURIComponent(h.title.replace(/ /g, "_"));
          const sResp = await fetch(sUrl, {
            headers: { "User-Agent": "EduPath/1.0 (https://edupath.uz)" },
          });
          if (!sResp.ok) {
            return {
              url: `https://en.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, "_"))}`,
              title: h.title,
            };
          }
          const sData = await sResp.json();
          return {
            url:
              sData?.content_urls?.desktop?.page ??
              `https://en.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, "_"))}`,
            title: sData?.title ?? h.title,
            description:
              typeof sData?.extract === "string"
                ? sData.extract.split(". ").slice(0, 1).join(". ").slice(0, 140)
                : undefined,
          };
        } catch {
          return null;
        }
      }),
    );

    return summaries.filter(
      (x): x is { url: string; title: string; description?: string } => !!x,
    );
  } catch (e) {
    console.warn("[chat-enrich] article fallback error", e);
    return [];
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: claimsData, error: claimsErr } = await anonClient.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { question } = await req.json();
    if (!question || typeof question !== "string" || question.trim().length < 3) {
      return new Response(JSON.stringify(EMPTY), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cls = await classify(question);
    if (!cls) {
      return new Response(JSON.stringify(EMPTY), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const items: EnrichItem[] = [];

    if (cls.is_visual && cls.topic_en) {
      // Try images first
      const images = await fetchImagesForTopic(cls.topic_en, req);
      for (const url of images.slice(0, 2)) {
        items.push({ kind: "image", url });
      }

      // Fill remaining slots (up to 2 total) with Wikipedia article cards
      const missing = 2 - items.length;
      if (missing > 0) {
        const links = await fetchArticleLinks(cls.topic_en, missing);
        for (const link of links.slice(0, missing)) {
          items.push({ kind: "link", ...link });
        }
      }
    }

    const whiteboard =
      cls.suggest_whiteboard
        ? {
            topic:
              cls.topic_en && cls.topic_en.length >= 2
                ? cls.topic_en
                : "Yangi mavzu",
          }
        : null;

    const result: EnrichResult = {
      items,
      // Backward-compat: only the image URLs
      images: items.filter((i) => i.kind === "image").map((i) => (i as any).url),
      whiteboard,
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[chat-enrich] fatal", e);
    return new Response(JSON.stringify(EMPTY), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
