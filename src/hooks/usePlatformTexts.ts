import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

export interface PlatformText {
  id: string;
  page: string;
  text_key: string;
  default_text: string;
  custom_text: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

// Fetch all platform texts
export const usePlatformTexts = () => {
  return useQuery({
    queryKey: ["platform-texts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_texts")
        .select("*")
        .order("page")
        .order("text_key");

      if (error) throw error;
      return data as PlatformText[];
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });
};

// Fetch texts by page
export const usePlatformTextsByPage = (page: string) => {
  return useQuery({
    queryKey: ["platform-texts", page],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_texts")
        .select("*")
        .eq("page", page)
        .order("text_key");

      if (error) throw error;
      return data as PlatformText[];
    },
    staleTime: 1000 * 60 * 5,
  });
};

// Get unique pages
export const usePlatformTextPages = () => {
  return useQuery({
    queryKey: ["platform-text-pages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_texts")
        .select("page")
        .order("page");

      if (error) throw error;
      
      // Get unique pages
      const uniquePages = [...new Set(data.map(d => d.page))];
      return uniquePages;
    },
    staleTime: 1000 * 60 * 5,
  });
};

// Update a platform text
export const useUpdatePlatformText = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, custom_text }: { id: string; custom_text: string | null }) => {
      const { data, error } = await supabase
        .from("platform_texts")
        .update({ custom_text })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-texts"] });
      toast.success("Text updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update text: " + error.message);
    },
  });
};

// Batch update multiple texts
export const useBatchUpdatePlatformTexts = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: { id: string; custom_text: string | null }[]) => {
      const promises = updates.map(({ id, custom_text }) =>
        supabase
          .from("platform_texts")
          .update({ custom_text })
          .eq("id", id)
      );

      const results = await Promise.all(promises);
      const errors = results.filter(r => r.error);
      
      if (errors.length > 0) {
        throw new Error(`Failed to update ${errors.length} texts`);
      }
      
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-texts"] });
      toast.success("All texts updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update texts: " + error.message);
    },
  });
};

// Add a new platform text (admin only)
export const useAddPlatformText = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newText: Omit<PlatformText, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("platform_texts")
        .insert(newText)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-texts"] });
      toast.success("Text added successfully");
    },
    onError: (error) => {
      toast.error("Failed to add text: " + error.message);
    },
  });
};

// Delete a platform text (admin only)
export const useDeletePlatformText = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("platform_texts")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-texts"] });
      toast.success("Text deleted successfully");
    },
    onError: (error) => {
      toast.error("Failed to delete text: " + error.message);
    },
  });
};

// Custom hook to get a specific text value (for use in components)
// Only applies custom_text (Uzbek translation) when language is 'uz'
export const useText = (page: string, key: string, fallback: string = "") => {
  const { i18n } = useTranslation();
  const { data: texts } = usePlatformTextsByPage(page);
  
  const text = texts?.find(t => t.text_key === key);
  if (!text) return fallback;
  
  // Only use custom_text when in Uzbek mode
  if (i18n.language === 'uz' && text.custom_text) {
    return text.custom_text;
  }
  return text.default_text || fallback;
};

// Get all texts as a map for a page
// Only applies custom translations when language is 'uz'
export const useTextMap = (page: string) => {
  const { i18n } = useTranslation();
  const { data: texts, isLoading } = usePlatformTextsByPage(page);
  
  const textMap: Record<string, string> = {};
  texts?.forEach(t => {
    if (i18n.language === 'uz' && t.custom_text) {
      textMap[t.text_key] = t.custom_text;
    } else {
      textMap[t.text_key] = t.default_text;
    }
  });
  
  return { texts: textMap, isLoading };
};

// Helper: returns a function pt(key, fallback) that checks platform_texts first (in uz mode)
// Usage: const pt = usePT("dashboard"); then pt("welcome", "Welcome back")
export const usePT = (page: string) => {
  const { texts } = useTextMap(page);
  return (key: string, fallback: string) => texts[key] || fallback;
};
