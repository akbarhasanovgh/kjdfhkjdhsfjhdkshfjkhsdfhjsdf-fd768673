import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Wikipedia REST API — no key needed, generous CORS, free.
async function fetchWikiSummary(title: string) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const r = await fetch(url, { headers: { "User-Agent": "EduPath/1.0 (edupath.uz)" } });
  if (!r.ok) return null;
  return await r.json();
}

async function fetchWikiSearch(query: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srsearch=${encodeURIComponent(query)}&srlimit=1`;
  const r = await fetch(url, { headers: { "User-Agent": "EduPath/1.0 (edupath.uz)" } });
  if (!r.ok) return null;
  const data = await r.json();
  return data?.query?.search?.[0]?.title ?? null;
}

async function fetchWikiImages(title: string): Promise<string[]> {
  // PageImages: ask for the largest representative image + media list, follow redirects
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=images&imlimit=20&titles=${encodeURIComponent(title)}`;
  const r = await fetch(url, { headers: { "User-Agent": "EduPath/1.0 (edupath.uz)" } });
  if (!r.ok) return [];
  const data = await r.json();
  const pages = data?.query?.pages ?? {};
  const first = Object.values(pages)[0] as any;
  const images: { title: string }[] = first?.images ?? [];
  // Filter out icons / svg / logos / commons-logo.svg etc.
  const filtered = images
    .map((i) => i.title)
    .filter((t) =>
      /\.(jpg|jpeg|png)$/i.test(t) &&
      !/icon|logo|flag|coat[_ ]of[_ ]arms|seal|symbol/i.test(t)
    )
    .slice(0, 6);

  // Resolve each to a real URL via imageinfo
  const resolved: string[] = [];
  for (const fileTitle of filtered) {
    try {
      const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=800&titles=${encodeURIComponent(fileTitle)}`;
      const rr = await fetch(u, { headers: { "User-Agent": "EduPath/1.0 (edupath.uz)" } });
      if (!rr.ok) continue;
      const dd = await rr.json();
      const pp = dd?.query?.pages ?? {};
      const ff = Object.values(pp)[0] as any;
      const info = ff?.imageinfo?.[0];
      const url = info?.thumburl || info?.url;
      if (url) resolved.push(url);
      if (resolved.length >= 4) break;
    } catch (_) { /* ignore */ }
  }
  return resolved;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { universityName } = await req.json();
    if (!universityName || typeof universityName !== "string") {
      return new Response(JSON.stringify({ error: "universityName required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1) Try direct summary
    let summary = await fetchWikiSummary(universityName);
    let title = universityName;

    // 2) If direct fails, search
    if (!summary || summary.type === "disambiguation") {
      const found = await fetchWikiSearch(universityName);
      if (found) {
        title = found;
        summary = await fetchWikiSummary(found);
      }
    }

    const heroImage =
      summary?.originalimage?.source ||
      summary?.thumbnail?.source ||
      null;

    const gallery = await fetchWikiImages(title);

    const isBadImage = (u: string) =>
      /seal|coat[_ ]of[_ ]arms|logo|icon|flag|symbol|\.svg/i.test(u);

    // De-dupe and put hero first
    const seen = new Set<string>();
    const images: string[] = [];
    if (heroImage && !isBadImage(heroImage)) { images.push(heroImage); seen.add(heroImage); }
    for (const u of gallery) {
      if (isBadImage(u)) continue;
      if (!seen.has(u)) { images.push(u); seen.add(u); }
      if (images.length >= 4) break;
    }

    return new Response(
      JSON.stringify({
        universityName,
        resolvedTitle: title,
        description: summary?.extract ?? null,
        wikiUrl: summary?.content_urls?.desktop?.page ?? null,
        images,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("university-images error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error", images: [] }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
