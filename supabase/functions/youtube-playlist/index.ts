import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PlaylistItem {
  title: string;
  description: string;
  videoId: string;
  position: number;
  thumbnailUrl: string;
}

interface PlaylistData {
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
  itemCount: number;
  videos: PlaylistItem[];
}

function extractPlaylistId(input: string): string | null {
  // Handle full URLs
  const urlPatterns = [
    /[?&]list=([a-zA-Z0-9_-]+)/,
    /youtube\.com\/playlist\?list=([a-zA-Z0-9_-]+)/,
  ];
  
  for (const pattern of urlPatterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }
  
  // If it looks like a playlist ID directly
  if (/^[a-zA-Z0-9_-]{20,}$/.test(input)) {
    return input;
  }
  
  return null;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authentication check - require valid user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      console.error("Missing or invalid authorization header");
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error("Invalid authentication token:", claimsError?.message);
      return new Response(
        JSON.stringify({ error: "Invalid authentication token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.claims.sub;
    console.log(`Authenticated user: ${userId}`);

    const { playlistUrl } = await req.json();
    
    if (!playlistUrl) {
      return new Response(
        JSON.stringify({ error: "Playlist URL is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const playlistId = extractPlaylistId(playlistUrl);
    if (!playlistId) {
      return new Response(
        JSON.stringify({ error: "Invalid YouTube playlist URL or ID" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");
    if (!YOUTUBE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "YouTube API key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Fetching playlist: ${playlistId} for user: ${userId}`);

    // Fetch playlist details
    const playlistResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${playlistId}&key=${YOUTUBE_API_KEY}`
    );
    
    if (!playlistResponse.ok) {
      console.error("Failed to fetch playlist:", await playlistResponse.text());
      return new Response(
        JSON.stringify({ error: "Failed to fetch playlist from YouTube" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const playlistData = await playlistResponse.json();
    
    if (!playlistData.items || playlistData.items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Playlist not found or is private" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const playlist = playlistData.items[0];
    const playlistSnippet = playlist.snippet;

    // Fetch all playlist items (videos)
    const videos: PlaylistItem[] = [];
    let nextPageToken = "";
    
    do {
      const itemsUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=50&key=${YOUTUBE_API_KEY}${nextPageToken ? `&pageToken=${nextPageToken}` : ""}`;
      
      const itemsResponse = await fetch(itemsUrl);
      if (!itemsResponse.ok) {
        console.error("Failed to fetch playlist items:", await itemsResponse.text());
        break;
      }

      const itemsData = await itemsResponse.json();
      
      for (const item of itemsData.items || []) {
        const snippet = item.snippet;
        // Skip deleted or private videos
        if (snippet.title === "Deleted video" || snippet.title === "Private video") {
          continue;
        }
        
        videos.push({
          title: snippet.title,
          description: snippet.description || "",
          videoId: snippet.resourceId?.videoId || "",
          position: snippet.position,
          thumbnailUrl: snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || "",
        });
      }
      
      nextPageToken = itemsData.nextPageToken || "";
    } while (nextPageToken);

    console.log(`Found ${videos.length} videos in playlist for user: ${userId}`);

    const result: PlaylistData = {
      title: playlistSnippet.title,
      description: playlistSnippet.description || "",
      thumbnailUrl: playlistSnippet.thumbnails?.high?.url || playlistSnippet.thumbnails?.medium?.url || "",
      channelTitle: playlistSnippet.channelTitle,
      itemCount: videos.length,
      videos: videos.sort((a, b) => a.position - b.position),
    };

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("YouTube playlist error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
