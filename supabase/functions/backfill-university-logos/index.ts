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

async function fetchLogoBytes(
  domain: string,
): Promise<{ bytes: Uint8Array; contentType: string; source: "clearbit" | "google" } | null> {
  const sources: Array<{ url: string; source: "clearbit" | "google" }> = [
    { url: `https://logo.clearbit.com/${domain}?size=${LOGO_SIZE}`, source: "clearbit" },
    { url: `https://www.google.com/s2/favicons?domain=${domain}&sz=${LOGO_SIZE}`, source: "google" },
  ];

  for (const { url, source } of sources) {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": "EduPath/1.0 (+https://edupath.uz)" },
        redirect: "follow",
        signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) continue;
      const contentType = r.headers.get("content-type") ?? "image/png";
      // Reject obvious non-images (e.g. HTML 404 pages)
      if (!/^image\//i.test(contentType)) continue;
      const buf = new Uint8Array(await r.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > MAX_BYTES) continue;
      // Reject Google's tiny generic globe fallback (~1.2KB or smaller, often empty)
      if (source === "google" && buf.byteLength < 600) continue;
      return { bytes: buf, contentType, source };
    } catch {
      // network/timeout — try next source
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

  for (const uni of rows ?? []) {
    processed++;
    const domain = extractDomain(uni.website);
    if (!domain) {
      skipped++;
      failures.push({ id: uni.id, name: uni.name, reason: "no domain" });
      continue;
    }

    const fetched = await fetchLogoBytes(domain);
    if (!fetched) {
      failed++;
      failures.push({ id: uni.id, name: uni.name, reason: `no logo for ${domain}` });
      continue;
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
      continue;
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
      continue;
    }

    uploaded++;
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
