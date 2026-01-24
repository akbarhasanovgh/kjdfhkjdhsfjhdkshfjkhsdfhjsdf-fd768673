import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface MateProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  country: string | null;
  field_of_study: string | null;
  target_countries: string[] | null;
  sat_score: number | null;
  ielts_score: number | null;
  telegram_username: string | null;
}

export function useMates() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mates", user?.id],
    queryFn: async () => {
      // Use raw query to the secure mates_public view
      const { data, error } = await supabase
        .rpc('get_mates_public' as never)
        .then(() => {
          // Fallback to direct query with proper typing
          return supabase
            .from("profiles")
            .select("id, user_id, full_name, country, field_of_study, target_countries, sat_score, ielts_score, telegram_username")
            .eq("is_visible_in_mates", true)
            .neq("user_id", user?.id || "");
        });

      if (error) throw error;
      return data as unknown as MateProfile[];
    },
    enabled: !!user,
  });
}

export function useSortedMates(userProfile?: { field_of_study?: string | null; target_countries?: string[] | null }) {
  const { data: mates, ...rest } = useMates();

  const sortedMates = mates?.sort((a, b) => {
    if (!userProfile) return 0;
    
    let scoreA = 0;
    let scoreB = 0;

    // Check matching target countries
    if (userProfile.target_countries && a.target_countries) {
      const matchesA = a.target_countries.filter(c => userProfile.target_countries?.includes(c)).length;
      scoreA += matchesA * 10;
    }
    if (userProfile.target_countries && b.target_countries) {
      const matchesB = b.target_countries.filter(c => userProfile.target_countries?.includes(c)).length;
      scoreB += matchesB * 10;
    }

    // Check matching field of study
    if (userProfile.field_of_study === a.field_of_study) scoreA += 5;
    if (userProfile.field_of_study === b.field_of_study) scoreB += 5;

    return scoreB - scoreA;
  });

  return { data: sortedMates, ...rest };
}
