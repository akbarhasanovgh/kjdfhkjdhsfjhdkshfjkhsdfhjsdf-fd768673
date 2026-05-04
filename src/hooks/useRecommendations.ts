import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export interface RecommendationReport {
  id: string;
  user_id: string;
  status: "pending" | "researching" | "generating" | "completed" | "failed";
  intake: Record<string, unknown>;
  report: any | null;
  summary: string | null;
  error_message: string | null;
  model: string | null;
  stage_log: any[] | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useRecommendationReports() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["recommendation-reports", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("recommendation_reports")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as RecommendationReport[];
    },
    enabled: !!user,
  });
}

export function useRecommendationReport(id: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["recommendation-report", id],
    queryFn: async () => {
      if (!id || !user) return null;
      const { data, error } = await supabase
        .from("recommendation_reports")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as RecommendationReport | null;
    },
    enabled: !!id && !!user,
    refetchInterval: (q) => {
      const d = q.state.data as RecommendationReport | null | undefined;
      if (!d) return 2500;
      return d.status === "completed" || d.status === "failed" ? false : 2500;
    },
  });
}

export function useGenerateRecommendation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (intake: Record<string, unknown>) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Tizimga kiring");

      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-recommendations`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ intake }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || "Xato yuz berdi");
      return json as { id: string; status: string };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recommendation-reports", user?.id] });
      toast.success("Chuqur tahlil boshlandi…");
    },
    onError: (e: Error) => {
      toast.error(e.message);
    },
  });
}

export function useDeleteRecommendation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("recommendation_reports").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recommendation-reports", user?.id] });
      toast.success("O'chirildi");
    },
  });
}
