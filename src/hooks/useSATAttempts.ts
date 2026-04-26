import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface SATQuestionAttempt {
  id: string;
  user_id: string;
  question_id: string;
  exam_type: string;
  domain: string | null;
  selected_answer: number;
  correct_answer: number;
  is_correct: boolean;
  attempts_count: number;
  is_marked: boolean;
  created_at: string;
  updated_at: string;
}

export function useSATAttempts(examType: string, questionIds: string[]) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["sat-attempts", user?.id, examType, questionIds.join(",")],
    queryFn: async () => {
      if (!user || questionIds.length === 0) return {} as Record<string, SATQuestionAttempt>;
      const { data, error } = await supabase
        .from("sat_question_attempts")
        .select("*")
        .eq("user_id", user.id)
        .eq("exam_type", examType)
        .in("question_id", questionIds);

      if (error) throw error;
      const map: Record<string, SATQuestionAttempt> = {};
      (data || []).forEach((row) => {
        map[row.question_id] = row as SATQuestionAttempt;
      });
      return map;
    },
    enabled: !!user && questionIds.length > 0,
    staleTime: 30_000,
  });
}

export function useSaveSATAttempt() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      question_id: string;
      exam_type: string;
      domain?: string | null;
      selected_answer: number;
      correct_answer: number;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const is_correct = data.selected_answer === data.correct_answer;

      // Read existing — once is_correct=true, freeze the record (don't overwrite stats)
      const { data: existing } = await supabase
        .from("sat_question_attempts")
        .select("attempts_count, is_correct, selected_answer")
        .eq("user_id", user.id)
        .eq("question_id", data.question_id)
        .maybeSingle();

      // If already solved correctly, skip writes — preserves the "first-try" history
      if (existing?.is_correct) {
        return existing as unknown as SATQuestionAttempt;
      }

      const attempts_count = (existing?.attempts_count ?? 0) + 1;

      const { data: result, error } = await supabase
        .from("sat_question_attempts")
        .upsert(
          {
            user_id: user.id,
            question_id: data.question_id,
            exam_type: data.exam_type,
            domain: data.domain ?? null,
            selected_answer: data.selected_answer,
            correct_answer: data.correct_answer,
            is_correct,
            attempts_count,
          },
          { onConflict: "user_id,question_id" }
        )
        .select()
        .single();

      if (error) throw error;
      return result as SATQuestionAttempt;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["sat-attempts", user?.id, vars.exam_type] });
    },
  });
}
