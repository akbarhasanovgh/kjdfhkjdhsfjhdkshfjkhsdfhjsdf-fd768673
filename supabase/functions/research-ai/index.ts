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

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question },
      ],
      stream: true,
    }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded." }), {
        status: 429, headers: { ...headers, "Content-Type": "application/json" },
      });
    }
    if (response.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
        status: 402, headers: { ...headers, "Content-Type": "application/json" },
      });
    }
    const errorText = await response.text();
    console.error("AI gateway error:", response.status, errorText);
    return new Response(JSON.stringify({ error: "AI service temporarily unavailable" }), {
      status: 500, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  await onSuccess?.();

  return new Response(response.body, {
    headers: { ...headers, "Content-Type": "text/event-stream" },
  });
}

async function handleCompare(
  apiKey: string,
  articles: { title: string; snippet: string }[],
  headers: Record<string, string>,
  onSuccess?: () => Promise<void>
) {
  if (!articles || articles.length < 2) {
    return new Response(
      JSON.stringify({ error: "At least 2 articles are required for comparison" }),
      { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
    );
  }

  // COST: Truncate snippets to 1000 chars each (was 2000)
  const articlesText = articles
    .map((a, i) => `${i + 1}. "${a.title}": ${a.snippet?.slice(0, 1000) || "No content"}`)
    .join("\n\n");

  // Compressed prompt
  const systemPrompt = `Tadqiqot tahlilchi. Maqolalarni solishtir. O'ZBEK TILIDA javob ber.

${articlesText}

Qisqacha: 1) O'xshashliklar 2) Farqlar 3) Bog'lanishlar 4) Xulosa`;

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Compare these ${articles.length} articles.` },
      ],
      stream: true,
    }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded." }), {
        status: 429, headers: { ...headers, "Content-Type": "application/json" },
      });
    }
    if (response.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
        status: 402, headers: { ...headers, "Content-Type": "application/json" },
      });
    }
    const errorText = await response.text();
    console.error("AI gateway error:", response.status, errorText);
    return new Response(JSON.stringify({ error: "AI service temporarily unavailable" }), {
      status: 500, headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  await onSuccess?.();

  return new Response(response.body, {
    headers: { ...headers, "Content-Type": "text/event-stream" },
  });
}

async function handleYouTubeSearch(query: string, headers: Record<string, string>) {
  const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");
  if (!YOUTUBE_API_KEY) {
    return new Response(
      JSON.stringify({ error: "YouTube API key not configured", videos: [] }),
      { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
    );
  }

  try {
    // COST: Reduced maxResults from 6 to 4 (saves YouTube API quota)
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
      query + " educational explained"
    )}&type=video&maxResults=4&videoDuration=medium&relevanceLanguage=en&key=${YOUTUBE_API_KEY}`;

    const response = await fetch(searchUrl);
    if (!response.ok) {
      console.error("YouTube API error:", response.status);
      return new Response(
        JSON.stringify({ videos: [], error: "YouTube search failed" }),
        { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const videos = (data.items || []).map((item: any) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
    }));

    return new Response(
      JSON.stringify({ videos }),
      { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("YouTube search error:", error);
    return new Response(
      JSON.stringify({ videos: [], error: "YouTube search failed" }),
      { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
    );
  }
}
