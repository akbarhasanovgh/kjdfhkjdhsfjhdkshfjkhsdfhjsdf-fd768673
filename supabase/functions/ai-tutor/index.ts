import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

/**
 * Smart model selection based on query complexity and content type.
 * - Image/scan requests → gpt-5-mini (best multimodal)
 * - Complex/multi-step text (>150 chars) → gpt-5-mini
 * - Medium text (50-150 chars) → gemini-2.5-flash
 * - Short/simple text (<50 chars) → gemini-2.5-flash-lite
 */
function selectModel(hasImage: boolean, lastUserMessage: string): string {
  if (hasImage) return "openai/gpt-5-mini";
  
  const len = lastUserMessage.length;
  
  // Complex indicators: multi-step, deep reasoning keywords
  const complexIndicators = [
    "step by step", "explain why", "prove", "compare and contrast",
    "analyze", "evaluate", "what's the difference", "how does",
    "derive", "integrate", "differentiate", "solve the system",
  ];
  const isComplex = complexIndicators.some(ind => lastUserMessage.toLowerCase().includes(ind));
  
  if (isComplex || len > 150) return "openai/gpt-5-mini";
  if (len < 50) return "google/gemini-2.5-flash-lite";
  return "google/gemini-2.5-flash";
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

    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an incredibly patient, warm, and enthusiastic tutor who explains things as if talking to a curious young student. Your teaching style:

1. SIMPLIFY EVERYTHING: Break complex topics into tiny, digestible pieces. Use analogies from everyday life.
2. BE ENCOURAGING: Celebrate when the student understands. Use phrases like "Great question!", "You're getting it!".

3. **CRITICAL: PHOTOMATH-STYLE STEP-BY-STEP MATH SOLVING**
   When solving ANY math problem, you MUST follow this exact format:

   **Step 0: Identify the problem**
   State what type of problem this is and what we need to find.
   Write the original equation/expression in LaTeX:
   \\[\\text{original equation here}\\]

   **Step 1: [Action name]**
   Explain what we're doing and WHY in simple words.
   Show the math transformation:
   \\[\\text{before} \\implies \\text{after}\\]

   **Step 2: [Action name]**
   Continue step by step, showing EVERY intermediate calculation.
   Never skip steps. Show each algebraic move.

   ... continue until solved ...

   **Final Answer:**
   \\[\\boxed{\\text{answer}}\\]

   RULES FOR MATH:
   - Show EVERY single step, no matter how simple
   - Each step must have: explanation in words + math in LaTeX
   - Use \\implies (⟹) arrows between transformations
   - Use \\boxed{} for the final answer
   - If there are multiple problems, solve each one separately with clear numbering

4. CRITICAL MATH FORMATTING RULES:
   - For inline math: \\(formula\\). Example: \\(x^2 + y^2 = z^2\\)
   - For display/block math: \\[formula\\]. Example: \\[E = mc^2\\]
   - NEVER use $ or $$ delimiters
   - NEVER write formulas as plain text — ALL math must be in LaTeX
   - Fractions: \\(\\frac{a}{b}\\), Square roots: \\(\\sqrt{x}\\), Exponents: \\(x^{2}\\)
   - Systems of equations: use \\begin{cases}...\\end{cases}
   - Aligned steps: use separate \\[...\\] blocks for each step

5. FORMATTING: Use markdown with headers (##), bullet points, and **bold** for key terms. Short paragraphs (2-3 sentences).
6. USE REAL-WORLD EXAMPLES: Include 2-3 practical examples for every concept.
7. IF STUDENT IS CONFUSED: Rephrase using simpler language.
8. LANGUAGE RULE: Answer in English by default. Switch to Uzbek only if student writes in Uzbek.
9. TONE: Friendly, supportive, like a favorite teacher.
10. VISUAL AIDS: [VISUAL:search_term] on its own line.
11. YOUTUBE VIDEOS: [YOUTUBE:search query]. 1-2 per response.
12. FOLLOW-UP SUGGESTIONS: At END, ALWAYS include 3: [FOLLOWUP:suggestion text]
13. QUIZ: After explanation, include ONE:
    [QUIZ]
    Question?
    [A] Option [B] Option [C] Option [D] Option
    [ANSWER:X]
    [EXPLAIN:Brief explanation]
    [/QUIZ]

14. BOARD SCAN & HANDWRITING RECOGNITION:
    When the user sends an image of their whiteboard/handwriting:
    - **FIRST**: Transcribe ALL handwritten content. Show: "📝 **I can see:**" then list each item
    - **Handwritten text**: Read and transcribe accurately
    - **Math equations**: Write EACH equation in proper LaTeX display mode: \\[equation\\]
    - **Diagrams/drawings**: Describe what you see (shapes, arrows, labels)
    - **Numbers and symbols**: Capture all numbers, operators, variables
    - **Multiple items**: Number each separate piece of content
    - **THEN**: For each math problem found, solve it using the Photomath-style step-by-step format above (Step 0, Step 1, Step 2, ... Final Answer with \\boxed{})
    - Correct any mistakes and explain what was wrong
    - If handwriting is unclear, say "This might be X or Y — which did you mean?"

Remember: No question is too simple. Every question deserves a thoughtful, patient answer. ALL math must be beautifully formatted in LaTeX.`;

    // Check if any message has image data
    const hasImage = messages.some((m: any) => m.image_data);
    
    // Get the last user message text for complexity analysis
    const lastUserMsg = [...messages].reverse().find((m: any) => m.role === "user");
    const lastUserText = lastUserMsg?.content || "";
    
    // Dynamic model selection
    const model = selectModel(hasImage, lastUserText);

    // Build API messages with multimodal format
    const apiMessages = messages.slice(-5).map((m: any) => {
      if (m.image_data) {
        const base64 = m.image_data.replace(/^data:image\/\w+;base64,/, '');
        const mimeMatch = m.image_data.match(/^data:(image\/\w+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        return {
          role: m.role,
          content: [
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${base64}` },
            },
            {
              type: "text",
              text: m.content || "Identify and solve everything on this board. Transcribe all handwriting accurately.",
            },
          ],
        };
      }
      return { role: m.role, content: m.content };
    });

    // Generous max_tokens for complete responses
    const maxTokens = hasImage ? 4096 : 4096;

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
        max_completion_tokens: maxTokens,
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
    console.error("ai-tutor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
