import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface PodcastSeries {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  channel_title: string | null;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface PodcastEpisode {
  id: string;
  series_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
  created_at: string;
}

export interface PodcastNote {
  id: string;
  user_id: string;
  series_id: string;
  episode_id: string | null;
  content: string;
  timestamp_seconds: number | null;
  created_at: string;
  updated_at: string;
}

export const PODCAST_CATEGORIES = [
  "Computer Science",
  "Filmmaking",
  "Politics",
  "Engineering",
  "Humanitarian",
  "Art",
  "Science",
  "Biology",
  "Education",
  "Other",
];

// Fetch all podcast series
export function usePodcastSeries(category?: string) {
  return useQuery({
    queryKey: ["podcast-series", category],
    queryFn: async () => {
      let query = supabase
        .from("podcast_series")
        .select("*")
        .order("created_at", { ascending: false });

      if (category && category !== "All") {
        query = query.eq("category", category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as PodcastSeries[];
    },
  });
}

// Fetch single podcast series with episodes
export function usePodcastSeriesDetail(seriesId: string) {
  return useQuery({
    queryKey: ["podcast-series-detail", seriesId],
    queryFn: async () => {
      const { data: series, error: seriesError } = await supabase
        .from("podcast_series")
        .select("*")
        .eq("id", seriesId)
        .maybeSingle();

      if (seriesError) throw seriesError;
      if (!series) return null;

      const { data: episodes, error: episodesError } = await supabase
        .from("podcast_episodes")
        .select("*")
        .eq("series_id", seriesId)
        .order("order_index", { ascending: true });

      if (episodesError) throw episodesError;

      return {
        series: series as PodcastSeries,
        episodes: episodes as PodcastEpisode[],
      };
    },
    enabled: !!seriesId,
  });
}

// Fetch podcast categories
export function usePodcastCategories() {
  return useQuery({
    queryKey: ["podcast-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("podcast_series")
        .select("category")
        .order("category");

      if (error) throw error;

      const categories = [...new Set(data.map((d) => d.category))];
      return categories;
    },
  });
}

// Fetch notes for a podcast series
export function usePodcastNotes(seriesId: string, episodeId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["podcast-notes", seriesId, episodeId, user?.id],
    queryFn: async () => {
      if (!user) return [];

      let query = supabase
        .from("podcast_notes")
        .select("*")
        .eq("series_id", seriesId)
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (episodeId) {
        query = query.eq("episode_id", episodeId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as PodcastNote[];
    },
    enabled: !!user && !!seriesId,
  });
}

// Save podcast note
export function useSavePodcastNote() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      seriesId,
      episodeId,
      content,
      timestampSeconds,
    }: {
      id?: string;
      seriesId: string;
      episodeId?: string;
      content: string;
      timestampSeconds?: number;
    }) => {
      if (!user) throw new Error("Not authenticated");

      if (id) {
        const { data, error } = await supabase
          .from("podcast_notes")
          .update({ content, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from("podcast_notes")
          .insert({
            user_id: user.id,
            series_id: seriesId,
            episode_id: episodeId || null,
            content,
            timestamp_seconds: timestampSeconds || null,
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["podcast-notes", variables.seriesId] });
    },
  });
}

// Delete podcast note
export function useDeletePodcastNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, seriesId }: { id: string; seriesId: string }) => {
      const { error } = await supabase.from("podcast_notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["podcast-notes", variables.seriesId] });
    },
  });
}
