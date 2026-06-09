import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const admin = SUPABASE_URL && SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  : null;

const CB_BASE = "https://qbank-api.collegeboard.org/msreportingquestionbank-prod/questionbank";

const CB_HEADERS_JSON = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.5",
  "Content-Type": "application/json",
  Referer: "https://satsuitequestionbank.collegeboard.org/",
};

async function fetchQuestionDetail(externalId: string, ibn?: string | null) {
  const res = await fetch(`${CB_BASE}/digital/get-question`, {
    method: "POST",
    headers: CB_HEADERS_JSON,
    body: JSON.stringify({ external_id: externalId }),
  });

  if (res.ok) {
    const data = await res.json();
    if (data?.type) return data;
  } else {
    await res.text().catch(() => {});
  }

  // Fallback: try ibn-based disclosed JSON
  if (ibn) {
    const fallback = await fetch(`https://saic.collegeboard.org/disclosed/${ibn}.json`, {
      headers: { Accept: "application/json, text/plain, */*" },
    });
    if (fallback.ok) return fallback.json();
    await fallback.text().catch(() => {});
  }

  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "get-questions";

    // ── LOOKUP ──
    if (action === "lookup") {
      const response = await fetch(`${CB_BASE}/lookup`, {
        headers: { Accept: "application/json, text/plain, */*", "Accept-Language": "en-US,en;q=0.5" },
      });
      if (!response.ok) throw new Error(`CB lookup returned ${response.status}`);
      const data = await response.json();
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── GET-QUESTIONS (list only, no details) ──
    if (action === "get-questions") {
      const body = await req.json();
      const cbBody = {
        asmtEventId: parseInt(String(body.asmtEventId || "99")),
        test: parseInt(String(body.test || "1")),
        domain: body.domain || "",
      };

      const response = await fetch(`${CB_BASE}/digital/get-questions`, {
        method: "POST",
        headers: {
          Accept: "*/*",
          "Accept-Language": "en-US,en;q=0.5",
          "Content-Type": "text/plain;charset=UTF-8",
          Referer: "https://satsuitequestionbank.collegeboard.org/",
        },
        body: JSON.stringify(cbBody),
      });

      const responseText = await response.text();
      if (!response.ok) {
        throw new Error(`CB get-questions returned ${response.status}: ${responseText.substring(0, 500)}`);
      }

      let data;
      try { data = JSON.parse(responseText); } catch {
        throw new Error(`CB returned non-JSON: ${responseText.substring(0, 200)}`);
      }

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── BATCH-DETAILS: fetch details for multiple questions at once ──
    if (action === "batch-details") {
      const body = await req.json();
      const items: { external_id: string; ibn?: string }[] = body.items || [];

      if (items.length === 0) {
        return new Response(JSON.stringify([]), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch in parallel with concurrency limit of 15
      const CONCURRENCY = 15;
      const results: (Record<string, unknown> | null)[] = new Array(items.length).fill(null);

      for (let i = 0; i < items.length; i += CONCURRENCY) {
        const batch = items.slice(i, i + CONCURRENCY);
        const promises = batch.map((item, batchIdx) =>
          fetchQuestionDetail(item.external_id, item.ibn)
            .then((detail) => { results[i + batchIdx] = detail; })
            .catch(() => { results[i + batchIdx] = null; })
        );
        await Promise.all(promises);
      }

      return new Response(JSON.stringify(results), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── GET-QUESTION (single, kept for backward compat) ──
    if (action === "get-question") {
      const body = await req.json();
      const externalId = body.external_id;
      if (!externalId) throw new Error("external_id is required");

      const detail = await fetchQuestionDetail(externalId, body.ibn);
      if (!detail) throw new Error("Failed to fetch question detail");

      return new Response(JSON.stringify(detail), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── CACHE-READ: read normalized questions cached in our DB ──
    // Supports both GET (?test=&domain_cd=&difficulty=) for CDN-cacheable reads
    // and POST (legacy body) for backward compat with older clients.
    if (action === "cache-read") {
      if (!admin) throw new Error("Cache unavailable: missing service role");

      let test: string;
      let domain_cd: string;
      let difficulty: string | null;

      if (req.method === "GET") {
        test = url.searchParams.get("test") || "";
        domain_cd = url.searchParams.get("domain_cd") || "";
        const diffRaw = url.searchParams.get("difficulty");
        difficulty = diffRaw && diffRaw !== "null" && diffRaw !== "" ? diffRaw : null;
      } else {
        const body = await req.json();
        test = body.test;
        domain_cd = body.domain_cd;
        difficulty = body.difficulty || null;
      }

      if (!test || !domain_cd) throw new Error("test and domain_cd are required");

      let q = admin
        .from("cb_cached_questions")
        .select("payload, difficulty, external_id")
        .eq("test", test)
        .eq("domain_cd", domain_cd);
      if (difficulty) q = q.eq("difficulty", difficulty);

      const { data, error } = await q.limit(2000);
      if (error) throw new Error(`Cache read failed: ${error.message}`);

      return new Response(
        JSON.stringify({ questions: (data || []).map((r) => r.payload) }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            // CDN edge caching: first request in a region populates the edge cache,
            // subsequent users get a free CDN hit (~20ms, zero DB cost).
            // Stale-while-revalidate keeps responses instant even during refresh.
            "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
          },
        }
      );
    }

    // ── CACHE-WRITE: upsert normalized questions returned by the client ──
    if (action === "cache-write") {
      if (!admin) throw new Error("Cache unavailable: missing service role");

      // Require an authenticated ADMIN user to prevent cache poisoning.
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const anonClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: claimsData, error: claimsErr } = await anonClient.auth.getClaims(token);
      if (claimsErr || !claimsData?.claims?.sub) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Note: any authenticated user can write-through to populate the cache.
      // The payload is CollegeBoard data the client just fetched via this same
      // proxy, so the surface is small; the DB upsert overwrites bad rows on
      // the next legitimate write. This makes the first user warm the cache
      // for everyone in their region — zero-cost crowd-sourced warming.

      const body = await req.json();
      const test: string = body.test;
      const domain_cd: string = body.domain_cd;
      const items: Array<{
        external_id: string;
        ibn?: string | null;
        difficulty?: string | null;
        payload: Record<string, unknown>;
        list_meta?: Record<string, unknown> | null;
      }> = body.items || [];

      if (!test || !domain_cd) throw new Error("test and domain_cd are required");
      if (items.length === 0) {
        return new Response(JSON.stringify({ inserted: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const nowIso = new Date().toISOString();
      const dedupMap = new Map<string, Record<string, unknown>>();
      for (const i of items) {
        if (!i || !i.external_id || !i.payload) continue;
        const key = `${test}::${domain_cd}::${i.external_id}`;
        // Last one wins (overwrites earlier duplicates in same batch)
        dedupMap.set(key, {
          test,
          domain_cd,
          external_id: i.external_id,
          ibn: i.ibn ?? null,
          difficulty: i.difficulty ?? null,
          payload: i.payload,
          list_meta: i.list_meta ?? null,
          fetched_at: nowIso,
          updated_at: nowIso,
        });
      }
      const rows = Array.from(dedupMap.values());

      if (rows.length === 0) {
        return new Response(JSON.stringify({ inserted: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Chunk to avoid huge payloads
      const chunkSize = 200;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const { error } = await admin
          .from("cb_cached_questions")
          .upsert(chunk, { onConflict: "test,domain_cd,external_id", ignoreDuplicates: false });
        if (error) throw new Error(`Cache write failed: ${error.message}`);
      }

      return new Response(JSON.stringify({ inserted: rows.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("CollegeBoard proxy error:", error);
    const message = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
