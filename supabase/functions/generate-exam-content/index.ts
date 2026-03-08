import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface GenerationRequest {
  exam_type: "ielts_reading" | "ielts_writing" | "sat_reading" | "sat_rw";
  difficulty: string;
  topic?: string;
  count?: number;
  // SAT R&W specific
  domain?: string;
  skill?: string;
}

const SAT_RW_SYSTEM = `You are an elite Digital SAT Reading and Writing question designer. You create questions indistinguishable from real College Board questions.

ABSOLUTE RULES:
- Each question has a SHORT passage (60-120 words) + 1 question + 4 options
- Passages must be academic, scientific, historical, or literary — NEVER childish
- Language must be formal, nuanced, at a high-school junior/senior level
- Every wrong answer must be PLAUSIBLE — close in meaning but subtly wrong
- Questions must require CAREFUL READING — no guessing without reading the passage
- Do NOT copy from official SAT/College Board materials
- Do NOT mention SAT or College Board in passages

SKILL DEFINITIONS:
- Words in Context: A word/phrase in the passage is underlined or blanked. Student picks the best meaning.
- Text Structure and Purpose: Why did the author write this? What's the function of a sentence/paragraph?
- Cross-Text Connections: Two short texts are presented. How do they relate?
- Rhetorical Synthesis: Student must combine information from notes/bullets into a sentence.
- Transitions: Pick the best transition word/phrase between sentences.
- Central Ideas and Details: What's the main idea or a key detail?
- Command of Evidence: Which quote/data best supports a claim?
- Inferences: What can be logically concluded from the passage?
- Boundaries: Sentence boundaries — commas, semicolons, periods, fragments, run-ons.
- Form, Structure, and Sense: Subject-verb agreement, pronoun clarity, modifiers, parallelism.`;

const IELTS_SYSTEM_PROMPTS: Record<string, string> = {
  ielts_reading: `You are an expert IELTS Academic Reading test designer. Generate ORIGINAL exam-grade reading passages and questions.

PASSAGE RULES:
- 700-1000 words, academic tone, evidence-based arguments
- Advanced vocabulary with varied sentence lengths
- Topics: science, technology, history, sociology, environment, psychology, economics
- Must contain thesis, supporting evidence, counter-arguments, nuanced conclusions

QUESTION RULES:
- Questions MUST require inference, evidence evaluation, or logical reasoning
- NO trivial factual recall
- Distractors must be plausible
- Include mix: multiple_choice, true_false_not_given, sentence_completion
- Each question needs detailed explanation`,

  ielts_writing: `You are an expert IELTS Academic Writing examiner. Generate ORIGINAL writing prompts with model answers.

TASK 1: Describe data (graph/chart/table) — 150+ words, formal register
TASK 2: Argumentative/discussion essay — 250+ words, clear position, cohesive paragraphs

Quality: advanced vocabulary, complex grammar, proper hedging.`,
};

