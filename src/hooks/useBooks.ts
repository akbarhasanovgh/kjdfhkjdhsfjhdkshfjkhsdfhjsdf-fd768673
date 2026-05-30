import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export interface Book {
  id: string;
  title: string;
  author: string | null;
  description: string | null;
  cover_image_url: string | null;
  pdf_url: string;
  storage_path: string | null;
  category: string;
  difficulty: string;
  page_count: number | null;
  file_size_bytes: number | null;
  is_published: boolean;
  view_count: number;
  order_index: number;
  created_by: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookHighlight {
  id: string;
  page: number;
  text: string;
  color?: string;
  note?: string;
  createdAt: string;
}

export interface BookProgress {
  id: string;
  user_id: string;
  book_id: string;
  last_page: number;
  highlights: BookHighlight[];
  notes: any[];
  completed: boolean;
  updated_at: string;
}

export function usePublishedBooks() {
  return useQuery({
    queryKey: ["books", "published"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("books")
        .select("*")
        .eq("is_published", true)
        .order("order_index", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Book[];
    },
    // Books are admin-curated; metadata stable. Cache 1 year (admin mutations invalidate).
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

export function useAdminBooks() {
  return useQuery({
    queryKey: ["books", "admin"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("books")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Book[];
    },
  });
}

export function useBook(id?: string) {
  return useQuery({
    queryKey: ["book", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("books")
        .select("*")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as Book | null;
    },
    // A single book's metadata is stable. Cache 1 year.
    staleTime: 365 * 24 * 60 * 60 * 1000,
    gcTime: 365 * 24 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

export function useBookProgress(bookId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["book-progress", bookId, user?.id],
    enabled: !!bookId && !!user,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("book_progress")
        .select("*")
        .eq("book_id", bookId!)
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as BookProgress | null;
    },
  });
}

export function useSaveBookProgress() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      book_id: string;
      last_page?: number;
      highlights?: BookHighlight[];
      completed?: boolean;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await (supabase as any)
        .from("book_progress")
        .upsert(
          {
            user_id: user.id,
            book_id: input.book_id,
            ...(input.last_page !== undefined ? { last_page: input.last_page } : {}),
            ...(input.highlights !== undefined ? { highlights: input.highlights } : {}),
            ...(input.completed !== undefined ? { completed: input.completed } : {}),
          },
          { onConflict: "user_id,book_id" },
        )
        .select()
        .single();
      if (error) throw error;
      return data as BookProgress;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["book-progress", data.book_id] });
    },
  });
}

export function useUpsertBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (book: Partial<Book> & { title: string; pdf_url: string }) => {
      const payload: any = { ...book };
      if (book.is_published && !book.published_at) {
        payload.published_at = new Date().toISOString();
      }
      const { data, error } = book.id
        ? await (supabase as any).from("books").update(payload).eq("id", book.id).select().single()
        : await (supabase as any).from("books").insert(payload).select().single();
      if (error) throw error;
      return data as Book;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["books"] });
      toast.success("Saqlandi");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (book: Book) => {
      // best-effort cleanup of stored file
      if (book.storage_path) {
        await supabase.storage.from("books").remove([book.storage_path]).catch(() => {});
      }
      const { error } = await (supabase as any).from("books").delete().eq("id", book.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["books"] });
      toast.success("O'chirildi");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export async function uploadBookFile(file: File, kind: "pdf" | "cover"): Promise<{ path: string; url: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() || (kind === "pdf" ? "pdf" : "jpg");
  const path = `${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("books").upload(path, file, {
    contentType: file.type,
    upsert: false,
    cacheControl: "31536000, immutable",
  });
  if (error) throw error;
  const { data } = supabase.storage.from("books").getPublicUrl(path);
  return { path, url: data.publicUrl };
}
