import { useBadges, useUserBadges } from "@/hooks/useBadges";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Trophy, Lock } from "lucide-react";

const categoryColors: Record<string, string> = {
  profile: "from-blue-brand/20 to-blue-brand/5 border-blue-brand/40",
  learning: "from-green-brand/20 to-green-brand/5 border-green-brand/40",
  achievement: "from-coral/20 to-coral/5 border-coral/40",
};

const categoryRingColors: Record<string, string> = {
  profile: "ring-blue-brand/60",
  learning: "ring-green-brand/60",
  achievement: "ring-coral/60",
};

const earnedGlow: Record<string, string> = {
  profile: "shadow-[0_0_18px_hsl(var(--blue)/0.35)]",
  learning: "shadow-[0_0_18px_hsl(var(--green)/0.35)]",
  achievement: "shadow-[0_0_18px_hsl(var(--coral)/0.35)]",
};

const categoryLabels: Record<string, string> = {
  profile: "Profile",
  learning: "Learning",
  achievement: "Achievement",
};

export function AchievementsBoard() {
  const { user } = useAuth();
  const { data: allBadges, isLoading: loadingBadges } = useBadges();
  const { data: userBadges, isLoading: loadingUserBadges } = useUserBadges(user?.id);

  const isLoading = loadingBadges || loadingUserBadges;

  if (isLoading) {
    return (
      <Card className="border-2 border-foreground">
        <div className="h-2 bg-yellow-brand" />
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
            <div className="w-8 h-8 bg-yellow-brand border-2 border-foreground flex items-center justify-center">
              <Trophy className="w-4 h-4 text-foreground" />
            </div>
            Achievements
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

  const earnedBadgeIds = new Set(userBadges?.map((ub) => ub.badge_id) || []);
  const earnedCount = earnedBadgeIds.size;
  const totalCount = allBadges?.length || 0;

  // Group badges by category
  const grouped = (allBadges || []).reduce<Record<string, typeof allBadges>>((acc, badge) => {
    const cat = badge.category || "other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat]!.push(badge);
    return acc;
  }, {});

  const categoryOrder = ["profile", "learning", "achievement"];

  return (
    <Card className="border-2 border-foreground hover:shadow-brutal transition-all duration-300">
      <div className="h-2 bg-yellow-brand" />
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
            <div className="w-8 h-8 bg-yellow-brand border-2 border-foreground flex items-center justify-center">
              <Trophy className="w-4 h-4 text-foreground" />
            </div>
            Achievements
          </CardTitle>
          <span className="text-xs font-black uppercase tracking-wide text-muted-foreground">
            {earnedCount}/{totalCount}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {categoryOrder.map((cat) => {
          const badges = grouped[cat];
          if (!badges || badges.length === 0) return null;

          return (
            <div key={cat}>
              <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-3">
                {categoryLabels[cat] || cat}
              </h4>
              <div className="flex flex-wrap gap-3">
                {badges.map((badge, i) => {
                  const earned = earnedBadgeIds.has(badge.id);
                  return (
                    <Tooltip key={badge.id}>
                      <TooltipTrigger asChild>
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.04, duration: 0.3 }}
                          className={cn(
                            "relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center cursor-pointer",
                            "border-2 bg-gradient-to-br transition-all duration-300",
                            earned
                              ? cn(
                                  categoryColors[cat] || "from-muted to-muted/50 border-border",
                                  "ring-2",
                                  categoryRingColors[cat] || "ring-border",
                                  earnedGlow[cat] || "",
                                  "hover:scale-110"
                                )
                              : "from-muted/60 to-muted/30 border-border/50 opacity-40 grayscale hover:opacity-60 hover:grayscale-[50%]"
                          )}
                        >
                          <span className="text-2xl sm:text-3xl select-none" role="img">
                            {badge.icon.length <= 2 ? badge.icon : "🏅"}
                          </span>
                          {!earned && (
                            <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-muted border border-border flex items-center justify-center">
                              <Lock className="w-2.5 h-2.5 text-muted-foreground" />
                            </div>
                          )}
                        </motion.div>
                      </TooltipTrigger>
                      <TooltipContent
                        side="top"
                        className="max-w-[200px] text-center border-2 border-foreground bg-card"
                      >
                        <p className="font-black text-sm">{badge.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {earned ? "✅ Earned!" : badge.description || "Keep going to unlock!"}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
