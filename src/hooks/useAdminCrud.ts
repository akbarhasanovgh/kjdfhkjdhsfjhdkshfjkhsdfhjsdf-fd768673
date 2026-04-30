import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type TableName = "universities" | "courses" | "blog_posts" | "badges" | 
  "videos" | "notifications" | "extracurricular_categories" | "extracurricular_ideas" | 
  "majors" | "scholarships" | "learning_courses" | "learning_videos" | 
  "mock_test_results" | "announcements" | "podcasts" | "cinema_clips" |
  "podcast_episodes" | "cinema_videos";

// Generic admin CRUD hook factory
export function useAdminCrud<T extends { id: string }>(tableName: TableName) {
  const queryClient = useQueryClient();

  const items = useQuery({
    queryKey: [tableName],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as T[];
    },
  });

  const create = useMutation({
    mutationFn: async (item: Omit<T, "id" | "created_at">) => {
      const { data, error } = await supabase
        .from(tableName)
        .insert(item as never)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [tableName] });
      toast.success("Muvaffaqiyatli yaratildi");
    },
    onError: (error) => {
      toast.error("Yaratishda xatolik: " + error.message);
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<T> & { id: string }) => {
      const { data, error } = await supabase
        .from(tableName)
        .update(updates as never)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [tableName] });
      toast.success("Muvaffaqiyatli yangilandi");
    },
    onError: (error) => {
      toast.error("Yangilashda xatolik: " + error.message);
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(tableName).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [tableName] });
      toast.success("Muvaffaqiyatli o'chirildi");
    },
    onError: (error) => {
      toast.error("O'chirishda xatolik: " + error.message);
    },
  });

  return { items, create, update, remove };
}

// Specific typed hooks
export interface Video {
  id: string;
  title: string;
  description: string | null;
  embed_url: string;
  thumbnail_url: string | null;
  course_id: string | null;
  category: string | null;
  tags: string[];
  duration: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  template_type: string;
  target_audience: string;
  is_active: boolean;
  schedule_at: string | null;
  sent_at: string | null;
  created_at: string;
}

export const useAdminVideos = () => useAdminCrud<Video>("videos");
export const useAdminNotifications = () => useAdminCrud<Notification>("notifications");
