// Centralized AI Gateway helper.
// PRIMARY: LLM7 (https://api.llm7.io) — 150 RPM free tier.
// FALLBACK: Lovable AI Gateway — used when LLM7 errors or is rate-limited.
//
// Image-generation models (e.g. google/gemini-2.5-flash-image,
// google/gemini-3-pro-image-preview) MUST go through Lovable AI directly —
// LLM7 does not support image output. Callers handling image gen should NOT
// use this helper.

const LLM7_URL = "https://api.llm7.io/v1/chat/completions";
const LOVABLE_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

// Map common Lovable model ids -> LLM7 tiers.
function mapToLlm7Model(model?: string): string {
  if (!model) return "default";
  const m = model.toLowerCase();
  if (m.includes("pro") || m.includes("gpt-5") && !m.includes("mini") && !m.includes("nano")) return "pro";
  if (m.includes("flash-lite") || m.includes("nano") || m.includes("mini")) return "fast";
  return "default";
}

export interface AIRequestBody {
  model?: string;
  messages: any[];
  stream?: boolean;
  max_completion_tokens?: number;
  max_tokens?: number;
  tools?: any;
  tool_choice?: any;
  reasoning?: any;
  [key: string]: any;
}

/**
 * Calls AI gateway with LLM7 as primary, Lovable AI as fallback.
 * Returns the raw fetch Response. Caller is responsible for handling streaming
 * vs JSON and forwarding error status codes.
 */
export async function callAIGateway(body: AIRequestBody): Promise<Response> {
  const LLM7_KEY = Deno.env.get("LLM7_API_KEY");
  const LOVABLE_KEY = Deno.env.get("LOVABLE_API_KEY");

  // Try LLM7 first
  if (LLM7_KEY) {
    try {
      const llm7Body = { ...body, model: mapToLlm7Model(body.model) };
      const resp = await fetch(LLM7_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LLM7_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(llm7Body),
      });

      // Use LLM7 response if it succeeded
      if (resp.ok) return resp;

      // On rate-limit/server errors, fall through to Lovable AI
      console.warn(`[aiGateway] LLM7 returned ${resp.status}, falling back to Lovable AI`);
      // consume body so connection can be released
      try { await resp.text(); } catch { /* ignore */ }
    } catch (e) {
      console.warn("[aiGateway] LLM7 fetch failed, falling back to Lovable AI:", e);
    }
  }

  // Fallback: Lovable AI
  if (!LOVABLE_KEY) {
    return new Response(
      JSON.stringify({ error: "No AI provider available" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  return await fetch(LOVABLE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}
