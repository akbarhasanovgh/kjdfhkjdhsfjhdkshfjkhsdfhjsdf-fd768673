import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface ResearchCollection {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResearchCollectionItem {
  id: string;
  collection_id: string;
  title: string;
  wikipedia_url: string | null;
  snippet: string | null;
  thumbnail_url: string | null;
  pageid: number | null;
  notes: string | null;
  created_at: string;
}

export function useResearchCollections() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["research-collections", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("research_collections")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      return data as ResearchCollection[];
    },
    enabled: !!user,
  });
}

export function useResearchCollectionItems(collectionId: string) {
  return useQuery({
    queryKey: ["research-collection-items", collectionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("research_collection_items")
        .select("*")
        .eq("collection_id", collectionId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as ResearchCollectionItem[];
    },
    enabled: !!collectionId,
  });
}

export function useCreateCollection() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { name: string; description?: string }) => {
      if (!user) throw new Error("Not authenticated");
      const { data: collection, error } = await supabase
        .from("research_collections")
        .insert({ user_id: user.id, name: data.name, description: data.description || null })
        .select()
        .single();

      if (error) throw error;
      return collection as ResearchCollection;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research-collections"] });
    },
  });
}

export function useAddToCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      collection_id: string;
      title: string;
      wikipedia_url?: string;
      snippet?: string;
      thumbnail_url?: string;
      pageid?: number;
    }) => {
      const { error } = await supabase
        .from("research_collection_items")
        .insert({
          collection_id: data.collection_id,
          title: data.title,
          wikipedia_url: data.wikipedia_url || null,
          snippet: data.snippet || null,
          thumbnail_url: data.thumbnail_url || null,
          pageid: data.pageid || null,
        });

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["research-collection-items", variables.collection_id] });
      queryClient.invalidateQueries({ queryKey: ["research-collections"] });
    },
  });
}

export function useDeleteCollectionItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("research_collection_items")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research-collection-items"] });
    },
  });
}

export function useDeleteCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("research_collections")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research-collections"] });
    },
  });
}
