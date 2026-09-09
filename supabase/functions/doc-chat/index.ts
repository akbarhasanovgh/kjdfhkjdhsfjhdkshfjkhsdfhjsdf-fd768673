import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const rateLimitMap = new Map<string, number>();
function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const last = rateLimitMap.get(userId);
  if (last && now - last < 2_000) return false;
  rateLimitMap.set(userId, now);
  if (rateLimitMap.size > 1000) {
    for (const [k, t] of rateLimitMap) if (now - t > 60_000) rateLimitMap.delete(k);
  }
  return true;
}

const BASE = `Sen o'zbek o'quvchisiga hujjatni tushuntiruvchi ustozsan.
QOIDALAR:
1. Faqat o'zbek tilida. Toza, tabiiy o'zbekcha.
2. FAQAT oddiy matn. Markdown yo'q: **, ##, -, * ishlatma.
3. Kirish so'zlarisiz boshla.
4. Formulalar LaTeX bilan: satr ichida \\( ... \\), alohida qatorda \\[ ... \\].
5. Faqat hujjatdagi ma'lumotga tayan. Hujjatda javob bo'lmasa, buni ochiq ayt.`;

const CHAT_PROMPT = `${BASE}
Vazifa: foydalanuvchi savoliga hujjat asosida javob ber. Qisqa va aniq: 40-160 so'z.`;

const SUMMARY_PROMPT = `${BASE}
Vazifa: hujjatning konspektini yoz.
Tuzilishi: birinchi qatorda bitta jumlada asosiy g'oya. Keyin bo'sh qator. Keyin 4-7 ta asosiy nuqta, har biri yangi qatorda, oldida "•" belgisi bilan. Har bir nuqta 1-2 jumla.
Jami 150-260 so'z.`;

const QUIZ_PROMPT = `You create a comprehension quiz from a document, in Uzbek.
Return ONLY raw JSON, no markdown fences:
{"questions":[{"q":"uzbek question","options":["a","b","c","d"],"answer":0,"why":"short uzbek explanation"}]}
Rules:
- Exactly 5 questions. Each has exactly 4 options, only one correct.
- Questions must be answerable from the document only. No trick questions.
- Uzbek plain text, no markdown, no LaTeX unless the document uses formulas.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const client = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await client.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    if (!checkRateLimit(userId)) {
      return new Response(JSON.stringify({ error: "Biroz kuting va qayta urinib ko'ring." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const mode = String(body?.mode ?? "chat");
    const docId = String(body?.docId ?? "");
    const question = String(body?.question ?? "").slice(0, 1000);
    const snippet = String(body?.snippet ?? "").slice(0, 1200);
    const history = Array.isArray(body?.history) ? body.history.slice(-8) : [];

    if (!docId || !["chat", "summary", "quiz"].includes(mode)) {
      return new Response(JSON.stringify({ error: "Invalid request" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (mode === "chat" && !question.trim()) {
      return new Response(JSON.stringify({ error: "Savol bo'sh" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // RLS guarantees the user only reads their own document.
    const { data: blocks, error: blocksErr } = await client
      .from("doc_blocks")
      .select("content,type,position,page")
      .eq("doc_id", docId)
      .order("page", { ascending: true })
      .order("position", { ascending: true })
      .limit(600);

    if (blocksErr) {
      return new Response(JSON.stringify({ error: "Hujjat o'qilmadi" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const docText = (blocks ?? [])
      .filter((b) => b.type !== "divider" && b.type !== "youtube")
      .map((b) => String(b.content ?? ""))
      .join("\n")
      .slice(0, 24_000);

    if (!docText.trim()) {
      return new Response(JSON.stringify({ error: "Hujjatda matn yo'q" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const system = mode === "chat" ? CHAT_PROMPT : mode === "summary" ? SUMMARY_PROMPT : QUIZ_PROMPT;

    const messages: { role: string; content: string }[] = [{ role: "system", content: system }];
    if (mode === "chat") {
      messages.push({ role: "user", content: `Hujjat matni:\n${docText}` });
      messages.push({ role: "assistant", content: "Hujjatni o'qidim. Savolingizni bering." });
      for (const m of history) {
        const role = m?.role === "assistant" ? "assistant" : "user";
        messages.push({ role, content: String(m?.content ?? "").slice(0, 2000) });
      }
      messages.push({
        role: "user",
        content: snippet ? `Belgilangan joy: "${snippet}"\n\nSavol: ${question}` : question,
      });
    } else {
      messages.push({ role: "user", content: `Hujjat matni:\n${docText}` });
    }

    const resp = await callAIGateway({
      model: "google/gemini-2.5-flash",
      messages,
      max_tokens: mode === "quiz" ? 1400 : mode === "summary" ? 900 : 700,
    });

    if (!resp.ok) {
      const status = resp.status === 429 || resp.status === 402 ? resp.status : 500;
      return new Response(JSON.stringify({ error: "AI xizmati hozir javob bermayapti." }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const raw: string = data?.choices?.[0]?.message?.content ?? "";

    if (mode === "quiz") {
      let quiz: unknown = null;
      try {
        const jsonText = raw.replace(/```json|```/g, "").trim();
        const start = jsonText.indexOf("{");
        const end = jsonText.lastIndexOf("}");
        quiz = start >= 0 && end > start ? JSON.parse(jsonText.slice(start, end + 1)) : null;
      } catch {
        quiz = null;
      }
      const questions = (quiz as { questions?: unknown[] })?.questions;
      if (!Array.isArray(questions) || questions.length === 0) {
        return new Response(JSON.stringify({ error: "Test tuzilmadi. Qayta urinib ko'ring." }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ quiz: { questions } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const clean = raw.replace(/[*#`]/g, "").trim();
    return new Response(JSON.stringify({ content: clean }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[doc-chat]", e);
    return new Response(JSON.stringify({ error: "Kutilmagan xatolik" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
