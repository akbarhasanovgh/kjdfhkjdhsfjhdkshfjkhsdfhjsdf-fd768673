import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface MockTestResult {
  id: string;
  user_id: string;
  test_type: 'sat' | 'toefl' | 'ielts';
  section: string | null;
  score: number;
  max_score: number;
  correct_answers: number;
  total_questions: number;
  time_taken_seconds: number | null;
  answers: Record<string, number> | null;
  created_at: string;
}

export function useMockTestResults() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mock-test-results", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("mock_test_results")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as MockTestResult[];
    },
    enabled: !!user,
  });
}

export function useSaveMockTestResult() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      test_type: 'sat' | 'toefl' | 'ielts';
      section?: string;
      score: number;
      max_score: number;
      correct_answers: number;
      total_questions: number;
      time_taken_seconds?: number;
      answers?: Record<string, number>;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { data: result, error } = await supabase
        .from("mock_test_results")
        .insert({
          user_id: user.id,
          test_type: data.test_type,
          section: data.section || null,
          score: data.score,
          max_score: data.max_score,
          correct_answers: data.correct_answers,
          total_questions: data.total_questions,
          time_taken_seconds: data.time_taken_seconds || null,
          answers: data.answers || null,
        })
        .select()
        .single();

      if (error) throw error;
      return result as MockTestResult;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mock-test-results"] });
    },
  });
}
