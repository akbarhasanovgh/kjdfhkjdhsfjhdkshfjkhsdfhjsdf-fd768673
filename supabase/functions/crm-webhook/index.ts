import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Authenticate via x-api-key header
  const apiKey = req.headers.get("x-api-key");
  const expectedKey = Deno.env.get("CRM_API_KEY");

  if (!expectedKey || apiKey !== expectedKey) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    const url = new URL(req.url);
    const resource = url.searchParams.get("resource") || "all";
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "100"), 1000);
    const offset = parseInt(url.searchParams.get("offset") || "0");
    const since = url.searchParams.get("since"); // ISO date filter

    const result: Record<string, unknown> = {};

    // Users/Profiles
    if (resource === "all" || resource === "users") {
      let query = supabase
        .from("profiles")
        .select("id, user_id, email, full_name, country, grade, age, field_of_study, target_countries, sat_score, ielts_score, toefl_score, extracurriculars, onboarding_completed, created_at, updated_at")
        .range(offset, offset + limit - 1)
        .order("created_at", { ascending: false });

      if (since) {
        query = query.gte("created_at", since);
      }

      const { data, error, count } = await query;
      if (error) throw error;
      result.users = { data, count: data?.length || 0 };
    }

    // Subscriptions
    if (resource === "all" || resource === "subscriptions") {
      let query = supabase
        .from("user_subscriptions")
        .select("id, user_id, tier, started_at, expires_at, created_at, updated_at")
        .range(offset, offset + limit - 1)
        .order("created_at", { ascending: false });

      if (since) {
        query = query.gte("created_at", since);
      }

      const { data, error } = await query;
      if (error) throw error;
      result.subscriptions = { data, count: data?.length || 0 };
    }

    // Activity
    if (resource === "all" || resource === "activity") {
      let query = supabase
        .from("user_activity")
        .select("id, user_id, activity_type, entity_type, entity_id, metadata, created_at")
        .range(offset, offset + limit - 1)
        .order("created_at", { ascending: false });

      if (since) {
        query = query.gte("created_at", since);
      }

      const { data, error } = await query;
      if (error) throw error;
      result.activity = { data, count: data?.length || 0 };
    }

    // Mock test results
    if (resource === "all" || resource === "test_results") {
      let query = supabase
        .from("mock_test_results")
        .select("id, user_id, test_type, score, max_score, correct_answers, total_questions, section, time_taken_seconds, created_at")
        .range(offset, offset + limit - 1)
        .order("created_at", { ascending: false });

      if (since) {
        query = query.gte("created_at", since);
      }

      const { data, error } = await query;
      if (error) throw error;
      result.test_results = { data, count: data?.length || 0 };
    }

    // Learning progress
    if (resource === "all" || resource === "learning_progress") {
      let query = supabase
        .from("learning_progress")
        .select("id, user_id, course_id, video_id, is_completed, watched_seconds, last_watched_at")
        .range(offset, offset + limit - 1)
        .order("last_watched_at", { ascending: false });

      const { data, error } = await query;
      if (error) throw error;
      result.learning_progress = { data, count: data?.length || 0 };
    }

    return new Response(
      JSON.stringify({
        success: true,
        timestamp: new Date().toISOString(),
        pagination: { limit, offset },
        ...result,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("CRM webhook error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
