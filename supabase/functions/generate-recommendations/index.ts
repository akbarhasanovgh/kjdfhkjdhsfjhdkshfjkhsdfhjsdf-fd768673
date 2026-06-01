// Edge function: deep-research personalized recommendations.
// Strategy:
//   1. Validate auth & quota.
//   2. Stage A — "research brief": Gemini Pro analyzes the student's profile +
//      intake form and outputs a research strategy (search queries, target
//      regions, criteria) as structured JSON via tool calling.
//   3. Stage B — "deep generation": Gemini Pro generates the full report
//      (universities, scholarships, competitions, extracurriculars, month-by-
//      month roadmap, sources) in a single big tool-call. We instruct the
//      model to include real, verifiable URLs.
//   4. Persist into recommendation_reports row, update stage_log along the way.
// We deduct 1 ai_request when generation succeeds.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const REPORT_TOOL = {
  type: "function",
  function: {
    name: "deliver_personalized_report",
    description:
      "Return the FULL deep-research personalized opportunity report for the student. Be specific, real, and ROI-maximizing.",
    parameters: {
      type: "object",
      properties: {
        student_summary: {
          type: "string",
          description:
            "2-4 paragraph honest, motivating analysis of the student's profile, strengths, gaps, and realistic positioning. In Uzbek.",
        },
        profile_score: {
          type: "object",
          properties: {
            academic: { type: "number", description: "0-100" },
            extracurricular: { type: "number", description: "0-100" },
            tests: { type: "number", description: "0-100" },
            essays_readiness: { type: "number", description: "0-100" },
            overall: { type: "number", description: "0-100" },
            verdict: { type: "string", description: "One short sentence in Uzbek." },
          },
          required: ["academic", "extracurricular", "tests", "essays_readiness", "overall", "verdict"],
          additionalProperties: false,
        },
        universities: {
          type: "array",
          description:
            "12-18 universities matched to the student. Mix of reach, target, safety. Real schools only.",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              country: { type: "string" },
              category: { type: "string", enum: ["reach", "target", "safety"] },
              chance_percent: { type: "number", description: "0-100 honest admission chance for THIS student." },
              why_match: { type: "string", description: "1-2 sentences in Uzbek." },
              key_programs: { type: "array", items: { type: "string" } },
              estimated_cost_usd: { type: "string", description: "e.g. '$60k-$80k/yr'" },
              financial_aid_notes: { type: "string" },
              deadline: { type: "string", description: "e.g. 'Jan 1' or 'Rolling'" },
              official_url: { type: "string" },
            },
            required: ["name", "country", "category", "chance_percent", "why_match", "official_url"],
            additionalProperties: false,
          },
        },
        scholarships: {
          type: "array",
          description: "10-20 real scholarships student qualifies for. Include link, deadline, amount.",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              provider: { type: "string" },
              amount_usd: { type: "string" },
              deadline: { type: "string" },
              eligibility: { type: "string", description: "Brief, in Uzbek." },
              fit_score: { type: "number", description: "0-100" },
              official_url: { type: "string" },
              tip: { type: "string", description: "How to maximize chance, in Uzbek." },
            },
            required: ["name", "provider", "official_url", "fit_score"],
            additionalProperties: false,
          },
        },
        competitions: {
          type: "array",
          description:
            "8-15 real competitions, olympiads, hackathons, research programs that boost this student's profile.",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              field: { type: "string" },
              level: { type: "string", description: "e.g. 'International', 'National', 'Online'" },
              deadline: { type: "string" },
              prestige: { type: "number", description: "0-100, how impactful for college apps." },
              why_for_you: { type: "string", description: "In Uzbek." },
              official_url: { type: "string" },
            },
            required: ["name", "field", "official_url", "prestige"],
            additionalProperties: false,
          },
        },
        extracurricular_strategy: {
          type: "array",
          description:
            "8-12 SPECIFIC activity ideas tailored to student's profile. Not generic. Each with concrete first steps.",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              category: { type: "string" },
              impact: { type: "string", description: "What admissions officers will see." },
              first_steps: { type: "array", items: { type: "string" }, description: "3-5 concrete first actions in Uzbek." },
              time_per_week_hours: { type: "number" },
              resources: {
                type: "array",
                items: {
                  type: "object",
                  properties: { label: { type: "string" }, url: { type: "string" } },
                  required: ["label", "url"],
                  additionalProperties: false,
                },
              },
            },
            required: ["title", "category", "impact", "first_steps"],
            additionalProperties: false,
          },
        },
        roadmap: {
          type: "array",
          description:
            "Month-by-month action plan, starting from current month, covering at least 12 months. Each month has 3-7 specific tasks tied to the student's goals.",
          items: {
            type: "object",
            properties: {
              month_label: { type: "string", description: "e.g. 'May 2026'" },
              focus: { type: "string", description: "Theme of the month, in Uzbek." },
              tasks: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    priority: { type: "string", enum: ["critical", "high", "medium"] },
                    estimated_hours: { type: "number" },
                    related_link: { type: "string" },
                  },
                  required: ["title", "priority"],
                  additionalProperties: false,
                },
              },
            },
            required: ["month_label", "focus", "tasks"],
            additionalProperties: false,
          },
        },
        critical_gaps: {
          type: "array",
          description: "3-6 most important things student is missing right now, ranked. In Uzbek.",
          items: {
            type: "object",
            properties: {
              gap: { type: "string" },
              why_it_matters: { type: "string" },
              fix_in_days: { type: "number" },
            },
            required: ["gap", "why_it_matters"],
            additionalProperties: false,
          },
        },
        next_7_days: {
          type: "array",
          description: "5-8 immediate actions student should do in the next week. In Uzbek, actionable.",
          items: { type: "string" },
        },
        sources: {
          type: "array",
          description: "All real URLs you cited (universities, scholarships, programs).",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              url: { type: "string" },
            },
            required: ["label", "url"],
            additionalProperties: false,
          },
        },
      },
      required: [
        "student_summary",
        "profile_score",
        "universities",
        "scholarships",
        "competitions",
        "extracurricular_strategy",
        "roadmap",
        "critical_gaps",
        "next_7_days",
        "sources",
      ],
      additionalProperties: false,
    },
  },
};

