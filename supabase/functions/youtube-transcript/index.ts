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

interface Track { lang: string; name: string; kind: string }

function parseListXml(xml: string): Track[] {
  const tracks: Track[] = [];
  const re = /<track[^>]+>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const tag = m[0];
    const lang = (tag.match(/lang_code="([^"]+)"/) || [])[1] || "";
    const name = (tag.match(/name="([^"]*)"/) || [])[1] || "";
    const kind = (tag.match(/kind="([^"]*)"/) || [])[1] || "";
    if (lang) tracks.push({ lang, name, kind });
  }
  return tracks;
}

async function fetchTranscript(videoId: string): Promise<{ captions: Caption[]; language: string } | null> {
  // 1) List available tracks
  const listRes = await fetch(`https://video.google.com/timedtext?type=list&v=${videoId}`);
  const listXml = await listRes.text();
  const tracks = parseListXml(listXml);

  const preferred = ["en", "en-US", "en-GB", "en-CA", "uz"];
  const candidates: Array<{ lang: string; name: string }> = [];
  for (const p of preferred) {
    const t = tracks.find((x) => x.lang === p);
    if (t) candidates.push({ lang: t.lang, name: t.name });
  }
  for (const t of tracks) {
    if (!candidates.find((c) => c.lang === t.lang)) candidates.push({ lang: t.lang, name: t.name });
  }
  // Always also try plain en + asr fallbacks
  candidates.push({ lang: "en", name: "" });

  for (const c of candidates) {
    const url = `https://video.google.com/timedtext?lang=${encodeURIComponent(c.lang)}${c.name ? `&name=${encodeURIComponent(c.name)}` : ""}&v=${videoId}`;
    const r = await fetch(url);
    if (!r.ok) continue;
    const xml = await r.text();
    const caps = parseXml(xml);
    if (caps.length > 0) return { captions: caps, language: c.lang };
  }

  // Auto-generated (ASR) fallback
  for (const lang of ["en", "uz", "ru"]) {
    const r = await fetch(`https://video.google.com/timedtext?lang=${lang}&v=${videoId}&kind=asr`);
    if (!r.ok) continue;
    const xml = await r.text();
    const caps = parseXml(xml);
    if (caps.length > 0) return { captions: caps, language: lang };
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
