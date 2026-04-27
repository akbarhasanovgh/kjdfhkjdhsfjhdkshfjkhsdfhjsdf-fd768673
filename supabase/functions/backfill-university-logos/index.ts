// Backfill university logos: download once from Clearbit (with Google favicon
// fallback), upload to the public `university-logos` storage bucket, and save
// the permanent CDN URL on the universities row. Idempotent — only processes
// rows where `logo_url` is NULL, so it can be safely re-run when new
// universities are added.
//
// Admin-only. Caller must be authenticated and have the `admin` role.
//
// POST { force?: boolean, limit?: number }
//   - force: re-process universities even if logo_url is already set
//   - limit: cap how many rows to process in one call (default 500)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const BUCKET = "university-logos";
const LOGO_SIZE = 256; // hi-DPI ready (cards display 40px, 6.4x density)
const MAX_BYTES = 512 * 1024; // 512KB hard cap per logo

function extractDomain(website: string | null | undefined): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    return url.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

// Hash of the generic Google "globe" placeholder served when a domain has no favicon.
// Computed once per cold start and reused for all rows.
let GOOGLE_GLOBE_HASHES: Set<string> | null = null;

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function loadGoogleGlobeHashes(): Promise<Set<string>> {
  if (GOOGLE_GLOBE_HASHES) return GOOGLE_GLOBE_HASHES;
  const set = new Set<string>();
  // Probe a handful of guaranteed-no-favicon domains at the requested sizes —
  // each returns the same generic globe; we hash it so we can skip later.
  const probes = [
    "fakeuniversity99999xyz.invalid",
    "nonexistent-test-domain-abc123.org",
  ];
  for (const probe of probes) {
    for (const sz of [128, 256]) {
      try {
        const r = await fetch(
          `https://www.google.com/s2/favicons?domain=${probe}&sz=${sz}`,
          { signal: AbortSignal.timeout(5000) },
        );
        if (!r.ok) continue;
        const buf = new Uint8Array(await r.arrayBuffer());
        if (buf.byteLength > 0) set.add(await sha256(buf));
      } catch { /* ignore */ }
    }
  }
  GOOGLE_GLOBE_HASHES = set;
  return set;
}

// Final fallback: fetch the homepage and pull the favicon URL out of the HTML.
// Works for any reachable site that declares an icon, regardless of what the
// third-party logo APIs know.
async function favIconFromHomepage(websiteUrl: string): Promise<{ url: string } | null> {
  try {
    const r = await fetch(websiteUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; EduPathBot/1.0; +https://edupath.uz)",
        "Accept": "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(7_000),
    });
    if (!r.ok) return null;
    const html = (await r.text()).slice(0, 60_000); // only need <head>

    // Look for <link rel="icon|shortcut icon|apple-touch-icon" href="...">
    const linkRe =
      /<link[^>]+rel=["']?(?:shortcut icon|icon|apple-touch-icon|mask-icon)["']?[^>]*>/gi;
    const hrefRe = /href=["']([^"']+)["']/i;
    const sizesRe = /sizes=["']([^"']+)["']/i;

    const candidates: Array<{ href: string; size: number }> = [];
    for (const m of html.matchAll(linkRe)) {
      const tag = m[0];
      const hrefMatch = tag.match(hrefRe);
      if (!hrefMatch) continue;
      const sizesMatch = tag.match(sizesRe);
      let size = 16;
      if (sizesMatch) {
        const n = parseInt(sizesMatch[1].split("x")[0], 10);
        if (!Number.isNaN(n)) size = n;
      }
      // apple-touch-icon is usually the highest quality, force its score
      if (/apple-touch-icon/i.test(tag)) size = Math.max(size, 180);
      candidates.push({ href: hrefMatch[1], size });
    }
    if (candidates.length === 0) return null;
    // Pick the biggest declared icon
    candidates.sort((a, b) => b.size - a.size);
    const href = candidates[0].href;
    const absolute = new URL(href, websiteUrl).toString();
    return { url: absolute };
  } catch {
    return null;
  }
}

async function fetchLogoBytes(
  domain: string,
  websiteUrl: string | null,
): Promise<
  | {
      bytes: Uint8Array;
      contentType: string;
      source: "clearbit" | "duckduckgo" | "google" | "homepage";
    }
  | null
