import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export function useReferrals() {
  const { user } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ["profile-referral-code", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("referral_code")
        .eq("user_id", user.id)
        .single();
      return data;
    },
    enabled: !!user,
    staleTime: Infinity,
  });

  const { data: referralCount = 0 } = useQuery({
    queryKey: ["referral-count", user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const { data, error } = await supabase.rpc("get_referral_count", {
        target_user_id: user.id,
      });
      if (error) throw error;
      return data as number;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const referralCode = profile?.referral_code || "";
  const referralLink = referralCode
    ? `https://edupath.uz/auth?mode=signup&ref=${referralCode}`
    : "";

  // Per-referral bonus (lifetime totals, the actual credits expire after 30 days)
  const rewards = {
    vocabWordsBonus: referralCount * 10,
    vocabFolderBonus: referralCount * 1,
    hasReferralistAvatar: referralCount >= 5,
    hasBadge10: referralCount >= 10,
    hasBadge50: referralCount >= 50,
    hasBadge100: referralCount >= 100,
    hasChampionAvatar: referralCount >= 50,
    hasPremiumReward: referralCount >= 100,
  };

  return {
    referralCode,
    referralLink,
    referralCount,
    rewards,
  };
}
