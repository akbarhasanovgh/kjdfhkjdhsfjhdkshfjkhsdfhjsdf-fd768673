import { useTranslation } from "react-i18next";
import { useBadges, useUserBadges, type Badge } from "@/hooks/useBadges";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Trophy, Lock } from "lucide-react";

const categoryColors: Record<string, string> = {
  profile: "from-secondary to-secondary/50 border-foreground/30",
  learning: "from-secondary to-secondary/50 border-foreground/30",
  achievement: "from-secondary to-secondary/50 border-foreground/30",
};

const categoryRingColors: Record<string, string> = {
  profile: "ring-foreground/30",
  learning: "ring-foreground/30",
  achievement: "ring-foreground/30",
};

const earnedGlow: Record<string, string> = {
  profile: "shadow-[0_0_18px_hsl(var(--foreground)/0.15)]",
  learning: "shadow-[0_0_18px_hsl(var(--foreground)/0.15)]",
  achievement: "shadow-[0_0_18px_hsl(var(--foreground)/0.15)]",
};

// categoryLabels moved into component to use t()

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
      <Card className="border-2 border-foreground">
        <div className="h-2 bg-foreground" />
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
            <div className="w-8 h-8 bg-foreground border-2 border-foreground flex items-center justify-center">
              <Trophy className="w-4 h-4 text-background" />
            </div>
            {t("achievements.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-square rounded-full bg-muted animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Only show earned badges — surprise mode!
  const earnedBadges = (userBadges || []).map((ub) => {
    const badge = allBadges?.find((b) => b.id === ub.badge_id);
    return badge ? { ...badge, earned_at: ub.earned_at } : null;
  }).filter(Boolean) as (Badge & { earned_at: string })[];

  const earnedCount = earnedBadges.length;
  const totalCount = allBadges?.length || 0;

  // Group earned badges by category
  const grouped = earnedBadges.reduce<Record<string, typeof earnedBadges>>((acc, badge) => {
    const cat = badge.category || "other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat]!.push(badge);
    return acc;
  }, {});

  const categoryOrder = ["profile", "learning", "achievement"];

  return (
    <Card className="border-2 border-foreground hover:shadow-brutal transition-all duration-300">
      <div className="h-2 bg-foreground" />
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
            <div className="w-8 h-8 bg-foreground border-2 border-foreground flex items-center justify-center">
              <Trophy className="w-4 h-4 text-background" />
            </div>
            {t("achievements.title")}
          </CardTitle>
          <span className="text-xs font-black uppercase tracking-wide text-muted-foreground">
            {earnedCount} earned · {totalCount - earnedCount} hidden
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {earnedCount === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <span className="text-4xl mb-3 block">🎁</span>
            <p className="text-sm font-bold">{t("achievements.noProgress", "Your achievements are waiting!")}</p>
            <p className="text-xs mt-1">{t("achievements.loading", "Keep exploring the platform to unlock surprise badges")}</p>
          </div>
        ) : (
          categoryOrder.map((cat) => {
            const badges = grouped[cat];
            if (!badges || badges.length === 0) return null;

            return (
              <div key={cat}>
                <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-3">
                  {categoryLabels[cat] || cat}
                </h4>
                <div className="flex flex-wrap gap-3">
                  {badges.map((badge, i) => (
                    <Tooltip key={badge.id}>
                      <TooltipTrigger asChild>
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.04, duration: 0.3 }}
                          className={cn(
                            "relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center cursor-pointer",
                            "border-2 bg-gradient-to-br transition-all duration-300 ring-2 hover:scale-110",
                            categoryColors[cat] || "from-muted to-muted/50 border-border",
                            categoryRingColors[cat] || "ring-border",
                            earnedGlow[cat] || ""
                          )}
                        >
                          {badge.icon.startsWith("http") ? (
                            <img src={badge.icon} alt={badge.name} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover" />
                          ) : (
                            <span className="text-2xl sm:text-3xl select-none" role="img">
                              {badge.icon.length <= 2 ? badge.icon : "🏅"}
                            </span>
                          )}
                        </motion.div>
                      </TooltipTrigger>
                      <TooltipContent
                        side="top"
                        className="max-w-[200px] text-center border-2 border-foreground bg-card"
                      >
                        <p className="font-black text-sm">{badge.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">✅ {badge.description || "Earned!"}</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
