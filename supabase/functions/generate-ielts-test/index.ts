import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { callAIGateway } from "../_shared/aiGateway.ts";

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
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Auth: must be authenticated admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const anonClient = createClient(supabaseUrl, anonKey);
    const { data: claimsData, error: claimsErr } = await anonClient.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { section, test_type = "academic", difficulty = "medium" } = await req.json();

    if (!section || !["reading", "writing", "listening", "speaking", "full"].includes(section)) {
      return new Response(JSON.stringify({ error: "Invalid section" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { count } = await supabase
      .from("ielts_practice_tests")
      .select("*", { count: "exact", head: true });
    const testNumber = (count || 0) + 1;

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

    await supabase.from("ielts_practice_tests").update({ status: "ready" }).eq("id", test.id);

    return new Response(JSON.stringify({ success: true, test_id: test.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-ielts-test error:", e);
    const message = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function callAIStructured(prompt: string, systemPrompt: string, apiKey: string, toolDef: any): Promise<any> {
  const resp = await callAIGateway({
    model: "google/gemini-2.5-pro",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
    tools: [{ type: "function", function: toolDef }],
    tool_choice: { type: "function", function: { name: toolDef.name } },
    temperature: 0.7,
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

// ═══════════════════════════════════════════════════════════════
// READING — Cambridge IELTS Authentic Standard
// ═══════════════════════════════════════════════════════════════

const READING_SYSTEM = `You are an official IELTS test writer with deep expertise in Cambridge IELTS standards.
You have written tests for Cambridge IELTS Books 1-19 and the British Council.

ABSOLUTE FORMATTING RULE:
- Do NOT use any markdown formatting whatsoever: no **, no *, no ##, no backticks, no underscores for emphasis.
- Write in PLAIN TEXT only. Use paragraph breaks for structure.
- Paragraph labels like A, B, C should be on their own line before the paragraph text.

STRICT RULES YOU MUST FOLLOW:

PASSAGE QUALITY:
- Write in formal, objective, academic English identical to Cambridge IELTS books
- Use sophisticated vocabulary with complex sentence structures
- Include paraphrasing between the passage and questions — answers must NEVER be copy-paste obvious
- Include subtle inference-based meaning that requires careful reading
- Each passage must read like it was extracted from a real academic journal, textbook, or magazine
- Avoid generic textbook tone — it must feel like a real past paper
- Do NOT use bullet points in passages
- Do NOT simplify for beginners

QUESTION QUALITY:
- Use paraphrasing and synonyms between passage text and question wording
- Include carefully crafted distractors (especially in MCQs and T/F/NG)
- Some answers must require inference, not just scanning
- For True/False/Not Given: statements must be carefully worded so the answer is definitively determinable
- For Multiple Choice: provide 4 options (A-D) with plausible distractors
- For Matching Headings: provide MORE headings than paragraphs (extra distractors)
- For Sentence/Summary completion: provide clear blanks fillable from the passage
- Ensure answers are unambiguous and clearly supported by the text

DIFFICULTY: Band 7-9 level. Complex vocabulary, paraphrasing, inference-based reasoning required.`;

// Real Cambridge IELTS-style topics (based on actual Cambridge IELTS Books 1-19 themes)
const READING_TOPICS = [
  "the development of the London Underground railway system",
  "how children acquire language skills in their early years",
  "the effects of deforestation on indigenous communities",
  "the history of glass-making and its modern applications",
  "the decline of bee populations and its consequences for agriculture",
  "how music affects the human brain and cognitive performance",
  "the development of radar technology during World War II",
  "the changing role of zoos in wildlife conservation",
  "the psychology of risk-taking behaviour in adolescents",
  "water management systems in ancient civilizations",
  "the impact of tourism on traditional cultures and heritage sites",
  "theories of intelligence and how they have changed over time",
  "the origins and spread of writing systems across the world",
  "renewable energy solutions for developing nations",
  "the science of memory and techniques for improving recall",
  "the social and economic effects of migration in modern societies",
  "the challenges of preserving endangered languages",
  "the development of antibiotics and the rise of drug resistance",
  "how architecture reflects cultural identity and values",
  "the exploration of Mars and its scientific significance",
  "the relationship between diet and mental health",
  "the role of play in childhood development across cultures",
  "transport planning and urban congestion management",
  "the history of timekeeping and the evolution of clocks",
];

async function generateReading(supabase: any, testId: string, testType: string, difficulty: string, apiKey: string) {
  // Pick 3 random non-repeating topics
  const shuffled = [...READING_TOPICS].sort(() => Math.random() - 0.5);
  const selectedTopics = shuffled.slice(0, 3);

  for (let i = 0; i < 3; i++) {
    const questionCount = i === 0 ? 13 : i === 1 ? 13 : 14; // Total: 40

    const passageResult = await callAIStructured(
      `Generate IELTS ${testType} Reading Passage ${i + 1} of 3.

TOPIC: "${selectedTopics[i]}"

PASSAGE REQUIREMENTS:
- Length: 800-1000 words (this is CRITICAL — count carefully)
- ${i === 0 ? 'Moderate complexity — accessible but academic' : i === 1 ? 'Higher complexity — more abstract concepts and denser vocabulary' : 'Highest complexity — dense academic prose with nuanced argumentation'}
- Structure with clear paragraphs labeled A, B, C, D, E, F (at minimum 5 paragraphs)
- Write in the style of Cambridge IELTS Books 14-19

QUESTION REQUIREMENTS (exactly ${questionCount} questions):
Use a MIX of these types (at least 3 different types):
- True / False / Not Given (3-5 questions)
- Multiple Choice with 4 options A-D (2-3 questions)  
- Matching Headings — provide ${i === 0 ? '8' : '9'} headings for ${i === 0 ? '6' : '7'} paragraphs (extra distractors)
- Sentence Completion (2-3 questions, max 2-3 words from passage)
- Summary Completion with word limit (2-3 questions)

CRITICAL: 
- Paraphrase heavily between passage and questions
- Include strong distractors
- Make some answers inference-based, not surface-level
- Each question must have a clear, defensible correct answer with explanation`,
      READING_SYSTEM,
      apiKey,
      {
        name: "create_reading_passage",
        description: "Create a Cambridge-standard IELTS reading passage with questions",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string", description: "Academic title for the passage" },
            passage_text: { type: "string", description: "800-1000 word academic passage with paragraph labels (A, B, C...)" },
            topic_category: { type: "string" },
            word_count: { type: "number" },
            source_description: { type: "string", description: "Fictitious but realistic source attribution e.g. 'Adapted from Journal of Cognitive Sciences, 2023'" },
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question_number: { type: "number" },
                  question_type: { 
                    type: "string", 
                    enum: ["true_false_not_given", "yes_no_not_given", "multiple_choice", "matching_headings", "sentence_completion", "summary_completion", "matching_information", "short_answer"]
                  },
                  question_text: { type: "string" },
                  options: { 
                    type: "array", 
                    items: { type: "object", properties: { label: { type: "string" }, text: { type: "string" } } }
                  },
                  correct_answer: { type: "string" },
                  explanation: { type: "string", description: "Why this answer is correct and why alternatives are wrong" },
                  group_instruction: { type: "string", description: "Instruction for question group e.g. 'Do the following statements agree with the information given in the passage?'" }
                },
                required: ["question_number", "question_type", "question_text", "correct_answer", "explanation"]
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
        source_description: passageResult.source_description || null,
      })
      .select()
      .single();

    if (passage && passageResult.questions) {
      const baseNum = i === 0 ? 0 : i === 1 ? 13 : 26;
      const questions = passageResult.questions.map((q: any, idx: number) => ({
        passage_id: passage.id,
        question_number: baseNum + idx + 1,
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

// ═══════════════════════════════════════════════════════════════
// WRITING — Cambridge IELTS Authentic Standard
// ═══════════════════════════════════════════════════════════════

const WRITING_SYSTEM = `You are an official IELTS Writing examiner and test creator from Cambridge Assessment English.
You have written and graded thousands of IELTS Writing tests.

ABSOLUTE FORMATTING RULE: Do NOT use any markdown formatting: no **, no *, no ##, no backticks. Write in plain text only.

STRICT RULES:

TASK 1 (Academic):
- Must include specific, realistic data (numbers, percentages, years)
- Describe the data in the prompt clearly so the candidate knows what to analyze
- Provide image_description that precisely describes the visual (chart type, axes, data points)
- Types: line graph, bar chart, pie chart, table, process diagram, map comparison
- The data must be complex enough to require selection and comparison of key features

TASK 2:
- Must be a real-world debatable topic matching Cambridge IELTS style
- Use one of these formats: agree/disagree, discuss both views, advantages/disadvantages, causes and solutions, two-part question
- Must be specific enough to generate a focused response
- Avoid overly broad or cliché topics

SAMPLE ANSWERS:
- Write band 8.5-9 quality sample answers
- Task 1 sample: 170-190 words, clear overview, key features selected
- Task 2 sample: 280-320 words, clear position, well-developed arguments
- Demonstrate: Task Achievement, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy

SCORING CRITERIA (include for each task):
- Task Achievement/Response
- Coherence and Cohesion  
- Lexical Resource
- Grammatical Range and Accuracy`;

async function generateWriting(supabase: any, testId: string, testType: string, difficulty: string, apiKey: string) {
  const writingResult = await callAIStructured(
    `Create 2 IELTS ${testType} Writing tasks that match Cambridge IELTS Books 14-19 exactly.

TASK 1 (Academic, 20 minutes, minimum 150 words):
- Create a data interpretation task with SPECIFIC numerical data
- Choose from: line graph, bar chart, pie chart, table, process diagram, map
- The data must be realistic and complex enough to require analysis
- Provide detailed image_description AND structured image_data for rendering
- Include a band 9 sample answer (170-190 words)

TASK 2 (40 minutes, minimum 250 words):  
- Create an essay question on a contemporary issue
- Use Cambridge IELTS style wording: "To what extent do you agree or disagree?" / "Discuss both views and give your own opinion"
- Include a band 9 sample answer (280-320 words)

Include scoring criteria breakdown for each task.`,
    WRITING_SYSTEM,
    apiKey,
    {
      name: "create_writing_tasks",
      description: "Create Cambridge-standard IELTS writing tasks",
      parameters: {
        type: "object",
        properties: {
          tasks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                task_number: { type: "number" },
                task_type: { type: "string", description: "e.g. 'bar_chart', 'line_graph', 'essay_agree_disagree'" },
                prompt: { type: "string", description: "The full task prompt as it would appear on the exam" },
                image_description: { type: "string", description: "Detailed description of the visual for Task 1" },
                image_data: { type: "object", description: "Structured data for chart rendering (labels, values, categories)" },
                sample_answer: { type: "string" },
                sample_band_score: { type: "number" },
                scoring_criteria: { type: "object", description: "Breakdown: task_achievement, coherence, lexical_resource, grammar" },
                word_limit: { type: "number" },
                time_limit_minutes: { type: "number" }
              },
              required: ["task_number", "task_type", "prompt", "sample_answer", "sample_band_score"]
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
      sample_band_score: task.sample_band_score || 9,
      scoring_criteria: task.scoring_criteria || null,
      word_limit: task.word_limit || (task.task_number === 1 ? 150 : 250),
      time_limit_minutes: task.time_limit_minutes || (task.task_number === 1 ? 20 : 40),
    });
  }
}

// ═══════════════════════════════════════════════════════════════
// LISTENING — Cambridge IELTS Authentic Standard
// ═══════════════════════════════════════════════════════════════

const LISTENING_SYSTEM = `You are an official IELTS Listening test creator from Cambridge Assessment English.
You have created listening tests for Cambridge IELTS Books 1-19.

ABSOLUTE FORMATTING RULE: Do NOT use any markdown formatting: no **, no *, no ##, no backticks. Write in plain text only. Speaker labels use CAPS and colon (e.g., AGENT:).

STRICT RULES:

SECTION STRUCTURE (each section = exactly 10 questions):
- Section 1: Everyday social conversation between 2 people (booking, inquiry, registration)
- Section 2: Monologue in social context (orientation, tour, public announcement)
- Section 3: Academic discussion between 2-4 people (tutorial, seminar, project planning)
- Section 4: Academic monologue/lecture (university lecture on an academic topic)

TRANSCRIPT QUALITY:
- Write natural, realistic dialogue with hesitations, self-corrections, and natural speech patterns
- Include specific details: names, numbers, dates, addresses, prices
- Speaker labels must be clear (e.g., "RECEPTIONIST:", "STUDENT A:", "PROFESSOR:")
- Section 1-2: 400-500 words, Section 3-4: 600-800 words
- Include enough detail that questions can be answered definitively from the transcript

QUESTION TYPES (mix per section):
- Form/Note/Table/Flow-chart completion
- Multiple choice (A, B, C or A-D)
- Matching
- Plan/Map/Diagram labelling
- Sentence completion
- Short answer

CRITICAL:
- Answers must be findable in the transcript
- Spelling of answers must be unambiguous
- Include natural distractors in the dialogue (mentioned but not the answer)
- Questions follow the order of information in the transcript`;

const LISTENING_CONTEXTS = [
  [
    "A phone call to a sports center to inquire about membership options and class schedules",
    "A student calling a letting agency about renting a flat near campus",
    "A customer calling a travel agency to book a guided tour package",
    "A new employee calling HR to complete registration paperwork",
  ],
  [
    "A guide giving a talk about a newly opened community arts center",
    "An orientation talk for new volunteers at a wildlife sanctuary",
    "A presentation about changes to local public transport services",
    "A radio broadcast about upcoming events at a city festival",
  ],
  [
    "Two students and their tutor discussing a presentation on urban food systems",
    "Three students planning a research project on sleep patterns and academic performance",
    "A student and supervisor reviewing methodology for a dissertation on renewable energy policy",
    "Two students discussing their findings from a field study on coastal erosion",
  ],
  [
    "A university lecture on the psychological effects of color in marketing",
    "A lecture about the history and decline of coral reef ecosystems",
    "A lecture on the evolution of transportation systems in modern cities",
    "A lecture about the role of play in child cognitive development",
  ],
];

async function generateListening(supabase: any, testId: string, difficulty: string, apiKey: string) {
  for (let i = 0; i < 4; i++) {
    const contextOptions = LISTENING_CONTEXTS[i];
    const context = contextOptions[Math.floor(Math.random() * contextOptions.length)];

    const result = await callAIStructured(
      `Create IELTS Listening Section ${i + 1} of 4.

CONTEXT: "${context}"

TRANSCRIPT REQUIREMENTS:
- ${i < 2 ? '400-500' : '600-800'} words
- ${i === 0 || i === 2 ? 'Multiple speakers with CLEAR labels (e.g., AGENT:, CUSTOMER:)' : 'Single speaker delivering a monologue'}
- Include specific factual details: names, numbers, dates, prices, addresses, times
- Natural speech with occasional self-corrections and fillers
- Information must flow in the order questions will be asked

QUESTION REQUIREMENTS (exactly 10 questions, numbered ${i * 10 + 1}-${i * 10 + 10}):
- Use at least 2 different question types
- ${i === 0 ? 'Focus on: form completion, note completion, multiple choice' : ''}
- ${i === 1 ? 'Focus on: multiple choice, matching, sentence completion' : ''}
- ${i === 2 ? 'Focus on: multiple choice, matching, note completion' : ''}
- ${i === 3 ? 'Focus on: sentence completion, summary completion, multiple choice' : ''}
- Include natural distractors in the transcript
- Every answer must be clearly findable in the transcript
- Spelling must be unambiguous`,
      LISTENING_SYSTEM,
      apiKey,
      {
        name: "create_listening_section",
        description: "Create a Cambridge-standard IELTS listening section",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string" },
            context_description: { type: "string" },
            transcript: { type: "string", description: "Full transcript with speaker labels" },
            speaker_count: { type: "number" },
            duration_seconds: { type: "number", description: "Estimated audio duration" },
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question_number: { type: "number" },
                  question_type: {
                    type: "string",
                    enum: ["multiple_choice", "form_completion", "note_completion", "table_completion", "sentence_completion", "short_answer", "matching", "plan_map_diagram"]
                  },
                  question_text: { type: "string" },
                  options: { type: "array", items: { type: "object", properties: { label: { type: "string" }, text: { type: "string" } } } },
                  correct_answer: { type: "string" },
                  explanation: { type: "string" },
                  group_instruction: { type: "string", description: "e.g. 'Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.'" }
                },
                required: ["question_number", "question_type", "question_text", "correct_answer", "explanation"]
              }
            }
          },
          required: ["title", "context_description", "transcript", "speaker_count", "questions"]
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
        duration_seconds: result.duration_seconds || null,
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

// ═══════════════════════════════════════════════════════════════
// SPEAKING — Cambridge IELTS Authentic Standard
// ═══════════════════════════════════════════════════════════════

const SPEAKING_SYSTEM = `You are an official IELTS Speaking examiner from Cambridge Assessment English.

ABSOLUTE FORMATTING RULE: Do NOT use any markdown formatting: no **, no *, no ##, no backticks. Write in plain text only.

PART 1 (Introduction & Interview, 4-5 minutes):
- Choose 3 familiar topics (e.g., hometown, work/study, hobbies, food, weather, travel)
- 3-4 questions per topic
- Questions should be simple and direct but allow for extended answers
- Match the style of real IELTS Part 1 questions exactly

PART 2 (Individual Long Turn, 3-4 minutes):
- Create a CUE CARD with:
  - Main topic starting with "Describe..."
  - 4 bullet points: "You should say:" followed by guiding points
  - "and explain..." for the final point
- The topic should be specific enough to generate a focused 2-minute response
- Include 1-2 follow-up "rounding off" questions

PART 3 (Two-way Discussion, 4-5 minutes):
- 5-6 abstract discussion questions related to the Part 2 topic
- Questions should require analysis, comparison, speculation, and opinion
- Progress from concrete to more abstract
- Use Cambridge IELTS phrasing: "To what extent...", "How important is it...", "In what ways..."`;

async function generateSpeaking(supabase: any, testId: string, difficulty: string, apiKey: string) {
  const result = await callAIStructured(
    `Create a complete IELTS Speaking test matching Cambridge IELTS standards exactly.

Part 1: Choose 3 familiar topics, write 3-4 natural questions per topic.
Part 2: Create a detailed cue card with "Describe..." topic and 4 bullet points.
Part 3: Create 5-6 abstract discussion questions that build on the Part 2 topic.

Make it feel like a real IELTS speaking test — natural, progressive difficulty, and authentic phrasing.`,
    SPEAKING_SYSTEM,
    apiKey,
    {
      name: "create_speaking_test",
      description: "Create all 3 parts of a Cambridge-standard IELTS speaking test",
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
                cue_card: { type: "string", description: "Full cue card text for Part 2" },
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
      preparation_time_seconds: part.preparation_time_seconds || (part.part_number === 2 ? 60 : 0),
    });
  }
}
