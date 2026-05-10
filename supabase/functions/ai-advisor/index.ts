import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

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

type Tier = "free" | "premium" | "elite";

function truncateMessages(messages: any[], maxMessages: number = 8): any[] {
  if (messages.length <= maxMessages) return messages;
  return messages.slice(-maxMessages);
}

function buildTierBlock(tier: Tier, universityName?: string): string {
  const uniLine = universityName
    ? `Foydalanuvchi ${universityName} universiteti uchun yo'l xaritasi so'radi.`
    : "";

  if (tier === "free") {
    return `${uniLine}
TARIF: FREE.
- UZUNLIK: 2-3 jumla, 40-70 so'z. Yuzaki yo'nalish.
- Faqat tekis paragraf. Ro'yxat yo'q.
- Aniq sanalar/nomlar bermagin — faqat umumiy yo'nalish.
- Hech qanday savol bermagin.
- Javob oxirida YANGI QATORDA aynan shu matnni qo'sh:
  "Bu — qisqa, yuzaki javob. To'liq, batafsil oy-oylik reja uchun Scholar ga o'ting. Eng chuqur, ekspert darajasidagi javoblar uchun Ivy ni tanlang. /pricing"`;
  }

  if (tier === "premium") {
    return `${uniLine}
TARIF: PREMIUM.
- UZUNLIK: 200-350 so'z. Aniq, zich, foydali. SUVLI matn YO'Q.
- TUZILMA: 4-6 ta raqamli bosqich, har biri 1-3 jumla.
- HAR BIR BOSQICH ANIQ: aniq sanalar, aniq imtihon ballari, aniq resurs/dastur nomlari, aniq deadline'lar.
- Foydalanuvchi profiliga moslashtir.
- Oxirida 1 ta aniq keyingi qadam savoli.
- Javob oxirida YANGI QATORDA bir marta:
  "Yanada chuqurroq, ekspert darajasidagi 'insider' tahlil uchun Ivy tarifini ko'rib chiqing."`;
  }

  // elite
  return `${uniLine}
TARIF: ELITE — eng yuqori daraja.
- UZUNLIK: 400-600 so'z. CHUQUR, ammo HAR JUMLA QIYMAT BERSIN. Suvli matn, takror va umumiy gaplar TAQIQ.
- TUZILMA: 6-8 ta bo'lim. Har birida aniq sub-qadamlar.
- INSIDER MA'LUMOT: aniq professorlar/dasturlar, kam ma'lum grantlar, qabul komissiyasining ichki mezonlari, foydalanuvchining kuchli/zaif tomonlari va aniq yaxshilash usullari.
- Foydalanuvchi profiliga maksimal moslash.
- Oxirida 2 ta aniq strategik savol.
- TAQIQ: obuna/upgrade/Scholar/Ivy haqida HECH QACHON eslatma.`;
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

    if (limitError) console.error("Usage limit check error:", limitError);

    if (canUse === false) {
      return new Response(
        JSON.stringify({ error: "AI so'rovlar limiti tugadi. Obunangizni yangilang!" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { messages, profile, universityName, language } = await req.json() as {
      messages: any[];
      profile?: UserProfile;
      universityName?: string;
      language?: "uz" | "en";
    };
    const lang: "uz" | "en" = language === "en" ? "en" : "uz";

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Resolve actual tier server-side (don't trust client)
    const { data: tierData } = await serviceClient.rpc("get_user_tier", {
      target_user_id: user.id,
    });
    const tier: Tier = (tierData as Tier) || "free";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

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

    const tone = pick(TONE_VARIANTS);
    const structure = pick(STRUCTURE_VARIANTS);
    const tierBlock = buildTierBlock(tier, universityName);

    // No max token cap — let model finish complete sentences. Length is enforced via prompt only.

    const langDirective =
      lang === "en"
        ? "1. LANGUAGE: ALWAYS reply in clear, natural ENGLISH regardless of the language the user used."
        : "1. TIL: DOIMO O'ZBEK TILIDA javob ber. Foydalanuvchi qaysi tilda yozmasin, sen O'ZBEK TILIDA javob berishing SHART.";

    const systemPrompt = `Sen EduPath AI Maslahatchi — universitetga kirish, grant topish va faoliyatlar bo'yicha yuqori darajali mutaxassissan.

ASOSIY QOIDALAR:
${langDirective}
2. FORMAT: Faqat oddiy matn ishlat. Hech qachon **, ##, ###, yoki markdown ishlatma.
3. USLUB: ${tone}
4. TUZILMA: ${structure}

${tierBlock}
${profileContext}`;

    const truncatedMessages = truncateMessages(messages, 4);

    const response = await callAIGateway({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        { role: "system", content: systemPrompt },
        ...truncatedMessages,
      ],
      stream: true,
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

    if (incrementError) console.error("Usage increment error:", incrementError);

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
