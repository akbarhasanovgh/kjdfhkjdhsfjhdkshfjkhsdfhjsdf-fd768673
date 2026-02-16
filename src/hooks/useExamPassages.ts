import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ExamPassage {
  id: string;
  exam_type: string;
  title: string;
  passage_text: string;
  word_count: number;
  topic_category: string;
  difficulty_level: string;
  estimated_reading_time_minutes: number;
  vocabulary_level: string;
  reasoning_types: string[];
  ielts_band_target: number | null;
  sat_difficulty: number | null;
  writing_task_type: string | null;
  writing_prompt: string | null;
  writing_sample_answer: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ExamQuestion {
  id: string;
  passage_id: string;
  question_text: string;
  question_type: string;
  options: string[];
  correct_answer: number;
  explanation: string;
  reasoning_type: string;
  order_index: number;
}

export function useExamPassages(examType?: string) {
  return useQuery({
    queryKey: ["exam-passages", examType],
    queryFn: async () => {
      let query = supabase
        .from("exam_passages")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (examType) {
        query = query.eq("exam_type", examType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ExamPassage[];
    },
  });
}

export function useExamQuestions(passageId?: string) {
  return useQuery({
    queryKey: ["exam-questions", passageId],
    queryFn: async () => {
      if (!passageId) return [];
      const { data, error } = await supabase
        .from("exam_questions")
        .select("*")
        .eq("passage_id", passageId)
        .order("order_index");

      if (error) throw error;
      return data as ExamQuestion[];
    },
    enabled: !!passageId,
  });
}

export function useGenerateExamContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      exam_type: "ielts_reading" | "ielts_writing" | "sat_reading";
      difficulty: string;
      topic?: string;
      count?: number;
    }) => {
      const { data, error } = await supabase.functions.invoke("generate-exam-content", {
        body: params,
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["exam-passages"] });
    },
  });
}

export function useAllExamPassagesAdmin() {
  return useQuery({
    queryKey: ["exam-passages-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exam_passages")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ExamPassage[];
    },
  });
}
