import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface LearningCourse {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  category: string;
  level: string | null;
  instructor: string | null;
  total_duration: string | null;
  is_featured: boolean | null;
  has_code_compiler: boolean | null;
  has_ai_helper: boolean | null;
  video_max_height_vh: number | null;
  video_max_height_with_tools_vh: number | null;
  created_at: string;
  updated_at: string;
}

export interface LearningVideo {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
  created_at: string;
}

export interface LearningProgress {
  id: string;
  user_id: string;
  course_id: string;
  video_id: string;
  watched_seconds: number | null;
  is_completed: boolean | null;
  last_watched_at: string | null;
}

export interface LearningNote {
  id: string;
  user_id: string;
  course_id: string;
  video_id: string | null;
  content: string;
  timestamp_seconds: number | null;
  created_at: string;
  updated_at: string;
}

// Fetch all learning courses
export function useLearningCourses(category?: string) {
  return useQuery({
    queryKey: ["learning-courses", category],
    queryFn: async () => {
      let query = supabase
        .from("learning_courses")
        .select("*")
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (category && category !== "all") {
        query = query.eq("category", category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as LearningCourse[];
    },
  });
}

// Fetch single course with videos
export function useLearningCourse(courseId: string) {
  return useQuery({
    queryKey: ["learning-course", courseId],
    queryFn: async () => {
      const { data: course, error: courseError } = await supabase
        .from("learning_courses")
        .select("*")
        .eq("id", courseId)
        .maybeSingle();

      if (courseError) throw courseError;
      if (!course) return null;

      const { data: videos, error: videosError } = await supabase
        .from("learning_videos")
        .select("*")
        .eq("course_id", courseId)
        .order("order_index", { ascending: true });

      if (videosError) throw videosError;

      return {
        course: course as LearningCourse,
        videos: videos as LearningVideo[],
      };
    },
    enabled: !!courseId,
  });
}

// Fetch user's progress for a course
export function useLearningProgress(courseId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["learning-progress", courseId, user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("learning_progress")
        .select("*")
        .eq("course_id", courseId)
        .eq("user_id", user.id);

      if (error) throw error;
      return data as LearningProgress[];
    },
    enabled: !!user && !!courseId,
  });
}

// Update video progress
export function useUpdateProgress() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      courseId,
      videoId,
      watchedSeconds,
      isCompleted,
    }: {
      courseId: string;
      videoId: string;
      watchedSeconds?: number;
      isCompleted?: boolean;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("learning_progress")
        .upsert(
          {
            user_id: user.id,
            course_id: courseId,
            video_id: videoId,
            watched_seconds: watchedSeconds,
            is_completed: isCompleted,
            last_watched_at: new Date().toISOString(),
          },
          { onConflict: "user_id,video_id" }
        )
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["learning-progress", variables.courseId] });
      queryClient.invalidateQueries({ queryKey: ["learning-progress-stats"] });
      queryClient.invalidateQueries({ queryKey: ["all-courses-progress"] });
    },
  });
}

// Fetch notes for a video
export function useLearningNotes(courseId: string, videoId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["learning-notes", courseId, videoId, user?.id],
    queryFn: async () => {
      if (!user) return [];

      let query = supabase
        .from("learning_notes")
        .select("*")
        .eq("course_id", courseId)
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (videoId) {
        query = query.eq("video_id", videoId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as LearningNote[];
    },
    enabled: !!user && !!courseId,
  });
}

// Create/update note
export function useSaveLearningNote() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      courseId,
      videoId,
      content,
      timestampSeconds,
    }: {
      id?: string;
      courseId: string;
      videoId?: string;
      content: string;
      timestampSeconds?: number;
    }) => {
      if (!user) throw new Error("Not authenticated");

      if (id) {
        // Update existing note
        const { data, error } = await supabase
          .from("learning_notes")
          .update({ content, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Create new note
        const { data, error } = await supabase
          .from("learning_notes")
          .insert({
            user_id: user.id,
            course_id: courseId,
            video_id: videoId || null,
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
      queryClient.invalidateQueries({ queryKey: ["learning-notes", variables.courseId] });
    },
  });
}

// Delete note
export function useDeleteLearningNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, courseId }: { id: string; courseId: string }) => {
      const { error } = await supabase.from("learning_notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["learning-notes", variables.courseId] });
    },
  });
}

// Get unique categories
export function useLearningCategories() {
  return useQuery({
    queryKey: ["learning-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_courses")
        .select("category")
        .order("category");

      if (error) throw error;

      const categories = [...new Set(data.map((d) => d.category))];
      return categories;
    },
  });
}
