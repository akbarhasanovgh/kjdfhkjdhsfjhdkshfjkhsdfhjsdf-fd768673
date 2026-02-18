import { useState, useMemo, useCallback, memo, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useNavigate, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities, University } from "@/hooks/useUniversities";
import { useSubscription } from "@/hooks/useSubscription";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, MapPin, Crown, Sparkles, ArrowRight } from "lucide-react";
import { LogoLoader } from "@/components/LoadingSpinner";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

// ============================================
// University Card — Clean, content-first
// ============================================
const UniversityCard = memo(function UniversityCard({
  uni,
  index,
  isPremium,
  onGetRoadmap,
  t
}: {
  uni: University;
  index: number;
  isPremium: boolean;
  onGetRoadmap: (name: string) => void;
  t: (key: string) => string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.15), duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="group"
    >
      <div className={cn(
        "h-full rounded-2xl bg-card p-6 sm:p-7",
        "border border-border/60",
        "hover:shadow-lg hover:border-border transition-all duration-500 ease-out"
      )}>
        {/* Top row: Name + Ranking */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-base sm:text-lg font-semibold tracking-tight leading-snug line-clamp-2 mb-1.5">
              {uni.name}
            </h3>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
              <span className="truncate">{uni.city}, {uni.country}</span>
            </div>
          </div>
          {uni.ranking && (
            <span className="text-2xl sm:text-3xl font-black text-foreground/10 tabular-nums leading-none">
              {uni.ranking}
            </span>
          )}
        </div>

        {/* Fields */}
        {uni.popular_fields && uni.popular_fields.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {uni.popular_fields.slice(0, 3).map((f) => (
              <span
                key={f}
                className="text-xs px-2.5 py-1 rounded-full bg-secondary text-muted-foreground"
              >
                {f}
              </span>
            ))}
          </div>
        )}

        {/* Stats — minimal */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-6">
          {uni.sat_min && (
            <div>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">SAT</p>
              <p className="text-lg font-semibold tabular-nums">{uni.sat_min}+</p>
            </div>
          )}
          {uni.ielts_min && (
            <div>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">IELTS</p>
              <p className="text-lg font-semibold tabular-nums">{uni.ielts_min}+</p>
            </div>
          )}
          {uni.acceptance_rate && (
            <div>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">Qabul</p>
              <p className="text-lg font-semibold tabular-nums">{uni.acceptance_rate}%</p>
            </div>
          )}
          {uni.tuition_usd && (
            <div>
              <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-0.5">To'lov</p>
              <p className="text-lg font-semibold tabular-nums">${(uni.tuition_usd / 1000).toFixed(0)}K</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-2 border-t border-border/40">
          {isPremium ? (
            <button
              onClick={() => onGetRoadmap(uni.name)}
              className={cn(
                "w-full flex items-center justify-center gap-2 h-10 rounded-full",
                "bg-foreground text-background text-sm font-medium",
                "hover:opacity-90 active:scale-[0.98] transition-all duration-200"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Roadmap olish
            </button>
          ) : (
            <Link
              to="/pricing"
              className={cn(
                "w-full flex items-center justify-center gap-2 h-10 rounded-full",
                "border border-border text-sm font-medium text-muted-foreground",
                "hover:border-foreground hover:text-foreground transition-all duration-200"
              )}
            >
              <Crown className="h-3.5 w-3.5" />
              Roadmap olish
            </Link>
          )}
          {uni.website && (
            <a
              href={uni.website}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-1.5 h-9 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              {t("universities.visitWebsite")}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
});

const PAGE_SIZE = 18;

export default function UniversitiesPage() {
  const { t } = useTranslation();
  const pt = usePT("universities");
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("ranking");
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);
  const { isPremium } = useSubscription();
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const handleGetRoadmap = useCallback((universityName: string) => {
    if (!isPremium) {
      toast.error("Roadmap olish uchun Premium yoki Elite obunasi kerak!");
      return;
    }
    const systemPrompt = `I want a comprehensive and highly detailed roadmap to get accepted into ${universityName}. Based on my complete profile information (including my country, grade, field of interest, test scores, target countries, and current extracurriculars), please provide:

1. UNIVERSITY OVERVIEW: Key facts about ${universityName} including acceptance rate, what they look for in applicants, and unique aspects of their admissions process.

2. TIMELINE & MILESTONES: A detailed month-by-month or semester-by-semester action plan from now until application deadline, with specific tasks and deadlines.

3. ACADEMIC PREPARATION: What courses, GPA targets, and standardized test scores I should aim for specifically for ${universityName}.

4. EXTRACURRICULAR STRATEGY: Based on the extracurricular ideas database, suggest 3-5 UNIQUE and IMPACTFUL activities that would make my application stand out for ${universityName}. These should be creative, achievable, and directly relevant to my field of interest. Explain WHY each activity would impress admissions officers.

5. APPLICATION COMPONENTS: Tips for essays, recommendation letters, and interviews specific to ${universityName}.

6. WEEKLY ACTION ITEMS: Practical weekly habits and tasks I should adopt starting today.

Make this roadmap realistic, personalized to my profile, and genuinely helpful. Be specific with names, resources, and actionable steps rather than generic advice.

CRITICAL INSTRUCTION FOR CONVERSATION FLOW:
After providing the roadmap, you MUST end your response by expressing genuine excitement and motivation to continue helping! Say something warm like "I'm really excited to help you on this journey to ${universityName}!" Then ask 2-3 engaging follow-up questions to personalize the roadmap further.`;

    const displayMessage = `Create a personalized roadmap for ${universityName}`;
    navigate("/advisor", { state: { initialPrompt: systemPrompt, displayMessage, universityName } });
  }, [isPremium, navigate]);

  const { data: universities, isLoading } = useUniversities({
    country: country || undefined,
  });

  const debouncedSearch = useDebounce(search, 200);

  const filteredUniversities = useMemo(() => {
    if (!universities) return [];
    return universities
      .filter(
        (uni) =>
          uni.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          uni.city?.toLowerCase().includes(debouncedSearch.toLowerCase())
      )
      .sort((a, b) => {
        if (sortBy === "ranking") return (a.ranking || 999) - (b.ranking || 999);
        if (sortBy === "tuition") return (a.tuition_usd || 0) - (b.tuition_usd || 0);
        if (sortBy === "acceptance") return (b.acceptance_rate || 0) - (a.acceptance_rate || 0);
        return 0;
      });
  }, [universities, debouncedSearch, sortBy]);

  const visibleUniversities = useMemo(
    () => filteredUniversities.slice(0, displayCount),
    [filteredUniversities, displayCount]
  );

  const hasMore = displayCount < filteredUniversities.length;

  useEffect(() => {
    setDisplayCount(PAGE_SIZE);
  }, [debouncedSearch, country, sortBy]);

  useEffect(() => {
    if (!hasMore || !loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setDisplayCount((prev) => Math.min(prev + PAGE_SIZE, filteredUniversities.length));
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, filteredUniversities.length]);

  const countries = useMemo(
    () => [...new Set(universities?.map((u) => u.country))].sort(),
    [universities]
  );

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-background">
        {/* Header — Clean, typographic */}
        <div className="px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-6 sm:pb-8 max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-sm font-medium uppercase tracking-[0.15em] text-muted-foreground mb-3">
              {pt("title", t("universities.title"))}
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight">
              O'zingizga mos
              <br />
              universitetni toping.
            </h1>
          </motion.div>
        </div>

        {/* Filters — Minimal, inline */}
        <div className="px-4 sm:px-6 lg:px-10 pb-6 sm:pb-8 max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <Input
                placeholder={t("universities.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-11 h-11 rounded-xl border-border/60 bg-secondary/50 focus:bg-card text-sm transition-colors duration-300"
              />
            </div>
            <div className="flex gap-2">
              <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
                <SelectTrigger className="h-11 rounded-xl border-border/60 bg-secondary/50 text-sm min-w-[130px]">
                  <SelectValue placeholder={t("universities.allCountries")} />
                </SelectTrigger>
                <SelectContent className="z-50 bg-popover max-h-[50vh]">
                  <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                  {countries.filter(Boolean).map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-11 rounded-xl border-border/60 bg-secondary/50 text-sm min-w-[120px]">
                  <SelectValue placeholder={t("universities.ranking")} />
                </SelectTrigger>
                <SelectContent className="z-50 bg-popover">
                  <SelectItem value="ranking">{t("universities.ranking")}</SelectItem>
                  <SelectItem value="tuition">{t("universities.tuition")}</SelectItem>
                  <SelectItem value="acceptance">{t("universities.acceptanceRate")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </motion.div>
        </div>

        {/* Divider */}
        <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto">
          <div className="h-px bg-border/50" />
        </div>

        {/* Content */}
        <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-8 max-w-7xl mx-auto">
          {/* Count */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-sm text-muted-foreground mb-6"
          >
            {filteredUniversities?.length || 0} natija
          </motion.p>

          {isLoading ? (
            <LogoLoader />
          ) : visibleUniversities && visibleUniversities.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                {visibleUniversities.map((uni, i) => (
                  <UniversityCard
                    key={uni.id}
                    uni={uni}
                    index={i}
                    isPremium={isPremium}
                    onGetRoadmap={handleGetRoadmap}
                    t={t}
                  />
                ))}
              </div>

              {hasMore && (
                <div ref={loadMoreRef} className="flex items-center justify-center py-10">
                  <div className="w-5 h-5 border-2 border-foreground/20 border-t-foreground/60 rounded-full animate-spin" />
                </div>
              )}
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <p className="text-lg font-semibold mb-2">Hech narsa topilmadi</p>
              <p className="text-sm text-muted-foreground">{t("universities.noUniversities")}</p>
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
