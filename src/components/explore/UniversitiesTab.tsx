import { useState, useMemo, useCallback, memo, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useNavigate } from "react-router-dom";
import { useUniversities, University } from "@/hooks/useUniversities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, MapPin, Building2, Sparkles, ArrowUpRight, Trophy } from "lucide-react";
import { LogoLoader } from "@/components/LoadingSpinner";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { EntityLogo } from "@/components/explore/EntityLogo";

const UniversityCard = memo(function UniversityCard({
  uni, index, onGetRoadmap, t,
}: { uni: University; index: number; onGetRoadmap: (name: string) => void; t: (key: string) => string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.25), duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="group"
    >
      <div className="relative h-full rounded-3xl bg-card border border-border/50 overflow-hidden transition-all duration-300 hover:border-border hover:shadow-[0_8px_30px_-8px_hsl(var(--foreground)/0.12)]">
        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-secondary/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

        <div className="relative p-5 sm:p-6 flex flex-col h-full">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <EntityLogo
                logoUrl={uni.logo_url}
                name={uni.name}
                variant="university"
                className="h-10 w-10 mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold tracking-tight leading-snug line-clamp-2 text-foreground">
                  {uni.name}
                </h3>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  <span className="truncate">{uni.city}, {uni.country}</span>
                </div>
              </div>
            </div>
            {uni.ranking && (
              <div className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-foreground text-background text-xs font-semibold">
                <Trophy className="h-3 w-3" strokeWidth={2.4} />
                #{uni.ranking}
              </div>
            )}
          </div>

          {/* Tags */}
          {uni.popular_fields && uni.popular_fields.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {uni.popular_fields.slice(0, 3).map((f) => (
                <span
                  key={f}
                  className="text-xs font-medium px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground"
                >
                  {f}
                </span>
              ))}
            </div>
          )}

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-2 mb-5">
            {!!uni.sat_min && uni.sat_min > 0 && (
              <div className="rounded-2xl bg-secondary/60 p-3">
                <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">SAT min</p>
                <p className="font-semibold text-base mt-0.5 text-foreground">{uni.sat_min}+</p>
              </div>
            )}
            {!!uni.ielts_min && uni.ielts_min > 0 && (
              <div className="rounded-2xl bg-secondary/60 p-3">
                <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">IELTS</p>
                <p className="font-semibold text-base mt-0.5 text-foreground">{uni.ielts_min}+</p>
              </div>
            )}
            {!!uni.acceptance_rate && uni.acceptance_rate > 0 && (
              <div className="rounded-2xl bg-secondary/60 p-3">
                <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">Qabul</p>
                <p className="font-semibold text-base mt-0.5 text-foreground">{uni.acceptance_rate}%</p>
              </div>
            )}
            {!!uni.tuition_usd && uni.tuition_usd > 0 && (
              <div className="rounded-2xl bg-secondary/60 p-3">
                <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">To'lov</p>
                <p className="font-semibold text-base mt-0.5 text-foreground">${(uni.tuition_usd / 1000).toFixed(0)}K</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-auto flex flex-col gap-2">
            <button
              onClick={() => onGetRoadmap(uni.name)}
              className="group/btn inline-flex items-center justify-center gap-2 h-10 rounded-full bg-foreground text-background text-sm font-medium tracking-tight transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2.2} />
              <span>Roadmap olish</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" strokeWidth={2.2} />
            </button>
            {uni.website && (
              <a
                href={uni.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 h-9 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
              >
                {t("universities.visitWebsite")}
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.2} />
              </a>
            )}
          </div>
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

  const loadMoreRef = useRef<HTMLDivElement>(null);

  const handleGetRoadmap = useCallback((universityName: string) => {
    const systemPrompt = `Men ${universityName} universitetiga qabul qilinish uchun batafsil va to'liq yo'l xaritasini xohlayman. Mening profil ma'lumotlarim (mamlakat, sinf, qiziqish sohasi, test ballari, maqsadli mamlakatlar va hozirgi faoliyatlarim) asosida quyidagilarni taqdim et:

1. UNIVERSITET HAQIDA: ${universityName} haqida asosiy ma'lumotlar — qabul foizi, ular talabgorlardan nimani kutadi, qabul jarayonining o'ziga xos tomonlari.

2. VAQT JADVALI VA BOSQICHLAR: Hozirdan ariza muddatigacha bo'lgan batafsil oy-oylik yoki semestr-semestrlik harakat rejasi, aniq vazifalar va muddatlar bilan.

3. AKADEMIK TAYYORGARLIK: ${universityName} uchun qanday kurslar, GPA maqsadlari va standartlashtirilgan test ballari kerakligi.

4. FAOLIYATLAR STRATEGIYASI: Mening qiziqish soham uchun ${universityName}ga arizamni ajralib turishi uchun 3-5 ta NOYOB va TA'SIRLI faoliyatlarni tavsiya et. Har bir faoliyat nima uchun qabul komissiyasini hayratga solishini tushuntir.

5. ARIZA KOMPONENTLARI: ${universityName} uchun insho, tavsiya xatlari va intervyu bo'yicha maslahatlar.

6. HAFTALIK VAZIFALAR: Bugundan boshlab bajariladigan amaliy haftalik odatlar va vazifalar.

Bu yo'l xaritasini real, mening profilimga moslashtirilgan va chindan ham foydali qil. Umumiy maslahatlar o'rniga aniq nomlar, resurslar va amaliy qadamlarni ko'rsat.

MUHIM KO'RSATMA:
Yo'l xaritasini bergandan so'ng, "${universityName}ga kirish yo'lida sizga yordam berishdan juda xursandman!" kabi iliq so'zlar bilan tugat. Keyin yo'l xaritasini yanada shaxsiylashtirish uchun 2-3 ta qiziqarli savol ber.`;

    const displayMessage = `${universityName} uchun shaxsiy yo'l xaritasi yaratish`;
    navigate("/advisor", { state: { initialPrompt: systemPrompt, displayMessage, universityName } });
  }, [navigate]);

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
    <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto pb-16">
      {/* Filter card — soft, glassmorphic */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/50 p-3 sm:p-4 mb-6 shadow-sm"
      >
        <div className="flex flex-col lg:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={2.2} />
            <Input
              placeholder={t("universities.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11 h-11 rounded-2xl border-border/50 bg-background/70 text-sm font-medium placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-foreground/20"
            />
          </div>
          <div className="flex gap-2.5">
            <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
              <SelectTrigger className="flex-1 lg:w-[180px] h-11 rounded-2xl border-border/50 bg-background/70 text-sm font-medium">
                <SelectValue placeholder={t("universities.allCountries")} />
              </SelectTrigger>
              <SelectContent className="z-50 bg-popover/95 backdrop-blur-xl border-border/50 rounded-2xl max-h-[50vh]">
                <SelectItem value="all" className="rounded-xl">{t("universities.allCountriesOption")}</SelectItem>
                {countries.filter(Boolean).map((c) => <SelectItem key={c} value={c} className="rounded-xl">{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="flex-1 lg:w-[160px] h-11 rounded-2xl border-border/50 bg-background/70 text-sm font-medium">
                <SelectValue placeholder={t("universities.ranking")} />
              </SelectTrigger>
              <SelectContent className="z-50 bg-popover/95 backdrop-blur-xl border-border/50 rounded-2xl">
                <SelectItem value="ranking" className="rounded-xl">{t("universities.ranking")}</SelectItem>
                <SelectItem value="tuition" className="rounded-xl">{t("universities.tuition")}</SelectItem>
                <SelectItem value="acceptance" className="rounded-xl">{t("universities.acceptanceRate")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </motion.div>

      {/* Result counter */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted-foreground font-medium">
          <span className="text-foreground font-semibold">{filteredUniversities?.length || 0}</span> universitet topildi
        </p>
      </motion.div>

      {isLoading ? (
        <LogoLoader />
      ) : visibleUniversities.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {visibleUniversities.map((uni, i) => (
              <UniversityCard key={uni.id} uni={uni} index={i} onGetRoadmap={handleGetRoadmap} t={t} />
            ))}
          </div>
          {hasMore && (
            <div ref={loadMoreRef} className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
            </div>
          )}
        </>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
          <div className="w-20 h-20 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-5">
            <Building2 className="h-10 w-10 text-muted-foreground/60" strokeWidth={1.8} />
          </div>
          <p className="font-semibold tracking-tight text-lg mb-1.5 text-foreground">Universitetlar topilmadi</p>
          <p className="text-muted-foreground text-sm">{t("universities.noUniversities")}</p>
        </motion.div>
      )}
    </div>
  );
}
