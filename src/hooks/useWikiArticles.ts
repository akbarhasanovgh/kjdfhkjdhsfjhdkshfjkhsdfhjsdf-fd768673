// useWikiArticles — admin-curated long-form Wikipedia-style articles.

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface WikiArticle {
  id: string;
  title: string;
  summary: string | null;
  body: string;
  image_url: string | null;
  source_url: string | null;
  language: string;
  hashtags: string[];
  view_count: number;
  is_published: boolean;
  created_at: string;
}

export function useWikiArticles() {
  return useQuery({
    queryKey: ["wiki_articles", "published"],
    queryFn: async (): Promise<WikiArticle[]> => {
      const { data, error } = await supabase
        .from("wiki_articles")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return (data ?? []) as WikiArticle[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminWikiArticles() {
  return useQuery({
    queryKey: ["wiki_articles", "admin"],
    queryFn: async (): Promise<WikiArticle[]> => {
      const { data, error } = await supabase
        .from("wiki_articles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as WikiArticle[];
    },
  });
}

export interface WikiUpsert {
  id?: string;
  title: string;
  summary?: string;
  body: string;
  image_url?: string | null;
  source_url?: string | null;
  language?: string;
  hashtags?: string[];
  is_published: boolean;
}

export function useUpsertWikiArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: WikiUpsert): Promise<WikiArticle> => {
      const { data: { user } } = await supabase.auth.getUser();
      const payload = { ...input, created_by: user?.id };
      const q = input.id
        ? supabase.from("wiki_articles").update(payload).eq("id", input.id).select("*").single()
        : supabase.from("wiki_articles").insert(payload).select("*").single();
      const { data, error } = await q;
      if (error) throw error;
      return data as WikiArticle;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["wiki_articles"] }),
  });
}

export function useDeleteWikiArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wiki_articles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["wiki_articles"] }),
  });
}

/** Fetch a Wikipedia article by URL/title via existing wiki edge function so
 * admin can quickly auto-fill the body. */
export async function fetchWikipediaArticle(query: string): Promise<{
  title: string; summary: string; body: string; image: string | null; source_url: string;
}> {
  // Reuse existing /wiki edge function which returns sections.
  const { data, error } = await supabase.functions.invoke("wiki", {
    body: { query },
  });
  if (error) throw error;
  return data;
}
