import { useState } from "react";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { Trophy, BookOpen, FileText, ChevronRight, ArrowLeft, Loader2, GraduationCap, Filter, Lock, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { MockTestResults } from "@/components/learning/MockTestResults";
import { useSubscription } from "@/hooks/useSubscription";
import { useCBLookup, useCBQuestionsWithProgress } from "@/hooks/useCollegeBoard";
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

type DifficultyFilter = "E" | "M" | "H" | null;

function DifficultyFilterBar({ value, onChange }: { value: DifficultyFilter; onChange: (v: DifficultyFilter) => void }) {
  const options: { label: string; code: DifficultyFilter; color: string }[] = [
    { label: "All", code: null, color: "bg-foreground text-background" },
    { label: "Easy", code: "E", color: "bg-foreground text-background" },
    { label: "Medium", code: "M", color: "bg-foreground/70 text-background" },
    { label: "Hard", code: "H", color: "bg-foreground text-background" },
  ];
  return (
    <div className="flex items-center gap-2 mb-4">
      <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
      {options.map((opt) => (
        <button
          key={opt.label}
          onClick={() => onChange(opt.code)}
          className={cn(
            "px-3 py-1.5 text-xs font-bold uppercase border-2 transition-all",
            value === opt.code
              ? `${opt.color} border-foreground shadow-brutal-sm`
              : "bg-secondary text-muted-foreground border-foreground/20 hover:border-foreground/40"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

type ExamView = "home" | "cb-english" | "cb-math" | "results";

export default function MockTestsPage() {
  const pt = usePT("tests");
  const { user } = useAuth();

  useSEO({
    title: "Mock Testlar – SAT va IELTS mashq testlari",
    description: "SAT Reading, Writing, Math va IELTS bo'yicha bepul mock testlar. Natijalaringizni kuzating va takomillashtiring.",
    keywords: "SAT mock test, IELTS practice test, SAT reading, SAT math, test practice, mashq test",
  });
  const { canAccessMockTests } = useSubscription();
  const navigate = useNavigate();
  const [view, setView] = useState<ExamView>("home");
  const [showPremiumDialog, setShowPremiumDialog] = useState(false);
  // CB state
  const [cbTest, setCbTest] = useState<"rw" | "math" | null>(null);
  const [cbDomainName, setCbDomainName] = useState<string>("");
  const [cbDifficulty, setCbDifficulty] = useState<DifficultyFilter>(null);

  // CB data with progress
  const { data: cbLookup, isLoading: cbLookupLoading } = useCBLookup();
  const { questions: cbQuestions, progress: cbProgress, fetchQuestions: cbFetch, reset: cbReset } = useCBQuestionsWithProgress();

  const startCBDomain = (test: "rw" | "math", domainId: string, domainName: string) => {
    if (!canAccessMockTests) {
      setShowPremiumDialog(true);
      return;
    }
    setCbTest(test);
    setCbDomainName(domainName);
    cbFetch(test, domainId, cbDifficulty);
  };

  const exitCB = () => {
    setCbTest(null);
    setCbDomainName("");
    cbReset();
  };

  const cbIsLoading = cbProgress.phase === "listing" || cbProgress.phase === "details";
  const cbIsDone = cbProgress.phase === "done";
  const cbProgressPercent = cbProgress.total > 0 ? Math.round((cbProgress.loaded / cbProgress.total) * 100) : 0;

  const premiumDialog = (
    <Dialog open={showPremiumDialog} onOpenChange={setShowPremiumDialog}>
      <DialogContent className="border-2 border-foreground shadow-brutal max-w-sm text-center">
        <DialogHeader className="items-center">
          <div className="w-16 h-16 bg-foreground/10 border-2 border-foreground flex items-center justify-center mx-auto mb-2">
            <Lock className="h-8 w-8 text-foreground" />
          </div>
          <DialogTitle className="text-xl font-black uppercase tracking-tight">
            Premium yoki Elite kerak
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            SAT va IELTS testlarini yechish uchun obuna bo'ling. 2000+ savollar kutmoqda!
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 mt-2">
          <Button
            onClick={() => { setShowPremiumDialog(false); navigate("/pricing"); }}
            className="bg-foreground text-background border-2 border-foreground font-bold uppercase shadow-brutal-sm hover:shadow-brutal"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            OBUNA BO'LISH
          </Button>
          <Button variant="ghost" onClick={() => setShowPremiumDialog(false)} className="font-bold uppercase text-muted-foreground">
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
        <div className="p-6 text-center py-20">
          <div className="w-20 h-20 bg-foreground border-2 border-foreground mx-auto mb-6 flex items-center justify-center">
            <BookOpen className="h-10 w-10 text-background" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Testlarni topshirish uchun tizimga kiring</h2>
          <p className="text-muted-foreground mb-6">Natijalaringizni kuzating va saqlang</p>
          <Link to="/auth">
            <Button className="bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
              Kirish
            </Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  // CB Loading with progress
  if (cbTest && cbIsLoading) {
    const accentColor = cbTest === "math" ? "bg-coral" : "bg-green-brand";
    return (
      <SidebarLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center w-full max-w-sm px-6">
            <Loader2 className={cn("h-12 w-12 animate-spin mx-auto mb-5", cbTest === "math" ? "text-coral" : "text-green-brand")} />
            <p className="font-black uppercase tracking-tight text-lg mb-1">
              {cbProgress.phase === "listing" ? "Savollar ro'yxati yuklanmoqda..." : "Savollar yuklanmoqda..."}
            </p>
            <p className="text-sm text-muted-foreground mb-4">{cbDomainName}</p>
            
            {cbProgress.phase === "details" && cbProgress.total > 0 && (
              <div className="space-y-2">
                <Progress value={cbProgressPercent} className="h-3 border border-foreground" />
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>{cbProgress.loaded} / {cbProgress.total} savol</span>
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
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center max-w-sm">
            <p className="font-black uppercase text-lg mb-2 text-destructive">Xatolik yuz berdi</p>
            <p className="text-sm text-muted-foreground mb-4">{cbProgress.error}</p>
            <Button onClick={exitCB} variant="outline" className="border-2 border-foreground font-bold">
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
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center max-w-sm">
            <p className="font-black uppercase text-lg mb-2">Savollar topilmadi</p>
            <p className="text-sm text-muted-foreground mb-4">{cbDomainName}</p>
            <Button onClick={exitCB} variant="outline" className="border-2 border-foreground font-bold">
              <ArrowLeft className="h-4 w-4 mr-2" /> Ortga
            </Button>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // CB English domain view
  if (view === "cb-english") {
    const rwDomains = cbLookup?.lookupData?.domain?.["R&W"] || [];
    return (
      <SidebarLayout>
        {premiumDialog}
        <div className="min-h-screen">
          <div className="bg-foreground border-b-2 border-foreground text-background">
            <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => setView("home")} className="text-background hover:bg-background/20 border-2 border-background/30">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <h1 className="text-2xl sm:text-3xl font-black text-background uppercase tracking-tight">SAT English</h1>
                  <p className="text-background/70 text-sm font-medium mt-1">College Board — Reading & Writing</p>
                </div>
              </div>
            </div>
          </div>
          <div className="max-w-4xl mx-auto px-4 py-6">
            <DifficultyFilterBar value={cbDifficulty} onChange={setCbDifficulty} />
            {cbLookupLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span className="font-bold">Yuklanmoqda...</span>
              </div>
            ) : (
              rwDomains.map((domain) => (
                <Card key={domain.id} className="border-2 border-foreground mb-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg font-black uppercase">{domain.text}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {domain.skill.map((skill) => (
                      <button
                        key={skill.id}
                        onClick={() => startCBDomain("rw", domain.primaryClassCd, `${domain.text} — ${skill.text}`)}
                        className="w-full flex items-center justify-between py-3 px-4 border-b border-foreground/10 hover:bg-secondary/80 transition-colors last:border-b-0"
                      >
                        <span className="text-sm text-left">{skill.text}</span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      </button>
                    ))}
                    <button
                      onClick={() => startCBDomain("rw", domain.primaryClassCd, domain.text)}
                      className="w-full flex items-center justify-between py-3 px-4 hover:bg-secondary/80 transition-colors"
                    >
                      <span className="font-bold text-sm text-foreground">Hammasi</span>
                      <ChevronRight className="h-4 w-4 text-foreground shrink-0" />
                    </button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // CB Math domain view
  if (view === "cb-math") {
    const mathDomains = cbLookup?.lookupData?.domain?.Math || [];
    return (
      <SidebarLayout>
        {premiumDialog}
        <div className="min-h-screen">
          <div className="bg-foreground border-b-2 border-foreground text-background">
            <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => setView("home")} className="text-background hover:bg-background/20 border-2 border-background/30">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <h1 className="text-2xl sm:text-3xl font-black text-background uppercase tracking-tight">SAT Math</h1>
                  <p className="text-background/70 text-sm font-medium mt-1">College Board — Mathematics</p>
                </div>
              </div>
            </div>
          </div>
          <div className="max-w-4xl mx-auto px-4 py-6">
            <DifficultyFilterBar value={cbDifficulty} onChange={setCbDifficulty} />
            {cbLookupLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span className="font-bold">Yuklanmoqda...</span>
              </div>
            ) : (
              mathDomains.map((domain) => (
                <Card key={domain.id} className="border-2 border-foreground mb-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg font-black uppercase">{domain.text}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {domain.skill.map((skill) => (
                      <button
                        key={skill.id}
                        onClick={() => startCBDomain("math", domain.primaryClassCd, `${domain.text} — ${skill.text}`)}
                        className="w-full flex items-center justify-between py-3 px-4 border-b border-foreground/10 hover:bg-secondary/80 transition-colors last:border-b-0"
                      >
                        <span className="text-sm text-left">{skill.text}</span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      </button>
                    ))}
                    <button
                      onClick={() => startCBDomain("math", domain.primaryClassCd, domain.text)}
                      className="w-full flex items-center justify-between py-3 px-4 hover:bg-secondary/80 transition-colors"
                    >
                      <span className="font-bold text-sm text-foreground">Hammasi</span>
                      <ChevronRight className="h-4 w-4 text-foreground shrink-0" />
                    </button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </SidebarLayout>
    );
  }

  if (view === "results") {
    return (
      <SidebarLayout>
        <div className="p-4 md:p-6">
          <MockTestResults onBack={() => setView("home")} />
        </div>
      </SidebarLayout>
    );
  }

  // Home view — only CB cards + IELTS
  return (
    <SidebarLayout>
      {premiumDialog}
      <div className="min-h-screen">
        {/* Header */}
        <div className="bg-foreground border-b-2 border-foreground text-background">
          <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                 <div className="w-16 h-16 bg-background border-2 border-background flex items-center justify-center shrink-0">
                   <FileText className="h-8 w-8 text-foreground" />
                </div>
                <div>
                   <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight">{pt("title", "Testlar")}</h1>
                   <p className="text-background/70 font-medium mt-1">{pt("subtitle", "Imtihon darajasidagi savollar bilan mashq qiling")}</p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => setView("results")}
                className="bg-background text-foreground font-bold uppercase tracking-wide border-2 border-background shadow-brutal-sm hover:shadow-brutal self-start md:self-auto"
              >
                <Trophy className="h-4 w-4 mr-2" />
                Natijalar
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Exam cards */}
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* CB SAT English Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.3 }}>
              <Card
                className={cn("overflow-hidden cursor-pointer group hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 border-2 border-foreground")}
                onClick={() => setView("cb-english")}
              >
                <div className="h-3 bg-foreground" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">SAT English</CardTitle>
                    <Badge className="bg-foreground/10 text-foreground font-black text-xs border-0 px-2 py-0.5">
                      <GraduationCap className="h-3 w-3 mr-1" /> College Board
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">Official College Board Questions</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {(cbLookup?.lookupData?.domain?.["R&W"] || []).map((d) => (
                      <div key={d.id} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{d.text}</span>
                        <Badge variant="outline" className="text-xs font-bold">{d.skill.length} skills</Badge>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-end text-sm font-bold text-foreground group-hover:translate-x-1 transition-transform">
                    Ochish <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* CB SAT Math Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.3 }}>
              <Card
                className={cn("overflow-hidden cursor-pointer group hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 border-2 border-foreground")}
                onClick={() => setView("cb-math")}
              >
                <div className="h-3 bg-foreground" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">SAT Math</CardTitle>
                    <Badge className="bg-foreground/10 text-foreground font-black text-xs border-0 px-2 py-0.5">
                      <GraduationCap className="h-3 w-3 mr-1" /> College Board
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">Official College Board Questions</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {(cbLookup?.lookupData?.domain?.Math || []).map((d) => (
                      <div key={d.id} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{d.text}</span>
                        <Badge variant="outline" className="text-xs font-bold">{d.skill.length} skills</Badge>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-end text-sm font-bold text-foreground group-hover:translate-x-1 transition-transform">
                    Ochish <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* IELTS Card - Coming soon */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.3 }}>
              <Card className={cn("overflow-hidden opacity-60 border-2 border-foreground")}>
                <div className="h-3 bg-secondary" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">IELTS</CardTitle>
                    <Badge className="bg-secondary text-muted-foreground font-black text-sm border-0 px-3 py-1">Tez kunda</Badge>
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">International English Language Testing System</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {["Reading", "Writing", "Listening"].map((section) => (
                      <div key={section} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{section}</span>
                        <Badge variant="outline" className="text-xs font-bold">—</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
