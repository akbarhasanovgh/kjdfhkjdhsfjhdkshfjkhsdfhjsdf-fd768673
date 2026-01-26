import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface CustomTestQuestion {
  id: string;
  test_id: string;
  question: string;
  question_image_url: string | null;
  options: string[];
  correct_answer: number;
  explanation: string | null;
  order_index: number;
  created_at: string;
}

export interface CustomTest {
  id: string;
  title: string;
  description: string | null;
  test_type: string;
  category: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useCustomTests() {
  return useQuery({
    queryKey: ["custom-tests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_tests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as CustomTest[];
    },
  });
}

export function useCustomTestQuestions(testId: string | undefined) {
  return useQuery({
    queryKey: ["custom-test-questions", testId],
    queryFn: async () => {
      if (!testId) return [];
      const { data, error } = await supabase
        .from("custom_test_questions")
        .select("*")
        .eq("test_id", testId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as CustomTestQuestion[];
    },
    enabled: !!testId,
  });
}

export function useAdminCustomTests() {
  const queryClient = useQueryClient();

  const tests = useQuery({
    queryKey: ["admin-custom-tests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_tests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as CustomTest[];
    },
  });

  const createTest = useMutation({
    mutationFn: async (test: Omit<CustomTest, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("custom_tests")
        .insert(test)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-custom-tests"] });
      queryClient.invalidateQueries({ queryKey: ["custom-tests"] });
      toast.success("Test created successfully");
    },
    onError: (error) => {
      toast.error("Failed to create test: " + error.message);
    },
  });

  const updateTest = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CustomTest> & { id: string }) => {
      const { data, error } = await supabase
        .from("custom_tests")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-custom-tests"] });
      queryClient.invalidateQueries({ queryKey: ["custom-tests"] });
      toast.success("Test updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update test: " + error.message);
    },
  });

  const deleteTest = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("custom_tests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-custom-tests"] });
      queryClient.invalidateQueries({ queryKey: ["custom-tests"] });
      toast.success("Test deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete test: " + error.message);
    },
  });

  return { tests, createTest, updateTest, deleteTest };
}

export function useAdminTestQuestions(testId: string | undefined) {
  const queryClient = useQueryClient();

  const questions = useQuery({
    queryKey: ["admin-test-questions", testId],
    queryFn: async () => {
      if (!testId) return [];
      const { data, error } = await supabase
        .from("custom_test_questions")
        .select("*")
        .eq("test_id", testId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as CustomTestQuestion[];
    },
    enabled: !!testId,
  });

  const createQuestion = useMutation({
    mutationFn: async (question: Omit<CustomTestQuestion, "id" | "created_at">) => {
      const { data, error } = await supabase
        .from("custom_test_questions")
        .insert({
          test_id: question.test_id,
          question: question.question,
          question_image_url: question.question_image_url,
          options: JSON.stringify(question.options),
          correct_answer: question.correct_answer,
          explanation: question.explanation,
          order_index: question.order_index,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["custom-test-questions", testId] });
      toast.success("Question added successfully");
    },
    onError: (error) => {
      toast.error("Failed to add question: " + error.message);
    },
  });

  const updateQuestion = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CustomTestQuestion> & { id: string }) => {
      const updateData: Record<string, unknown> = {};
      if (updates.question !== undefined) updateData.question = updates.question;
      if (updates.question_image_url !== undefined) updateData.question_image_url = updates.question_image_url;
      if (updates.options !== undefined) updateData.options = JSON.stringify(updates.options);
      if (updates.correct_answer !== undefined) updateData.correct_answer = updates.correct_answer;
      if (updates.explanation !== undefined) updateData.explanation = updates.explanation;
      if (updates.order_index !== undefined) updateData.order_index = updates.order_index;
      
      const { data, error } = await supabase
        .from("custom_test_questions")
        .update(updateData)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["custom-test-questions", testId] });
      toast.success("Question updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update question: " + error.message);
    },
  });

  const deleteQuestion = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("custom_test_questions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["custom-test-questions", testId] });
      toast.success("Question deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete question: " + error.message);
    },
  });

  return { questions, createQuestion, updateQuestion, deleteQuestion };
}
