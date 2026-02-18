import { useState } from "react";
import { usePT } from "@/hooks/usePlatformTexts";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Trophy, BookOpen, FileText, ChevronRight, ArrowLeft, Loader2, Calculator } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { MockTestResults } from "@/components/learning/MockTestResults";
import { useSubscription } from "@/hooks/useSubscription";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import { usePineSATCounts, usePineSATQuestions, SATSection } from "@/hooks/usePineSAT";
import { SkillQuestionRunner } from "@/components/learning/SkillQuestionRunner";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const SAT_ENGLISH_DOMAINS = [
  "Craft and Structure",
  "Expression of Ideas",
  "Information and Ideas",
  "Standard English Conventions",
];

const SAT_MATH_DOMAIN_ORDER = [
  "Algebra",
  "Advanced Math",
  "Problem-Solving and Data Analysis",
  "Geometry and Trigonometry",
];

interface DomainAccordionProps {
  domain: string;
  count: number;
  onStart: (domain: string) => void;
}

function DomainAccordion({ domain, count, onStart }: DomainAccordionProps) {
  return (
    <button
      onClick={() => onStart(domain)}
      className="w-full flex items-center justify-between py-4 px-1 border-b border-border/40 last:border-b-0 hover:bg-secondary/30 transition-all duration-300 rounded-lg group"
    >
      <span className="font-medium text-sm text-left">{domain}</span>
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-xs text-muted-foreground font-medium tabular-nums">
          {count} questions
        </span>
        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
      </div>
    </button>
  );
}

type ExamView = "home" | "sat-english" | "sat-math" | "results";
type ActiveDomain = string | null;

