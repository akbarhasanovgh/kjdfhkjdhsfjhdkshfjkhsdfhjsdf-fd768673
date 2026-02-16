import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, BookOpen, FileText, ChevronDown, ChevronRight, ArrowLeft, Headphones, PenTool, Loader2, Calculator } from "lucide-react";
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

const SAT_MATH_CATEGORIES: { category: string; domains: string[] }[] = [
  {
    category: "Algebra",
    domains: [
      "Linear equations in one variable",
      "Linear functions",
      "Linear equations in two variables",
      "Systems of two linear equations in two variables",
      "Linear inequalities in one or two variables",
    ],
  },
  {
    category: "Advanced Math",
    domains: [
      "Equivalent expressions",
      "Nonlinear equations in one variable and systems of equations in two variables",
      "Nonlinear functions",
    ],
  },
  {
    category: "Problem-Solving and Data Analysis",
    domains: [
      "Ratios, rates, proportional relationships, and units",
      "Percentages",
      "One-variable data: Distributions and measures of center and spread",
      "Two-variable data: Models and scatterplots",
      "Probability and conditional probability",
      "Inference from sample statistics and margin of error",
      "Evaluating statistical claims: Observational studies and experiments",
    ],
  },
  {
    category: "Geometry and Trigonometry",
    domains: [
      "Area and volume",
      "Lines, angles, and triangles",
      "Right triangles and trigonometry",
      "Circles",
    ],
  },
];

interface DomainAccordionProps {
  domain: string;
  count: number;
  onStart: (domain: string) => void;
  accentColor: string;
}

function DomainAccordion({ domain, count, onStart, accentColor }: DomainAccordionProps) {
  return (
    <button
      onClick={() => onStart(domain)}
      className="w-full flex items-center justify-between py-3 px-4 border-b border-foreground/10 hover:bg-secondary/80 transition-colors"
    >
      <span className="font-bold text-sm text-left">{domain}</span>
      <div className="flex items-center gap-3 shrink-0">
        <Badge className={cn("font-black text-xs border-0", accentColor)}>
          {count}
        </Badge>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </button>
  );
}

type ExamView = "home" | "sat-english" | "sat-math" | "results";
type ActiveDomain = string | null;

export default function MockTestsPage() {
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
        <div className="p-6 text-center py-20">
          <div className="w-20 h-20 bg-coral border-2 border-foreground mx-auto mb-6 flex items-center justify-center">
            <BookOpen className="h-10 w-10 text-foreground" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Sign in to take Tests</h2>
          <p className="text-muted-foreground mb-6">Track your progress and save your results</p>
          <Link to="/auth">
            <Button className="bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
              Sign In
            </Button>
          </Link>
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

  // Loading questions for a domain
  if (activeDomain && questionsLoading) {
    return (
      <SidebarLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-blue-brand" />
            <p className="font-bold uppercase tracking-tight">Loading Questions...</p>
            <p className="text-sm text-muted-foreground mt-1">{activeDomain}</p>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // Question runner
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

  // Results view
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
          <div className="bg-blue-brand border-b-4 border-foreground">
            <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => setView("home")} className="text-white hover:bg-white/20 border-2 border-white/30">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">SAT English</h1>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {englishLoading ? "..." : totalEnglish.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-white/80 text-sm font-medium mt-1">Digital SAT Reading & Writing</p>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto px-4 py-6">
            <Card className="border-2 border-foreground">
              <CardContent className="p-4 sm:p-6">
                {englishLoading ? (
                  <div className="flex items-center justify-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin mr-2" />
                    <span className="font-bold">Loading categories...</span>
                  </div>
                ) : (
                  SAT_ENGLISH_DOMAINS.map((domain) => (
                    <DomainAccordion
                      key={domain}
                      domain={domain}
                      count={englishCounts[domain] || 0}
                      onStart={(d) => startDomain("ENGLISH", d)}
                      accentColor="bg-green-brand/20 text-green-brand"
                    />
                  ))
                )}
              </CardContent>
            </Card>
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
          <div className="bg-purple-600 border-b-4 border-foreground">
            <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => setView("home")} className="text-white hover:bg-white/20 border-2 border-white/30">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">SAT Math</h1>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {mathLoading ? "..." : totalMath.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-white/80 text-sm font-medium mt-1">Digital SAT Mathematics</p>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
            {mathLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span className="font-bold">Loading categories...</span>
              </div>
            ) : (
              SAT_MATH_CATEGORIES.map((cat) => {
                const catTotal = cat.domains.reduce((sum, d) => sum + (mathCounts[d] || 0), 0);
                return (
                  <Card key={cat.category} className="border-2 border-foreground">
                    <CardHeader className="pb-2 border-b-2 border-foreground/10">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-black uppercase tracking-tight">{cat.category}</CardTitle>
                        <Badge variant="outline" className="font-black text-xs">{catTotal} questions</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      {cat.domains.map((domain) => (
                        <DomainAccordion
                          key={domain}
                          domain={domain}
                          count={mathCounts[domain] || 0}
                          onStart={(d) => startDomain("MATH", d)}
                          accentColor="bg-purple-500/20 text-purple-600 dark:text-purple-400"
                        />
                      ))}
                    </CardContent>
                  </Card>
                );
              })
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
        <div className="bg-coral border-b-4 border-foreground">
          <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-foreground border-2 border-foreground flex items-center justify-center shrink-0">
                  <FileText className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-foreground uppercase tracking-tight">Tests</h1>
                  <p className="text-foreground/80 font-medium mt-1">Practice with exam-grade questions</p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => setView("results")}
                className="bg-white text-foreground font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal self-start md:self-auto"
              >
                <Trophy className="h-4 w-4 mr-2" />
                View Results
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Exam cards */}
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* SAT English Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.3 }}>
              <Card
                className={cn("overflow-hidden cursor-pointer group hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 border-2 border-foreground")}
                onClick={() => setView("sat-english")}
              >
                <div className="h-3 bg-blue-brand" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">SAT English</CardTitle>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {englishLoading ? "..." : totalEnglish.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">Reading & Writing</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {SAT_ENGLISH_DOMAINS.map((domain) => (
                      <div key={domain} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{domain}</span>
                        <Badge variant="outline" className="text-xs font-bold">{englishLoading ? "..." : englishCounts[domain] || 0}</Badge>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-end text-sm font-bold text-blue-brand group-hover:translate-x-1 transition-transform">
                    Open <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* SAT Math Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.3 }}>
              <Card
                className={cn("overflow-hidden cursor-pointer group hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 border-2 border-foreground")}
                onClick={() => setView("sat-math")}
              >
                <div className="h-3 bg-purple-600" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">SAT Math</CardTitle>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {mathLoading ? "..." : totalMath.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">Mathematics</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {SAT_MATH_CATEGORIES.map((cat) => (
                      <div key={cat.category} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{cat.category}</span>
                        <Badge variant="outline" className="text-xs font-bold">
                          {mathLoading ? "..." : cat.domains.reduce((s, d) => s + (mathCounts[d] || 0), 0)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-end text-sm font-bold text-purple-600 group-hover:translate-x-1 transition-transform">
                    Open <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* IELTS Card - Coming soon */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.3 }}>
              <Card className={cn("overflow-hidden opacity-60 border-2 border-foreground")}>
                <div className="h-3 bg-green-brand" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">IELTS</CardTitle>
                    <Badge className="bg-secondary text-muted-foreground font-black text-sm border-0 px-3 py-1">Coming Soon</Badge>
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
