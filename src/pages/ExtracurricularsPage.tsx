import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useExtracurricularCategories, useExtracurricularIdeas } from "@/hooks/useExtracurriculars";
import { useProfile } from "@/hooks/useProfile";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import { Bot, Lightbulb, Clock, TrendingUp, Loader2, Sparkles } from "lucide-react";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function ExtracurricularsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [userActivities, setUserActivities] = useState("");
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { data: categories } = useExtracurricularCategories();
  const { data: ideas } = useExtracurricularIdeas(selectedCategory || undefined);
  const { profile } = useProfile();

  const getIcon = (iconName: string | null): LucideIcon => {
    if (!iconName) return Lightbulb;
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Lightbulb;
  };

  const analyzeActivities = async () => {
    if (!userActivities.trim()) {
      toast.error("Please enter your extracurricular activities");
      return;
    }

    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-advisor", {
        body: {
          messages: [
            {
              role: "user",
              content: `Please analyze my extracurricular activities and provide specific recommendations for improvement. Consider my profile: Field of study: ${profile?.field_of_study || "Not specified"}, Target countries: ${profile?.target_countries?.join(", ") || "Not specified"}.

My current activities:
${userActivities}

Please provide:
1. Strengths of my current activities
2. Areas for improvement
3. Specific recommendations for new activities that would complement my profile
4. How to make my activities more impactful for university applications`,
            },
          ],
        },
      });

      if (error) throw error;
      setAiAnalysis(data.response);
    } catch (err) {
      toast.error("Failed to analyze activities. Please try again.");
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
          <h1 className="text-3xl font-bold mb-2">Extracurriculars</h1>
          <p className="text-muted-foreground">
            Get AI-powered analysis and discover impactful activities
          </p>
        </div>

        <Tabs defaultValue="analyze" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="analyze" className="gap-2">
              <Bot className="h-4 w-4" />
              AI Analysis
            </TabsTrigger>
            <TabsTrigger value="ideas" className="gap-2">
              <Lightbulb className="h-4 w-4" />
              Activity Ideas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analyze">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Input */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Your Extracurricular Activities</CardTitle>
                  <CardDescription>
                    List your current activities and get personalized recommendations
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="Enter your extracurricular activities here...

Example:
- President of Debate Club (2 years)
- Volunteer at local food bank (100+ hours)
- Personal blog about technology
- Varsity basketball team member"
                    value={userActivities}
                    onChange={(e) => setUserActivities(e.target.value)}
                    className="min-h-[200px]"
                  />
                  <Button
                    onClick={analyzeActivities}
                    disabled={isAnalyzing}
                    className="w-full gap-2"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Analyze with AI
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Results */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    AI Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {aiAnalysis ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="prose prose-sm dark:prose-invert max-w-none"
                    >
                      <div className="whitespace-pre-wrap text-sm">{aiAnalysis}</div>
                    </motion.div>
                  ) : (
                    <div className="text-center text-muted-foreground py-12">
                      <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Enter your activities and click "Analyze with AI"</p>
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
                <h3 className="font-medium mb-3">Categories</h3>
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
                                  {idea.difficulty}
                                </Badge>
                              )}
                              {idea.impact_level && (
                                <Badge className={getImpactColor(idea.impact_level)}>
                                  <TrendingUp className="h-3 w-3 mr-1" />
                                  {idea.impact_level} impact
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
                                <span className="text-muted-foreground">Resources: </span>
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
                    <p>Select a category to see activity ideas</p>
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
