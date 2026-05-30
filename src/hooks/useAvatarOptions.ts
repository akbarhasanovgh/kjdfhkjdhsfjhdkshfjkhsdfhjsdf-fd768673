import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/** Compress an image file to a target max size in KB. GIFs are returned as-is. */
async function compressImage(file: File, maxKB: number): Promise<Blob> {
  // Skip compression for GIFs (animated)
  if (file.type === 'image/gif') return file;
  
  // If already under limit, return as-is
  if (file.size <= maxKB * 1024) return file;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      
      // Scale down if very large
      let { width, height } = img;
      const maxDim = 512;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, width, height);

      // Binary search for quality that hits target size
      let lo = 0.1, hi = 0.92, bestBlob: Blob | null = null;
      const tryQuality = (q: number): Promise<Blob> =>
        new Promise(r => canvas.toBlob(b => r(b!), 'image/webp', q));

      (async () => {
        for (let i = 0; i < 6; i++) {
          const mid = (lo + hi) / 2;
          const blob = await tryQuality(mid);
          bestBlob = blob;
          if (blob.size > maxKB * 1024) {
            hi = mid;
          } else {
            lo = mid;
          }
        }
        resolve(bestBlob || await tryQuality(0.5));
      })().catch(reject);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
}

export interface AvatarOption {
  id: string;
  name: string;
  image_url: string;
  category: string;
  is_active: boolean;
  order_index: number;
  required_tier: string;
  object_position?: string | null;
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
        .upload(fileName, compressed, { cacheControl: "31536000, immutable", upsert: false });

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
      object_position = "center",
    }: {
      name: string;
      image_url: string;
      category: string;
      required_tier?: string;
      object_position?: string;
    }) => {
      const { error } = await (supabase as any)
        .from("avatar_options")
        .insert({ name, image_url, category, required_tier, object_position });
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
