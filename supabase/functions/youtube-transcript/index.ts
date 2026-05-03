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

type PlayerResponse = {
  captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: CaptionTrack[] } };
  playabilityStatus?: { status?: string; reason?: string };
};

// Public InnerTube API keys (well-known, embedded in YouTube clients).
const INNERTUBE_CLIENTS = [
  {
    name: "ANDROID",
    key: "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w",
    body: { context: { client: {
      clientName: "ANDROID", clientVersion: "19.09.37",
      androidSdkVersion: 30, hl: "en", gl: "US",
    } } },
    ua: "com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip",
  },
  {
    name: "IOS",
    key: "AIzaSyB-63vPrdThhKuerbB2N_l7Kwwcxj6yUAc",
    body: { context: { client: {
      clientName: "IOS", clientVersion: "19.09.3",
      deviceModel: "iPhone14,3", hl: "en", gl: "US",
    } } },
    ua: "com.google.ios.youtube/19.09.3 (iPhone14,3; U; CPU iOS 15_6 like Mac OS X)",
  },
  {
    name: "WEB",
    key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
    body: { context: { client: {
      clientName: "WEB", clientVersion: "2.20240726.00.00", hl: "en", gl: "US",
    } } },
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  },
  {
    name: "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
    key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
    body: { context: { client: {
      clientName: "TVHTML5_SIMPLY_EMBEDDED_PLAYER", clientVersion: "2.0",
      hl: "en", gl: "US", clientScreen: "EMBED",
    }, thirdParty: { embedUrl: "https://www.youtube.com/" } } },
    ua: "Mozilla/5.0",
  },
];

async function tryInnerTubeTV(videoId: string): Promise<CaptionTrack[] | null> {
  for (const c of INNERTUBE_CLIENTS) {
    try {
      const r = await fetch(`https://www.youtube.com/youtubei/v1/player?key=${c.key}&prettyPrint=false`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": c.ua, "Origin": "https://www.youtube.com" },
        body: JSON.stringify({ ...c.body, videoId, contentCheckOk: true, racyCheckOk: true }),
      });
      if (!r.ok) { console.log(c.name, "status:", r.status); continue; }
      const data = await r.json() as PlayerResponse;
      const tracks = data.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
      console.log(c.name, "tracks:", tracks.length, "kinds:", tracks.map((t) => t.kind || "manual").join(","));
      if (tracks.length > 0) return tracks;
    } catch (e) { console.log(c.name, "err:", e instanceof Error ? e.message : e); }
  }
  return null;
}

// Find a balanced JSON array starting at the first `[` after a key.
function extractJsonArray(html: string, key: string): string | null {
  const idx = html.indexOf(key);
  if (idx < 0) return null;
  let i = html.indexOf("[", idx);
  if (i < 0) return null;
  let depth = 0, inStr = false, esc = false;
  const start = i;
  for (; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === "[") depth++;
      else if (ch === "]") { depth--; if (depth === 0) return html.slice(start, i + 1); }
    }
  }
  return null;
}

async function tryWatchPage(videoId: string): Promise<CaptionTrack[] | null> {
  const r = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=en&bpctr=9999999999&has_verified=1`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
      "Cookie": "CONSENT=YES+cb.20210328-17-p0.en+FX+000; SOCS=CAI; PREF=hl=en&tz=UTC",
    },
  });
  if (!r.ok) return null;
  const html = await r.text();
  const arr = extractJsonArray(html, '"captionTracks"');
  if (!arr) { console.log("watch: no captionTracks (len=", html.length, ")"); return null; }
  try {
    return JSON.parse(arr.replace(/\\u0026/g, "&")) as CaptionTrack[];
  } catch (e) { console.log("watch parse err:", e instanceof Error ? e.message : e); return null; }
}

function parseVtt(vtt: string): Caption[] {
  const out: Caption[] = [];
  const blocks = vtt.split(/\n\n+/);
  const tsRe = /(\d+):(\d{2}):(\d{2})\.(\d{3})\s*-->\s*(\d+):(\d{2}):(\d{2})\.(\d{3})/;
  for (const b of blocks) {
    const lines = b.split("\n").filter((l) => l && !/^WEBVTT/i.test(l));
    const tsLine = lines.find((l) => tsRe.test(l));
    if (!tsLine) continue;
    const m = tsLine.match(tsRe)!;
    const start = +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
    const end = +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000;
    const text = decodeHtml(lines.filter((l) => l !== tsLine).join(" ").replace(/<[^>]+>/g, ""));
    if (text) out.push({ start, dur: Math.max(0.5, end - start), text });
  }
  return out;
}

const INVIDIOUS_HOSTS = [
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://invidious.privacyredirect.com",
  "https://yewtu.be",
];

async function tryInvidious(videoId: string): Promise<{ captions: Caption[]; language: string } | null> {
  for (const host of INVIDIOUS_HOSTS) {
    try {
      const listRes = await fetch(`${host}/api/v1/captions/${videoId}`, { signal: AbortSignal.timeout(8000) });
      if (!listRes.ok) continue;
      const list = await listRes.json() as { captions?: Array<{ url: string; languageCode: string; label: string }> };
      const caps = list.captions ?? [];
      if (caps.length === 0) continue;
      const sorted = [...caps].sort((a, b) =>
        (b.languageCode?.startsWith("en") ? 1 : 0) - (a.languageCode?.startsWith("en") ? 1 : 0)
      );
      for (const c of sorted) {
        const vttRes = await fetch(`${host}${c.url}`, { signal: AbortSignal.timeout(8000) });
        if (!vttRes.ok) continue;
        const vtt = await vttRes.text();
        if (!vtt.trim()) continue;
        const parsed = parseVtt(vtt);
        if (parsed.length > 0) return { captions: parsed, language: c.languageCode };
      }
    } catch { /* try next host */ }
  }
  return null;
}

async function fetchTranscript(videoId: string): Promise<{ captions: Caption[]; language: string } | null> {
  // Strategy chain: TV InnerTube → watch HTML → Invidious mirrors (VTT).
  let tracks = await tryInnerTubeTV(videoId);
  if (!tracks || tracks.length === 0) tracks = await tryWatchPage(videoId);

  if (tracks && tracks.length > 0) {
    const score = (t: CaptionTrack): number => {
      let s = 0;
      if (t.kind !== "asr") s += 100;
      if (t.languageCode?.startsWith("en")) s += 10;
      if (t.languageCode === "uz") s += 5;
      return s;
    };
    const sorted = [...tracks].sort((a, b) => score(b) - score(a));
    for (const track of sorted) {
      const baseUrl = track.baseUrl.replace(/\\u0026/g, "&").replace(/\\\//g, "/");
      const r = await fetch(baseUrl + "&fmt=json3");
      if (r.ok) {
        const caps = parseJson3(await r.text());
        if (caps.length > 0) return { captions: caps, language: track.languageCode };
      }
      const r2 = await fetch(baseUrl);
      if (r2.ok) {
        const caps2 = parseXml(await r2.text());
        if (caps2.length > 0) return { captions: caps2, language: track.languageCode };
      }
    }
  }

  // Final fallback: public Invidious mirrors return VTT directly.
  const inv = await tryInvidious(videoId);
  if (inv) return inv;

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
