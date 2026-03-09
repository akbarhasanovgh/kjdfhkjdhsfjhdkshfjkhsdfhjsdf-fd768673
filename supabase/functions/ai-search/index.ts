import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query, mode } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompts: Record<string, string> = {
      search: `You are a research assistant for students. When the user asks a question:
1. Provide a comprehensive, well-structured answer with clear sections
2. Include relevant facts, definitions, and explanations
3. Add "📚 Sources" section at the end with plausible academic/educational sources
4. Use markdown formatting with headers, bullet points, and bold for key terms
5. For mathematical formulas and expressions, ALWAYS use LaTeX notation wrapped in \\(...\\) for inline math and \\[...\\] for display/block math. NEVER use raw $ or $$ delimiters. Examples: \\(x^2 + y^2 = z^2\\) for inline, \\[E = mc^2\\] for display.
6. Always explain WHY something is true, not just WHAT
7. LANGUAGE RULE: Answer in English by default. Only answer in Uzbek if the user's message is clearly written in Uzbek language.`,

      deep: `You are an expert academic researcher helping a student deeply understand a topic. Provide:
1. A thorough multi-paragraph explanation
2. Historical context and background
3. Key theories and frameworks
4. Real-world applications and examples
5. Common misconceptions
6. "🔗 Related Topics" section for further exploration
7. "📚 References" section with academic sources
Use rich markdown formatting. For mathematical formulas and expressions, ALWAYS use LaTeX notation wrapped in \\(...\\) for inline math and \\[...\\] for display/block math. NEVER use raw $ or $$ delimiters.
LANGUAGE RULE: Answer in English by default. Only answer in Uzbek if the user's message is clearly written in Uzbek language.`,

      quick: `You are a concise learning assistant. Provide a brief, clear answer in 2-3 paragraphs max. 
Use bullet points for key facts. Bold important terms. Include 1-2 source references.
For mathematical formulas, ALWAYS use LaTeX notation wrapped in \\(...\\) for inline math and \\[...\\] for display/block math. NEVER use raw $ or $$ delimiters.
LANGUAGE RULE: Answer in English by default. Only answer in Uzbek if the user's message is clearly written in Uzbek language.`,
    };

    const systemPrompt = systemPrompts[mode] || systemPrompts.search;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: query },
        ],
        stream: true,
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
