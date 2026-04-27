import { useState, useEffect, useRef, useCallback } from "react";

import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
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
} from "lucide-react";
import { useAuth } from "@/lib/auth";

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
  tone,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  tone: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "h-9 px-4 rounded-full text-xs font-semibold tracking-wide transition-all duration-200",
        "border backdrop-blur-sm",
        active
          ? `${tone} border-transparent shadow-sm`
          : "bg-secondary/60 text-muted-foreground border-border/60 hover:bg-secondary hover:text-foreground"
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
  const options: { label: string; code: DifficultyFilter; tone: string }[] = [
    { label: "Barchasi", code: null, tone: "bg-foreground text-background" },
    { label: "Oson", code: "E", tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30" },
    { label: "O'rta", code: "M", tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30" },
    { label: "Qiyin", code: "H", tone: "bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/30" },
  ];
  return (
    <div className="flex items-center gap-2 mb-6 flex-wrap">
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
          tone={opt.tone}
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
    const accentBg = isMath ? "bg-orange-500/10" : "bg-sky-500/10";
    const accentRing = isMath ? "ring-orange-500/20" : "ring-sky-500/20";
    const accentIcon = isMath ? "text-orange-500" : "text-sky-500";
    const accentText = isMath ? "text-orange-500" : "text-sky-500";
    const Icon = isMath ? Calculator : Languages;

    return (
      <SidebarLayout>
        {premiumDialog}
        <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
          <SeasonalBackdrop />
          {/* Hero */}
          <div className="relative">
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
            <DifficultyFilterBar value={cbDifficulty} onChange={setCbDifficulty} />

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

  // ── Home view ──
  const examCards = [
    {
      key: "english" as const,
      title: "SAT English",
      subtitle: "Reading & Writing",
      desc: "Official College Board savollar bilan tinglash, tahlil va grammatika.",
      Icon: Languages,
      tone: {
        bg: "bg-sky-500/10",
        ring: "ring-sky-500/20",
        text: "text-sky-500",
        glow: "bg-sky-500/30",
      },
      domains: cbLookup?.lookupData?.domain?.["R&W"] || [],
      onClick: () => setView("cb-english"),
      enabled: true,
    },
    {
      key: "math" as const,
      title: "SAT Math",
      subtitle: "Algebra · Geometry · Stats",
      desc: "Real College Board math savollari — barcha mavzular bo'yicha mashq.",
      Icon: Calculator,
      tone: {
        bg: "bg-orange-500/10",
        ring: "ring-orange-500/20",
        text: "text-orange-500",
        glow: "bg-orange-500/30",
      },
      domains: cbLookup?.lookupData?.domain?.Math || [],
      onClick: () => setView("cb-math"),
      enabled: true,
    },
    {
      key: "ielts" as const,
      title: "IELTS",
      subtitle: "International English Test",
      desc: "Reading, Writing va Listening bo'limlari tez orada.",
      Icon: Headphones,
      tone: {
        bg: "bg-violet-500/10",
        ring: "ring-violet-500/20",
        text: "text-violet-500",
        glow: "bg-violet-500/30",
      },
      domains: [
        { id: "r", text: "Reading", skill: [] },
        { id: "w", text: "Writing", skill: [] },
        { id: "l", text: "Listening", skill: [] },
      ] as any,
      onClick: () => {},
      enabled: false,
    },
  ];

  return (
    <SidebarLayout>
      {premiumDialog}
      <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
        <SeasonalBackdrop />
        {/* Hero */}
        <div className="relative">
          <div className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-sky-500/30 blur-3xl opacity-30" />
          <div className="absolute -top-24 right-12 w-[360px] h-[360px] rounded-full bg-orange-500/30 blur-3xl opacity-30" />
          <div className="absolute top-10 left-1/3 w-[280px] h-[280px] rounded-full bg-violet-500/20 blur-3xl opacity-30" />

          <div className="relative max-w-6xl mx-auto px-6 py-12 md:py-16">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="max-w-2xl"
            >
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.05] mb-3">
                Testlar
              </h1>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-xl">
                Natijalaringizni o'stirish uchun testlardan foydalaning!
              </p>
            </motion.div>
          </div>
        </div>

        {/* Exam cards */}
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {examCards.map((card, idx) => {
              const { Icon } = card;
              return (
                <motion.button
                  key={card.key}
                  type="button"
                  onClick={card.onClick}
                  disabled={!card.enabled}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + idx * 0.06, duration: 0.35 }}
                  className={cn(
                    "group relative text-left rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden p-6",
                    "transition-all duration-300",
                    card.enabled
                      ? "hover:-translate-y-1 hover:border-border hover:shadow-[0_20px_60px_-20px_hsl(var(--foreground)/0.15)] cursor-pointer"
                      : "opacity-60 cursor-not-allowed"
                  )}
                >
                  {/* ambient glow */}
                  <div
                    className={cn(
                      "absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-40 transition-opacity",
                      card.tone.glow,
                      card.enabled && "group-hover:opacity-70"
                    )}
                  />

                  <div className="relative">
                    <div className="flex items-start justify-between mb-5">
                      <div
                        className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center ring-1",
                          card.tone.bg,
                          card.tone.ring
                        )}
                      >
                        <Icon className={cn("h-6 w-6", card.tone.text)} strokeWidth={2.2} />
                      </div>
                      {card.enabled ? (
                        <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-secondary/70 border border-border/60 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <GraduationCap className="h-3 w-3" /> Official
                        </span>
                      ) : (
                        <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-secondary/70 border border-border/60 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Tez kunda
                        </span>
                      )}
                    </div>

                    <h3 className="text-2xl font-semibold tracking-tight mb-1">
                      {card.title}
                    </h3>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                      {card.subtitle}
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-5">
                      {card.desc}
                    </p>

                    <div className="space-y-1.5 mb-5">
                      {card.domains.slice(0, 4).map((d: any) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between text-xs py-1.5 px-3 rounded-lg bg-secondary/40"
                        >
                          <span className="text-foreground/80 truncate pr-2">{d.text}</span>
                          {card.enabled && d.skill?.length ? (
                            <span className="text-muted-foreground tabular-nums shrink-0">
                              {d.skill.length} skills
                            </span>
                          ) : (
                            <span className="text-muted-foreground shrink-0">—</span>
                          )}
                        </div>
                      ))}
                    </div>

                    {card.enabled && (
                      <div
                        className={cn(
                          "flex items-center justify-between text-sm font-semibold",
                          card.tone.text
                        )}
                      >
                        <span>Boshlash</span>
                        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
