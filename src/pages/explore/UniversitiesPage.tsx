import { useState, useMemo, useCallback, memo } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useNavigate, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities, University } from "@/hooks/useUniversities";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, MapPin, GraduationCap, Building2, Crown, Sparkles, ArrowUpRight } from "lucide-react";
import { LogoLoader } from "@/components/LoadingSpinner";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { useRef, useEffect } from "react";

// ============================================
// MEMOIZED UNIVERSITY CARD
// Prevents unnecessary re-renders in large lists
// ============================================
const UniversityCard = memo(function UniversityCard({
  uni,
  index,
  isPremium,
  onGetRoadmap,
  t,
}: {
  uni: University;
  index: number;
  isPremium: boolean;
  onGetRoadmap: (name: string) => void;
  t: (key: string) => string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.2), duration: 0.3 }}
      whileHover={{ y: -6 }}
    >
      <Card className="h-full group hover:shadow-brutal transition-all duration-300">
        <CardHeader className="pb-3 p-5 border-b-2 border-foreground/10">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <CardTitle className="text-base font-bold uppercase tracking-tight leading-snug line-clamp-2">
                {uni.name}
              </CardTitle>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-2">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{uni.city}, {uni.country}</span>
              </div>
            </div>
            {uni.ranking && (
              <Badge className="shrink-0 bg-foreground text-background font-black">
                #{uni.ranking}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          {/* Popular fields */}
          <div className="flex flex-wrap gap-1.5">
            {uni.popular_fields?.slice(0, 3).map((f) => (
              <Badge key={f} variant="secondary" className="text-xs">
                {f}
              </Badge>
            ))}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {uni.sat_min && (
              <div className="bg-secondary p-3 border-2 border-foreground/10">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">SAT Min</p>
                <p className="font-black text-lg">{uni.sat_min}+</p>
              </div>
            )}
            {uni.ielts_min && (
              <div className="bg-secondary p-3 border-2 border-foreground/10">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">IELTS</p>
                <p className="font-black text-lg">{uni.ielts_min}+</p>
              </div>
            )}
            {uni.acceptance_rate && (
              <div className="bg-secondary p-3 border-2 border-foreground/10">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Accept</p>
                <p className="font-black text-lg">{uni.acceptance_rate}%</p>
              </div>
            )}
            {uni.tuition_usd && (
              <div className="bg-secondary p-3 border-2 border-foreground/10">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Tuition</p>
                <p className="font-black text-lg">${(uni.tuition_usd / 1000).toFixed(0)}K</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-2">
            {isPremium ? (
              <Button
                size="sm"
                className="w-full group/btn"
                onClick={() => onGetRoadmap(uni.name)}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Roadmap olish
                <ArrowUpRight className="h-3 w-3 ml-auto transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="w-full border-yellow-brand text-yellow-brand hover:bg-yellow-brand hover:text-foreground"
                asChild
              >
                <Link to="/pricing">
                  <Crown className="h-4 w-4 mr-2" />
                  Upgrade for Roadmap
                </Link>
              </Button>
            )}
            {uni.website && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground hover:text-foreground"
                asChild
              >
                <a href={uni.website} target="_blank" rel="noopener noreferrer">
                  {t("universities.visitWebsite")} 
                  <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                </a>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
});

// Pagination constant for infinite scroll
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

  // Memoized roadmap handler
  const handleGetRoadmap = useCallback((universityName: string) => {
    if (!isPremium) {
      toast.error("Upgrade to Premium or Elite to get personalized university roadmaps!");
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
    country: country || undefined 
  });

  const debouncedSearch = useDebounce(search, 200);

  // Memoized filtered and sorted list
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

  // Visible items for infinite scroll
  const visibleUniversities = useMemo(() => {
    return filteredUniversities.slice(0, displayCount);
  }, [filteredUniversities, displayCount]);

  const hasMore = displayCount < filteredUniversities.length;

  // Reset display count when filters change
  useEffect(() => {
    setDisplayCount(PAGE_SIZE);
  }, [debouncedSearch, country, sortBy]);

  // Infinite scroll with intersection observer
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

  const countries = useMemo(() => 
    [...new Set(universities?.map((u) => u.country))].sort(),
    [universities]
  );

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header - Responsive */}
        <div className="border-b-2 border-foreground bg-blue-brand text-white">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <Building2 className="h-6 w-6 sm:h-7 sm:w-7 text-blue-brand" />
                </div>
              </div>
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2 sm:mb-3">
                {pt("title", t("universities.title"))}
              </h1>
              <p className="text-white/80 max-w-xl text-sm sm:text-base lg:text-lg">
                {pt("subtitle", t("universities.subtitle"))}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Filters Section - Stack on mobile */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="p-3 sm:p-4 lg:p-6 max-w-7xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="flex flex-col gap-3"
            >
              {/* Search - Full width on mobile */}
              <div className="relative">
                <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                <Input
                  placeholder={t("universities.searchPlaceholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 sm:pl-12 h-11 sm:h-12 text-sm sm:text-base"
                />
              </div>
              
              {/* Filters - Side by side */}
              <div className="flex gap-2 sm:gap-3">
                <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
                  <SelectTrigger className="flex-1 h-11 sm:h-12 text-sm">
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
                  <SelectTrigger className="flex-1 h-11 sm:h-12 text-sm">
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
        <div className="p-3 sm:p-4 lg:p-6 xl:p-10 max-w-7xl mx-auto">
          {/* Results count */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center justify-between mb-4 sm:mb-6"
          >
            <p className="text-xs sm:text-sm text-muted-foreground font-bold uppercase tracking-wide">
              {filteredUniversities?.length || 0} Universities
            </p>
          </motion.div>

          {isLoading ? (
            <LogoLoader />
          ) : visibleUniversities && visibleUniversities.length > 0 ? (
            <>
              {/* Responsive grid - 1 col on mobile, 2 on tablet, 3 on desktop */}
              <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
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
              
              {/* Infinite scroll trigger */}
              {hasMore && (
                <div 
                  ref={loadMoreRef}
                  className="flex items-center justify-center py-6 sm:py-8"
                >
                  <div className="w-6 h-6 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 sm:py-20"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-secondary flex items-center justify-center mx-auto mb-4 sm:mb-6">
                <Building2 className="h-8 w-8 sm:h-10 sm:w-10 opacity-50" />
              </div>
              <p className="font-bold uppercase tracking-tight text-base sm:text-lg mb-2">No Universities Found</p>
              <p className="text-muted-foreground text-sm">{t("universities.noUniversities")}</p>
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
