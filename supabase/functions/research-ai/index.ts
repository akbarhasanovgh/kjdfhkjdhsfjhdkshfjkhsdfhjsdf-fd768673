import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, articleTitle, articleExtract, question, articles, searchQuery } =
      await req.json();

    // YouTube search doesn't require auth or usage limits
    if (action === "youtube-search") {
      return await handleYouTubeSearch(searchQuery || articleTitle, corsHeaders);
    }

    // All AI actions require authentication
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
        JSON.stringify({ error: "Invalid or expired authentication token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const user = { id: claimsData.claims.sub as string };

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Unified AI usage limit
    const { data: canResearch, error: researchLimitError } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (researchLimitError) {
      return new Response(
        JSON.stringify({ error: "Failed to check usage limits" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!canResearch) {
      return new Response(
        JSON.stringify({ error: "Monthly Research AI limit reached. Upgrade your plan for more research requests." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // AI actions require LOVABLE_API_KEY
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (action === "deep-dive") {
      return await handleDeepDive(
        LOVABLE_API_KEY,
        articleTitle,
        articleExtract,
        question,
        corsHeaders,
        async () => {
          await serviceClient.rpc("increment_usage", {
            target_user_id: user.id,
            limit_type: "ai_requests",
          });
        }
      );
    }

    if (action === "compare") {
      return await handleCompare(
        LOVABLE_API_KEY,
        articles,
        corsHeaders,
        async () => {
          await serviceClient.rpc("increment_usage", {
            target_user_id: user.id,
            limit_type: "ai_requests",
          });
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("research-ai error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function handleDeepDive(
  apiKey: string,
  articleTitle: string,
  articleExtract: string,
  question: string,
  headers: Record<string, string>,
  onSuccess?: () => Promise<void>
) {
  // COST: Truncate extract to 3000 chars (was 6000 — saves ~50% input tokens)
  const truncatedExtract =
    articleExtract.length > 3000
      ? articleExtract.slice(0, 3000) + "..."
      : articleExtract;

  // Compressed system prompt
  const systemPrompt = `Tadqiqot yordamchisi. "${articleTitle}" Wikipedia maqolasi haqida savollarga javob ber. O'ZBEK TILIDA (foydalanuvchi inglizcha yozsa, inglizcha).

MAQOLA:
${truncatedExtract}

Aniq, faktlarga asoslangan javob ber. Maqoladan tashqari bo'lsa ham yordam ber.`;

  const response = await callAIGateway({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question },
      ],
      stream: true,
    })