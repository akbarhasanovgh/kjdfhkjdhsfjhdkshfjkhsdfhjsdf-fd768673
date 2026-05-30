// scroll-facts — "Bugun tarixda" + curiosity facts for the Scroll feed.
// Sources: Wikipedia OnThisDay + uselessfacts. Server-cached daily (OnThisDay
// rotates per UTC day; curiosity facts are sampled fresh per request but the
// OnThisDay block is the bulk of the payload).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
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
    const ifNoneMatch = req.headers.get("if-none-match");
    // Cache by UTC day. OnThisDay rotates daily; serve identical payload to
    // all users in the same UTC day so we hit Wikipedia at most once/day.
    const day = new Date().toISOString().slice(0, 10);
    const key = `scroll-facts:${day}`;

    let payload = await cacheGet<{ items: FactItem[] }>(admin, key);
    if (!payload) {
      const [otd, curio] = await Promise.all([fetchOnThisDay(), fetchCuriosityFacts(5)]);
      payload = { items: [...otd, ...curio] };
      // Keep until tomorrow + small safety margin
      await cacheSet(admin, key, payload, 60 * 60 * 26, "scroll-facts");
    }

    const etag = await weakEtag(payload);
    if (ifNoneMatch === etag) {
      return new Response(null, {
        status: 304,
        headers: { ...corsHeaders, ETag: etag, "Cache-Control": cdnCacheControl(3600) },
      });
    }
    return new Response(JSON.stringify(payload), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": cdnCacheControl(3600, 60 * 60 * 24),
        ETag: etag,
      },
    });
  } catch (e) {
    return new Response(JSON.stringify({ items: [], error: String(e) }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
