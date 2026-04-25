// useDeadlines — personal countdown deadlines (SAT, IELTS, university, custom)
// stored in `user_deadlines` and scoped to the signed-in user via RLS.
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
  created_at: string;
  updated_at: string;
}

export function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

export function useDeadlines() {
  const { user } = useAuth();
  return useQuery({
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
}

export function useCreateDeadline() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { title: string; deadline_date: string; kind: DeadlineKind; note?: string }) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("user_deadlines")
        .insert({ ...input, user_id: user.id, note: input.note ?? null })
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
