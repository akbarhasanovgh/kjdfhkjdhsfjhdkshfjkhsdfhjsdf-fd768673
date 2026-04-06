import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { useMockTestResults } from "@/hooks/useMockTests";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AchievementsBoard } from "@/components/dashboard/AchievementsBoard";
import { ActivityHeatmap } from "@/components/dashboard/ActivityHeatmap";
import { useAutoAwardBadges } from "@/hooks/useAutoAwardBadges";
import {
  GraduationCap,
  Target,
  PlayCircle,
  BookOpen,
  Crown,
  Sparkles,
  Code,
  MessageSquare,
  NotebookPen,
  ArrowRight,
  ArrowUpRight,
  Zap,
  LayoutDashboard,
  Loader2,
  FlaskConical,
  PenLine,
  Trophy,
  Flame,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const fadeIn = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

export default function Dashboard() {
  const { t } = useTranslation();
  const pt = usePT("dashboard");
  const { profile, isLoading } = useProfile();
  const { tier, getLimits } = useSubscription();
  const { data: testResults } = useMockTestResults();
  const limits = getLimits();

  useAutoAwardBadges();

  // Compute stats
  const stats = useMemo(() => {
    const results = testResults || [];
    const totalTests = results.length;
    const totalQuestions = results.reduce((sum, r) => sum + r.total_questions, 0);
    const totalCorrect = results.reduce((sum, r) => sum + r.correct_answers, 0);
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const bestSAT = results
      .filter(r => r.test_type === 'sat')
      .reduce((max, r) => Math.max(max, r.score), 0);
    return { totalTests, totalQuestions, totalCorrect, accuracy, bestSAT };
  }, [testResults]);

  const completionItems = useMemo(
    () => [
      { label: t("profile.country"), done: !!profile?.country },
      { label: t("profile.fieldOfStudy"), done: !!profile?.field_of_study },
      { label: t("profile.targetCountries"), done: (profile?.target_countries?.length || 0) > 0 },
      { label: t("profile.testScores"), done: !!profile?.sat_score || !!profile?.ielts_score },
    ],
    [t, profile]
  );
  const completion = useMemo(
    () => completionItems.filter((i) => i.done).length / completionItems.length * 100,
    [completionItems]
  );

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin" />
        </div>
      </Layout>
    );
  }

  const getTierBadge = () => {
    if (tier === "elite")
      return (
        <Badge className="bg-coral text-white font-bold uppercase border-0 text-[10px] px-2">
          <Sparkles className="w-3 h-3 mr-1" /> Elite
        </Badge>
      );
    if (tier === "premium")
      return (
        <Badge className="bg-blue-brand text-white font-bold uppercase border-0 text-[10px] px-2">
          <Crown className="w-3 h-3 mr-1" /> Premium
        </Badge>
      );
    return (
      <Badge className="bg-muted font-bold uppercase border-2 border-foreground/20 text-[10px] px-2">
        <Zap className="w-3 h-3 mr-1" /> Free
      </Badge>
    );
  };

  return (
    <Layout>
      <div className="min-h-screen pb-8">
        {/* Hero greeting - minimal */}
        <div className="container max-w-6xl mx-auto px-3 sm:px-4 lg:px-6 pt-6 sm:pt-8 lg:pt-10 pb-2">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeIn}>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight">
                Salom{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋
              </h1>
              {getTierBadge()}
            </div>
            <p className="text-muted-foreground text-sm sm:text-base font-medium">
              {pt("subtitle", "Bugungi maqsadlaringizga erishing")}
            </p>
          </motion.div>
        </div>

        {/* Bento Grid */}
        <div className="container max-w-6xl mx-auto px-3 sm:px-4 lg:px-6 pt-4 sm:pt-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 auto-rows-[minmax(120px,auto)]">

            {/* ====== STAT CARDS (top row, small) ====== */}
            <motion.div custom={1} initial="hidden" animate="visible" variants={fadeIn}>
              <BentoCard className="h-full bg-gradient-to-br from-coral/10 to-coral/5 hover:from-coral/15" href="/learning/mock-tests">
                <FlaskConical className="w-5 h-5 text-coral mb-2" />
                <div className="text-2xl sm:text-3xl font-black tabular-nums">{stats.totalTests}</div>
                <div className="text-[11px] text-muted-foreground font-bold uppercase mt-0.5">Testlar</div>
              </BentoCard>
            </motion.div>

            <motion.div custom={2} initial="hidden" animate="visible" variants={fadeIn}>
              <BentoCard className="h-full bg-gradient-to-br from-blue-brand/10 to-blue-brand/5 hover:from-blue-brand/15" href="/learning/mock-tests">
                <Target className="w-5 h-5 text-blue-brand mb-2" />
                <div className="text-2xl sm:text-3xl font-black tabular-nums">{stats.totalQuestions}</div>
                <div className="text-[11px] text-muted-foreground font-bold uppercase mt-0.5">Savollar</div>
              </BentoCard>
            </motion.div>

            <motion.div custom={3} initial="hidden" animate="visible" variants={fadeIn}>
              <BentoCard className="h-full bg-gradient-to-br from-green-brand/10 to-green-brand/5 hover:from-green-brand/15">
                <Trophy className="w-5 h-5 text-green-brand mb-2" />
                <div className="text-2xl sm:text-3xl font-black tabular-nums">{stats.accuracy}%</div>
                <div className="text-[11px] text-muted-foreground font-bold uppercase mt-0.5">Aniqlik</div>
              </BentoCard>
            </motion.div>

            <motion.div custom={4} initial="hidden" animate="visible" variants={fadeIn} className="hidden sm:block">
              <BentoCard className="h-full bg-gradient-to-br from-yellow-brand/10 to-yellow-brand/5 hover:from-yellow-brand/15">
                <GraduationCap className="w-5 h-5 text-yellow-brand mb-2" />
                <div className="text-2xl sm:text-3xl font-black tabular-nums">{stats.bestSAT || '—'}</div>
                <div className="text-[11px] text-muted-foreground font-bold uppercase mt-0.5">Eng yaxshi SAT</div>
              </BentoCard>
            </motion.div>

            {/* AI Usage + Subscription (col span 2) */}
            <motion.div custom={5} initial="hidden" animate="visible" variants={fadeIn} className="col-span-2">
              <BentoCard className="h-full">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center",
                      tier === "elite" ? "bg-coral" : tier === "premium" ? "bg-blue-brand" : "bg-muted"
                    )}>
                      <Crown className={cn("w-3.5 h-3.5", tier !== "free" ? "text-white" : "text-foreground")} />
                    </div>
                    <span className="text-xs font-black uppercase">{tier === "free" ? "Free" : tier === "premium" ? "Premium" : "Elite"}</span>
                  </div>
                  {tier === "free" && (
                    <Link to="/pricing">
                      <Button size="sm" className="h-7 text-[10px] font-bold uppercase bg-foreground text-background hover:bg-foreground/80 rounded-lg px-3">
                        Upgrade
                      </Button>
                    </Link>
                  )}
                </div>
                <div className="space-y-3">
                  <UsageBar icon={MessageSquare} label="AI So'rovlar" used={limits.ai_requests.used} max={limits.ai_requests.max} color="bg-coral" />
                  <UsageBar icon={NotebookPen} label="Notes" used={limits.notes_created.used} max={limits.notes_created.max} color="bg-blue-brand" />
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-center gap-1.5">
                      <Code className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground font-bold uppercase">Compiler</span>
                    </div>
                    {tier !== "free" ? (
                      <span className="text-[10px] font-bold text-green-brand uppercase">✓ Ochiq</span>
                    ) : (
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">🔒 Premium</span>
                    )}
                  </div>
                </div>
              </BentoCard>
            </motion.div>

            {/* ====== ACTIVITY HEATMAP (spans full width) ====== */}
            <motion.div custom={6} initial="hidden" animate="visible" variants={fadeIn} className="col-span-2 sm:col-span-4 lg:col-span-6 row-span-1">
              <BentoCard className="h-full">
                <div className="flex items-center gap-2 mb-3">
                  <Flame className="w-4 h-4 text-coral" />
                  <span className="text-xs font-black uppercase tracking-wide">Faollik Tarixchasi</span>
                </div>
                <ActivityHeatmap />
              </BentoCard>
            </motion.div>

            {/* ====== QUICK ACTIONS (4 cards) ====== */}
            {[
              { to: "/advisor", icon: MessageSquare, label: "AI Maslahat", gradient: "from-coral/10 to-coral/5 hover:from-coral/15", iconColor: "text-coral" },
              { to: "/explore/universities", icon: GraduationCap, label: "Universitetlar", gradient: "from-blue-brand/10 to-blue-brand/5 hover:from-blue-brand/15", iconColor: "text-blue-brand" },
              { to: "/learning", icon: BookOpen, label: "Kurslar", gradient: "from-green-brand/10 to-green-brand/5 hover:from-green-brand/15", iconColor: "text-green-brand" },
              { to: "/explore/scholarships", icon: Zap, label: "Grantlar", gradient: "from-yellow-brand/10 to-yellow-brand/5 hover:from-yellow-brand/15", iconColor: "text-yellow-brand" },
            ].map((action, i) => (
              <motion.div key={action.to} custom={7 + i} initial="hidden" animate="visible" variants={fadeIn} className="col-span-1">
                <Link to={action.to} className="block h-full">
                  <BentoCard className={cn("h-full bg-gradient-to-br group cursor-pointer", action.gradient)}>
                    <action.icon className={cn("w-5 h-5 mb-2", action.iconColor)} />
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide">{action.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </div>
                  </BentoCard>
                </Link>
              </motion.div>
            ))}

            {/* More quick links */}
            <motion.div custom={11} initial="hidden" animate="visible" variants={fadeIn} className="col-span-1">
              <Link to="/learning/mock-tests" className="block h-full">
                <BentoCard className="h-full bg-gradient-to-br from-pink-brand/10 to-pink-brand/5 hover:from-pink-brand/15 group cursor-pointer">
                  <PenLine className={cn("w-5 h-5 mb-2 text-pink-brand")} />
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide">Testlar</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                </BentoCard>
              </Link>
            </motion.div>

            <motion.div custom={12} initial="hidden" animate="visible" variants={fadeIn} className="col-span-1">
              <Link to="/learning/board" className="block h-full">
                <BentoCard className="h-full bg-gradient-to-br from-accent/10 to-accent/5 hover:from-accent/15 group cursor-pointer">
                  <LayoutDashboard className={cn("w-5 h-5 mb-2 text-accent")} />
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide">Doska</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                </BentoCard>
              </Link>
            </motion.div>

            {/* ====== ACHIEVEMENTS (full width) ====== */}
            <motion.div custom={13} initial="hidden" animate="visible" variants={fadeIn} className="col-span-2 sm:col-span-4 lg:col-span-6">
              <AchievementsBoard />
            </motion.div>

            {/* ====== COMPLETE PROFILE CTA ====== */}
            {completion < 100 && (
              <motion.div custom={14} initial="hidden" animate="visible" variants={fadeIn} className="col-span-2 sm:col-span-4 lg:col-span-6">
                <BentoCard className="bg-gradient-to-r from-yellow-brand/10 via-coral/5 to-blue-brand/10">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-yellow-brand/20 flex items-center justify-center shrink-0">
                        <Target className="h-5 w-5 text-yellow-brand" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm uppercase tracking-tight">Profilingizni to'ldiring</h3>
                        <p className="text-xs text-muted-foreground font-medium">
                          Shaxsiy tavsiyalar olish uchun ma'lumotlaringizni qo'shing
                        </p>
                      </div>
                    </div>
                    <Link to="/profile">
                      <Button size="sm" className="font-bold uppercase text-xs bg-foreground text-background hover:bg-foreground/80 rounded-lg">
                        Profilni to'ldirish
                        <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Button>
                    </Link>
                  </div>
                  <div className="mt-3">
                    <Progress value={completion} className="h-1.5" />
                    <span className="text-[10px] text-muted-foreground font-bold mt-1 block">{Math.round(completion)}% tugallangan</span>
                  </div>
                </BentoCard>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

// ====== Reusable Bento Card ======
function BentoCard({
  children,
  className,
  href,
}: {
  children: React.ReactNode;
  className?: string;
  href?: string;
}) {
  const content = (
    <div
      className={cn(
        "rounded-2xl border border-border/60 bg-card p-4 sm:p-5",
        "transition-all duration-300 hover:shadow-lg hover:border-border",
        "hover:-translate-y-0.5",
        className
      )}
    >
      {children}
    </div>
  );

  if (href) {
    return (
      <Link to={href} className="block h-full">
        {content}
      </Link>
    );
  }
  return content;
}

// ====== Usage Bar ======
function UsageBar({
  icon: Icon,
  label,
  used,
  max,
  color,
}: {
  icon: typeof MessageSquare;
  label: string;
  used: number;
  max: number;
  color: string;
}) {
  const pct = max > 0 ? (used / max) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className={cn("w-5 h-5 rounded flex items-center justify-center", color)}>
            <Icon className="h-3 w-3 text-white" />
          </div>
          <span className="text-[11px] text-muted-foreground font-bold uppercase">{label}</span>
        </div>
        <span className="text-[11px] font-black tabular-nums">
          {used}/{max}
        </span>
      </div>
      <Progress value={pct} className="h-1.5" />
    </div>
  );
}
