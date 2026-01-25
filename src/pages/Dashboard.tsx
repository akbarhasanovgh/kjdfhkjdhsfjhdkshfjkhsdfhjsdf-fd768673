import { useTranslation } from "react-i18next";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useUniversities } from "@/hooks/useUniversities";
import { useLearningProgressStats } from "@/hooks/useLearningProgress";
import { useSubscription } from "@/hooks/useSubscription";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Brain, GraduationCap, Target, User, PlayCircle, Clock, CheckCircle2, BookOpen, Crown, Sparkles, Code, MessageSquare, NotebookPen } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { t } = useTranslation();
  const { profile, isLoading } = useProfile();
  const { data: universities } = useUniversities();
  const { data: progressStats, isLoading: loadingProgress } = useLearningProgressStats();
  const { tier, getLimits, isLoading: subscriptionLoading } = useSubscription();

  const limits = getLimits();

  if (isLoading) {
    return <Layout><div className="flex items-center justify-center min-h-[60vh]">{t("common.loading")}</div></Layout>;
  }

  const completionItems = [
    { label: t("profile.country"), done: !!profile?.country },
    { label: t("profile.fieldOfStudy"), done: !!profile?.field_of_study },
    { label: t("profile.targetCountries"), done: (profile?.target_countries?.length || 0) > 0 },
    { label: t("profile.testScores"), done: !!profile?.sat_score || !!profile?.ielts_score },
  ];
  const completion = completionItems.filter(i => i.done).length / completionItems.length * 100;

  // Format hours from minutes
  const formatHours = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <Layout>
      <div className="container py-12 px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold mb-2">
            {t("dashboard.welcome")}{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-muted-foreground mb-8">{t("dashboard.subtitle")}</p>

          {/* Profile Stats */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <User className="w-4 h-4" /> {t("nav.profile")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Math.round(completion)}%</div>
                <p className="text-xs text-muted-foreground">{t("dashboard.complete")}</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" /> {t("nav.universities")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{universities?.length || 0}</div>
                <p className="text-xs text-muted-foreground">{t("dashboard.available")}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Target className="w-4 h-4" /> {t("dashboard.target")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{profile?.target_countries?.length || 0}</div>
                <p className="text-xs text-muted-foreground">{t("dashboard.countries")}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Brain className="w-4 h-4" /> {t("nav.advisor")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Link to="/advisor">
                  <Button size="sm" className="w-full">{t("dashboard.startChat")}</Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Subscription Info */}
          <Card className="mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Crown className={`w-5 h-5 ${tier === "elite" ? "text-amber-500" : tier === "premium" ? "text-primary" : "text-muted-foreground"}`} />
                  Your Subscription
                </CardTitle>
                <Badge variant={tier === "elite" ? "default" : tier === "premium" ? "secondary" : "outline"} className="capitalize">
                  {tier === "elite" && <Sparkles className="w-3 h-3 mr-1" />}
                  {tier}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {/* AI Requests */}
                <div className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    <span className="text-xs text-muted-foreground">AI Advisor</span>
                  </div>
                  <div className="text-lg font-bold">
                    {limits.ai_requests.used}/{limits.ai_requests.max}
                  </div>
                  <Progress 
                    value={(limits.ai_requests.used / limits.ai_requests.max) * 100} 
                    className="h-1 mt-1" 
                  />
                </div>

                {/* Notes Created */}
                <div className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <NotebookPen className="h-4 w-4 text-green-600" />
                    <span className="text-xs text-muted-foreground">Notes</span>
                  </div>
                  <div className="text-lg font-bold">
                    {limits.notes_created.used}/{limits.notes_created.max}
                  </div>
                  <Progress 
                    value={(limits.notes_created.used / limits.notes_created.max) * 100} 
                    className="h-1 mt-1" 
                  />
                </div>

                {/* Extracurricular Analysis */}
                <div className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <span className="text-xs text-muted-foreground">EC Analysis</span>
                  </div>
                  <div className="text-lg font-bold">
                    {limits.extracurricular_analysis.used}/{limits.extracurricular_analysis.max}
                  </div>
                  <Progress 
                    value={(limits.extracurricular_analysis.used / limits.extracurricular_analysis.max) * 100} 
                    className="h-1 mt-1" 
                  />
                </div>

                {/* Code Compiler */}
                <div className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <Code className="h-4 w-4 text-blue-500" />
                    <span className="text-xs text-muted-foreground">Code Compiler</span>
                  </div>
                  <div className="text-lg font-bold">
                    {tier === "premium" || tier === "elite" ? (
                      <span className="text-green-600">Unlocked</span>
                    ) : (
                      <span className="text-muted-foreground">Locked</span>
                    )}
                  </div>
                </div>
              </div>

              {tier === "free" && (
                <div className="text-center pt-2 border-t">
                  <p className="text-sm text-muted-foreground mb-3">
                    Upgrade to unlock more features and higher limits
                  </p>
                  <Link to="/pricing">
                    <Button className="gap-2">
                      <Crown className="h-4 w-4" />
                      Upgrade Now
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                Learning Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingProgress ? (
                <div className="text-center py-8 text-muted-foreground">Loading progress...</div>
              ) : (
                <div className="space-y-6">
                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Overall Completion</span>
                      <span className="font-medium">{progressStats?.overallCompletionPercent || 0}%</span>
                    </div>
                    <Progress value={progressStats?.overallCompletionPercent || 0} className="h-3" />
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        <span className="text-sm text-muted-foreground">Courses Completed</span>
                      </div>
                      <div className="text-2xl font-bold">{progressStats?.totalCoursesCompleted || 0}</div>
                    </div>
                    
                    <div className="p-4 rounded-lg bg-accent/5 border border-accent/10">
                      <div className="flex items-center gap-2 mb-2">
                        <PlayCircle className="h-4 w-4 text-accent" />
                        <span className="text-sm text-muted-foreground">Videos Completed</span>
                      </div>
                      <div className="text-2xl font-bold">{progressStats?.totalVideosCompleted || 0}</div>
                    </div>
                    
                    <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="h-4 w-4 text-green-600" />
                        <span className="text-sm text-muted-foreground">Time Spent</span>
                      </div>
                      <div className="text-2xl font-bold">{formatHours(progressStats?.totalWatchedMinutes || 0)}</div>
                    </div>
                    
                    <div className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/10">
                      <div className="flex items-center gap-2 mb-2">
                        <BookOpen className="h-4 w-4 text-amber-600" />
                        <span className="text-sm text-muted-foreground">In Progress</span>
                      </div>
                      <div className="text-2xl font-bold">{progressStats?.coursesInProgress || 0}</div>
                    </div>
                  </div>

                  {/* CTA */}
                  {(progressStats?.totalVideosCompleted || 0) === 0 && (
                    <div className="text-center py-4">
                      <p className="text-muted-foreground mb-3">Start learning to track your progress!</p>
                      <Link to="/learning/study">
                        <Button>
                          <PlayCircle className="h-4 w-4 mr-2" />
                          Go to Study Hub
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {completion < 100 && (
            <Card className="mb-8">
              <CardContent className="pt-6">
                <p className="mb-4">{t("dashboard.completeProfile")}</p>
                <Link to="/profile"><Button>{t("profile.completeProfile")}</Button></Link>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>
    </Layout>
  );
}
