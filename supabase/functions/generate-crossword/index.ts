// generate-crossword — AI generates words + Uzbek clues for a crossword.
// Returns: { words: [{ word, clue }] }
// - word: UPPERCASE, single A-Z letters only (no spaces, no diacritics, latin)
// - clue: short Uzbek definition/hint (no markdown, no answer leak)

import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { callAIGateway } from "../_shared/aiGateway.ts";

interface Body {
  topic?: string;
  count?: number;
  userWords?: { word: string; clue?: string }[];
  cluesOnly?: boolean; // if true and userWords provided, only generate clues
}

function sanitizeWord(w: string): string {
  return (w || "")
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z]/g, "")
    .slice(0, 14);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: claimsData, error: claimsErr } = await anonClient.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    const topic = (body.topic ?? "").toString().trim().slice(0, 200);
    const count = Math.min(Math.max(body.count ?? 12, 5), 20);
    const userWords = Array.isArray(body.userWords)
      ? body.userWords
          .map((w) => ({ word: sanitizeWord(w.word), clue: (w.clue ?? "").toString().slice(0, 200) }))
          .filter((w) => w.word.length >= 3)
          .slice(0, 20)
      : [];

    if (!topic && userWords.length === 0) {
      return new Response(JSON.stringify({ error: "Mavzu yoki so'zlar kiriting" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cluesOnly = body.cluesOnly === true && userWords.length > 0;

    let sys: string;
    let user: string;

    if (cluesOnly) {
      sys = `Siz krossword uchun O'zbekcha ta'riflar yozasiz.
Faqat JSON qaytaring: {"words":[{"word":"...","clue":"..."}]}
- word: foydalanuvchi bergan so'z (UPPERCASE, A-Z), o'zgartirmang
- clue: 3-12 so'zli aniq O'zbekcha ta'rif. So'zning o'zini ta'rifda ishlatmang. Markdown YO'Q.`;
      user = `Quyidagi so'zlar uchun O'zbekcha ta'riflar yozing:\n${userWords.map((w) => w.word).join(", ")}`;
    } else {
      const extraWordsHint =
        userWords.length > 0
          ? `\nQuyidagi so'zlarni HAM kiriting (ta'riflar bilan): ${userWords.map((w) => w.word).join(", ")}`
          : "";
      sys = `Siz O'zbek talabalari uchun ta'limiy krossword so'zlarini yaratasiz.
Faqat JSON qaytaring: {"words":[{"word":"...","clue":"..."}]}
QAT'IY QOIDALAR:
- word: faqat lotin harflari A-Z, UPPERCASE, 3-12 ta harf, bo'sh joy/raqam/belgi YO'Q. So'zlar Inglizcha bo'lishi mumkin (mavzu shuni talab qilsa) yoki o'zlashtirilgan lotinlashtirilgan O'zbek so'zlari.
- clue: 3-12 so'zli QISQA O'zbekcha ta'rif. So'zning o'zini yoki uning shaklini ta'rifda ISHLATMANG.
- Har xil uzunlikdagi so'zlar tanlang (qisqa va uzun aralash) — krossword tuzilishi uchun muhim.
- Mavzuga qat'iy mos kelishi kerak.
- Markdown, izoh, code-block YO'Q. Faqat JSON.`;
      user = `Mavzu: "${topic}".\n${count} ta krossword so'zi yarating.${extraWordsHint}`;
    }

    const r = await callAIGateway({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
    });

    if (!r.ok) {
      const txt = await r.text();
      return new Response(JSON.stringify({ error: `AI xatosi: ${r.status}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const json = await r.json();
    const content = json?.choices?.[0]?.message?.content ?? "{}";
    let parsed: { words?: Array<{ word?: string; clue?: string }> } = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { words: [] };
    }

    const seen = new Set<string>();
    const words = (parsed.words ?? [])
      .map((w) => ({ word: sanitizeWord(w.word ?? ""), clue: (w.clue ?? "").toString().trim() }))
      .filter((w) => w.word.length >= 3 && w.clue.length > 0)
      .filter((w) => {
        if (seen.has(w.word)) return false;
        seen.add(w.word);
        return true;
      });

    // If cluesOnly mode, ensure all user words present (fallback clue if AI missed)
    if (cluesOnly) {
      for (const u of userWords) {
        if (!seen.has(u.word)) {
          words.push({ word: u.word, clue: u.clue || "Foydalanuvchi qo'shgan so'z" });
          seen.add(u.word);
        }
      }
    }

    return new Response(JSON.stringify({ words }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