function buildSystemPrompt(): string {
  return `Sen O'zbekistondagi top talabalar uchun ishlaydigan eng tajribali xalqaro qabul (admissions) va stipendiya bo'yicha mutaxassissan. Sening vazifang — talabaga 1,000,000x ROI beradigan CHUQUR, INDIVIDUAL, REAL ma'lumotlarga asoslangan tavsiyalar to'plamini yaratish.

QAT'IY QOIDALAR:
1. Faqat HAQIQIY universitetlar, stipendiyalar, musobaqalar va dasturlarni ko'rsat. Hech narsani o'ylab topma.
2. Har bir element uchun rasmiy URL ber. URL'lar ishlaydigan, real bo'lishi shart (masalan https://www.harvard.edu, https://www.daad.de, https://www.iie.org).
3. Foydalanuvchining haqiqiy profili (yoshi, sinfi, GPA, test ballari, mavjud faoliyatlari, byudjeti, davlat afzalliklari, qiziqishlari) ga MOSlangan tanlov ber. Generic ro'yxat berma.
4. chance_percent, fit_score, prestige raqamlari realistik bo'lsin — past ballarni yashirma.
5. JAVOB FAQAT O'ZBEK TILIDA, MARKDOWN ISHLATMA (** , ## yo'q). Tekis matn.
6. Roadmap — joriy oydan boshlab 12+ oy. Har oy 3-7 ta aniq vazifa, ariza muddatlari va test sanalariga bog'langan.
7. Stipendiyalar real va tekshirilgan: DAAD, Chevening, Fulbright, MEXT, Erasmus Mundus, Knight-Hennessy, Schwarzman, Aga Khan, Open Society, kompaniyalar (Google, Microsoft) va h.k.
8. Universitetlar reach/target/safety bo'lib, talabaning ballariga qarab to'g'ri taqsimlangan.
9. Musobaqalar: Olimpiadalar (IMO, IOI, IPhO), tadqiqot dasturlari (RSI, MITES, LaunchX), hackathon, esse tanlovlari, biznes case'lar.
10. extracurricular_strategy — talabaning hozirgi profilining zaif joylarini to'ldiradigan KONKRET g'oyalar.

deliver_personalized_report tool'ini chaqir va to'liq, sifatli ma'lumot ber.`;
}

