import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { section, test_type = "academic", difficulty = "medium" } = await req.json();

    if (!section || !["reading", "writing", "listening", "speaking", "full"].includes(section)) {
      return new Response(JSON.stringify({ error: "Invalid section" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { count } = await supabase
      .from("ielts_practice_tests")
      .select("*", { count: "exact", head: true });
    const testNumber = (count || 0) + 1;

    const { data: test, error: testErr } = await supabase
      .from("ielts_practice_tests")
      .insert({
        test_number: testNumber,
        test_type,
        title: `IELTS ${test_type === "academic" ? "Academic" : "General"} Practice Test ${testNumber}`,
        description: `AI-generated ${test_type} IELTS practice test - ${section} section`,
        status: "generating",
        difficulty_level: difficulty,
      })
      .select()
      .single();

    if (testErr) throw testErr;

    const sections = section === "full" 
      ? ["reading", "writing", "listening", "speaking"] 
      : [section];

    for (const sec of sections) {
      try {
        switch (sec) {
          case "reading":
            await generateReading(supabase, test.id, test_type, difficulty, LOVABLE_API_KEY);
            break;
          case "writing":
            await generateWriting(supabase, test.id, test_type, difficulty, LOVABLE_API_KEY);
            break;
          case "listening":
            await generateListening(supabase, test.id, difficulty, LOVABLE_API_KEY);
            break;
          case "speaking":
            await generateSpeaking(supabase, test.id, difficulty, LOVABLE_API_KEY);
            break;
        }
      } catch (e) {
        console.error(`Error generating ${sec}:`, e);
        await supabase.from("ielts_practice_tests").update({ status: "failed" }).eq("id", test.id);
        throw e;
      }
    }

    await supabase.from("ielts_practice_tests").update({ status: "ready" }).eq("id", test.id);

    return new Response(JSON.stringify({ success: true, test_id: test.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-ielts-test error:", e);
    const message = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function callAIStructured(prompt: string, systemPrompt: string, apiKey: string, toolDef: any): Promise<any> {
  const resp = await callAIGateway({
      model: "google/gemini-2.5-pro",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      tools: [{ type: "function", function: toolDef }],
      tool_choice: { type: "function", function: { name: toolDef.name } },
      temperature: 0.7,
    })