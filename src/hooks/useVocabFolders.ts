import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export interface VocabFolder {
  id: string;
  user_id: string;
  name: string;
  color: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface VocabFolderWordLink {
  id: string;
  user_id: string;
  folder_id: string;
  user_vocab_word_id: string;
  created_at: string;
}

const FOLDERS_KEY = ["vocab-folders"] as const;
const LINKS_KEY = ["vocab-folder-words"] as const;

/* ------------------------- Folders ------------------------- */

export function useVocabFolders() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...FOLDERS_KEY, user?.id],
    queryFn: async (): Promise<VocabFolder[]> => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("vocab_folders")
        .select("*")
        .eq("user_id", user.id)
        .order("order_index", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as VocabFolder[];
    },
    enabled: !!user,
    staleTime: 30_000,
  });
}

export function useCreateVocabFolder() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; color?: string }) => {
      if (!user) throw new Error("Not authenticated");
      const name = input.name.trim();
      if (!name) throw new Error("Jild nomi bo'sh bo'lishi mumkin emas");
      const { data, error } = await supabase
        .from("vocab_folders")
        .insert({
          user_id: user.id,
          name,
          color: input.color || "emerald",
        })
        .select()
        .single();
      if (error) {
        if (error.code === "23505") {
          throw new Error("Bu nomdagi jild allaqachon mavjud");
        }
        throw error;
      }
      return data as VocabFolder;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOLDERS_KEY });
      toast.success("Jild yaratildi");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRenameVocabFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("Jild nomi bo'sh bo'lishi mumkin emas");
      const { error } = await supabase
        .from("vocab_folders")
        .update({ name: trimmed })
        .eq("id", id);
      if (error) {
        if (error.code === "23505") {
          throw new Error("Bu nomdagi jild allaqachon mavjud");
        }
        throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOLDERS_KEY });
      toast.success("Jild nomi yangilandi");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteVocabFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vocab_folders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FOLDERS_KEY });
      qc.invalidateQueries({ queryKey: LINKS_KEY });
      toast.success("Jild o'chirildi");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/* ------------------------- Folder ↔ Word links ------------------------- */

export function useVocabFolderLinks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...LINKS_KEY, user?.id],
    queryFn: async (): Promise<VocabFolderWordLink[]> => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("user_vocab_folder_words")
        .select("*")
        .eq("user_id", user.id);
      if (error) throw error;
      return (data ?? []) as VocabFolderWordLink[];
    },
    enabled: !!user,
    staleTime: 30_000,
  });
}

/**
 * Add a saved user-word to a folder.
 * If the word is from an admin to'plam (not yet in `user_vocab_words`),
 * the caller should first save it via `useSaveVocabWord` and pass the
 * resulting `user_vocab_words.id` here.
 */
export function useAddWordToFolder() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      folderId,
      userVocabWordId,
    }: {
      folderId: string;
      userVocabWordId: string;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("user_vocab_folder_words")
        .insert({
          user_id: user.id,
          folder_id: folderId,
          user_vocab_word_id: userVocabWordId,
        });
      if (error) {
        if (error.code === "23505") {
          // Already in folder — treat as a no-op success
          return { duplicate: true } as const;
        }
        throw error;
      }
      return { duplicate: false } as const;
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: LINKS_KEY });
      if (res?.duplicate) {
        toast.message("So'z bu jildda allaqachon bor");
      } else {
        toast.success("Jildga qo'shildi");
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRemoveWordFromFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      folderId,
      userVocabWordId,
    }: {
      folderId: string;
      userVocabWordId: string;
    }) => {
      const { error } = await supabase
        .from("user_vocab_folder_words")
        .delete()
        .eq("folder_id", folderId)
        .eq("user_vocab_word_id", userVocabWordId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LINKS_KEY });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
