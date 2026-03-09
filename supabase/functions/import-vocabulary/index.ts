import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { csvUrl, csvText } = await req.json();
    
    let rawCsv = csvText || "";
    
    if (csvUrl && !rawCsv) {
      const resp = await fetch(csvUrl);
      if (!resp.ok) throw new Error("Failed to fetch CSV from URL");
      rawCsv = await resp.text();
    }
    
    if (!rawCsv) {
      return new Response(JSON.stringify({ error: "No CSV data" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Parse CSV: format is Index|Word|Definition|Grouping
    const lines = rawCsv.split("\n").filter((l: string) => l.trim() !== "");
    const words: { word_number: number; word: string; definition: string; part_of_speech: string }[] = [];

    for (const line of lines) {
      const parts = line.split("|");
      if (parts.length < 4) continue;
      const num = parseInt(parts[0].trim(), 10);
      if (isNaN(num)) continue;
      words.push({
        word_number: num,
        word: parts[1].trim(),
        definition: parts[2].trim(),
        part_of_speech: parts[3].trim() || "Noun",
      });
    }

    // Clear existing data first
    await supabase.from("sat_vocabulary").delete().neq("id", "00000000-0000-0000-0000-000000000000");

    // Insert in batches of 500
    const batchSize = 500;
    let inserted = 0;
    for (let i = 0; i < words.length; i += batchSize) {
      const batch = words.slice(i, i + batchSize);
      const { error } = await supabase.from("sat_vocabulary").insert(batch);
      if (error) {
        console.error("Batch insert error:", error);
        return new Response(JSON.stringify({ error: error.message, inserted }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      inserted += batch.length;
    }

    return new Response(JSON.stringify({ success: true, total: words.length, inserted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Import error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
