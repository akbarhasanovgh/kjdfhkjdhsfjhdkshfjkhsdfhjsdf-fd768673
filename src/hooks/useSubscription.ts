import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useReferrals } from "@/hooks/useReferrals";
import { useIsAdmin } from "@/hooks/useAdmin";

export type SubscriptionTier = "free" | "premium" | "elite";

export interface UserSubscription {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  started_at: string;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserUsage {
  id: string;
  user_id: string;
  usage_type: string;
  usage_count: number;
  reset_at: string;
}

export interface LimitEntry { used: number; max: number }
export interface SubscriptionLimits {
  ai_requests: LimitEntry;
  ai_recommendations: LimitEntry;
  translation: LimitEntry;
  vocab_word_save: LimitEntry;
  vocab_folders_created: LimitEntry;
  notes_created: LimitEntry;
  extracurricular_analysis: LimitEntry;
  essay_analysis: LimitEntry;
  boards_created: LimitEntry;
}

const TIER_LIMITS: Record<SubscriptionTier, Record<string, number>> = {
  free: {
    ai_requests: 0,
    ai_recommendations: 0,
    translation: 0,
    vocab_word_save: 20,
    vocab_folders_created: 1,
    notes_created: 0,
    boards_created: 3,
  },
  premium: {
    ai_requests: 50,
    ai_recommendations: 2,
    translation: 50,
    vocab_word_save: 150,
    vocab_folders_created: 5,
    notes_created: 30,
    boards_created: 10,
  },
  elite: {
    ai_requests: 70,
    ai_recommendations: 5,
    translation: 100,
    vocab_word_save: 300,
    vocab_folders_created: 10,
    notes_created: 100,
    boards_created: 30,
  },
};

const ADMIN_LIMITS: Record<string, number> = {
  ai_requests: 200,
  ai_recommendations: 50,
  translation: 500,
  vocab_word_save: 1000,
  vocab_folders_created: 100,
  notes_created: 200,
  boards_created: 200,
};

export function useSubscription() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const subscriptionQuery = useQuery({
    queryKey: ["subscription", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("user_subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (error) throw error;
      
      // Check if subscription has expired
      if (data && data.expires_at && new Date(data.expires_at) < new Date()) {
        return { ...data, tier: "free" as SubscriptionTier };
      }
      
      return data as UserSubscription | null;
    },
    enabled: !!user,
    staleTime: 3 * 24 * 60 * 60 * 1000, // 3 days
    gcTime: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const subscription = subscriptionQuery.data;
  const subscriptionLoading = subscriptionQuery.isLoading;

  const { data: usage, isLoading: usageLoading } = useQuery({
    queryKey: ["usage", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("user_usage")
        .select("*")
        .eq("user_id", user.id);
      
      if (error) throw error;
      return data as UserUsage[];
    },
    enabled: !!user,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });

  const tier: SubscriptionTier = subscription?.tier || "free";
  const { referralCount } = useReferrals();
  const { isAdmin } = useIsAdmin();
  
  const getLimits = (): SubscriptionLimits => {
    const tierLimits = TIER_LIMITS[tier];

    const getUsageForType = (type: string) => {
      const usageEntry = usage?.find(u => u.usage_type === type);
      if (usageEntry && new Date(usageEntry.reset_at) <= new Date()) return 0;
      return usageEntry?.usage_count || 0;
    };

    const maxFor = (key: string) =>
      isAdmin ? (ADMIN_LIMITS[key] ?? tierLimits[key] ?? 0) : (tierLimits[key] ?? 0);

    const aiUsed = getUsageForType("ai_requests");
    const aiMax = maxFor("ai_requests");

    return {
      ai_requests: { used: aiUsed, max: aiMax },
      ai_recommendations: { used: getUsageForType("ai_recommendations"), max: maxFor("ai_recommendations") },
      translation: { used: getUsageForType("translation"), max: maxFor("translation") },
      vocab_word_save: { used: getUsageForType("vocab_word_save"), max: maxFor("vocab_word_save") + (isAdmin ? 0 : referralCount * 10) },
      vocab_folders_created: { used: getUsageForType("vocab_folders_created"), max: maxFor("vocab_folders_created") + (isAdmin ? 0 : referralCount * 1) },
      notes_created: { used: getUsageForType("notes_created"), max: maxFor("notes_created") },
      extracurricular_analysis: { used: aiUsed, max: aiMax },
      essay_analysis: { used: aiUsed, max: aiMax },
      boards_created: { used: getUsageForType("boards_created"), max: maxFor("boards_created") },
    };
  };

  const canPerformAction = (actionType: keyof SubscriptionLimits): boolean => {
    const limits = getLimits();
    return limits[actionType].used < limits[actionType].max;
  };

  const canAccessMockTests = true; // Free for all users
  const canAccessCodeCompiler = tier === "premium" || tier === "elite";
  const canAccessDeepAnalysis = tier === "premium" || tier === "elite";
  const canAccessPremiumBlogs = tier === "premium" || tier === "elite";
  const canAccessEliteBlogs = tier === "elite";

  return {
    subscription,
    tier,
    isLoading: subscriptionLoading || usageLoading,
    usage,
    getLimits,
    canPerformAction,
    canAccessMockTests,
    canAccessCodeCompiler,
    canAccessDeepAnalysis,
    canAccessPremiumBlogs,
    canAccessEliteBlogs,
    isPremium: tier === "premium" || tier === "elite",
    isElite: tier === "elite",
  };
}

export function useIncrementUsage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (usageType: string) => {
      if (!user) throw new Error("Not authenticated");
      
      const { data, error } = await supabase.rpc("increment_usage", {
        target_user_id: user.id,
        limit_type: usageType,
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["usage", user?.id] });
    },
  });
}

export function useCheckUsageLimit() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (usageType: string) => {
      if (!user) throw new Error("Not authenticated");
      
      const { data, error } = await supabase.rpc("check_usage_limit", {
        target_user_id: user.id,
        limit_type: usageType,
      });
      
      if (error) throw error;
      return data as boolean;
    },
  });
}

// Admin hooks
export function useAllSubscriptions() {
  return useQuery({
    queryKey: ["all-subscriptions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_subscriptions")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      userId, 
      tier, 
      startedAt,
      expiresAt 
    }: { 
      userId: string; 
      tier: SubscriptionTier;
      startedAt?: string;
      expiresAt?: string;
    }) => {
      const { data: existing } = await supabase
        .from("user_subscriptions")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("user_subscriptions")
          .update({ 
            tier, 
            started_at: startedAt || new Date().toISOString(),
            expires_at: expiresAt || null,
            updated_at: new Date().toISOString()
          })
          .eq("user_id", userId);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_subscriptions")
          .insert({ 
            user_id: userId, 
            tier,
            started_at: startedAt || new Date().toISOString(),
            expires_at: expiresAt || null,
          });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-subscriptions"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    },
  });
}
