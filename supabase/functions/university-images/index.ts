import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const UA = { "User-Agent": "EduPath/1.0 (https://edupath.uz)" };

async function fetchWikiSummary(title: string) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return null;
  return await r.json();
}

async function fetchWikiSearch(query: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srsearch=${encodeURIComponent(query)}&srlimit=1`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return null;
  const data = await r.json();
  return data?.query?.search?.[0]?.title ?? null;
}

// Get the page's official "lead" image via PageImages — this is the campus hero shot
async function fetchPageImage(title: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=original&titles=${encodeURIComponent(title)}`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return null;
  const data = await r.json();
  const pages = data?.query?.pages ?? {};
  const first = Object.values(pages)[0] as any;
  return first?.original?.source ?? null;
}

// Search Wikimedia Commons for images of the actual campus/buildings.
// This returns curated photo files (not portraits of alumni).
async function searchCommons(query: string, limit = 12): Promise<string[]> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=${limit}&gsrnamespace=6&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1000`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return [];
  const data = await r.json();
  const pages = data?.query?.pages ?? {};
  const urls: string[] = [];
  for (const p of Object.values(pages) as any[]) {
    const info = p?.imageinfo?.[0];
    if (!info) continue;
    if (info.mime && !/^image\/(jpe?g|png|webp)$/i.test(info.mime)) continue;
    // Prefer landscape-ish, large images
    if (info.width && info.height && info.width < 600) continue;
    const u: string = info.thumburl || info.url;
    if (u) urls.push(u);
  }
  return urls;
}

// Reject portraits, logos, seals, maps, document scans, signatures, protests, etc.
function isUnwantedImage(u: string): boolean {
  const lower = u.toLowerCase();
  return (
    /\.svg(\?|$)/i.test(lower) ||
    /(seal|coat[_%-]of[_%-]arms|logo|icon|flag|symbol|signature|map|diagram|document|chart|graph|painting|drawing|sketch|portrait|cropped|headshot|bust|plaque|coin|stamp|rally|protest|demonstrat|members[_%-]of|forum|speech|speaker|conference|press|interview|ceremony|graduation|commencement|award)/i.test(
      lower
    )
  );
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

    // 1) Resolve the canonical Wikipedia title (handles "MIT" → "Massachusetts Institute of Technology")
    let summary = await fetchWikiSummary(universityName);
    let title = universityName;

    if (!summary || summary.type === "disambiguation") {
      const found = await fetchWikiSearch(`${universityName} university`);
      if (found) {
        title = found;
        summary = await fetchWikiSummary(found);
      }
    } else if (summary?.titles?.canonical) {
      title = summary.titles.canonical.replace(/_/g, " ");
    }

    // 2) Hero shot = the page's representative "pageimage"
    const pageImage = await fetchPageImage(title);
    const heroFromSummary = summary?.originalimage?.source || summary?.thumbnail?.source || null;
    const hero = pageImage || heroFromSummary;

    // 3) Campus photos — search Commons specifically for "{title} campus" + buildings
    const queries = [
      `${title} campus`,
      `${title} building`,
      `${title}`,
    ];
    const collected: string[] = [];
    for (const q of queries) {
      const results = await searchCommons(q, 10);
      for (const u of results) {
        if (isUnwantedImage(u)) continue;
        if (!collected.includes(u)) collected.push(u);
        if (collected.length >= 12) break;
      }
      if (collected.length >= 8) break;
    }

    // De-dupe; hero first
    const seen = new Set<string>();
    const images: string[] = [];
    if (hero && !isUnwantedImage(hero)) {
      images.push(hero);
      seen.add(hero);
    }
    for (const u of collected) {
      if (seen.has(u)) continue;
      images.push(u);
      seen.add(u);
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
