import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { z } from "zod";

export interface Profile {
  id: string;
  user_id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  country: string | null;
  grade: string | null;
  age: number | null;
  field_of_study: string | null;
  target_countries: string[] | null;
  sat_score: number | null;
  ielts_score: number | null;
  toefl_score: number | null;
  has_tests: boolean | null;
  extracurriculars: string[] | null;
  onboarding_completed: boolean | null;
  goal_university_ids: string[] | null;
  created_at: string;
  updated_at: string;
}

// Validation schema for profile updates
const profileUpdateSchema = z.object({
  full_name: z.string().max(100, "Name too long").optional().nullable(),
  email: z.string().email("Invalid email").max(255).optional().nullable(),
  avatar_url: z.union([
    z.string().url("Invalid URL").max(500),
    z.string().regex(/^\/[\w\-./]+\.(png|jpg|jpeg|webp|gif|svg)$/i, "Invalid path").max(500),
    z.literal(""),
    z.null(),
  ]).optional(),
  country: z.string().max(100).optional().nullable(),
  grade: z.string().max(50).optional().nullable(),
  age: z.number().min(13, "Must be at least 13").max(100, "Invalid age").optional().nullable(),
  field_of_study: z.string().max(100).optional().nullable(),
  target_countries: z.array(z.string().max(100)).max(10, "Maximum 10 countries").optional().nullable(),
  sat_score: z.number().min(400, "SAT minimum is 400").max(1600, "SAT maximum is 1600").optional().nullable(),
  ielts_score: z.number().min(0, "IELTS minimum is 0").max(9, "IELTS maximum is 9").optional().nullable(),
  toefl_score: z.number().min(0, "TOEFL minimum is 0").max(120, "TOEFL maximum is 120").optional().nullable(),
  has_tests: z.boolean().optional().nullable(),
  extracurriculars: z.array(z.string().max(200)).max(20, "Maximum 20 activities").optional().nullable(),
  onboarding_completed: z.boolean().optional().nullable(),
  goal_university_ids: z.array(z.string().uuid()).max(3, "Maximum 3 goal universities").optional().nullable(),
}).strict();

export function useProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();
      
      if (error) throw error;
      return data as Profile;
    },
    enabled: !!user,
  });

  const updateProfile = useMutation({
    mutationFn: async (updates: Partial<Profile>) => {
      if (!user) throw new Error("Not authenticated");
      
      // Remove read-only fields
      const { id, user_id, created_at, updated_at, ...updateData } = updates;
      
      // Validate input data
      const validationResult = profileUpdateSchema.safeParse(updateData);
      if (!validationResult.success) {
        const errorMessage = validationResult.error.errors.map(e => e.message).join(", ");
        throw new Error(`Validation error: ${errorMessage}`);
      }
      
      const { data, error } = await supabase
        .from("profiles")
        .update(validationResult.data)
        .eq("user_id", user.id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] });
      toast.success("Profil muvaffaqiyatli yangilandi");
    },
    onError: (error) => {
      toast.error("Profilni yangilashda xatolik: " + error.message);
    },
  });

  return { profile, isLoading, error, updateProfile };
}
