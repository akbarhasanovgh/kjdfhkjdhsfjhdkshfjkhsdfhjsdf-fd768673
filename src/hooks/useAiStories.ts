// useAiStories — read-only hooks for the user-facing Eksperimentlar hub.
// Stories themselves are admin-curated and shared, so the data is highly
// cacheable. Per-user view records are kept tiny and updated debounced.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface StoryGloss {
  word: string;
  definition_en: string;
  translation_uz: string;
  ipa: string;
  example: string;
  vocab_word_id?: string | null;
  image_url?: string | null;
  audio_url?: string | null;
}

export interface AiStory {
  id: string;
  title: string;
  slug: string | null;
  exam_type: "sat" | "ielts" | "general";
  difficulty: "easy" | "medium" | "hard";
  vibe: string;
  cover_image_url: string | null;
  body: string;
  glosses: StoryGloss[];
  meme_gif_url: string | null;
  audio_url: string | null;
  word_count: number;
  reading_time_seconds: number;
  is_published: boolean;
  view_count: number;
  published_at: string | null;
  created_at: string;
}

export function useAiStories(filter?: {
  examType?: "sat" | "ielts" | "general" | "all";
}) {
  const examType = filter?.examType ?? "all";
  return useQuery({
    queryKey: ["ai-stories", examType],
    queryFn: async () => {
      let q = supabase
        .from("ai_stories")
        .select("*")
        .eq("is_published", true)
        .order("published_at", { ascending: false, nullsFirst: false })
        // Cap at 100 newest — protects payload size as the table grows.
        .range(0, 99);
      if (examType !== "all") q = q.eq("exam_type", examType);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as AiStory[];
    },
    // Stories are admin-curated; text never changes after publish. Cache 1 year.
    // Admin write paths explicitly invalidate ["ai-stories"].
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

export function useAiStory(id: string | undefined) {
  return useQuery({
    queryKey: ["ai-story", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_stories")
        .select("*")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as AiStory | null;
    },
    // A single story's body is immutable once published — cache 1 year.
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

/** Fire-and-forget: increment global view count when a user opens a story. */
export function useTrackStoryView() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (storyId: string) => {
      // Server-side atomic increment
      await supabase.rpc("increment_story_view", { target_story_id: storyId });
      if (user) {
        // Upsert per-user view row (silent if RLS blocks)
        await supabase.from("ai_story_views").upsert(
          { user_id: user.id, story_id: storyId },
          { onConflict: "user_id,story_id" },
        );
      }
    },
  });
}

/** Mark words the user explicitly hovered/saved as "learned". Debounce caller-side. */
export function useUpdateStoryProgress() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      storyId: string;
      wordsLearned: string[];
      scrollPct: number;
      completed?: boolean;
    }) => {
      if (!user) return;
      await supabase.from("ai_story_views").upsert(
        {
          user_id: user.id,
          story_id: input.storyId,
          words_learned: input.wordsLearned,
          scroll_pct: Math.min(100, Math.max(0, Math.round(input.scrollPct))),
          completed: input.completed ?? false,
        },
        { onConflict: "user_id,story_id" },
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ai-story-view"] });
    },
  });
}
