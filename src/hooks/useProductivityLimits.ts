// useProductivityLimits — derives per-tier task/habit limits client-side so we
// can show usage indicators ("3/5 bugun"), gate the Add buttons, and surface
// upgrade nudges. The server enforces the same limits via triggers — this
// hook is just for UX. Numbers MUST stay in sync with the SQL function
// `public.get_productivity_limits` (see migration).
import { useMemo } from "react";
import { useSubscription } from "@/hooks/useSubscription";
import { useIsAdmin } from "@/hooks/useAdmin";

export interface ProductivityLimits {
  maxTasksPerDay: number;
  maxHabits: number;
  tier: "free" | "premium" | "elite";
  isAdmin: boolean;
}

export function useProductivityLimits(): ProductivityLimits {
  const { tier } = useSubscription();
  const { data: isAdmin = false } = useIsAdmin();

  return useMemo(() => {
    if (isAdmin) {
      return { maxTasksPerDay: 100, maxHabits: 50, tier, isAdmin: true };
    }
    switch (tier) {
      case "elite":
        return { maxTasksPerDay: 100, maxHabits: 30, tier, isAdmin: false };
      case "premium":
        return { maxTasksPerDay: 20, maxHabits: 10, tier, isAdmin: false };
      case "free":
      default:
        return { maxTasksPerDay: 5, maxHabits: 3, tier: "free", isAdmin: false };
    }
  }, [tier, isAdmin]);
}
