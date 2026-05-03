// generate-meme — AI-generates a short meme caption + glosses targeting
// SAT/IELTS vocabulary, in a chosen theme. Returns plain JSON the admin
// can review before publishing.

import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { callAIGateway } from "../_shared/aiGateway.ts";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const THEMES_PROMPT: Record<string, string> = {
  test_strategies: "exam test-taking strategies (SAT or IELTS) — clever tips, time management, common traps",
  philosophy: "philosophy — Stoicism, existentialism, ethics, free will, meaning",
  history: "world history — empires, revolutions, key figures, turning points",
  uzbek_history: "Uzbekistan history — Timur, Ulugbek, Silk Road, Samarkand, Bukhara, independence",
  life: "everyday student life and self-improvement",
  science: "interesting science — physics, biology, chemistry, space, math",
  motivation: "motivation, discipline, study habits, growth mindset",
  sat_vocab: "general life situation that naturally uses SAT-level vocabulary",
  ielts_vocab: "general life situation that naturally uses IELTS Band 7+ vocabulary",
};

interface Body {
  theme?: string;
  level?: "easy" | "medium" | "hard";
  count?: number; // how many memes to generate
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    // Auth: must be admin
    const auth = req.headers.get("Authorization") ?? "";
    const token = auth.replace("Bearer ", "");
    if (!token) return new Response("Unauthorized", { status: 401, headers: corsHeaders });

    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: auth } },
    });
    const { data: userData } = await userClient.auth.getUser(token);
    if (!userData?.user) return new Response("Unauthorized", { status: 401, headers: corsHeaders });

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) return new Response("Forbidden", { status: 403, headers: corsHeaders });

    const body = (await req.json().catch(() => ({}))) as Body;
    const theme = body.theme && THEMES_PROMPT[body.theme] ? body.theme : "life";
    const level = body.level ?? "medium";
    const count = Math.min(Math.max(body.count ?? 3, 1), 5);

    const sys = `You generate short, smart, funny "learning memes" for a vocabulary app for Uzbek students preparing for SAT/IELTS.
Output ONLY a JSON object: {"memes":[{title, caption, explanation, glosses:[{word, definition_en, translation_uz, ipa, example}]}]}.
- "caption": 1-3 short lines, like a meme top-text. Witty, observational, in plain English. MUST naturally include 2-4 advanced English vocabulary words (level: ${level}).
- "title": 2-5 word headline.
- "explanation": ONE sentence in Uzbek explaining the joke or insight (no markdown).
- "glosses": include EVERY advanced word in the caption. translation_uz must be Uzbek. ipa example: /\u02c8s\u028cm.\u02d0bri/.
- example: a NEW short sentence with the word.
No markdown anywhere. No code blocks. Pure JSON only.`;

    const user = `Theme: ${THEMES_PROMPT[theme]}.\nGenerate ${count} memes.`;

    const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: sys },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!r.ok) {
      const txt = await r.text();
      return new Response(JSON.stringify({ error: `AI gateway ${r.status}: ${txt}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const json = await r.json();
    const content = json?.choices?.[0]?.message?.content ?? "{}";
    let parsed: { memes?: unknown } = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { memes: [] };
    }

    return new Response(
      JSON.stringify({ ok: true, theme, level, ...parsed }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
