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
  PlayCircle, 
  Clock, 
  BookOpen, 
  Crown, 
  Sparkles, 
  Code, 
  MessageSquare, 
  NotebookPen,
  ArrowRight,
  ArrowUpRight,
  TrendingUp,
  Zap,
  LayoutDashboard,
  Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.3 }
  })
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
            <Loader2 className="w-10 h-10 animate-spin" />
            <span className="text-muted-foreground text-sm uppercase tracking-wide font-bold">Loading...</span>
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
      <Badge className="bg-coral text-white font-bold uppercase border-2 border-foreground">
        <Sparkles className="w-3 h-3 mr-1" /> Elite
      </Badge>
    );
    if (tier === "premium") return (
      <Badge className="bg-blue-brand text-white font-bold uppercase border-2 border-foreground">
        <Crown className="w-3 h-3 mr-1" /> Premium
      </Badge>
    );
    return (
      <Badge className="bg-secondary font-bold uppercase border-2 border-foreground">
        <Zap className="w-3 h-3 mr-1" /> Free
      </Badge>
    );
  };

  const quickActions = [
    { to: "/advisor", icon: MessageSquare, label: "AI Coach", color: "bg-coral" },
    { to: "/explore/universities", icon: GraduationCap, label: "Universities", color: "bg-blue-brand" },
    { to: "/learning", icon: BookOpen, label: "Courses", color: "bg-green-brand" },
    { to: "/explore/scholarships", icon: Zap, label: "Scholarships", color: "bg-yellow-brand" },
  ];

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Bauhaus Header */}
        <div className="bg-blue-brand border-b-4 border-foreground">
          <div className="container py-10 sm:py-12 md:py-16 px-4 sm:px-6 max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col md:flex-row md:items-center md:justify-between gap-6"
            >
              <div className="flex items-start gap-4 md:gap-6">
                <div className="w-16 h-16 md:w-20 md:h-20 bg-foreground border-2 border-foreground flex items-center justify-center shrink-0">
                  <LayoutDashboard className="h-8 w-8 md:h-10 md:w-10 text-blue-brand" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight uppercase text-white">
                      {t("dashboard.welcome")}{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
                    </h1>
                    {getTierBadge()}
                  </div>
                  <p className="text-white/80 font-medium">{t("dashboard.subtitle")}</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Quick Actions Section */}
        <div className="bg-secondary border-b-2 border-foreground">
          <div className="container py-6 px-4 sm:px-6 max-w-6xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {quickActions.map((action, index) => (
                <motion.div
                  key={action.to}
                  custom={index}
                  initial="hidden"
                  animate="visible"
                  variants={fadeInUp}
                >
                  <Link to={action.to}>
                    <div className={cn(
                      "p-4 sm:p-5 border-2 border-foreground bg-card",
                      "hover:shadow-brutal hover:-translate-y-1 transition-all duration-200",
                      "group"
                    )}>
                      <div className={cn(
                        "w-10 h-10 sm:w-12 sm:h-12 mb-3 flex items-center justify-center border-2 border-foreground",
                        action.color
                      )}>
                        <action.icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm uppercase tracking-wide">{action.label}</span>
                        <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div className="container py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto">
          {/* Readiness Score */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="mb-8"
          >
            <ReadinessScore
              satScore={profile?.sat_score}
              ieltsScore={profile?.ielts_score}
              toeflScore={profile?.toefl_score}
              hasExtracurriculars={(profile?.extracurriculars?.length || 0) > 0}
              profileCompletion={completion}
            />
          </motion.div>

          {/* Two Column Layout */}
          <div className="grid lg:grid-cols-3 gap-6 mb-8">
            {/* Subscription Status */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.3 }}
              className="lg:col-span-1"
            >
              <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                <div className="h-2 bg-coral" />
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
                    <div className={cn(
                      "w-8 h-8 flex items-center justify-center border-2 border-foreground",
                      tier === "elite" ? "bg-coral" : tier === "premium" ? "bg-blue-brand" : "bg-secondary"
                    )}>
                      <Crown className={cn(
                        "w-4 h-4",
                        tier === "elite" || tier === "premium" ? "text-white" : "text-foreground"
                      )} />
                    </div>
                    Subscription
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Usage Items */}
                  <div className="space-y-4">
                    {[
                      { icon: MessageSquare, label: "AI Coach", used: limits.ai_requests.used, max: limits.ai_requests.max, color: "bg-coral" },
                      { icon: NotebookPen, label: "Notes", used: limits.notes_created.used, max: limits.notes_created.max, color: "bg-blue-brand" },
                      { icon: TrendingUp, label: "EC Analysis", used: limits.extracurricular_analysis.used, max: limits.extracurricular_analysis.max, color: "bg-yellow-brand" },
                    ].map((item) => (
                      <div key={item.label} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className={cn("w-6 h-6 flex items-center justify-center border border-foreground", item.color)}>
                              <item.icon className="h-3 w-3 text-white" />
                            </div>
                            <span className="text-muted-foreground font-bold text-xs uppercase">{item.label}</span>
                          </div>
                          <span className="font-black text-xs">
                            {item.used}/{item.max}
                          </span>
                        </div>
                        <Progress 
                          value={(item.used / item.max) * 100} 
                          className="h-2" 
                        />
                      </div>
                    ))}

                    <div className="flex items-center justify-between text-sm pt-4 border-t-2 border-foreground">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 flex items-center justify-center bg-pink-brand border border-foreground">
                          <Code className="h-3 w-3 text-foreground" />
                        </div>
                        <span className="text-muted-foreground font-bold text-xs uppercase">Code Compiler</span>
                      </div>
                      {tier === "premium" || tier === "elite" ? (
                        <Badge className="text-xs font-bold bg-green-brand text-white border-0">
                          Unlocked
                        </Badge>
                      ) : (
                        <Badge className="text-xs font-bold bg-secondary border-2 border-foreground">Locked</Badge>
                      )}
                    </div>
                  </div>

                  {tier === "free" && (
                    <div className="pt-4 border-t-2 border-foreground">
                      <Link to="/pricing">
                        <Button className="w-full font-bold uppercase tracking-wide bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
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
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.3 }}
              className="lg:col-span-2"
            >
              <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                <div className="h-2 bg-green-brand" />
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
                    <div className="w-8 h-8 bg-green-brand border-2 border-foreground flex items-center justify-center">
                      <BookOpen className="w-4 h-4 text-white" />
                    </div>
                    Learning Progress
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingProgress ? (
                    <div className="text-center py-8 text-muted-foreground text-sm font-medium">
                      Loading progress...
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Stats Grid */}
                      <div className="grid grid-cols-3 gap-3 sm:gap-4">
                        {[
                          { icon: PlayCircle, label: "Videos", value: progressStats?.totalVideosCompleted || 0, color: "bg-coral" },
                          { icon: Clock, label: "Time", value: formatHours(progressStats?.totalWatchedMinutes || 0), color: "bg-blue-brand" },
                          { icon: BookOpen, label: "In Progress", value: progressStats?.coursesInProgress || 0, color: "bg-yellow-brand" },
                        ].map((stat) => (
                          <div 
                            key={stat.label} 
                            className="p-4 border-2 border-foreground bg-secondary"
                          >
                            <div className="flex items-center gap-2 mb-3">
                              <div className={cn("w-8 h-8 flex items-center justify-center border-2 border-foreground", stat.color)}>
                                <stat.icon className="h-4 w-4 text-white" />
                              </div>
                            </div>
                            <div className="text-2xl sm:text-3xl font-black">{stat.value}</div>
                            <div className="text-xs text-muted-foreground uppercase tracking-wide font-bold">{stat.label}</div>
                          </div>
                        ))}
                      </div>

                      {/* CTA */}
                      {(progressStats?.totalVideosCompleted || 0) === 0 && (
                        <div className="text-center pt-4 border-t-2 border-foreground">
                          <p className="text-sm text-muted-foreground mb-4 font-medium">Start learning to track your progress</p>
                          <Link to="/learning">
                            <Button className="font-bold uppercase tracking-wide bg-green-brand text-white border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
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
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.3 }}
            >
              <Card className="border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                <div className="h-2 bg-yellow-brand" />
                <CardContent className="py-8">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                      <div className="w-14 h-14 bg-yellow-brand border-2 border-foreground flex items-center justify-center">
                        <Target className="h-7 w-7 text-foreground" />
                      </div>
                      <div>
                        <h3 className="font-black text-lg uppercase tracking-tight mb-1">Complete Your Profile</h3>
                        <p className="text-sm text-muted-foreground font-medium">
                          Add your information to get personalized recommendations.
                        </p>
                      </div>
                    </div>
                    <Link to="/profile">
                      <Button className="font-bold uppercase tracking-wide bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
                        Complete Profile
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </Layout>
  );
}
