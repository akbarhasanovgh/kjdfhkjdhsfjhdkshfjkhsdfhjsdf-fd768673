import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export function useIELTSTests() {
  return useQuery({
    queryKey: ["ielts-tests"],
    queryFn: async () => {
      const sb = supabase as any;
      const { data: tests, error } = await sb
        .from("ielts_practice_tests")
        .select("*")
        .eq("status", "ready")
        .order("test_number", { ascending: true });
      if (error) throw error;

      // Fetch section counts for each test
      const enriched = await Promise.all(
        (tests || []).map(async (t: any) => {
          const [r, w, l, s] = await Promise.all([
            sb.from("ielts_reading_passages").select("id", { count: "exact", head: true }).eq("test_id", t.id),
            sb.from("ielts_writing_tasks").select("id", { count: "exact", head: true }).eq("test_id", t.id),
            sb.from("ielts_listening_sections").select("id", { count: "exact", head: true }).eq("test_id", t.id),
            sb.from("ielts_speaking_parts").select("id", { count: "exact", head: true }).eq("test_id", t.id),
          ]);
          const sections: string[] = [];
          if (r.count > 0) sections.push("reading");
          if (w.count > 0) sections.push("writing");
          if (l.count > 0) sections.push("listening");
          if (s.count > 0) sections.push("speaking");
          return { ...t, sections };
        })
      );

      return enriched as any[];
    },
    staleTime: 1000 * 60 * 10,
  });
}

export function useIELTSTestDetail(testId?: string) {
  return useQuery({
    queryKey: ["ielts-test-detail", testId],
    queryFn: async () => {
      if (!testId) return null;
      const sb = supabase as any;
      const [testRes, readingRes, writingRes, listeningRes, speakingRes] = await Promise.all([
        sb.from("ielts_practice_tests").select("*").eq("id", testId).single(),
        sb.from("ielts_reading_passages").select("*").eq("test_id", testId).order("passage_number"),
        sb.from("ielts_writing_tasks").select("*").eq("test_id", testId).order("task_number"),
        sb.from("ielts_listening_sections").select("*").eq("test_id", testId).order("section_number"),
        sb.from("ielts_speaking_parts").select("*").eq("test_id", testId).order("part_number"),
      ]);

      const readingPassages = readingRes.data || [];
      const passagesWithQuestions = await Promise.all(
        readingPassages.map(async (p: any) => {
          const { data: questions } = await sb
            .from("ielts_reading_questions")
            .select("*")
            .eq("passage_id", p.id)
            .order("question_number");
          return { ...p, questions: questions || [] };
        })
      );

      const listeningSections = listeningRes.data || [];
      const sectionsWithQuestions = await Promise.all(
        listeningSections.map(async (s: any) => {
          const { data: questions } = await sb
            .from("ielts_listening_questions")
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

export function useAllIELTSTests() {
  return useQuery({
    queryKey: ["ielts-tests-admin"],
    queryFn: async () => {
      const sb = supabase as any;
      const { data, error } = await sb
        .from("ielts_practice_tests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;

      const enriched = await Promise.all(
        (data || []).map(async (t: any) => {
          const [r, w, l, s] = await Promise.all([
            sb.from("ielts_reading_passages").select("id", { count: "exact", head: true }).eq("test_id", t.id),
            sb.from("ielts_writing_tasks").select("id", { count: "exact", head: true }).eq("test_id", t.id),
            sb.from("ielts_listening_sections").select("id", { count: "exact", head: true }).eq("test_id", t.id),
            sb.from("ielts_speaking_parts").select("id", { count: "exact", head: true }).eq("test_id", t.id),
          ]);
          const sections: string[] = [];
          if (r.count > 0) sections.push("reading");
          if (w.count > 0) sections.push("writing");
          if (l.count > 0) sections.push("listening");
          if (s.count > 0) sections.push("speaking");
          return { ...t, sections };
        })
      );

      return enriched as any[];
    },
    staleTime: 1000 * 60 * 2,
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
      queryClient.invalidateQueries({ queryKey: ["ielts-tests-admin"] });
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
      const { data, error } = await (supabase as any)
        .from("ielts_test_attempts")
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
      const { data, error } = await (supabase as any)
        .from("ielts_test_attempts")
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
