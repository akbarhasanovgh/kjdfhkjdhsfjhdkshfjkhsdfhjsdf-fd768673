import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useRef, useCallback } from "react";

// ============================================
// BATCHED ACTIVITY TRACKING
// Collects events client-side, flushes every 30s
// ============================================

interface ActivityEvent {
  activity_type: string;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Record<string, any>;
}

// Global event buffer
let eventBuffer: ActivityEvent[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;
let currentUserId: string | null = null;

async function flushEvents() {
  if (eventBuffer.length === 0 || !currentUserId) return;

  const eventsToSend = eventBuffer.map(e => ({
    ...e,
    user_id: currentUserId!,
  }));
  eventBuffer = [];

  try {
    await supabase.from("user_activity").insert(eventsToSend);
  } catch (err) {
    console.error("[Analytics] Failed to flush events:", err);
    // Re-add failed events (up to 100 to prevent memory leaks)
    eventBuffer = [...eventsToSend.map(({ user_id, ...rest }) => rest), ...eventBuffer].slice(0, 100);
  }
}

function startFlushTimer() {
  if (flushTimer) return;
  flushTimer = setInterval(flushEvents, 30_000);
  // Also flush on page unload
  if (typeof window !== "undefined") {
    window.addEventListener("beforeunload", flushEvents);
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushEvents();
    });
  }
}

// Track user activity (batched)
export function useTrackActivity() {
  const trackActivity = useCallback((
    activityType: string,
    entityType?: string,
    entityId?: string,
    metadata?: Record<string, any>
  ) => {
    eventBuffer.push({
      activity_type: activityType,
      entity_type: entityType || null,
      entity_id: entityId || null,
      metadata: metadata || {},
    });
  }, []);

  // Set user ID and start flush timer
  useEffect(() => {
    const setupUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        currentUserId = user.id;
        startFlushTimer();
      }
    };
    setupUser();

    return () => {
      // Flush remaining events on unmount
      flushEvents();
    };
  }, []);

  return { trackActivity };
}

// Admin analytics hooks
export function usePageViewsAnalytics(days: number = 30) {
  return useQuery({
    queryKey: ["analytics", "page-views", days],
    queryFn: async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await supabase
        .from("page_views")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });
}

export function useUserActivityAnalytics(days: number = 30) {
  return useQuery({
    queryKey: ["analytics", "user-activity", days],
    queryFn: async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await supabase
        .from("user_activity")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });
}

export function useUserGrowthStats() {
  return useQuery({
    queryKey: ["analytics", "user-growth"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("created_at")
        .order("created_at", { ascending: true });

      if (error) throw error;

      const growthByDate: Record<string, number> = {};
      data?.forEach((profile) => {
        const date = new Date(profile.created_at).toISOString().split("T")[0];
        growthByDate[date] = (growthByDate[date] || 0) + 1;
      });

      let cumulative = 0;
      const chartData = Object.entries(growthByDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => {
          cumulative += count;
          return { date, newUsers: count, totalUsers: cumulative };
        });

      return chartData;
    },
  });
}

export function useContentStats() {
  return useQuery({
    queryKey: ["analytics", "content-stats"],
    queryFn: async () => {
      const [universities, courses, blogs, badges] = await Promise.all([
        supabase.from("universities").select("id", { count: "exact", head: true }),
        supabase.from("courses").select("id", { count: "exact", head: true }),
        supabase.from("blog_posts").select("id", { count: "exact", head: true }),
        supabase.from("badges").select("id", { count: "exact", head: true }),
      ]);

      return {
        universities: universities.count || 0,
        courses: courses.count || 0,
        blogs: blogs.count || 0,
        badges: badges.count || 0,
      };
    },
  });
}

export function useRecentSignups(limit: number = 10) {
  return useQuery({
    queryKey: ["analytics", "recent-signups", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, user_id, full_name, email, created_at")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data;
    },
  });
}

export function usePopularPages(days: number = 7) {
  return useQuery({
    queryKey: ["analytics", "popular-pages", days],
    queryFn: async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await supabase
        .from("page_views")
        .select("page_path")
        .gte("created_at", startDate.toISOString());

      if (error) throw error;

      const pageCounts: Record<string, number> = {};
      data?.forEach((view) => {
        pageCounts[view.page_path] = (pageCounts[view.page_path] || 0) + 1;
      });

      return Object.entries(pageCounts)
        .map(([path, views]) => ({ path, views }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 10);
    },
  });
}

export function useActiveUsers(days: number = 7) {
  return useQuery({
    queryKey: ["analytics", "active-users", days],
    queryFn: async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data, error } = await supabase
        .from("page_views")
        .select("user_id, created_at")
        .gte("created_at", startDate.toISOString())
        .not("user_id", "is", null);

      if (error) throw error;

      const dailyUsers: Record<string, Set<string>> = {};
      data?.forEach((view) => {
        if (view.user_id) {
          const date = new Date(view.created_at).toISOString().split("T")[0];
          if (!dailyUsers[date]) dailyUsers[date] = new Set();
          dailyUsers[date].add(view.user_id);
        }
      });

      return Object.entries(dailyUsers)
        .map(([date, users]) => ({ date, activeUsers: users.size }))
        .sort((a, b) => a.date.localeCompare(b.date));
    },
  });
}
