import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

interface LearningProgressStats {
  totalCoursesCompleted: number;
  totalVideosWatched: number;
  totalVideosCompleted: number;
  totalWatchedMinutes: number;
  coursesInProgress: number;
  overallCompletionPercent: number;
}

export interface CourseProgress {
  courseId: string;
  startedVideos: number;
  completedVideos: number;
  totalVideos: number;
  progressPercent: number;
  isCompleted: boolean;
}

export function useLearningProgressStats() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["learning-progress-stats", user?.id],
    queryFn: async (): Promise<LearningProgressStats> => {
      if (!user) {
        return {
          totalCoursesCompleted: 0,
          totalVideosWatched: 0,
          totalVideosCompleted: 0,
          totalWatchedMinutes: 0,
          coursesInProgress: 0,
          overallCompletionPercent: 0,
        };
      }

      // Fetch all progress for this user
      const { data: progress, error: progressError } = await supabase
        .from("learning_progress")
        .select("course_id, video_id, is_completed, watched_seconds")
        .eq("user_id", user.id);

      if (progressError) throw progressError;

      // Fetch all videos to calculate total per course
      const { data: videos, error: videosError } = await supabase
        .from("learning_videos")
        .select("id, course_id, duration");

      if (videosError) throw videosError;

      // Group videos by course
      const videosByCourse: Record<string, string[]> = {};
      videos?.forEach((v) => {
        if (!videosByCourse[v.course_id]) videosByCourse[v.course_id] = [];
        videosByCourse[v.course_id].push(v.id);
      });

      // Calculate stats
      const completedVideos = progress?.filter((p) => p.is_completed) || [];
      const totalWatchedSeconds = progress?.reduce((acc, p) => acc + (p.watched_seconds || 0), 0) || 0;
      
      // Group progress by course
      const progressByCourse: Record<string, { completed: number; total: number }> = {};
      progress?.forEach((p) => {
        if (!progressByCourse[p.course_id]) {
          progressByCourse[p.course_id] = { 
            completed: 0, 
            total: videosByCourse[p.course_id]?.length || 0 
          };
        }
        if (p.is_completed) {
          progressByCourse[p.course_id].completed++;
        }
      });

      // Count courses completed (all videos completed)
      let coursesCompleted = 0;
      let coursesInProgress = 0;
      Object.entries(progressByCourse).forEach(([courseId, data]) => {
        const totalVideos = videosByCourse[courseId]?.length || 0;
        if (totalVideos > 0 && data.completed >= totalVideos) {
          coursesCompleted++;
        } else if (data.completed > 0) {
          coursesInProgress++;
        }
      });

      // Calculate overall completion
      const totalPossibleVideos = Object.values(progressByCourse).reduce((acc, d) => acc + d.total, 0);
      const totalCompletedVideos = completedVideos.length;
      const overallCompletionPercent = totalPossibleVideos > 0 
        ? Math.round((totalCompletedVideos / totalPossibleVideos) * 100)
        : 0;

      return {
        totalCoursesCompleted: coursesCompleted,
        totalVideosWatched: progress?.length || 0,
        totalVideosCompleted: completedVideos.length,
        totalWatchedMinutes: Math.round(totalWatchedSeconds / 60),
        coursesInProgress,
        overallCompletionPercent,
      };
    },
    enabled: !!user,
  });
}

// Get progress for all courses (for displaying on course cards)
export function useAllCoursesProgress() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["all-courses-progress", user?.id],
    staleTime: 0,
    refetchOnMount: true,
    queryFn: async (): Promise<Record<string, CourseProgress>> => {
      if (!user) return {};

      // Fetch all progress for this user
      const { data: progress, error: progressError } = await supabase
        .from("learning_progress")
        // watched_seconds lets us show progress even if the user hasn't explicitly marked a video completed
        .select("course_id, video_id, is_completed, watched_seconds")
        .eq("user_id", user.id);

      if (progressError) throw progressError;

      // Fetch all videos to calculate total per course
      const { data: videos, error: videosError } = await supabase
        .from("learning_videos")
        .select("id, course_id");

      if (videosError) throw videosError;

      // Group videos by course
      const videosByCourse: Record<string, string[]> = {};
      videos?.forEach((v) => {
        if (!videosByCourse[v.course_id]) videosByCourse[v.course_id] = [];
        videosByCourse[v.course_id].push(v.id);
      });

      // Calculate progress per course
      const courseProgress: Record<string, CourseProgress> = {};
      
      // Initialize all courses with zero progress
      Object.keys(videosByCourse).forEach((courseId) => {
        courseProgress[courseId] = {
          courseId,
          startedVideos: 0,
          completedVideos: 0,
          totalVideos: videosByCourse[courseId].length,
          progressPercent: 0,
          isCompleted: false,
        };
      });

      // Count started/completed videos per course (dedupe by video_id)
      const startedByCourse: Record<string, Set<string>> = {};
      const completedByCourse: Record<string, Set<string>> = {};

      progress?.forEach((p) => {
        const cp = courseProgress[p.course_id];
        if (!cp) return;

        const watchedSeconds = (p as any).watched_seconds as number | null | undefined;
        const isStarted = !!p.is_completed || (watchedSeconds ?? 0) > 0;

        if (isStarted) {
          if (!startedByCourse[p.course_id]) startedByCourse[p.course_id] = new Set();
          startedByCourse[p.course_id].add(p.video_id);
        }

        if (p.is_completed) {
          if (!completedByCourse[p.course_id]) completedByCourse[p.course_id] = new Set();
          completedByCourse[p.course_id].add(p.video_id);
        }
      });

      Object.keys(courseProgress).forEach((courseId) => {
        courseProgress[courseId].startedVideos = startedByCourse[courseId]?.size ?? 0;
        courseProgress[courseId].completedVideos = completedByCourse[courseId]?.size ?? 0;
      });

      // Calculate percentages and completion status
      Object.values(courseProgress).forEach((cp) => {
        if (cp.totalVideos > 0) {
          // Prefer completed % when available; otherwise show started %.
          // This matches the UX expectation: as soon as you watch any part of a video, the course shows progress.
          const numerator = cp.completedVideos > 0 ? cp.completedVideos : cp.startedVideos;
          cp.progressPercent = Math.round((numerator / cp.totalVideos) * 100);
          cp.isCompleted = cp.completedVideos >= cp.totalVideos;
        }
      });

      return courseProgress;
    },
    enabled: !!user,
  });
}
