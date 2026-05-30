import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ExtracurricularCategory {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
}

export interface ExtracurricularIdea {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  difficulty: string | null;
  impact_level: string | null;
  time_commitment: string | null;
  resources: string[] | null;
}

export function useExtracurricularCategories() {
  return useQuery({
    queryKey: ["extracurricular-categories"],
    // Admin-curated taxonomy — effectively static. Cache 1 year.
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("extracurricular_categories")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      return data as ExtracurricularCategory[];
    },
  });
}

export function useExtracurricularIdeas(categoryId?: string) {
  return useQuery({
    queryKey: ["extracurricular-ideas", categoryId],
    // Admin-curated content. Cache 1 year.
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      let query = supabase.from("extracurricular_ideas").select("*").order("name", { ascending: true });

      if (categoryId) {
        query = query.eq("category_id", categoryId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ExtracurricularIdea[];
    },
  });
}
