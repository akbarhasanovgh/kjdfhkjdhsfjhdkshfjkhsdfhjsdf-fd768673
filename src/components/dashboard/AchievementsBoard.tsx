import { useTranslation } from "react-i18next";
import { useBadges, useUserBadges, type Badge } from "@/hooks/useBadges";
import { useAuth } from "@/lib/auth";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Trophy, Lock, Star } from "lucide-react";

const categoryAccent: Record<string, string> = {
  profile: "hsl(215, 100%, 50%)",
  learning: "hsl(var(--success))",
  achievement: "hsl(var(--accent))",
};

export function AchievementsBoard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const categoryLabels: Record<string, string> = {
    profile: t("achievements.categories.profile"),
    learning: t("achievements.categories.learning"),
    achievement: t("achievements.categories.achievement"),
  };
  const { data: allBadges, isLoading: loadingBadges } = useBadges();
  const { data: userBadges, isLoading: loadingUserBadges } = useUserBadges(user?.id);

  const isLoading = loadingBadges || loadingUserBadges;

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/50 bg-card p-6">
        <div className="flex items-center gap-3 mb-5">
          <Trophy className="w-5 h-5 text-[hsl(45,100%,55%)]" />
          <h3 className="text-base font-bold text-foreground">{t("achievements.title")}</h3>
        </div>
        <div className="flex gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="w-14 h-14 rounded-2xl bg-muted/40 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const earnedBadges = (userBadges || []).map((ub) => {
    const badge = allBadges?.find((b) => b.id === ub.badge_id);
    return badge ? { ...badge, earned_at: ub.earned_at } : null;
  }).filter(Boolean) as (Badge & { earned_at: string })[];

  const earnedCount = earnedBadges.length;
  const totalCount = allBadges?.length || 0;
  const hiddenCount = totalCount - earnedCount;

  const grouped = earnedBadges.reduce<Record<string, typeof earnedBadges>>((acc, badge) => {
    const cat = badge.category || "other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat]!.push(badge);
    return acc;
  }, {});

  const categoryOrder = ["profile", "learning", "achievement"];

  return (
    <div className="rounded-2xl border border-border/50 bg-card p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[hsl(45,100%,55%)]/15 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-[hsl(45,100%,55%)]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">{t("achievements.title")}</h3>
            <p className="text-xs text-muted-foreground font-medium">
              {earnedCount} olingan · {hiddenCount} yashirin
            </p>
          </div>
        </div>
      </div>

      {earnedCount === 0 ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4">
            <Star className="w-7 h-7 text-muted-foreground/50" />
          </div>
          <p className="text-sm font-bold text-foreground mb-1">{t("achievements.noProgress", "Yutuqlaringiz kutmoqda!")}</p>
          <p className="text-xs text-muted-foreground">{t("achievements.loading", "Platformani o'rganing va badge'lar oching")}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {categoryOrder.map((cat) => {
            const badges = grouped[cat];
            if (!badges || badges.length === 0) return null;
            const accent = categoryAccent[cat] || "hsl(var(--muted-foreground))";

            return (
              <div key={cat}>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  {categoryLabels[cat] || cat}
                </h4>
                <div className="flex flex-wrap gap-3">
                  {badges.map((badge, i) => (
                    <Tooltip key={badge.id}>
                      <TooltipTrigger asChild>
                        <motion.div
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.04, duration: 0.3 }}
                          className="relative group cursor-pointer"
                        >
                          <div
                            className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border border-border/40 bg-card shadow-sm hover:shadow-md transition-all hover:scale-105"
                            style={{ borderBottomColor: accent, borderBottomWidth: 3 }}
                          >
                            {badge.icon.startsWith("http") ? (
                              <img src={badge.icon} alt={badge.name} className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover" />
                            ) : (
                              <span className="text-2xl sm:text-3xl select-none" role="img">
                                {badge.icon.length <= 2 ? badge.icon : "🏅"}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      </TooltipTrigger>
                      <TooltipContent
                        side="top"
                        className="max-w-[200px] text-center rounded-xl border border-border/50 bg-card shadow-lg"
                      >
                        <p className="font-bold text-sm">{badge.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{badge.description || "Olingan!"}</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}

                  {/* Hidden badges placeholders */}
                  {Array.from({ length: Math.min(2, hiddenCount) }).map((_, i) => (
                    <div
                      key={`hidden-${cat}-${i}`}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border border-dashed border-border/40 bg-muted/20"
                    >
                      <Lock className="w-4 h-4 text-muted-foreground/30" />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
