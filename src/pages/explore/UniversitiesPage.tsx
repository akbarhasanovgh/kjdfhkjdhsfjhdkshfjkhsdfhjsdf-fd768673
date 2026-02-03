import { useState, memo, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities } from "@/hooks/useUniversities";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, MapPin, DollarSign, GraduationCap, Building2, Bot, Crown } from "lucide-react";
import { LogoLoader } from "@/components/LoadingSpinner";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";

export default function UniversitiesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("ranking");
  const { tier, isPremium } = useSubscription();

  const handleGetRoadmap = (universityName: string) => {
    if (!isPremium) {
      toast.error("Upgrade to Premium or Elite to get personalized university roadmaps!");
      return;
    }
    // Hidden system prompt with detailed instructions
    const systemPrompt = `I want a comprehensive and highly detailed roadmap to get accepted into ${universityName}. Based on my complete profile information (including my country, grade, field of interest, test scores, target countries, and current extracurriculars), please provide:

1. UNIVERSITY OVERVIEW: Key facts about ${universityName} including acceptance rate, what they look for in applicants, and unique aspects of their admissions process.

2. TIMELINE & MILESTONES: A detailed month-by-month or semester-by-semester action plan from now until application deadline, with specific tasks and deadlines.

3. ACADEMIC PREPARATION: What courses, GPA targets, and standardized test scores I should aim for specifically for ${universityName}.

4. EXTRACURRICULAR STRATEGY: Based on the extracurricular ideas database, suggest 3-5 UNIQUE and IMPACTFUL activities that would make my application stand out for ${universityName}. These should be creative, achievable, and directly relevant to my field of interest. Explain WHY each activity would impress admissions officers.

5. APPLICATION COMPONENTS: Tips for essays, recommendation letters, and interviews specific to ${universityName}.

6. WEEKLY ACTION ITEMS: Practical weekly habits and tasks I should adopt starting today.

Make this roadmap realistic, personalized to my profile, and genuinely helpful. Be specific with names, resources, and actionable steps rather than generic advice.

CRITICAL INSTRUCTION FOR CONVERSATION FLOW:
After providing the roadmap, you MUST end your response by expressing genuine excitement and motivation to continue helping! Say something warm like "I'm really excited to help you on this journey to ${universityName}!" Then ask 2-3 engaging follow-up questions to personalize the roadmap further, such as:
- "Now tell me - what grade are you in right now? This will help me fine-tune the timeline for you!"
- "Do you have any test scores yet (SAT, IELTS, TOEFL), or are we starting fresh? Either way, we'll make a plan!"
- "What genuinely excites you - any hobbies, subjects, or causes you're passionate about? I want to suggest extracurriculars that feel authentic to YOU, not just impressive on paper."

Your goal is to BUILD A REAL CONVERSATION and make the student feel supported. Show enthusiasm, be encouraging, and make them WANT to continue chatting with you to build their personalized success plan together!`;
    
    // User-visible message (short and clean)
    const displayMessage = `Create a personalized roadmap for ${universityName}`;
    
    navigate("/advisor", { state: { initialPrompt: systemPrompt, displayMessage, universityName } });
  };
  
  const { data: universities, isLoading } = useUniversities({ 
    country: country || undefined 
  });

  // Debounce search for better performance
  const debouncedSearch = useDebounce(search, 300);

  const filteredUniversities = useMemo(() => {
    return universities
      ?.filter((uni) =>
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

  const countries = useMemo(() => 
    [...new Set(universities?.map((u) => u.country))].sort(),
    [universities]
  );

  return (
    <SidebarLayout>
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2">
            <Building2 className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
            <span className="leading-tight">{t("universities.title")}</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">{t("universities.subtitle")}</p>
        </div>

        {/* Filters - Stack on mobile */}
        <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("universities.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 sm:h-10 text-base sm:text-sm"
            />
          </div>
          <div className="flex gap-3 sm:gap-4">
            <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
              <SelectTrigger className="flex-1 sm:w-[160px] h-11 sm:h-10 text-sm">
                <SelectValue placeholder={t("universities.allCountries")} />
              </SelectTrigger>
              <SelectContent className="z-50 bg-popover">
                <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                {countries.filter(Boolean).map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="flex-1 sm:w-[160px] h-11 sm:h-10 text-sm">
                <SelectValue placeholder={t("universities.ranking")} />
              </SelectTrigger>
              <SelectContent className="z-50 bg-popover">
                <SelectItem value="ranking">{t("universities.ranking")}</SelectItem>
                <SelectItem value="tuition">{t("universities.tuition")}</SelectItem>
                <SelectItem value="acceptance">{t("universities.acceptanceRate")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Results count */}
        <p className="text-sm text-muted-foreground mb-4">
          {filteredUniversities?.length || 0} {t("universities.title").toLowerCase()}
        </p>

        {isLoading ? (
          <LogoLoader />
        ) : filteredUniversities && filteredUniversities.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {filteredUniversities.map((uni, i) => (
              <motion.div
                key={uni.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
              >
                <Card className="h-full hover:shadow-lg transition-all hover:border-primary/50 group active:scale-[0.98]">
                  <CardHeader className="pb-2 sm:pb-3 p-4 sm:p-6">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base sm:text-lg leading-tight">{uni.name}</CardTitle>
                      {uni.ranking && (
                        <Badge variant="secondary" className="shrink-0 text-xs">
                          #{uni.ranking}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground mt-1">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{uni.city}, {uni.country}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0 sm:pt-0">
                    {/* Popular fields */}
                    <div className="flex flex-wrap gap-1">
                      {uni.popular_fields?.slice(0, 3).map((f) => (
                        <Badge key={f} variant="outline" className="text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5">
                          {f}
                        </Badge>
                      ))}
                    </div>

                    {/* Stats grid - 2 columns on all screens */}
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs sm:text-sm">
                      {uni.sat_min && (
                        <div className="flex items-center gap-1">
                          <GraduationCap className="h-3 w-3 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">SAT:</span> 
                          <span className="font-medium">{uni.sat_min}+</span>
                        </div>
                      )}
                      {uni.ielts_min && (
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">IELTS:</span> 
                          <span className="font-medium">{uni.ielts_min}+</span>
                        </div>
                      )}
                      {uni.acceptance_rate && (
                        <div className="flex items-center gap-1 col-span-2 sm:col-span-1">
                          <span className="text-muted-foreground">Accept:</span> 
                          <span className="font-medium">{uni.acceptance_rate}%</span>
                        </div>
                      )}
                      {uni.tuition_usd && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3 text-muted-foreground shrink-0" />
                          <span className="font-medium">${uni.tuition_usd.toLocaleString()}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions - Always visible on mobile */}
                    <div className="flex flex-col gap-2 pt-1">
                      {isPremium ? (
                        <Button
                          variant="default"
                          size="sm"
                          className="w-full min-h-[40px] text-sm gap-2"
                          onClick={() => handleGetRoadmap(uni.name)}
                        >
                          <Bot className="h-4 w-4" />
                          Get Roadmap
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full min-h-[40px] text-sm gap-2 border-amber-500/50 text-amber-600 hover:bg-amber-500/10"
                          asChild
                        >
                          <Link to="/pricing">
                            <Crown className="h-4 w-4" />
                            Upgrade for Roadmap
                          </Link>
                        </Button>
                      )}
                      {uni.website && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full min-h-[40px] text-sm"
                          asChild
                        >
                          <a href={uni.website} target="_blank" rel="noopener noreferrer">
                            {t("universities.visitWebsite")} <ExternalLink className="h-3 w-3 ml-1" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 sm:py-12 text-muted-foreground">
            <Building2 className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm sm:text-base">{t("universities.noUniversities")}</p>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
