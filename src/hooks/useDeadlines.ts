// useDeadlines — personal countdown deadlines (SAT, IELTS, university, custom)
// stored in `user_deadlines` and scoped to the signed-in user via RLS.
// Data persists indefinitely — multi-year application timelines are supported.
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export type DeadlineKind = "sat" | "ielts" | "university" | "custom";

export interface Deadline {
  id: string;
  user_id: string;
  title: string;
  deadline_date: string; // YYYY-MM-DD
  kind: DeadlineKind;
  note: string | null;
  expected_score: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Whole-day diff between today (local midnight) and the deadline.
 * Uses Math.floor so a deadline exactly N midnights away returns N — and
 * after the next local midnight passes, the value naturally drops by one.
 */
export function daysUntil(dateStr: string, now: Date = new Date()): number {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  return Math.floor((target.getTime() - today.getTime()) / 86400000);
}

/**
 * Returns a value that updates exactly when the local date rolls over
 * (i.e. at midnight). Components that read deadline countdowns should call
 * this and use the returned `now` so the displayed "kun qoldi" decrements
 * automatically every 24 hours without a page refresh.
 */
export function useDailyTick(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timeoutId: number;
    const scheduleNextMidnight = () => {
      const n = new Date();
      const next = new Date(n);
      next.setHours(24, 0, 1, 0); // next local midnight + 1s safety
      timeoutId = window.setTimeout(() => {
        setNow(new Date());
        scheduleNextMidnight();
      }, next.getTime() - n.getTime());
    };
    scheduleNextMidnight();

    // Also re-tick when the tab regains focus — handles laptops resumed
    // from sleep where setTimeout drifted past midnight.
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return now;
}

export function useDeadlines() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["deadlines", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("user_deadlines")
        .select("*")
        .eq("user_id", user.id)
        .order("deadline_date", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Deadline[];
    },
    enabled: !!user,
  });

  // Auto-purge: once a deadline's day has fully passed (days remaining < 0),
  // delete it from the database so it disappears from the UI. We re-run
  // whenever the data refreshes or the local day rolls over.
  const tick = useDailyTick();
  useEffect(() => {
    if (!user || !query.data || query.data.length === 0) return;
    const expiredIds = query.data
      .filter((d) => daysUntil(d.deadline_date, tick) < 0)
      .map((d) => d.id);
    if (expiredIds.length === 0) return;
    (async () => {
      const { error } = await supabase
        .from("user_deadlines")
        .delete()
        .in("id", expiredIds)
        .eq("user_id", user.id);
      if (!error) qc.invalidateQueries({ queryKey: ["deadlines", user.id] });
    })();
  }, [user, query.data, tick, qc]);

  return query;
}

export function useCreateDeadline() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { title: string; deadline_date: string; kind: DeadlineKind; note?: string; expected_score?: string }) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("user_deadlines")
        .insert({
          ...input,
          user_id: user.id,
          note: input.note ?? null,
          expected_score: input.expected_score?.trim() ? input.expected_score.trim() : null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Deadline;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deadlines", user?.id] });
      toast.success("Muddat qo'shildi");
    },
    onError: (e: any) => toast.error(e?.message ?? "Xatolik yuz berdi"),
  });
}

export function useDeleteDeadline() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_deadlines").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deadlines", user?.id] });
      toast.success("O'chirildi");
    },
  });
}
