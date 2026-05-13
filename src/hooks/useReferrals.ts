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

  // One-time bonus credits remaining (granted +5 AI / +1 board per completed referral)
  const { data: credits } = useQuery({
    queryKey: ["referral-credits", user?.id],
    queryFn: async () => {
      if (!user) return [] as Array<{ capability: string; credits_remaining: number }>;
      const { data, error } = await supabase
        .from("referral_credits")
        .select("capability, credits_remaining")
        .eq("user_id", user.id);
      if (error) return [];
      return (data ?? []) as Array<{ capability: string; credits_remaining: number }>;
    },
    enabled: !!user,
    staleTime: 60_000,
  });

  const referralCode = profile?.referral_code || "";
  const referralLink = referralCode
    ? `https://edupath.uz/auth?mode=signup&ref=${referralCode}`
    : "";

  const aiBonusRemaining = credits?.find((c) => c.capability === "ai_requests")?.credits_remaining ?? 0;
  const boardBonusRemaining = credits?.find((c) => c.capability === "boards_created")?.credits_remaining ?? 0;

  // Milestone rewards (one-time bonuses + cosmetic milestones)
  const rewards = {
    aiBonusRemaining,
    boardBonusRemaining,
    // Per completed referral you get +5 AI requests and +1 board (one-time, not monthly)
    perReferralAi: 5,
    perReferralBoards: 1,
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
