import { useState, useMemo, useCallback, memo, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useNavigate, Link } from "react-router-dom";
import { useUniversities, University } from "@/hooks/useUniversities";
import { useSubscription } from "@/hooks/useSubscription";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, MapPin, Building2, Crown, Sparkles, ArrowUpRight } from "lucide-react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

const UniversityCard = memo(function UniversityCard({
  uni, index, isPremium, onGetRoadmap, t
}: { uni: University; index: number; isPremium: boolean; onGetRoadmap: (name: string) => void; t: (key: string) => string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.2), duration: 0.3 }}
    >
      <div className="rounded-2xl border border-border/50 bg-card p-5 hover:shadow-lg hover:border-border transition-all duration-300 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-foreground leading-snug line-clamp-2">
              {uni.name}
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{uni.city}, {uni.country}</span>
            </div>
          </div>
          {uni.ranking && (
            <span className="shrink-0 px-2.5 py-1 text-xs font-bold rounded-full bg-foreground text-background">
              #{uni.ranking}
            </span>
          )}
        </div>

        {/* Fields */}
        <div className="flex flex-wrap gap-1 mb-4">
          {uni.popular_fields?.slice(0, 3).map((f) => (
            <span key={f} className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-muted text-muted-foreground">{f}</span>
          ))}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {uni.sat_min && (
            <div className="rounded-xl bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground font-medium">SAT Min</p>
              <p className="font-bold text-base text-foreground">{uni.sat_min}+</p>
            </div>
          )}
          {uni.ielts_min && (
            <div className="rounded-xl bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground font-medium">IELTS</p>
              <p className="font-bold text-base text-foreground">{uni.ielts_min}+</p>
            </div>
          )}
          {uni.acceptance_rate && (
            <div className="rounded-xl bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground font-medium">Qabul</p>
              <p className="font-bold text-base text-foreground">{uni.acceptance_rate}%</p>
            </div>
          )}
          {uni.tuition_usd && (
            <div className="rounded-xl bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground font-medium">To'lov</p>
              <p className="font-bold text-base text-foreground">${(uni.tuition_usd / 1000).toFixed(0)}K</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 mt-auto pt-2">
          {isPremium ? (
            <Button size="sm" className="w-full rounded-xl h-10 font-semibold text-xs bg-foreground text-background hover:bg-foreground/90" onClick={() => onGetRoadmap(uni.name)}>
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              Roadmap olish
              <ArrowUpRight className="h-3 w-3 ml-auto" />
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="w-full rounded-xl h-10 font-semibold text-xs border-[hsl(45,100%,45%)] text-[hsl(45,100%,45%)] hover:bg-[hsl(45,100%,45%)] hover:text-foreground" asChild>
              <Link to="/pricing">
                <Crown className="h-3.5 w-3.5 mr-1.5" />
                Roadmap olish
              </Link>
            </Button>
          )}
          {uni.website && (
            <Button variant="ghost" size="sm" className="w-full rounded-xl h-9 text-xs text-muted-foreground hover:text-foreground" asChild>
              <a href={uni.website} target="_blank" rel="noopener noreferrer">
                {t("universities.visitWebsite")}
                <ExternalLink className="h-3 w-3 ml-1.5" />
              </a>
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
});

const PAGE_SIZE = 18;

export default function UniversitiesTab() {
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

  const { data: universities, isLoading } = useUniversities({ country: country || undefined });
  const debouncedSearch = useDebounce(search, 200);

  const filteredUniversities = useMemo(() => {
    if (!universities) return [];
    return universities
      .filter((uni) =>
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

  const visibleUniversities = useMemo(() => filteredUniversities.slice(0, displayCount), [filteredUniversities, displayCount]);
  const hasMore = displayCount < filteredUniversities.length;

  useEffect(() => { setDisplayCount(PAGE_SIZE); }, [debouncedSearch, country, sortBy]);

  useEffect(() => {
    if (!hasMore || !loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setDisplayCount((prev) => Math.min(prev + PAGE_SIZE, filteredUniversities.length)); },
      { rootMargin: "200px" }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, filteredUniversities.length]);

  const countries = useMemo(() => [...new Set(universities?.map((u) => u.country))].sort(), [universities]);

  return (
    <div>
      {/* Filters */}
      <div className="border-b border-border/50 bg-background">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("universities.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-10 rounded-xl border-border/50 bg-muted/20 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
                <SelectTrigger className="w-full sm:w-[180px] h-10 rounded-xl border-border/50 text-sm">
                  <SelectValue placeholder={t("universities.allCountries")} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                  {countries.filter(Boolean).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[160px] h-10 rounded-xl border-border/50 text-sm">
                  <SelectValue placeholder={t("universities.ranking")} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ranking">{t("universities.ranking")}</SelectItem>
                  <SelectItem value="tuition">{t("universities.tuition")}</SelectItem>
                  <SelectItem value="acceptance">{t("universities.acceptanceRate")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <p className="text-xs text-muted-foreground font-medium mb-4">
          {filteredUniversities?.length || 0} universitetlar
        </p>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : visibleUniversities.length > 0 ? (
          <>
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleUniversities.map((uni, i) => (
                <UniversityCard key={uni.id} uni={uni} index={i} isPremium={isPremium} onGetRoadmap={handleGetRoadmap} t={t} />
              ))}
            </div>
            {hasMore && (
              <div ref={loadMoreRef} className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-muted/30 flex items-center justify-center mx-auto mb-4">
              <Building2 className="h-7 w-7 text-muted-foreground/40" />
            </div>
            <p className="font-bold text-foreground mb-1">Universitetlar topilmadi</p>
            <p className="text-sm text-muted-foreground">{t("universities.noUniversities")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
