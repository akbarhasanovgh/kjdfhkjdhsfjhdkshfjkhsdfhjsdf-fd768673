import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface Notebook {
  id: string;
  user_id: string;
  title: string;
  content: string | null;
  folder: string | null;
  is_pinned: boolean | null;
  created_at: string;
  updated_at: string;
}

export function useNotebooks() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["notebooks", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("notebooks")
        .select("*")
        .eq("user_id", user.id)
        .order("is_pinned", { ascending: false })
        .order("updated_at", { ascending: false });

      if (error) throw error;
      return data as Notebook[];
    },
    enabled: !!user,
  });
}

export function useNotebook(id: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["notebook", id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("notebooks")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data as Notebook | null;
    },
    enabled: !!user && !!id,
  });
}

export function useCreateNotebook() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { title?: string; content?: string; folder?: string }) => {
      if (!user) throw new Error("Not authenticated");

      const { data: notebook, error } = await supabase
        .from("notebooks")
        .insert({
          user_id: user.id,
          title: data.title || "Untitled",
          content: data.content || "",
          folder: data.folder || "General",
        })
        .select()
        .single();

      if (error) throw error;
      return notebook as Notebook;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notebooks"] });
    },
  });
}

export function useUpdateNotebook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; title?: string; content?: string; folder?: string; is_pinned?: boolean }) => {
      const { error } = await supabase
        .from("notebooks")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["notebooks"] });
      queryClient.invalidateQueries({ queryKey: ["notebook", variables.id] });
    },
  });
}

export function useDeleteNotebook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notebooks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notebooks"] });
    },
  });
}
