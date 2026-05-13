import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type UsageCapability =
  | "ai_requests"
  | "ai_recommendations"
  | "translation"
  | "vocab_word_save"
  | "vocab_folders_created"
  | "notes_created"
  | "boards_created"
  | "crossword_create";

export interface UsageRow {
  capability: UsageCapability;
  used: number;
  max_limit: number;
  bonus: number;
  reset_at: string | null;
}

export const CAPABILITY_LABELS: Record<UsageCapability, string> = {
  ai_requests: "AI so'rovlar",
  ai_recommendations: "AI tavsiyalar (deep)",
  translation: "Lug'at tarjima",
  vocab_word_save: "Lug'atga so'z",
  vocab_folders_created: "Yangi jildlar",
  notes_created: "Daftarchalar",
  boards_created: "Doskalar",
  crossword_create: "Krossword",
};

export function useAllUsage() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["all-usage", user?.id],
    enabled: !!user?.id,
    staleTime: 60_000,
    queryFn: async (): Promise<UsageRow[]> => {
      if (!user) return [];
      const { data, error } = await supabase.rpc("get_all_usage", {
        target_user_id: user.id,
      });
      if (error) throw error;
      return (data ?? []) as UsageRow[];
    },
  });
}
