import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useExtracurricularCategories, useExtracurricularIdeas } from "@/hooks/useExtracurriculars";
import { useProfile } from "@/hooks/useProfile";
import { useUniversities } from "@/hooks/useUniversities";
import { useSubscription, useIncrementUsage } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import { Bot, Lightbulb, Clock, TrendingUp, Loader2, Sparkles, GraduationCap, Building2, Lock, Crown } from "lucide-react";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Link } from "react-router-dom";

interface AIAnalysisResult {
  analysis: string;
  universities?: Array<{
    name: string;
    reason: string;
    match_score: string;
  }>;
}

export default function ExtracurricularsPage() {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [userActivities, setUserActivities] = useState("");
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { data: categories } = useExtracurricularCategories();
  const { data: ideas } = useExtracurricularIdeas(selectedCategory || undefined);
  const { profile } = useProfile();
  const { data: universities } = useUniversities();
  const { tier, getLimits, canPerformAction, isLoading: subscriptionLoading } = useSubscription();
  const incrementUsage = useIncrementUsage();

  const limits = getLimits();
  const canAnalyze = canPerformAction("extracurricular_analysis");

  const getIcon = (iconName: string | null): LucideIcon => {
    if (!iconName) return Lightbulb;
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Lightbulb;
  };

  const analyzeActivities = async () => {
    if (!userActivities.trim()) {
      toast.error(t("extracurriculars.enterActivities"));
      return;
    }

    if (!canAnalyze) {
      toast.error(`You've used all ${limits.extracurricular_analysis.max} analyses this month. Upgrade for more!`);
      return;
    }

    setIsAnalyzing(true);
    try {
      // Increment usage first
      await incrementUsage.mutateAsync("extracurricular_analysis");

      // Get user's session token for authenticated request
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Please log in to use AI analysis");
        return;
      }

      // Get university names for context
      const universityList = universities?.slice(0, 20).map(u => u.name).join(", ") || "";

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-advisor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Analyze my extracurricular activities and recommend the BEST universities for my profile. Consider my profile details and activities carefully.

STUDENT PROFILE:
- Field of Study Interest: ${profile?.field_of_study || "Not specified"}
- Target Countries: ${profile?.target_countries?.join(", ") || "Not specified"}
- SAT Score: ${profile?.sat_score || "Not taken"}
- IELTS Score: ${profile?.ielts_score || "Not taken"}
- TOEFL Score: ${profile?.toefl_score || "Not taken"}

MY EXTRACURRICULAR ACTIVITIES:
${userActivities}

AVAILABLE UNIVERSITIES IN OUR DATABASE:
${universityList}

Please provide:
1. **Strengths Analysis**: What makes my extracurriculars stand out?
2. **Areas for Improvement**: What's missing or could be enhanced?
3. **Activity Recommendations**: Specific new activities that would strengthen my profile
4. **University Recommendations**: Based on my activities and profile, list 5 universities that would be the BEST FIT for me. For each university, explain WHY it's a good match based on my extracurriculars.

Format the university recommendations clearly with the university name, match reason, and a match score (Excellent/Good/Fair).`,
            },
          ],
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
        if (response.status === 429) {
          toast.error(t("extracurriculars.rateLimitError"));
          return;
        }
        if (response.status === 402) {
          toast.error(t("extracurriculars.creditsError"));
          return;
        }
        throw new Error("Failed to analyze");
      }

      // Stream the response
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
                if (content) {
                  fullResponse += content;
                  setAiAnalysis({ analysis: fullResponse });
                }
              } catch {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
        }
      }

      setAiAnalysis({ analysis: fullResponse });
    } catch (err) {
      toast.error(t("extracurriculars.analyzeError"));
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getDifficultyColor = (difficulty: string | null) => {
    switch (difficulty) {
      case "beginner":
        return "bg-green-500/10 text-green-600";
      case "intermediate":
        return "bg-yellow-500/10 text-yellow-600";
      case "advanced":
        return "bg-red-500/10 text-red-600";
      default:
        return "";
    }
  };

  const getImpactColor = (impact: string | null) => {
    switch (impact) {
      case "high":
        return "bg-primary/10 text-primary";
      case "medium":
        return "bg-blue-500/10 text-blue-600";
      case "low":
        return "bg-muted text-muted-foreground";
      default:
        return "";
    }
  };

  return (
    <SidebarLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">{t("extracurriculars.title")}</h1>
          <p className="text-muted-foreground">
            {t("extracurriculars.subtitle")}
          </p>
        </div>

        <Tabs defaultValue="analyze" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="analyze" className="gap-2">
              <Bot className="h-4 w-4" />
              {t("extracurriculars.aiAnalysis")}
            </TabsTrigger>
            <TabsTrigger value="ideas" className="gap-2">
              <Lightbulb className="h-4 w-4" />
              {t("extracurriculars.activityIdeas")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analyze">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Usage Info Banner */}
              <div className="lg:col-span-2">
                <Card className={tier === "free" ? "border-amber-500/50 bg-amber-500/5" : "border-primary/50 bg-primary/5"}>
                  <CardContent className="py-3 px-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {tier === "free" ? (
                        <Lock className="h-5 w-5 text-amber-500" />
                      ) : (
                        <Crown className="h-5 w-5 text-primary" />
                      )}
                      <div>
                        <p className="font-medium text-sm">
                          AI Analysis: {limits.extracurricular_analysis.used}/{limits.extracurricular_analysis.max} used this month
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {tier === "free" 
                            ? "Upgrade to Premium for 3 analyses or Elite for 10" 
                            : tier === "premium" 
                              ? "Premium: 3 analyses/month" 
                              : "Elite: 10 analyses/month"}
                        </p>
                      </div>
                    </div>
                    {tier === "free" && (
                      <Link to="/pricing">
                        <Button size="sm" variant="outline" className="gap-2">
                          <Crown className="h-4 w-4" />
                          Upgrade
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Input */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" />
                    {t("extracurriculars.yourActivities")}
                  </CardTitle>
                  <CardDescription>
                    {t("extracurriculars.listActivities")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder={t("extracurriculars.placeholder")}
                    value={userActivities}
                    onChange={(e) => setUserActivities(e.target.value)}
                    className="min-h-[250px]"
                  />
                  <Button
                    onClick={analyzeActivities}
                    disabled={isAnalyzing || !canAnalyze}
                    className="w-full gap-2"
                    size="lg"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t("extracurriculars.analyzing")}
                      </>
                    ) : !canAnalyze ? (
                      <>
                        <Lock className="h-4 w-4" />
                        Limit Reached
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        {t("extracurriculars.analyzeButton")}
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Results */}
              <Card className="overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    {t("extracurriculars.aiResults")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  {aiAnalysis ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="prose prose-sm dark:prose-invert max-w-none"
                    >
                      <div className="whitespace-pre-wrap text-sm leading-relaxed">
                        {aiAnalysis.analysis}
                      </div>
                    </motion.div>
                  ) : (
                    <div className="text-center text-muted-foreground py-16">
                      <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="font-medium mb-1">{t("extracurriculars.enterActivitiesPrompt")}</p>
                      <p className="text-sm">{t("extracurriculars.getRecommendations")}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="ideas">
            <div className="grid lg:grid-cols-4 gap-6">
              {/* Categories */}
              <div className="space-y-2">
                <h3 className="font-medium mb-3">{t("extracurriculars.categories")}</h3>
                {categories?.map((cat) => {
                  const Icon = getIcon(cat.icon);
                  return (
                    <Button
                      key={cat.id}
                      variant={selectedCategory === cat.id ? "secondary" : "ghost"}
                      className="w-full justify-start gap-2"
                      onClick={() => setSelectedCategory(cat.id)}
                    >
                      <Icon className="h-4 w-4" />
                      {cat.name}
                    </Button>
                  );
                })}
              </div>

              {/* Ideas */}
              <div className="lg:col-span-3">
                {selectedCategory ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {ideas?.map((idea, i) => (
                      <motion.div
                        key={idea.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <Card className="h-full">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">{idea.name}</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <p className="text-sm text-muted-foreground">
                              {idea.description}
                            </p>

                            <div className="flex flex-wrap gap-2">
                              {idea.difficulty && (
                                <Badge className={getDifficultyColor(idea.difficulty)}>
                                  {t(`extracurriculars.${idea.difficulty}`)}
                                </Badge>
                              )}
                              {idea.impact_level && (
                                <Badge className={getImpactColor(idea.impact_level)}>
                                  <TrendingUp className="h-3 w-3 mr-1" />
                                  {t(`extracurriculars.${idea.impact_level}`)} {t("extracurriculars.impact")}
                                </Badge>
                              )}
                            </div>

                            {idea.time_commitment && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {idea.time_commitment}
                              </div>
                            )}

                            {idea.resources && idea.resources.length > 0 && (
                              <div className="text-xs">
                                <span className="text-muted-foreground">{t("extracurriculars.resources")}: </span>
                                {idea.resources.join(", ")}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-12">
                    <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>{t("extracurriculars.selectCategory")}</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}
