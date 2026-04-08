import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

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

    // Get next test number
    const { count } = await supabase
      .from("ielts_practice_tests")
      .select("*", { count: "exact", head: true });
    const testNumber = (count || 0) + 1;

    // Create test record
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

    // Generate content based on section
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

    // Mark as ready
    await supabase.from("ielts_practice_tests").update({ status: "ready" }).eq("id", test.id);

    return new Response(JSON.stringify({ success: true, test_id: test.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-ielts-test error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function callAI(prompt: string, systemPrompt: string, apiKey: string): Promise<string> {
  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.8,
    }),
  });

  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`AI error ${resp.status}: ${t}`);
  }

  const data = await resp.json();
  return data.choices?.[0]?.message?.content || "";
}

async function callAIStructured(prompt: string, systemPrompt: string, apiKey: string, toolDef: any): Promise<any> {
  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      tools: [{ type: "function", function: toolDef }],
      tool_choice: { type: "function", function: { name: toolDef.name } },
      temperature: 0.7,
    }),
  });

  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`AI structured error ${resp.status}: ${t}`);
  }

  const data = await resp.json();
  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  if (!toolCall) throw new Error("No tool call in response");
  return JSON.parse(toolCall.function.arguments);
}

const READING_SYSTEM = `You are an expert IELTS test creator with 20+ years of experience at Cambridge Assessment English. 
Create reading passages that mirror the EXACT style, difficulty, and format of real Cambridge IELTS tests.
- Academic passages should be from journals, textbooks, magazines on science, history, sociology, linguistics
- Passages must be 700-900 words each
- Use sophisticated academic vocabulary and complex sentence structures
- Questions must test skimming, scanning, detailed reading, and inference skills
- Ensure answers are unambiguous and clearly supported by the text`;

async function generateReading(supabase: any, testId: string, testType: string, difficulty: string, apiKey: string) {
  const topics = [
    "marine biology and ocean conservation",
    "the history and evolution of urban architecture",
    "cognitive psychology and decision-making processes"
  ];

  for (let i = 0; i < 3; i++) {
    const passageResult = await callAIStructured(
      `Create IELTS ${testType} Reading Passage ${i + 1} about "${topics[i]}". 
       Difficulty: ${difficulty}. 
       The passage must be 700-900 words, written in academic English.
       Create 13 questions of mixed types for this passage.
       
       For True/False/Not Given questions: ensure statements are carefully crafted so the answer is definitively determinable from the text.
       For Multiple Choice: provide 4 options (A-D) with only one correct answer.
       For Sentence/Summary completion: provide clear blanks that can be filled with words from the passage.
       For Matching Headings: provide more headings than paragraphs.`,
      READING_SYSTEM,
      apiKey,
      {
        name: "create_reading_passage",
        description: "Create an IELTS reading passage with questions",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string" },
            passage_text: { type: "string", description: "700-900 word academic passage" },
            topic_category: { type: "string" },
            word_count: { type: "number" },
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question_number: { type: "number" },
                  question_type: { 
                    type: "string", 
                    enum: ["true_false_not_given", "yes_no_not_given", "multiple_choice", "matching_headings", "sentence_completion", "summary_completion", "short_answer"]
                  },
                  question_text: { type: "string" },
                  options: { 
                    type: "array", 
                    items: { type: "object", properties: { label: { type: "string" }, text: { type: "string" } } }
                  },
                  correct_answer: { type: "string" },
                  explanation: { type: "string" },
                  group_instruction: { type: "string" }
                },
                required: ["question_number", "question_type", "question_text", "correct_answer"]
              }
            }
          },
          required: ["title", "passage_text", "topic_category", "word_count", "questions"]
        }
      }
    );

    const { data: passage } = await supabase
      .from("ielts_reading_passages")
      .insert({
        test_id: testId,
        passage_number: i + 1,
        title: passageResult.title,
        passage_text: passageResult.passage_text,
        topic_category: passageResult.topic_category,
        word_count: passageResult.word_count || passageResult.passage_text.split(/\s+/).length,
      })
      .select()
      .single();

    if (passage && passageResult.questions) {
      const questions = passageResult.questions.map((q: any, idx: number) => ({
        passage_id: passage.id,
        question_number: (i * 13) + idx + 1,
        question_type: q.question_type,
        question_text: q.question_text,
        options: q.options || null,
        correct_answer: q.correct_answer,
        explanation: q.explanation || null,
        group_instruction: q.group_instruction || null,
      }));
      await supabase.from("ielts_reading_questions").insert(questions);
    }
  }
}

