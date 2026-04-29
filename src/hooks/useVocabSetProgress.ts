import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

/**
 * Tracks per-user progress on admin-set vocab words (vocab_words table) WITHOUT
 * burning the user_vocab_words save quota. Uses user_vocab_progress with
 * vocab_word_id (the FK to admin words) so we can mark "learned" indefinitely.
 *
 * times_correct >= 1  → considered "learned" for that set word.
 */
export interface SetWordProgress {
  vocab_word_id: string;
  times_reviewed: number;
  times_correct: number;
  last_reviewed_at: string | null;
}

export function useSetWordProgress() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["set-word-progress", user?.id],
    queryFn: async (): Promise<SetWordProgress[]> => {
      if (!user) return [];
      const { fetchAllPages } = await import("@/lib/supabaseQuery");
      const data = await fetchAllPages<SetWordProgress>((from, to) =>
        supabase
          .from("user_vocab_progress")
          .select("vocab_word_id, times_reviewed, times_correct, last_reviewed_at")
          .eq("user_id", user.id)
          .not("vocab_word_id", "is", null)
          .range(from, to)
      );
      return data;
    },
    enabled: !!user,
    staleTime: 30_000,
  });
}

/** Upsert progress for a single set word — used by the unlimited flashcard runner. */
export function useUpsertSetWordProgress() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      vocabWordId,
      correct,
    }: {
      vocabWordId: string;
      correct: boolean;
    }) => {
      if (!user) throw new Error("Not authenticated");
      // Read current row (if any) so we can increment counters atomically client-side.
      const { data: existing } = await supabase
        .from("user_vocab_progress")
        .select("id, times_reviewed, times_correct")
        .eq("user_id", user.id)
        .eq("vocab_word_id", vocabWordId)
        .maybeSingle();

      const nowIso = new Date().toISOString();
      if (existing) {
        const { error } = await supabase
          .from("user_vocab_progress")
          .update({
            times_reviewed: (existing.times_reviewed ?? 0) + 1,
            times_correct: (existing.times_correct ?? 0) + (correct ? 1 : 0),
            last_reviewed_at: nowIso,
          })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_vocab_progress").insert({
          user_id: user.id,
          vocab_word_id: vocabWordId,
          times_reviewed: 1,
          times_correct: correct ? 1 : 0,
          last_reviewed_at: nowIso,
          next_review_at: nowIso,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["set-word-progress"] });
    },
  });
}
