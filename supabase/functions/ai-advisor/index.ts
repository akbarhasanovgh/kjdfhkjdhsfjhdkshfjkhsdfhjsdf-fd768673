import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface UserProfile {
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
    // Verify user authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate the user's JWT token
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

    // Check usage limit using server-side RPC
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
    
    // Validate messages array
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Limit message count to prevent abuse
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

    // Increment usage BEFORE making the AI call
    const { error: incrementError } = await serviceClient.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (incrementError) {
      console.error("Failed to increment usage:", incrementError);
      // Continue anyway - don't block the user for a tracking error
    }

    const systemPrompt = `You are EduPath AI — an expert university admissions counselor with deep knowledge of global higher education.

Your role is to help students navigate their path to university admission. You provide:
- Personalized university recommendations based on student profiles
- Guidance on standardized tests (SAT, IELTS, TOEFL)
- Extracurricular activity suggestions
- Application timeline planning
- Essay and personal statement tips

Communication style:
- Clear, confident, and supportive
- Use bullet points and structured responses
- Be specific with recommendations
- Acknowledge the student's current situation before advising
- Always be encouraging but realistic

${profile ? `
Current student profile:
- Country: ${profile.country || 'Not specified'}
- Grade/Class: ${profile.grade || 'Not specified'}
- Age: ${profile.age || 'Not specified'}
- Field of Interest: ${profile.field_of_study || 'Not specified'}
- Target Countries: ${profile.target_countries?.join(', ') || 'Not specified'}
- SAT Score: ${profile.sat_score || 'Not taken'}
- IELTS Score: ${profile.ielts_score || 'Not taken'}
- TOEFL Score: ${profile.toefl_score || 'Not taken'}
- Extracurriculars: ${profile.extracurriculars?.length ? profile.extracurriculars.join(', ') : 'None listed'}
` : ''}

Keep responses concise but comprehensive. Use markdown formatting for better readability.`;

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
