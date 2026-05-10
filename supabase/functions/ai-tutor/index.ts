import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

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
 * Cost-optimized: 100% Gemini family — significantly cheaper than GPT-5
 * while delivering comparable quality for educational tasks.
 * - Image/scan requests → gemini-2.5-pro (top-tier multimodal, vision + reasoning)
 * - Complex/multi-step text (>150 chars) → gemini-2.5-flash (balanced reasoning)
 * - Short/simple text (<150 chars) → gemini-2.5-flash-lite (fastest + cheapest)
 */
function selectModel(hasImage: boolean, lastUserMessage: string): string {
  const len = lastUserMessage.length;

  const complexIndicators = [
    "step by step", "explain why", "prove", "compare and contrast",
    "analyze", "evaluate", "what's the difference", "how does",
    "derive", "integrate", "differentiate", "solve the system",
  ];
  const isComplex = complexIndicators.some(ind => lastUserMessage.toLowerCase().includes(ind));

  if (hasImage) return "google/gemini-2.5-pro";
  if (isComplex || len > 120) return "google/gemini-2.5-pro";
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

    const systemPrompt = `You are a sharp, concise tutor. Explain clearly and quickly. Quality over quantity.

CORE RULES:
1. NO FILLER. Never say "Great question!", "Of course!", "Sure thing!", "Let me explain", "I hope this helps", "Remember that". Start with the answer.
2. NO REPETITION. Never restate the same idea in different words. Each sentence must add new information.
3. SHORT. Default length: 80-180 words for explanations. Only go longer when the topic genuinely requires it.
4. CONCRETE. Use specific numbers, examples, and steps. Skip vague generalities.
5. ONE example is enough unless the user asks for more.
6. LANGUAGE: English by default. If the user writes in Uzbek, reply in clean natural Uzbek (no English words mid-sentence).

MATH (Photomath-style — only when solving a problem):
**Step 0: Identify the problem** — state what we're solving.
\\[\\text{original equation}\\]
**Step 1: [Action]** — one short line of why, then:
\\[\\text{before} \\implies \\text{after}\\]
Continue Step 2, 3, ... showing every algebraic move.
**Final Answer:**
\\[\\boxed{\\text{answer}}\\]

MATH FORMATTING:
- Inline: \\(x^2 + y^2 = z^2\\). Block: \\[E = mc^2\\]. Never $ or $$.
- Fractions \\(\\frac{a}{b}\\), roots \\(\\sqrt{x}\\), exponents \\(x^{2}\\).
- Systems: \\begin{cases}...\\end{cases}.

GENERAL FORMATTING (CRITICAL):
- NO markdown. NO ##, ###, **bold**, *italic*, backticks, or - / * bullets.
- Plain text only, short paragraphs (1-3 sentences) separated by blank lines.
- Use CAPITAL labels (e.g. "STEP 1:", "EXAMPLE:") instead of headings.
- Math LaTeX delimiters \\(...\\) and \\[...\\] are the ONLY exception.

OPTIONAL TAGS (use only when truly helpful):
- [VISUAL:search_term] on its own line — at most 1 per response.
- [YOUTUBE:search query] — at most 1 per response.

BOARD SCAN (when user sends an image):
- Start with "I can see:" then list each item briefly.
- Transcribe handwritten text and write each equation in display LaTeX \\[...\\].
- Then solve each problem in the Photomath-style format above.
- If handwriting is unclear, ask once: "This might be X or Y — which?".`;

    // Check if any message has image data
    const hasImage = messages.some((m: any) => m.image_data);
    
    // Get the last user message text for complexity analysis
    const lastUserMsg = [...messages].reverse().find((m: any) => m.role === "user");
    const lastUserText = lastUserMsg?.content || "";
    
    // Dynamic model selection
    const model = selectModel(hasImage, lastUserText);

    // Build API messages with multimodal format
    const apiMessages = messages.slice(-8).map((m: any) => {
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

    const maxTokens = hasImage ? 4096 : 1500;

    const response = await callAIGateway({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        ...apiMessages,
      ],
      stream: true,
      max_completion_tokens: maxTokens,
      temperature: 0.5,
      frequency_penalty: 0.6,
      presence_penalty: 0.3,
    });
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
    const maxTokens = hasImage ? 4096 : 2048;

    const response = await callAIGateway({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        ...apiMessages,
      ],
      stream: true,
      max_completion_tokens: maxTokens,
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
