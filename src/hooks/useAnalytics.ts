import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useCallback } from "react";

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
    eventBuffer = [...eventsToSend.map(({ user_id, ...rest }) => rest), ...eventBuffer].slice(0, 100);
  }
}

function startFlushTimer() {
  if (flushTimer) return;
  flushTimer = setInterval(flushEvents, 30_000);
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
      flushEvents();
    };
  }, []);

  return { trackActivity };
}

// Admin analytics hooks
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