const WRITING_SYSTEM = `You are an expert IELTS Writing examiner and test creator from Cambridge Assessment English.
Create writing tasks that exactly replicate the format and difficulty of real IELTS tests.
- Task 1: Data interpretation (graphs, charts, tables, processes, maps) with specific numerical data
- Task 2: Discursive essay on contemporary topics
- Include band 9 sample answers
- Score based on: Task Achievement, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy`;

async function generateWriting(supabase: any, testId: string, testType: string, difficulty: string, apiKey: string) {
  const writingResult = await callAIStructured(
    `Create 2 IELTS ${testType} Writing tasks.
     Task 1 (20 min, 150 words min): A data interpretation task with specific chart/graph data in JSON format for rendering.
     Task 2 (40 min, 250 words min): An essay question on a contemporary social issue.
     Include band 8.5-9 sample answers for both.`,
    WRITING_SYSTEM,
    apiKey,
    {
      name: "create_writing_tasks",
      description: "Create IELTS writing tasks",
      parameters: {
        type: "object",
        properties: {
          tasks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                task_number: { type: "number" },
                task_type: { type: "string" },
                prompt: { type: "string" },
                image_description: { type: "string" },
                image_data: { type: "object" },
                sample_answer: { type: "string" },
                sample_band_score: { type: "number" },
                word_limit: { type: "number" },
                time_limit_minutes: { type: "number" }
              },
              required: ["task_number", "task_type", "prompt", "sample_answer"]
            }
          }
        },
        required: ["tasks"]
      }
    }
  );

  for (const task of writingResult.tasks) {
    await supabase.from("ielts_writing_tasks").insert({
      test_id: testId,
      task_number: task.task_number,
      task_type: task.task_type,
      prompt: task.prompt,
      image_description: task.image_description || null,
      image_data: task.image_data || null,
      sample_answer: task.sample_answer,
      sample_band_score: task.sample_band_score || 8.5,
      word_limit: task.word_limit || (task.task_number === 1 ? 150 : 250),
      time_limit_minutes: task.time_limit_minutes || (task.task_number === 1 ? 20 : 40),
    });
  }
}

const LISTENING_SYSTEM = `You are an expert IELTS Listening test creator from Cambridge Assessment English.
Create listening sections that mirror real IELTS test format:
- Section 1: Social/everyday conversation between 2 people (e.g., booking, inquiry)
- Section 2: Monologue in social context (e.g., tour guide, orientation)
- Section 3: Academic discussion between 2-4 people
- Section 4: Academic monologue (lecture)
Each section has exactly 10 questions. Create detailed transcripts with natural speech patterns.`;

