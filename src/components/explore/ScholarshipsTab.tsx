import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useScholarships, useSavedScholarships, useSaveScholarship } from "@/hooks/useScholarships";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, Heart, Calendar, DollarSign, MapPin, Award, Bot, ArrowUpRight, Sparkles } from "lucide-react";
import { SeasonalIcon } from "@/components/SeasonalIcon";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { format } from "date-fns";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { EntityLogo } from "@/components/explore/EntityLogo";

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
  logo_url: string | null;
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

  const handleSave = (scholarshipId: string) => {
    if (!user) { toast.error(t("auth.signIn")); return; }
    const isSaved = savedIds?.includes(scholarshipId);
    toggleSave({ scholarshipId, save: !isSaved });
    toast.success(isSaved ? t("scholarships.saved") : t("scholarships.save"));
  };

  const handleGetAIAdvice = (scholarship: Scholarship) => {
    const hiddenContext = `Sen grant arizalari bo'yicha mutaxassissan. Talaba quyidagi grant haqida batafsil maslahat olmoqchi.

GRANT MA'LUMOTLARI:
- Nomi: ${scholarship.name}
- Tashkilot: ${scholarship.provider}
- Miqdori: ${scholarship.amount_text || "Ko'rsatilmagan"}
- Muddat: ${scholarship.deadline ? format(new Date(scholarship.deadline), "d MMMM, yyyy") : "Aniqlanmagan"}
- Mamlakatlar: ${scholarship.countries?.join(", ") || "Turli"}
- Yo'nalishlar: ${scholarship.majors?.join(", ") || "Barcha yo'nalishlar"}
- Talablar: ${scholarship.eligibility?.join("; ") || "Rasmiy saytga qarang"}
- Tavsif: ${scholarship.description || "Tavsif mavjud emas"}
- To'liq moliyalashtirish: ${scholarship.is_recurring ? "Ha" : "Yo'q"}

VAZIFANG:
1. Bu grant haqida qisqa va qiziqarli umumiy ko'rinish ber
2. Asosiy talablarni batafsil tushuntir
3. Ariza berish uchun bosqichma-bosqich strategiya va vaqt jadvali ber
4. Arizani ajralib turishi uchun 3-5 ta maxsus maslahat ber (aniq va amaliy)
5. Arizachilar yo'l qo'yadigan keng tarqalgan xatolar va ulardan qanday qochish kerakligini ayt
6. Insho talab qilinsa, nimani ta'kidlash kerakligi bo'yicha aniq maslahat ber
7. Arizaning zaif tomonlarini qanday mustahkamlash mumkinligini taklif et

QOIDALAR:
- Ishchan lekin professional bo'l
- Faqat oddiy matn ishlat, ** yoki ## ishlatma
- Raqamli ro'yxat va tireler ishlat
- Maslahatdan so'ng, yanada shaxsiylashtirish uchun 2-3 ta aniq savol ber`;

    const userMessage = `${scholarship.name} granti haqida ma'lumot bering va qanday muvaffaqiyatli ariza berish mumkin?`;
    navigate("/advisor", {
      state: {
        initialMessage: userMessage,
        hiddenContext,
        topicName: scholarship.name,
        topicType: "scholarship",
      },
    });
  };

  const countries = useMemo(() =>
    [...new Set(scholarships?.flatMap((s) => s.countries || []))].sort(),
    [scholarships]
  );

  return (
    <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto pb-16">
      {/* Filter bar */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/50 p-3 sm:p-4 mb-6 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={2.2} />
            <Input
              placeholder={t("scholarships.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11 h-11 rounded-2xl border-border/50 bg-background/70 text-sm font-medium placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-foreground/20"
            />
          </div>
          <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-[200px] h-11 rounded-2xl border-border/50 bg-background/70 text-sm font-medium">
              <SelectValue placeholder={t("universities.allCountries")} />
            </SelectTrigger>
            <SelectContent className="z-50 bg-popover/95 backdrop-blur-xl border-border/50 rounded-2xl">
              <SelectItem value="all" className="rounded-xl">{t("universities.allCountriesOption")}</SelectItem>
              {countries.filter(Boolean).map((c) => <SelectItem key={c} value={c} className="rounded-xl">{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Counter */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mb-5">
        <p className="text-sm text-muted-foreground font-medium">
          <span className="text-foreground font-semibold">{scholarships?.length || 0}</span> grant topildi
        </p>
      </motion.div>

      {isLoading ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Award className="h-8 w-8 text-muted-foreground/60" strokeWidth={1.8} />
          </div>
          <p className="text-muted-foreground text-sm">{t("common.loading")}</p>
        </div>
      ) : scholarships && scholarships.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {scholarships.map((scholarship, i) => {
            const isSaved = savedIds?.includes(scholarship.id);
            return (
              <motion.div
                key={scholarship.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.025, 0.3), duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -4 }}
                className="group"
              >
                <div className="relative h-full rounded-3xl bg-card border border-border/50 overflow-hidden transition-all duration-300 hover:border-border hover:shadow-[0_8px_30px_-8px_hsl(var(--foreground)/0.12)]">
                  <div className="absolute inset-0 bg-gradient-to-br from-secondary/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                  <div className="relative p-5 sm:p-6 flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <EntityLogo
                          logoUrl={scholarship.logo_url}
                          name={scholarship.name}
                          variant="scholarship"
                          className="h-10 w-10 mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-semibold tracking-tight leading-snug line-clamp-2 text-foreground">
                            {scholarship.name}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1 truncate">{scholarship.provider}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleSave(scholarship.id)}
                        className={cn(
                          "shrink-0 h-9 w-9 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95",
                          isSaved ? "bg-coral/15 text-coral" : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                        )}
                        aria-label="Save"
                      >
                        <Heart className={cn("h-4 w-4", isSaved && "fill-current")} strokeWidth={2.2} />
                      </button>
                    </div>

                    {scholarship.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                        {scholarship.description}
                      </p>
                    )}

                    {/* Pills */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {scholarship.amount_text && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-green-brand/15 text-green-brand">
                          <DollarSign className="h-3 w-3" strokeWidth={2.4} />
                          {scholarship.amount_text}
                        </span>
                      )}
                      {scholarship.deadline && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground">
                          <Calendar className="h-3 w-3" strokeWidth={2.2} />
                          {format(new Date(scholarship.deadline), "MMM d, yyyy")}
                        </span>
                      )}
                      {scholarship.is_recurring && (
                        <span className="inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full bg-accent/15 text-accent">
                          To'liq moliyalashtirish
                        </span>
                      )}
                    </div>

                    {/* Country tags */}
                    {scholarship.countries && scholarship.countries.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {scholarship.countries.slice(0, 3).map((c) => (
                          <span key={c} className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-secondary/60 text-muted-foreground">
                            <MapPin className="h-2.5 w-2.5" strokeWidth={2.4} />
                            {c}
                          </span>
                        ))}
                        {scholarship.countries.length > 3 && (
                          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-secondary/60 text-muted-foreground">
                            +{scholarship.countries.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {scholarship.eligibility && scholarship.eligibility.length > 0 && (
                      <div className="text-xs text-muted-foreground rounded-2xl bg-secondary/60 p-3 mb-4">
                        <span className="font-semibold text-foreground">{t("scholarships.eligibility")}: </span>
                        {scholarship.eligibility.slice(0, 2).join(", ")}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-auto flex flex-col gap-2">
                      <button
                        onClick={() => handleGetAIAdvice(scholarship as Scholarship)}
                        className="group/btn inline-flex items-center justify-center gap-2 h-10 rounded-full bg-foreground text-background text-sm font-medium tracking-tight transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <SeasonalIcon className="h-4 w-4 transition-transform duration-300 group-hover/btn:rotate-[18deg]" strokeWidth={2.2} />
                        <span>Maslahat olish</span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" strokeWidth={2.2} />
                      </button>
                      {scholarship.link && (
                        <a
                          href={scholarship.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 h-9 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                        >
                          {t("scholarships.apply")}
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.2} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
          <div className="w-20 h-20 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-5">
            <Award className="h-10 w-10 text-muted-foreground/60" strokeWidth={1.8} />
          </div>
          <p className="font-semibold tracking-tight text-lg mb-1.5 text-foreground">Grantlar topilmadi</p>
          <p className="text-muted-foreground text-sm">{t("scholarships.noScholarships")}</p>
        </motion.div>
      )}
    </div>
  );
}
