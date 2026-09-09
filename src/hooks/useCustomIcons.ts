import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Stable identifiers for every icon admins can override.
 * Keep this list in sync with the components that render via `<CustomIcon>`.
 */
export const ICON_REGISTRY = {
  // Sidebar
  "sidebar.home": "Sidebar — Uy",
  "sidebar.explore": "Sidebar — Kashf etish",
  "sidebar.docs": "Sidebar — Docs",
  "sidebar.courses": "Sidebar — Kurslar",
  "sidebar.tests": "Sidebar — Testlar",
  "sidebar.vocabulary": "Sidebar — Lug'at",
  "sidebar.stories": "Sidebar — Hikoyalar",
  "sidebar.scroll": "Sidebar — Scroll",
  "sidebar.books": "Sidebar — Kitoblar",
  "sidebar.games": "Sidebar — O'yinlar",
  "sidebar.board": "Sidebar — Doska",
  "sidebar.tarmoq": "Sidebar — Tarmoq",
  "sidebar.limits": "Sidebar — Limitlar",
  // Profile menu
  "profile.settings": "Profil — Sozlamalar",
  "profile.feedback": "Profil — Fikr bildirish",
  "profile.portfolio": "Profil — Portfolio",
  "profile.subscription": "Profil — Obuna",
  "profile.logout": "Profil — Chiqish",
  "profile.referral": "Profil — Do'stlarni taklif qilish",
  // Mobile bottom nav
  "nav.explore": "Mobil — Kashf etish",
  "nav.tests": "Mobil — Testlar",
  "nav.learn": "Mobil — O'rganish",
  "nav.vocabulary": "Mobil — Lug'at",
  "nav.stories": "Mobil — Hikoyalar",
  // Home page
  "home.deadlines": "Home — Yaqinlashayotgan muddatlar",
  // Vocabulary page picker cards
  "vocab.sat": "Lug'at — SAT Must-Know",
  "vocab.ielts": "Lug'at — IELTS Must-Know",
  "vocab.mine": "Lug'at — Mening so'zlarim",
  // Tests page exam cards
  "tests.sat-english": "Testlar — SAT English",
  "tests.sat-math": "Testlar — SAT Math",
  "tests.ielts": "Testlar — IELTS",
  // Portfolio
  "portfolio.builder": "Portfolio — Builder",
} as const;

export type IconKey = keyof typeof ICON_REGISTRY;

export interface CustomIconRow {
  id: string;
  icon_key: string;
  label: string;
  image_url: string;
}

export function useCustomIcons() {
  return useQuery({
    queryKey: ["custom_icons"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_icons")
        .select("id, icon_key, label, image_url");
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const row of data ?? []) map[row.icon_key] = row.image_url;
      return { rows: (data ?? []) as CustomIconRow[], map };
    },
    staleTime: 1000 * 60 * 60, // 1h — icons rarely change
  });
}

export function useCustomIconUrl(key: IconKey): string | undefined {
  const { data } = useCustomIcons();
  return data?.map[key];
}
