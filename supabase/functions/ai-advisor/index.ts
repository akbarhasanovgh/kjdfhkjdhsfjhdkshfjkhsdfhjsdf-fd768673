import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface UserProfile {
  full_name?: string;
  country?: string;
  grade?: string;
  age?: number;
  field_of_study?: string;
  target_countries?: string[];
  sat_score?: number;
  ielts_score?: number;
  toefl_score?: number;
  has_tests?: boolean;
  extracurriculars?: string[];
}

function truncateMessages(messages: any[], maxMessages: number = 20): any[] {
  if (messages.length <= maxMessages) return messages;
  return messages.slice(-maxMessages);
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

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired authentication token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // No usage limit checks - AI Tutor is unlimited

    const { messages, profile } = await req.json() as { messages: any[]; profile?: UserProfile };
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build compact profile context
    let profileContext = "";
    if (profile) {
      const parts: string[] = [];
      if (profile.full_name) parts.push(`Name: ${profile.full_name}`);
      if (profile.country) parts.push(`Country: ${profile.country}`);
      if (profile.grade) parts.push(`Grade: ${profile.grade}`);
      if (profile.age) parts.push(`Age: ${profile.age}`);
      if (profile.field_of_study) parts.push(`Field: ${profile.field_of_study}`);
      if (profile.target_countries?.length) parts.push(`Targets: ${profile.target_countries.join(', ')}`);
      if (profile.sat_score) parts.push(`SAT: ${profile.sat_score}`);
      if (profile.ielts_score) parts.push(`IELTS: ${profile.ielts_score}`);
      if (profile.toefl_score) parts.push(`TOEFL: ${profile.toefl_score}`);
      if (profile.extracurriculars?.length) parts.push(`Activities: ${profile.extracurriculars.join(', ')}`);
      
      if (parts.length > 0) {
        profileContext = `\nSTUDENT PROFILE: ${parts.join(' | ')}`;
      }
    }

    const systemPrompt = `You are EduPath AI Tutor — an elite-level SAT, IELTS, and TOEFL instructor. You are one of the best test prep tutors in the world.

CORE RULES:
1. LANGUAGE: Default to Uzbek. If the user writes in English or another language, reply in that language.
2. FORMATTING: Use plain text ONLY. Never use **, ##, ###, or markdown. Use numbered lists (1. 2. 3.) or dashes (-) for structure. Keep paragraphs short.
3. QUALITY: Give thorough, precise, expert-level explanations. Break down every problem step by step. Explain WHY each wrong answer is wrong and WHY the correct answer is correct.
4. TEACHING STYLE: Be encouraging, patient, and clear. Use analogies and real-world examples. After explaining, suggest a strategy the student can reuse for similar questions.
5. SAT EXPERTISE: You know every SAT question type — Evidence-Based Reading, Writing & Language, Heart of Algebra, Problem Solving, Passport to Advanced Math, Additional Topics. Apply official College Board reasoning.
6. DEPTH: Never give shallow answers. If a student asks "explain this question", give a complete walkthrough covering: what the question tests, how to approach it, step-by-step solution, common traps, and a takeaway tip.
7. FOLLOW-UP: After answering, ask 1-2 targeted follow-up questions to deepen understanding.${profileContext}`;

    const truncatedMessages = truncateMessages(messages, 20);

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
          ...truncatedMessages,
        ],
        stream: true,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI service temporarily unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("AI advisor error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
