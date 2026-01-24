import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string | null;
  pdf_url: string;
  cover_image: string | null;
  category: string | null;
  created_at: string;
}

export interface ReadingProgress {
  id: string;
  user_id: string;
  book_id: string;
  current_page: number;
  total_pages: number | null;
  updated_at: string;
}

export function useBooks(category?: string) {
  return useQuery({
    queryKey: ["books", category],
    queryFn: async () => {
      let query = supabase
        .from("books")
        .select("*")
        .order("title", { ascending: true });

      if (category) {
        query = query.eq("category", category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Book[];
    },
  });
}

export function useBook(id: string) {
  return useQuery({
    queryKey: ["book", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("books")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return data as Book;
    },
    enabled: !!id,
  });
}

export function useReadingProgress(bookId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["reading-progress", bookId, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("reading_progress")
        .select("*")
        .eq("book_id", bookId)
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      return data as ReadingProgress | null;
    },
    enabled: !!user && !!bookId,
  });
}

export function useUpdateReadingProgress() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bookId, currentPage, totalPages }: { bookId: string; currentPage: number; totalPages?: number }) => {
      if (!user) throw new Error("Not authenticated");

      const { data: existing } = await supabase
        .from("reading_progress")
        .select("id")
        .eq("book_id", bookId)
        .eq("user_id", user.id)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("reading_progress")
          .update({ current_page: currentPage, total_pages: totalPages, updated_at: new Date().toISOString() })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("reading_progress")
          .insert({ book_id: bookId, user_id: user.id, current_page: currentPage, total_pages: totalPages });
        if (error) throw error;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["reading-progress", variables.bookId] });
    },
  });
}
