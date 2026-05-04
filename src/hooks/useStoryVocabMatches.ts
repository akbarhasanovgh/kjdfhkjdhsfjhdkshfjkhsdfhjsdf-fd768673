// useStoryVocabMatches — loads the full admin vocab_words list for a given
// exam type (IELTS / SAT) once per session and returns a Map keyed by the
// lowercased headword. The StoryReader merges this map with each story's
// curated glosses so any "must-know" word appearing in the body is auto-
// underlined (and reuses the same flashcard-image cache via vocab_word_id).
//
// Cost-effective: one paginated SELECT per (examType) per 30 minutes,
// shared across all story views in the session.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { StoryGloss } from "./useAiStories";

type ExamType = "ielts" | "sat" | "general" | "all";

async function fetchAllVocabForExam(examType: ExamType): Promise<StoryGloss[]> {
  // Find sets matching the exam type. vocab_sets.exam_type stores uppercase
  // ("IELTS", "SAT") — match case-insensitively to be safe.
  if (examType === "general" || examType === "all") {
    // No auto-underline pool for general — return only the story's curated glosses.
    return [];
  }

  const { data: sets, error: setsErr } = await supabase
    .from("vocab_sets")
    .select("id")
    .ilike("exam_type", examType);
  if (setsErr) throw setsErr;
  if (!sets || sets.length === 0) return [];

  const setIds = sets.map((s) => s.id);

  const { fetchAllPages } = await import("@/lib/supabaseQuery");
  const rows = await fetchAllPages<{
    id: string;
    word: string;
    definition: string | null;
    uzbek_translation: string | null;
    example_sentence: string | null;
    pronunciation: string | null;
  }>((from, to) =>
    supabase
      .from("vocab_words")
      .select("id, word, definition, uzbek_translation, example_sentence, pronunciation")
      .in("set_id", setIds)
      .range(from, to)
  );

  return rows.map((r) => ({
    word: r.word,
    definition_en: r.definition ?? "",
    translation_uz: r.uzbek_translation ?? "",
    ipa: r.pronunciation ?? "",
    example: r.example_sentence ?? "",
    vocab_word_id: r.id,
  }));
}

export function useStoryVocabMatches(examType: ExamType) {
  return useQuery({
    queryKey: ["story-vocab-matches", examType],
    queryFn: () => fetchAllVocabForExam(examType),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });
}
