import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export function useIELTSTests() {
  return useQuery({
    queryKey: ["ielts-tests"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("ielts_practice_tests")
        .select("*")
        .eq("status", "ready")
        .order("test_number", { ascending: true });
      if (error) throw error;
      return data as any[];
    },
    staleTime: 1000 * 60 * 10,
  });
}

export function useIELTSTestDetail(testId?: string) {
  return useQuery({
    queryKey: ["ielts-test-detail", testId],
    queryFn: async () => {
      if (!testId) return null;
      const [testRes, readingRes, writingRes, listeningRes, speakingRes] = await Promise.all([
        supabase.from("ielts_practice_tests" as any).select("*").eq("id", testId).single(),
        supabase.from("ielts_reading_passages" as any).select("*").eq("test_id", testId).order("passage_number"),
        supabase.from("ielts_writing_tasks" as any).select("*").eq("test_id", testId).order("task_number"),
        supabase.from("ielts_listening_sections" as any).select("*").eq("test_id", testId).order("section_number"),
        supabase.from("ielts_speaking_parts" as any).select("*").eq("test_id", testId).order("part_number"),
      ]);

      // Fetch questions for reading passages
      const readingPassages = readingRes.data || [];
      const passagesWithQuestions = await Promise.all(
        readingPassages.map(async (p: any) => {
          const { data: questions } = await supabase
            .from("ielts_reading_questions" as any)
            .select("*")
            .eq("passage_id", p.id)
            .order("question_number");
          return { ...p, questions: questions || [] };
        })
      );

      // Fetch questions for listening sections
      const listeningSections = listeningRes.data || [];
      const sectionsWithQuestions = await Promise.all(
        listeningSections.map(async (s: any) => {
          const { data: questions } = await supabase
            .from("ielts_listening_questions" as any)
            .select("*")
            .eq("section_id", s.id)
            .order("question_number");
          return { ...s, questions: questions || [] };
        })
      );

      return {
        test: testRes.data,
        reading: passagesWithQuestions,
        writing: writingRes.data || [],
        listening: sectionsWithQuestions,
        speaking: speakingRes.data || [],
      };
    },
    enabled: !!testId,
    staleTime: 1000 * 60 * 30,
  });
}

export function useGenerateIELTSTest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ section, test_type, difficulty }: { section: string; test_type?: string; difficulty?: string }) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-ielts-test`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ section, test_type, difficulty }),
        }
      );

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Generation failed" }));
        throw new Error(err.error || "Failed to generate test");
      }

      return resp.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ielts-tests"] });
      toast.success("Yangi test yaratildi!");
    },
    onError: (e: Error) => {
      toast.error(e.message || "Test yaratishda xatolik");
    },
  });
}

export function useIELTSTestAttempts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["ielts-attempts", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("ielts_test_attempts" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });
}

export function useSaveTestAttempt() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (attempt: any) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("ielts_test_attempts" as any)
        .insert({ ...attempt, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ielts-attempts"] });
    },
  });
}
