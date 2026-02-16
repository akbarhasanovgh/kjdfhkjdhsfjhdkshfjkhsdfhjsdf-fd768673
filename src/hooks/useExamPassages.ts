import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ExamPassage {
  id: string;
  exam_type: string;
  section: string;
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
  domain: string;
  skill: string;
  difficulty: string;
  score_band: number | null;
}

// Fetch all questions with their passage info for category counts
export function useExamCategoryCounts(examType?: string) {
  return useQuery({
    queryKey: ["exam-category-counts", examType],
    queryFn: async () => {
      let query = supabase
        .from("exam_questions")
        .select("id, domain, skill, difficulty, score_band, passage_id, exam_passages!inner(exam_type, section, is_active)")
        .eq("exam_passages.is_active", true);

      if (examType) {
        query = query.like("exam_passages.exam_type", `${examType}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Array<{
        id: string;
        domain: string;
        skill: string;
        difficulty: string;
        score_band: number | null;
        passage_id: string;
        exam_passages: { exam_type: string; section: string; is_active: boolean };
      }>;
    },
  });
}

// Fetch questions by skill for the question runner
export function useExamQuestionsBySkill(examType: string, domain: string, skill: string) {
  return useQuery({
    queryKey: ["exam-questions-by-skill", examType, domain, skill],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exam_questions")
        .select("*, exam_passages!inner(*)")
        .like("exam_passages.exam_type", `${examType}%`)
        .eq("exam_passages.is_active", true)
        .eq("domain", domain)
        .eq("skill", skill)
        .order("order_index");

      if (error) throw error;
      return data as unknown as Array<ExamQuestion & { exam_passages: ExamPassage }>;
    },
    enabled: !!examType && !!domain && !!skill,
  });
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
      queryClient.invalidateQueries({ queryKey: ["exam-category-counts"] });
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
