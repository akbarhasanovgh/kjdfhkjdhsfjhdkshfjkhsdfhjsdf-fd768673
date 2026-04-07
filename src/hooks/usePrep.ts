import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface PrepCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  exam_type: string;
  parent_id: string | null;
  order_index: number;
  is_active: boolean;
}

export interface PrepLesson {
  id: string;
  category_id: string;
  title: string;
  content_type: string;
  content_text: string | null;
  video_url: string | null;
  video_id: string | null;
  order_index: number;
  difficulty: string | null;
  duration_minutes: number | null;
  is_free: boolean;
  is_active: boolean;
}

export interface PrepUserProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  is_completed: boolean;
  score: number | null;
  time_spent_seconds: number | null;
  last_accessed_at: string | null;
}

export function useExamCategories(examType?: string) {
  return useQuery({
    queryKey: ["prep-categories", examType],
    queryFn: async () => {
      let query = supabase
        .from("prep_categories")
        .select("*")
        .order("order_index");

      if (examType) {
        query = query.eq("exam_type", examType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as PrepCategory[];
    },
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

export function useRootCategories() {
  return useQuery({
    queryKey: ["prep-root-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prep_categories")
        .select("*")
        .is("parent_id", null)
        .order("order_index");

      if (error) throw error;
      return data as PrepCategory[];
    },
    staleTime: 1000 * 60 * 60,
  });
}

export function useSubCategories(parentId?: string) {
  return useQuery({
    queryKey: ["prep-subcategories", parentId],
    queryFn: async () => {
      if (!parentId) return [];
      const { data, error } = await supabase
        .from("prep_categories")
        .select("*")
        .eq("parent_id", parentId)
        .order("order_index");

      if (error) throw error;
      return data as PrepCategory[];
    },
    enabled: !!parentId,
    staleTime: 1000 * 60 * 60,
  });
}

export function usePrepLessons(categoryId?: string) {
  return useQuery({
    queryKey: ["prep-lessons", categoryId],
    queryFn: async () => {
      if (!categoryId) return [];
      const { data, error } = await supabase
        .from("prep_lessons")
        .select("*")
        .eq("category_id", categoryId)
        .order("order_index");

      if (error) throw error;
      return data as PrepLesson[];
    },
    enabled: !!categoryId,
    staleTime: 1000 * 60 * 30,
  });
}

export function useUserPrepProgress() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["prep-progress", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("prep_user_progress")
        .select("*")
        .eq("user_id", user.id);

      if (error) throw error;
      return data as PrepUserProgress[];
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5,
  });
}

export function useMarkLessonComplete() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (lessonId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("prep_user_progress")
        .upsert(
          {
            user_id: user.id,
            lesson_id: lessonId,
            is_completed: true,
            last_accessed_at: new Date().toISOString(),
          },
          { onConflict: "user_id,lesson_id" }
        );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prep-progress"] });
    },
  });
}