export default function MockTestsPage() {
  const pt = usePT("tests");
  const { user } = useAuth();
  const { canAccessMockTests } = useSubscription();
  const [view, setView] = useState<ExamView>("home");
  const [activeDomain, setActiveDomain] = useState<ActiveDomain>(null);
  const [activeSection, setActiveSection] = useState<SATSection>("ENGLISH");

  const { data: englishData, isLoading: englishLoading } = usePineSATCounts("ENGLISH");
  const { data: mathData, isLoading: mathLoading } = usePineSATCounts("MATH");
  const { data: domainQuestions, isLoading: questionsLoading } = usePineSATQuestions(activeSection, activeDomain);

  const totalEnglish = englishData?.total || 0;
  const englishCounts = englishData?.counts || {};
  const totalMath = mathData?.total || 0;
  const mathCounts = mathData?.counts || {};

  const startDomain = (section: SATSection, domain: string) => {
    setActiveSection(section);
    setActiveDomain(domain);
  };

  if (!user) {
    return (
      <SidebarLayout>
        <div className="flex items-center justify-center min-h-[60vh] p-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-sm"
          >
            <div className="w-16 h-16 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-5">
              <BookOpen className="h-7 w-7 text-muted-foreground/50" strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-semibold tracking-tight mb-2">Testlarni topshirish uchun tizimga kiring</h2>
            <p className="text-sm text-muted-foreground mb-6">Natijalaringizni kuzating va saqlang</p>
            <Link to="/auth">
              <Button className="rounded-full px-8">Kirish</Button>
            </Link>
          </motion.div>
        </div>
      </SidebarLayout>
    );
  }

  if (!canAccessMockTests) {
    return (
      <SidebarLayout>
        <div className="p-6 max-w-2xl mx-auto">
          <SubscriptionGuard requiredTier="premium" featureName="Tests">
            <div />
          </SubscriptionGuard>
        </div>
      </SidebarLayout>
    );
  }

  if (activeDomain && questionsLoading) {
    return (
      <SidebarLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" strokeWidth={1.5} />
            <p className="font-medium text-sm">Savollar yuklanmoqda...</p>
            <p className="text-xs text-muted-foreground mt-1">{activeDomain}</p>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  if (activeDomain && domainQuestions && domainQuestions.length > 0) {
    return (
      <SkillQuestionRunner
        examType={activeSection === "MATH" ? "sat-math" : "sat"}
        domain={activeDomain}
        skill={activeDomain}
        questions={domainQuestions}
        onExit={() => setActiveDomain(null)}
      />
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

  // SAT English category view
  if (view === "sat-english") {
    return (
      <SidebarLayout>
        <div className="min-h-screen">
          <div className="border-b border-border/40">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
              <div className="flex items-center gap-3 mb-4">
                <button
                  onClick={() => setView("home")}
                  className="w-9 h-9 rounded-xl bg-secondary/60 flex items-center justify-center hover:bg-secondary transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground">Practice</p>
              </div>
              <div className="flex items-center justify-between">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">SAT English</h1>
                <span className="text-sm text-muted-foreground font-medium tabular-nums">
                  {englishLoading ? "..." : totalEnglish.toLocaleString()} questions
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">Digital SAT Reading & Writing</p>
            </div>
          </div>

          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
            <div className="rounded-2xl border border-border/60 bg-card p-5 sm:p-6">
              {englishLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin mr-2 text-muted-foreground" strokeWidth={1.5} />
                  <span className="text-sm text-muted-foreground">Yuklanmoqda...</span>
                </div>
              ) : (
                SAT_ENGLISH_DOMAINS.map((domain) => (
                  <DomainAccordion
                    key={domain}
                    domain={domain}
                    count={englishCounts[domain] || 0}
                    onStart={(d) => startDomain("ENGLISH", d)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // SAT Math category view
  if (view === "sat-math") {
    return (
      <SidebarLayout>
        <div className="min-h-screen">
          <div className="border-b border-border/40">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
              <div className="flex items-center gap-3 mb-4">
                <button
                  onClick={() => setView("home")}
                  className="w-9 h-9 rounded-xl bg-secondary/60 flex items-center justify-center hover:bg-secondary transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground">Practice</p>
              </div>
              <div className="flex items-center justify-between">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">SAT Math</h1>
                <span className="text-sm text-muted-foreground font-medium tabular-nums">
                  {mathLoading ? "..." : totalMath.toLocaleString()} questions
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">Digital SAT Mathematics</p>
            </div>
          </div>

          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-3">
            {mathLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin mr-2 text-muted-foreground" strokeWidth={1.5} />
                <span className="text-sm text-muted-foreground">Yuklanmoqda...</span>
              </div>
            ) : (
              (() => {
                const allDomains = Object.keys(mathCounts);
                const orderedDomains = [
                  ...SAT_MATH_DOMAIN_ORDER.filter((d) => allDomains.includes(d)),
                  ...allDomains.filter((d) => !SAT_MATH_DOMAIN_ORDER.includes(d)),
                ];
                return orderedDomains.map((domain) => (
                  <div key={domain} className="rounded-2xl border border-border/60 bg-card p-1">
                    <DomainAccordion
                      domain={domain}
                      count={mathCounts[domain] || 0}
                      onStart={(d) => startDomain("MATH", d)}
                    />
                  </div>
                ));
              })()
            )}
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // Home view
  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b border-border/40">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">
                  Exam Prep
                </p>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
                  {pt("title", "Testlar")}
                </h1>
                <p className="text-sm text-muted-foreground mt-1.5">
                  {pt("subtitle", "Imtihon darajasidagi savollar bilan mashq qiling")}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setView("results")}
                className="rounded-full px-5 border-border/60 hover:bg-secondary/60 self-start sm:self-auto"
              >
                <Trophy className="h-4 w-4 mr-2" strokeWidth={1.5} />
                Natijalar
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Exam cards */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* SAT English Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}>
              <button
                className="w-full text-left rounded-2xl border border-border/60 bg-card p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-500 group"
                onClick={() => setView("sat-english")}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-primary" strokeWidth={1.5} />
                  </div>
                  <span className="text-xs text-muted-foreground font-medium tabular-nums">
                    {englishLoading ? "..." : totalEnglish.toLocaleString()}
                  </span>
                </div>
                <h3 className="text-lg font-semibold tracking-tight mb-0.5">SAT English</h3>
                <p className="text-xs text-muted-foreground mb-5">Reading & Writing</p>
                
                <div className="space-y-2.5">
                  {SAT_ENGLISH_DOMAINS.map((domain) => (
                    <div key={domain} className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{domain}</span>
                      <span className="text-xs font-medium tabular-nums">{englishLoading ? "..." : englishCounts[domain] || 0}</span>
                    </div>
                  ))}
                </div>
                
                <div className="flex items-center justify-end text-xs font-medium text-primary mt-5 group-hover:translate-x-0.5 transition-transform">
                  Ochish <ChevronRight className="h-3.5 w-3.5 ml-0.5" strokeWidth={1.5} />
                </div>
              </button>
            </motion.div>

            {/* SAT Math Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5 }}>
              <button
                className="w-full text-left rounded-2xl border border-border/60 bg-card p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-500 group"
                onClick={() => setView("sat-math")}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-accent/60 flex items-center justify-center">
                    <Calculator className="h-5 w-5 text-foreground/70" strokeWidth={1.5} />
                  </div>
                  <span className="text-xs text-muted-foreground font-medium tabular-nums">
                    {mathLoading ? "..." : totalMath.toLocaleString()}
                  </span>
                </div>
                <h3 className="text-lg font-semibold tracking-tight mb-0.5">SAT Math</h3>
                <p className="text-xs text-muted-foreground mb-5">Mathematics</p>
                
                <div className="space-y-2.5">
                  {SAT_MATH_DOMAIN_ORDER.map((domain) => (
                    <div key={domain} className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{domain}</span>
                      <span className="text-xs font-medium tabular-nums">{mathLoading ? "..." : mathCounts[domain] || 0}</span>
                    </div>
                  ))}
                </div>
                
                <div className="flex items-center justify-end text-xs font-medium text-primary mt-5 group-hover:translate-x-0.5 transition-transform">
                  Ochish <ChevronRight className="h-3.5 w-3.5 ml-0.5" strokeWidth={1.5} />
                </div>
              </button>
            </motion.div>

            {/* IELTS Card - Coming soon */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>
              <div className="rounded-2xl border border-border/40 bg-card/50 p-6 opacity-60">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-secondary/60 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-muted-foreground/50" strokeWidth={1.5} />
                  </div>
                  <span className="text-[10px] font-medium tracking-widest uppercase text-muted-foreground">Tez kunda</span>
                </div>
                <h3 className="text-lg font-semibold tracking-tight mb-0.5">IELTS</h3>
                <p className="text-xs text-muted-foreground mb-5">International English Language Testing System</p>
                
                <div className="space-y-2.5">
                  {["Reading", "Writing", "Listening"].map((section) => (
                    <div key={section} className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{section}</span>
                      <span className="text-xs text-muted-foreground">—</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