async function generateListening(supabase: any, testId: string, difficulty: string, apiKey: string) {
  const sectionContexts = [
    "A phone conversation where someone is booking a holiday rental apartment",
    "A tour guide giving information about a local museum and its upcoming exhibitions",
    "Three university students discussing a group research project on renewable energy",
    "A university lecture about the impact of social media on political participation"
  ];

  for (let i = 0; i < 4; i++) {
    const result = await callAIStructured(
      `Create IELTS Listening Section ${i + 1}. Context: "${sectionContexts[i]}".
       Create a detailed, natural-sounding transcript (${i < 2 ? '300-500' : '500-700'} words).
       Include ${i === 0 || i === 2 ? 'multiple speakers with clear labels' : 'a single speaker'}.
       Create exactly 10 questions with mixed question types.`,
      LISTENING_SYSTEM,
      apiKey,
      {
        name: "create_listening_section",
        description: "Create an IELTS listening section with transcript and questions",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string" },
            context_description: { type: "string" },
            transcript: { type: "string" },
            speaker_count: { type: "number" },
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question_number: { type: "number" },
                  question_type: {
                    type: "string",
                    enum: ["multiple_choice", "form_completion", "note_completion", "table_completion", "sentence_completion", "short_answer", "matching"]
                  },
                  question_text: { type: "string" },
                  options: { type: "array", items: { type: "object", properties: { label: { type: "string" }, text: { type: "string" } } } },
                  correct_answer: { type: "string" },
                  explanation: { type: "string" },
                  group_instruction: { type: "string" }
                },
                required: ["question_number", "question_type", "question_text", "correct_answer"]
              }
            }
          },
          required: ["title", "context_description", "transcript", "questions"]
        }
      }
    );

    const { data: section } = await supabase
      .from("ielts_listening_sections")
      .insert({
        test_id: testId,
        section_number: i + 1,
        title: result.title,
        context_description: result.context_description,
        transcript: result.transcript,
        speaker_count: result.speaker_count || (i === 0 || i === 2 ? 2 : 1),
      })
      .select()
      .single();

    if (section && result.questions) {
      const questions = result.questions.map((q: any, idx: number) => ({
        section_id: section.id,
        question_number: (i * 10) + idx + 1,
        question_type: q.question_type,
        question_text: q.question_text,
        options: q.options || null,
        correct_answer: q.correct_answer,
        explanation: q.explanation || null,
        group_instruction: q.group_instruction || null,
      }));
      await supabase.from("ielts_listening_questions").insert(questions);
    }
  }
}

const SPEAKING_SYSTEM = `You are an expert IELTS Speaking examiner from Cambridge Assessment English.
Create speaking questions that mirror real IELTS speaking tests:
- Part 1 (4-5 min): Familiar topics, simple questions about daily life
- Part 2 (3-4 min): Cue card with topic + bullet points, 1 min prep, 2 min speaking
- Part 3 (4-5 min): Abstract discussion questions related to Part 2 topic`;

async function generateSpeaking(supabase: any, testId: string, difficulty: string, apiKey: string) {
  const result = await callAIStructured(
    `Create a complete IELTS Speaking test with all 3 parts.
     Part 1: Choose 3 familiar topics, 3-4 questions each.
     Part 2: Create a cue card with topic and 4 bullet points.
     Part 3: Create 5-6 abstract discussion questions related to the Part 2 topic.`,
    SPEAKING_SYSTEM,
    apiKey,
    {
      name: "create_speaking_test",
      description: "Create all 3 parts of an IELTS speaking test",
      parameters: {
        type: "object",
        properties: {
          parts: {
            type: "array",
            items: {
              type: "object",
              properties: {
                part_number: { type: "number" },
                topic: { type: "string" },
                questions: { type: "array", items: { type: "string" } },
                cue_card: { type: "string" },
                follow_up_questions: { type: "array", items: { type: "string" } },
                time_limit_minutes: { type: "number" },
                preparation_time_seconds: { type: "number" }
              },
              required: ["part_number", "topic", "questions"]
            }
          }
        },
        required: ["parts"]
      }
    }
  );

  for (const part of result.parts) {
    await supabase.from("ielts_speaking_parts").insert({
      test_id: testId,
      part_number: part.part_number,
      topic: part.topic,
      questions: part.questions,
      cue_card: part.cue_card || null,
      follow_up_questions: part.follow_up_questions || null,
      time_limit_minutes: part.time_limit_minutes || (part.part_number === 1 ? 5 : part.part_number === 2 ? 4 : 5),
      preparation_time_seconds: part.preparation_time_seconds || (part.part_number === 2 ? 60 : null),
    });
  }
}
