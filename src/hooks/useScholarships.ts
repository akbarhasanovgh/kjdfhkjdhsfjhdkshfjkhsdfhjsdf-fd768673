import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface Scholarship {
  id: string;
  name: string;
  provider: string;
  description: string | null;
  amount_usd: number | null;
  amount_text: string | null;
  deadline: string | null;
  eligibility: string[] | null;
  countries: string[] | null;
  majors: string[] | null;
  link: string | null;
  is_recurring: boolean | null;
  logo_url: string | null;
}

export function useScholarships(filters?: {
  country?: string;
  major?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ["scholarships", filters],
    // Admin-curated, change infrequently. Cache 1 year; admin mutations invalidate.
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      let query = supabase.from("scholarships").select("*").order("deadline", { ascending: true });

      if (filters?.country) {
        query = query.contains("countries", [filters.country]);
      }
      if (filters?.major) {
        query = query.or(`majors.cs.{${filters.major}},majors.cs.{All}`);
      }
      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%,provider.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Scholarship[];
    },
  });
}

export function useSavedScholarships() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["saved-scholarships", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("saved_scholarships")
        .select("scholarship_id")
        .eq("user_id", user.id);

      if (error) throw error;
      return data.map((s) => s.scholarship_id);
    },
    enabled: !!user,
  });
}

export function useSaveScholarship() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ scholarshipId, save }: { scholarshipId: string; save: boolean }) => {
      if (!user) throw new Error("Not authenticated");

      if (save) {
        const { error } = await supabase.from("saved_scholarships").insert({
          user_id: user.id,
          scholarship_id: scholarshipId,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("saved_scholarships")
          .delete()
          .eq("user_id", user.id)
          .eq("scholarship_id", scholarshipId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-scholarships"] });
    },
  });
}
