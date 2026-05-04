// useReels — fetch published reels (short YouTube clips) and admin CRUD.
// Captions are handled natively by YouTube's embedded player on the user side.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPages } from "@/lib/supabaseQuery";

export interface Reel {
  id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  theme: string;
  level: string;
  language: string;
  source_url: string | null;
  view_count: number;
  is_published: boolean;
  created_at: string;
}

export function useReels() {
  return useQuery({
    queryKey: ["reels", "published"],
    queryFn: async (): Promise<Reel[]> => {
      const all = await fetchAllPages<Reel>((from, to) =>
        supabase
          .from("reels")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false })
          .range(from, to) as unknown as PromiseLike<{ data: Reel[] | null; error: unknown }>
      );
      return all;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminReels() {
  return useQuery({
    queryKey: ["reels", "admin"],
    queryFn: async (): Promise<Reel[]> => {
      const all = await fetchAllPages<Reel>((from, to) =>
        supabase
          .from("reels")
          .select("*")
          .order("created_at", { ascending: false })
          .range(from, to) as unknown as PromiseLike<{ data: Reel[] | null; error: unknown }>
      );
      return all;
    },
  });
}

export interface FetchedMeta {
  videoId: string;
  title?: string;
  duration?: number;
  thumbnail?: string;
}

export async function fetchYoutubeMeta(videoUrl: string): Promise<FetchedMeta> {
  const { data, error } = await supabase.functions.invoke("youtube-transcript", {
    body: { videoUrl },
  });
  if (error) throw error;
  if (data?.error && !data?.videoId) throw new Error(data.error);
  return {
    videoId: data.videoId,
    title: data.title,
    duration: data.duration,
    thumbnail: data.thumbnail,
  };
}

export interface ReelUpsert {
  id?: string;
  title: string;
  description?: string;
  youtube_video_id: string;
  thumbnail_url?: string | null;
  duration_seconds?: number | null;
  theme?: string;
  level?: string;
  language?: string;
  source_url?: string | null;
  is_published: boolean;
}

export function useUpsertReel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReelUpsert): Promise<Reel> => {
      const { data: { user } } = await supabase.auth.getUser();
      const payload = {
        ...input,
        captions: [] as unknown as never, // legacy column, send empty
        created_by: user?.id,
      };
      const q = input.id
        ? supabase.from("reels").update(payload).eq("id", input.id).select("*").single()
        : supabase.from("reels").insert(payload).select("*").single();
      const { data, error } = await q;
      if (error) throw error;
      return data as unknown as Reel;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reels"] });
    },
  });
}

export function useDeleteReel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reels").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reels"] }),
  });
}

export const REEL_THEMES = [
  { value: "general",   label: "Umumiy",      emoji: "🎬" },
  { value: "science",   label: "Fan",         emoji: "🔬" },
  { value: "history",   label: "Tarix",       emoji: "📜" },
  { value: "tech",      label: "Texnologiya", emoji: "💻" },
  { value: "philosophy",label: "Falsafa",     emoji: "🧠" },
  { value: "language",  label: "Til",         emoji: "🗣️" },
  { value: "career",    label: "Karyera",     emoji: "💼" },
] as const;
