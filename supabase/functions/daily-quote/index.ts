// daily-quote — Returns one inspirational quote per day, shared by all users.
//
// Strategy:
//   1. Look up today's row in `daily_quotes` (UTC date). If present → return it.
//   2. Otherwise fetch ZenQuotes "today" endpoint, run a safety filter
//      (no profanity, no violence/death/sex/drug references — kept appropriate
//      for 14–17 year-olds).
//   3. If ZenQuotes is unavailable or the quote fails the safety filter, pick
//      a deterministic quote from a curated safe-list (seeded by date so every
//      user sees the same one).
//   4. Insert into `daily_quotes` and return.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Curated safe-list — vetted motivational quotes from great figures, suitable
// for teenage students. Used as fallback and as a safety net.
const CURATED: Array<{ content: string; author: string }> = [
  { content: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
  { content: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { content: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { content: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
  { content: "Strive not to be a success, but rather to be of value.", author: "Albert Einstein" },
  { content: "The mind is everything. What you think you become.", author: "Buddha" },
  { content: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
  { content: "The beautiful thing about learning is that no one can take it away from you.", author: "B.B. King" },
  { content: "What we learn with pleasure we never forget.", author: "Alfred Mercier" },
  { content: "The expert in anything was once a beginner.", author: "Helen Hayes" },
  { content: "You are never too old to set another goal or to dream a new dream.", author: "C.S. Lewis" },
  { content: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { content: "The journey of a thousand miles begins with a single step.", author: "Lao Tzu" },
  { content: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
  { content: "Do not wait to strike till the iron is hot, but make it hot by striking.", author: "William Butler Yeats" },
  { content: "What you do today can improve all your tomorrows.", author: "Ralph Marston" },
  { content: "The best way to predict the future is to create it.", author: "Peter Drucker" },
  { content: "I have not failed. I've just found 10,000 ways that won't work.", author: "Thomas Edison" },
  { content: "Quality is not an act, it is a habit.", author: "Aristotle" },
  { content: "The only limit to our realization of tomorrow is our doubts of today.", author: "Franklin D. Roosevelt" },
  { content: "Whether you think you can or you think you can't, you're right.", author: "Henry Ford" },
  { content: "Genius is one percent inspiration and ninety-nine percent perspiration.", author: "Thomas Edison" },
  { content: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
  { content: "Our greatest glory is not in never falling, but in rising every time we fall.", author: "Confucius" },
  { content: "The man who moves a mountain begins by carrying away small stones.", author: "Confucius" },
  { content: "If you want to lift yourself up, lift up someone else.", author: "Booker T. Washington" },
  { content: "Imagination is more important than knowledge.", author: "Albert Einstein" },
  { content: "Try not to become a man of success, but rather try to become a man of value.", author: "Albert Einstein" },
  { content: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi" },
  { content: "Be the change that you wish to see in the world.", author: "Mahatma Gandhi" },
  { content: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { content: "The only person you are destined to become is the person you decide to be.", author: "Ralph Waldo Emerson" },
  { content: "Go confidently in the direction of your dreams. Live the life you have imagined.", author: "Henry David Thoreau" },
  { content: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe" },
  { content: "Knowing is not enough; we must apply. Willing is not enough; we must do.", author: "Johann Wolfgang von Goethe" },
];

// Words that disqualify a fetched quote — keep teen-appropriate.
const BLOCKLIST = [
  "kill", "killed", "death", "dead", "dying", "die ", "dies", "suicide",
  "sex", "sexual", "drug", "drugs", "drunk", "alcohol", "wine", "beer",
  "damn", "hell ", "hell.", "hell,", "bitch", "shit", "fuck", "ass ",
  "war ", "weapon", "blood", "violent", "violence", "hate ", "hated",
  "rape", "abuse", "racist", "racism", "satan", "devil",
];

function isSafe(content: string, author: string): boolean {
  if (!content || !author) return false;
  if (content.length < 15 || content.length > 280) return false;
  const lower = ` ${content.toLowerCase()} `;
  for (const word of BLOCKLIST) {
    if (lower.includes(word)) return false;
  }
  return true;
}

// Deterministic pick from curated list, seeded by ISO date.
function pickCurated(dateStr: string) {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return CURATED[hash % CURATED.length];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // UTC date string — guarantees one quote per calendar day worldwide.
    const today = new Date().toISOString().slice(0, 10);

    // 1. Existing quote for today?
    const { data: existing } = await supabase
      .from("daily_quotes")
      .select("content, author, source, quote_date")
      .eq("quote_date", today)
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify(existing), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Try ZenQuotes — public, no key required.
    let chosen: { content: string; author: string; source: string } | null = null;
    try {
      const r = await fetch("https://zenquotes.io/api/today", {
        headers: { Accept: "application/json" },
      });
      if (r.ok) {
        const arr = await r.json();
        const q = Array.isArray(arr) ? arr[0] : null;
        if (q && isSafe(q.q ?? "", q.a ?? "")) {
          chosen = { content: q.q.trim(), author: q.a.trim(), source: "zenquotes" };
        }
      }
    } catch (_) {
      // network error — fall through to curated
    }

    // 3. Fallback to curated safe-list.
    if (!chosen) {
      const c = pickCurated(today);
      chosen = { content: c.content, author: c.author, source: "curated" };
    }

    // 4. Persist (ignore conflict — another concurrent request may have won).
    const { data: inserted } = await supabase
      .from("daily_quotes")
      .upsert(
        { quote_date: today, ...chosen },
        { onConflict: "quote_date", ignoreDuplicates: false },
      )
      .select("content, author, source, quote_date")
      .maybeSingle();

    return new Response(
      JSON.stringify(inserted ?? { quote_date: today, ...chosen }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    // Always return something usable so the UI never breaks.
    const today = new Date().toISOString().slice(0, 10);
    const c = pickCurated(today);
    return new Response(
      JSON.stringify({
        quote_date: today,
        content: c.content,
        author: c.author,
        source: "curated",
        error: msg,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
