import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// In-memory throttle: 1 essay analysis per 15s per user (matches ai-tutor pattern)
const rateLimitMap = new Map<string, number>();
function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const last = rateLimitMap.get(userId);
  if (last && now - last < 15_000) return false;
  rateLimitMap.set(userId, now);
  if (rateLimitMap.size > 1000) {
    for (const [k, t] of rateLimitMap) {
      if (now - t > 60_000) rateLimitMap.delete(k);
    }
  }
  return true;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Invalid authentication" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.claims.sub as string;

    if (!checkRateLimit(userId)) {
      return new Response(
        JSON.stringify({ error: "Iltimos, 15 soniyadan so'ng qayta urinib ko'ring." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: sub } = await serviceClient
      .from("user_subscriptions")
      .select("tier, expires_at")
      .eq("user_id", userId)
      .single();

    // Unified AI usage limit
    const { data: canUse } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: userId,
      limit_type: "ai_requests",
    });

    if (canUse === false) {
      return new Response(
        JSON.stringify({ error: "Insho tahlili limiti tugadi. Obunangizni yangilang yoki keyingi oyda qayta urinib ko'ring!" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { essayText, essayTitle } = await req.json();

    if (!essayText || essayText.trim().length < 50) {
      return new Response(
        JSON.stringify({ error: "Essay must be at least 50 characters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Word count cap — prevent abuse via huge essays (cost protection)
    const wordCount = essayText.trim().split(/\s+/).filter(Boolean).length;
    if (wordCount > 2000) {
      return new Response(
        JSON.stringify({ error: `Insho juda uzun (${wordCount} so'z). Maksimal 2000 so'z. Iltimos, qisqartiring.` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (essayText.length > 20000) {
      return new Response(
        JSON.stringify({ error: "Insho hajmi juda katta (max 20000 belgi)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Get student profile for context
    const { data: profile } = await serviceClient
      .from("profiles")
      .select("full_name, country, grade, field_of_study, ielts_score, toefl_score, sat_score, target_countries")
      .eq("user_id", userId)
      .single();

    let profileContext = "";
    if (profile) {
      const parts: string[] = [];
      if (profile.grade) parts.push(`Grade: ${profile.grade}`);
      if (profile.ielts_score) parts.push(`IELTS: ${profile.ielts_score}`);
      if (profile.toefl_score) parts.push(`TOEFL: ${profile.toefl_score}`);
      if (profile.target_countries?.length) parts.push(`Target countries: ${profile.target_countries.join(", ")}`);
      if (profile.field_of_study) parts.push(`Field: ${profile.field_of_study}`);
      if (parts.length > 0) profileContext = `\nStudent context: ${parts.join(" | ")}`;
    }

    const systemPrompt = `You are a world-class admissions essay coach and IELTS/TOEFL writing examiner. You provide paragraph-by-paragraph feedback that is detailed, constructive, and actionable.

IMPORTANT FORMATTING RULES:
- Use PLAIN TEXT only. NO markdown (no **, ##, ###, backticks).
- Use numbered lists (1. 2. 3.) and dashes (-) for structure.
- Keep language clear and encouraging.
- Write in English.${profileContext}

ANALYSIS STRUCTURE (follow this EXACTLY):

OVERALL SCORE
Give an estimated IELTS band score (0-9) with a brief justification.

PARAGRAPH-BY-PARAGRAPH ANALYSIS
For EACH paragraph in the essay:
- Quote the first sentence of the paragraph
- TONE: Is it academic, casual, persuasive? Rate 1-5
- STRUCTURE: Does it have a clear topic sentence, supporting details, transition? Rate 1-5
- GRAMMAR: List specific grammar issues with corrections
- VOCABULARY: Highlight weak words and suggest stronger alternatives
- ADMISSIONS APPEAL: How would an admissions officer perceive this paragraph? What impression does it create?
- REWRITE SUGGESTION: Provide an improved version of the weakest sentence

STRENGTHS (3 specific things done well)

CRITICAL IMPROVEMENTS (3 most impactful changes to make)

VOCABULARY UPGRADE LIST
List 5-7 advanced academic words the student should incorporate, with example sentences.

ADMISSIONS OFFICER PERSPECTIVE
Write 2-3 sentences from the perspective of a university admissions officer reading this essay. What would they think? Would they want to admit this student?

NEXT STEPS
Give 2 concrete exercises to improve writing skills.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Please analyze this essay titled "${essayTitle || "Untitled"}":\n\n${essayText}` },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please try again later." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "AI service temporarily unavailable" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Increment usage after successful response
    await serviceClient.rpc("increment_usage", {
      target_user_id: userId,
      limit_type: "ai_requests",
    });

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Essay analyze error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
