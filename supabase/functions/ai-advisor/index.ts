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

function truncateMessages(messages: any[], maxMessages: number = 4): any[] {
  if (messages.length <= maxMessages) return messages;
  return messages.slice(-maxMessages);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Tone variants — rotate every call so prompts feel fresh
const TONE_VARIANTS = [
  "Do'stona, motivatsion va ilhomlantiruvchi ohangda yoz.",
  "Aniq, professional va strategik maslahatchi sifatida yoz.",
  "Tajribali katta opa/aka kabi iliq va amaliy ohangda yoz.",
  "Qisqa, lo'nda va harakatga undovchi tarzda yoz.",
  "Akademik mentor uslubida — chuqur, lekin tushunarli yoz.",
];

const STRUCTURE_VARIANTS = [
  "Raqamli ro'yxat (1. 2. 3.) bilan tuzilmali javob ber.",
  "Bosqichlar (Bosqich 1, Bosqich 2, ...) bilan tuzilmali javob ber.",
  "Qisqa paragraflar va tire (-) ro'yxatlari bilan javob ber.",
  "Asosiy g'oyani avval ber, keyin amaliy qadamlarni sanab o't.",
];

function buildTierBlock(tier: Tier, universityName?: string): string {
  const uniLine = universityName
    ? `Foydalanuvchi ${universityName} universiteti uchun yo'l xaritasi so'radi.`
    : "";

  if (tier === "free") {
    return `${uniLine}
SIZ FREE FOYDALANUVCHI BILAN ISHLAYAPSIZ.
- JAVOB UZUNLIGI: JUDA QISQA — atigi 2-3 ta to'liq jumla (taxminan 40-70 so'z). Ortiqcha gap yo'q.
- TUZILMA: Faqat tekis paragraf. Ro'yxat, raqamlar, bo'limlar ISHLATMA.
- CHUQURLIK: Yuzaki — faqat eng asosiy yo'nalishni ko'rsat. Aniq sanalar, aniq nomlar, batafsil reja BERMA.
- HECH QANDAY savol berma.
- TUGATISH: Javob oxirida ALBATTA yangi qatorda quyidagicha yoz (aynan shu matn):
  "Bu — qisqa, yuzaki javob. To'liq, batafsil oy-oylik reja uchun Scholar ga o'ting. Eng chuqur, ekspert darajasidagi javoblar uchun Ivy ni tanlang. /pricing"`;
  }

  if (tier === "premium") {
    return `${uniLine}
SIZ PREMIUM FOYDALANUVCHI BILAN ISHLAYAPSIZ.
- JAVOB UZUNLIGI: O'rtacha-uzun, batafsil javob — taxminan 350-500 so'z. Jumlani o'rtada uzma.
- TUZILMA: 5-7 ta aniq bosqich/bo'lim, har birida 2-4 jumla. Raqamli ro'yxat ishlat.
- CHUQURLIK: CHUQUR — aniq vaqt jadvali (oy-oy), aniq resurslar, aniq imtihon ballari, aniq deadline'lar va aniq nomlar.
- SHAXSIYLIK: Foydalanuvchi profiliga to'liq moslashtir (mamlakat, sinf, ball, qiziqishlar).
- TUGATISH: Oxirida 1-2 ta aniq, foydali keyingi qadam savoli ber.
- ESLATMA: Javob oxirida YANGI QATORDA bir marta yumshoq tarzda quyidagicha eslatib o't (aynan shu matn):
  "Yanada chuqurroq, ekspert darajasidagi 'insider' tahlil uchun Ivy tarifini ko'rib chiqing."`;
  }

  // elite — DEEPEST and LONGEST
  return `${uniLine}
SIZ ELITE FOYDALANUVCHI BILAN ISHLAYAPSIZ — eng yuqori tarif.
- JAVOB UZUNLIGI: ENG UZUN VA ENG CHUQUR javob — taxminan 600-900 so'z. To'liq, batafsil va keng qamrovli bo'lsin.
- TUZILMA: 7-10 ta bo'lim/bosqich. Har biri batafsil yoritilgan, ichida sub-qadamlar bilan.
- CHUQURLIK: ENG CHUQUR DARAJA — strategik, noyob, "insider" maslahatlar. Aniq ball oraliqlari, aniq professorlar/dasturlar nomi, aniq grant nomlari, deadline'lar, qabul komissiyasining ichki mezonlari, kam ma'lum bo'lgan imkoniyatlar, kuchli/zaif tomonlarni tahlili va ularni qanday yaxshilash bo'yicha aniq tavsiyalar.
- SHAXSIYLIK: Foydalanuvchi profiliga maksimal darajada moslashtir.
- TUGATISH: 2-3 ta aniq, strategik keyingi qadam savollari ber.
- TAQIQ: HECH QACHON obuna, "upgrade", Scholar yoki Ivy haqida eslatma. Foydalanuvchi allaqachon eng yuqori tarifda — uni hech narsaga taklif qilma.`;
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
