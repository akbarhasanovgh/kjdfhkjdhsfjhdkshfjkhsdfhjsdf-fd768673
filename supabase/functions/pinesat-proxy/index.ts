import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const section = url.searchParams.get("section") || "ENGLISH";
    const domain = url.searchParams.get("domain") || "";
    const limit = url.searchParams.get("limit") || "50";

    let apiUrl = `https://pinesat.com/api/questions?section=${encodeURIComponent(section)}&limit=${encodeURIComponent(limit)}`;
    if (domain) {
      apiUrl += `&domain=${encodeURIComponent(domain)}`;
    }

    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`PineSAT API returned ${response.status}`);
    }

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("PineSAT proxy error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
