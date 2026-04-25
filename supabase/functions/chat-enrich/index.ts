// chat-enrich
// ─────────────────────────────────────────────────────────────────────────────
// Lightweight per-message enrichment for the AI Advisor chat.
// Given the user's question (Uzbek or English), returns:
//   • images:    up to 2 related Wikimedia photos when the topic is visual
//   • whiteboard: { topic } when an interactive workspace would actually help
//
// Strategy: one cheap Gemini Flash Lite call extracts a clean English topic
// + two booleans, then we reuse our hardened Wikimedia search pipeline by
// delegating to the existing university-images function.
//
// Designed to be CHEAP and FAST — runs in parallel with the chat stream and
// silently returns empty results on any failure (the chat must never wait).
// ─────────────────────────────────────────────────────────────────────────────

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface EnrichResult {
  images: string[];
  whiteboard: { topic: string } | null;
}

const EMPTY: EnrichResult = { images: [], whiteboard: null };

// ─── Classification via Gemini Flash Lite (cheap & fast) ─────────────────────
async function classify(question: string): Promise<{
  topic_en: string;
  is_visual: boolean;
  suggest_whiteboard: boolean;
} | null> {
  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) return null;

  try {
    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content:
              "You classify a single student question for an EduPath chat. " +
              "Return ONLY JSON via the tool call. Be conservative: only set " +
              "is_visual=true when concrete photos of a real-world subject would " +
              "genuinely help (places, landmarks, campuses, animals, instruments, " +
              "physical phenomena, scientific objects). Skip vague advice / writing / " +
              "essay / strategy questions. Only set suggest_whiteboard=true when an " +
              "interactive visual workspace would clearly help (math problem solving, " +
              "physics simulations, diagrams, geometry, chemistry structures, " +
              "step-by-step worked problems). topic_en must be 1-4 English words " +
              "naming the visual subject (lowercase, no punctuation).",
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
                      "1-4 English words naming the visual subject. Empty string if not visual.",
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
      }),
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
    // Forward the caller's auth so it travels through the same boundary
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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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

    const result: EnrichResult = { images: [], whiteboard: null };

    // Run image fetch only when the classifier flags the topic as visual
    if (cls.is_visual && cls.topic_en) {
      result.images = await fetchImagesForTopic(cls.topic_en, req);
    }

    // Whiteboard handoff — uses the same English topic as the board title seed
    if (cls.suggest_whiteboard) {
      const seed = cls.topic_en && cls.topic_en.length >= 2 ? cls.topic_en : "Yangi mavzu";
      result.whiteboard = { topic: seed };
    }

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
