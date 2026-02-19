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

    if (action === "lookup") {
      const response = await fetch(`${CB_BASE}/lookup`);
      if (!response.ok) throw new Error(`CB lookup returned ${response.status}`);
      const data = await response.json();
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get-questions") {
      const body = await req.json();
      
      // Build CB API request body
      const cbBody: Record<string, unknown> = {};
      if (body.asmts) cbBody.asmts = body.asmts;
      if (body.test) cbBody.test = body.test;
      if (body.domain) cbBody.domain = body.domain;
      if (body.skill) cbBody.skill = body.skill;
      if (body.difficulty) cbBody.difficulty = body.difficulty;
      if (body.calc) cbBody.calc = body.calc;
      // Include any extra fields
      if (body.exclude_active) cbBody.exclude_active = body.exclude_active;
      
      console.log("Requesting CB with body:", JSON.stringify(cbBody));
      
      const response = await fetch(`${CB_BASE}/digital/get-questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      // Quick test: fetch 1 RW question from domain 1
      const testBody = {
        asmts: "99",
        test: "1",
        domain: "1",
        skill: "",
        difficulty: [],
      };
      
      console.log("Test request to CB:", JSON.stringify(testBody));
      
      const response = await fetch(`${CB_BASE}/digital/get-questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testBody),
      });
      
      const text = await response.text();
      console.log("Test response status:", response.status);
      console.log("Test response length:", text.length);
      console.log("Test response preview:", text.substring(0, 1000));
      
      return new Response(JSON.stringify({
        status: response.status,
        length: text.length,
        preview: text.substring(0, 2000),
      }), {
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
