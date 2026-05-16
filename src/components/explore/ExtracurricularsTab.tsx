import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useExtracurricularCategories, useExtracurricularIdeas } from "@/hooks/useExtracurriculars";
import { motion } from "framer-motion";
import { Lightbulb, Clock, TrendingUp } from "lucide-react";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ExtracurricularsTab() {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const { data: categories } = useExtracurricularCategories();
  const { data: ideas } = useExtracurricularIdeas(selectedCategory || undefined);

  const getIcon = (iconName: string | null): LucideIcon => {
    if (!iconName) return Lightbulb;
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Lightbulb;
  };

  const getDifficultyStyles = (difficulty: string | null) => {
    switch (difficulty) {
      case "beginner": return "bg-green-brand/15 text-green-brand";
      case "intermediate": return "bg-yellow-brand/20 text-foreground";
      case "advanced": return "bg-coral/15 text-coral";
      default: return "bg-secondary text-secondary-foreground";
    }
  };

  const getImpactStyles = (impact: string | null) => {
    switch (impact) {
      case "high": return "bg-blue-brand/15 text-blue-brand";
      case "medium": return "bg-secondary text-secondary-foreground";
      case "low": return "bg-muted text-muted-foreground";
      default: return "bg-secondary";
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Categories */}
        <div className="space-y-2">
          <h3 className="font-semibold tracking-tight text-sm mb-3 text-foreground px-2">{t("extracurriculars.categories")}</h3>
          <div className="flex flex-nowrap overflow-x-auto scrollbar-hide gap-2 pb-2 -mx-1 px-1 lg:flex-col lg:flex-wrap lg:overflow-visible lg:pb-0 lg:mx-0 lg:px-0">
            {categories?.map((cat) => {
              const Icon = getIcon(cat.icon);
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    "inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-medium tracking-tight shrink-0 transition-all duration-200",
                    isSelected
                      ? "bg-foreground text-background"
                      : "bg-card border border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ideas grid */}
        <div className="lg:col-span-3">
          {selectedCategory ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ideas?.map((idea, i) => (
                <motion.div
                  key={idea.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.04, 0.3), duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4 }}
                  className="group"
                >
                  <div className="relative h-full rounded-3xl bg-card border border-border/50 overflow-hidden transition-all duration-300 hover:border-border hover:shadow-[0_8px_30px_-8px_hsl(var(--foreground)/0.12)]">
                    <div className="p-5 sm:p-6 flex flex-col h-full">
                      <h4 className="text-base font-semibold tracking-tight text-foreground mb-2 line-clamp-2">{idea.name}</h4>
                      {idea.description && (
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 mb-4">{idea.description}</p>
                      )}

                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {idea.difficulty && (
                          <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", getDifficultyStyles(idea.difficulty))}>
                            {t(`extracurriculars.${idea.difficulty}`)}
                          </span>
                        )}
                        {idea.impact_level && (
                          <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full", getImpactStyles(idea.impact_level))}>
                            <TrendingUp className="h-3 w-3" strokeWidth={2.4} />
                            {t(`extracurriculars.${idea.impact_level}`)} ta'sir
                          </span>
                        )}
                      </div>

                      {idea.time_commitment && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
                          <Clock className="h-3 w-3" strokeWidth={2.2} />
                          {idea.time_commitment}
                        </div>
                      )}

                      {idea.resources && idea.resources.length > 0 && (
                        <div className="text-xs text-muted-foreground line-clamp-2">
                          <span className="font-semibold text-foreground">{t("extracurriculars.resources")}: </span>
                          {idea.resources.join(", ")}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 rounded-3xl bg-card/40 border border-border/50">
              <div className="w-20 h-20 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-5">
                <Lightbulb className="h-10 w-10 text-muted-foreground/60" strokeWidth={1.8} />
              </div>
              <p className="font-semibold tracking-tight text-lg mb-1.5 text-foreground">Kategoriyani tanlang</p>
              <p className="text-muted-foreground text-sm">{t("extracurriculars.selectCategory")}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
