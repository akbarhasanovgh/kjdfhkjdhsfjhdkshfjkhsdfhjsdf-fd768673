// wiki
// ─────────────────────────────────────────────────────────────────────────────
// Public, AI-free Wikipedia gateway used by the in-app reader on /advisor.
//
// Two modes (chosen by `mode` in the JSON body):
//   • "search" → returns up to 10 article hits for `query` in `lang` (uz|en)
//   • "page"   → returns the full HTML + summary + leadimage for `title`
//                in `lang` (uz|en) so we can render an inline article reader.
//
// We talk directly to the public Wikipedia REST + Action APIs, which require
// no authentication and are intentionally CDN-cached. The function adds a
// proper UA header, normalizes the response shape, and sanitizes article
// HTML server-side so the client can render it safely.
// ─────────────────────────────────────────────────────────────────────────────

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const UA = "EduPath/1.0 (https://edupath.uz; wiki reader)";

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
    // strip wiki HTML highlights from snippet
    snippet: String(h.snippet || "").replace(/<[^>]+>/g, ""),
    pageid: h.pageid,
    url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(
      h.title.replace(/ /g, "_"),
    )}`,
  }));
}

// Hard cap on article HTML size to keep edge-runtime memory usage safe.
// Long articles (e.g. "Elon Musk") can balloon to >1MB and crash the worker.
const MAX_HTML_BYTES = 350_000;

// ─── Server-side HTML sanitizer ─────────────────────────────────────────────
// Removes scripts/styles/iframes, edit links, references brackets, and
// rewrites article-relative links so the client reader can intercept them.
function sanitizeArticleHtml(html: string, _lang: Lang): string {
  let h = html;
  // strip HTML comments first (Wikipedia ships large NewPP report comments)
  h = h.replace(/<!--[\s\S]*?-->/g, "");
  // strip dangerous / heavy tags entirely
  h = h.replace(/<script[\s\S]*?<\/script>/gi, "");
  h = h.replace(/<style[\s\S]*?<\/style>/gi, "");
  h = h.replace(/<noscript[\s\S]*?<\/noscript>/gi, "");
  h = h.replace(/<iframe[\s\S]*?<\/iframe>/gi, "");
  // strip on* event handlers
  h = h.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "");
  h = h.replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "");
  // remove [edit] section links
  h = h.replace(/<span class="mw-editsection"[\s\S]*?<\/span>/gi, "");
  // make protocol-relative URLs absolute (Wikipedia returns //upload.wikimedia.org/...)
  h = h.replace(/(src|srcset|href)="\/\//gi, '$1="https://');
  // rewrite internal article links: /wiki/Article_Name → wiki:Article_Name
  // (relative paths with no domain). The client intercepts wiki: links.
  h = h.replace(
    /href="\/wiki\/([^"#?]+)([^"]*)"/gi,
    (_m, slug, rest) => `href="wiki:${slug}${rest}" data-wiki-internal="1"`,
  );
  // open external links safely
  h = h.replace(
    /<a([^>]*)href="(https?:[^"]+)"([^>]*)>/gi,
    '<a$1href="$2"$3 target="_blank" rel="noopener noreferrer">',
  );

  // Truncate very large bodies to keep response/serialization within edge limits.
  // We cut at a tag boundary when possible to avoid leaving broken markup.
  if (h.length > MAX_HTML_BYTES) {
    const cut = h.lastIndexOf("</p>", MAX_HTML_BYTES);
    const safeCut = cut > MAX_HTML_BYTES * 0.6 ? cut + 4 : MAX_HTML_BYTES;
    h = h.slice(0, safeCut) +
      '\n<p style="opacity:.6;font-style:italic">… (maqola qisqartirildi — to‘liq oʻqish uchun Wikipedia havolasini oching)</p>';
  }
  return h;
}

// ─── Page fetch ─────────────────────────────────────────────────────────────
async function getPage(title: string, lang: Lang) {
  const safeTitle = title.replace(/ /g, "_");

  // 1) Summary (lead extract + thumbnail + description)
  let summary: any = null;
  try {
    const sUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(safeTitle)}`;
    const sResp = await fetch(sUrl, { headers: { "User-Agent": UA } });
    if (sResp.ok) summary = await sResp.json();
  } catch (_) { /* non-fatal */ }

  // 2) Full parsed HTML body (Action API parse)
  const pUrl =
    `https://${lang}.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(safeTitle)}` +
    `&prop=text|sections&format=json&formatversion=2&origin=*&redirects=1`;
  const pResp = await fetch(pUrl, { headers: { "User-Agent": UA } });
  if (!pResp.ok) throw new Error(`page failed: ${pResp.status}`);
  const pData = await pResp.json();
  if (pData?.error) {
    throw new Error(pData.error.info || "page not found");
  }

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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const mode = String(body?.mode || "").toLowerCase();
    const lang = normLang(body?.lang);

    if (mode === "search") {
      const query = String(body?.query || "").trim();
      if (query.length < 2) {
        return new Response(JSON.stringify({ results: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const results = await search(query, lang);
      return new Response(JSON.stringify({ results, lang }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (mode === "page") {
      const title = String(body?.title || "").trim();
      if (!title) {
        return new Response(JSON.stringify({ error: "title required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const page = await getPage(title, lang);
      return new Response(JSON.stringify({ page, lang }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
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
