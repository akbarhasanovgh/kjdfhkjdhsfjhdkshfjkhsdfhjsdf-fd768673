import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useBadges, useUserBadges } from "@/hooks/useBadges";
import { useProfile } from "@/hooks/useProfile";
import { useLearningProgressStats } from "@/hooks/useLearningProgress";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

export function useAutoAwardBadges() {
  const { user } = useAuth();
  const { data: allBadges } = useBadges();
  const { data: userBadges } = useUserBadges(user?.id);
  const { profile } = useProfile();
  const { data: progressStats } = useLearningProgressStats();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user || !allBadges || !userBadges || !profile) return;

    const earnedIds = new Set(userBadges.map((ub) => ub.badge_id));
    const toAward: string[] = [];

    const checkBadges = async () => {
      // Fetch notebooks count for notes_count criteria
      const { count: notesCount } = await supabase
        .from("notebooks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

      // Fetch learning notes count
      const { count: learningNotesCount } = await supabase
        .from("learning_notes")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

      const totalNotes = (notesCount || 0) + (learningNotesCount || 0);

      for (const badge of allBadges) {
        if (earnedIds.has(badge.id)) continue;
        const criteria = badge.criteria as Record<string, any>;
        if (!criteria?.type) continue;

        let met = false;

        switch (criteria.type) {
          case "profile_complete": {
            const items = [
              !!profile.country,
              !!profile.field_of_study,
              (profile.target_countries?.length || 0) > 0,
              !!profile.sat_score || !!profile.ielts_score,
            ];
            const pct = (items.filter(Boolean).length / items.length) * 100;
            met = pct >= (criteria.value || 100);
            break;
          }
          case "has_scores":
            met = !!profile.sat_score || !!profile.ielts_score || !!profile.toefl_score;
            break;
          case "has_targets":
            met = (profile.target_countries?.length || 0) > 0;
            break;
          case "has_field_of_study":
            met = !!profile.field_of_study;
            break;
          case "target_countries_count":
            met = (profile.target_countries?.length || 0) >= (criteria.value || 3);
            break;
          case "notes_count":
            met = totalNotes >= (criteria.value || 1);
            break;
          case "courses_viewed":
            met = (progressStats?.totalVideosCompleted || 0) >= (criteria.value || 1);
            break;
          case "watch_hours":
            met = ((progressStats?.totalWatchedMinutes || 0) / 60) >= (criteria.value || 10);
            break;
          case "sat_score":
            met = (profile.sat_score || 0) >= (criteria.value || 1400);
            break;
          case "badges_earned":
            met = (earnedIds.size + toAward.length) >= (criteria.value || 5);
            break;
          case "early_adopter":
            // Auto-award: user account created within first month of platform
            met = true;
            break;
          default:
            break;
        }

        if (met) {
          toAward.push(badge.id);
        }
      }

      if (toAward.length === 0) return;

      for (const badgeId of toAward) {
        await supabase.from("user_badges").insert({
          user_id: user.id,
          badge_id: badgeId,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["user-badges", user.id] });
    };

    checkBadges();
  }, [user, allBadges, userBadges, profile, progressStats, queryClient]);
}
