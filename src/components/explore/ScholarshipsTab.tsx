import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import { useScholarships, useSavedScholarships, useSaveScholarship } from "@/hooks/useScholarships";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";

import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { format } from "date-fns";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { ArrowSquareOut, ArrowSquareUpRight, Calendar, Crown, CurrencyDollar, Heart, MagnifyingGlass, MapPin, Robot, Trophy } from "@phosphor-icons/react";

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
- Maslahatdan so'ng, yanada shaxsiylashtirish uchun 2-3 ta aniq savol ber
- Talabani to'g'ri tayyorgarlik bilan bu grantni yutishi mumkinligiga ishontir`;

    const userMessage = `${scholarship.name} granti haqida ma'lumot bering va qanday muvaffaqiyatli ariza berish mumkin?`;
    navigate("/advisor", { state: { initialMessage: userMessage, hiddenContext } });
  };

  const countries = useMemo(() =>
    [...new Set(scholarships?.flatMap((s) => s.countries || []))].sort(),
    [scholarships]
  );

  return (
    <div>
      {/* Filters */}
      <div className="border-b-2 border-foreground bg-secondary">
        <div className="p-4 sm:p-6 max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <MagnifyingGlass className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input placeholder={t("scholarships.searchPlaceholder")} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12 h-12 text-base" />
            </div>
            <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-[200px] h-12">
                <SelectValue placeholder={t("universities.allCountries")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
                {countries.filter(Boolean).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </motion.div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-6">
          <p className="text-sm text-muted-foreground font-bold uppercase tracking-wide">
            {scholarships?.length || 0} grant topildi
          </p>
        </motion.div>

        {isLoading ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-secondary flex items-center justify-center mx-auto mb-4 animate-pulse">
              <Trophy className="h-8 w-8 opacity-50" />
            </div>
            <p className="text-muted-foreground">{t("common.loading")}</p>
          </div>
        ) : scholarships && scholarships.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {scholarships.map((scholarship, i) => {
              const isSaved = savedIds?.includes(scholarship.id);
              return (
                <motion.div key={scholarship.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.4 }} whileHover={{ y: -6 }}>
                  <Card className="h-full group hover:shadow-brutal transition-all duration-300">
                    <CardHeader className="pb-3 p-5 border-b-2 border-foreground/10">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base font-bold uppercase tracking-tight leading-snug line-clamp-2">{scholarship.name}</CardTitle>
                          <p className="text-sm text-muted-foreground mt-1 truncate">{scholarship.provider}</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => handleSave(scholarship.id)} className={cn("shrink-0 h-10 w-10", isSaved && "text-coral")}>
                          <Heart className={cn("h-5 w-5", isSaved && "fill-current")} />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 p-5">
                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{scholarship.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {scholarship.amount_text && <Badge className="bg-green-brand text-white gap-1"><CurrencyDollar className="h-3 w-3" />{scholarship.amount_text}</Badge>}
                        {scholarship.deadline && <Badge variant="outline" className="gap-1"><Calendar className="h-3 w-3" />{format(new Date(scholarship.deadline), "MMM d, yyyy")}</Badge>}
                        {scholarship.is_recurring && <Badge className="bg-accent text-white">To'liq moliyalashtirish</Badge>}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {scholarship.countries?.slice(0, 3).map((c) => <Badge key={c} variant="secondary" className="text-xs gap-1"><MapPin className="h-2.5 w-2.5" />{c}</Badge>)}
                        {scholarship.countries && scholarship.countries.length > 3 && <Badge variant="secondary" className="text-xs">+{scholarship.countries.length - 3}</Badge>}
                      </div>
                      {scholarship.eligibility && scholarship.eligibility.length > 0 && (
                        <div className="text-xs text-muted-foreground bg-secondary p-3 border-2 border-foreground/10">
                          <span className="font-bold uppercase tracking-wide">{t("scholarships.eligibility")}: </span>
                          {scholarship.eligibility.slice(0, 2).join(", ")}
                        </div>
                      )}
                      <div className="flex flex-col gap-2 pt-2">
                        {scholarship.link && (
                          <Button variant="outline" size="sm" className="w-full group/btn" asChild>
                            <a href={scholarship.link} target="_blank" rel="noopener noreferrer">
                              {t("scholarships.apply")}<ArrowSquareOut className="h-3.5 w-3.5 ml-auto" />
                            </a>
                          </Button>
                        )}
                        <Button size="sm" className="w-full group/btn" onClick={() => handleGetAIAdvice(scholarship as Scholarship)}>
                            <Robot className="h-4 w-4 mr-2" />MASLAHAT OLISH
                            <ArrowSquareUpRight className="h-3 w-3 ml-auto transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                          </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
              <Trophy className="h-10 w-10 opacity-50" />
            </div>
            <p className="font-bold uppercase tracking-tight text-lg mb-2">Grantlar topilmadi</p>
            <p className="text-muted-foreground">{t("scholarships.noScholarships")}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
