import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Podcast {
  id: string;
  title: string;
  description: string | null;
  audio_url: string;
  cover_image: string | null;
  duration: string | null;
  language: "english" | "russian" | "uzbek" | "french";
  created_at: string;
}

export function usePodcasts(language?: string) {
  return useQuery({
    queryKey: ["podcasts", language],
    queryFn: async () => {
      let query = supabase
        .from("podcasts")
        .select("*")
        .order("created_at", { ascending: false });

      if (language) {
        query = query.eq("language", language);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Podcast[];
    },
  });
}
