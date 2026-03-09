import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface Badge {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  category: string;
  criteria: Record<string, unknown>;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
  badge?: Badge;
}

export function useBadges() {
  return useQuery({
    queryKey: ["badges"],
    staleTime: 24 * 60 * 60 * 1000, // Badges almost never change - 24h
    gcTime: 48 * 60 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("badges")
        .select("*")
        .order("category", { ascending: true });

      if (error) throw error;
      return data as Badge[];
    },
  });
}

export function useUserBadges(userId?: string) {
  const { user } = useAuth();
  const targetUserId = userId || user?.id;

  return useQuery({
    queryKey: ["user-badges", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return [];
      
      // Use secure function to get badges (respects mates visibility)
      const { data, error } = await supabase
        .rpc("get_visible_user_badges", { target_user_id: targetUserId });

      if (error) throw error;
      
      // Transform to match expected structure
      return (data || []).map((item: any) => ({
        id: item.id,
        user_id: item.user_id,
        badge_id: item.badge_id,
        earned_at: item.earned_at,
        badge: {
          id: item.badge_id,
          name: item.badge_name,
          description: item.badge_description,
          icon: item.badge_icon,
          category: item.badge_category,
          criteria: {},
        },
      })) as (UserBadge & { badge: Badge })[];
    },
    enabled: !!targetUserId && !!user,
  });
}
