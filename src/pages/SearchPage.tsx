import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities } from "@/hooks/useUniversities";
import { useScholarships } from "@/hooks/useScholarships";

import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Building2,
  Award,
  BookOpen,
  ArrowRight,
  PlayCircle,
  Timer,
  FileText,
  FileEdit,
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

type ResultType = "university" | "scholarship" | "course" | "studyhub";

interface SearchResult {
  id: string;
  type: ResultType;
  title: string;
  subtitle: string;
  link: string;
}

export default function SearchPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");

  const { data: universities } = useUniversities();
  const { data: scholarships } = useScholarships();

  const getResults = (): SearchResult[] => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const results: SearchResult[] = [];
    universities?.forEach((u) => {
      if (u.name.toLowerCase().includes(q) || u.city?.toLowerCase().includes(q)) {
        results.push({
          id: u.id,
          type: "university",
          title: u.name,
          subtitle: `${u.city}, ${u.country}`,
          link: "/explore/universities",
        });
      }
    });
    scholarships?.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.provider.toLowerCase().includes(q)) {
        results.push({
          id: s.id,
          type: "scholarship",
          title: s.name,
          subtitle: s.provider,
          link: "/explore/scholarships",
        });
      }
    });
    return results.slice(0, 20);
  };

  const results = getResults();

  const getIcon = (type: ResultType) => {
    switch (type) {
      case "university":
        return Building2;
      case "scholarship":
        return Award;
      case "course":
        return BookOpen;
      case "studyhub":
        return PlayCircle;
    }
  };

  const getTypeLabel = (type: ResultType) => t(`search.typeLabels.${type}`);

  const suggestions = [
    { to: "/explore/universities", icon: Building2, label: "Universitetlar" },
    { to: "/explore/scholarships", icon: Award, label: "Stipendiyalar" },
    { to: "/learning/courses", icon: FileEdit, label: "Kurslar" },
    { to: "/learning/productivity", icon: Timer, label: "Mahsuldorlik" },
    { to: "/portfolio", icon: FileText, label: "Portfolio" },
  ];

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)]">
        <div className="relative mx-auto w-full max-w-3xl px-4 sm:px-6 pt-12 sm:pt-16 pb-16">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.04em] mb-1">
              Qidirish
            </h1>
            <p className="text-muted-foreground text-sm">
              Universitetlar, stipendiyalar va boshqa resurslarni toping
            </p>
          </motion.div>

          {/* Search input — minimal hairline */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="relative mb-8"
          >
            <div className="relative rounded-2xl bg-card border border-border shadow-xs hover:shadow-md transition-shadow">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("search.placeholder", "Qidirish...")}
                className="pl-11 pr-4 h-12 text-sm bg-transparent border-0 rounded-2xl focus-visible:ring-0 focus-visible:ring-offset-0"
                autoFocus
              />
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            {query.trim() ? (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                {results.length > 0 ? (
                  <>
                    <p className="text-[11px] font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                      {results.length} {t("search.resultsFound", "natija")}
                    </p>
                    {results.map((result, i) => {
                      const Icon = getIcon(result.type);
                      return (
                        <motion.div
                          key={`${result.type}-${result.id}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.02 }}
                        >
                          <Link to={result.link} className="block group">
                            <div
                              className={cn(
                                "rounded-2xl bg-card border border-border",
                                "shadow-xs hover:shadow-md hover:-translate-y-px transition-all duration-200",
                                "p-4 flex items-center gap-4"
                              )}
                            >
                              <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                                <Icon
                                  className="h-4.5 w-4.5 text-muted-foreground group-hover:text-foreground transition-colors"
                                  strokeWidth={2}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {result.title}
                                </p>
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {result.subtitle}
                                </p>
                              </div>
                              <span className="hidden sm:inline-flex text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                {getTypeLabel(result.type)}
                              </span>
                              <ArrowRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                            </div>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </>
                ) : (
                  <div className="rounded-2xl bg-card border border-border text-center py-16 px-6 shadow-xs">
                    <div className="h-12 w-12 mx-auto mb-3 rounded-xl bg-secondary flex items-center justify-center">
                      <Search className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      "<span className="text-foreground font-medium">{query}</span>"
                      bo'yicha natija topilmadi
                    </p>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="suggestions"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                <p className="text-[11px] font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                  Tezkor havolalar
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {suggestions.map((s, i) => (
                    <motion.div
                      key={s.to}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <Link to={s.to} className="group block">
                        <div
                          className={cn(
                            "rounded-2xl bg-card border border-border",
                            "shadow-xs hover:shadow-md hover:-translate-y-px transition-all duration-200",
                            "p-4 flex items-center gap-3"
                          )}
                        >
                          <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center">
                            <s.icon
                              className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors"
                              strokeWidth={2}
                            />
                          </div>
                          <span className="flex-1 text-sm font-medium">{s.label}</span>
                          <ArrowRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </SidebarLayout>
  );
}
