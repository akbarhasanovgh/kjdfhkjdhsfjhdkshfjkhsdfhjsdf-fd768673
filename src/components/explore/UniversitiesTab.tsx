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
import { LogoLoader } from "@/components/LoadingSpinner";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

// Bauhaus color palette for cards — rotating geometric accents
const CARD_ACCENTS = [
  { color: "bg-coral", shape: "rounded-full" },
  { color: "bg-blue-brand", shape: "" },
  { color: "bg-yellow-brand", shape: "rounded-full" },
  { color: "bg-green-brand", shape: "" },
  { color: "bg-pink-brand", shape: "rounded-full" },
];

const UniversityCard = memo(function UniversityCard({
  uni, index, isPremium, onGetRoadmap, t
}: { uni: University; index: number; isPremium: boolean; onGetRoadmap: (name: string) => void; t: (key: string) => string }) {
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: Math.min(index * 0.03, 0.3),
        duration: 0.5,
        ease: [0.25, 0.46, 0.45, 0.94]
      }}
    >
      <motion.div
        whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
        className="group"
      >
        <div className="bg-card border border-border h-full relative overflow-hidden transition-shadow duration-300 hover:shadow-lg">
          {/* Bauhaus geometric accent — small shape in corner */}
          <motion.div
            className={cn("absolute top-0 right-0 w-8 h-8 opacity-20 group-hover:opacity-40 transition-opacity duration-500", accent.color, accent.shape)}
            whileHover={{ scale: 1.5 }}
          />

          {/* Header */}
          <div className="p-5 pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-bold tracking-tight leading-snug line-clamp-2">
                  {uni.name}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{uni.city}, {uni.country}</span>
                </div>
              </div>
              {uni.ranking && (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs text-muted-foreground font-medium">#</span>
                  <span className="text-lg font-black tracking-tighter">{uni.ranking}</span>
                </div>
              )}
            </div>
          </div>

          {/* Thin separator with accent */}
          <div className="mx-5 flex items-center gap-2">
            <div className={cn("w-3 h-[2px]", accent.color)} />
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Stats */}
          <div className="p-5 pt-3 space-y-3">
            {uni.popular_fields && uni.popular_fields.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {uni.popular_fields.slice(0, 3).map((f) => (
                  <span key={f} className="text-[11px] text-muted-foreground bg-secondary px-2 py-0.5 font-medium">
                    {f}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {uni.sat_min && (
                <div className="text-center py-2 bg-secondary/60">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">SAT</p>
                  <p className="text-sm font-black">{uni.sat_min}+</p>
                </div>
              )}
              {uni.ielts_min && (
                <div className="text-center py-2 bg-secondary/60">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">IELTS</p>
                  <p className="text-sm font-black">{uni.ielts_min}+</p>
                </div>
              )}
              {uni.acceptance_rate && (
                <div className="text-center py-2 bg-secondary/60">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Qabul</p>
                  <p className="text-sm font-black">{uni.acceptance_rate}%</p>
                </div>
              )}
              {uni.tuition_usd && (
                <div className="text-center py-2 bg-secondary/60">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">To'lov</p>
                  <p className="text-sm font-black">${(uni.tuition_usd / 1000).toFixed(0)}K</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-1.5 pt-1">
              {isPremium ? (
                <Button
                  size="sm"
                  className="w-full gap-2 bg-foreground text-background hover:bg-foreground/90 group/btn h-9"
                  onClick={() => onGetRoadmap(uni.name)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="text-xs font-bold">Roadmap olish</span>
                  <ArrowUpRight className="h-3 w-3 ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                </Button>
              ) : (
                <Button size="sm" className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-9" asChild>
                  <Link to="/pricing">
                    <Crown className="h-3.5 w-3.5 mr-1.5" />
                    <span className="text-xs font-bold">ROADMAP OLISH</span>
                  </Link>
                </Button>
              )}
              {uni.website && (
                <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground hover:text-foreground h-8" asChild>
                  <a href={uni.website} target="_blank" rel="noopener noreferrer">
                    {t("universities.visitWebsite")}
                    <ExternalLink className="h-3 w-3 ml-1" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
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
      {/* Clean filter bar */}
      <div className="border-b border-border bg-secondary/30">
        <div className="p-4 sm:px-6 lg:px-10 max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("universities.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-10 text-sm border-border bg-background focus:ring-1 focus:ring-foreground/20"
              />
            </div>
            <div className="flex gap-2">
              <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
                <SelectTrigger className="w-full sm:w-[160px] h-10 text-sm bg-background">
                  <SelectValue placeholder={t("universities.allCountries")} />
                </SelectTrigger>
                <SelectContent className="z-50 bg-popover max-h-[50vh]">
                  <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                  {countries.filter(Boolean).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[140px] h-10 text-sm bg-background">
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
      </div>

      {/* Content */}
      <div className="p-4 sm:px-6 lg:px-10 max-w-7xl mx-auto py-6">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xs text-muted-foreground font-medium mb-5"
        >
          {filteredUniversities?.length || 0} universitetlar topildi
        </motion.p>

        {isLoading ? (
          <LogoLoader />
        ) : visibleUniversities.length > 0 ? (
          <>
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleUniversities.map((uni, i) => (
                <UniversityCard key={uni.id} uni={uni} index={i} isPremium={isPremium} onGetRoadmap={handleGetRoadmap} t={t} />
              ))}
            </div>
            {hasMore && (
              <div ref={loadMoreRef} className="flex items-center justify-center py-8">
                <motion.div
                  className="flex gap-2"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <div className="w-2 h-2 rounded-full bg-coral" />
                  <div className="w-2 h-2 bg-blue-brand" />
                  <div className="w-2 h-2 rounded-full bg-yellow-brand" />
                </motion.div>
              </div>
            )}
          </>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-20">
            <div className="w-16 h-16 bg-secondary flex items-center justify-center mx-auto mb-4">
              <Building2 className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <p className="font-bold tracking-tight mb-1">Universitetlar topilmadi</p>
            <p className="text-muted-foreground text-sm">{t("universities.noUniversities")}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