> {
  type Source = "clearbit" | "duckduckgo" | "google" | "homepage";
  const sources: Array<{ url: string; source: Source }> = [
    { url: `https://logo.clearbit.com/${domain}?size=${LOGO_SIZE}`, source: "clearbit" },
    { url: `https://icons.duckduckgo.com/ip3/${domain}.ico`, source: "duckduckgo" },
    { url: `https://www.google.com/s2/favicons?domain=${domain}&sz=${LOGO_SIZE}`, source: "google" },
  ];

  const globeHashes = await loadGoogleGlobeHashes();

  const tryUrl = async (url: string, source: Source) => {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": "EduPath/1.0 (+https://edupath.uz)" },
        redirect: "follow",
        signal: AbortSignal.timeout(6_000),
      });
      if (!r.ok) return null;
      const contentType = r.headers.get("content-type") ?? "image/png";
      if (!/^image\//i.test(contentType)) return null;
      const buf = new Uint8Array(await r.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > MAX_BYTES) return null;
      if (source === "google") {
        const h = await sha256(buf);
        if (globeHashes.has(h)) return null;
      }
      return { bytes: buf, contentType, source };
    } catch {
      return null;
    }
  };

  for (const { url, source } of sources) {
    const hit = await tryUrl(url, source);
    if (hit) return hit;
  }

  // Final fallback: scrape the university's own homepage
  if (websiteUrl) {
    const fav = await favIconFromHomepage(websiteUrl);
    if (fav) {
      const hit = await tryUrl(fav.url, "homepage");
      if (hit) return hit;
    }
  }

  return null;
}

function extensionFor(contentType: string): string {
  if (/png/i.test(contentType)) return "png";
  if (/jpe?g/i.test(contentType)) return "jpg";
  if (/svg/i.test(contentType)) return "svg";
  if (/webp/i.test(contentType)) return "webp";
  if (/x-icon|vnd\.microsoft\.icon/i.test(contentType)) return "ico";
  return "png";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  // Verify caller is an admin (use anon client + caller's JWT)
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData.user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const { data: isAdmin } = await userClient.rpc("is_admin");
  if (!isAdmin) {
    return new Response(JSON.stringify({ error: "Forbidden — admin only" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Service-role client bypasses RLS for storage upload + universities update
  const admin = createClient(supabaseUrl, serviceKey);

  let body: { force?: boolean; limit?: number } = {};
  try {
    body = await req.json();
  } catch { /* empty body is fine */ }
  const force = body.force === true;
  const limit = Math.min(Math.max(body.limit ?? 500, 1), 1000);

  let query = admin
    .from("universities")
    .select("id, name, website, logo_url")
    .order("ranking", { ascending: true, nullsFirst: false })
    .limit(limit);
  if (!force) query = query.is("logo_url", null);

  const { data: rows, error: rowsErr } = await query;
  if (rowsErr) {
    return new Response(JSON.stringify({ error: rowsErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let processed = 0;
  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  const failures: Array<{ id: string; name: string; reason: string }> = [];

  type Row = { id: string; name: string; website: string | null; logo_url: string | null };

  async function processOne(uni: Row): Promise<void> {
    processed++;
    const domain = extractDomain(uni.website);
    if (!domain) {
      skipped++;
      failures.push({ id: uni.id, name: uni.name, reason: "no domain" });
      return;
    }

    const fetched = await fetchLogoBytes(domain, uni.website);
    if (!fetched) {
      failed++;
      failures.push({ id: uni.id, name: uni.name, reason: `no logo for ${domain}` });
      return;
    }

    const ext = extensionFor(fetched.contentType);
    const objectPath = `${uni.id}.${ext}`;

    const { error: upErr } = await admin.storage
      .from(BUCKET)
      .upload(objectPath, fetched.bytes, {
        contentType: fetched.contentType,
        upsert: true,
        cacheControl: "31536000, immutable", // 1 year — logos rarely change
      });
    if (upErr) {
      failed++;
      failures.push({ id: uni.id, name: uni.name, reason: `upload: ${upErr.message}` });
      return;
    }

    const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(objectPath);
    const publicUrl = pub.publicUrl;

    const { error: updErr } = await admin
      .from("universities")
      .update({ logo_url: publicUrl })
      .eq("id", uni.id);
    if (updErr) {
      failed++;
      failures.push({ id: uni.id, name: uni.name, reason: `db update: ${updErr.message}` });
      return;
    }

    uploaded++;
  }

  // Process in parallel batches — keeps the function under the platform timeout
  // while staying nice to the upstream logo APIs.
  const CONCURRENCY = 8;
  const allRows = (rows ?? []) as Row[];
  for (let i = 0; i < allRows.length; i += CONCURRENCY) {
    const batch = allRows.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(processOne));
  }

  return new Response(
    JSON.stringify({
      ok: true,
      processed,
      uploaded,
      skipped,
      failed,
      remaining_after: Math.max((rows?.length ?? 0) - uploaded, 0),
      failures: failures.slice(0, 50), // truncate noise
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
