import { useTranslation } from "react-i18next";
import { useBadges, useUserBadges, type Badge } from "@/hooks/useBadges";
import { useAuth } from "@/lib/auth";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Trophy } from "lucide-react";

const categoryTone: Record<string, { ring: string; bg: string; text: string; glow: string }> = {
  profile: {
    ring: "ring-sky-500/25",
    bg: "bg-gradient-to-br from-sky-500/20 to-sky-500/5",
    text: "text-sky-500",
    glow: "shadow-[0_0_24px_-4px_hsl(var(--primary)/0.35)]",
  },
  learning: {
    ring: "ring-emerald-500/25",
    bg: "bg-gradient-to-br from-emerald-500/20 to-emerald-500/5",
    text: "text-emerald-500",
    glow: "shadow-[0_0_24px_-4px_hsl(160_84%_45%/0.35)]",
  },
  achievement: {
    ring: "ring-rose-400/25",
    bg: "bg-gradient-to-br from-rose-400/20 to-rose-400/5",
    text: "text-rose-500",
    glow: "shadow-[0_0_24px_-4px_hsl(350_85%_60%/0.35)]",
  },
};

const fallbackTone = {
  ring: "ring-border/50",
  bg: "bg-muted/40",
  text: "text-muted-foreground",
  glow: "",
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

  const Shell = ({ children }: { children: React.ReactNode }) => (
    <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_10px_40px_-20px_hsl(var(--foreground)/0.12)] overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: "radial-gradient(ellipse 70% 60% at 100% 0%, hsl(var(--primary) / 0.10), transparent 70%)" }}
      />
      <div className="relative p-6 sm:p-7">{children}</div>
    </div>
  );

  if (isLoading) {
    return (
      <Shell>
        <div className="flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 ring-1 ring-inset ring-amber-500/20 flex items-center justify-center">
            <Trophy className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">{t("achievements.title")}</h3>
            <p className="text-xs text-muted-foreground">Yutuqlaringiz</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-muted/60 animate-pulse" />
          ))}
        </div>
      </Shell>
    );
  }

  const earnedBadges = (userBadges || [])
    .map((ub) => {
      const badge = allBadges?.find((b) => b.id === ub.badge_id);
      return badge ? { ...badge, earned_at: ub.earned_at } : null;
    })
    .filter(Boolean) as (Badge & { earned_at: string })[];

  const earnedCount = earnedBadges.length;
  const totalCount = allBadges?.length || 0;

  const grouped = earnedBadges.reduce<Record<string, typeof earnedBadges>>((acc, badge) => {
    const cat = badge.category || "other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat]!.push(badge);
    return acc;
  }, {});

  const categoryOrder = ["profile", "learning", "achievement"];

  return (
    <Shell>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 ring-1 ring-inset ring-amber-500/20 flex items-center justify-center">
            <Trophy className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">{t("achievements.title")}</h3>
            <p className="text-xs text-muted-foreground">Sizga qulflanmagan yutuqlar</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold tracking-tight text-foreground">{earnedCount}</div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            / {totalCount} yutuq
          </div>
        </div>
      </div>

      {earnedCount === 0 ? (
        <div className="text-center py-10 rounded-2xl bg-muted/30 ring-1 ring-inset ring-border/40">
          <span className="text-5xl mb-4 block">🎁</span>
          <p className="text-sm font-medium text-foreground">
            {t("achievements.noProgress", "Yutuqlaringiz sizni kutmoqda!")}
          </p>
          <p className="text-xs text-muted-foreground mt-1.5 max-w-xs mx-auto">
            {t("achievements.loading", "Platformani o'rganishda davom eting va sirli nishonlarni oching")}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {categoryOrder.map((cat) => {
            const badges = grouped[cat];
            if (!badges || badges.length === 0) return null;
            const tone = categoryTone[cat] || fallbackTone;

            return (
              <div key={cat}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {categoryLabels[cat] || cat}
                  </span>
                  <span className={cn("text-[11px] font-semibold", tone.text)}>
                    {badges.length}
                  </span>
                  <div className="flex-1 h-px bg-gradient-to-r from-border/60 to-transparent" />
                </div>
                <div className="flex flex-wrap gap-3">
                  {badges.map((badge, i) => (
                    <Tooltip key={badge.id}>
                      <TooltipTrigger asChild>
                        <motion.div
                          initial={{ opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          whileHover={{ scale: 1.08, y: -2 }}
                          className={cn(
                            "relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center cursor-pointer",
                            "ring-1 ring-inset transition-shadow duration-300",
                            tone.bg,
                            tone.ring,
                            tone.glow
                          )}
                        >
                          {badge.icon.startsWith("http") ? (
                            <img
                              src={badge.icon}
                              alt={badge.name}
                              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-2xl sm:text-3xl select-none" role="img">
                              {badge.icon.length <= 2 ? badge.icon : "🏅"}
                            </span>
                          )}
                        </motion.div>
                      </TooltipTrigger>
                      <TooltipContent
                        side="top"
                        className="max-w-[220px] text-center rounded-xl border-border/60 bg-card/95 backdrop-blur-xl shadow-lg"
                      >
                        <p className="font-semibold text-sm">{badge.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          ✅ {badge.description || "Olindi!"}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              </div>
            );
          })}

          {totalCount - earnedCount > 0 && (
            <div className="pt-4 border-t border-border/40">
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <span className="text-base opacity-60">🔒</span>
                <span>
                  Yana <span className="font-semibold text-foreground/80">{totalCount - earnedCount}</span> sirli yutuq sizni kutmoqda
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </Shell>
  );
}
