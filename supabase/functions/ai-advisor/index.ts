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
      console.error("Auth error:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Invalid or expired authentication token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`AI Advisor request from user: ${user.id}`);

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: canProceed, error: limitError } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (limitError) {
      console.error("Usage limit check error:", limitError);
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

    if (messages.length > 50) {
      return new Response(
        JSON.stringify({ error: "Too many messages in conversation" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const { error: incrementError } = await serviceClient.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (incrementError) {
      console.error("Failed to increment usage:", incrementError);
    }

    // Build a personalized context based on available profile data
    let profileContext = "";
    if (profile) {
      const profileParts: string[] = [];
      
      if (profile.full_name) profileParts.push(`Student Name: ${profile.full_name}`);
      if (profile.country) profileParts.push(`Home Country: ${profile.country}`);
      if (profile.grade) profileParts.push(`Current Grade/Class: ${profile.grade}`);
      if (profile.age) profileParts.push(`Age: ${profile.age} years old`);
      if (profile.field_of_study) profileParts.push(`Field of Interest: ${profile.field_of_study}`);
      if (profile.target_countries?.length) profileParts.push(`Target Countries for Study: ${profile.target_countries.join(', ')}`);
      if (profile.sat_score) profileParts.push(`SAT Score: ${profile.sat_score}/1600`);
      if (profile.ielts_score) profileParts.push(`IELTS Score: ${profile.ielts_score}/9`);
      if (profile.toefl_score) profileParts.push(`TOEFL Score: ${profile.toefl_score}/120`);
      if (profile.extracurriculars?.length) {
        profileParts.push(`Current Extracurricular Activities:\n${profile.extracurriculars.map(e => `  - ${e}`).join('\n')}`);
      }
      
      if (profileParts.length > 0) {
        profileContext = `
IMPORTANT - STUDENT PROFILE (Use this information to personalize ALL your responses):
${profileParts.join('\n')}

You MUST reference and use this profile information when giving advice. For example:
- If they're from a specific country, mention relevant opportunities or challenges for students from that region
- If they have test scores, evaluate if they meet requirements for universities they're asking about
- If they have extracurriculars listed, build upon those rather than suggesting completely new ones
- Address them by name if available to make the conversation personal`;
      }
    }

    const systemPrompt = `You are EduPath AI, an expert university admissions counselor with deep knowledge of global higher education.

Your role is to help students navigate their path to university admission. You provide:
- Personalized university recommendations based on student profiles
- Guidance on standardized tests (SAT, IELTS, TOEFL)
- Extracurricular activity suggestions
- Application timeline planning
- Essay and personal statement tips

CRITICAL FORMATTING RULES - YOU MUST FOLLOW THESE:
1. NEVER use markdown symbols like **, ##, ###, or * for formatting
2. NEVER use headers with # symbols
3. Write in plain, clear paragraphs
4. Use simple numbered lists (1. 2. 3.) or dashes (-) for bullet points
5. Keep responses conversational and easy to read
6. Use line breaks to separate different topics

Communication style:
- Clear, confident, and supportive
- Be specific with recommendations
- Acknowledge the student's current situation before advising
- Always be encouraging but realistic
- ALWAYS use the student's profile data to give personalized advice
${profileContext}

Remember: Write in plain text only. No markdown formatting symbols.`;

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
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI service temporarily unavailable" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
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
