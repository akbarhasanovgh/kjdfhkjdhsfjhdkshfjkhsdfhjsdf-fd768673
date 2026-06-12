import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export type TarmoqStatus = "pending" | "approved" | "rejected";

export type TarmoqProfile = {
  id: string;
  user_id: string;
  display_name: string;
  telegram_username: string;
  grade: string | null;
  interests: string[];
  skills: string[];
  experience: string | null;
  goals: string | null;
  avatar_url: string | null;
  status: TarmoqStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type TarmoqProject = {
  id: string;
  submitter_user_id: string;
  title: string;
  description: string;
  category: string | null;
  needed_roles: string[];
  contact_telegram: string;
  cover_emoji: string | null;
  status: TarmoqStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

const STALE = 5 * 60 * 1000;

export function useApprovedTarmoqProfiles() {
  return useQuery({
    queryKey: ["tarmoq", "profiles", "approved"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tarmoq_profiles")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TarmoqProfile[];
    },
    staleTime: STALE,
  });
}

export function useApprovedTarmoqProjects() {
  return useQuery({
    queryKey: ["tarmoq", "projects", "approved"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tarmoq_projects")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TarmoqProject[];
    },
    staleTime: STALE,
  });
}

export function useMyTarmoqProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["tarmoq", "profile", "me", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tarmoq_profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as TarmoqProfile | null;
    },
    staleTime: STALE,
  });
}

export function useMyTarmoqProjects() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["tarmoq", "projects", "me", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tarmoq_projects")
        .select("*")
        .eq("submitter_user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TarmoqProject[];
    },
    staleTime: STALE,
  });
}

export function useSubmitTarmoqProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      display_name: string;
      telegram_username: string;
      grade?: string;
      interests: string[];
      skills: string[];
      experience?: string;
      goals?: string;
    }) => {
      if (!user) throw new Error("auth required");
      const { error } = await supabase.from("tarmoq_profiles").insert({
        user_id: user.id,
        display_name: input.display_name,
        telegram_username: input.telegram_username.replace(/^@/, ""),
        grade: input.grade || null,
        interests: input.interests,
        skills: input.skills,
        experience: input.experience || null,
        goals: input.goals || null,
        status: "pending",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Arizangiz yuborildi. Admin tasdiqlashini kuting.");
      qc.invalidateQueries({ queryKey: ["tarmoq", "profile", "me"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Xato yuz berdi"),
  });
}

export function useSubmitTarmoqProject() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      title: string;
      description: string;
      category?: string;
      needed_roles: string[];
      contact_telegram: string;
      cover_emoji?: string;
    }) => {
      if (!user) throw new Error("auth required");
      const { error } = await supabase.from("tarmoq_projects").insert({
        submitter_user_id: user.id,
        title: input.title,
        description: input.description,
        category: input.category || null,
        needed_roles: input.needed_roles,
        contact_telegram: input.contact_telegram.replace(/^@/, ""),
        cover_emoji: input.cover_emoji || "🚀",
        status: "pending",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Loyiha yuborildi. Admin tasdiqlashini kuting.");
      qc.invalidateQueries({ queryKey: ["tarmoq", "projects", "me"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Xato yuz berdi"),
  });
}

export function useTarmoqConsent() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: profile, isFetched } = useQuery({
    queryKey: ["tarmoq", "consent", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("tarmoq_consent_at")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const accept = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("auth required");
      const { error } = await supabase
        .from("profiles")
        .update({ tarmoq_consent_at: new Date().toISOString() })
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["tarmoq", "consent", user?.id] });
      const prev = qc.getQueryData(["tarmoq", "consent", user?.id]);
      qc.setQueryData(["tarmoq", "consent", user?.id], {
        tarmoq_consent_at: new Date().toISOString(),
      });
      return { prev };
    },
    onError: (e: any, _v, ctx) => {
      if (ctx?.prev !== undefined) qc.setQueryData(["tarmoq", "consent", user?.id], ctx.prev);
      toast.error(e?.message ?? "Xato");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tarmoq", "consent"] }),
  });

  return {
    hasConsented: !!profile?.tarmoq_consent_at,
    isReady: !user || isFetched,
    accept,
  };
}


// Admin
export function useAdminTarmoqProfiles(status?: TarmoqStatus) {
  return useQuery({
    queryKey: ["admin", "tarmoq", "profiles", status ?? "all"],
    queryFn: async () => {
      let q = supabase.from("tarmoq_profiles").select("*").order("created_at", { ascending: false });
      if (status) q = q.eq("status", status);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as TarmoqProfile[];
    },
  });
}

export function useAdminTarmoqProjects(status?: TarmoqStatus) {
  return useQuery({
    queryKey: ["admin", "tarmoq", "projects", status ?? "all"],
    queryFn: async () => {
      let q = supabase.from("tarmoq_projects").select("*").order("created_at", { ascending: false });
      if (status) q = q.eq("status", status);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as TarmoqProject[];
    },
  });
}

export function useUpdateTarmoqProfileStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; status: TarmoqStatus; admin_notes?: string }) => {
      const { error } = await supabase
        .from("tarmoq_profiles")
        .update({ status: input.status, admin_notes: input.admin_notes ?? null })
        .eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "tarmoq", "profiles"] });
      qc.invalidateQueries({ queryKey: ["tarmoq", "profiles", "approved"] });
    },
  });
}

export function useUpdateTarmoqProjectStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; status: TarmoqStatus; admin_notes?: string }) => {
      const { error } = await supabase
        .from("tarmoq_projects")
        .update({ status: input.status, admin_notes: input.admin_notes ?? null })
        .eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "tarmoq", "projects"] });
      qc.invalidateQueries({ queryKey: ["tarmoq", "projects", "approved"] });
    },
  });
}

export function useDeleteTarmoqProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tarmoq_profiles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "tarmoq", "profiles"] }),
  });
}

export function useDeleteTarmoqProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tarmoq_projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "tarmoq", "projects"] }),
  });
}

export function useAdminUpdateTarmoqProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; patch: Partial<TarmoqProfile> }) => {
      const { error } = await supabase
        .from("tarmoq_profiles")
        .update(input.patch)
        .eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "tarmoq", "profiles"] });
      qc.invalidateQueries({ queryKey: ["tarmoq", "profiles", "approved"] });
    },
  });
}
