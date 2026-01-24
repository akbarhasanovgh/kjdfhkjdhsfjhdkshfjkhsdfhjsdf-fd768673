import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Course {
  id: string;
  title: string;
  provider: string;
  description: string | null;
  majors: string[] | null;
  level: string | null;
  duration: string | null;
  is_free: boolean | null;
  link: string | null;
  rating: number | null;
}

export function useCourses(filters?: {
  major?: string;
  level?: string;
  free?: boolean;
  search?: string;
}) {
  return useQuery({
    queryKey: ["courses", filters],
    queryFn: async () => {
      let query = supabase.from("courses").select("*").order("rating", { ascending: false });

      if (filters?.major) {
        query = query.contains("majors", [filters.major]);
      }
      if (filters?.level) {
        query = query.eq("level", filters.level);
      }
      if (filters?.free !== undefined) {
        query = query.eq("is_free", filters.free);
      }
      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,provider.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Course[];
    },
  });
}
