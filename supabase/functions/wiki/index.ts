// wiki
// ─────────────────────────────────────────────────────────────────────────────
// Public, AI-free Wikipedia gateway used by the in-app reader on /advisor.
//
// Two modes (chosen by `mode` in the JSON body):
//   • "search" → returns up to 10 article hits for `query` in `lang` (uz|en)
//   • "page"   → returns the full HTML + summary + leadimage for `title`
//                in `lang` (uz|en) so we can render an inline article reader.
//
// Backed by a Postgres response cache (public.http_response_cache) so that
// the same article/search hits Wikipedia only once across all users.
// ─────────────────────────────────────────────────────────────────────────────

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { cacheGet, cacheSet, cdnCacheControl, weakEtag } from "../_shared/httpCache.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, if-none-match",
  "Access-Control-Expose-Headers": "etag",
};

const UA = "EduPath/1.0 (https://edupath.uz; wiki reader)";

const admin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false } },
);

type Lang = "uz" | "en";
function normLang(v: unknown): Lang {
  return v === "en" ? "en" : "uz";
}

// ─── Search ─────────────────────────────────────────────────────────────────
async function search(query: string, lang: Lang) {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&list=search` +
    `&srsearch=${encodeURIComponent(query)}&srlimit=10&format=json&origin=*`;
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`search failed: ${r.status}`);
  const data = await r.json();
  const hits: Array<{ title: string; snippet: string; pageid: number }> =
    data?.query?.search ?? [];
  return hits.map((h) => ({
    title: h.title,
    snippet: String(h.snippet || "").replace(/<[^>]+>/g, ""),
    pageid: h.pageid,
    url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(
      h.title.replace(/ /g, "_"),
    )}`,
  }));
}

const MAX_HTML_BYTES = 350_000;

function sanitizeArticleHtml(html: string, _lang: Lang): string {
  let h = html;
  h = h.replace(/<!--[\s\S]*?-->/g, "");
  h = h.replace(/<script[\s\S]*?<\/script>/gi, "");
  h = h.replace(/<style[\s\S]*?<\/style>/gi, "");
  h = h.replace(/<noscript[\s\S]*?<\/noscript>/gi, "");
  h = h.replace(/<iframe[\s\S]*?<\/iframe>/gi, "");
  h = h.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "");
  h = h.replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "");
  h = h.replace(/<span class="mw-editsection"[\s\S]*?<\/span>/gi, "");
  h = h.replace(/(src|srcset|href)="\/\//gi, '$1="https://');
  h = h.replace(
    /href="\/wiki\/([^"#?]+)([^"]*)"/gi,
    (_m, slug, rest) => `href="wiki:${slug}${rest}" data-wiki-internal="1"`,
  );
  h = h.replace(
    /<a([^>]*)href="(https?:[^"]+)"([^>]*)>/gi,
    '<a$1href="$2"$3 target="_blank" rel="noopener noreferrer">',
  );
  if (h.length > MAX_HTML_BYTES) {
    const cut = h.lastIndexOf("</p>", MAX_HTML_BYTES);
    const safeCut = cut > MAX_HTML_BYTES * 0.6 ? cut + 4 : MAX_HTML_BYTES;
    h = h.slice(0, safeCut) +
      '\n<p style="opacity:.6;font-style:italic">… (maqola qisqartirildi — toʻliq oʻqish uchun Wikipedia havolasini oching)</p>';
  }
  return h;
}

async function getPage(title: string, lang: Lang) {
  const safeTitle = title.replace(/ /g, "_");
  let summary: any = null;
  try {
    const sUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(safeTitle)}`;
    const sResp = await fetch(sUrl, { headers: { "User-Agent": UA } });
    if (sResp.ok) summary = await sResp.json();
  } catch (_) { /* non-fatal */ }

  const pUrl =
    `https://${lang}.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(safeTitle)}` +
    `&prop=text|sections&format=json&formatversion=2&origin=*&redirects=1`;
  const pResp = await fetch(pUrl, { headers: { "User-Agent": UA } });
  if (!pResp.ok) throw new Error(`page failed: ${pResp.status}`);
  const pData = await pResp.json();
  if (pData?.error) throw new Error(pData.error.info || "page not found");

  const rawHtml: string = pData?.parse?.text ?? "";
  const cleanHtml = sanitizeArticleHtml(rawHtml, lang);

  return {
    title: pData?.parse?.title ?? title,
    pageid: pData?.parse?.pageid ?? null,
    summary: summary?.extract ?? null,
    description: summary?.description ?? null,
    thumbnail: summary?.thumbnail?.source ?? summary?.originalimage?.source ?? null,
    canonicalUrl:
      summary?.content_urls?.desktop?.page ??
      `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(safeTitle)}`,
    html: cleanHtml,
    sections:
      Array.isArray(pData?.parse?.sections)
        ? pData.parse.sections.slice(0, 60).map((s: any) => ({
            level: Number(s.toclevel) || 1,
            line: String(s.line || "").replace(/<[^>]+>/g, "").slice(0, 200),
            anchor: s.anchor,
          }))
        : [],
  };
}

async function respondCached(
  payload: unknown,
  ttlSec: number,
  ifNoneMatch: string | null,
) {
  const etag = await weakEtag(payload);
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: { ...corsHeaders, ETag: etag, "Cache-Control": cdnCacheControl(ttlSec) },
    });
  }
  return new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": cdnCacheControl(ttlSec),
      ETag: etag,
    },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const body = await req.json().catch(() => ({}));
    const mode = String(body?.mode || "").toLowerCase();
    const lang = normLang(body?.lang);
    const ifNoneMatch = req.headers.get("if-none-match");

    if (mode === "search") {
      const query = String(body?.query || "").trim();
      if (query.length < 2) {
        return respondCached({ results: [], lang }, 60, ifNoneMatch);
      }
      const key = `wiki:search:${lang}:${query.toLowerCase()}`;
      let payload = await cacheGet<any>(admin, key);
      if (!payload) {
        const results = await search(query, lang);
        payload = { results, lang };
        // Search results: 7 days (Wikipedia updates often; keep short-ish)
        await cacheSet(admin, key, payload, 60 * 60 * 24 * 7, "wiki-search");
      }
      // CDN: 1 day on results, browser revalidates with ETag
      return respondCached(payload, 60 * 60 * 24, ifNoneMatch);
    }

    if (mode === "page") {
      const title = String(body?.title || "").trim();
      if (!title) {
        return new Response(JSON.stringify({ error: "title required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const key = `wiki:page:${lang}:${title.toLowerCase()}`;
      let payload = await cacheGet<any>(admin, key);
      if (!payload) {
        const page = await getPage(title, lang);
        payload = { page, lang };
        // Article body: 30 days (stable for most pages)
        await cacheSet(admin, key, payload, 60 * 60 * 24 * 30, "wiki-page");
      }
      return respondCached(payload, 60 * 60 * 24 * 7, ifNoneMatch);
    }

    return new Response(
      JSON.stringify({ error: "mode must be 'search' or 'page'" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("[wiki] error", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "wiki error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
