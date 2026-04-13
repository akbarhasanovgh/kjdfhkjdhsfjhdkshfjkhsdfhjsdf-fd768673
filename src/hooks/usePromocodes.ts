import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export interface Promocode {
  id: string;
  code: string;
  tier: "premium" | "elite";
  max_activations: number | null;
  current_activations: number;
  duration_days: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PromocodeActivation {
  id: string;
  promocode_id: string;
  user_id: string;
  activated_at: string;
}

// Hook for users to activate promocode
export function useActivatePromocode() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc("activate_promocode", {
        promo_code: code,
      });
      
      if (error) throw error;
      return data as { success: boolean; error?: string; type?: string; tier?: string; discount_percent?: number; expires_at?: string };
    },
    onSuccess: (data) => {
      if (data.success) {
        if (data.type === 'discount') {
          toast.success(`${data.discount_percent}% chegirma faollashtirildi!`);
        } else {
          toast.success(`${data.tier?.toUpperCase()} obuna faollashtirildi!`);
        }
        queryClient.invalidateQueries({ queryKey: ["subscription"] });
        queryClient.invalidateQueries({ queryKey: ["user-promo-discount"] });
      } else {
        toast.error(data.error || "Failed to activate promocode");
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to activate promocode");
    },
  });
}

// Admin hooks
export function usePromocodes() {
  return useQuery({
    queryKey: ["promocodes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promocodes")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as Promocode[];
    },
  });
}

export function usePromocodeActivations(promocodeId?: string) {
  return useQuery({
    queryKey: ["promocode-activations", promocodeId],
    queryFn: async () => {
      let query = supabase
        .from("promocode_activations")
        .select(`
          *,
          promocodes:promocode_id (code, tier)
        `)
        .order("activated_at", { ascending: false });
      
      if (promocodeId) {
        query = query.eq("promocode_id", promocodeId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: true,
  });
}

export function useCreatePromocode() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (promocode: Omit<Promocode, "id" | "created_at" | "updated_at" | "current_activations">) => {
      const { data, error } = await supabase
        .from("promocodes")
        .insert({
          code: promocode.code.toUpperCase(),
          tier: promocode.tier,
          max_activations: promocode.max_activations,
          duration_days: promocode.duration_days,
          is_active: promocode.is_active,
          expires_at: promocode.expires_at,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promocodes"] });
      toast.success("Promocode created successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create promocode");
    },
  });
}

export function useUpdatePromocode() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Promocode> & { id: string }) => {
      const { data, error } = await supabase
        .from("promocodes")
        .update({
          ...updates,
          code: updates.code?.toUpperCase(),
        })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promocodes"] });
      toast.success("Promocode updated successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update promocode");
    },
  });
}

export function useDeletePromocode() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("promocodes")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promocodes"] });
      toast.success("Promocode deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete promocode");
    },
  });
}
