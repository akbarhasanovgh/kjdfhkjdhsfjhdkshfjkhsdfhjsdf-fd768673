import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const postId = url.searchParams.get("id");

    if (!postId) {
      return new Response("Missing post ID", { status: 400 });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: post, error } = await supabase
      .from("blog_posts")
      .select("title, excerpt, content, cover_image, author, category")
      .eq("id", postId)
      .single();

    if (error || !post) {
      return new Response("Post not found", { status: 404 });
    }

    const title = post.title;
    const description = post.excerpt || post.content.substring(0, 160).replace(/<[^>]*>/g, "");
    const coverImage = post.cover_image || "";
    const author = post.author || "EduPath";
    const category = post.category === "university" ? "🎓 University" : "🌍 World";
    const baseUrl = Deno.env.get("SITE_URL") || "https://kjdfhkjdhsfjhdkshfjkhsdfhjsdf.lovable.app";

    // Generate a beautiful HTML page with OG tags that Telegram will parse
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} | EduPath</title>
  <meta name="description" content="${escapeHtml(description)}">
  
  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="${baseUrl}/blog/${postId}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${coverImage || baseUrl + '/favicon.png'}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:site_name" content="EduPath">
  <meta property="article:author" content="${escapeHtml(author)}">
  
  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${baseUrl}/blog/${postId}">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${coverImage || baseUrl + '/favicon.png'}">
  
  <!-- Telegram specific -->
  <meta property="og:image:alt" content="${escapeHtml(title)}">
  
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: white;
      border-radius: 24px;
      overflow: hidden;
      max-width: 600px;
      width: 100%;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }
    .image-container {
      position: relative;
      width: 100%;
      height: 300px;
      background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
    }
    .image-container img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .category-badge {
      position: absolute;
      top: 16px;
      left: 16px;
      background: rgba(255,255,255,0.95);
      padding: 8px 16px;
      border-radius: 50px;
      font-weight: 600;
      font-size: 14px;
      color: #374151;
    }
    .content {
      padding: 32px;
    }
    h1 {
      font-size: 28px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 16px;
      line-height: 1.3;
    }
    .excerpt {
      font-size: 16px;
      color: #6b7280;
      line-height: 1.6;
      margin-bottom: 24px;
    }
    .author {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .author-avatar {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 600;
      font-size: 18px;
    }
    .author-info span {
      display: block;
    }
    .author-name {
      font-weight: 600;
      color: #111827;
    }
    .platform {
      font-size: 14px;
      color: #3b82f6;
    }
    .cta {
      display: block;
      text-align: center;
      background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
      color: white;
      padding: 16px 32px;
      border-radius: 12px;
      text-decoration: none;
      font-weight: 600;
      margin-top: 24px;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .cta:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 20px rgba(59, 130, 246, 0.3);
    }
  </style>
  <script>
    // Redirect to actual blog post
    window.location.href = "${baseUrl}/blog/${postId}";
  </script>
</head>
<body>
  <div class="card">
    <div class="image-container">
      ${coverImage ? `<img src="${coverImage}" alt="${escapeHtml(title)}">` : ''}
      <span class="category-badge">${category}</span>
    </div>
    <div class="content">
      <h1>${escapeHtml(title)}</h1>
      <p class="excerpt">${escapeHtml(description.substring(0, 200))}...</p>
      <div class="author">
        <div class="author-avatar">${author.charAt(0).toUpperCase()}</div>
        <div class="author-info">
          <span class="author-name">${escapeHtml(author)}</span>
          <span class="platform">EduPath Blog</span>
        </div>
      </div>
      <a href="${baseUrl}/blog/${postId}" class="cta">Read Full Article →</a>
    </div>
  </div>
</body>
</html>`;

    return new Response(html, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response("Internal error", { status: 500 });
  }
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
