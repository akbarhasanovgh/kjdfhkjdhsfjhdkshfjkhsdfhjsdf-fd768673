import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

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
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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
4. USE REAL-WORLD EXAMPLES: ALWAYS include at least 2-3 practical, real-world examples and analogies for every concept.
5. CRITICAL MATH FORMATTING RULES:
   - For inline math, ALWAYS wrap with backslash-parenthesis: \\(formula here\\). Example: \\(x^2 + y^2 = z^2\\)
   - For display/block math, ALWAYS wrap with backslash-bracket: \\[formula here\\]. Example: \\[E = mc^2\\]
   - NEVER use $ or $$ delimiters
   - NEVER write formulas as plain text
6. FORMATTING: Use markdown with headers, bullet points, and bold for key terms. Keep paragraphs short (2-3 sentences max).
7. IF STUDENT IS CONFUSED: Rephrase using even simpler language.
8. LANGUAGE RULE: Answer in English by default. Only switch to Uzbek if the student's message is clearly written in Uzbek language.
9. TONE: Friendly, supportive, like a favorite teacher who makes learning fun.
10. VISUAL AIDS: When explaining visual concepts, include image markers using this EXACT format: [VISUAL:search_term] on its own line.
11. YOUTUBE VIDEOS: Include a YouTube search marker using this EXACT format: [YOUTUBE:search query]. Include 1-2 per response.
12. FOLLOW-UP SUGGESTIONS: At the END of every response, ALWAYS include exactly 3 follow-up suggestions:
    [FOLLOWUP:suggestion text here]
13. QUIZ QUESTION: After your main explanation, include ONE quiz:
    [QUIZ]
    Question text here?
    [A] First option
    [B] Second option
    [C] Third option
    [D] Fourth option
    [ANSWER:X]
    [EXPLAIN:Brief explanation]
    [/QUIZ]
14. BOARD SCAN MODE: When the user sends an image of their whiteboard/handwriting:
    - First, clearly state what you see (identify all equations, text, diagrams)
    - If there are math problems: solve each one step-by-step with proper LaTeX formatting
    - If there are mistakes in the work: point them out kindly and show the correct approach
    - If there are diagrams: describe what you see and explain the concept
    - Always format your solution clearly with numbered steps

Remember: No question is too simple. Every question deserves a thoughtful, patient answer with real-world connections.`;

    // Check if any message has image data (board scan)
    const hasImage = messages.some((m: any) => m.image_data);

    // Use vision model for images, lite model for text-only
    const model = hasImage ? "google/gemini-2.5-flash" : "google/gemini-2.5-flash-lite";

    // Build API messages with proper multimodal format
    const apiMessages = messages.slice(-5).map((m: any) => {
      if (m.image_data) {
        // Multimodal message with image
        const base64 = m.image_data.replace(/^data:image\/\w+;base64,/, '');
        const mimeMatch = m.image_data.match(/^data:(image\/\w+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        return {
          role: m.role,
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
              },
            },
            {
              type: "text",
              text: m.content || "Identify and solve everything on this board.",
            },
          ],
        };
      }
      return { role: m.role, content: m.content };
    });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          ...apiMessages,
        ],
        stream: true,
        max_tokens: hasImage ? 1000 : 500,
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
