import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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

    if (action === "youtube-search") {
      return await handleYouTubeSearch(searchQuery || articleTitle, corsHeaders);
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
  // Truncate article to ~6000 chars to fit context
  const truncatedExtract =
    articleExtract.length > 6000
      ? articleExtract.slice(0, 6000) + "..."
      : articleExtract;

  const systemPrompt = `You are an expert research assistant. The user is reading a Wikipedia article about "${articleTitle}". Answer their question based on the article content and your own knowledge. Be thorough, accurate, and educational.

ARTICLE CONTENT:
${truncatedExtract}

INSTRUCTIONS:
- Answer the user's question comprehensively
- Use the article content as primary reference
- Add additional context from your own knowledge when helpful
- Be specific with facts, dates, and details
- Use clear formatting with paragraphs and bullet points when appropriate
- If the question is not related to the article, still answer helpfully but note it's beyond the article scope`;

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

  const systemPrompt = `You are an expert research analyst. Compare the following articles and provide a comprehensive analysis.

${articlesText}

PROVIDE:
1. **Key Similarities** - Common themes, concepts, or facts shared across articles
2. **Key Differences** - Where the articles diverge or cover different aspects
3. **Connections** - Non-obvious relationships or how concepts relate
4. **Knowledge Gaps** - What's missing that further research could address
5. **Synthesis** - A brief unified understanding combining all articles

Be thorough, specific, and educational. Use clear formatting.`;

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
