import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface SavedRoadmap {
  id: string;
  user_id: string;
  title: string;
  content: string;
  university_name: string | null;
  created_at: string;
}

export function useSavedRoadmaps() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["saved-roadmaps", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("saved_roadmaps")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as SavedRoadmap[];
    },
    enabled: !!user,
  });
}

export function useSaveRoadmap() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ 
      title, 
      content, 
      universityName 
    }: { 
      title: string; 
      content: string; 
      universityName?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");
      
      const { data, error } = await supabase
        .from("saved_roadmaps")
        .insert({
          user_id: user.id,
          title,
          content,
          university_name: universityName || null,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-roadmaps", user?.id] });
    },
  });
}

export function useDeleteRoadmap() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (roadmapId: string) => {
      if (!user) throw new Error("Not authenticated");
      
      const { error } = await supabase
        .from("saved_roadmaps")
        .delete()
        .eq("id", roadmapId)
        .eq("user_id", user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-roadmaps", user?.id] });
    },
  });
}
