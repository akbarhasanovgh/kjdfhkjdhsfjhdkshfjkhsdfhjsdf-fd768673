import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSortedMates } from "@/hooks/useMates";
import { useProfile } from "@/hooks/useProfile";
import { useUserBadges } from "@/hooks/useBadges";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { Users, MapPin, GraduationCap, Target, Send, Search, Award, Crown, BadgeCheck, Lock } from "lucide-react";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TELEGRAM_LINK = "https://t.me/akbariouz";

function MateCard({ mate, t, canSeeContacts }: { mate: any; t: (key: string) => string; canSeeContacts: boolean }) {
  const { data: badges } = useUserBadges(mate.user_id);

  const getIcon = (iconName: string): LucideIcon => {
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Award;
  };

  // Check for special badges
  const hasFounderBadge = badges?.some((ub) => ub.badge.name === "Founder");
  const hasVerifiedBadge = badges?.some((ub) => ub.badge.name === "Verified");

  return (
    <Card className={cn(
      "transition-all duration-300 relative overflow-hidden",
      hasFounderBadge ? [
        "border-2 border-amber-500/50",
        "bg-gradient-to-br from-amber-500/5 via-transparent to-orange-500/5",
        "shadow-lg shadow-amber-500/10",
        "hover:shadow-xl hover:shadow-amber-500/20",
        "hover:border-amber-500/70"
      ] : "hover:border-primary/50"
    )}>
      {/* Founder glow effect */}
      {hasFounderBadge && (
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-amber-400/20 to-orange-500/20 rounded-full blur-3xl pointer-events-none" />
      )}
      
      <CardContent className="p-5 relative">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className={cn(
                  "font-semibold text-lg",
                  hasFounderBadge && "text-amber-700 dark:text-amber-400"
                )}>
                  {mate.full_name || "Anonymous"}
                </h3>
                {hasVerifiedBadge && (
                  <BadgeCheck className="h-5 w-5 text-blue-500 fill-blue-500/20" />
                )}
                {hasFounderBadge && (
                  <Crown className="h-5 w-5 text-amber-500 animate-pulse-soft" />
                )}
              </div>
              {mate.country && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                  <MapPin className="h-3 w-3" />
                  {mate.country}
                </div>
              )}
            </div>
          </div>
          {mate.telegram_username && canSeeContacts ? (
            <Button variant="outline" size="sm" asChild>
              <a 
                href={`https://t.me/${mate.telegram_username.replace("@", "")}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="gap-1"
              >
                <Send className="h-3 w-3" />
                {t("mates.message")}
              </a>
            </Button>
          ) : mate.telegram_username && !canSeeContacts ? (
            <Button variant="outline" size="sm" asChild disabled className="gap-1 opacity-70">
              <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                <Lock className="h-3 w-3" />
                Premium
              </a>
            </Button>
          ) : null}
        </div>

        {mate.field_of_study && (
          <div className="flex items-center gap-2 mb-3">
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{mate.field_of_study}</span>
          </div>
        )}

        {mate.target_countries && mate.target_countries.length > 0 && (
          <div className="flex items-start gap-2 mb-3">
            <Target className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div className="flex flex-wrap gap-1">
              {mate.target_countries.map((country: string) => (
                <Badge key={country} variant="secondary" className="text-xs">
                  {country}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-4 text-sm text-muted-foreground mb-3">
          {mate.sat_score && <span>SAT: {mate.sat_score}</span>}
          {mate.ielts_score && <span>IELTS: {mate.ielts_score}</span>}
        </div>

        {badges && badges.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t">
            {badges.slice(0, 4).map((ub) => {
              const isFounder = ub.badge.name === "Founder";
              const isVerified = ub.badge.name === "Verified";
              const Icon = isFounder ? Crown : isVerified ? BadgeCheck : getIcon(ub.badge.icon);
              
              return (
                <Badge 
                  key={ub.id} 
                  variant={isFounder || isVerified ? "default" : "outline"} 
                  className={cn(
                    "gap-1.5 text-xs transition-all duration-200",
                    isFounder && [
                      "bg-gradient-to-r from-amber-500 to-orange-500",
                      "text-white font-semibold",
                      "border-0 shadow-md shadow-amber-500/30",
                      "hover:shadow-lg hover:shadow-amber-500/40",
                      "hover:scale-105"
                    ],
                    isVerified && [
                      "bg-gradient-to-r from-blue-500 to-cyan-500",
                      "text-white font-medium",
                      "border-0 shadow-md shadow-blue-500/30",
                      "hover:shadow-lg hover:shadow-blue-500/40",
                      "hover:scale-105"
                    ]
                  )}
                >
                  <Icon className={cn(
                    "h-3 w-3",
                    isFounder && "animate-pulse-soft",
                    isVerified && "fill-white/20"
                  )} />
                  {ub.badge.name}
                </Badge>
              );
            })}
            {badges.length > 4 && (
              <Badge variant="outline" className="text-xs">+{badges.length - 4}</Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function MatesPage() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const { profile } = useProfile();
  const { canSeeContacts } = useSubscription();
  const { data: mates, isLoading } = useSortedMates({
    field_of_study: profile?.field_of_study,
    target_countries: profile?.target_countries,
  });

  const filteredMates = mates?.filter((mate) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      mate.full_name?.toLowerCase().includes(query) ||
      mate.country?.toLowerCase().includes(query) ||
      mate.field_of_study?.toLowerCase().includes(query) ||
      mate.target_countries?.some((c) => c.toLowerCase().includes(query))
    );
  });

  return (
    <SidebarLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Users className="h-8 w-8" />
              {t("mates.title")}
            </h1>
            <p className="text-muted-foreground mt-1">
              {t("mates.subtitle")}
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("mates.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {!profile?.is_visible_in_mates && (
          <Card className="mb-6 border-primary/50 bg-primary/5">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-primary" />
                <span className="text-sm">
                  {t("mates.notVisible")}
                </span>
              </div>
              <Button variant="default" size="sm" asChild>
                <a href="/profile">{t("mates.goToProfile")}</a>
              </Button>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="h-48 animate-pulse bg-muted" />
            ))}
          </div>
        ) : filteredMates && filteredMates.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMates.map((mate, i) => (
              <motion.div
                key={mate.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <MateCard mate={mate} t={t} canSeeContacts={canSeeContacts} />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t("mates.noMates")}</p>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
