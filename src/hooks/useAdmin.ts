import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export type AppRole = "user" | "admin";

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
  updated_at: string;
}

export function useUserRole() {
  const { user, loading: authLoading } = useAuth();

  return useQuery({
    queryKey: ["user-role", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      return data as UserRole | null;
    },
    enabled: !authLoading && !!user,
    staleTime: 5 * 60 * 1000,
  });
}

export function useIsAdmin() {
  const { user, loading: authLoading } = useAuth();
  const { data: userRole, isLoading } = useUserRole();
  return {
    isAdmin: userRole?.role === "admin",
    // Stay in loading while auth is initialising or while we don't yet
    // have a definitive role answer for the signed-in user.
    isLoading: authLoading || (!!user && (isLoading || userRole === undefined)),
  };
}

export function useAllUsers() {
  return useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Get roles for all users
      const { data: roles } = await supabase
        .from("user_roles")
        .select("*");

      const rolesMap = new Map(roles?.map(r => [r.user_id, r.role]) || []);
      
      return profiles?.map(p => ({
        ...p,
        role: rolesMap.get(p.user_id) || "user",
      })) || [];
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const { data: existing } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", userId)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("user_roles")
          .update({ role, updated_at: new Date().toISOString() })
          .eq("user_id", userId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_roles")
          .insert({ user_id: userId, role });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["user-role"] });
      toast.success("Foydalanuvchi roli yangilandi");
    },
    onError: (error) => {
      toast.error("Rolni yangilashda xatolik: " + error.message);
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      // Use edge function to properly delete from auth.users
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await supabase.functions.invoke("admin-delete-user", {
        body: { userId },
      });

      if (response.error) {
        throw new Error(response.error.message || "Failed to delete user");
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Foydalanuvchi o'chirildi");
    },
    onError: (error) => {
      toast.error("Foydalanuvchini o'chirishda xatolik: " + error.message);
    },
  });
}
