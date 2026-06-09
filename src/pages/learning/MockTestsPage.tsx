import { useState, useEffect, useRef, useCallback } from "react";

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
  Filter,
  Lock,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { CustomIcon } from "@/components/CustomIcon";
import type { IconKey } from "@/hooks/useCustomIcons";
// (Exam wordmark logos intentionally removed from picker cards)

import { useCBLookup, useCBQuestionsWithProgress } from "@/hooks/useCollegeBoard";
import { SkillQuestionRunner } from "@/components/learning/SkillQuestionRunner";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type DifficultyFilter = "E" | "M" | "H" | null;

function DifficultyChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "h-9 px-4 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 border",
        active
          ? "bg-foreground text-background border-foreground"
          : "bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-foreground/40"
      )}
    >
      {label}
    </button>
  );
}

function DifficultyFilterBar({
  value,
  onChange,
}: {
  value: DifficultyFilter;
  onChange: (v: DifficultyFilter) => void;
}) {
  const options: { label: string; code: DifficultyFilter }[] = [
    { label: "Barchasi", code: null },
    { label: "Oson", code: "E" },
    { label: "O'rta", code: "M" },
    { label: "Qiyin", code: "H" },
  ];
  return (
    <div className="flex items-center gap-2 mb-8 flex-wrap">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mr-1">
        <Filter className="h-3.5 w-3.5" />
        Daraja
      </div>
      {options.map((opt) => (
        <DifficultyChip
          key={opt.label}
          label={opt.label}
          active={value === opt.code}
          onClick={() => onChange(opt.code)}
        />
      ))}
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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // ── URL-driven state (survives refresh & deep-links) ──
  const urlView = (searchParams.get("view") as ExamView) || "home";
  const urlTest = searchParams.get("test") as "rw" | "math" | null;
  const urlDomainId = searchParams.get("domainId");
  const urlDomainName = searchParams.get("domainName") || "";
  const urlDifficulty = (searchParams.get("difficulty") as DifficultyFilter) || null;
  const urlQuestionIdx = parseInt(searchParams.get("q") || "0", 10) || 0;

  const [showPremiumDialog, setShowPremiumDialog] = useState(false);

  const view: ExamView = urlView;
  const cbTest = urlTest;
  const cbDomainName = urlDomainName;
  const cbDifficulty = urlDifficulty;

  const setView = (v: ExamView) => {
    const next = new URLSearchParams(searchParams);
    if (v === "home") {
      next.delete("view");
    } else {
      next.set("view", v);
    }
    // leaving a domain detail clears any active test
    next.delete("test");
    next.delete("domainId");
    next.delete("domainName");
    next.delete("q");
    setSearchParams(next, { replace: false });
  };

  const setCbDifficulty = (d: DifficultyFilter) => {
    const next = new URLSearchParams(searchParams);
    if (d) next.set("difficulty", d);
    else next.delete("difficulty");
    setSearchParams(next, { replace: true });
  };

  const { data: cbLookup, isLoading: cbLookupLoading } = useCBLookup();
  const {
    questions: cbQuestions,
    progress: cbProgress,
    fetchQuestions: cbFetch,
    reset: cbReset,
  } = useCBQuestionsWithProgress();

  const startCBDomain = (test: "rw" | "math", domainId: string, domainName: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("test", test);
    next.set("domainId", domainId);
    next.set("domainName", domainName);
    next.delete("q");
    setSearchParams(next, { replace: false });
    cbFetch(test, domainId, cbDifficulty);
  };

  const exitCB = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("test");
    next.delete("domainId");
    next.delete("domainName");
    next.delete("q");
    setSearchParams(next, { replace: false });
    cbReset();
  };

  // Persist current question index to the URL so refresh keeps the place.
  const handleQuestionIndexChange = useCallback(
    (idx: number) => {
      const next = new URLSearchParams(window.location.search);
      if (idx > 0) next.set("q", String(idx));
      else next.delete("q");
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  // ── Auto-resume on refresh: if URL has an active test but no questions yet, fetch them. ──
  const fetchedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!urlTest || !urlDomainId) {
      fetchedRef.current = null;
      return;
    }
    const key = `${urlTest}:${urlDomainId}:${urlDifficulty || ""}`;
    if (fetchedRef.current === key) return;
    if (cbProgress.phase === "listing" || cbProgress.phase === "details") return;
    if (cbProgress.phase === "done" && cbQuestions.length > 0) {
      fetchedRef.current = key;
      return;
    }
    fetchedRef.current = key;
    cbFetch(urlTest, urlDomainId, urlDifficulty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlTest, urlDomainId, urlDifficulty]);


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
              <div className="absolute inset-0 rounded-full blur-2xl opacity-50 bg-primary/30" />
              <div className="relative w-full h-full rounded-2xl bg-card border border-border flex items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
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
        initialIndex={Math.min(urlQuestionIdx, cbQuestions.length - 1)}
        onIndexChange={handleQuestionIndexChange}
      />
    );
  }

  // CB error
  if (cbTest && cbProgress.phase === "error") {
    const rawErr = cbProgress.error || "";
    const friendly =
      /Failed to fetch|NetworkError|aborted|Proxy error 5|503|temporarily unavailable/i.test(rawErr)
        ? "Server vaqtincha javob bermayapti. Iltimos, biroz kutib qayta urinib ko'ring."
        : rawErr || "Noma'lum xatolik yuz berdi.";
    const handleRetry = () => {
      fetchedRef.current = null;
      if (urlTest && urlDomainId) cbFetch(urlTest, urlDomainId, urlDifficulty);
    };
    return (
      <SidebarLayout>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <p className="font-semibold text-lg mb-2 text-rose-500">Xatolik yuz berdi</p>
            <p className="text-sm text-muted-foreground mb-5">{friendly}</p>
            <div className="flex items-center justify-center gap-2">
              <Button onClick={handleRetry} className="rounded-full">
                <Loader2 className="h-4 w-4 mr-2" /> Qayta urinib ko'rish
              </Button>
              <Button onClick={exitCB} variant="outline" className="rounded-full">
                <ArrowLeft className="h-4 w-4 mr-2" /> Ortga
              </Button>
            </div>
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

    return (
      <SidebarLayout>
        {premiumDialog}
        <div className="relative min-h-[calc(100vh-4rem)]">
          {/* Hero */}
          <div className="container-app relative max-w-5xl pt-[clamp(2rem,4vw,3.5rem)] pb-6">
            <button
              onClick={() => setView("home")}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors mb-6"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Testlar
            </button>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <h1 className="text-display mb-2">
                {isMath ? "SAT Math" : "SAT English"}
              </h1>
              <p className="text-body-lg text-muted-foreground">
                {isMath
                  ? "Algebra, geometriya va statistika bo'yicha mavzularni tanlang."
                  : "Reading va Writing bo'yicha mavzularni tanlang."}
              </p>
            </motion.div>
          </div>

          <div className="container-app max-w-5xl pb-[clamp(2rem,4vw,3rem)]">
            <DifficultyFilterBar value={cbDifficulty} onChange={setCbDifficulty} />

            {cbLookupLoading ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                <span className="text-sm font-medium">Yuklanmoqda…</span>
              </div>
            ) : (
              <div className="space-y-3">
                {domains.map((domain, di) => (
                  <motion.div
                    key={domain.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: di * 0.04, duration: 0.3 }}
                    className="group rounded-2xl border border-border bg-card overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-px transition-all duration-300"
                  >
                    <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-semibold tabular-nums text-muted-foreground tracking-[0.12em]">
                          {String(di + 1).padStart(2, "0")}
                        </span>
                        <h3 className="text-base sm:text-lg font-semibold tracking-tight">
                          {domain.text}
                        </h3>
                      </div>
                      <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        {domain.skill.length} ko'nikma
                      </span>
                    </div>
                    <div className="divide-y divide-border/60">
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
                          className="w-full flex items-center justify-between py-3.5 px-5 sm:px-6 hover:bg-muted/60 transition-colors text-left"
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
                        className="w-full flex items-center justify-between py-3.5 px-5 sm:px-6 hover:bg-muted/60 transition-colors text-left"
                      >
                        <span className="text-sm font-semibold text-primary">
                          Hammasi · {domain.text}
                        </span>
                        <ChevronRight className="h-4 w-4 text-primary" />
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

  // ── Home view ── Vocabulary-style colored picker cards.
  const rwDomains = cbLookup?.lookupData?.domain?.["R&W"] || [];
  const mathDomains = cbLookup?.lookupData?.domain?.Math || [];

  const startMixed = (test: "rw" | "math") => {
    const domains = test === "rw" ? rwDomains : mathDomains;
    if (domains.length === 0) return;
    const allIds = domains.map((d) => d.primaryClassCd).join(",");
    const name = test === "rw" ? "SAT English — Barchasi" : "SAT Math — Barchasi";
    startCBDomain(test, allIds, name);
  };

  const examCards = [
    {
      key: "english" as const,
      test: "rw" as const,
      iconKey: "tests.sat-english" as IconKey,
      title: "SAT English",
      subtitle: "Reading & Writing",
      domains: rwDomains,
      palette: {
        surface: "bg-rose-50 border-rose-100 dark:bg-rose-950/40 dark:border-rose-900/60",
        chip: "bg-rose-100 dark:bg-rose-900/60",
        chipIcon: "text-rose-600 dark:text-rose-300",
        btn: "bg-rose-500 hover:bg-rose-600 text-white shadow-[0_8px_20px_-8px_rgba(244,63,94,0.55)]",
        catBtn:
          "border-rose-200 text-rose-800 hover:bg-rose-100 bg-white/80 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-100 dark:hover:bg-rose-900/40",
        skeleton: "bg-white/50 border-white dark:bg-rose-900/20 dark:border-rose-900/40",
      },
    },
    {
      key: "math" as const,
      test: "math" as const,
      iconKey: "tests.sat-math" as IconKey,
      title: "SAT Math",
      subtitle: "Algebra · Advanced Math",
      domains: mathDomains,
      palette: {
        surface: "bg-violet-50 border-violet-100 dark:bg-violet-950/40 dark:border-violet-900/60",
        chip: "bg-violet-100 dark:bg-violet-900/60",
        chipIcon: "text-violet-600 dark:text-violet-300",
        btn: "bg-violet-500 hover:bg-violet-600 text-white shadow-[0_8px_20px_-8px_rgba(139,92,246,0.55)]",
        catBtn:
          "border-violet-200 text-violet-800 hover:bg-violet-100 bg-white/80 dark:bg-violet-950/30 dark:border-violet-800 dark:text-violet-100 dark:hover:bg-violet-900/40",
        skeleton: "bg-white/50 border-white dark:bg-violet-900/20 dark:border-violet-900/40",
      },
    },
  ];

  return (
    <SidebarLayout>
      {premiumDialog}
      <div className="relative min-h-[calc(100vh-4rem)]">
        <div className="container-app max-w-6xl pt-[clamp(2.5rem,5vw,4rem)] pb-[clamp(2rem,4vw,3rem)]">
          <div className="grid gap-5 sm:grid-cols-2">
            {examCards.map((card, idx) => (
              <motion.div
                key={card.key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 + idx * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -4 }}
                className={cn(
                  "group relative overflow-hidden rounded-3xl border p-6 sm:p-7 transition-shadow duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_18px_44px_-22px_rgba(15,23,42,0.25)]",
                  card.palette.surface,
                )}
              >
                <div className="flex flex-col h-full min-h-[320px]">
                  <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center mb-6", card.palette.chip)}>
                    <CustomIcon iconKey={card.iconKey} fallback={BookOpen} className={cn("h-6 w-6", card.palette.chipIcon)} strokeWidth={2.2} />
                  </div>

                  <h3 className="text-[22px] font-semibold tracking-[-0.03em] leading-[1.15] text-foreground">
                    {card.title}
                  </h3>
                  <p className="text-[13px] text-muted-foreground mt-2 mb-5">{card.subtitle}</p>

                  <div className="grid grid-cols-2 gap-2 mb-6">
                    {cbLookupLoading || card.domains.length === 0 ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className={cn("h-16 rounded-2xl border animate-pulse", card.palette.skeleton)} />
                      ))
                    ) : (
                      card.domains.slice(0, 4).map((d) => (
                        <button
                          key={d.id}
                          onClick={() => startCBDomain(card.test, d.primaryClassCd, d.text)}
                          className={cn(
                            "text-left rounded-2xl border px-3 py-2.5 text-[12px] font-semibold leading-snug transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] min-h-[64px] flex items-center",
                            card.palette.catBtn,
                          )}
                        >
                          {d.text}
                        </button>
                      ))
                    )}
                  </div>

                  <div className="mt-auto">
                    <button
                      onClick={() => startMixed(card.test)}
                      disabled={cbLookupLoading || card.domains.length === 0}
                      className={cn(
                        "w-full inline-flex items-center justify-center gap-2 h-12 rounded-2xl text-[14px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:opacity-60",
                        card.palette.btn,
                      )}
                    >
                      Boshlash <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
