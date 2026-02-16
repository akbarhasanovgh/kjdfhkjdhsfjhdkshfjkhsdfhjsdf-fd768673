import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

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

    // Check research_ai specific limit
    const { data: canResearch, error: researchLimitError } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "research_ai",
    });

    if (researchLimitError) {
      console.error("Research limit check error:", researchLimitError);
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

    // Check shared ai_requests limit
    const { data: canAI, error: aiLimitError } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (aiLimitError) {
      console.error("AI limit check error:", aiLimitError);
      return new Response(
        JSON.stringify({ error: "Failed to check usage limits" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!canAI) {
      return new Response(
        JSON.stringify({ error: "Monthly AI request limit reached. Upgrade your plan for more AI requests." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // AI actions require LOVABLE_API_KEY
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Increment both usage counters
    await serviceClient.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "research_ai",
    });
    await serviceClient.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (action === "deep-dive") {
      return await handleDeepDive(
        LOVABLE_API_KEY,
        articleTitle,
        articleExtract,
        question,
        corsHeaders
      );
    }

    if (action === "compare") {
      return await handleCompare(LOVABLE_API_KEY, articles, corsHeaders);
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
  headers: Record<string, string>
) {
  const truncatedExtract =
    articleExtract.length > 6000
      ? articleExtract.slice(0, 6000) + "..."
      : articleExtract;

  const systemPrompt = `Sen tajribali tadqiqot yordamchisisin. Foydalanuvchi "${articleTitle}" haqidagi Wikipedia maqolasini o'qiyapti. Ularning savoliga maqola mazmuni va o'z biliming asosida javob ber.

MUHIM: Har doim O'ZBEK TILIDA javob ber. Faqat foydalanuvchi ingliz tilida yozsa, ingliz tilida javob ber.

MAQOLA MAZMUNI:
${truncatedExtract}

KO'RSATMALAR:
- Foydalanuvchi savoliga to'liq javob ber
- Maqola mazmunini asosiy manba sifatida ishlat
- Kerak bo'lsa, o'z bilimingdan qo'shimcha ma'lumot ber
- Faktlar, sanalar va tafsilotlar bilan aniq bo'l
- Xatboshilar va oddiy ro'yxatlar bilan tushunarli formatlash ishalt
- Agar savol maqolaga tegishli bo'lmasa, baribir yordam ber, lekin maqola doirasidan tashqarida ekanini ayt`;

  const response = await fetch(
    "https://ai.gateway.lovable.dev/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: question },
        ],
        stream: true,
      }),
    }
  );

  if (!response.ok) {
    if (response.status === 429) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
        { status: 429, headers: { ...headers, "Content-Type": "application/json" } }
      );
    }
    if (response.status === 402) {
      return new Response(
        JSON.stringify({ error: "AI credits exhausted." }),
        { status: 402, headers: { ...headers, "Content-Type": "application/json" } }
      );
    }
    const errorText = await response.text();
    console.error("AI gateway error:", response.status, errorText);
    return new Response(
      JSON.stringify({ error: "AI service temporarily unavailable" }),
      { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
    );
  }

  return new Response(response.body, {
    headers: { ...headers, "Content-Type": "text/event-stream" },
  });
}

async function handleCompare(
  apiKey: string,
  articles: { title: string; snippet: string }[],
  headers: Record<string, string>
) {
  if (!articles || articles.length < 2) {
    return new Response(
      JSON.stringify({ error: "At least 2 articles are required for comparison" }),
      { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
    );
  }

  const articlesText = articles
    .map(
      (a, i) =>
        `ARTICLE ${i + 1}: "${a.title}"\n${a.snippet?.slice(0, 2000) || "No content"}`
    )
    .join("\n\n---\n\n");

  const systemPrompt = `Sen tajribali tadqiqot tahlilchisisin. Quyidagi maqolalarni solishtir va to'liq tahlil ber.

MUHIM: Har doim O'ZBEK TILIDA javob ber. Faqat foydalanuvchi ingliz tilida yozsa, ingliz tilida javob ber.

${articlesText}

QUYIDAGILARNI TAQDIM ET:
1. Asosiy o'xshashliklar - maqolalar o'rtasidagi umumiy mavzular va faktlar
2. Asosiy farqlar - maqolalar qayerda farq qiladi
3. Bog'lanishlar - ko'zga tashlanmaydigan aloqalar
4. Bilim bo'shliqlari - qo'shimcha tadqiqot talab qiladigan masalalar
5. Xulosa - barcha maqolalarni birlashtirgan qisqacha tushuncha

Batafsil, aniq va ta'limiy bo'l. Tushunarli formatlash ishalt.`;

  const response = await fetch(
    "https://ai.gateway.lovable.dev/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Compare these ${articles.length} articles and highlight similarities, differences, and connections.`,
          },
        ],
        stream: true,
      }),
    }
  );

  if (!response.ok) {
    if (response.status === 429) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded." }),
        { status: 429, headers: { ...headers, "Content-Type": "application/json" } }
      );
    }
    if (response.status === 402) {
      return new Response(
        JSON.stringify({ error: "AI credits exhausted." }),
        { status: 402, headers: { ...headers, "Content-Type": "application/json" } }
      );
    }
    const errorText = await response.text();
    console.error("AI gateway error:", response.status, errorText);
    return new Response(
      JSON.stringify({ error: "AI service temporarily unavailable" }),
      { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
    );
  }

  return new Response(response.body, {
    headers: { ...headers, "Content-Type": "text/event-stream" },
  });
}

async function handleYouTubeSearch(
  query: string,
  headers: Record<string, string>
) {
  const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");
  if (!YOUTUBE_API_KEY) {
    return new Response(
      JSON.stringify({ error: "YouTube API key not configured", videos: [] }),
      { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
    );
  }

  try {
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
      query + " educational explained"
    )}&type=video&maxResults=6&videoDuration=medium&relevanceLanguage=en&key=${YOUTUBE_API_KEY}`;

    const response = await fetch(searchUrl);
    if (!response.ok) {
      const errText = await response.text();
      console.error("YouTube API error:", response.status, errText);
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
