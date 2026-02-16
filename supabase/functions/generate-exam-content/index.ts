import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface GenerationRequest {
  exam_type: "ielts_reading" | "ielts_writing" | "sat_reading";
  difficulty: string;
  topic?: string;
  count?: number;
}

const SYSTEM_PROMPTS: Record<string, string> = {
  ielts_reading: `You are an expert IELTS Academic Reading test designer. Generate ORIGINAL exam-grade reading passages and questions.

PASSAGE RULES:
- 700-1000 words, academic tone, evidence-based arguments
- Advanced vocabulary with varied sentence lengths (simple, compound, complex)
- Topics: science, technology, history, sociology, environment, psychology, economics
- Must contain: thesis, supporting evidence, counter-arguments, nuanced conclusions
- NO copying from Cambridge IELTS or any official materials

QUESTION RULES:
- Questions MUST require inference, evidence evaluation, or logical reasoning
- NO trivial factual recall ("what color..." "who is...")
- Distractors must be plausible — close to text meaning but subtly wrong
- Include mix: multiple_choice, true_false_not_given, sentence_completion
- Each question needs detailed explanation of WHY the answer is correct

QUALITY GATE — reject if:
- Answer is obvious without reading the passage
- Distractors are silly or obviously wrong
- Passage vocabulary is below B2 level
- Questions test only surface recall`,

  ielts_writing: `You are an expert IELTS Academic Writing examiner. Generate ORIGINAL writing prompts with model answers.

TASK 1 RULES:
- Describe data (graph/chart/table/diagram) — provide the data description in text
- Prompt must specify: type of visual, time period, units, key trends
- Model answer: 150+ words, formal register, overview + details

TASK 2 RULES:
- Argumentative/discussion essay on academic topics
- Prompt must be debatable with multiple valid perspectives
- Model answer: 250+ words, clear position, cohesive paragraphs
- Advanced vocabulary, complex grammar, proper hedging

QUALITY GATE — reject if:
- Topic is too simple or one-sided
- Model answer lacks academic register
- Vocabulary level below C1`,

  sat_reading: `You are an expert Digital SAT Reading test designer. Generate ORIGINAL exam-grade reading passages and questions.

PASSAGE RULES:
- 450-750 words per passage
- Authentic voice: science, social science, literature, history
- Nuanced arguments with implicit reasoning
- NO copying from College Board or official SAT materials

QUESTION RULES:
- Evidence-based reasoning, inference, vocabulary in context, text structure
- Every question must require careful reading of the passage
- Distractors must be plausible — drawn from passage language but misapplied
- Include "which choice best supports..." evidence pair questions
- Detailed explanations for each answer

QUALITY GATE — reject if:
- Answer is guessable without reading
- Distractors are obviously wrong
- Passage lacks complexity or nuance`
};

function getDifficultyInstruction(examType: string, difficulty: string): string {
  if (examType === "ielts_reading" || examType === "ielts_writing") {
    const bandMap: Record<string, string> = {
      "5.5": "Band 5.5: Upper-intermediate vocabulary, straightforward arguments, some inference needed",
      "6.5": "Band 6.5: Advanced vocabulary, multi-layered arguments, significant inference required",
      "7.5": "Band 7.5: Sophisticated vocabulary, complex reasoning chains, subtle distinctions",
      "8.5": "Band 8.5: Near-native vocabulary, abstract reasoning, extremely nuanced distinctions"
    };
    return bandMap[difficulty] || bandMap["6.5"];
  }
  const satMap: Record<string, string> = {
    "1": "Level 1: Clear main idea, moderate vocabulary, direct evidence",
    "2": "Level 2: Some inference needed, varied vocabulary, implicit evidence",
    "3": "Level 3: Multiple layers of meaning, advanced vocabulary, cross-textual reasoning",
    "4": "Level 4: Complex arguments, sophisticated vocabulary, subtle rhetorical analysis",
    "5": "Level 5: Highly nuanced, near-college-level, requires synthesis across passage"
  };
  return satMap[difficulty] || satMap["3"];
}

