// useReels — fetch published reels (short YouTube clips with synced captions)
// and admin CRUD with YouTube URL → captions auto-fetch.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Caption { start: number; dur: number; text: string }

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
  captions: Caption[];
  source_url: string | null;
  view_count: number;
  is_published: boolean;
  created_at: string;
}

export function useReels() {
  return useQuery({
    queryKey: ["reels", "published"],
    queryFn: async (): Promise<Reel[]> => {
      const { data, error } = await supabase
        .from("reels")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return (data ?? []) as unknown as Reel[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminReels() {
  return useQuery({
    queryKey: ["reels", "admin"],
    queryFn: async (): Promise<Reel[]> => {
      const { data, error } = await supabase
        .from("reels")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Reel[];
    },
  });
}

export interface FetchedTranscript {
  videoId: string;
  captions: Caption[];
  language: string | null;
  title?: string;
  duration?: number;
  thumbnail?: string;
  warning?: string;
}

export async function fetchYoutubeTranscript(videoUrl: string): Promise<FetchedTranscript> {
  const { data, error } = await supabase.functions.invoke("youtube-transcript", {
    body: { videoUrl },
  });
  if (error) throw error;
  // Only throw on hard errors — missing captions returns a warning + metadata.
  if (data?.error && !data?.videoId) throw new Error(data.error);
  return {
    videoId: data.videoId,
    captions: data.captions ?? [],
    language: data.language ?? null,
    title: data.title,
    duration: data.duration,
    thumbnail: data.thumbnail,
    warning: data.warning,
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
  captions: Caption[];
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
        captions: input.captions as unknown as never,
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
