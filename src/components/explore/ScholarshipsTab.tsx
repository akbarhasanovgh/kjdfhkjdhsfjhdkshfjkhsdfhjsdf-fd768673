import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import { useScholarships, useSavedScholarships, useSaveScholarship } from "@/hooks/useScholarships";
import { useSubscription } from "@/hooks/useSubscription";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, Heart, Calendar, DollarSign, MapPin, Award, Bot, Crown, ArrowUpRight, Loader2 } from "lucide-react";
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

export default function ScholarshipsTab() {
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
    if (!user) { toast.error(t("auth.signIn")); return; }
    const isSaved = savedIds?.includes(scholarshipId);
    toggleSave({ scholarshipId, save: !isSaved });
    toast.success(isSaved ? t("scholarships.saved") : t("scholarships.save"));
  };

  const handleGetAIAdvice = (scholarship: Scholarship) => {
    if (!isPremium) { toast.error("Upgrade to Premium or Elite to get AI advice on scholarships!"); return; }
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
    navigate("/advisor", { state: { initialMessage: userMessage, hiddenContext } });
  };

  const countries = useMemo(() =>
    [...new Set(scholarships?.flatMap((s) => s.countries || []))].sort(),
    [scholarships]
  );

  return (
    <div>
      {/* Filters */}
      <div className="border-b border-border/50 bg-background">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("scholarships.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-10 rounded-xl border-border/50 bg-muted/20 text-sm"
              />
            </div>
            <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-[200px] h-10 rounded-xl border-border/50 text-sm">
                <SelectValue placeholder={t("universities.allCountries")} />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                {countries.filter(Boolean).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <p className="text-xs text-muted-foreground font-medium mb-4">
          {scholarships?.length || 0} grant topildi
        </p>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : scholarships && scholarships.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {scholarships.map((scholarship, i) => {
              const isSaved = savedIds?.includes(scholarship.id);
              return (
                <motion.div
                  key={scholarship.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.3 }}
                >
                  <div className="rounded-2xl border border-border/50 bg-card p-5 hover:shadow-lg hover:border-border transition-all duration-300 h-full flex flex-col">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-foreground leading-snug line-clamp-2">{scholarship.name}</h3>
                        <p className="text-xs text-muted-foreground mt-1 truncate">{scholarship.provider}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleSave(scholarship.id)}
                        className={cn("shrink-0 h-8 w-8 rounded-full", isSaved && "text-[hsl(var(--accent))]")}
                      >
                        <Heart className={cn("h-4 w-4", isSaved && "fill-current")} />
                      </Button>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-3">{scholarship.description}</p>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {scholarship.amount_text && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]">
                          {scholarship.amount_text}
                        </span>
                      )}
                      {scholarship.deadline && (
                        <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-muted text-muted-foreground">
                          {format(new Date(scholarship.deadline), "MMM d, yyyy")}
                        </span>
                      )}
                      {scholarship.is_recurring && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[hsl(215,100%,50%)]/10 text-[hsl(215,100%,50%)]">
                          Full Funding
                        </span>
                      )}
                    </div>

                    {/* Countries */}
                    <div className="flex flex-wrap gap-1 mb-3">
                      {scholarship.countries?.slice(0, 3).map((c) => (
                        <span key={c} className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-muted/50 text-muted-foreground">{c}</span>
                      ))}
                      {scholarship.countries && scholarship.countries.length > 3 && (
                        <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-muted/50 text-muted-foreground">+{scholarship.countries.length - 3}</span>
                      )}
                    </div>

                    {scholarship.eligibility && scholarship.eligibility.length > 0 && (
                      <div className="text-[11px] text-muted-foreground bg-muted/20 p-2.5 rounded-xl mb-3">
                        <span className="font-semibold">{t("scholarships.eligibility")}: </span>
                        {scholarship.eligibility.slice(0, 2).join(", ")}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col gap-2 mt-auto pt-2">
                      {scholarship.link && (
                        <Button variant="outline" size="sm" className="w-full rounded-xl h-9 text-xs font-semibold" asChild>
                          <a href={scholarship.link} target="_blank" rel="noopener noreferrer">
                            {t("scholarships.apply")}<ExternalLink className="h-3 w-3 ml-auto" />
                          </a>
                        </Button>
                      )}
                      {isPremium ? (
                        <Button size="sm" className="w-full rounded-xl h-9 text-xs font-semibold bg-foreground text-background hover:bg-foreground/90" onClick={() => handleGetAIAdvice(scholarship as Scholarship)}>
                          <Bot className="h-3.5 w-3.5 mr-1.5" />AI Maslahat
                          <ArrowUpRight className="h-3 w-3 ml-auto" />
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" className="w-full rounded-xl h-9 text-xs font-semibold border-[hsl(45,100%,45%)] text-[hsl(45,100%,45%)] hover:bg-[hsl(45,100%,45%)] hover:text-foreground" asChild>
                          <Link to="/pricing"><Crown className="h-3.5 w-3.5 mr-1.5" />AI Maslahat</Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-muted/30 flex items-center justify-center mx-auto mb-4">
              <Award className="h-7 w-7 text-muted-foreground/40" />
            </div>
            <p className="font-bold text-foreground mb-1">Grantlar topilmadi</p>
            <p className="text-sm text-muted-foreground">{t("scholarships.noScholarships")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
