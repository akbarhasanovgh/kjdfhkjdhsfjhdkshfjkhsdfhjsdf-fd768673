// IELTS Speaking — Text-to-Speech via ElevenLabs (British examiner voice)
// POST { text: string, voiceId?: string } -> audio/mpeg
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const ELEVENLABS_API_KEY = Deno.env.get('ELEVENLABS_API_KEY');
// Default: "Charlotte" - British female, calm and professional. Examiner-like.
const DEFAULT_VOICE_ID = 'XB0fDUnXU5powFXDhCwa';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (!ELEVENLABS_API_KEY) {
      return new Response(JSON.stringify({ error: 'TTS not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const text: string = (body?.text ?? '').toString().trim();
    const voiceId: string = body?.voiceId || DEFAULT_VOICE_ID;

    if (!text || text.length > 2000) {
      return new Response(JSON.stringify({ error: 'text required (1-2000 chars)' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_turbo_v2_5',
        voice_settings: { stability: 0.55, similarity_boost: 0.75, style: 0.15, use_speaker_boost: true },
      }),
    });

    if (!r.ok) {
      const errText = await r.text();
      console.error('ElevenLabs TTS error:', r.status, errText);
      return new Response(JSON.stringify({ error: 'TTS failed', detail: errText }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const audio = await r.arrayBuffer();
    return new Response(audio, {
      headers: { ...corsHeaders, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    console.error('TTS exception:', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
