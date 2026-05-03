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
      })