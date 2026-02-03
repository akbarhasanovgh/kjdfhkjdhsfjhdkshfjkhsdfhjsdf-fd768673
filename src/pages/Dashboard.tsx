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
import { cn } from "@/lib/utils";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.08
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
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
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

  const getTierBadge = () => {
    if (tier === "elite") return (
      <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
        <Sparkles className="w-3 h-3 mr-1" /> Elite
      </Badge>
    );
    if (tier === "premium") return (
      <Badge className="bg-foreground text-background">
        <Crown className="w-3 h-3 mr-1" /> Premium
      </Badge>
    );
    return <Badge variant="outline">Free</Badge>;
  };

  return (
    <Layout>
      <div className="min-h-screen bg-mesh">
        <div className="container py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            {/* Header */}
            <motion.div variants={fadeInUp} className="mb-8 sm:mb-10">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
                  {t("dashboard.welcome")}{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
                </h1>
                {getTierBadge()}
              </div>
              <p className="text-muted-foreground">{t("dashboard.subtitle")}</p>
            </motion.div>

            {/* Readiness Score */}
            <motion.div variants={fadeInUp} className="mb-8">
              <ReadinessScore
                satScore={profile?.sat_score}
                ieltsScore={profile?.ielts_score}
                toeflScore={profile?.toefl_score}
                hasExtracurriculars={(profile?.extracurriculars?.length || 0) > 0}
                profileCompletion={completion}
              />
            </motion.div>

            {/* Stats Grid */}
            <motion.div variants={fadeInUp} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { icon: User, value: `${Math.round(completion)}%`, label: "Profile Complete", color: "from-blue-500 to-cyan-400" },
                { icon: GraduationCap, value: universities?.length || 0, label: "Universities", color: "from-violet-500 to-purple-400" },
                { icon: Globe, value: profile?.target_countries?.length || 0, label: "Target Countries", color: "from-emerald-500 to-teal-400" },
                { icon: MessageSquare, value: "AI Coach", label: "Get guidance", color: "from-orange-500 to-amber-400", link: "/advisor" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  {stat.link ? (
                    <Link to={stat.link}>
                      <Card className={cn(
                        "h-full cursor-pointer",
                        "hover:shadow-lg hover:border-border"
                      )}>
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between mb-3">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center",
                              "bg-gradient-to-br",
                              stat.color
                            )}>
                              <stat.icon className="w-5 h-5 text-white" />
                            </div>
                            <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="font-semibold text-sm">{stat.value}</div>
                          <div className="text-xs text-muted-foreground">{stat.label}</div>
                        </CardContent>
                      </Card>
                    </Link>
                  ) : (
                    <Card>
                      <CardContent className="p-5">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center mb-3",
                          "bg-gradient-to-br",
                          stat.color
                        )}>
                          <stat.icon className="w-5 h-5 text-white" />
                        </div>
                        <div className="text-2xl font-bold">{stat.value}</div>
                        <div className="text-xs text-muted-foreground">{stat.label}</div>
                      </CardContent>
                    </Card>
                  )}
                </motion.div>
              ))}
            </motion.div>

            {/* Two Column Layout */}
            <div className="grid lg:grid-cols-3 gap-6 mb-8">
              {/* Subscription Status */}
              <motion.div variants={fadeInUp} className="lg:col-span-1">
                <Card className="h-full">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <Crown className={cn(
                          "w-4 h-4",
                          tier === "elite" ? "text-amber-500" : tier === "premium" ? "text-foreground" : "text-muted-foreground"
                        )} />
                        Subscription
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Usage Items */}
                    <div className="space-y-4">
                      {[
                        { icon: MessageSquare, label: "AI Coach", used: limits.ai_requests.used, max: limits.ai_requests.max, color: "text-blue-500" },
                        { icon: NotebookPen, label: "Notes", used: limits.notes_created.used, max: limits.notes_created.max, color: "text-emerald-500" },
                        { icon: TrendingUp, label: "EC Analysis", used: limits.extracurricular_analysis.used, max: limits.extracurricular_analysis.max, color: "text-amber-500" },
                      ].map((item) => (
                        <div key={item.label} className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <item.icon className={cn("h-4 w-4", item.color)} />
                              <span className="text-muted-foreground">{item.label}</span>
                            </div>
                            <span className="font-medium text-xs">
                              {item.used}/{item.max}
                            </span>
                          </div>
                          <Progress 
                            value={(item.used / item.max) * 100} 
                            className="h-1.5" 
                          />
                        </div>
                      ))}

                      <div className="flex items-center justify-between text-sm pt-3 border-t">
                        <div className="flex items-center gap-2">
                          <Code className="h-4 w-4 text-violet-500" />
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
                      <div className="pt-4 border-t">
                        <Link to="/pricing">
                          <Button className="w-full" size="sm">
                            <Crown className="h-4 w-4 mr-2" />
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
                <Card className="h-full">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-accent" />
                      Learning Progress
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {loadingProgress ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        Loading progress...
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Stats Grid */}
                        <div className="grid grid-cols-3 gap-4">
                          {[
                            { icon: PlayCircle, label: "Videos", value: progressStats?.totalVideosCompleted || 0, color: "bg-blue-500/10 text-blue-600" },
                            { icon: Clock, label: "Time", value: formatHours(progressStats?.totalWatchedMinutes || 0), color: "bg-emerald-500/10 text-emerald-600" },
                            { icon: BookOpen, label: "In Progress", value: progressStats?.coursesInProgress || 0, color: "bg-amber-500/10 text-amber-600" },
                          ].map((stat) => (
                            <div key={stat.label} className={cn(
                              "p-4 rounded-xl border border-border/50",
                              stat.color.split(' ')[0]
                            )}>
                              <div className="flex items-center gap-2 mb-2">
                                <stat.icon className={cn("h-4 w-4", stat.color.split(' ')[1])} />
                                <span className="text-xs text-muted-foreground">{stat.label}</span>
                              </div>
                              <div className="text-2xl font-bold">{stat.value}</div>
                            </div>
                          ))}
                        </div>

                        {/* CTA */}
                        {(progressStats?.totalVideosCompleted || 0) === 0 && (
                          <div className="text-center pt-4 border-t">
                            <p className="text-sm text-muted-foreground mb-4">Start learning to track your progress</p>
                            <Link to="/learning">
                              <Button size="sm">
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
              </motion.div>
            </div>

            {/* Complete Profile CTA */}
            {completion < 100 && (
              <motion.div variants={fadeInUp}>
                <Card className="border-dashed border-2 border-foreground/10 bg-secondary/30">
                  <CardContent className="py-8">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                      <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-foreground/5 flex items-center justify-center">
                          <Target className="h-7 w-7 text-foreground" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg mb-1">Complete Your Profile</h3>
                          <p className="text-sm text-muted-foreground">
                            Add your information to get personalized recommendations and boost your readiness score.
                          </p>
                        </div>
                      </div>
                      <Link to="/profile">
                        <Button>
                          Complete Profile
                          <ArrowRight className="h-4 w-4 ml-2" />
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