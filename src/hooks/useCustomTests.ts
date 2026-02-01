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
  use_in_battle?: boolean;
  battle_theme_id?: string | null;
  synced_battle_question_id?: string | null;
}

export interface BattleTheme {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  grade_level: string;
  difficulty: string;
}

export interface BattleCategory {
  id: string;
  name: string;
  icon: string;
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
      // First create the custom test question
      const { data: customQuestion, error } = await supabase
        .from("custom_test_questions")
        .insert({
          test_id: question.test_id,
          question: question.question,
          question_image_url: question.question_image_url,
          options: JSON.stringify(question.options),
          correct_answer: question.correct_answer,
          explanation: question.explanation,
          order_index: question.order_index,
          use_in_battle: question.use_in_battle || false,
          battle_theme_id: question.battle_theme_id || null,
        })
        .select()
        .single();
      if (error) throw error;

      // If use_in_battle is enabled and theme is selected, sync to battle_questions
      if (question.use_in_battle && question.battle_theme_id) {
        const { data: battleQuestion, error: battleError } = await supabase
          .from("battle_questions")
          .insert({
            theme_id: question.battle_theme_id,
            question: question.question,
            options: JSON.stringify(question.options),
            correct_answer: question.correct_answer,
            explanation: question.explanation,
            difficulty: "medium",
          })
          .select()
          .single();

        if (!battleError && battleQuestion) {
          // Update custom question with synced battle question id
          await supabase
            .from("custom_test_questions")
            .update({ synced_battle_question_id: battleQuestion.id })
            .eq("id", customQuestion.id);
        }
      }

      return customQuestion;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["custom-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-themes"] });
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
      if (updates.use_in_battle !== undefined) updateData.use_in_battle = updates.use_in_battle;
      if (updates.battle_theme_id !== undefined) updateData.battle_theme_id = updates.battle_theme_id;
      
      // Get current question to check for existing battle sync
      const { data: currentQuestion } = await supabase
        .from("custom_test_questions")
        .select("synced_battle_question_id, use_in_battle, battle_theme_id")
        .eq("id", id)
        .single();

      const { data, error } = await supabase
        .from("custom_test_questions")
        .update(updateData)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;

      // Handle battle sync based on toggle change
      const newUseInBattle = updates.use_in_battle ?? currentQuestion?.use_in_battle;
      const newThemeId = updates.battle_theme_id ?? currentQuestion?.battle_theme_id;

      if (newUseInBattle && newThemeId) {
        // If there's an existing synced question, update it
        if (currentQuestion?.synced_battle_question_id) {
          await supabase
            .from("battle_questions")
            .update({
              theme_id: newThemeId,
              question: updates.question ?? data.question,
              options: updates.options ? JSON.stringify(updates.options) : data.options,
              correct_answer: updates.correct_answer ?? data.correct_answer,
              explanation: updates.explanation ?? data.explanation,
            })
            .eq("id", currentQuestion.synced_battle_question_id);
        } else {
          // Create new battle question
          const { data: battleQuestion, error: battleError } = await supabase
            .from("battle_questions")
            .insert({
              theme_id: newThemeId,
              question: data.question,
              options: data.options,
              correct_answer: data.correct_answer,
              explanation: data.explanation,
              difficulty: "medium",
            })
            .select()
            .single();

          if (!battleError && battleQuestion) {
            await supabase
              .from("custom_test_questions")
              .update({ synced_battle_question_id: battleQuestion.id })
              .eq("id", id);
          }
        }
      } else if (!newUseInBattle && currentQuestion?.synced_battle_question_id) {
        // Remove from battles if toggle is turned off
        await supabase
          .from("battle_questions")
          .delete()
          .eq("id", currentQuestion.synced_battle_question_id);
        
        await supabase
          .from("custom_test_questions")
          .update({ synced_battle_question_id: null })
          .eq("id", id);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["custom-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-themes"] });
      toast.success("Question updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update question: " + error.message);
    },
  });

  const deleteQuestion = useMutation({
    mutationFn: async (id: string) => {
      // First get the question to check if it has a synced battle question
      const { data: question } = await supabase
        .from("custom_test_questions")
        .select("synced_battle_question_id")
        .eq("id", id)
        .single();

      // Delete the synced battle question if it exists
      if (question?.synced_battle_question_id) {
        await supabase
          .from("battle_questions")
          .delete()
          .eq("id", question.synced_battle_question_id);
      }

      const { error } = await supabase.from("custom_test_questions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["custom-test-questions", testId] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-themes"] });
      toast.success("Question deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete question: " + error.message);
    },
  });

  return { questions, createQuestion, updateQuestion, deleteQuestion };
}

// Hook to get battle categories and themes for linking
export function useBattleThemesForLinking() {
  const categories = useQuery({
    queryKey: ["battle-categories-for-linking"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("battle_categories")
        .select("id, name, icon")
        .order("name");
      if (error) throw error;
      return data as BattleCategory[];
    },
  });

  const themes = useQuery({
    queryKey: ["battle-themes-for-linking"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("battle_themes")
        .select("id, category_id, name, description, grade_level, difficulty")
        .order("name");
      if (error) throw error;
      return data as BattleTheme[];
    },
  });

  return { categories, themes };
}
