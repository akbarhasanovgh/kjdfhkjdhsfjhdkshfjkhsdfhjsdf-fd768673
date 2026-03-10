import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface AvatarOption {
  id: string;
  name: string;
  image_url: string;
  category: string;
  is_active: boolean;
  order_index: number;
  required_tier: string;
  created_at: string;
}

export function useAvatarOptions() {
  return useQuery({
    queryKey: ["avatar-options"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("avatar_options")
        .select("*")
        .eq("is_active", true)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as AvatarOption[];
    },
  });
}

export function useAdminAvatarOptions() {
  const queryClient = useQueryClient();

  const avatars = useQuery({
    queryKey: ["admin-avatar-options"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("avatar_options")
        .select("*")
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as AvatarOption[];
    },
  });

  const uploadAvatar = useMutation({
    mutationFn: async (file: File) => {
      // Compress image to max 100KB
      const compressed = await compressImage(file, 100);
      
      const fileExt = file.type === 'image/gif' ? 'gif' : 'webp';
      const fileName = `avatar-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, compressed, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(uploadData.path);

      return urlData.publicUrl;
    },
  });

  const addAvatar = useMutation({
    mutationFn: async ({
      name,
      image_url,
      category,
      required_tier = "free",
    }: {
      name: string;
      image_url: string;
      category: string;
      required_tier?: string;
    }) => {
      const { error } = await (supabase as any)
        .from("avatar_options")
        .insert({ name, image_url, category, required_tier });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-avatar-options"] });
      queryClient.invalidateQueries({ queryKey: ["avatar-options"] });
      toast.success("Avatar qo'shildi");
    },
    onError: (e: any) => toast.error("Xatolik: " + e.message),
  });

  const deleteAvatar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("avatar_options")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-avatar-options"] });
      queryClient.invalidateQueries({ queryKey: ["avatar-options"] });
      toast.success("Avatar o'chirildi");
    },
    onError: (e: any) => toast.error("Xatolik: " + e.message),
  });

  const toggleAvatar = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await (supabase as any)
        .from("avatar_options")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-avatar-options"] });
      queryClient.invalidateQueries({ queryKey: ["avatar-options"] });
    },
  });

  return { avatars, uploadAvatar, addAvatar, deleteAvatar, toggleAvatar };
}
