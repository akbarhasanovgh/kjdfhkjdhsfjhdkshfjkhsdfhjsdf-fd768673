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
import { ReadinessScore } from "@/components/dashboard/ReadinessScore";
import { 
  GraduationCap, 
  Target, 
  User, 
  PlayCircle, 
  Clock, 
  CheckCircle2, 
  BookOpen, 
  Crown, 
  Sparkles, 
  Code, 
  MessageSquare, 
  NotebookPen,
  ArrowRight,
  Globe,
  TrendingUp
} from "lucide-react";
import { motion } from "framer-motion";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export default function Dashboard() {
  const { t } = useTranslation();
  const { profile, isLoading } = useProfile();
  const { data: universities } = useUniversities();
  const { data: progressStats, isLoading: loadingProgress } = useLearningProgressStats();
  const { tier, getLimits } = useSubscription();

  const limits = getLimits();

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-muted-foreground text-sm">Loading your dashboard...</span>
          </div>
        </div>
      </Layout>
    );
  }

  const completionItems = [
    { label: t("profile.country"), done: !!profile?.country },
    { label: t("profile.fieldOfStudy"), done: !!profile?.field_of_study },
    { label: t("profile.targetCountries"), done: (profile?.target_countries?.length || 0) > 0 },
    { label: t("profile.testScores"), done: !!profile?.sat_score || !!profile?.ielts_score },
  ];
  const completion = completionItems.filter(i => i.done).length / completionItems.length * 100;

  const formatHours = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const getTierIcon = () => {
    if (tier === "elite") return <Sparkles className="w-4 h-4 text-amber-500" />;
    if (tier === "premium") return <Crown className="w-4 h-4 text-primary" />;
    return null;
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-b from-background via-background to-secondary/20">
        <div className="container py-6 sm:py-8 md:py-12 px-4 max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            {/* Header */}
            <motion.div variants={fadeInUp} className="mb-6 sm:mb-8">
              <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">
                  {t("dashboard.welcome")}{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
                </h1>
                {getTierIcon()}
              </div>
              <p className="text-sm sm:text-base text-muted-foreground">{t("dashboard.subtitle")}</p>
            </motion.div>

            {/* Readiness Score - Featured */}
            <motion.div variants={fadeInUp} className="mb-6 sm:mb-8">
              <ReadinessScore
                satScore={profile?.sat_score}
                ieltsScore={profile?.ielts_score}
                toeflScore={profile?.toefl_score}
                hasExtracurriculars={(profile?.extracurriculars?.length || 0) > 0}
                profileCompletion={completion}
              />
            </motion.div>

            {/* Quick Stats Grid */}
            <motion.div variants={fadeInUp} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
              <Card className="group hover:shadow-md transition-all duration-200 border-border/50">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0">
                      <User className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg sm:text-2xl font-bold">{Math.round(completion)}%</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Profile Complete</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-md transition-all duration-200 border-border/50">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-accent/10 text-accent group-hover:bg-accent group-hover:text-accent-foreground transition-colors shrink-0">
                      <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg sm:text-2xl font-bold">{universities?.length || 0}</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Universities</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-md transition-all duration-200 border-border/50">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white transition-colors shrink-0">
                      <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg sm:text-2xl font-bold">{profile?.target_countries?.length || 0}</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Target Countries</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Link to="/advisor" className="block">
                <Card className="group hover:shadow-md transition-all duration-200 border-border/50 h-full cursor-pointer hover:border-primary/30">
                  <CardContent className="p-3 sm:p-4 h-full flex items-center">
                    <div className="flex items-center gap-2 sm:gap-3 w-full">
                      <div className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-violet-500/10 text-violet-600 group-hover:bg-violet-500 group-hover:text-white transition-colors shrink-0">
                        <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs sm:text-sm">AI Advisor</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Get guidance</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 hidden sm:block" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            {/* Two Column Layout */}
            <div className="grid lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
              {/* Subscription Status */}
              <motion.div variants={fadeInUp} className="lg:col-span-1">
                <Card className="h-full border-border/50">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <Crown className={`w-4 h-4 ${tier === "elite" ? "text-amber-500" : tier === "premium" ? "text-primary" : "text-muted-foreground"}`} />
                        Subscription
                      </CardTitle>
                      <Badge 
                        variant={tier === "elite" ? "default" : tier === "premium" ? "secondary" : "outline"} 
                        className="capitalize text-xs"
                      >
                        {tier}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Usage Items */}
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <MessageSquare className="h-3.5 w-3.5 text-primary" />
                            <span className="text-muted-foreground">AI Advisor</span>
                          </div>
                          <span className="font-medium text-xs">
                            {limits.ai_requests.used}/{limits.ai_requests.max}
                          </span>
                        </div>
                        <Progress 
                          value={(limits.ai_requests.used / limits.ai_requests.max) * 100} 
                          className="h-1.5" 
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <NotebookPen className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-muted-foreground">Notes</span>
                          </div>
                          <span className="font-medium text-xs">
                            {limits.notes_created.used}/{limits.notes_created.max}
                          </span>
                        </div>
                        <Progress 
                          value={(limits.notes_created.used / limits.notes_created.max) * 100} 
                          className="h-1.5" 
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
                            <span className="text-muted-foreground">EC Analysis</span>
                          </div>
                          <span className="font-medium text-xs">
                            {limits.extracurricular_analysis.used}/{limits.extracurricular_analysis.max}
                          </span>
                        </div>
                        <Progress 
                          value={(limits.extracurricular_analysis.used / limits.extracurricular_analysis.max) * 100} 
                          className="h-1.5" 
                        />
                      </div>

                      <div className="flex items-center justify-between text-sm pt-2 border-t">
                        <div className="flex items-center gap-2">
                          <Code className="h-3.5 w-3.5 text-blue-500" />
                          <span className="text-muted-foreground">Code Compiler</span>
                        </div>
                        {tier === "premium" || tier === "elite" ? (
                          <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-200 bg-emerald-50">
                            Unlocked
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">Locked</Badge>
                        )}
                      </div>
                    </div>

                    {tier === "free" && (
                      <div className="pt-3 border-t">
                        <Link to="/pricing">
                          <Button size="sm" className="w-full gap-2">
                            <Crown className="h-3.5 w-3.5" />
                            Upgrade Plan
                          </Button>
                        </Link>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Learning Progress */}
              <motion.div variants={fadeInUp} className="lg:col-span-2">
                <Card className="h-full border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-primary" />
                      Learning Progress
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {loadingProgress ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        Loading progress...
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {/* Progress Bar */}
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Overall Completion</span>
                            <span className="font-semibold">{progressStats?.overallCompletionPercent || 0}%</span>
                          </div>
                          <Progress value={progressStats?.overallCompletionPercent || 0} className="h-2.5" />
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div className="p-3 rounded-xl bg-primary/5 border border-primary/10">
                            <div className="flex items-center gap-1.5 mb-1">
                              <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                              <span className="text-xs text-muted-foreground">Courses</span>
                            </div>
                            <div className="text-xl font-bold">{progressStats?.totalCoursesCompleted || 0}</div>
                          </div>
                          
                          <div className="p-3 rounded-xl bg-accent/5 border border-accent/10">
                            <div className="flex items-center gap-1.5 mb-1">
                              <PlayCircle className="h-3.5 w-3.5 text-accent" />
                              <span className="text-xs text-muted-foreground">Videos</span>
                            </div>
                            <div className="text-xl font-bold">{progressStats?.totalVideosCompleted || 0}</div>
                          </div>
                          
                          <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Clock className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="text-xs text-muted-foreground">Time</span>
                            </div>
                            <div className="text-xl font-bold">{formatHours(progressStats?.totalWatchedMinutes || 0)}</div>
                          </div>
                          
                          <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/10">
                            <div className="flex items-center gap-1.5 mb-1">
                              <BookOpen className="h-3.5 w-3.5 text-amber-600" />
                              <span className="text-xs text-muted-foreground">In Progress</span>
                            </div>
                            <div className="text-xl font-bold">{progressStats?.coursesInProgress || 0}</div>
                          </div>
                        </div>

                        {/* CTA */}
                        {(progressStats?.totalVideosCompleted || 0) === 0 && (
                          <div className="text-center pt-3 border-t">
                            <p className="text-sm text-muted-foreground mb-3">Start learning to track your progress</p>
                            <Link to="/learning/study">
                              <Button size="sm" className="gap-2">
                                <PlayCircle className="h-3.5 w-3.5" />
                                Go to Study Hub
                              </Button>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Complete Profile CTA */}
            {completion < 100 && (
              <motion.div variants={fadeInUp}>
                <Card className="border-dashed border-2 border-primary/20 bg-primary/5">
                  <CardContent className="py-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-primary/10">
                          <Target className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold mb-1">Complete Your Profile</h3>
                          <p className="text-sm text-muted-foreground">
                            Add your information to get personalized recommendations and boost your readiness score.
                          </p>
                        </div>
                      </div>
                      <Link to="/profile">
                        <Button className="gap-2 whitespace-nowrap">
                          Complete Profile
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
