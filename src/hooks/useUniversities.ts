import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface University {
  id: string;
  name: string;
  country: string;
  city: string | null;
  ranking: number | null;
  logo_url: string | null;
  sat_min: number | null;
  sat_max: number | null;
  ielts_min: number | null;
  toefl_min: number | null;
  acceptance_rate: number | null;
  tuition_usd: number | null;
  popular_fields: string[] | null;
  website: string | null;
}

export function useUniversities(filters?: {
  country?: string;
  field?: string;
  maxTuition?: number;
}) {
  return useQuery({
    queryKey: ["universities", filters],
    // Universities are admin-curated and effectively static. Cache 1 year in
    // memory; admin mutations explicitly invalidate ["universities"].
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      let query = supabase
        .from("universities")
        .select("*")
        .order("ranking", { ascending: true });

      if (filters?.country) {
        query = query.eq("country", filters.country);
      }

      if (filters?.maxTuition) {
        query = query.lte("tuition_usd", filters.maxTuition);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      let universities = data as University[];
      
      if (filters?.field) {
        universities = universities.filter(u => 
          u.popular_fields?.some(f => 
            f.toLowerCase().includes(filters.field!.toLowerCase())
          )
        );
      }
      
      return universities;
    },
  });
}