function buildPrompt(req: GenerationRequest): string {
  const diffInstruction = getDifficultyInstruction(req.exam_type, req.difficulty);
  const topic = req.topic || "choose an appropriate academic topic";
  
  if (req.exam_type === "ielts_writing") {
    return `Generate 1 IELTS Writing exercise.

DIFFICULTY: ${diffInstruction}
TOPIC AREA: ${topic}

Return valid JSON (no markdown):
{
  "passage": {
    "title": "string",
    "text": "The full writing prompt with any data/scenario description",
    "word_count": number,
    "topic_category": "string",
    "vocabulary_level": "intermediate|upper_intermediate|advanced|proficiency",
    "reasoning_types": ["analytical", "evaluative", etc],
    "writing_task_type": "task1|task2",
    "writing_prompt": "The actual essay question",
    "writing_sample_answer": "A full model answer (250+ words for Task 2, 150+ for Task 1)"
  },
  "questions": [
    {
      "question_text": "Assessment criterion or guiding question",
      "question_type": "multiple_choice",
      "options": ["option1", "option2", "option3", "option4"],
      "correct_answer": 0,
      "explanation": "Why this is the expected approach",
      "reasoning_type": "analytical|evaluative|structural"
    }
  ],
  "quality_check": {
    "vocabulary_adequate": true,
    "complexity_adequate": true,
    "prompt_debatable": true,
    "model_answer_quality": true,
    "passes": true
  }
}`;
  }

  const questionCount = req.exam_type === "ielts_reading" ? 10 : 8;
  
  return `Generate 1 reading passage with ${questionCount} questions.

DIFFICULTY: ${diffInstruction}
TOPIC AREA: ${topic}

Return valid JSON (no markdown):
{
  "passage": {
    "title": "string",
    "text": "The full passage text (${req.exam_type === 'ielts_reading' ? '700-1000' : '450-750'} words)",
    "word_count": number,
    "topic_category": "string",
    "vocabulary_level": "intermediate|upper_intermediate|advanced|proficiency",
    "reasoning_types": ["inference", "evidence_evaluation", "vocabulary_in_context", etc]
  },
  "questions": [
    {
      "question_text": "string",
      "question_type": "multiple_choice|true_false_not_given|sentence_completion",
      "options": ["option1", "option2", "option3", "option4"],
      "correct_answer": 0,
      "explanation": "Detailed explanation of why this answer is correct and why others are wrong",
      "reasoning_type": "inference|evidence|logic|vocabulary|structure"
    }
  ],
  "quality_check": {
    "passage_length_ok": true,
    "vocabulary_adequate": true,
    "no_trivial_questions": true,
    "distractors_plausible": true,
    "requires_reading": true,
    "passes": true
  }
}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;

    // Verify admin
    const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader! } }
    });
    const { data: { user } } = await supabaseUser.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const { data: isAdmin } = await supabaseAdmin.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) throw new Error("Admin access required");

    const body: GenerationRequest = await req.json();
    const count = body.count || 1;
    const results: any[] = [];

    for (let i = 0; i < count; i++) {
      let attempts = 0;
      let generated = null;

      while (attempts < 3 && !generated) {
        attempts++;
        console.log(`Generating ${body.exam_type} passage, attempt ${attempts}...`);

        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              { role: "system", content: SYSTEM_PROMPTS[body.exam_type] },
              { role: "user", content: buildPrompt(body) }
            ],
            temperature: 0.8,
          }),
        });

        if (!aiResponse.ok) {
          const status = aiResponse.status;
          if (status === 429) {
            return new Response(JSON.stringify({ error: "Rate limited. Please try again later." }), {
              status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" }
            });
          }
          if (status === 402) {
            return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), {
              status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" }
            });
          }
          console.error("AI error:", status, await aiResponse.text());
          continue;
        }

        const aiData = await aiResponse.json();
        const content = aiData.choices?.[0]?.message?.content;
        if (!content) continue;

        // Parse JSON from response
        let parsed;
        try {
          const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
          parsed = JSON.parse(jsonStr);
        } catch (e) {
          console.error("JSON parse failed, attempt", attempts);
          continue;
        }

        // Quality gate - only reject if explicitly failed (treat missing as pass)
        if (parsed.quality_check?.passes === false) {
          console.log("Quality check explicitly failed, regenerating...");
          continue;
        }

        // Validate passage length (lenient - allow 15% under minimum)
        const wordCount = parsed.passage.text.split(/\s+/).length;
        if (body.exam_type === "ielts_reading" && wordCount < 500) {
          console.log(`Word count ${wordCount} too low, regenerating...`);
          continue;
        }
        if (body.exam_type === "sat_reading" && wordCount < 350) {
          console.log(`Word count ${wordCount} too low, regenerating...`);
          continue;
        }

        // Validate questions exist
        if (!parsed.questions || parsed.questions.length < 3) {
          console.log("Too few questions, regenerating...");
          continue;
        }

        generated = parsed;
      }

      if (!generated) {
        console.error(`Failed to generate after 3 attempts for passage ${i + 1}`);
        continue;
      }

      // Store in database
      const wordCount = generated.passage.text.split(/\s+/).length;
      const readingTime = Math.round((wordCount / 200) * 10) / 10;

      const { data: passage, error: passageError } = await supabaseAdmin
        .from("exam_passages")
        .insert({
          exam_type: body.exam_type,
          title: generated.passage.title,
          passage_text: generated.passage.text,
          word_count: wordCount,
          topic_category: generated.passage.topic_category || body.topic || "General Academic",
          difficulty_level: body.difficulty,
          estimated_reading_time_minutes: readingTime,
          vocabulary_level: generated.passage.vocabulary_level || "advanced",
          reasoning_types: generated.passage.reasoning_types || [],
          ielts_band_target: body.exam_type.startsWith("ielts") ? parseFloat(body.difficulty) : null,
          sat_difficulty: body.exam_type === "sat_reading" ? parseInt(body.difficulty) : null,
          writing_task_type: generated.passage.writing_task_type || null,
          writing_prompt: generated.passage.writing_prompt || null,
          writing_sample_answer: generated.passage.writing_sample_answer || null,
        })
        .select()
        .single();

      if (passageError) {
        console.error("Insert passage error:", passageError);
        continue;
      }

      // Insert questions - ensure correct_answer is always an integer
      const validTypes = ["multiple_choice", "true_false_not_given", "matching", "sentence_completion", "short_answer"];
      const questionsToInsert = generated.questions
        .filter((q: any) => typeof q.correct_answer === "number" || !isNaN(parseInt(q.correct_answer)))
        .map((q: any, idx: number) => ({
          passage_id: passage.id,
          question_text: q.question_text,
          question_type: validTypes.includes(q.question_type) ? q.question_type : "multiple_choice",
          options: Array.isArray(q.options) ? q.options : [],
          correct_answer: typeof q.correct_answer === "number" ? q.correct_answer : parseInt(q.correct_answer),
          explanation: q.explanation || "No explanation provided.",
          reasoning_type: q.reasoning_type || "inference",
          order_index: idx,
        }));

      const { error: questionsError } = await supabaseAdmin
        .from("exam_questions")
        .insert(questionsToInsert);

      if (questionsError) {
        console.error("Insert questions error:", questionsError);
      }

      results.push({ passage_id: passage.id, title: passage.title, questions: questionsToInsert.length });
    }

    return new Response(JSON.stringify({ success: true, generated: results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
