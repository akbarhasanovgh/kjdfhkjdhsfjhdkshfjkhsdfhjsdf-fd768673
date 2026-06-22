// useMemes — read & write hooks for the Memlar (meme learning) feed.
// Memes are admin-curated and shared, so the public feed is highly cacheable.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { StoryGloss } from "@/hooks/useAiStories";

export type MemeTheme =
  | "test_strategies"
  | "philosophy"
  | "history"
  | "uzbek_history"
  | "life"
  | "science"
  | "motivation"
  | "sat_vocab"
  | "ielts_vocab";

export interface Meme {
  id: string;
  title: string;
  theme: MemeTheme;
  level: "easy" | "medium" | "hard";
  image_url: string | null;
  caption: string;
  explanation: string | null;
  source: "ai" | "manual";
  glosses: StoryGloss[];
  is_published: boolean;
  view_count: number;
  created_by: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export const MEME_THEMES: { value: MemeTheme; label: string; emoji: string }[] = [
  { value: "test_strategies", label: "Test strategiyalari", emoji: "🎯" },
  { value: "sat_vocab",       label: "SAT so‘zlar",         emoji: "📘" },
  { value: "ielts_vocab",     label: "IELTS so‘zlar",       emoji: "📗" },
  { value: "philosophy",      label: "Falsafa",             emoji: "🧠" },
  { value: "history",         label: "Tarix",               emoji: "🏛️" },
  { value: "uzbek_history",   label: "O‘zbek tarixi",       emoji: "🇺🇿" },
  { value: "science",         label: "Fan",                 emoji: "🔬" },
  { value: "motivation",      label: "Motivatsiya",         emoji: "🔥" },
  { value: "life",            label: "Hayotiy",             emoji: "✨" },
];

export function useMemes(filter?: { theme?: MemeTheme | "all" }) {
  const theme = filter?.theme ?? "all";
  return useQuery({
    queryKey: ["memes", theme],
    queryFn: async () => {
      let q = supabase
        .from("memes")
        .select("*")
        .eq("is_published", true)
        .order("published_at", { ascending: false, nullsFirst: false })
        // Cap at 100 newest — protects payload size as the table grows.
        // If we ever need older content, switch this hook to useInfiniteQuery.
        .range(0, 99);
      if (theme !== "all") q = q.eq("theme", theme);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as Meme[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useTrackMemeView() {
  return useMutation({
    mutationFn: async (memeId: string) => {
      await supabase.rpc("increment_meme_view", { target_meme_id: memeId });
    },
  });
}

// ---------- Admin ----------

export function useAdminMemes() {
  return useQuery({
    queryKey: ["admin-memes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("memes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Meme[];
    },
  });
}

export interface MemeUpsert {
  id?: string;
  title: string;
  theme: MemeTheme;
  level: "easy" | "medium" | "hard";
  image_url: string | null;
  caption: string;
  explanation: string | null;
  source: "ai" | "manual";
  glosses: StoryGloss[];
  is_published: boolean;
}

export function useUpsertMeme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: MemeUpsert) => {
      const payload = {
        title: input.title,
        theme: input.theme,
        level: input.level,
        image_url: input.image_url,
        caption: input.caption,
        explanation: input.explanation,
        source: input.source,
        glosses: input.glosses as unknown as never,
        is_published: input.is_published,
        published_at: input.is_published ? new Date().toISOString() : null,
      };
      if (input.id) {
        const { error } = await supabase.from("memes").update(payload).eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("memes").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-memes"] });
      qc.invalidateQueries({ queryKey: ["memes"] });
    },
  });
}

export function useDeleteMeme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("memes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-memes"] });
      qc.invalidateQueries({ queryKey: ["memes"] });
    },
  });
}
