import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { addDays, format } from "date-fns";

export type Recurrence = "none" | "daily" | "every_other_day" | "weekly";

export interface Todo {
  id: string;
  user_id: string;
  title: string;
  is_completed: boolean;
  due_date: string | null;
  priority: "low" | "medium" | "high" | null;
  recurrence: Recurrence;
  series_id: string | null;
  created_at: string;
  updated_at: string;
}

export function useTodos() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["todos", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("todos")
        .select("*")
        .eq("user_id", user.id)
        .order("is_completed", { ascending: true })
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Todo[];
    },
    enabled: !!user,
  });
}

export interface CreateTodoInput {
  title: string;
  priority?: "low" | "medium" | "high";
  due_date?: string | null;
  recurrence?: Recurrence;
  /** How many future occurrences to generate when recurrence != 'none'. Default 14. */
  occurrences?: number;
}

/**
 * Create a single todo OR a recurring series.
 * For recurring tasks, we materialize N future instances upfront — this is
 * simpler than a runtime expander, supports offline reads, and keeps the
 * calendar honest. Each instance shares a `series_id`.
 */
export function useCreateTodo() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTodoInput) => {
      if (!user) throw new Error("Not authenticated");
      const recurrence: Recurrence = input.recurrence ?? "none";
      const startDate = input.due_date ? new Date(input.due_date + "T00:00:00") : new Date();

      // Single task
      if (recurrence === "none") {
        const { data, error } = await supabase
          .from("todos")
          .insert({
            title: input.title,
            priority: input.priority ?? "medium",
            due_date: input.due_date ?? null,
            recurrence: "none",
            user_id: user.id,
          })
          .select()
          .single();
        if (error) throw error;
        return [data];
      }

      // Recurring series
      const stepDays = recurrence === "daily" ? 1 : recurrence === "every_other_day" ? 2 : 7;
      const count = Math.min(Math.max(input.occurrences ?? 14, 1), 60);
      const seriesId = crypto.randomUUID();
      const rows = Array.from({ length: count }, (_, i) => ({
        title: input.title,
        priority: input.priority ?? "medium",
        due_date: format(addDays(startDate, i * stepDays), "yyyy-MM-dd"),
        recurrence,
        series_id: seriesId,
        user_id: user.id,
      }));

      // Insert one-by-one so the per-day trigger doesn't reject the whole batch
      // when one day is full. We collect what succeeded and surface partial errors.
      const inserted: any[] = [];
      let lastError: any = null;
      for (const row of rows) {
        const { data, error } = await supabase.from("todos").insert(row).select().single();
        if (error) { lastError = error; continue; }
        inserted.push(data);
      }
      if (inserted.length === 0 && lastError) throw lastError;
      return inserted;
    },
    onSuccess: (rows) => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      if (rows && rows.length > 1) {
        toast.success(`${rows.length} ta vazifa rejaga qo'shildi`);
      }
    },
    onError: (error: any) => {
      const msg = error?.message ?? "";
      if (msg.includes("limiti tugadi")) {
        toast.error(msg);
      } else {
        toast.error("Vazifa yaratishda xatolik: " + msg);
      }
    },
  });
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Todo> & { id: string }) => {
      const { data, error } = await supabase
        .from("todos")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("todos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });
}

/** Delete an entire recurring series (all future + past instances). */
export function useDeleteTodoSeries() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (seriesId: string) => {
      const { error } = await supabase.from("todos").delete().eq("series_id", seriesId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      toast.success("Takrorlanuvchi vazifa o'chirildi");
    },
  });
}
