import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const CB_BASE = "https://qbank-api.collegeboard.org/msreportingquestionbank-prod/questionbank";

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
        headers: {
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "en-US,en;q=0.5",
        },
      });
      if (!response.ok) throw new Error(`CB lookup returned ${response.status}`);
      const data = await response.json();
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── GET-QUESTIONS (list of question IDs for a test/section/domain) ──
    if (action === "get-questions") {
      const body = await req.json();

      // Build the body exactly like the working script:
      // { asmtEventId: number, test: number, domain: "comma,separated,primaryClassCd" }
      const cbBody = {
        asmtEventId: parseInt(String(body.asmtEventId || body.asmts || "99")),
        test: parseInt(String(body.test || "1")),
        domain: body.domain || "",
      };

      console.log("Requesting CB get-questions with body:", JSON.stringify(cbBody));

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
      console.log("CB get-questions status:", response.status, "preview:", responseText.substring(0, 300));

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

    // ── GET-QUESTION (single question detail by external_id) ──
    if (action === "get-question") {
      const body = await req.json();
      const externalId = body.external_id;
      if (!externalId) throw new Error("external_id is required");

      const response = await fetch(`${CB_BASE}/digital/get-question`, {
        method: "POST",
        headers: {
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "en-US,en;q=0.5",
          "Content-Type": "application/json",
          Referer: "https://satsuitequestionbank.collegeboard.org/",
        },
        body: JSON.stringify({ external_id: externalId }),
      });

      const responseText = await response.text();
      console.log("CB get-question status:", response.status);

      if (!response.ok) {
        // Fallback: try ibn-based disclosed JSON
        if (body.ibn) {
          const fallback = await fetch(`https://saic.collegeboard.org/disclosed/${body.ibn}.json`, {
            headers: {
              Accept: "application/json, text/plain, */*",
              "Accept-Language": "en-US,en;q=0.5",
            },
          });
          if (fallback.ok) {
            const fallbackData = await fallback.json();
            return new Response(JSON.stringify(fallbackData), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }
        throw new Error(`CB get-question returned ${response.status}: ${responseText.substring(0, 500)}`);
      }

      let data;
      try { data = JSON.parse(responseText); } catch {
        throw new Error(`CB returned non-JSON: ${responseText.substring(0, 200)}`);
      }

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("CollegeBoard proxy error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});