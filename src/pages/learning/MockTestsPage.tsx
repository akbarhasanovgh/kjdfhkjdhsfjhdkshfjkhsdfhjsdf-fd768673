import { useState } from "react";

import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import {
  BookOpen,
  ChevronRight,
  ArrowLeft,
  Loader2,
  GraduationCap,
  Filter,
  Lock,
  Sparkles,
  Calculator,
  Languages,
  Headphones,
  Shuffle,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useSubscription } from "@/hooks/useSubscription";
import { useCBLookup, useCBQuestionsWithProgress, type CBDomain } from "@/hooks/useCollegeBoard";
import { useAttemptedQuestionIds } from "@/hooks/useSATAttempts";
import { SkillQuestionRunner } from "@/components/learning/SkillQuestionRunner";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

type DifficultyFilter = "E" | "M" | "H" | null;
type CountOption = 10 | 25 | 50 | null; // null = all

function Chip({
  active,
  onClick,
  children,
  tone,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  tone?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "h-9 px-3.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200",
        "border backdrop-blur-sm",
        active
          ? `${tone ?? "bg-foreground text-background"} border-transparent shadow-sm`
          : "bg-secondary/60 text-muted-foreground border-border/60 hover:bg-secondary hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
  icon: Icon,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  icon: typeof Filter;
}) {
  return (
    <button
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "flex items-center gap-3 h-11 px-3.5 pr-2 rounded-full",
        "border backdrop-blur-sm transition-all",
        checked
          ? "bg-foreground/[0.05] border-foreground/30"
          : "bg-secondary/60 border-border/60 hover:border-border"
      )}
    >
      <div
        className={cn(
          "h-7 w-7 rounded-full flex items-center justify-center shrink-0",
          checked ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
      </div>
      <div className="flex flex-col items-start min-w-0">
        <span className="text-[12.5px] font-semibold tracking-tight leading-none">
          {label}
        </span>
        {description && (
          <span className="text-[10.5px] text-muted-foreground mt-0.5 leading-none truncate max-w-[160px]">
            {description}
          </span>
        )}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        onClick={(e) => e.stopPropagation()}
        className="ml-1"
      />
    </button>
  );
}

