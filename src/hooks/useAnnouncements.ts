import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Announcement {
  id: string;
  title: string;
  message: string;
  image_url: string | null;
  link_url: string | null;
  blog_post_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Public hook — fetches active announcements for the bell dropdown.
 * Newest first. Light cache to avoid hammering the DB.
 */
export function useAnnouncements() {
  return useQuery({
    queryKey: ["announcements", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements" as never)
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as unknown as Announcement[];
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}
