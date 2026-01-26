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

function MateCard({ mate, t, canSeeContacts }: { mate: any; t: (key: string) => string; canSeeContacts: boolean }) {
  const { data: badges } = useUserBadges(mate.user_id);

  const getIcon = (iconName: string): LucideIcon => {
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Award;
  };

  const hasFounderBadge = badges?.some((ub) => ub.badge.name === "Founder");
  const hasVerifiedBadge = badges?.some((ub) => ub.badge.name === "Verified");

  return (
    <Card className="transition-all duration-300 hover:border-primary/50">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-semibold text-base sm:text-lg truncate">
                  {mate.full_name || "Anonymous"}
                </h3>
                {hasVerifiedBadge && (
                  <BadgeCheck className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 fill-blue-500/20 shrink-0" />
                )}
                {hasFounderBadge && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-500/50 text-amber-600 dark:text-amber-400 shrink-0">
                    <Crown className="h-3 w-3 mr-0.5" />
                    Founder
                  </Badge>
                )}
              </div>
              {mate.country && (
                <div className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground mt-0.5">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{mate.country}</span>
                </div>
              )}
            </div>
          </div>
          {mate.telegram_username && canSeeContacts ? (
            <Button variant="outline" size="sm" asChild className="shrink-0 h-8 text-xs sm:text-sm">
              <a 
                href={`https://t.me/${mate.telegram_username.replace("@", "")}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="gap-1"
              >
                <Send className="h-3 w-3" />
                <span className="hidden xs:inline">{t("mates.message")}</span>
              </a>
            </Button>
          ) : !canSeeContacts ? (
            <Button variant="outline" size="sm" asChild className="shrink-0 h-8 text-xs sm:text-sm gap-1">
              <a href="/pricing">
                <Lock className="h-3 w-3" />
                <span className="hidden xs:inline">Premium</span>
              </a>
            </Button>
          ) : null}
        </div>

        {mate.field_of_study && (
          <div className="flex items-center gap-2 mb-2">
            <GraduationCap className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="text-xs sm:text-sm truncate">{mate.field_of_study}</span>
          </div>
        )}

        {mate.target_countries && mate.target_countries.length > 0 && (
          <div className="flex items-start gap-2 mb-2">
            <Target className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
            <div className="flex flex-wrap gap-1">
              {mate.target_countries.slice(0, 3).map((country: string) => (
                <Badge key={country} variant="secondary" className="text-[10px] px-1.5 py-0">
                  {country}
                </Badge>
              ))}
              {mate.target_countries.length > 3 && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  +{mate.target_countries.length - 3}
                </Badge>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-3 text-xs sm:text-sm text-muted-foreground mb-2">
          {mate.sat_score && <span>SAT: {mate.sat_score}</span>}
          {mate.ielts_score && <span>IELTS: {mate.ielts_score}</span>}
        </div>

        {badges && badges.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t">
            {badges.filter(ub => ub.badge.name !== "Founder" && ub.badge.name !== "Verified").slice(0, 3).map((ub) => {
              const Icon = getIcon(ub.badge.icon);
              return (
                <Badge key={ub.id} variant="outline" className="gap-1 text-[10px] px-1.5 py-0">
                  <Icon className="h-2.5 w-2.5" />
                  {ub.badge.name}
                </Badge>
              );
            })}
            {badges.filter(ub => ub.badge.name !== "Founder" && ub.badge.name !== "Verified").length > 3 && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                +{badges.filter(ub => ub.badge.name !== "Founder" && ub.badge.name !== "Verified").length - 3}
              </Badge>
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
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="flex flex-col gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
              <span>{t("mates.title")}</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              {t("mates.subtitle")}
            </p>
          </div>
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("mates.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11"
            />
          </div>
        </div>

        {!profile?.is_visible_in_mates && (
          <Card className="mb-4 border-primary/50 bg-primary/5">
            <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm">{t("mates.notVisible")}</span>
              </div>
              <Button variant="default" size="sm" asChild className="w-full sm:w-auto">
                <a href="/profile">{t("mates.goToProfile")}</a>
              </Button>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="h-40 animate-pulse bg-muted" />
            ))}
          </div>
        ) : filteredMates && filteredMates.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {filteredMates.map((mate, i) => (
              <motion.div
                key={mate.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
              >
                <MateCard mate={mate} t={t} canSeeContacts={canSeeContacts} />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm sm:text-base">{t("mates.noMates")}</p>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
