import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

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

export interface SubscriptionLimits {
  ai_requests: { used: number; max: number };
  notes_created: { used: number; max: number };
  extracurricular_analysis: { used: number; max: number };
  essay_analysis: { used: number; max: number };
}

const TIER_LIMITS: Record<SubscriptionTier, Record<string, number>> = {
  free: {
    ai_requests: 3,
    notes_created: 5,
    extracurricular_analysis: 1,
    essay_analysis: 1,
  },
  premium: {
    ai_requests: 50,
    notes_created: 30,
    extracurricular_analysis: 3,
    essay_analysis: 5,
  },
  elite: {
    ai_requests: 100,
    notes_created: 100,
    extracurricular_analysis: 10,
    essay_analysis: 10,
  },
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

  // Real-time subscription to user_subscriptions changes
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`subscription-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_subscriptions',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          // Invalidate and refetch subscription when it changes
          queryClient.invalidateQueries({ queryKey: ["subscription", user.id] });
          queryClient.invalidateQueries({ queryKey: ["usage", user.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);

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
    staleTime: 3 * 24 * 60 * 60 * 1000, // 3 days
    gcTime: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const tier: SubscriptionTier = subscription?.tier || "free";
  
  const getLimits = (): SubscriptionLimits => {
    const tierLimits = TIER_LIMITS[tier];
    
    const getUsageForType = (type: string) => {
      const usageEntry = usage?.find(u => u.usage_type === type);
      // Check if reset is needed
      if (usageEntry && new Date(usageEntry.reset_at) <= new Date()) {
        return 0;
      }
      return usageEntry?.usage_count || 0;
    };

    return {
      ai_requests: { used: getUsageForType("ai_requests"), max: tierLimits.ai_requests },
      notes_created: { used: getUsageForType("notes_created"), max: tierLimits.notes_created },
      extracurricular_analysis: { used: getUsageForType("extracurricular_analysis"), max: tierLimits.extracurricular_analysis },
      essay_analysis: { used: getUsageForType("essay_analysis"), max: tierLimits.essay_analysis },
    };
  };

  const canPerformAction = (actionType: keyof SubscriptionLimits): boolean => {
    const limits = getLimits();
    return limits[actionType].used < limits[actionType].max;
  };

  // Feature access checks
  const canAccessMockTests = tier === "premium" || tier === "elite";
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
        .select(`
          *,
          profiles:profiles!user_subscriptions_user_id_fkey (
            full_name,
            email
          )
        `)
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
      // First check if subscription exists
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
