// precompute-public-content
// ─────────────────────────────────────────────────────────────────────────────
// Writes JSON snapshots of public, anonymous-readable content to the
// `static-snapshots` public storage bucket. The client reads snapshots first
// (via useStaticSnapshot) and falls back to a live DB query if the snapshot
// is missing/stale — so this is a pure performance optimization and never a
// source of correctness bugs.
//
// Snapshots are tiny (the DB rows minus admin/internal columns) and served
// from Supabase Smart CDN with `Cache-Control: public, max-age=...`.
//
// Admin-only invocation. Safe to run on demand or via pg_cron.
// ─────────────────────────────────────────────────────────────────────────────

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const BUCKET = "static-snapshots";

async function writeSnapshot(path: string, payload: unknown) {
  const body = new Blob([JSON.stringify(payload)], { type: "application/json" });
  const { error } = await admin.storage.from(BUCKET).upload(path, body, {
    upsert: true,
    contentType: "application/json",
    // Browser cache 5 min, CDN edge 1 h; precompute re-uploads invalidate via upsert.
    cacheControl: "public, max-age=300, s-maxage=3600",
  });
  if (error) throw new Error(`upload ${path}: ${error.message}`);
}

async function snapshotUniversities() {
  const { data, error } = await admin
    .from("universities")
    .select("id,name,country,city,ranking,logo_url,sat_min,sat_max,ielts_min,toefl_min,acceptance_rate,tuition_usd,popular_fields,website")
    .order("ranking", { ascending: true, nullsFirst: false })
    .limit(5000);
  if (error) throw error;
  await writeSnapshot("universities.json", { items: data ?? [], generated_at: new Date().toISOString() });
  return data?.length ?? 0;
}

async function snapshotScholarships() {
  const { data, error } = await admin
    .from("scholarships")
    .select("id,name,provider,description,amount_usd,amount_text,deadline,eligibility,countries,majors,link,is_recurring,logo_url")
    .order("deadline", { ascending: true, nullsFirst: false })
    .limit(5000);
  if (error) throw error;
  await writeSnapshot("scholarships.json", { items: data ?? [], generated_at: new Date().toISOString() });
  return data?.length ?? 0;
}

async function snapshotBlogPosts() {
  // Light index — full content fetched on detail page from DB (per-post snapshot too large).
  const { data, error } = await admin
    .from("blog_posts")
    .select("id,title,excerpt,category,tags,cover_image,author,created_at,required_tier")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  await writeSnapshot("blog-index.json", { items: data ?? [], generated_at: new Date().toISOString() });
  return data?.length ?? 0;
}

async function snapshotStoriesIndex() {
  const { data, error } = await admin
    .from("ai_stories")
    .select("id,title,slug,exam_type,difficulty,vibe,cover_image_url,word_count,reading_time_seconds,published_at,view_count")
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  await writeSnapshot("stories-index.json", { items: data ?? [], generated_at: new Date().toISOString() });
  return data?.length ?? 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    // Allow either: (a) authenticated admin user, OR (b) call from pg_cron
    // with the service-role key in Authorization header.
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    let authorized = token === SERVICE_KEY;

    if (!authorized && token) {
      const anonClient = createClient(SUPABASE_URL, ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: claims } = await anonClient.auth.getClaims(token);
      if (claims?.claims?.sub) {
        const { data: isAdmin } = await anonClient.rpc("is_admin");
        authorized = !!isAdmin;
      }
    }
    if (!authorized) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results = await Promise.allSettled([
      snapshotUniversities(),
      snapshotScholarships(),
      snapshotBlogPosts(),
      snapshotStoriesIndex(),
    ]);

    const summary = {
      universities: results[0].status === "fulfilled" ? results[0].value : `error: ${(results[0] as PromiseRejectedResult).reason}`,
      scholarships: results[1].status === "fulfilled" ? results[1].value : `error: ${(results[1] as PromiseRejectedResult).reason}`,
      blog_index:    results[2].status === "fulfilled" ? results[2].value : `error: ${(results[2] as PromiseRejectedResult).reason}`,
      stories_index: results[3].status === "fulfilled" ? results[3].value : `error: ${(results[3] as PromiseRejectedResult).reason}`,
      generated_at: new Date().toISOString(),
    };

    return new Response(JSON.stringify(summary), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
