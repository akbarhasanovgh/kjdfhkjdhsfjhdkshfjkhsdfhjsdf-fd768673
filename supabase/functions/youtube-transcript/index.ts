// youtube-transcript — returns YouTube video metadata (title, duration, thumbnail).
// Captions are handled natively by YouTube's embedded player on the client.
// Server-cached per videoId so the YouTube Data API quota is barely touched.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { cacheGet, cacheSet, cdnCacheControl, weakEtag } from "../_shared/httpCache.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, if-none-match",
  "Access-Control-Expose-Headers": "etag",
};

const admin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false } },
);

function extractVideoId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1).split("/")[0] || null;
    const v = u.searchParams.get("v");
    if (v) return v;
    const m = u.pathname.match(/\/(?:embed|shorts|v)\/([a-zA-Z0-9_-]{11})/);
    if (m) return m[1];
  } catch {/* not a url */}
  const m = trimmed.match(/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

async function fetchVideoMeta(videoId: string): Promise<{ title?: string; duration?: number; thumbnail?: string }> {
  try {
    const apiKey = Deno.env.get("YOUTUBE_API_KEY");
    if (apiKey) {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,contentDetails&key=${apiKey}`);
      const json = await res.json();
      const item = json.items?.[0];
      if (item) {
        const iso = item.contentDetails?.duration as string | undefined;
        let seconds = 0;
        if (iso) {
          const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
          if (m) seconds = (parseInt(m[1] || "0") * 3600) + (parseInt(m[2] || "0") * 60) + parseInt(m[3] || "0");
        }
        return {
          title: item.snippet?.title,
          duration: seconds,
          thumbnail: item.snippet?.thumbnails?.maxres?.url
            || item.snippet?.thumbnails?.high?.url
            || item.snippet?.thumbnails?.medium?.url,
        };
      }
    }
  } catch {/* ignore */}
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
    if (r.ok) {
      const j = await r.json();
      return { title: j.title, thumbnail: j.thumbnail_url };
    }
  } catch {/* ignore */}
  return {};
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(authHeader.replace("Bearer ", ""));
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { videoUrl, videoId: rawId } = await req.json().catch(() => ({}));
    const videoId = extractVideoId(rawId || videoUrl || "");
    if (!videoId) {
      return new Response(JSON.stringify({ error: "Invalid YouTube URL or video ID" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const key = `yt:meta:${videoId}`;
    let payload = await cacheGet<{ videoId: string; title?: string; duration?: number; thumbnail?: string }>(admin, key);
    if (!payload) {
      const meta = await fetchVideoMeta(videoId);
      payload = { videoId, ...meta };
      // Video metadata is effectively immutable (title may rarely change). 30 days is safe.
      await cacheSet(admin, key, payload, 60 * 60 * 24 * 30, "yt-meta");
    }

    const etag = await weakEtag(payload);
    const ifNoneMatch = req.headers.get("if-none-match");
    if (ifNoneMatch === etag) {
      return new Response(null, {
        status: 304,
        headers: { ...corsHeaders, ETag: etag, "Cache-Control": cdnCacheControl(60 * 60 * 24 * 7) },
      });
    }
    return new Response(JSON.stringify(payload), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": cdnCacheControl(60 * 60 * 24 * 7, 60 * 60 * 24 * 30),
        ETag: etag,
      },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
