import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const CB_BASE = "https://qbank-api.collegeboard.org/msreportingquestionbank-prod/questionbank";

const CB_HEADERS = {
  "Content-Type": "application/json",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Origin": "https://satsuitequestionbank.collegeboard.org",
  "Referer": "https://satsuitequestionbank.collegeboard.org/",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "get-questions";

    if (action === "lookup") {
      const response = await fetch(`${CB_BASE}/lookup`, { headers: CB_HEADERS });
      if (!response.ok) throw new Error(`CB lookup returned ${response.status}`);
      const data = await response.json();
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get-questions") {
      const body = await req.json();
      
      // Build CB API request body matching the exact format the CB frontend sends
      const cbBody: Record<string, unknown> = {
        asmts: body.asmts || "99",
        test: body.test || "1",
        domain: body.domain || "",
        skill: body.skill ?? "",
        difficulty: Array.isArray(body.difficulty) && body.difficulty.length > 0 ? body.difficulty : [],
      };
      
      console.log("Requesting CB with body:", JSON.stringify(cbBody));
      
      const response = await fetch(`${CB_BASE}/digital/get-questions`, {
        method: "POST",
        headers: CB_HEADERS,
        body: JSON.stringify(cbBody),
      });
      
      const responseText = await response.text();
      console.log("CB response status:", response.status);
      console.log("CB response preview:", responseText.substring(0, 500));
      
      if (!response.ok) {
        throw new Error(`CB get-questions returned ${response.status}: ${responseText.substring(0, 500)}`);
      }
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(`CB returned non-JSON: ${responseText.substring(0, 200)}`);
      }
      
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "test") {
      const results: Record<string, unknown>[] = [];
      
      // Try multiple body formats to find what works
      const testBodies = [
        { label: "all-fields-empty-arrays", body: { asmts: "99", test: "1", domain: "", skill: "", difficulty: [] } },
        { label: "domain-1-skill-empty", body: { asmts: "99", test: "1", domain: "1", skill: "", difficulty: [] } },
        { label: "domain-INI-format", body: { asmts: "99", test: "1", domain: "INI", skill: "", difficulty: [] } },
        { label: "with-difficulty-strings", body: { asmts: "99", test: "1", domain: "", skill: "", difficulty: ["E", "M", "H"] } },
        { label: "with-difficulty-nums", body: { asmts: "99", test: "1", domain: "", skill: "", difficulty: [1, 2, 3] } },
        { label: "no-domain-no-skill", body: { asmts: "99", test: "1", difficulty: [] } },
        { label: "minimal", body: { asmts: "99", test: "1" } },
      ];
      
      for (const t of testBodies) {
        try {
          console.log(`Testing format: ${t.label}`, JSON.stringify(t.body));
          const response = await fetch(`${CB_BASE}/digital/get-questions`, {
            method: "POST",
            headers: CB_HEADERS,
            body: JSON.stringify(t.body),
          });
          const text = await response.text();
          results.push({
            label: t.label,
            status: response.status,
            preview: text.substring(0, 300),
          });
          console.log(`Result for ${t.label}: status=${response.status}, preview=${text.substring(0, 200)}`);
          
          // If we got a success, stop trying
          if (response.ok) break;
        } catch (err) {
          results.push({ label: t.label, error: err.message });
        }
      }
      
      return new Response(JSON.stringify({ results }), {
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
