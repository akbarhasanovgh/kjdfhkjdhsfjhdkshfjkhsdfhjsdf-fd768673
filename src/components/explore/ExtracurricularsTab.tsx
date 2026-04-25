import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useNavigate } from "react-router-dom";
import { useExtracurricularCategories, useExtracurricularIdeas } from "@/hooks/useExtracurriculars";
import { useProfile } from "@/hooks/useProfile";
import { useUniversities } from "@/hooks/useUniversities";
import { useSubscription } from "@/hooks/useSubscription";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Lightbulb, Clock, TrendingUp, Loader2, Sparkles, GraduationCap, Building2, Lock, ArrowUpRight } from "lucide-react";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AIAnalysisResult {
  analysis: string;
}

function formatAIResponse(content: string): string {
  return content
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```\w*\n?/g, '').trim());
}

export default function ExtracurricularsTab() {
  const { t } = useTranslation();
  const pt = usePT("extracurriculars");
  const navigate = useNavigate();
  const [view, setView] = useState<"analyze" | "ideas">("analyze");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [userActivities, setUserActivities] = useState("");
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const queryClient = useQueryClient();

  const { data: categories } = useExtracurricularCategories();
  const { data: ideas } = useExtracurricularIdeas(selectedCategory || undefined);
  const { profile } = useProfile();
  const { data: universities } = useUniversities();
  const { getLimits, canPerformAction } = useSubscription();

  const limits = getLimits();
  const canAnalyze = canPerformAction("extracurricular_analysis");

  const handleGetAIAdvice = (activityName: string, activityDescription: string | null, difficulty: string | null, impactLevel: string | null, timeCommitment: string | null) => {
    const userVisibleMessage = `"${activityName}" faoliyatini boshlashda yordam bering`;
    const hiddenSystemContext = `FAOLIYAT BO'YICHA MASLAHAT SO'ROVI - YASHIRIN KONTEKST:

Foydalanuvchi quyidagi faoliyatni boshlash va muvaffaqiyat qozonish bo'yicha batafsil, amaliy maslahat olmoqchi:

FAOLIYAT MA'LUMOTLARI:
- Nomi: ${activityName}
- Tavsifi: ${activityDescription || "Talaba uchun qo'shimcha faoliyat"}
- Qiyinlik darajasi: ${difficulty || "Ko'rsatilmagan"}
- Ta'sir darajasi: ${impactLevel || "Ko'rsatilmagan"}
- Vaqt sarfi: ${timeCommitment || "Ko'rsatilmagan"}

VAZIFANG:
1. ${activityName} ga qiziqishini tan olib, iliq va rag'batlantiruvchi kirish ber
2. Bu faoliyatni noldan boshlash uchun batafsil BOSQICHMA-BOSQICH QO'LLANMA ber
3. ANIQ va AMALIY maslahatlar kiriting
4. Bu faoliyat universitetga arizani qanday mustahkamlashini tushuntir
5. 2-3 ta O'XSHASH yoki TO'LDIRUVCHI faoliyatlarni taklif et
6. 2-3 ta qiziqarli savol bilan tugat`;

    navigate("/advisor", {
      state: {
        initialMessage: userVisibleMessage,
        hiddenContext: hiddenSystemContext,
        topicName: activityName,
        topicType: "activity",
      },
    });
  };

  const getIcon = (iconName: string | null): LucideIcon => {
    if (!iconName) return Lightbulb;
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Lightbulb;
  };

  const analyzeActivities = async () => {
    if (!userActivities.trim()) { toast.error(t("extracurriculars.enterActivities")); return; }
    if (!canAnalyze) { toast.error(`Bu oy uchun ${limits.extracurricular_analysis.max} ta tahlil imkoniyati tugadi.`); return; }

    setIsAnalyzing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { toast.error("AI tahlildan foydalanish uchun tizimga kiring"); return; }

      const universityList = universities?.slice(0, 20).map((u) => u.name).join(", ") || "";
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-advisor`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          messages: [{
            role: "user",
            content: `Mening faoliyatlarimni tahlil qil va profilimga eng mos universitetlarni tavsiya et.

TALABA PROFILI:
- Qiziqish sohasi: ${profile?.field_of_study || "Ko'rsatilmagan"}
- Maqsadli mamlakatlar: ${profile?.target_countries?.join(", ") || "Ko'rsatilmagan"}
- SAT bali: ${profile?.sat_score || "Topshirilmagan"}
- IELTS bali: ${profile?.ielts_score || "Topshirilmagan"}
- TOEFL bali: ${profile?.toefl_score || "Topshirilmagan"}

MENING FAOLIYATLARIM:
${userActivities}

MA'LUMOTLAR BAZAMIZDAGI UNIVERSITETLAR:
${universityList}

Quyidagilarni taqdim et:
1. Kuchli tomonlar tahlili
2. Yaxshilash kerak bo'lgan sohalar
3. Faoliyat tavsiyanomalar
4. Universitetlar tavsiyanomasi (eng mos 5 ta universitet)`,
          }],
          profile: {
            field_of_study: profile?.field_of_study,
            target_countries: profile?.target_countries,
            sat_score: profile?.sat_score,
            ielts_score: profile?.ielts_score,
            toefl_score: profile?.toefl_score,
          },
        }),
      });

      if (!response.ok) {
        if (response.status === 429) { toast.error(t("extracurriculars.rateLimitError")); return; }
        if (response.status === 402) { toast.error(t("extracurriculars.creditsError")); return; }
        throw new Error("Failed to analyze");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ") && line !== "data: [DONE]") {
              try {
                const data = JSON.parse(line.slice(6));
                const content = data.choices?.[0]?.delta?.content;
                if (content) { fullResponse += content; setAiAnalysis({ analysis: formatAIResponse(fullResponse) }); }
              } catch {}
            }
          }
        }
      }
      setAiAnalysis({ analysis: formatAIResponse(fullResponse) });
    } catch (err) {
      toast.error(t("extracurriculars.analyzeError"));
      console.error(err);
    } finally {
      setIsAnalyzing(false);
      queryClient.invalidateQueries({ queryKey: ["usage"] });
    }
  };

  const getDifficultyStyles = (difficulty: string | null) => {
    switch (difficulty) {
      case "beginner": return "bg-green-brand/15 text-green-brand";
      case "intermediate": return "bg-yellow-brand/20 text-foreground";
      case "advanced": return "bg-coral/15 text-coral";
      default: return "bg-secondary text-secondary-foreground";
    }
  };

  const getImpactStyles = (impact: string | null) => {
    switch (impact) {
      case "high": return "bg-blue-brand/15 text-blue-brand";
      case "medium": return "bg-secondary text-secondary-foreground";
      case "low": return "bg-muted text-muted-foreground";
      default: return "bg-secondary";
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto pb-16">
      {/* Sub-tab segmented control */}
      <div className="mb-6 flex">
        <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/50 shadow-sm">
          {[
            { id: "analyze" as const, label: t("extracurriculars.aiAnalysis"), icon: Bot },
            { id: "ideas" as const, label: t("extracurriculars.activityIdeas"), icon: Lightbulb },
          ].map((tab) => {
            const isActive = view === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setView(tab.id)}
                className={cn(
                  "relative inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium tracking-tight transition-colors duration-200",
                  isActive ? "text-background" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="ecaSubPill"
                    className="absolute inset-0 rounded-full bg-foreground"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <tab.icon className="relative h-4 w-4" strokeWidth={2.2} />
                <span className="relative">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {view === "analyze" ? (
          <motion.div
            key="analyze"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {/* Usage banner */}
            <div className="rounded-3xl bg-gradient-to-br from-blue-brand/10 via-card to-card border border-border/50 p-5 sm:p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-brand/15 flex items-center justify-center shrink-0">
                <Sparkles className="h-6 w-6 text-blue-brand" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <p className="font-semibold tracking-tight text-foreground">
                  {limits.ai_requests.used}/{limits.ai_requests.max} AI so'rov ishlatildi
                </p>
                <p className="text-sm text-muted-foreground mt-0.5">Barcha AI funksiyalar uchun yagona limit</p>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              {/* Input card */}
              <div className="rounded-3xl bg-card border border-border/50 overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-border/50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-brand/15 flex items-center justify-center">
                    <GraduationCap className="h-5 w-5 text-blue-brand" strokeWidth={2.2} />
                  </div>
                  <div>
                    <h3 className="font-semibold tracking-tight text-foreground">{t("extracurriculars.yourActivities")}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{t("extracurriculars.listActivities")}</p>
                  </div>
                </div>
                <div className="p-5 sm:p-6 space-y-4">
                  <Textarea
                    placeholder={t("extracurriculars.placeholder")}
                    value={userActivities}
                    onChange={(e) => setUserActivities(e.target.value)}
                    className="min-h-[220px] rounded-2xl border-border/50 bg-background/70 text-sm resize-none focus-visible:ring-1 focus-visible:ring-foreground/20"
                  />
                  <button
                    onClick={analyzeActivities}
                    disabled={isAnalyzing || !canAnalyze}
                    className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-full bg-foreground text-background text-sm font-medium tracking-tight transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {isAnalyzing ? (
                      <><Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />{t("extracurriculars.analyzing")}</>
                    ) : !canAnalyze ? (
                      <><Lock className="h-4 w-4" strokeWidth={2.2} />Cheklov tugadi</>
                    ) : (
                      <><Sparkles className="h-4 w-4" strokeWidth={2.2} />{t("extracurriculars.analyzeButton")}</>
                    )}
                  </button>
                </div>
              </div>

              {/* Results card */}
              <div className="rounded-3xl bg-card border border-border/50 overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-border/50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-coral/15 flex items-center justify-center">
                    <Building2 className="h-5 w-5 text-coral" strokeWidth={2.2} />
                  </div>
                  <h3 className="font-semibold tracking-tight text-foreground">{t("extracurriculars.aiResults")}</h3>
                </div>
                <div className="p-5 sm:p-6">
                  {aiAnalysis ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="prose prose-sm max-w-none">
                      <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{aiAnalysis.analysis}</div>
                    </motion.div>
                  ) : (
                    <div className="text-center text-muted-foreground py-12">
                      <div className="w-16 h-16 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-4">
                        <Building2 className="h-8 w-8 opacity-60" strokeWidth={1.8} />
                      </div>
                      <p className="font-semibold tracking-tight mb-1 text-foreground">{t("extracurriculars.enterActivitiesPrompt")}</p>
                      <p className="text-sm">{t("extracurriculars.getRecommendations")}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="ideas"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
              {/* Categories */}
              <div className="space-y-2">
                <h3 className="font-semibold tracking-tight text-sm mb-3 text-foreground px-2">{t("extracurriculars.categories")}</h3>
                <div className="flex flex-nowrap overflow-x-auto scrollbar-hide gap-2 pb-2 -mx-1 px-1 lg:flex-col lg:flex-wrap lg:overflow-visible lg:pb-0 lg:mx-0 lg:px-0">
                  {categories?.map((cat) => {
                    const Icon = getIcon(cat.icon);
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={cn(
                          "inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-medium tracking-tight shrink-0 transition-all duration-200",
                          isSelected
                            ? "bg-foreground text-background"
                            : "bg-card border border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={2.2} />
                        <span className="truncate">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ideas grid */}
              <div className="lg:col-span-3">
                {selectedCategory ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {ideas?.map((idea, i) => (
                      <motion.div
                        key={idea.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.04, 0.3), duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{ y: -4 }}
                        className="group"
                      >
                        <div className="relative h-full rounded-3xl bg-card border border-border/50 overflow-hidden transition-all duration-300 hover:border-border hover:shadow-[0_8px_30px_-8px_hsl(var(--foreground)/0.12)]">
                          <div className="p-5 sm:p-6 flex flex-col h-full">
                            <h4 className="text-base font-semibold tracking-tight text-foreground mb-2 line-clamp-2">{idea.name}</h4>
                            {idea.description && (
                              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 mb-4">{idea.description}</p>
                            )}

                            <div className="flex flex-wrap gap-1.5 mb-3">
                              {idea.difficulty && (
                                <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", getDifficultyStyles(idea.difficulty))}>
                                  {t(`extracurriculars.${idea.difficulty}`)}
                                </span>
                              )}
                              {idea.impact_level && (
                                <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full", getImpactStyles(idea.impact_level))}>
                                  <TrendingUp className="h-3 w-3" strokeWidth={2.4} />
                                  {t(`extracurriculars.${idea.impact_level}`)} ta'sir
                                </span>
                              )}
                            </div>

                            {idea.time_commitment && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
                                <Clock className="h-3 w-3" strokeWidth={2.2} />
                                {idea.time_commitment}
                              </div>
                            )}

                            {idea.resources && idea.resources.length > 0 && (
                              <div className="text-xs text-muted-foreground mb-4 line-clamp-2">
                                <span className="font-semibold text-foreground">{t("extracurriculars.resources")}: </span>
                                {idea.resources.join(", ")}
                              </div>
                            )}

                            <button
                              onClick={() => handleGetAIAdvice(idea.name, idea.description, idea.difficulty, idea.impact_level, idea.time_commitment)}
                              className="group/btn mt-auto inline-flex items-center justify-center gap-2 h-10 rounded-full bg-foreground text-background text-sm font-medium tracking-tight transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                            >
                              <Sparkles className="h-4 w-4" strokeWidth={2.2} />
                              <span>Maslahat olish</span>
                              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" strokeWidth={2.2} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 rounded-3xl bg-card/40 border border-border/50">
                    <div className="w-20 h-20 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-5">
                      <Lightbulb className="h-10 w-10 text-muted-foreground/60" strokeWidth={1.8} />
                    </div>
                    <p className="font-semibold tracking-tight text-lg mb-1.5 text-foreground">Kategoriyani tanlang</p>
                    <p className="text-muted-foreground text-sm">{t("extracurriculars.selectCategory")}</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