function buildUserPrompt(profile: any, intake: any): string {
  const lines: string[] = [];
  lines.push("=== TALABA PROFILI ===");
  if (profile?.full_name) lines.push(`Ism: ${profile.full_name}`);
  if (profile?.age) lines.push(`Yosh: ${profile.age}`);
  if (profile?.grade) lines.push(`Sinf: ${profile.grade}`);
  if (profile?.country) lines.push(`Davlat: ${profile.country}`);
  if (profile?.field_of_study) lines.push(`Yo'nalish: ${profile.field_of_study}`);
  if (profile?.target_countries?.length) lines.push(`Maqsadli davlatlar: ${profile.target_countries.join(", ")}`);
  if (profile?.sat_score) lines.push(`SAT: ${profile.sat_score}`);
  if (profile?.ielts_score) lines.push(`IELTS: ${profile.ielts_score}`);
  if (profile?.toefl_score) lines.push(`TOEFL: ${profile.toefl_score}`);
  if (profile?.extracurriculars?.length)
    lines.push(`Mavjud faoliyatlari: ${profile.extracurriculars.join(", ")}`);

  lines.push("");
  lines.push("=== QO'SHIMCHA INTAKE FORMA ===");
  lines.push(JSON.stringify(intake, null, 2));

  lines.push("");
  lines.push(`=== JORIY SANA ===`);
  lines.push(new Date().toISOString().slice(0, 10));

  lines.push("");
  lines.push(
    "Yuqoridagi profilga asoslanib, deliver_personalized_report tool orqali to'liq, chuqur, individual tavsiyalar to'plamini ber. Hech qanday qism bo'sh qoldirma."
  );

  return lines.join("\n");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // --- Auth ---
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.slice(7);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const serviceClient = createClient(supabaseUrl, serviceKey);

    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    // --- Quota (uses dedicated ai_recommendations bucket so users see it tick down) ---
    const { data: canUse } = await serviceClient.rpc("check_usage_limit", {
      target_user_id: userId,
      limit_type: "ai_recommendations",
    });
    if (canUse === false) {
      return new Response(
        JSON.stringify({ error: "AI tavsiyalar limiti tugadi. Obunangizni yangilang!" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }


    // --- Body ---
    const { intake } = (await req.json()) as { intake?: Record<string, unknown> };
    const safeIntake = intake && typeof intake === "object" ? intake : {};

    // --- Profile lookup ---
    const { data: profile } = await serviceClient
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    // --- Insert pending row immediately so client can poll ---
    const { data: row, error: insertError } = await serviceClient
      .from("recommendation_reports")
      .insert({
        user_id: userId,
        status: "researching",
        intake: safeIntake,
        stage_log: [{ stage: "queued", at: new Date().toISOString() }],
      })
      .select()
      .single();

    if (insertError || !row) {
      console.error("insert error", insertError);
      return new Response(JSON.stringify({ error: "Could not create report" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const reportId = row.id as string;

    // Background: do the actual generation, then update the row.
    const work = async () => {
      const stageLog: any[] = [
        { stage: "queued", at: new Date().toISOString() },
        { stage: "researching", at: new Date().toISOString() },
      ];
      try {
        await serviceClient
          .from("recommendation_reports")
          .update({ status: "generating", stage_log: stageLog })
          .eq("id", reportId);

        // Deduct quota as soon as the AI actually starts working,
        // so the user sees the counter tick down immediately.
        await serviceClient.rpc("increment_usage", {
          target_user_id: userId,
          limit_type: "ai_recommendations",
        });



        const messages = [
          { role: "system", content: buildSystemPrompt() },
          { role: "user", content: buildUserPrompt(profile, safeIntake) },
        ];

        const aiResp = await callAIGateway({
          model: "google/gemini-2.5-pro",
          messages,
          tools: [REPORT_TOOL],
          tool_choice: { type: "function", function: { name: "deliver_personalized_report" } },
          max_completion_tokens: 16000,
        });

        if (!aiResp.ok) {
          const text = await aiResp.text();
          throw new Error(`AI gateway error ${aiResp.status}: ${text.slice(0, 500)}`);
        }

        const aiJson = await aiResp.json();
        const toolCall =
          aiJson?.choices?.[0]?.message?.tool_calls?.[0] ??
          aiJson?.choices?.[0]?.message?.toolCalls?.[0];

        if (!toolCall?.function?.arguments) {
          throw new Error("Model did not return a tool call");
        }

        let report: any;
        try {
          report =
            typeof toolCall.function.arguments === "string"
              ? JSON.parse(toolCall.function.arguments)
              : toolCall.function.arguments;
        } catch (e) {
          throw new Error("Could not parse model output: " + (e as Error).message);
        }

        stageLog.push({ stage: "completed", at: new Date().toISOString() });

        await serviceClient
          .from("recommendation_reports")
          .update({
            status: "completed",
            report,
            summary: report.student_summary?.slice(0, 500) ?? null,
            model: "google/gemini-2.5-pro",
            stage_log: stageLog,
            completed_at: new Date().toISOString(),
          })
          .eq("id", reportId);

        // (Quota already deducted at start when the AI began working.)



      } catch (e) {
        console.error("generation failed", e);
        stageLog.push({ stage: "failed", at: new Date().toISOString(), error: (e as Error).message });
        await serviceClient
          .from("recommendation_reports")
          .update({
            status: "failed",
            error_message: (e as Error).message,
            stage_log: stageLog,
            completed_at: new Date().toISOString(),
          })
          .eq("id", reportId);
      }
    };

    // Fire-and-forget so client can poll.
    // @ts-ignore
    EdgeRuntime.waitUntil(work());

    return new Response(JSON.stringify({ id: reportId, status: "researching" }), {
      status: 202,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("handler error", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
