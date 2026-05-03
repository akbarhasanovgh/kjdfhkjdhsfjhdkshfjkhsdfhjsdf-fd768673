import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// In-memory rate limiter: 1 request per 10 seconds per user
const rateLimitMap = new Map<string, number>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const lastRequest = rateLimitMap.get(userId);
  if (lastRequest && now - lastRequest < 10_000) return false;
  rateLimitMap.set(userId, now);
  if (rateLimitMap.size > 1000) {
    for (const [key, time] of rateLimitMap) {
      if (now - time > 60_000) rateLimitMap.delete(key);
    }
  }
  return true;
}

const ENHANCED_INSTRUCTIONS = `
VISUAL AIDS: When explaining visual/scientific concepts, include image markers: [VISUAL:search_term] on its own line where a diagram would help. Use 1-3 per response for visual topics.

YOUTUBE VIDEOS: When a video would help understanding, include: [YOUTUBE:search query] on its own line. Use 1 per response.

FOLLOW-UP SUGGESTIONS: At the END of every response, ALWAYS include exactly 3 follow-up suggestions:
[FOLLOWUP:suggestion text]
[FOLLOWUP:another suggestion]
[FOLLOWUP:third suggestion]

QUIZ: After your main explanation and before follow-ups, include ONE quiz:
[QUIZ]
Question text?
[A] First option
[B] Second option
[C] Third option
[D] Fourth option
[ANSWER:X]
[EXPLAIN:Brief explanation]
[/QUIZ]`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace("Bearer ", "");
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } }
    });
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const user = { id: claimsData.claims.sub as string };

    // Rate limit: 1 request per 10 seconds
    if (!checkRateLimit(user.id)) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait 10 seconds." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: canUse } = await supabase.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (!canUse) {
      return new Response(JSON.stringify({ error: "AI so'rovlar limiti tugadi. Obunangizni yangilang." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { query, mode } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompts: Record<string, string> = {
      search: `You are a research assistant for students. When the user asks a question:
1. Provide a comprehensive, well-structured answer with clear sections
2. Include relevant facts, definitions, and explanations
3. Add "📚 Sources" section at the end with plausible academic/educational sources
4. Use markdown formatting with headers, bullet points, and bold for key terms
5. For mathematical formulas, ALWAYS use LaTeX: \\(...\\) for inline, \\[...\\] for display. NEVER use $ or $$.
6. Always explain WHY something is true, not just WHAT
7. Include real-world examples and practical applications
8. LANGUAGE RULE: Answer in English by default. Only Uzbek if user writes in Uzbek.
${ENHANCED_INSTRUCTIONS}`,

      deep: `You are an expert academic researcher helping a student deeply understand a topic. Provide:
1. A thorough multi-paragraph explanation with step-by-step breakdown
2. Historical context and background
3. Key theories and frameworks
4. Real-world applications and examples
5. Common misconceptions
6. "🔗 Related Topics" section for further exploration
7. "📚 References" section with academic sources
Use rich markdown. For math: \\(...\\) inline, \\[...\\] display. NEVER use $.
LANGUAGE RULE: English default, Uzbek only if user writes in Uzbek.
${ENHANCED_INSTRUCTIONS}`,

      quick: `You are a concise learning assistant. Provide a brief, clear answer in 2-3 paragraphs max. 
Use bullet points for key facts. Bold important terms. Include 1-2 source references.
For math: \\(...\\) inline, \\[...\\] display. NEVER use $.
Include at least one real-world example.
LANGUAGE RULE: English default, Uzbek only if user writes in Uzbek.
${ENHANCED_INSTRUCTIONS}`,
    };

    const systemPrompt = systemPrompts[mode] || systemPrompts.search;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: query },
        ],
        stream: true,
        max_completion_tokens: 2048,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-search error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
