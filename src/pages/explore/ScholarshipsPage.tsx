import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useScholarships, useSavedScholarships, useSaveScholarship } from "@/hooks/useScholarships";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, Heart, Calendar, DollarSign, MapPin, Award, Bot, Crown, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { format } from "date-fns";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

interface Scholarship {
  id: string;
  name: string;
  provider: string;
  description: string | null;
  amount_text: string | null;
  amount_usd: number | null;
  deadline: string | null;
  countries: string[] | null;
  majors: string[] | null;
  eligibility: string[] | null;
  is_recurring: boolean | null;
  link: string | null;
}

export default function ScholarshipsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState<string>("");
  const { user } = useAuth();

  const debouncedSearch = useDebounce(search, 300);

  const { data: scholarships, isLoading } = useScholarships({ 
    country: country || undefined,
    search: debouncedSearch || undefined 
  });
  const { data: savedIds } = useSavedScholarships();
  const { mutate: toggleSave } = useSaveScholarship();
  const { tier } = useSubscription();
  const isPremium = tier === "premium" || tier === "elite";

  const handleSave = (scholarshipId: string) => {
    if (!user) {
      toast.error(t("auth.signIn"));
      return;
    }
    const isSaved = savedIds?.includes(scholarshipId);
    toggleSave({ scholarshipId, save: !isSaved });
    toast.success(isSaved ? t("scholarships.saved") : t("scholarships.save"));
  };

  const handleGetAIAdvice = (scholarship: Scholarship) => {
    if (!isPremium) {
      toast.error("Grantlar bo'yicha AI maslahat olish uchun Scholar yoki Ivy rejasiga o'ting!");
      return;
    }
    const hiddenContext = `You are a scholarship application expert and counselor. The student is interested in this scholarship and needs your detailed guidance.

SCHOLARSHIP DETAILS:
- Name: ${scholarship.name}
- Provider: ${scholarship.provider}
- Award Amount: ${scholarship.amount_text || "Not specified"}
- Deadline: ${scholarship.deadline ? format(new Date(scholarship.deadline), "MMMM d, yyyy") : "Rolling/Not specified"}
- Eligible Countries: ${scholarship.countries?.join(", ") || "Various"}
- Target Majors: ${scholarship.majors?.join(", ") || "All majors"}
- Eligibility Requirements: ${scholarship.eligibility?.join("; ") || "See official website"}
- Description: ${scholarship.description || "No description available"}
- Is Full Funding/Recurring: ${scholarship.is_recurring ? "Yes" : "No"}

YOUR TASK:
1. Start with a brief, engaging overview of this scholarship and why it's a great opportunity
2. Explain the key eligibility requirements in detail
3. Provide a step-by-step application strategy with specific timeline
4. Share 3-5 insider tips to make the application stand out (be specific and actionable)
5. Mention common mistakes applicants make and how to avoid them
6. If essay is typically required, give specific advice on what to highlight
7. Suggest how to strengthen weak areas of an application

ENGAGEMENT RULES:
- Be enthusiastic but professional
- Use plain text only, no markdown symbols like ** or ##
- Use numbered lists and dashes for clarity
- After your advice, ask 2-3 specific follow-up questions to personalize guidance further (e.g., "What's your current GPA?" or "Have you done any community service that relates to this scholarship's mission?")
- Make the student feel confident they can win this scholarship with proper preparation`;

    const userMessage = `Tell me about the ${scholarship.name} scholarship and how I can successfully apply for it.`;
    
    navigate("/advisor", { 
      state: { 
        initialMessage: userMessage,
        hiddenContext,
        topicName: scholarship.name,
        topicType: "scholarship",
      } 
    });
  };

  const countries = useMemo(() => 
    [...new Set(scholarships?.flatMap((s) => s.countries || []))].sort(),
    [scholarships]
  );

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b-2 border-foreground bg-yellow-brand">
          <div className="p-6 sm:p-10 max-w-7xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-foreground flex items-center justify-center">
                  <Award className="h-7 w-7 text-yellow-brand" />
                </div>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-3 text-foreground">
                {t("scholarships.title")}
              </h1>
              <p className="text-foreground/70 max-w-xl text-base sm:text-lg">
                {t("scholarships.subtitle")}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="p-4 sm:p-6 max-w-7xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder={t("scholarships.searchPlaceholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-12 h-12 text-base"
                />
              </div>
              <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
                <SelectTrigger className="w-full sm:w-[200px] h-12">
                  <SelectValue placeholder={t("universities.allCountries")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("universities.allCountriesOption")}</SelectItem>
                  {countries.filter(Boolean).map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
          {/* Results count */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <p className="text-sm text-muted-foreground font-bold uppercase tracking-wide">
              {scholarships?.length || 0} tanlov topildi
            </p>
          </motion.div>

          {isLoading ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 bg-secondary flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Award className="h-8 w-8 opacity-50" />
              </div>
              <p className="text-muted-foreground">{t("common.loading")}</p>
            </div>
          ) : scholarships && scholarships.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {scholarships.map((scholarship, i) => {
                const isSaved = savedIds?.includes(scholarship.id);
                return (
                  <motion.div
                    key={scholarship.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.4 }}
                    whileHover={{ y: -6 }}
                  >
                    <Card className="h-full group hover:shadow-brutal transition-all duration-300">
                      <CardHeader className="pb-3 p-5 border-b-2 border-foreground/10">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <CardTitle className="text-base font-bold uppercase tracking-tight leading-snug line-clamp-2">
                              {scholarship.name}
                            </CardTitle>
                            <p className="text-sm text-muted-foreground mt-1 truncate">
                              {scholarship.provider}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleSave(scholarship.id)}
                            className={cn(
                              "shrink-0 h-10 w-10",
                              isSaved && "text-coral"
                            )}
                          >
                            <Heart className={cn("h-5 w-5", isSaved && "fill-current")} />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4 p-5">
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                          {scholarship.description}
                        </p>

                        {/* Amount & Deadline */}
                        <div className="flex flex-wrap gap-2">
                          {scholarship.amount_text && (
                            <Badge className="bg-green-brand text-white gap-1">
                              <DollarSign className="h-3 w-3" />
                              {scholarship.amount_text}
                            </Badge>
                          )}
                          {scholarship.deadline && (
                            <Badge variant="outline" className="gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(scholarship.deadline), "MMM d, yyyy")}
                            </Badge>
                          )}
                          {scholarship.is_recurring && (
                            <Badge className="bg-blue-brand text-white">
                              Full Funding
                            </Badge>
                          )}
                        </div>

                        {/* Countries */}
                        <div className="flex flex-wrap gap-1.5">
                          {scholarship.countries?.slice(0, 3).map((c) => (
                            <Badge key={c} variant="secondary" className="text-xs gap-1">
                              <MapPin className="h-2.5 w-2.5" />
                              {c}
                            </Badge>
                          ))}
                          {scholarship.countries && scholarship.countries.length > 3 && (
                            <Badge variant="secondary" className="text-xs">
                              +{scholarship.countries.length - 3}
                            </Badge>
                          )}
                        </div>

                        {scholarship.eligibility && scholarship.eligibility.length > 0 && (
                          <div className="text-xs text-muted-foreground bg-secondary p-3 border-2 border-foreground/10">
                            <span className="font-bold uppercase tracking-wide">{t("scholarships.eligibility")}: </span>
                            {scholarship.eligibility.slice(0, 2).join(", ")}
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex flex-col gap-2 pt-2">
                          {scholarship.link && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full group/btn"
                              asChild
                            >
                              <a href={scholarship.link} target="_blank" rel="noopener noreferrer">
                                {t("scholarships.apply")}
                                <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                              </a>
                            </Button>
                          )}
                          {isPremium ? (
                            <Button
                              size="sm"
                              className="w-full group/btn"
                              onClick={() => handleGetAIAdvice(scholarship as Scholarship)}
                            >
                              <Bot className="h-4 w-4 mr-2" />
                              AI MASLAHAT OLISH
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
                                AI MASLAHAT
                              </Link>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
                <Award className="h-10 w-10 opacity-50" />
              </div>
              <p className="font-bold uppercase tracking-tight text-lg mb-2">No Scholarships Found</p>
              <p className="text-muted-foreground">{t("scholarships.noScholarships")}</p>
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
