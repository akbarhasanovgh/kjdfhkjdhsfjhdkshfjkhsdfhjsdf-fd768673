// DailyQuoteCard — Editorial daily inspiration card on /home.
//
// • One quote per day, shared by every user (resolved server-side via the
//   `daily-quote` edge function which caches in `daily_quotes` table).
// • Cached in React Query for the day — no refetch on navigation.
// • Curated safe-list fallback if the upstream is down or filtered.
// • Visual identity: matches Apple/OnePrep refined card system already used
//   on Home (rounded-3xl, soft borders, gradient text accent for the quote
//   mark, Inter typography). Stays calm — quotes deserve quiet space.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Quote, Loader2 } from "lucide-react";

interface DailyQuote {
  quote_date: string;
  content: string;
  author: string;
  source?: string;
}

function startOfDayMs() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function msUntilTomorrow() {
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return d.getTime() - Date.now();
}

export function DailyQuoteCard() {
  const { data, isLoading } = useQuery<DailyQuote>({
    // Key includes today's date → automatic re-key at midnight.
    queryKey: ["daily-quote", new Date().toISOString().slice(0, 10)],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("daily-quote");
      if (error) throw error;
      return data as DailyQuote;
    },
    staleTime: msUntilTomorrow(), // fresh until midnight local
    gcTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: 1,
  });

  return (
    <article
      className="relative overflow-hidden rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl p-6 sm:p-8"
      aria-label="Bugungi ilhom"
    >
      {/* Soft ambient wash */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl"
      />

      <div className="relative">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-7 w-7 rounded-full bg-foreground/5 flex items-center justify-center">
            <Quote className="w-3.5 h-3.5 text-foreground/70" strokeWidth={2.4} />
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Bugungi ilhom
          </span>
        </div>

        {isLoading || !data ? (
          <div className="flex items-center gap-2 text-muted-foreground py-4">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Yuklanmoqda…</span>
          </div>
        ) : (
          <>
            <blockquote className="text-[19px] sm:text-[22px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
              <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">“</span>
              {data.content}
              <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">”</span>
            </blockquote>
            <figcaption className="mt-4 flex items-center gap-2.5">
              <span className="h-px w-6 bg-foreground/20" />
              <cite className="not-italic text-sm font-medium tracking-tight text-muted-foreground">
                {data.author}
              </cite>
            </figcaption>
          </>
        )}
      </div>
    </article>
  );
}
