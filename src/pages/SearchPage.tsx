import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities } from "@/hooks/useUniversities";
import { useScholarships } from "@/hooks/useScholarships";

import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Building2, Award, BookOpen, ArrowRight, PlayCircle, Timer, FileText, Sparkles } from "lucide-react";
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

const TYPE_TONE: Record<ResultType, { bg: string; ring: string; icon: string; chip: string }> = {
  university: { bg: "bg-sky-500/10", ring: "ring-sky-500/20", icon: "text-sky-500", chip: "bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-sky-500/20" },
  scholarship: { bg: "bg-amber-500/10", ring: "ring-amber-500/20", icon: "text-amber-500", chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20" },
  course: { bg: "bg-violet-500/10", ring: "ring-violet-500/20", icon: "text-violet-500", chip: "bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20" },
  studyhub: { bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", icon: "text-emerald-500", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20" },
};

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
        results.push({ id: u.id, type: "university", title: u.name, subtitle: `${u.city}, ${u.country}`, link: "/explore/universities" });
      }
    });
    scholarships?.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.provider.toLowerCase().includes(q)) {
        results.push({ id: s.id, type: "scholarship", title: s.name, subtitle: s.provider, link: "/explore/scholarships" });
      }
    });
    return results.slice(0, 20);
  };

  const results = getResults();

  const getIcon = (type: ResultType) => {
    switch (type) {
      case "university": return Building2;
      case "scholarship": return Award;
      case "course": return BookOpen;
      case "studyhub": return PlayCircle;
    }
  };

  const getTypeLabel = (type: ResultType) => t(`search.typeLabels.${type}`);

  const suggestions = [
    { to: "/explore/universities", icon: Building2, label: t("search.browseUniversities"), tone: TYPE_TONE.university },
    { to: "/explore/scholarships", icon: Award, label: t("search.findScholarships"), tone: TYPE_TONE.scholarship },
    { to: "/learning/productivity", icon: Timer, label: "Mahsuldorlik", tone: TYPE_TONE.course },
    { to: "/portfolio", icon: FileText, label: "Portfolio Builder", tone: TYPE_TONE.studyhub },
  ];

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Ambient background glows */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[680px] rounded-full bg-gradient-to-br from-primary/20 via-sky-500/10 to-transparent blur-3xl" />
          <div className="absolute top-40 -right-32 h-[320px] w-[320px] rounded-full bg-gradient-to-br from-violet-500/15 to-transparent blur-3xl" />
        </div>

        <div className="relative mx-auto w-full max-w-3xl px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 text-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3 py-1 mb-4">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Global qidiruv</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-2">
              {t("search.title")}
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              {t("search.subtitle")}
            </p>
          </motion.div>

          {/* Search Pill */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="relative mb-10"
          >
            <div className="relative rounded-3xl bg-card/70 backdrop-blur-2xl border border-border/60 shadow-xl shadow-primary/5 ring-1 ring-inset ring-white/5">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("search.placeholder")}
                className="pl-14 pr-5 h-14 text-base bg-transparent border-0 rounded-3xl focus-visible:ring-0 focus-visible:ring-offset-0"
                autoFocus
              />
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            {query.trim() ? (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {results.length > 0 ? (
                  <>
                    <p className="text-xs font-medium text-muted-foreground mb-4 uppercase tracking-wider">
                      {results.length} {t("search.resultsFound")}
                    </p>
                    {results.map((result, i) => {
                      const Icon = getIcon(result.type);
                      const tone = TYPE_TONE[result.type];
                      return (
                        <motion.div
                          key={`${result.type}-${result.id}`}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.025 }}
                        >
                          <Link to={result.link} className="block group">
                            <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-primary/40 hover:bg-card/80 transition-all p-4 flex items-center gap-4">
                              <div className={cn("h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ring-1 ring-inset", tone.bg, tone.ring)}>
                                <Icon className={cn("h-5 w-5", tone.icon)} strokeWidth={2.2} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{result.title}</p>
                                <p className="text-sm text-muted-foreground truncate">{result.subtitle}</p>
                              </div>
                              <span className={cn("hidden sm:inline-flex text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full ring-1 ring-inset", tone.chip)}>
                                {getTypeLabel(result.type)}
                              </span>
                              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                            </div>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </>
                ) : (
                  <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 text-center py-16 px-6">
                    <div className="h-14 w-14 mx-auto mb-4 rounded-2xl bg-muted/60 flex items-center justify-center">
                      <Search className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground">"<span className="text-foreground font-medium">{query}</span>" {t("search.noResultsFor")}</p>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="suggestions"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                  Tezkor havolalar
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {suggestions.map((s, i) => (
                    <motion.div
                      key={s.to}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <Link to={s.to} className="group block">
                        <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-primary/40 hover:bg-card/80 transition-all p-4 flex items-center gap-3">
                          <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center ring-1 ring-inset", s.tone.bg, s.tone.ring)}>
                            <s.icon className={cn("h-4.5 w-4.5", s.tone.icon)} strokeWidth={2.2} />
                          </div>
                          <span className="flex-1 font-medium">{s.label}</span>
                          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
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
