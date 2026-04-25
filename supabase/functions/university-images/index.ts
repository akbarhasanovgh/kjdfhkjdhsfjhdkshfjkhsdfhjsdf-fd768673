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

// Get the page's official "lead" image via PageImages — usually the campus hero shot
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
async function searchCommons(query: string, limit = 15): Promise<string[]> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=${limit}&gsrnamespace=6&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1200`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return [];
  const data = await r.json();
  const pages = data?.query?.pages ?? {};
  const urls: string[] = [];
  for (const p of Object.values(pages) as any[]) {
    const info = p?.imageinfo?.[0];
    if (!info) continue;
    if (info.mime && !/^image\/(jpe?g|png|webp)$/i.test(info.mime)) continue;
    const w = info.width ?? 0;
    const h = info.height ?? 0;
    // Require decent size and prefer landscape (campuses are usually wide shots)
    if (w < 900 || h < 500) continue;
    if (h > w * 1.2) continue; // skip portraits/tall images (often people)
    const u: string = info.thumburl || info.url;
    if (u) urls.push(u);
  }
  return urls;
}

// Hard blocks (always reject — applies to ALL topic types)
const HARD_BLOCK_PATTERNS: RegExp[] = [
  /\.svg(\?|$)/i,
  /(seal|coat[_%-]?of[_%-]?arms|logo|icon|flag|symbol|emblem|crest|signature|stamp|coin|medal|plaque)/i,
  /(map|diagram|chart|graph|infographic|schedule|timeline)/i,
  /(painting|drawing|sketch|engraving|lithograph)/i,
  /(rally|protest|demonstrat|riot|march|sit[_%-]?in|strike|occupy)/i,
  /(portrait|headshot|bust|selfie|mugshot)/i,
  /(in[_%-]?\d{4}|circa[_%-]?\d{4}|black[_%-]?and[_%-]?white)/i,
];

// Extra blocks for UNIVERSITY only (we want clean campus photos there)
const UNIVERSITY_EXTRA_BLOCK_PATTERNS: RegExp[] = [
  /(face|cropped|alumn|professor|faculty[_%-]?member|chancellor|president[_%-]?of|dean[_%-]?of|founder|biograph|graduate[_%-]?of)/i,
  /(forum|speech|speaker|conference|press|interview|ceremony|graduation|commencement|reunion|gathering|crowd|audience|panel|lecture[_%-]?hall[_%-]?with)/i,
  /(team[_%-]?photo|squad|roster|cheerleader|marching[_%-]?band|game[_%-]?action|player|athlete[_%-]?of)/i,
  /(document|illustration|mural|sculpture[_%-]?of|table)/i,
];

function isUnwantedImage(u: string, strict = true): boolean {
  const lower = u.toLowerCase();
  if (HARD_BLOCK_PATTERNS.some((re) => re.test(lower))) return true;
  if (strict && UNIVERSITY_EXTRA_BLOCK_PATTERNS.some((re) => re.test(lower))) return true;
  return false;
}

// Strong positive signal — filename should mention the campus / buildings / architecture.
const CAMPUS_KEYWORDS = [
  "campus", "building", "hall", "library", "tower", "quad", "quadrangle",
  "courtyard", "gate", "arch", "chapel", "auditorium", "stadium", "dormitory",
  "dorm", "residence", "lawn", "green", "plaza", "square", "fountain",
  "architecture", "facade", "exterior", "aerial", "view", "skyline",
  "university", "college", "institute", "school", "academy",
  "main_building", "old_main", "rotunda", "cupola",
];

function looksLikeCampus(u: string, universityTokens: string[]): boolean {
  const lower = u.toLowerCase().replace(/%20|_/g, " ");
  const hasCampusWord = CAMPUS_KEYWORDS.some((kw) =>
    lower.includes(kw.replace(/_/g, " "))
  );
  const hasUniToken = universityTokens.some((t) => t.length >= 4 && lower.includes(t));
  // Must mention either the university OR a campus keyword (preferably both)
  return hasCampusWord || hasUniToken;
}

function tokenize(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 4 && !["university", "college", "institute", "school", "the", "and", "of"].includes(t));
}

// ----- Uzbek → English search-term mapping (for activities & generic terms) -----
// Maps common Uzbek activity/topic words to broad English photo search keywords.
const UZ_TO_EN: Array<[RegExp, string]> = [
  [/debat\s*jamoasi|munozara\s*jamoasi|bahs\s*jamoasi/i, "debate team students"],
  [/debat|munozara|bahs/i, "debate students"],
  [/shaxmat/i, "chess tournament students"],
  [/futbol/i, "football students school"],
  [/basketbol/i, "basketball students school"],
  [/voleybol/i, "volleyball students"],
  [/tennis/i, "tennis school"],
  [/olimpiada/i, "academic olympiad students"],
  [/matematika\s*olimpiadasi|matematika\s*to'?garagi/i, "math olympiad students"],
  [/fizika\s*to'?garagi|fizika\s*olimpiadasi/i, "physics students laboratory"],
  [/kimyo\s*to'?garagi|kimyo\s*olimpiadasi/i, "chemistry students lab"],
  [/biologiya\s*to'?garagi|biologiya\s*olimpiadasi/i, "biology students lab"],
  [/robototexnika|robot/i, "robotics students competition"],
  [/dasturlash|kodlash/i, "students coding programming"],
  [/it\s*to'?garagi|kompyuter\s*to'?garagi/i, "computer science students"],
  [/model\s*birlashgan\s*millatlar|mun\b/i, "model united nations students"],
  [/ko'?ngilli|volont(er|yor)/i, "students volunteering community"],
  [/xayriya/i, "charity work students"],
  [/teatr|drama/i, "school theater students performance"],
  [/musiqa|orkestr/i, "school orchestra students"],
  [/xor|qo'?shiq/i, "school choir students singing"],
  [/raqs/i, "students dance performance"],
  [/rassom|chizish|tasviriy/i, "students art class painting"],
  [/jurnalist|gazeta|nashr/i, "school newspaper students journalism"],
  [/ilmiy\s*ish|tadqiqot/i, "student science research"],
  [/biznes\s*to'?garagi|tadbirkorlik/i, "student business club"],
  [/maktab\s*kengashi|talabalar\s*kengashi/i, "student council meeting"],
  [/ekologiya|atrof.muhit/i, "students environmental project"],
  [/sport/i, "school sports students"],
  [/to'?garak/i, "students club school"],
  [/jamoasi/i, "students team school"],
  [/loyiha/i, "students project school"],
];

function uzbekToEnglishSearch(input: string): string {
  for (const [re, en] of UZ_TO_EN) {
    if (re.test(input)) return en;
  }
  return input; // fall back to the original (may already be English)
}

// ----- Wikimedia Commons generic search (for activities & scholarships) -----
// Strict: rejects portraits, logos, documents; requires landscape & decent size.
// Also requires the filename/title to mention at least one of the topic keywords.
async function searchCommonsRelevant(
  query: string,
  requiredTokens: string[],
  limit = 20,
): Promise<string[]> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(
    query + " filetype:bitmap",
  )}&gsrlimit=${limit}&gsrnamespace=6&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1200`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return [];
  const data = await r.json();
  const pages = data?.query?.pages ?? {};
  const urls: string[] = [];
  for (const p of Object.values(pages) as any[]) {
    const info = p?.imageinfo?.[0];
    const fileTitle: string = (p?.title ?? "").toLowerCase();
    if (!info) continue;
    if (info.mime && !/^image\/(jpe?g|png|webp)$/i.test(info.mime)) continue;
    const w = info.width ?? 0;
    const h = info.height ?? 0;
    if (w < 800 || h < 450) continue;
    if (h > w) continue; // portrait → skip
    const u: string = info.thumburl || info.url;
    if (!u) continue;
    if (isUnwantedImage(u, false)) continue;
    if (isUnwantedImage(fileTitle, false)) continue;
    // Must mention at least one required token in filename or title
    const haystack = (u + " " + fileTitle).toLowerCase().replace(/%20|_/g, " ");
    const matches = requiredTokens.some((t) => t.length >= 3 && haystack.includes(t));
    if (!matches) continue;
    urls.push(u);
  }
  return urls;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    // Backward-compatible: accept either { universityName } or { topicName, topicType }
    const topicName: string | undefined = body.topicName ?? body.universityName;
    const topicType: "university" | "scholarship" | "activity" =
      body.topicType ?? "university";

    if (!topicName || typeof topicName !== "string") {
      return new Response(JSON.stringify({ error: "topicName required", images: [] }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ============================================================
    // UNIVERSITIES → Wikipedia + Commons (campus photos)
    // ============================================================
    if (topicType === "university") {
      let summary = await fetchWikiSummary(topicName);
      let title = topicName;

      if (!summary || summary.type === "disambiguation") {
        const found = await fetchWikiSearch(`${topicName} university`);
        if (found) {
          title = found;
          summary = await fetchWikiSummary(found);
        }
      } else if (summary?.titles?.canonical) {
        title = summary.titles.canonical.replace(/_/g, " ");
      }

      const tokens = tokenize(title);
      const pageImage = await fetchPageImage(title);
      const heroFromSummary = summary?.originalimage?.source || summary?.thumbnail?.source || null;
      const heroCandidate = pageImage || heroFromSummary;
      const hero = heroCandidate && !isUnwantedImage(heroCandidate) ? heroCandidate : null;

      const queries = [
        `${title} campus aerial`,
        `${title} main building`,
        `${title} campus`,
        `${title} library building`,
        `${title} quadrangle`,
        `${title} architecture`,
      ];

      const collected: string[] = [];
      for (const q of queries) {
        const results = await searchCommons(q, 12);
        for (const u of results) {
          if (isUnwantedImage(u)) continue;
          if (!looksLikeCampus(u, tokens)) continue;
          if (!collected.includes(u)) collected.push(u);
          if (collected.length >= 12) break;
        }
        if (collected.length >= 8) break;
      }

      const seen = new Set<string>();
      const images: string[] = [];
      if (hero) { images.push(hero); seen.add(hero); }
      for (const u of collected) {
        if (seen.has(u)) continue;
        images.push(u); seen.add(u);
        if (images.length >= 4) break;
      }

      return new Response(
        JSON.stringify({
          topicName, topicType, resolvedTitle: title,
          description: summary?.extract ?? null,
          wikiUrl: summary?.content_urls?.desktop?.page ?? null,
          images,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ============================================================
    // SCHOLARSHIPS & ACTIVITIES → Wikimedia Commons (real, related photos)
    // We translate Uzbek terms to English, then require filenames to mention
    // the topic keywords. If nothing relevant is found, return an empty list
    // so the UI can simply hide the gallery.
    // ============================================================
    const englishQuery = uzbekToEnglishSearch(topicName);

    // Tokens that the image filename / title must contain at least one of
    const requiredTokens = englishQuery
      .toLowerCase()
      .split(/\s+/)
      .filter((t) =>
        t.length >= 4 &&
        !["students", "school", "education", "university", "college", "with", "and", "the"].includes(t),
      );

    // Build a list of search queries: start with just the core tokens
    // (most likely to surface tightly-matching photos), then broaden.
    const coreQuery = requiredTokens.join(" ") || englishQuery;
    const queries = topicType === "scholarship"
      ? [
          coreQuery,
          `${coreQuery} ceremony`,
          `${coreQuery} award`,
          englishQuery,
        ]
      : [
          coreQuery,
          `${coreQuery} competition`,
          englishQuery,
          `${coreQuery} club`,
        ];

    const collected: string[] = [];
    for (const q of queries) {
      const results = await searchCommonsRelevant(q, requiredTokens, 20);
      for (const u of results) {
        if (!collected.includes(u)) collected.push(u);
        if (collected.length >= 6) break;
      }
      if (collected.length >= 4) break;
    }

    const images = collected.slice(0, 4);

    return new Response(
      JSON.stringify({
        topicName,
        topicType,
        resolvedTitle: topicName,
        searchQuery: englishQuery,
        description: null,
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
