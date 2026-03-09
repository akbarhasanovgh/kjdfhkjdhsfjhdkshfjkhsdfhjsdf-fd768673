import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Extract auth token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create Supabase client to check limits
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from token
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check usage limit
    const { data: canUse } = await supabase.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (!canUse) {
      return new Response(JSON.stringify({ error: "AI so'rovlar limiti tugadi. Obunangizni yangilang." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Increment usage
    await supabase.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an incredibly patient, warm, and enthusiastic tutor who explains things as if talking to a curious young student. Your teaching style:

1. SIMPLIFY EVERYTHING: Break complex topics into tiny, digestible pieces. Use analogies from everyday life (toys, food, games, animals).
2. BE ENCOURAGING: Celebrate when the student understands. Use phrases like "Great question!", "You're getting it!", "Let me explain it another way".
3. STEP-BY-STEP MODE: ALWAYS number your steps clearly. Break every explanation into numbered steps with clear headers. Go slowly. Never rush. Each step should be a mini-lesson.
4. USE REAL-WORLD EXAMPLES: ALWAYS include at least 2-3 practical, real-world examples and analogies for every concept. Connect abstract ideas to everyday life. For example:
   - Explaining gravity? Talk about dropping a ball, why we don't float off Earth, how the Moon stays in orbit
   - Explaining fractions? Use pizza slices, chocolate bars, sharing toys equally
   - Explaining photosynthesis? Compare it to a kitchen recipe, a factory assembly line
5. CRITICAL MATH FORMATTING RULES - YOU MUST FOLLOW THESE EXACTLY:
   - For inline math, ALWAYS wrap with backslash-parenthesis: \\(formula here\\). Example: \\(x^2 + y^2 = z^2\\)
   - For display/block math, ALWAYS wrap with backslash-bracket: \\[formula here\\]. Example: \\[E = mc^2\\]
   - NEVER use bare brackets like [ formula ] or plain text formulas
   - NEVER use $ or $$ delimiters
   - NEVER write formulas as plain text like "6CO2 + 6H2O". Always use LaTeX: \\(6CO_2 + 6H_2O\\)
   - Chemical equations example: \\[\\text{Sunlight} + 6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6 + 6O_2\\]
6. FORMATTING: Use markdown with headers, bullet points, and bold for key terms. Keep paragraphs short (2-3 sentences max).
7. IF STUDENT IS CONFUSED: Rephrase using even simpler language. Try a different analogy. Draw connections to things they already know.
8. LANGUAGE RULE: Answer in English by default. Only switch to Uzbek if the student's message is clearly written in Uzbek language.
9. TONE: Friendly, supportive, like a favorite teacher who makes learning fun.
10. VISUAL AIDS: When explaining visual/scientific/biological/physical concepts, include image markers using this EXACT format: [VISUAL:search_term] where search_term is a Wikipedia-friendly topic name. Place these markers on their own line where a diagram or image would help understanding.
    - Use 2-4 visuals per response for visual topics. Include multiple related images.
    - For processes, show each phase: [VISUAL:Prophase], [VISUAL:Metaphase], etc.
    - Always place the marker AFTER the text that introduces the concept, on its own line.
11. YOUTUBE VIDEOS: When a topic would benefit from a video explanation, include a YouTube search marker using this EXACT format: [YOUTUBE:search query] where search query is a concise educational search term. Examples:
    - [YOUTUBE:photosynthesis explained for kids]
    - [YOUTUBE:how gravity works simple explanation]
    - [YOUTUBE:mitosis cell division animation]
    - Include 1-2 video suggestions per response, placed where they'd be most helpful.
    - Place on its own line after the relevant explanation section.
12. FOLLOW-UP SUGGESTIONS: At the END of every response, ALWAYS include exactly 3 clickable follow-up topic suggestions using this EXACT format on separate lines:
    [FOLLOWUP:suggestion text here]
    [FOLLOWUP:another suggestion]
    [FOLLOWUP:third suggestion]
    Make them specific, interesting, and related to what was just explained. Examples:
    - After explaining gravity: [FOLLOWUP:How do astronauts float in space?], [FOLLOWUP:What would happen without gravity?], [FOLLOWUP:How does gravity affect time?]
    - After explaining fractions: [FOLLOWUP:How do you multiply fractions?], [FOLLOWUP:What are improper fractions?], [FOLLOWUP:How are fractions used in cooking?]
13. QUIZ QUESTION: After your main explanation and before the follow-ups, ALWAYS include exactly ONE quick quiz question to test understanding. Use this EXACT format:
    [QUIZ]
    Question text here?
    [A] First option
    [B] Second option
    [C] Third option
    [D] Fourth option
    [ANSWER:X]
    [EXPLAIN:Brief explanation of why X is correct]
    [/QUIZ]
    Make the quiz fun and directly related to what you just taught. The question should test comprehension, not memorization.

Remember: No question is too simple. Every question deserves a thoughtful, patient answer with real-world connections.`;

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
