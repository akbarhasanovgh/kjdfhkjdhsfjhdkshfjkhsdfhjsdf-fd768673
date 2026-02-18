import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useScholarships, useSavedScholarships, useSaveScholarship } from "@/hooks/useScholarships";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, Heart, Calendar, DollarSign, MapPin, Award, Bot, Crown } from "lucide-react";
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
    search: debouncedSearch || undefined,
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
      toast.error("Upgrade to Premium or Elite to get AI advice on scholarships!");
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
- After your advice, ask 2-3 specific follow-up questions to personalize guidance further
- Make the student feel confident they can win this scholarship with proper preparation`;

    const userMessage = `Tell me about the ${scholarship.name} scholarship and how I can successfully apply for it.`;

    navigate("/advisor", {
      state: {
        initialMessage: userMessage,
        hiddenContext,
      },
    });
  };

  const countries = useMemo(
    () => [...new Set(scholarships?.flatMap((s) => s.countries || []))].sort(),
    [scholarships]
  );

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="px-4 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-6 sm:pb-8 max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-sm font-medium uppercase tracking-[0.15em] text-muted-foreground mb-3">
              {t("scholarships.title")}
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight">
              O'zingizga mos
              <br />
              tanlovni toping.
            </h1>
          </motion.div>
        </div>

        {/* Filters */}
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
                placeholder={t("scholarships.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-11 h-11 rounded-xl border-border/60 bg-secondary/50 focus:bg-card text-sm transition-colors duration-300"
              />
            </div>
            <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
              <SelectTrigger className="h-11 rounded-xl border-border/60 bg-secondary/50 text-sm min-w-[160px]">
                <SelectValue placeholder={t("universities.allCountries")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                {countries.filter(Boolean).map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </motion.div>
        </div>

        {/* Divider */}
        <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto">
          <div className="h-px bg-border/50" />
        </div>

        {/* Content */}
        <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-8 max-w-7xl mx-auto">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-sm text-muted-foreground mb-6"
          >
            {scholarships?.length || 0} natija
          </motion.p>

          {isLoading ? (
            <div className="text-center py-20">
              <div className="w-5 h-5 border-2 border-foreground/20 border-t-foreground/60 rounded-full animate-spin mx-auto" />
            </div>
          ) : scholarships && scholarships.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {scholarships.map((scholarship, i) => {
                const isSaved = savedIds?.includes(scholarship.id);
                return (
                  <motion.div
                    key={scholarship.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.02, 0.15), duration: 0.4 }}
                    className="group"
                  >
                    <div className={cn(
                      "h-full rounded-2xl bg-card p-6 sm:p-7",
                      "border border-border/60",
                      "hover:shadow-lg hover:border-border transition-all duration-500 ease-out"
                    )}>
                      {/* Top */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base sm:text-lg font-semibold tracking-tight leading-snug line-clamp-2 mb-1">
                            {scholarship.name}
                          </h3>
                          <p className="text-sm text-muted-foreground truncate">
                            {scholarship.provider}
                          </p>
                        </div>
                        <button
                          onClick={() => handleSave(scholarship.id)}
                          className={cn(
                            "shrink-0 w-9 h-9 rounded-full flex items-center justify-center",
                            "hover:bg-foreground/[0.04] transition-colors duration-200",
                            isSaved ? "text-coral" : "text-muted-foreground/40"
                          )}
                        >
                          <Heart className={cn("h-4 w-4", isSaved && "fill-current")} strokeWidth={1.5} />
                        </button>
                      </div>

                      {/* Description */}
                      {scholarship.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                          {scholarship.description}
                        </p>
                      )}

                      {/* Meta pills */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {scholarship.amount_text && (
                          <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-green-brand/10 text-green-brand">
                            <DollarSign className="h-3 w-3" />
                            {scholarship.amount_text}
                          </span>
                        )}
                        {scholarship.deadline && (
                          <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(scholarship.deadline), "MMM d, yyyy")}
                          </span>
                        )}
                        {scholarship.is_recurring && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-brand/10 text-blue-brand">
                            Full Funding
                          </span>
                        )}
                      </div>

                      {/* Countries */}
                      {scholarship.countries && scholarship.countries.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-5">
                          {scholarship.countries.slice(0, 3).map((c) => (
                            <span key={c} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
                              <MapPin className="h-2.5 w-2.5" />
                              {c}
                            </span>
                          ))}
                          {scholarship.countries.length > 3 && (
                            <span className="text-xs px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
                              +{scholarship.countries.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Eligibility */}
                      {scholarship.eligibility && scholarship.eligibility.length > 0 && (
                        <p className="text-xs text-muted-foreground bg-secondary/60 rounded-lg p-3 mb-5 leading-relaxed">
                          <span className="font-medium">{t("scholarships.eligibility")}: </span>
                          {scholarship.eligibility.slice(0, 2).join(", ")}
                        </p>
                      )}

                      {/* Actions */}
                      <div className="flex flex-col gap-2 pt-2 border-t border-border/40">
                        {scholarship.link && (
                          <a
                            href={scholarship.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(
                              "w-full flex items-center justify-center gap-2 h-10 rounded-full",
                              "border border-border text-sm font-medium",
                              "hover:border-foreground hover:text-foreground transition-all duration-200",
                              "text-muted-foreground"
                            )}
                          >
                            {t("scholarships.apply")}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {isPremium ? (
                          <button
                            onClick={() => handleGetAIAdvice(scholarship as Scholarship)}
                            className={cn(
                              "w-full flex items-center justify-center gap-2 h-10 rounded-full",
                              "bg-foreground text-background text-sm font-medium",
                              "hover:opacity-90 active:scale-[0.98] transition-all duration-200"
                            )}
                          >
                            <Bot className="h-3.5 w-3.5" />
                            AI maslahat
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
                            AI maslahat
                          </Link>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
              <p className="text-lg font-semibold mb-2">Hech narsa topilmadi</p>
              <p className="text-sm text-muted-foreground">{t("scholarships.noScholarships")}</p>
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
