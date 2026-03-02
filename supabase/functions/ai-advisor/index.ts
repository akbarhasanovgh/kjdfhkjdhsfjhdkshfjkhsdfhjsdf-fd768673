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

// Truncate conversation to last N messages to save tokens
function truncateMessages(messages: any[], maxMessages: number = 10): any[] {
  if (messages.length <= maxMessages) return messages;
  // Always keep last N messages for context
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

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: canProceed, error: limitError } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (limitError) {
      return new Response(
        JSON.stringify({ error: "Failed to check usage limits" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!canProceed) {
      return new Response(
        JSON.stringify({ error: "Monthly AI request limit reached. Please upgrade your subscription for more requests." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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

    // Increment usage
    await serviceClient.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    // Build compact profile context
    let profileContext = "";
    if (profile) {
      const parts: string[] = [];
      if (profile.full_name) parts.push(`Ism: ${profile.full_name}`);
      if (profile.country) parts.push(`Mamlakat: ${profile.country}`);
      if (profile.grade) parts.push(`Sinf: ${profile.grade}`);
      if (profile.age) parts.push(`Yosh: ${profile.age}`);
      if (profile.field_of_study) parts.push(`Soha: ${profile.field_of_study}`);
      if (profile.target_countries?.length) parts.push(`Maqsad: ${profile.target_countries.join(', ')}`);
      if (profile.sat_score) parts.push(`SAT: ${profile.sat_score}`);
      if (profile.ielts_score) parts.push(`IELTS: ${profile.ielts_score}`);
      if (profile.toefl_score) parts.push(`TOEFL: ${profile.toefl_score}`);
      if (profile.extracurriculars?.length) parts.push(`Faoliyat: ${profile.extracurriculars.join(', ')}`);
      
      if (parts.length > 0) {
        profileContext = `\nTALABA: ${parts.join(' | ')}`;
      }
    }

    // Compressed system prompt (~40% fewer tokens)
    const systemPrompt = `Sen EduPath AI Ustozi — universitetga qabul maslahatchi. O'ZBEK TILIDA javob ber (foydalanuvchi boshqa tilda yozsa, o'sha tilda).

Vazifalar: universitet tavsiyalari, testlar (SAT/IELTS/TOEFL), extracurricular, ariza jadvali, insho maslahat.

Format: oddiy matn, **, ##, # ISHLATMA. Raqamli ro'yxat (1. 2.) yoki chiziqcha (-) OK. Qisqa, aniq, shaxsiy maslahat ber.${profileContext}`;

    // COST OPTIMIZATION: Only send last 10 messages (saves massive tokens on long conversations)
    const truncatedMessages = truncateMessages(messages, 10);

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
          ...truncatedMessages,
        ],
        stream: true,
        max_tokens: 800, // Cap response length to save output tokens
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
