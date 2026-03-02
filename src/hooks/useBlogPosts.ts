import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BlogPost {
  id: string;
  title: string;
  content?: string; // Optional - not fetched in list view to save bandwidth
  excerpt: string | null;
  category: "university" | "world";
  tags: string[];
  cover_image: string | null;
  author: string;
  created_at: string;
  updated_at: string;
}

export function useBlogPosts(category?: string) {
  return useQuery({
    queryKey: ["blog-posts", category],
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    queryFn: async () => {
      // COST: Only fetch columns needed for list view (exclude full content)
      let query = supabase
        .from("blog_posts")
        .select("id, title, excerpt, category, tags, cover_image, author, created_at, updated_at, required_tier")
        .order("created_at", { ascending: false });

      if (category) {
        query = query.eq("category", category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as BlogPost[];
    },
  });
}

export function useBlogPost(id: string) {
  return useQuery({
    queryKey: ["blog-post", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return data as BlogPost;
    },
    enabled: !!id,
  });
}
