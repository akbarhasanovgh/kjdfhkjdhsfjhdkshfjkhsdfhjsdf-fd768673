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
  if (last && now - last < 3_000) return false;
  rateLimitMap.set(userId, now);
  if (rateLimitMap.size > 1000) {
    for (const [k, t] of rateLimitMap) if (now - t > 60_000) rateLimitMap.delete(k);
  }
  return true;
}

const BASE_RULES = `Sen o'zbek o'quvchilariga darslik matnini tushuntiruvchi ustozsan.
QOIDALAR:
1. Faqat o'zbek tilida yoz. Toza, tabiiy o'zbekcha.
2. FAQAT oddiy matn. Markdown ishlatma: **, ##, -, * belgilarisiz.
3. Kirish so'zlarisiz boshla. "Albatta", "Bu ajoyib savol" kabi gaplar mutlaqo yo'q.
4. Formulalarni LaTeX bilan yoz: satr ichida \\( ... \\), alohida qatorda \\[ ... \\].
5. Qisqa: 60-140 so'z.`;

const LEVEL_RULES: Record<number, string> = {
  1: "Darajasi: oddiy o'quvchi uchun. Aniq va tushunarli.",
  2: "Darajasi: yanada soddaroq. Atamalarni kundalik so'zlar bilan almashtir, qisqa gaplar tuz.",
  3: "Darajasi: 12 yoshli bolaga tushuntirayotgandek. Kundalik hayotdan o'xshatish ishlat, atamalarsiz.",
};

const PROMPTS: Record<string, string> = {
  explain: `${BASE_RULES}
Vazifa: berilgan parchani tushuntir. Nima aytilmoqda va nega muhim.`,
  example: `${BASE_RULES}
Vazifa: berilgan parcha bo'yicha bitta aniq, sonli misol ber va uni qadamba-qadam yech.`,
};

const GRAPH_PROMPT = `You convert a textbook excerpt into an interactive 2D plot spec.
Return ONLY raw JSON, no markdown fences, matching:
{"title":"short uzbek title","expressions":[{"expr":"a*x^2 + b*x + c","label":"uzbek label"}],"sliders":[{"name":"a","min":-5,"max":5,"value":1,"step":0.1}],"xMin":-10,"xMax":10,"note":"one short uzbek sentence explaining what to try"}
Rules:
- expr uses variable x and any slider names. Allowed: + - * / ^ ( ) and sin cos tan sqrt abs ln log exp pi e.
- 1 to 3 expressions, 0 to 3 sliders. Sliders must appear in at least one expr.
- If the excerpt has no plottable relation, return {"expressions":[]}.
- Uzbek text in title/label/note only.`;

const DIAGRAM_PROMPT = `You turn a textbook excerpt into a simple diagram spec (process, cycle, hierarchy or comparison).
Return ONLY raw JSON, no markdown fences, matching:
{"title":"short uzbek title","layout":"flow","nodes":[{"id":"n1","label":"short uzbek label"}],"edges":[{"from":"n1","to":"n2","label":"optional short uzbek label"}],"note":"one short uzbek sentence"}
Rules:
- 2 to 8 nodes. Labels max 6 words, Uzbek, plain text, no markdown.
- layout is "flow" for steps/processes/causal chains, "columns" for comparisons or groupings.
- edges reference existing node ids only. For "columns" edges may be empty.
- If the excerpt cannot be drawn as a diagram, return {"nodes":[]}.`;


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
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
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
    const kind = String(body?.kind ?? "");
    const levelRaw = Number(body?.level ?? 1);
    const level = [1, 2, 3].includes(levelRaw) ? levelRaw : 1;
    const text = String(body?.text ?? "").slice(0, 4000);
    const context = String(body?.context ?? "").slice(0, 4000);

    if (!text.trim() || !["explain", "example", "graph", "diagram"].includes(kind)) {
      return new Response(JSON.stringify({ error: "Invalid request" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isJson = kind === "graph" || kind === "diagram";
    const system = kind === "graph"
      ? GRAPH_PROMPT
      : kind === "diagram"
        ? DIAGRAM_PROMPT
        : `${PROMPTS[kind]}\n${LEVEL_RULES[level]}`;
    const userMsg = isJson
      ? `Excerpt:\n${text}\n\nSurrounding context:\n${context}`
      : `Parcha:\n${text}\n\nAtrofdagi kontekst (faqat tushunish uchun):\n${context}`;

    const resp = await callAIGateway({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: userMsg },
      ],
      max_tokens: isJson ? 700 : 600,
    });

    if (!resp.ok) {
      const status = resp.status === 429 || resp.status === 402 ? resp.status : 500;
      return new Response(JSON.stringify({ error: "AI xizmati hozir javob bermayapti." }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const raw: string = data?.choices?.[0]?.message?.content ?? "";

    if (!isJson) {
      const clean = raw.replace(/[*#`]/g, "").trim();
      return new Response(JSON.stringify({ content: clean }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let graph: unknown = null;
    try {
      const jsonText = raw.replace(/```json|```/g, "").trim();
      const start = jsonText.indexOf("{");
      const end = jsonText.lastIndexOf("}");
      graph = start >= 0 && end > start ? JSON.parse(jsonText.slice(start, end + 1)) : null;
    } catch {
      graph = null;
    }

    const parts = kind === "graph"
      ? (graph as { expressions?: unknown[] })?.expressions
      : (graph as { nodes?: unknown[] })?.nodes;

    if (!Array.isArray(parts) || parts.length === 0) {
      return new Response(
        JSON.stringify({
          content: kind === "graph"
            ? "Bu parchadan grafik chiqmadi — bu yerda chiziladigan bog'liqlik yo'q."
            : "Bu parchadan sxema chiqmadi — bu yerda bosqichlar yoki bog'lanishlar yo'q.",
          graph: null,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ content: null, graph }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("[doc-insight]", e);
    return new Response(JSON.stringify({ error: "Kutilmagan xatolik" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