function FiltersBar({
  difficulty,
  onDifficultyChange,
  count,
  onCountChange,
  randomize,
  onRandomizeChange,
  hideAttempted,
  onHideAttemptedChange,
}: {
  difficulty: DifficultyFilter;
  onDifficultyChange: (v: DifficultyFilter) => void;
  count: CountOption;
  onCountChange: (v: CountOption) => void;
  randomize: boolean;
  onRandomizeChange: (v: boolean) => void;
  hideAttempted: boolean;
  onHideAttemptedChange: (v: boolean) => void;
}) {
  const difficultyOptions: { label: string; code: DifficultyFilter; tone: string }[] = [
    { label: "Barchasi", code: null, tone: "bg-foreground text-background" },
    { label: "Oson", code: "E", tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30" },
    { label: "O'rta", code: "M", tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30" },
    { label: "Qiyin", code: "H", tone: "bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/30" },
  ];

  const countOptions: { label: string; value: CountOption }[] = [
    { label: "10", value: 10 },
    { label: "25", value: 25 },
    { label: "50", value: 50 },
    { label: "Hammasi", value: null },
  ];

  return (
    <div className="mb-6 space-y-4">
      {/* Difficulty */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mr-1 w-20 shrink-0">
          <Filter className="h-3.5 w-3.5" />
          Daraja
        </div>
        {difficultyOptions.map((opt) => (
          <Chip
            key={opt.label}
            active={difficulty === opt.code}
            onClick={() => onDifficultyChange(opt.code)}
            tone={opt.tone}
          >
            {opt.label}
          </Chip>
        ))}
      </div>

      {/* Count */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mr-1 w-20 shrink-0">
          <BookOpen className="h-3.5 w-3.5" />
          Soni
        </div>
        {countOptions.map((opt) => (
          <Chip
            key={opt.label}
            active={count === opt.value}
            onClick={() => onCountChange(opt.value)}
          >
            {opt.label}
          </Chip>
        ))}
      </div>

      {/* Toggles */}
      <div className="flex items-center gap-2 flex-wrap">
        <ToggleRow
          label="Aralashtirish"
          description="Tasodifiy tartib"
          checked={randomize}
          onCheckedChange={onRandomizeChange}
          icon={Shuffle}
        />
        <ToggleRow
          label="Yangi savollar"
          description="Yechmaganlarni ko'rsatish"
          checked={hideAttempted}
          onCheckedChange={onHideAttemptedChange}
          icon={Sparkles}
        />
      </div>
    </div>
  );
}

type ExamView = "home" | "cb-english" | "cb-math";

export default function MockTestsPage() {
  const { user } = useAuth();

  useSEO({
    title: "Mock Testlar – SAT va IELTS mashq testlari",
    description:
      "SAT Reading, Writing, Math va IELTS bo'yicha bepul mock testlar. Natijalaringizni kuzating va takomillashtiring.",
    keywords: "SAT mock test, IELTS practice test, SAT reading, SAT math, test practice, mashq test",
  });
  const { canAccessMockTests } = useSubscription();
  const navigate = useNavigate();
  const [view, setView] = useState<ExamView>("home");
  const [showPremiumDialog, setShowPremiumDialog] = useState(false);
  const [cbTest, setCbTest] = useState<"rw" | "math" | null>(null);
  const [cbDomainName, setCbDomainName] = useState<string>("");
  const [cbDifficulty, setCbDifficulty] = useState<DifficultyFilter>(null);
  const [cbCount, setCbCount] = useState<CountOption>(25);
  const [cbRandomize, setCbRandomize] = useState<boolean>(true);
  const [cbHideAttempted, setCbHideAttempted] = useState<boolean>(false);

  const { data: cbLookup, isLoading: cbLookupLoading } = useCBLookup();
  const {
    questions: cbQuestions,
    progress: cbProgress,
    fetchQuestions: cbFetch,
    reset: cbReset,
  } = useCBQuestionsWithProgress();

  // Track attempted IDs per active exam type for the "Hide attempted" filter
  const activeExamType =
    view === "cb-math" ? "sat-math" : view === "cb-english" ? "sat" : "sat";
  const { data: attemptedIds = [] } = useAttemptedQuestionIds(activeExamType);

  const startCBDomain = (test: "rw" | "math", domainId: string, domainName: string) => {
    setCbTest(test);
    setCbDomainName(domainName);
    cbFetch(test, domainId, cbDifficulty, {
      excludeIds: cbHideAttempted ? attemptedIds : undefined,
      randomize: cbRandomize,
      limit: cbCount ?? undefined,
    });
  };

  const exitCB = () => {
    setCbTest(null);
    setCbDomainName("");
    cbReset();
  };

  const cbIsLoading = cbProgress.phase === "listing" || cbProgress.phase === "details";
  const cbIsDone = cbProgress.phase === "done";
  const cbProgressPercent =
    cbProgress.total > 0 ? Math.round((cbProgress.loaded / cbProgress.total) * 100) : 0;

  const premiumDialog = (
    <Dialog open={showPremiumDialog} onOpenChange={setShowPremiumDialog}>
      <DialogContent className="rounded-3xl border border-border/60 bg-card/95 backdrop-blur-xl max-w-sm text-center p-8">
        <DialogHeader className="items-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 ring-1 ring-rose-500/20 flex items-center justify-center mx-auto">
            <Lock className="h-7 w-7 text-rose-500" />
          </div>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            Scholar yoki Ivy kerak
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-sm leading-relaxed">
            SAT va IELTS testlarini yechish uchun obuna bo'ling. 2000+ savollar kutmoqda.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 mt-4">
          <Button
            onClick={() => {
              setShowPremiumDialog(false);
              navigate("/pricing");
            }}
            className="rounded-full h-11 bg-foreground text-background hover:bg-foreground/90 font-medium"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            Obuna bo'lish
          </Button>
          <Button
            variant="ghost"
            onClick={() => setShowPremiumDialog(false)}
            className="rounded-full h-10 text-muted-foreground"
          >
            Ortga
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (!user) {
    return (
      <SidebarLayout>
        {premiumDialog}
        <div className="px-6 text-center py-24">
          <div className="w-20 h-20 rounded-3xl bg-accent/10 ring-1 ring-accent/20 mx-auto mb-6 flex items-center justify-center">
            <BookOpen className="h-9 w-9 text-accent" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-2">
            Testlarni topshirish uchun tizimga kiring
          </h2>
          <p className="text-muted-foreground mb-6">Natijalaringizni kuzating va saqlang</p>
          <Link to="/auth">
            <Button className="rounded-full h-11 px-6 bg-foreground text-background hover:bg-foreground/90 font-medium">
              Kirish
            </Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  // CB Loading with progress
  if (cbTest && cbIsLoading) {
    return (
      <SidebarLayout>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-6">
          <div className="text-center w-full max-w-sm">
            <div className="relative w-16 h-16 mx-auto mb-6">
              <div
                className={cn(
                  "absolute inset-0 rounded-full blur-2xl opacity-50",
                  cbTest === "math" ? "bg-orange-500/30" : "bg-sky-500/30"
                )}
              />
              <div className="relative w-full h-full rounded-2xl bg-card border border-border/60 flex items-center justify-center">
                <Loader2
                  className={cn(
                    "h-7 w-7 animate-spin",
                    cbTest === "math" ? "text-orange-500" : "text-sky-500"
                  )}
                />
              </div>
            </div>
            <p className="font-semibold text-base mb-1 tracking-tight">
              {cbProgress.phase === "listing"
                ? "Savollar ro'yxati yuklanmoqda…"
                : "Savollar yuklanmoqda…"}
            </p>
            <p className="text-sm text-muted-foreground mb-5">{cbDomainName}</p>

            {cbProgress.phase === "details" && cbProgress.total > 0 && (
              <div className="space-y-2">
                <Progress value={cbProgressPercent} className="h-1.5 rounded-full" />
                <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
                  <span>
                    {cbProgress.loaded} / {cbProgress.total} savol
                  </span>
                  <span>{cbProgressPercent}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // CB Question runner
  if (cbTest && cbIsDone && cbQuestions.length > 0) {
    return (
      <SkillQuestionRunner
        examType={cbTest === "math" ? "sat-math" : "sat"}
        domain={cbDomainName}
        skill={cbDomainName}
        questions={cbQuestions}
        onExit={exitCB}
      />
    );
  }

  // CB error
  if (cbTest && cbProgress.phase === "error") {
    return (
      <SidebarLayout>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <p className="font-semibold text-lg mb-2 text-rose-500">Xatolik yuz berdi</p>
            <p className="text-sm text-muted-foreground mb-5">{cbProgress.error}</p>
            <Button onClick={exitCB} variant="outline" className="rounded-full">
              <ArrowLeft className="h-4 w-4 mr-2" /> Ortga
            </Button>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  if (cbTest && cbIsDone && cbQuestions.length === 0) {
    return (
      <SidebarLayout>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <p className="font-semibold text-lg mb-2">Savollar topilmadi</p>
            <p className="text-sm text-muted-foreground mb-5">{cbDomainName}</p>
            <Button onClick={exitCB} variant="outline" className="rounded-full">
              <ArrowLeft className="h-4 w-4 mr-2" /> Ortga
            </Button>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // ── Domain detail view (English / Math) ──
  if (view === "cb-english" || view === "cb-math") {
    const isMath = view === "cb-math";
    const domains = isMath
      ? cbLookup?.lookupData?.domain?.Math || []
      : cbLookup?.lookupData?.domain?.["R&W"] || [];
    const accentBg = isMath ? "bg-orange-500/10" : "bg-sky-500/10";
    const accentRing = isMath ? "ring-orange-500/20" : "ring-sky-500/20";
    const accentIcon = isMath ? "text-orange-500" : "text-sky-500";
    const accentText = isMath ? "text-orange-500" : "text-sky-500";
    const Icon = isMath ? Calculator : Languages;

    return (
      <SidebarLayout>
        {premiumDialog}
        <div className="min-h-[calc(100vh-4rem)]">
          {/* Hero */}
          <div className="relative overflow-hidden border-b border-border/60">
            {/* ambient glows */}
            <div
              className={cn(
                "absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full blur-3xl opacity-30",
                isMath ? "bg-orange-500/40" : "bg-sky-500/40"
              )}
            />
            <div className="absolute -top-20 right-0 w-[320px] h-[320px] rounded-full bg-violet-500/20 blur-3xl opacity-30" />

            <div className="relative max-w-5xl mx-auto px-6 py-10 md:py-14">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setView("home")}
                  className="rounded-full h-10 w-10 bg-card/70 border border-border/60 hover:bg-card backdrop-blur-sm"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div
                  className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center ring-1",
                    accentBg,
                    accentRing
                  )}
                >
                  <Icon className={cn("h-6 w-6", accentIcon)} strokeWidth={2.2} />
                </div>
                <div className="flex-1">
                  <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
                    {isMath ? "SAT Math" : "SAT English"}
                  </h1>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-5xl mx-auto px-6 py-8">
            <FiltersBar
              difficulty={cbDifficulty}
              onDifficultyChange={setCbDifficulty}
              count={cbCount}
              onCountChange={setCbCount}
              randomize={cbRandomize}
              onRandomizeChange={setCbRandomize}
              hideAttempted={cbHideAttempted}
              onHideAttemptedChange={setCbHideAttempted}
            />

            {cbLookupLoading ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                <span className="text-sm font-medium">Yuklanmoqda…</span>
              </div>
            ) : (
              <div className="space-y-4">
                {domains.map((domain, di) => (
                  <motion.div
                    key={domain.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: di * 0.04, duration: 0.3 }}
                    className="group rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl overflow-hidden hover:border-border transition-colors"
                  >
                    <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "w-9 h-9 rounded-xl flex items-center justify-center ring-1",
                            accentBg,
                            accentRing
                          )}
                        >
                          <span className={cn("text-xs font-semibold", accentText)}>
                            {di + 1}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold tracking-tight">
                          {domain.text}
                        </h3>
                      </div>
                      <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        {domain.skill.length} skills
                      </span>
                    </div>
                    <div className="divide-y divide-border/50">
                      {domain.skill.map((skill) => (
                        <button
                          key={skill.id}
                          onClick={() =>
                            startCBDomain(
                              isMath ? "math" : "rw",
                              domain.primaryClassCd,
                              `${domain.text} — ${skill.text}`
                            )
                          }
                          className="w-full flex items-center justify-between py-3.5 px-5 sm:px-6 hover:bg-secondary/40 transition-colors text-left"
                        >
                          <span className="text-sm text-foreground/90">{skill.text}</span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        </button>
                      ))}
                      <button
                        onClick={() =>
                          startCBDomain(
                            isMath ? "math" : "rw",
                            domain.primaryClassCd,
                            domain.text
                          )
                        }
                        className={cn(
                          "w-full flex items-center justify-between py-3.5 px-5 sm:px-6 transition-colors text-left",
                          isMath
                            ? "hover:bg-orange-500/5"
                            : "hover:bg-sky-500/5"
                        )}
                      >
                        <span className={cn("text-sm font-semibold", accentText)}>
                          Hammasi · {domain.text}
                        </span>
                        <ChevronRight className={cn("h-4 w-4", accentText)} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // ── Home view (Slack-inspired Question Bank layout) ──
  const rwDomains = cbLookup?.lookupData?.domain?.["R&W"] || [];
  const mathDomains = cbLookup?.lookupData?.domain?.Math || [];

  const SubjectColumn = ({
    title,
    domains,
    test,
    gradient,
    Icon,
  }: {
    title: string;
    domains: CBDomain[];
    test: "rw" | "math";
    gradient: string;
    Icon: typeof Languages;
  }) => (
    <div className="space-y-3">
      {/* Header banner */}
      <motion.button
        type="button"
        onClick={() => setView(test === "math" ? "cb-math" : "cb-english")}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className={cn(
          "group relative w-full text-left rounded-2xl overflow-hidden p-5 sm:p-6",
          "transition-all duration-300 hover:scale-[1.01]",
          gradient
        )}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_60%)]" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0 ring-1 ring-white/20">
              <Icon className="h-5 w-5 text-white" strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                {title}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-white/80 mt-0.5">
                {domains.reduce((acc, d) => acc + (d.skill?.length || 0), 0)} ko'nikma
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white text-foreground text-xs font-semibold shadow-sm group-hover:gap-2.5 transition-all">
            Barchasini ko'rish
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </motion.button>

      {/* Domain cards */}
      <div className="space-y-3">
        {domains.map((domain, di) => (
          <motion.div
            key={domain.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + di * 0.04, duration: 0.3 }}
            className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-sm overflow-hidden hover:border-border transition-colors"
          >
            <button
              onClick={() =>
                startCBDomain(test, domain.primaryClassCd, domain.text)
              }
              className="w-full flex items-center justify-between px-4 sm:px-5 py-3.5 hover:bg-secondary/40 transition-colors text-left"
            >
              <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
                {domain.text}
              </h3>
              <span className="text-xs text-muted-foreground tabular-nums">
                {domain.skill.length} ko'nikma
              </span>
            </button>
            <div className="px-2 pb-2 space-y-0.5">
              {domain.skill.map((skill) => (
                <button
                  key={skill.id}
                  onClick={() =>
                    startCBDomain(
                      test,
                      domain.primaryClassCd,
                      `${domain.text} — ${skill.text}`
                    )
                  }
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-secondary/60 transition-colors text-left group/skill"
                >
                  <span className="text-sm text-foreground/85 truncate pr-2">
                    {skill.text}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/0 group-hover/skill:text-muted-foreground transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  return (
    <SidebarLayout>
      {premiumDialog}
      <div className="min-h-[calc(100vh-4rem)]">
        {/* Compact hero */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-3 mb-2"
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-violet-500 flex items-center justify-center shadow-md">
              <BookOpen className="h-5 w-5 text-white" strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Savollar banki
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Mavzular bo'yicha mashq qiling — Official College Board
              </p>
            </div>
          </motion.div>
        </div>

        {/* Filters */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-4">
          <FiltersBar
            difficulty={cbDifficulty}
            onDifficultyChange={setCbDifficulty}
            count={cbCount}
            onCountChange={setCbCount}
            randomize={cbRandomize}
            onRandomizeChange={setCbRandomize}
            hideAttempted={cbHideAttempted}
            onHideAttemptedChange={setCbHideAttempted}
          />
        </div>

        {/* Two-column subject layout */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          {cbLookupLoading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              <span className="text-sm font-medium">Yuklanmoqda…</span>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              <SubjectColumn
                title="Reading & Writing"
                domains={rwDomains}
                test="rw"
                Icon={Languages}
                gradient="bg-gradient-to-br from-fuchsia-600 via-purple-600 to-violet-700"
              />
              <SubjectColumn
                title="Math"
                domains={mathDomains}
                test="math"
                Icon={Calculator}
                gradient="bg-gradient-to-br from-sky-500 via-cyan-500 to-blue-600"
              />
            </div>
          )}

          {/* IELTS coming soon footnote */}
          <div className="mt-6 rounded-2xl border border-dashed border-border/60 bg-card/40 p-4 sm:p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 ring-1 ring-violet-500/20 flex items-center justify-center shrink-0">
              <Headphones className="h-5 w-5 text-violet-500" strokeWidth={2.2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold tracking-tight">IELTS</p>
              <p className="text-xs text-muted-foreground">
                Reading, Writing va Listening bo'limlari tez kunda
              </p>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-secondary/70 border border-border/60 px-2.5 h-6 rounded-full inline-flex items-center">
              Tez kunda
            </span>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
