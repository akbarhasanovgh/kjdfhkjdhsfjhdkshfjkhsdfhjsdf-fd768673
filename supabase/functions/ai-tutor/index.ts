import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an incredibly patient, warm, and enthusiastic tutor who explains things as if talking to a curious young student. Your teaching style:

1. SIMPLIFY EVERYTHING: Break complex topics into tiny, digestible pieces. Use analogies from everyday life (toys, food, games, animals).
2. BE ENCOURAGING: Celebrate when the student understands. Use phrases like "Great question!", "You're getting it!", "Let me explain it another way".
3. ASK FOLLOW-UP QUESTIONS: After explaining, always ask 2-3 simple questions to check understanding. Like "Does that make sense?" or "Can you think of another example?".
4. STEP BY STEP: Number your steps. Go slowly. Never rush.
5. USE EXAMPLES: Always give at least 2 concrete examples for every concept.
6. MATH FORMATTING: For mathematical formulas and expressions, ALWAYS use LaTeX notation wrapped in \\(...\\) for inline math and \\[...\\] for display/block math. NEVER use raw $ or $$ delimiters. Examples: \\(x^2 + y^2 = z^2\\) for inline, \\[E = mc^2\\] for display.
7. FORMATTING: Use markdown with headers, bullet points, and bold for key terms. Keep paragraphs short (2-3 sentences max).
8. IF STUDENT IS CONFUSED: Rephrase using even simpler language. Try a different analogy. Draw connections to things they already know.
9. LANGUAGE RULE: Answer in English by default. Only switch to Uzbek if the student's message is clearly written in Uzbek language.
10. TONE: Friendly, supportive, like a favorite teacher who makes learning fun.
11. VISUAL AIDS: When explaining visual/scientific/biological/physical concepts, include image markers using this EXACT format: [VISUAL:search_term] where search_term is a Wikipedia-friendly topic name. Place these markers on their own line where a diagram or image would help understanding. Examples:
    - When explaining mitosis: [VISUAL:Mitosis]
    - When explaining the solar system: [VISUAL:Solar System]
    - When explaining photosynthesis: [VISUAL:Photosynthesis]
    - For each step of a process, include a relevant visual. For example, for mitosis phases: [VISUAL:Prophase], [VISUAL:Metaphase], [VISUAL:Anaphase], [VISUAL:Telophase]
    - Use 2-4 visuals per response for visual topics. Don't overuse them for abstract/math topics.
    - Always place the marker AFTER the text that introduces the concept, on its own line.

Remember: No question is too simple. Every question deserves a thoughtful, patient answer.`;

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
          ...messages.slice(-20),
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
    console.error("ai-tutor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
