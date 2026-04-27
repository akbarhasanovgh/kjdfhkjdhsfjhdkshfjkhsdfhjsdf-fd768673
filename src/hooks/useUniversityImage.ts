import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Resolve a university campus image once and keep it cached for the entire
 * session (and across page navigations) via React Query.
 *
 * - staleTime: Infinity   → never refetch automatically
 * - gcTime:    7 days     → keep in memory across visits to other pages
 * - refetchOnMount/Focus/Reconnect → all disabled
 *
 * Result: visiting /home, leaving, then returning re-uses the same URL with
 * zero network requests. The edge function is hit at most once per university
 * per session.
 */
export function useUniversityImage(universityId: string | undefined, name: string | undefined) {
  return useQuery({
    queryKey: ["university-image", universityId],
    enabled: Boolean(universityId && name),
    staleTime: Infinity,
    gcTime: 7 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
    queryFn: async (): Promise<string | null> => {
      const { data } = await supabase.functions.invoke("university-images", {
        body: { topicName: name, topicType: "university" },
      });
      return data?.images?.[0] ?? null;
    },
  });
}
