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
// Maps Uzbek activity names to tightly-focused English Commons search keywords.
// Order matters: more specific patterns MUST come before generic fallbacks.
const UZ_TO_EN: Array<[RegExp, string]> = [
  // ===== Music =====
  [/jazz\s*ansambl/i, "jazz ensemble"],
  [/a\s*kapella|a\s*cappella/i, "a cappella choir"],
  [/marsh\s*orkestr/i, "marching band"],
  [/musiqa\s*ishlab\s*chiqarish/i, "music production studio"],
  [/musiqa\s*terapiyasi/i, "music therapy"],
  [/qo'?shiq\s*yozish/i, "songwriting workshop"],
  [/orkestr|ansambl/i, "orchestra ensemble"],
  [/xor|qo'?shiq/i, "choir singing"],
  [/musiqa/i, "music school students"],
  [/raqs/i, "dance performance"],

  // ===== Theater & arts =====
  [/improvizatsiya\s*komediya/i, "improv comedy"],
  [/teatr\s*texnik/i, "theater stage crew"],
  [/teatr\s*sahnalashtirish|teatr|drama/i, "theater performance"],
  [/film\s*studiya|hujjatli\s*film/i, "film production"],
  [/animatsiya/i, "animation studio"],
  [/fotograf/i, "photographer camera"],
  [/grafik\s*dizayn/i, "graphic design"],
  [/moda\s*dizayn/i, "fashion design"],
  [/kulolchilik|haykaltarosh/i, "pottery sculpture"],
  [/ko'?cha\s*san'ati/i, "street art mural"],
  [/rassom|chizish|tasviriy|san'at\s*portfel/i, "art painting"],

  // ===== Debate, speech, model =====
  [/notiqlik\s*va\s*debat|kongress\s*debati|notiqlik|ted-?ed/i, "debate public speaking"],
  [/debat\s*jamoasi|munozara\s*jamoasi|bahs\s*jamoasi|debat\s*klub/i, "debate team students"],
  [/debat|munozara|bahs/i, "debate students"],
  [/sud\s*simulyatsiyasi|mock\s*trial/i, "mock trial"],
  [/model\s*birlashgan\s*millatlar|model\s*bmt|\bmun\b/i, "model united nations"],
  [/model\s*kongress/i, "model congress"],
  [/model\s*arab\s*ligasi/i, "model arab league"],

  // ===== STEM =====
  [/robototexnika|robot/i, "robotics competition"],
  [/ai\/?ml|sun'?iy\s*intellekt/i, "machine learning research"],
  [/biotexnologiya|biomeditsina/i, "biotechnology laboratory"],
  [/kiberxavfsizlik/i, "cybersecurity"],
  [/dasturlash\s*klub|kodlash|ilova\s*ishlab/i, "coding programming"],
  [/3d\s*bosib|3d\s*print/i, "3d printing lab"],
  [/astronomiya/i, "astronomy telescope"],
  [/kimyo/i, "chemistry laboratory"],
  [/fizika/i, "physics laboratory"],
  [/biologiya/i, "biology laboratory"],
  [/matematika\s*olimpiad|matematika\s*to'?garagi/i, "math olympiad"],
  [/fan\s*ko'?rgazma|science\s*fair/i, "science fair"],
  [/fan\s*va\s*muhandislik\s*olimpiad|olimpiada/i, "science olympiad"],
  [/asalari/i, "beekeeping"],

  // ===== Sports =====
  [/futbol/i, "football students"],
  [/basketbol/i, "basketball students"],
  [/voleybol/i, "volleyball students"],
  [/tennis/i, "tennis"],
  [/shaxmat/i, "chess tournament"],
  [/marafon/i, "marathon running"],
  [/jang\s*san'?ati|martial/i, "martial arts"],
  [/kibersport|esports/i, "esports gaming"],
  [/sport\s*statistik/i, "sports analytics"],
  [/moslashtirilgan\s*sport/i, "adaptive sports"],
  [/sport/i, "school sports"],

  // ===== Service & volunteering =====
  [/oziq-?ovqat\s*bank/i, "food bank volunteers"],
  [/kasalxona\s*ko'?ngilli/i, "hospital volunteer"],
  [/hayvonlar\s*boshpana/i, "animal shelter"],
  [/uy-?joy\s*qurish/i, "habitat for humanity"],
  [/uysizlarga|inqiroz\s*telefon/i, "homeless shelter volunteers"],
  [/qochqin/i, "refugee support"],
  [/keksalarga/i, "elderly care volunteer"],
  [/maxsus\s*olimpiada/i, "special olympics"],
  [/repetitor|savodxonlik\s*repetitorlik|tarjima\s*xizmat/i, "tutoring students"],
  [/atrof-?muhit\s*tozalash/i, "community cleanup"],
  [/ko'?ngilli|volont(er|yor)|xayriya/i, "volunteering community service"],

  // ===== Environment =====
  [/iqlim|qayta\s*tiklanadigan\s*energiya|nol\s*chiqindi|plastiksiz/i, "climate action"],
  [/maktab\s*bog'|shahar\s*bog'dorchilik/i, "community garden"],
  [/yovvoyi\s*tabiat|kampus\s*barqarorlik|ekologiya|atrof.muhit/i, "environmental conservation"],

  // ===== Business / leadership =====
  [/deca\s*musobaqasi|deca/i, "DECA business competition"],
  [/onlayn\s*do'?kon/i, "ecommerce business"],
  [/kelajak\s*biznes\s*yetakchilari|fbla/i, "FBLA business leaders"],
  [/startap|startup/i, "startup pitch"],
  [/investitsiya/i, "stock investing"],
  [/iqtisodiyot/i, "economics class"],
  [/biznes|tadbirkorlik|ijtimoiy\s*korxona|onlayn\s*do'?kon|repetitorlik\s*biznes|yoshlar\s*konsalt/i, "student entrepreneurship"],
  [/maktab\s*kengashi|talabalar\s*kengashi|o'?quvchilar\s*kengashi|yoshlar\s*shahar\s*kengash|jamoa\s*sardori|sport\s*jamoasi\s*sardori|orientatsiya\s*rahbari/i, "student council leadership"],
  [/tengdosh\s*mentor|tutoring\s*mentor|mentorlik|murabbiy/i, "peer mentoring"],
  [/milliy\s*sharaf\s*jamiyati|honor\s*society/i, "national honor society"],

  // ===== Writing / journalism / media =====
  [/maktab\s*gazetasi|jurnalist|gazeta|nashr|talabalar\s*yangiliklar/i, "school newspaper"],
  [/yilnoma/i, "yearbook committee"],
  [/adabiy\s*jurnal|ijodiy\s*yozuv|qo'?shiq\s*yozish/i, "creative writing"],
  [/podkast|podcast/i, "podcast recording"],
  [/blog|vlog/i, "blogging students"],
  [/ijtimoiy\s*tarmoq\s*menejer/i, "social media management"],
  [/tedx/i, "TEDx talk"],

  // ===== Cultural / civic =====
  [/madaniy\s*festival|madaniy\s*meros|meros\s*hujjat/i, "cultural festival"],
  [/xalqaro\s*talabalar|til\s*almashinuv/i, "international students cultural"],
  [/falsafa/i, "philosophy seminar"],
  [/tarix\s*viktorina/i, "history quiz bowl"],
  [/bilim\s*viktorina|akademik\s*dekathlon|fan\s*viktorina/i, "academic decathlon"],
  [/fuqarolik\s*fani|civics/i, "civics project"],
  [/tadbirlar\s*tashkil/i, "event planning students"],

  // ===== Generic fallbacks (LAST) =====
  [/klub|to'?garak|to'?garagi/i, "student club"],
  [/jamoasi/i, "student team"],
  [/loyiha/i, "student project"],
  [/dastur/i, "student program"],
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
// Score an image URL/title by how well it matches the requested tokens.
// Higher score = more relevant. Used to pick the top-N best images.
function scoreRelevance(url: string, requiredTokens: string[]): number {
  const haystack = (url).toLowerCase().replace(/%20|_/g, " ");
  let score = 0;
  for (const t of requiredTokens) {
    if (t.length < 3) continue;
    // Whole-word match weighted higher than substring match
    const wordRe = new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (wordRe.test(haystack)) score += 3;
    else if (haystack.includes(t)) score += 1;
  }
  return score;
}

async function searchCommonsRelevant(
  query: string,
  requiredTokens: string[],
  limit = 20,
): Promise<Array<{ url: string; score: number }>> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(
    query + " filetype:bitmap",
  )}&gsrlimit=${limit}&gsrnamespace=6&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1200`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return [];
  const data = await r.json();
  const pages = data?.query?.pages ?? {};
  const out: Array<{ url: string; score: number }> = [];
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
    const haystackKey = (u + " " + fileTitle).toLowerCase().replace(/%20|_/g, " ");
    const matches = requiredTokens.some((t) => t.length >= 3 && haystackKey.includes(t));
    if (!matches) continue;
    const score = scoreRelevance(u + " " + fileTitle, requiredTokens);
    out.push({ url: u, score });
  }
  return out;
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

      // Pick the hero (Wikipedia lead image) + the single best-matching
      // campus photo, ranked by how well its filename matches the
      // university name + campus keywords.
      const seen = new Set<string>();
      const images: string[] = [];
      if (hero) { images.push(hero); seen.add(hero); }
      const ranked = collected
        .filter((u) => !seen.has(u))
        .map((u) => ({ u, s: scoreRelevance(u, [...tokens, "campus", "building", "library", "quadrangle", "aerial"]) }))
        .sort((a, b) => b.s - a.s);
      for (const { u } of ranked) {
        images.push(u); seen.add(u);
        if (images.length >= 2) break;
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

    const collected = new Map<string, number>(); // url → best score seen
    for (const q of queries) {
      const results = await searchCommonsRelevant(q, requiredTokens, 20);
      for (const { url, score } of results) {
        const prev = collected.get(url) ?? 0;
        if (score > prev) collected.set(url, score);
      }
      // keep going until we have a good pool to pick the top 2 from
      if (collected.size >= 10) break;
    }

    // Sort by relevance (desc) and take only the top 2 most-related images
    const images = Array.from(collected.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([u]) => u);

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
