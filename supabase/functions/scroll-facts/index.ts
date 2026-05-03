// scroll-facts — fetches "Why did X happen?" historical & curiosity facts.
// Sources (all free, no key): Wikipedia OnThisDay REST API + uselessfacts API.
// Returns normalized fact items the Scroll feed can mix with reels/wiki.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface FactItem {
  id: string;
  kind: "fact";
  category: "history" | "science" | "curiosity";
  year?: number | null;
  title: string;
  body: string;
  image: string | null;
  source_url: string | null;
  source_label: string;
}

async function fetchOnThisDay(): Promise<FactItem[]> {
  const now = new Date();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  try {
    const r = await fetch(
      `https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/${m}/${d}`,
      { headers: { "User-Agent": "EduPathScroll/1.0" } },
    );
    if (!r.ok) return [];
    const j = await r.json();
    const events: any[] = j?.events ?? [];
    return events.slice(0, 25).map((e, i) => {
      const page = e.pages?.[0];
      const img = page?.thumbnail?.source ?? page?.originalimage?.source ?? null;
      return {
        id: `otd-${m}${d}-${i}`,
        kind: "fact" as const,
        category: "history" as const,
        year: typeof e.year === "number" ? e.year : null,
        title: e.year ? `${e.year}: ${(e.text ?? "").split(".")[0]}` : (e.text ?? "").split(".")[0],
        body: e.text ?? "",
        image: img,
        source_url: page?.content_urls?.desktop?.page ?? null,
        source_label: "Wikipedia · Bugun tarixda",
      };
    });
  } catch {
    return [];
  }
}

async function fetchCuriosityFacts(n: number): Promise<FactItem[]> {
  const out: FactItem[] = [];
  for (let i = 0; i < n; i++) {
    try {
      const r = await fetch("https://uselessfacts.jsph.pl/api/v2/facts/random?language=en");
      if (!r.ok) continue;
      const j = await r.json();
      out.push({
        id: `curio-${j.id ?? Date.now()}-${i}`,
        kind: "fact",
        category: "curiosity",
        title: (j.text ?? "").split(".")[0],
        body: j.text ?? "",
        image: null,
        source_url: j.source_url ?? null,
        source_label: j.source ?? "Curiosity",
      });
    } catch { /* skip */ }
  }
  return out;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const [otd, curio] = await Promise.all([fetchOnThisDay(), fetchCuriosityFacts(5)]);
    const items = [...otd, ...curio];
    return new Response(JSON.stringify({ items }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ items: [], error: String(e) }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
