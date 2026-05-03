// Fetch YouTube auto-captions for a given video.
// Returns { captions: [{ start, dur, text }], language, title, duration } or { error }.
// Uses public timedtext endpoint — no API key required.
// Tries Uzbek first (uz), then English (en, en-US, en-GB), then any auto-generated track.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Caption { start: number; dur: number; text: string }

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseXml(xml: string): Caption[] {
  const out: Caption[] = [];
  const re = /<text\s+start="([\d.]+)"(?:\s+dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const text = decodeHtml(m[3].replace(/<[^>]+>/g, ""));
    if (!text) continue;
    out.push({
      start: parseFloat(m[1]),
      dur: m[2] ? parseFloat(m[2]) : 2,
      text,
    });
  }
  return out;
}

interface CaptionTrack {
  baseUrl: string;
  languageCode: string;
  kind?: string; // "asr" for auto-generated
  name?: { simpleText?: string };
}

function parseJson3(json: string): Caption[] {
  try {
    const data = JSON.parse(json);
    const events = data.events || [];
    const out: Caption[] = [];
    for (const ev of events) {
      if (!ev.segs) continue;
      const text = decodeHtml(ev.segs.map((s: { utf8?: string }) => s.utf8 || "").join(""));
      if (!text) continue;
      out.push({
        start: (ev.tStartMs || 0) / 1000,
        dur: (ev.dDurationMs || 2000) / 1000,
        text,
      });
    }
    return out;
  } catch { return []; }
}

async function fetchTranscript(videoId: string): Promise<{ captions: Caption[]; language: string } | null> {
  // Use YouTube's internal InnerTube API (no key, no rate limits, no consent walls).
  // The ANDROID client returns captionTracks reliably for server-side IPs.
  const innertubeBody = {
    context: {
      client: {
        clientName: "ANDROID",
        clientVersion: "19.09.37",
        androidSdkVersion: 30,
        hl: "en",
        gl: "US",
        userAgent: "com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip",
      },
    },
    videoId,
  };

  const ytRes = await fetch(
    "https://www.youtube.com/youtubei/v1/player?key=AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip",
        "X-YouTube-Client-Name": "3",
        "X-YouTube-Client-Version": "19.09.37",
      },
      body: JSON.stringify(innertubeBody),
    },
  );
  if (!ytRes.ok) return null;
  const player = await ytRes.json() as {
    captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: CaptionTrack[] } };
  };

  const tracks = player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  if (tracks.length === 0) return null;

  // Prefer manual EN/UZ, then any manual, then auto-generated
  const score = (t: CaptionTrack): number => {
    let s = 0;
    if (t.kind !== "asr") s += 100;
    if (t.languageCode?.startsWith("en")) s += 10;
    if (t.languageCode === "uz") s += 5;
    return s;
  };
  const sorted = [...tracks].sort((a, b) => score(b) - score(a));

  for (const track of sorted) {
    const url = track.baseUrl + "&fmt=json3";
    const r = await fetch(url);
    if (!r.ok) continue;
    const body = await r.text();
    const caps = parseJson3(body);
    if (caps.length > 0) return { captions: caps, language: track.languageCode };
    const r2 = await fetch(track.baseUrl);
    if (r2.ok) {
      const xml = await r2.text();
      const caps2 = parseXml(xml);
      if (caps2.length > 0) return { captions: caps2, language: track.languageCode };
    }
  }
  return null;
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
  // oEmbed fallback (no duration)
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
    if (r.ok) {
      const j = await r.json();
      return { title: j.title, thumbnail: j.thumbnail_url };
    }
  } catch {/* ignore */}
  return {};
}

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { videoUrl, videoId: rawId } = await req.json().catch(() => ({}));
    const videoId = extractVideoId(rawId || videoUrl || "");
    if (!videoId) {
      return new Response(JSON.stringify({ error: "Invalid YouTube URL or video ID" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const [transcript, meta] = await Promise.all([
      fetchTranscript(videoId),
      fetchVideoMeta(videoId),
    ]);

    if (!transcript) {
      // Return 200 so client can still use metadata; surface a warning instead of error.
      return new Response(JSON.stringify({
        videoId,
        captions: [],
        language: null,
        warning: "Subtitr topilmadi. Bu video uchun captionslar yoq.",
        ...meta,
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({
      videoId,
      captions: transcript.captions,
      language: transcript.language,
      ...meta,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
