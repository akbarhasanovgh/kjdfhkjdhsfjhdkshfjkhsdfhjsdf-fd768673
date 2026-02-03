import { useState, useMemo } from "react";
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
import { Search, ExternalLink, MapPin, DollarSign, GraduationCap, Building2, Crown, Sparkles, ArrowUpRight } from "lucide-react";
import { LogoLoader } from "@/components/LoadingSpinner";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
};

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
  };
  
  const { data: universities, isLoading } = useUniversities({ 
    country: country || undefined 
  });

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
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b-2 border-foreground bg-blue-brand text-white">
          <div className="p-6 sm:p-10 max-w-7xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-white flex items-center justify-center">
                  <Building2 className="h-7 w-7 text-blue-brand" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">{t("universities.title")}</h1>
                  <p className="text-white/80 text-sm">{t("universities.subtitle")}</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="p-4 sm:p-8 max-w-7xl mx-auto">
          {/* Filters */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col sm:flex-row gap-3 mb-6"
          >
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder={t("universities.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-12"
              />
            </div>
            <div className="flex gap-3">
              <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
                <SelectTrigger className="w-full sm:w-[180px] h-12 border-2 border-foreground">
                  <SelectValue placeholder={t("universities.allCountries")} />
                </SelectTrigger>
                <SelectContent className="z-50 bg-popover border-2 border-foreground">
                  <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                  {countries.filter(Boolean).map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[180px] h-12 border-2 border-foreground">
                  <SelectValue placeholder={t("universities.ranking")} />
                </SelectTrigger>
                <SelectContent className="z-50 bg-popover border-2 border-foreground">
                  <SelectItem value="ranking">{t("universities.ranking")}</SelectItem>
                  <SelectItem value="tuition">{t("universities.tuition")}</SelectItem>
                  <SelectItem value="acceptance">{t("universities.acceptanceRate")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </motion.div>

          {/* Results count */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center justify-between mb-6"
          >
            <p className="text-sm text-muted-foreground font-bold uppercase tracking-wide">
              {filteredUniversities?.length || 0} Universities
            </p>
          </motion.div>

          {isLoading ? (
            <LogoLoader />
          ) : filteredUniversities && filteredUniversities.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUniversities.map((uni, i) => (
                <motion.div
                  key={uni.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.4 }}
                  whileHover={{ y: -4 }}
                >
                  <Card className="h-full group hover:shadow-brutal transition-all duration-300">
                    <CardHeader className="pb-3 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <CardTitle className="text-base leading-snug">{uni.name}</CardTitle>
                        {uni.ranking && (
                          <Badge variant="outline" className="shrink-0 font-black">
                            #{uni.ranking}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{uni.city}, {uni.country}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 p-5 pt-0">
                      {/* Popular fields */}
                      <div className="flex flex-wrap gap-1.5">
                        {uni.popular_fields?.slice(0, 3).map((f) => (
                          <Badge key={f} variant="secondary" className="text-xs">
                            {f}
                          </Badge>
                        ))}
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-2 gap-3 text-sm border-t-2 border-foreground/10 pt-4">
                        {uni.sat_min && (
                          <div className="flex items-center gap-1.5">
                            <GraduationCap className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-muted-foreground">SAT</span> 
                            <span className="font-bold ml-auto">{uni.sat_min}+</span>
                          </div>
                        )}
                        {uni.ielts_min && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-muted-foreground">IELTS</span> 
                            <span className="font-bold ml-auto">{uni.ielts_min}+</span>
                          </div>
                        )}
                        {uni.acceptance_rate && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-muted-foreground">Accept</span> 
                            <span className="font-bold ml-auto">{uni.acceptance_rate}%</span>
                          </div>
                        )}
                        {uni.tuition_usd && (
                          <div className="flex items-center gap-1.5">
                            <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="font-bold">${uni.tuition_usd.toLocaleString()}</span>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2 pt-2 border-t-2 border-foreground/10">
                        {isPremium ? (
                          <Button
                            size="sm"
                            className="w-full"
                            onClick={() => handleGetRoadmap(uni.name)}
                          >
                            <Sparkles className="h-4 w-4 mr-2" />
                            Get Roadmap
                          </Button>
                        ) : (
                          <Button
                            variant="coral"
                            size="sm"
                            className="w-full"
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
              ))}
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20 text-muted-foreground"
            >
              <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
                <Building2 className="h-10 w-10 text-muted-foreground" />
              </div>
              <p className="font-bold uppercase tracking-wide">{t("universities.noUniversities")}</p>
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
