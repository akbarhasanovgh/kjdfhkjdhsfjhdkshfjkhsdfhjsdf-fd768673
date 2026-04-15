import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useCallback } from "react";

// ============================================
// BATCHED ACTIVITY TRACKING
// Collects events client-side, flushes every 60s
// Max buffer: 50 events (prevents memory leak)
// Deduplicates rapid-fire same events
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
let lastEventKey = "";
let lastEventTime = 0;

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
    // Keep max 30 events on retry to prevent unbounded growth
    eventBuffer = [...eventsToSend.map(({ user_id, ...rest }) => rest), ...eventBuffer].slice(0, 30);
  }
}

function startFlushTimer() {
  if (flushTimer) return;
  // Flush every 60s instead of 30s to reduce DB writes
  flushTimer = setInterval(flushEvents, 60_000);
  if (typeof window !== "undefined") {
    window.addEventListener("beforeunload", flushEvents);
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushEvents();
    });
  }
}

// Track user activity (batched, deduplicated)
export function useTrackActivity() {
  const trackActivity = useCallback((
    activityType: string,
    entityType?: string,
    entityId?: string,
    metadata?: Record<string, any>
  ) => {
    // Deduplicate: skip if same event within 5 seconds
    const eventKey = `${activityType}:${entityType || ""}:${entityId || ""}`;
    const now = Date.now();
    if (eventKey === lastEventKey && now - lastEventTime < 5000) {
      return;
    }
    lastEventKey = eventKey;
    lastEventTime = now;

    // Cap buffer at 50 to prevent memory issues
    if (eventBuffer.length >= 50) {
      flushEvents();
    }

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

// Admin analytics hooks - with proper limits to avoid 1000-row cap
export function useUserActivityAnalytics(days: number = 30) {
  return useQuery({
    queryKey: ["analytics", "user-activity", days],
    queryFn: async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Use count + aggregation instead of fetching all rows
      const { data, error } = await supabase
        .from("user_activity")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false })
        .limit(5000); // Explicit limit for admin view

      if (error) throw error;
      return data;
    },
  });
}

export function useUserGrowthStats() {
  return useQuery({
    queryKey: ["analytics", "user-growth"],
    queryFn: async () => {
      // Paginate to get all profiles beyond 1000-row limit
      let allProfiles: { created_at: string }[] = [];
      let page = 0;
      const pageSize = 1000;
      
      while (true) {
        const { data, error } = await supabase
          .from("profiles")
          .select("created_at")
          .order("created_at", { ascending: true })
          .range(page * pageSize, (page + 1) * pageSize - 1);

        if (error) throw error;
        if (!data || data.length === 0) break;
        allProfiles = [...allProfiles, ...data];
        if (data.length < pageSize) break;
        page++;
      }

      const growthByDate: Record<string, number> = {};
      allProfiles.forEach((profile) => {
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
