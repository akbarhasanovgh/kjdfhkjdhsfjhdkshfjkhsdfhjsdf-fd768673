/**
 * Stores landing-page onboarding answers locally until the user signs up.
 * After SIGNED_IN, AuthProvider applies them to the user's `profiles` row.
 */
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "edupath_pending_onboarding_v1";

export const PendingOnboardingSchema = z.object({
  grade: z.string().trim().max(40).nullable(),
  field_of_study: z.string().trim().max(80).nullable(),
  target_countries: z.array(z.string().trim().max(60)).max(25).default([]),
  sat_score: z.number().int().min(400).max(1600).nullable().optional(),
  ielts_score: z.number().min(0).max(9).nullable().optional(),
  toefl_score: z.number().int().min(0).max(120).nullable().optional(),
  extracurriculars: z.array(z.string().trim().max(200)).max(20).default([]),
});

export type PendingOnboarding = z.infer<typeof PendingOnboardingSchema>;

export function savePendingOnboarding(data: unknown): boolean {
  try {
    const parsed = PendingOnboardingSchema.parse(data);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    return true;
  } catch {
    return false;
  }
}

export function readPendingOnboarding(): PendingOnboarding | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return PendingOnboardingSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearPendingOnboarding() {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
}

/**
 * Apply stored onboarding data to the signed-in user's profile.
 * Idempotent — only writes non-empty fields.
 */
export async function applyPendingOnboarding(userId: string): Promise<boolean> {
  const data = readPendingOnboarding();
  if (!data) return false;

  const update: Record<string, unknown> = {
    onboarding_completed: true,
  };
  if (data.grade) update.grade = data.grade;
  if (data.field_of_study) update.field_of_study = data.field_of_study;
  if (data.target_countries.length) update.target_countries = data.target_countries;
  if (typeof data.sat_score === "number") update.sat_score = data.sat_score;
  if (typeof data.ielts_score === "number") update.ielts_score = data.ielts_score;
  if (typeof data.toefl_score === "number") update.toefl_score = data.toefl_score;
  if (data.extracurriculars.length) update.extracurriculars = data.extracurriculars;
  if (
    typeof data.sat_score === "number" ||
    typeof data.ielts_score === "number" ||
    typeof data.toefl_score === "number"
  ) {
    update.has_tests = true;
  }

  const { error } = await supabase
    .from("profiles")
    .update(update)
    .eq("user_id", userId);

  if (!error) {
    clearPendingOnboarding();
    return true;
  }
  return false;
}
