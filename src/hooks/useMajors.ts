import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Major {
  id: string;
  name: string;
  category: string;
  description: string | null;
  icon: string | null;
}

export function useMajors() {
  return useQuery({
    queryKey: ["majors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("majors")
        .select("*")
        .order("category", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;
      return data as Major[];
    },
  });
}

export function useMajorsByCategory() {
  const { data: majors, ...rest } = useMajors();

  const categorized = majors?.reduce((acc, major) => {
    if (!acc[major.category]) {
      acc[major.category] = [];
    }
    acc[major.category].push(major);
    return acc;
  }, {} as Record<string, Major[]>);

  return { data: categorized, ...rest };
}
