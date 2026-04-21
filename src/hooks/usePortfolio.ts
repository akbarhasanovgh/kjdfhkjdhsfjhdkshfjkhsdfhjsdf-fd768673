import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export interface Portfolio {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  headline: string;
  bio: string;
  location: string;
  avatar_url: string | null;
  cover_image_url: string | null;
  theme_color: string;
  target_universities: string[];
  intended_major: string;
  graduation_year: number | null;
  sat_score: number | null;
  ielts_score: number | null;
  toefl_score: number | null;
  email_public: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  telegram_url: string | null;
  website_url: string | null;
  is_published: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface PortfolioProject {
  id: string;
  portfolio_id: string;
  title: string;
  description: string;
  role: string;
  impact_metrics: string;
  image_url: string | null;
  project_url: string | null;
  github_url: string | null;
  tags: string[];
  start_date: string | null;
  end_date: string | null;
  is_ongoing: boolean;
  order_index: number;
}

export interface PortfolioAchievement {
  id: string;
  portfolio_id: string;
  title: string;
  organization: string;
  date_received: string | null;
  description: string;
  certificate_url: string | null;
  order_index: number;
}

export interface PortfolioEducation {
  id: string;
  portfolio_id: string;
  school_name: string;
  degree: string;
  field: string;
  start_year: number | null;
  end_year: number | null;
  is_current: boolean;
  gpa: string;
  achievements: string;
  order_index: number;
}

export interface PortfolioSkill {
  id: string;
  portfolio_id: string;
  name: string;
  category: "technical" | "language" | "soft" | "certificate";
  proficiency: string;
  order_index: number;
}

// Fetch own portfolio
export function useMyPortfolio() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-portfolio", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("portfolios")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as Portfolio | null;
    },
    enabled: !!user,
  });
}

// Fetch by username (public)
export function usePortfolioByUsername(username: string | undefined) {
  return useQuery({
    queryKey: ["portfolio", username],
    queryFn: async () => {
      if (!username) return null;
      const { data, error } = await supabase
        .from("portfolios")
        .select("*")
        .eq("username", username.toLowerCase())
        .eq("is_published", true)
        .maybeSingle();
      if (error) throw error;
      return data as Portfolio | null;
    },
    enabled: !!username,
  });
}

export function usePortfolioProjects(portfolioId: string | undefined) {
  return useQuery({
    queryKey: ["portfolio-projects", portfolioId],
    queryFn: async () => {
      if (!portfolioId) return [];
      const { data, error } = await supabase
        .from("portfolio_projects")
        .select("*")
        .eq("portfolio_id", portfolioId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as PortfolioProject[];
    },
    enabled: !!portfolioId,
  });
}

export function usePortfolioAchievements(portfolioId: string | undefined) {
  return useQuery({
    queryKey: ["portfolio-achievements", portfolioId],
    queryFn: async () => {
      if (!portfolioId) return [];
      const { data, error } = await supabase
        .from("portfolio_achievements")
        .select("*")
        .eq("portfolio_id", portfolioId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as PortfolioAchievement[];
    },
    enabled: !!portfolioId,
  });
}

export function usePortfolioEducation(portfolioId: string | undefined) {
  return useQuery({
    queryKey: ["portfolio-education", portfolioId],
    queryFn: async () => {
      if (!portfolioId) return [];
      const { data, error } = await supabase
        .from("portfolio_education")
        .select("*")
        .eq("portfolio_id", portfolioId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as PortfolioEducation[];
    },
    enabled: !!portfolioId,
  });
}

export function usePortfolioSkills(portfolioId: string | undefined) {
  return useQuery({
    queryKey: ["portfolio-skills", portfolioId],
    queryFn: async () => {
      if (!portfolioId) return [];
      const { data, error } = await supabase
        .from("portfolio_skills")
        .select("*")
        .eq("portfolio_id", portfolioId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as PortfolioSkill[];
    },
    enabled: !!portfolioId,
  });
}

// Create or update portfolio
export function useUpsertPortfolio() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: Partial<Portfolio> & { username: string }) => {
      if (!user) throw new Error("Not authenticated");
      const payload = { ...input, user_id: user.id, username: input.username.toLowerCase() };
      const { data, error } = await supabase
        .from("portfolios")
        .upsert(payload, { onConflict: "user_id" })
        .select()
        .single();
      if (error) throw error;
      return data as Portfolio;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-portfolio", user?.id] });
      toast.success("Portfolio saqlandi");
    },
    onError: (e: any) => {
      const msg = e?.message?.includes("portfolios_username_check")
        ? "Username noto'g'ri (faqat kichik harf, raqam, dash)"
        : e?.message?.includes("duplicate") || e?.message?.includes("unique")
        ? "Bu username band"
        : e?.message || "Xato yuz berdi";
      toast.error(msg);
    },
  });
}

// Generic CRUD for sub-items
function makeCRUD<T extends { id: string; portfolio_id: string }>(
  table: "portfolio_projects" | "portfolio_achievements" | "portfolio_education" | "portfolio_skills",
  qkey: string
) {
  const useCreate = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async (input: Omit<T, "id">) => {
        const { data, error } = await supabase.from(table).insert(input as any).select().single();
        if (error) throw error;
        return data;
      },
      onSuccess: (data: any) => qc.invalidateQueries({ queryKey: [qkey, data.portfolio_id] }),
      onError: (e: any) => toast.error(e?.message || "Xato"),
    });
  };
  const useUpdate = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async ({ id, ...patch }: Partial<T> & { id: string }) => {
        const { data, error } = await supabase.from(table).update(patch as any).eq("id", id).select().single();
        if (error) throw error;
        return data;
      },
      onSuccess: (data: any) => qc.invalidateQueries({ queryKey: [qkey, data.portfolio_id] }),
      onError: (e: any) => toast.error(e?.message || "Xato"),
    });
  };
  const useDelete = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async ({ id, portfolio_id }: { id: string; portfolio_id: string }) => {
        const { error } = await supabase.from(table).delete().eq("id", id);
        if (error) throw error;
        return { id, portfolio_id };
      },
      onSuccess: ({ portfolio_id }) => qc.invalidateQueries({ queryKey: [qkey, portfolio_id] }),
      onError: (e: any) => toast.error(e?.message || "Xato"),
    });
  };
  return { useCreate, useUpdate, useDelete };
}

export const Projects = makeCRUD<PortfolioProject>("portfolio_projects", "portfolio-projects");
export const Achievements = makeCRUD<PortfolioAchievement>("portfolio_achievements", "portfolio-achievements");
export const Education = makeCRUD<PortfolioEducation>("portfolio_education", "portfolio-education");
export const Skills = makeCRUD<PortfolioSkill>("portfolio_skills", "portfolio-skills");

// Increment view count (public)
export async function trackPortfolioView(username: string) {
  try {
    await supabase.rpc("increment_portfolio_view", { portfolio_username: username });
  } catch {}
}

// Upload image
export async function uploadPortfolioImage(userId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop();
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("portfolio-media").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("portfolio-media").getPublicUrl(path);
  return data.publicUrl;
}
