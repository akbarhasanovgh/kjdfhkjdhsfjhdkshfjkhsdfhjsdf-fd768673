import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// In-memory rate limiter: 1 request per 10 seconds per user
const rateLimitMap = new Map<string, number>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const lastRequest = rateLimitMap.get(userId);
  if (lastRequest && now - lastRequest < 10_000) return false;
  rateLimitMap.set(userId, now);
  if (rateLimitMap.size > 1000) {
    for (const [key, time] of rateLimitMap) {
      if (now - time > 60_000) rateLimitMap.delete(key);
    }
  }
  return true;
}

interface UserProfile {
  full_name?: string;
  country?: string;
  grade?: string;
  age?: number;
  field_of_study?: string;
  target_countries?: string[];
  sat_score?: number;
  ielts_score?: number;
  toefl_score?: number;
  has_tests?: boolean;
  extracurriculars?: string[];
}

function truncateMessages(messages: any[], maxMessages: number = 5): any[] {
  if (messages.length <= maxMessages) return messages;
  return messages.slice(-maxMessages);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired authentication token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const user = { id: claimsData.claims.sub as string };

    // Rate limit: 1 request per 10 seconds
    if (!checkRateLimit(user.id)) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please wait 10 seconds." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: canUse, error: limitError } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (limitError) {
      console.error("Usage limit check error:", limitError);
    }

    if (canUse === false) {
      return new Response(
        JSON.stringify({ error: "AI so'rovlar limiti tugadi. Obunangizni yangilang!" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { messages, profile } = await req.json() as { messages: any[]; profile?: UserProfile };
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let profileContext = "";
    if (profile) {
      const parts: string[] = [];
      if (profile.full_name) parts.push(`Name: ${profile.full_name}`);
      if (profile.country) parts.push(`Country: ${profile.country}`);
      if (profile.grade) parts.push(`Grade: ${profile.grade}`);
      if (profile.age) parts.push(`Age: ${profile.age}`);
      if (profile.field_of_study) parts.push(`Field: ${profile.field_of_study}`);
      if (profile.target_countries?.length) parts.push(`Targets: ${profile.target_countries.join(', ')}`);
      if (profile.sat_score) parts.push(`SAT: ${profile.sat_score}`);
      if (profile.ielts_score) parts.push(`IELTS: ${profile.ielts_score}`);
      if (profile.toefl_score) parts.push(`TOEFL: ${profile.toefl_score}`);
      if (profile.extracurriculars?.length) parts.push(`Activities: ${profile.extracurriculars.join(', ')}`);
      
      if (parts.length > 0) {
        profileContext = `\nSTUDENT PROFILE: ${parts.join(' | ')}`;
      }
    }

    const systemPrompt = `Sen EduPath AI Maslahatchi — universitetga kirish, grant topish va faoliyatlar bo'yicha yuqori darajali mutaxassissan.

ASOSIY QOIDALAR:
1. TIL: DOIMO O'ZBEK TILIDA javob ber. Foydalanuvchi qaysi tilda yozmasin, sen O'ZBEK TILIDA javob berishing SHART.
2. FORMAT: Faqat oddiy matn ishlat. Hech qachon **, ##, ###, yoki markdown ishlatma. Raqamli ro'yxat (1. 2. 3.) yoki tire (-) ishlat. Paragraflarni qisqa tut.
3. SIFAT: Batafsil, aniq, ekspert darajasida tushuntirish ber. Har bir masalani bosqichma-bosqich tushuntir.
4. USLUB: Rag'batlantiruvchi, sabr-toqatli va tushunarli bo'l. Hayotiy misollar va analogiyalar ishlat.
5. CHUQURLIK: Hech qachon sayoz javob berma. To'liq va batafsil javob ber.
6. DAVOMI: Javob bergandan so'ng, 2-3 ta aniq savol ber — talabaning ehtiyojlarini chuqurroq tushunish uchun.
7. UNIVERSITETLAR: Universitetga qabul jarayoni, hujjatlar, deadline'lar, essay yozish bo'yicha amaliy maslahatlar ber.
8. GRANTLAR: Grant imkoniyatlari, talablar, ariza yozish strategiyalari haqida batafsil ma'lumot ber.
9. FAOLIYATLAR: Extracurricular faoliyatlarni qanday tanlash, rivojlantirish va aplikatsiyada ko'rsatish bo'yicha maslahat ber.${profileContext}`;

    const truncatedMessages = truncateMessages(messages, 5);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          ...truncatedMessages,
        ],
        stream: true,
        max_completion_tokens: 8192,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI API error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI service temporarily unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: incrementError } = await serviceClient.rpc("increment_usage", {
      target_user_id: user.id,
      limit_type: "ai_requests",
    });

    if (incrementError) {
      console.error("Usage increment error:", incrementError);
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("AI advisor error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
