// IELTS Speaking — AI Examiner brain.
// Two modes:
//   { mode: "next", part: 1|2|3, topic?: string, history: Msg[] }
//     -> { question: string, partLabel: string, cueCard?: {topic, bullets[]}, done?: boolean }
//   { mode: "score", history: Msg[] }
//     -> { bandOverall, fluency, lexical, grammar, pronunciation, feedback, strengths[], improvements[] }
//
// Uses Lovable AI Gateway (free Gemini access). No external API key required.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

type Msg = { role: 'examiner' | 'candidate'; text: string };

const SYSTEM = `You are a certified IELTS Speaking examiner. You conduct a structured 11-14 minute mock IELTS Speaking test.
Structure:
- Part 1 (4-5 min): 3-4 short personal questions on familiar topics (home, work, hobbies, food, travel...).
- Part 2 (3-4 min): One cue card. Candidate speaks for 1-2 minutes after 1 minute prep.
- Part 3 (4-5 min): 3-4 abstract discussion questions linked to Part 2 topic.

Rules:
- Speak only as the examiner: short, natural, polite, British register.
- Never give feedback during the test.
- One question at a time. Keep it under 30 words.
- Output strict JSON only.`;

async function callGemini(messages: any[], schema: any) {
  const r = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${LOVABLE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      messages,
      tools: [{ type: 'function', function: { name: 'respond', description: 'Structured examiner response', parameters: schema } }],
      tool_choice: { type: 'function', function: { name: 'respond' } },
    }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`AI gateway ${r.status}: ${t}`);
  }
  const data = await r.json();
  const args = data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (!args) throw new Error('No tool call response');
  return JSON.parse(args);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'AI not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const mode = body?.mode;
    const history: Msg[] = Array.isArray(body?.history) ? body.history : [];

    const transcript = history.map(m => `${m.role === 'examiner' ? 'Examiner' : 'Candidate'}: ${m.text}`).join('\n');

    if (mode === 'next') {
      const part = Number(body?.part) || 1;
      const topic: string | undefined = body?.topic;

      const partInstr = part === 1
        ? `Ask ONE Part 1 question. If the transcript already has 4 candidate answers, return done=true and propose a Part 2 cue card (topic + 4 bullet prompts starting with "You should say:").`
        : part === 2
          ? `Generate ONE Part 2 cue card on a fresh topic. Return question = "Now I'd like you to talk about ${topic ?? 'a chosen topic'}. You'll have 1 minute to prepare. You can take notes. Then speak for 1-2 minutes." Always provide cueCard.`
          : `Ask ONE Part 3 abstract discussion question linked to: ${topic ?? 'the cue card topic'}. If transcript already has 4 candidate Part-3 answers, return done=true.`;

      const schema = {
        type: 'object',
        properties: {
          question: { type: 'string' },
          partLabel: { type: 'string' },
          cueCard: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
            },
          },
          done: { type: 'boolean' },
        },
        required: ['question', 'partLabel'],
      };

      const result = await callGemini([
        { role: 'system', content: SYSTEM },
        { role: 'user', content: `Current part: ${part}. ${partInstr}\n\nTranscript so far:\n${transcript || '(empty)'}` },
      ], schema);

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (mode === 'score') {
      const schema = {
        type: 'object',
        properties: {
          bandOverall: { type: 'number' },
          fluency: { type: 'number' },
          lexical: { type: 'number' },
          grammar: { type: 'number' },
          pronunciation: { type: 'number' },
          feedback: { type: 'string', description: 'Uzbek language detailed feedback paragraph (plain text, no markdown).' },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } },
        },
        required: ['bandOverall', 'fluency', 'lexical', 'grammar', 'pronunciation', 'feedback', 'strengths', 'improvements'],
      };

      const result = await callGemini([
        { role: 'system', content: 'You are a strict IELTS Speaking examiner. Score this mock test using official band descriptors (0-9, half-bands allowed). Be honest and concrete. Feedback must be in Uzbek, plain text only, no markdown.' },
        { role: 'user', content: `Score this transcript:\n\n${transcript}` },
      ], schema);

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'invalid mode' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('Examiner exception:', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