function buildSatRwPrompt(domain: string, skill: string, difficulty: string, batchSize: number): string {
  const diffLabel = difficulty === "1" ? "Easy" : difficulty === "2" ? "Easy-Medium" : difficulty === "3" ? "Medium" : difficulty === "4" ? "Medium-Hard" : "Hard";

  let skillInstructions = "";
  switch (skill) {
    case "Words in Context":
      skillInstructions = `The passage should contain a blank (______) where a word or phrase should go. The question asks: "Which choice completes the text with the most logical and precise word or phrase?" All 4 options must be real English words/phrases that COULD fit grammatically but only one fits the MEANING perfectly.`;
      break;
    case "Text Structure and Purpose":
      skillInstructions = `The question asks about the author's purpose, the function of a sentence, or the overall structure. Examples: "Which choice best states the main purpose of the text?" or "Which choice best describes the function of the underlined sentence?"`;
      break;
    case "Cross-Text Connections":
      skillInstructions = `Provide TWO short texts (Text 1 and Text 2) in the passage. The question asks how they relate — agreement, disagreement, one extending the other, etc. Example: "Based on the texts, how would the author of Text 2 most likely respond to the claim in Text 1?"`;
      break;
    case "Rhetorical Synthesis":
      skillInstructions = `The passage presents a set of research notes or bullet points. The question asks the student to pick the sentence that best uses the notes for a given purpose (e.g., "emphasize the difference between X and Y").`;
      break;
    case "Transitions":
      skillInstructions = `The passage has a blank where a transition word/phrase belongs. The question asks: "Which choice completes the text with the most logical transition?" Options are transition words like "However," "Furthermore," "In contrast," "For example," etc.`;
      break;
    case "Central Ideas and Details":
      skillInstructions = `The question asks about the main idea, a central claim, or a key supporting detail. Example: "Which choice best states the main idea of the text?"`;
      break;
    case "Command of Evidence":
      skillInstructions = `The question asks which choice from the passage best supports a given claim or conclusion. Can be textual evidence or quantitative (from a described table/chart).`;
      break;
    case "Inferences":
      skillInstructions = `The question asks what can be most reasonably inferred from the passage. The answer is NOT directly stated but logically follows from the text.`;
      break;
    case "Boundaries":
      skillInstructions = `The passage has a punctuation/boundary issue at a marked point. The question tests comma splices, semicolons, periods, colons, or fragments. Example: "Which choice completes the text so that it conforms to the conventions of Standard English?"`;
      break;
    case "Form, Structure, and Sense":
      skillInstructions = `The passage has a grammar issue at a marked point. Tests subject-verb agreement, pronoun reference, modifier placement, verb tense, or parallelism. Example: "Which choice completes the text so that it conforms to the conventions of Standard English?"`;
      break;
    default:
      skillInstructions = `Generate a standard SAT-style question for this skill.`;
  }

  return `Generate exactly ${batchSize} Digital SAT Reading and Writing questions.

DOMAIN: ${domain}
SKILL: ${skill}
DIFFICULTY: ${diffLabel} (Score Band ${difficulty})
SKILL-SPECIFIC INSTRUCTIONS: ${skillInstructions}

PASSAGE FORMAT:
- 60-120 words each
- Academic, scientific, literary, or historical content
- Formal register, appropriate for 16-18 year old students
- Each passage is DIFFERENT — vary topics widely (biology, art history, psychology, economics, linguistics, astronomy, political science, anthropology, etc.)

Return ONLY valid JSON (no markdown, no backticks):
{
  "questions": [
    {
      "passage_text": "The full passage text (60-120 words)",
      "passage_title": "Short descriptive title",
      "topic_category": "e.g., Biology, Art History, Psychology",
      "question_text": "The question",
      "options": ["A option", "B option", "C option", "D option"],
      "correct_answer": 0,
      "explanation": "2-3 sentence explanation of why the correct answer is right and why key distractors are wrong",
      "difficulty": "${diffLabel.split("-").pop()?.trim() || diffLabel}"
    }
  ]
}

CRITICAL: Generate EXACTLY ${batchSize} questions. Each must be unique, high-quality, and pass the quality gate. Make distractors VERY plausible.`;
}

