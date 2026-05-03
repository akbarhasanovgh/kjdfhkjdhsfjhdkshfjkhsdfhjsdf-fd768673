// useScrollFacts — fetches the daily mix of historical "On this day" + curiosity
// facts from the scroll-facts edge function. Cached 30 min on the client.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ScrollFact {
  id: string;
  kind: "fact";
  category: "history" | "science" | "curiosity";
  year?: number | null;
  title: string;
  body: string;
  image: string | null;
  source_url: string | null;
  source_label: string;
}

export function useScrollFacts() {
  return useQuery({
    queryKey: ["scroll-facts"],
    queryFn: async (): Promise<ScrollFact[]> => {
      const { data, error } = await supabase.functions.invoke("scroll-facts", { body: {} });
      if (error) throw error;
      return (data?.items ?? []) as ScrollFact[];
    },
    staleTime: 30 * 60 * 1000,
  });
}
