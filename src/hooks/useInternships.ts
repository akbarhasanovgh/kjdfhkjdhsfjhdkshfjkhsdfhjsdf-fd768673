import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface Internship {
  id: string;
  company: string;
  title: string;
  description: string | null;
  location: string | null;
  is_remote: boolean | null;
  duration: string | null;
  deadline: string | null;
  requirements: string[] | null;
  majors: string[] | null;
  link: string | null;
  is_paid: boolean | null;
}

export function useInternships(filters?: {
  major?: string;
  remote?: boolean;
  search?: string;
}) {
  return useQuery({
    queryKey: ["internships", filters],
    queryFn: async () => {
      let query = supabase.from("internships").select("*").order("deadline", { ascending: true });

      if (filters?.major) {
        query = query.contains("majors", [filters.major]);
      }
      if (filters?.remote !== undefined) {
        query = query.eq("is_remote", filters.remote);
      }
      if (filters?.search) {
        query = query.or(`company.ilike.%${filters.search}%,title.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Internship[];
    },
  });
}

export function useSavedInternships() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["saved-internships", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("saved_internships")
        .select("internship_id")
        .eq("user_id", user.id);

      if (error) throw error;
      return data.map((i) => i.internship_id);
    },
    enabled: !!user,
  });
}

export function useSaveInternship() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ internshipId, save }: { internshipId: string; save: boolean }) => {
      if (!user) throw new Error("Not authenticated");

      if (save) {
        const { error } = await supabase.from("saved_internships").insert({
          user_id: user.id,
          internship_id: internshipId,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("saved_internships")
          .delete()
          .eq("user_id", user.id)
          .eq("internship_id", internshipId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-internships"] });
    },
  });
}