function buildIeltsPrompt(examType: string, difficulty: string, topic?: string): string {
  const bandMap: Record<string, string> = {
    "5.5": "Band 5.5: Upper-intermediate",
    "6.5": "Band 6.5: Advanced",
    "7.5": "Band 7.5: Sophisticated",
    "8.5": "Band 8.5: Near-native",
  };
  const diffInstruction = bandMap[difficulty] || bandMap["6.5"];
  const topicStr = topic || "choose an appropriate academic topic";

  if (examType === "ielts_writing") {
    return `Generate 1 IELTS Writing exercise.
DIFFICULTY: ${diffInstruction}
TOPIC: ${topicStr}

Return valid JSON (no markdown):
{
  "passage": {
    "title": "string",
    "text": "The full writing prompt with data/scenario description",
    "word_count": number,
    "topic_category": "string",
    "vocabulary_level": "advanced",
    "reasoning_types": ["analytical"],
    "writing_task_type": "task1|task2",
    "writing_prompt": "The actual essay question",
    "writing_sample_answer": "Full model answer"
  },
  "questions": [
    {
      "question_text": "Assessment question",
      "question_type": "multiple_choice",
      "options": ["opt1", "opt2", "opt3", "opt4"],
      "correct_answer": 0,
      "explanation": "Why",
      "reasoning_type": "analytical"
    }
  ],
  "quality_check": { "passes": true }
}`;
  }

  return `Generate 1 reading passage with 10 questions.
DIFFICULTY: ${diffInstruction}
TOPIC: ${topicStr}

Return valid JSON (no markdown):
{
  "passage": {
    "title": "string",
    "text": "The full passage text (700-1000 words)",
    "word_count": number,
    "topic_category": "string",
    "vocabulary_level": "advanced",
    "reasoning_types": ["inference", "evidence_evaluation"]
  },
  "questions": [
    {
      "question_text": "string",
      "question_type": "multiple_choice",
      "options": ["opt1", "opt2", "opt3", "opt4"],
      "correct_answer": 0,
      "explanation": "Detailed explanation",
      "reasoning_type": "inference"
    }
  ],
  "quality_check": { "passes": true }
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
    const anthropicApiKey = Deno.env.get("ANTHROPIC_API_KEY")!;

    const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader! } },
    });
    const { data: { user } } = await supabaseUser.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const { data: isAdmin } = await supabaseAdmin.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) throw new Error("Admin access required");

    const body: GenerationRequest = await req.json();

    // ===== SAT R&W MODE =====
    if (body.exam_type === "sat_rw") {
      const domain = body.domain || "Craft and Structure";
      const skill = body.skill || "Words in Context";
      const difficulty = body.difficulty || "3";
      const count = Math.min(body.count || 10, 15); // max 15 per batch

      console.log(`Generating ${count} SAT R&W questions: ${domain} > ${skill} (Band ${difficulty})`);

      const prompt = buildSatRwPrompt(domain, skill, difficulty, count);

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash", // Use standard flash for exam quality (not lite)
          messages: [
            { role: "system", content: SAT_RW_SYSTEM },
            { role: "user", content: prompt },
          ],
          temperature: 0.85,
        }),
      });

      if (!aiResponse.ok) {
        const status = aiResponse.status;
        if (status === 429) {
          return new Response(JSON.stringify({ error: "Rate limited. Please try again later." }), {
            status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (status === 402) {
          return new Response(JSON.stringify({ error: "Credits exhausted." }), {
            status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const errText = await aiResponse.text();
        console.error("AI error:", status, errText);
        throw new Error(`AI error: ${status}`);
      }

      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content;
      if (!content) throw new Error("No AI response");

      let parsed;
      try {
        const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        parsed = JSON.parse(jsonStr);
      } catch (e) {
        console.error("JSON parse failed:", content.substring(0, 200));
        throw new Error("Failed to parse AI response");
      }

      if (!parsed.questions || !Array.isArray(parsed.questions)) {
        throw new Error("No questions array in response");
      }

      const results: any[] = [];
      const scoreBand = parseInt(difficulty) || 3;
      const diffLabel = scoreBand <= 2 ? "Easy" : scoreBand === 3 ? "Medium" : "Hard";

      for (const q of parsed.questions) {
        if (!q.passage_text || !q.question_text || !q.options || q.options.length !== 4) {
          console.log("Skipping invalid question:", q.question_text?.substring(0, 50));
          continue;
        }

        const wordCount = q.passage_text.split(/\s+/).length;
        if (wordCount < 30) {
          console.log("Passage too short, skipping");
          continue;
        }

        // Insert passage (one per question for SAT R&W)
        const { data: passage, error: passageError } = await supabaseAdmin
          .from("exam_passages")
          .insert({
            exam_type: "sat_reading",
            section: "English",
            title: q.passage_title || `SAT ${skill} Question`,
            passage_text: q.passage_text,
            word_count: wordCount,
            topic_category: q.topic_category || "General Academic",
            difficulty_level: diffLabel,
            estimated_reading_time_minutes: 1,
            vocabulary_level: "advanced",
            reasoning_types: [skill.toLowerCase().replace(/\s+/g, "_")],
            sat_difficulty: scoreBand,
          })
          .select()
          .single();

        if (passageError) {
          console.error("Passage insert error:", passageError);
          continue;
        }

        // Insert question
        const correctAnswer = typeof q.correct_answer === "number" ? q.correct_answer : parseInt(q.correct_answer) || 0;
        const { error: qError } = await supabaseAdmin.from("exam_questions").insert({
          passage_id: passage.id,
          question_text: q.question_text,
          question_type: "multiple_choice",
          options: q.options,
          correct_answer: correctAnswer,
          explanation: q.explanation || "No explanation provided.",
          reasoning_type: skill.toLowerCase().replace(/\s+/g, "_"),
          order_index: 0,
          domain: domain,
          skill: skill,
          difficulty: q.difficulty || diffLabel,
          score_band: scoreBand,
        });

        if (qError) {
          console.error("Question insert error:", qError);
          // Clean up orphan passage
          await supabaseAdmin.from("exam_passages").delete().eq("id", passage.id);
          continue;
        }

        results.push({ passage_id: passage.id, title: passage.title });
      }

      console.log(`Successfully generated ${results.length} SAT R&W questions`);

      return new Response(JSON.stringify({ success: true, generated: results, count: results.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ===== IELTS / LEGACY SAT MODE =====
    const systemPrompt = IELTS_SYSTEM_PROMPTS[body.exam_type] || IELTS_SYSTEM_PROMPTS.ielts_reading;
    const count = body.count || 1;
    const results: any[] = [];

    for (let i = 0; i < count; i++) {
      let attempts = 0;
      let generated = null;

      while (attempts < 3 && !generated) {
        attempts++;
        console.log(`Generating ${body.exam_type} passage ${i + 1}, attempt ${attempts}...`);

        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash", // Use standard flash for exam quality (not lite)
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: buildIeltsPrompt(body.exam_type, body.difficulty, body.topic) },
            ],
            temperature: 0.8,
          }),
        });

        if (!aiResponse.ok) {
          const status = aiResponse.status;
          if (status === 429) {
            return new Response(JSON.stringify({ error: "Rate limited." }), {
              status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          if (status === 402) {
            return new Response(JSON.stringify({ error: "Credits exhausted." }), {
              status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          console.error("AI error:", status);
          continue;
        }

        const aiData = await aiResponse.json();
        const content = aiData.choices?.[0]?.message?.content;
        if (!content) continue;

        let parsed;
        try {
          const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
          parsed = JSON.parse(jsonStr);
        } catch {
          continue;
        }

        if (parsed.quality_check?.passes === false) continue;
        if (!parsed.questions || parsed.questions.length < 3) continue;

        const wordCount = parsed.passage.text.split(/\s+/).length;
        if (body.exam_type === "ielts_reading" && wordCount < 500) continue;

        generated = parsed;
      }

      if (!generated) continue;

      const wordCount = generated.passage.text.split(/\s+/).length;
      const readingTime = Math.round((wordCount / 200) * 10) / 10;

      const { data: passage, error: passageError } = await supabaseAdmin
        .from("exam_passages")
        .insert({
          exam_type: body.exam_type,
          section: body.exam_type === "ielts_writing" ? "Writing" : "Reading",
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

      const questionsToInsert = generated.questions
        .filter((q: any) => typeof q.correct_answer === "number" || !isNaN(parseInt(q.correct_answer)))
        .map((q: any, idx: number) => ({
          passage_id: passage.id,
          question_text: q.question_text,
          question_type: q.question_type || "multiple_choice",
          options: Array.isArray(q.options) ? q.options : [],
          correct_answer: typeof q.correct_answer === "number" ? q.correct_answer : parseInt(q.correct_answer),
          explanation: q.explanation || "No explanation provided.",
          reasoning_type: q.reasoning_type || "inference",
          order_index: idx,
          domain: "Reading Comprehension",
          skill: q.question_type || "Multiple Choice",
          difficulty: body.difficulty,
        }));

      const { error: questionsError } = await supabaseAdmin.from("exam_questions").insert(questionsToInsert);
      if (questionsError) console.error("Insert questions error:", questionsError);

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
