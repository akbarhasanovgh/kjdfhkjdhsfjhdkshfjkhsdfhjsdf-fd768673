import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, BookOpen, FileText, ChevronDown, ChevronRight, ArrowLeft, Headphones, PenTool } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { MockTestResults } from "@/components/learning/MockTestResults";
import { useSubscription } from "@/hooks/useSubscription";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import { useExamCategoryCounts, useExamQuestionsBySkill } from "@/hooks/useExamPassages";
import { SkillQuestionRunner } from "@/components/learning/SkillQuestionRunner";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

// Define the category structure for each exam type
const SAT_DOMAINS: Record<string, string[]> = {
  "Craft and Structure": ["Cross-Text Connections", "Text Structure and Purpose", "Words in Context"],
  "Expression of Ideas": ["Rhetorical Synthesis", "Transitions"],
  "Information and Ideas": ["Central Ideas and Details", "Command of Evidence", "Inferences"],
  "Standard English Conventions": ["Boundaries", "Form, Structure, and Sense"],
};

const IELTS_DOMAINS: Record<string, Record<string, string[]>> = {
  Reading: {
    "Reading Comprehension": ["Multiple Choice", "True/False/Not Given", "Matching Headings", "Summary Completion", "Short Answer"],
  },
  Writing: {
    "Task 1": ["Academic Report", "Graph Description", "Process Description"],
    "Task 2": ["Opinion Essay", "Discussion Essay", "Problem-Solution Essay"],
  },
  Listening: {
    "Section 1-2": ["Form Completion", "Multiple Choice", "Map Labelling"],
    "Section 3-4": ["Sentence Completion", "Matching", "Summary Completion"],
  },
};

interface CategoryAccordionProps {
  domain: string;
  skills: string[];
  counts: Record<string, number>;
  domainTotal: number;
  onSkillClick: (domain: string, skill: string) => void;
  accentColor: string;
}

function CategoryAccordion({ domain, skills, counts, domainTotal, onSkillClick, accentColor }: CategoryAccordionProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="mb-4">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-3 border-b-2 border-foreground/10 hover:border-foreground/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <motion.div animate={{ rotate: isOpen ? 0 : -90 }} transition={{ duration: 0.2 }}>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </motion.div>
          <span className="font-black uppercase tracking-tight text-sm">{domain}</span>
        </div>
        <Badge className={cn("font-black text-xs border-0", accentColor)}>
          {domainTotal}
        </Badge>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="ml-2 border-l-2 border-foreground/10">
              {skills.map((skill) => {
                const count = counts[`${domain}::${skill}`] || 0;
                return (
                  <button
                    key={skill}
                    onClick={() => onSkillClick(domain, skill)}
                    className={cn(
                      "w-full flex items-center justify-between py-3 px-4",
                      "hover:bg-secondary/80 transition-colors text-left",
                      "border-b border-foreground/5 last:border-b-0"
                    )}
                  >
                    <span className="text-sm font-medium">{skill}</span>
                    <Badge variant="outline" className="font-bold text-xs shrink-0 ml-2">
                      {count}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type ExamView = "home" | "sat" | "ielts" | "results";
type ActiveSkill = { examType: string; domain: string; skill: string } | null;

export default function MockTestsPage() {
  const { user } = useAuth();
  const { canAccessMockTests } = useSubscription();
  const [view, setView] = useState<ExamView>("home");
  const [activeSkill, setActiveSkill] = useState<ActiveSkill>(null);
  const [ieltsSection, setIeltsSection] = useState<string>("Reading");

  const { data: satCounts } = useExamCategoryCounts("sat");
  const { data: ieltsCounts } = useExamCategoryCounts("ielts");

  const { data: skillQuestions } = useExamQuestionsBySkill(
    activeSkill?.examType || "",
    activeSkill?.domain || "",
    activeSkill?.skill || ""
  );

  // Build count maps
  const buildCountMap = (data: any[] | undefined) => {
    const map: Record<string, number> = {};
    data?.forEach((q) => {
      const key = `${q.domain}::${q.skill}`;
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  };

  const getDomainTotal = (data: any[] | undefined, domain: string) => {
    return data?.filter((q) => q.domain === domain).length || 0;
  };

  const satCountMap = buildCountMap(satCounts);
  const ieltsCountMap = buildCountMap(ieltsCounts);

  const totalSat = satCounts?.length || 0;
  const totalIelts = ieltsCounts?.length || 0;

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

  // Question runner for a specific skill
  if (activeSkill && skillQuestions && skillQuestions.length > 0) {
    return (
      <SkillQuestionRunner
        examType={activeSkill.examType}
        domain={activeSkill.domain}
        skill={activeSkill.skill}
        questions={skillQuestions}
        onExit={() => setActiveSkill(null)}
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

  // SAT category view
  if (view === "sat") {
    return (
      <SidebarLayout>
        <div className="min-h-screen">
          <div className="bg-blue-brand border-b-4 border-foreground">
            <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setView("home")}
                  className="text-white hover:bg-white/20 border-2 border-white/30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
                      SAT English
                    </h1>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {totalSat.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-white/80 text-sm font-medium mt-1">
                    Digital SAT Reading & Writing
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto px-4 py-6">
            <Card className="border-2 border-foreground">
              <CardContent className="p-4 sm:p-6">
                {Object.entries(SAT_DOMAINS).map(([domain, skills]) => (
                  <CategoryAccordion
                    key={domain}
                    domain={domain}
                    skills={skills}
                    counts={satCountMap}
                    domainTotal={getDomainTotal(satCounts, domain)}
                    onSkillClick={(d, s) => setActiveSkill({ examType: "sat", domain: d, skill: s })}
                    accentColor="bg-green-brand/20 text-green-brand"
                  />
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // IELTS category view
  if (view === "ielts") {
    const sectionDomains = IELTS_DOMAINS[ieltsSection] || {};
    const sectionIcon = ieltsSection === "Reading" ? BookOpen : ieltsSection === "Writing" ? PenTool : Headphones;
    const SectionIcon = sectionIcon;

    return (
      <SidebarLayout>
        <div className="min-h-screen">
          <div className="bg-green-brand border-b-4 border-foreground">
            <div className="max-w-4xl mx-auto px-4 py-6 md:py-8">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setView("home")}
                  className="text-white hover:bg-white/20 border-2 border-white/30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
                      IELTS Academic
                    </h1>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {totalIelts.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-white/80 text-sm font-medium mt-1">
                    International English Language Testing System
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section tabs */}
          <div className="max-w-4xl mx-auto px-4 pt-6">
            <div className="flex gap-2 mb-6">
              {Object.keys(IELTS_DOMAINS).map((section) => (
                <Button
                  key={section}
                  variant={ieltsSection === section ? "default" : "outline"}
                  onClick={() => setIeltsSection(section)}
                  className={cn(
                    "font-bold uppercase tracking-wide border-2 border-foreground",
                    ieltsSection === section
                      ? "bg-foreground text-background shadow-brutal-sm"
                      : "hover:bg-secondary"
                  )}
                >
                  {section === "Reading" && <BookOpen className="h-4 w-4 mr-2" />}
                  {section === "Writing" && <PenTool className="h-4 w-4 mr-2" />}
                  {section === "Listening" && <Headphones className="h-4 w-4 mr-2" />}
                  {section}
                </Button>
              ))}
            </div>

            <Card className="border-2 border-foreground">
              <CardContent className="p-4 sm:p-6">
                {Object.entries(sectionDomains).map(([domain, skills]) => (
                  <CategoryAccordion
                    key={domain}
                    domain={domain}
                    skills={skills}
                    counts={ieltsCountMap}
                    domainTotal={getDomainTotal(ieltsCounts, domain)}
                    onSkillClick={(d, s) => setActiveSkill({ examType: "ielts", domain: d, skill: s })}
                    accentColor="bg-green-brand/20 text-green-brand"
                  />
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // Home view - two exam cards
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
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-foreground uppercase tracking-tight">
                    Tests
                  </h1>
                  <p className="text-foreground/80 font-medium mt-1">
                    Practice with exam-grade questions
                  </p>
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
          <div className="grid gap-6 sm:grid-cols-2">
            {/* SAT Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.3 }}
            >
              <Card
                className={cn(
                  "overflow-hidden cursor-pointer group",
                  "hover:shadow-brutal hover:-translate-y-1",
                  "transition-all duration-200 border-2 border-foreground"
                )}
                onClick={() => setView("sat")}
              >
                <div className="h-3 bg-blue-brand" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">
                      SAT
                    </CardTitle>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {totalSat.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">
                    Digital SAT Reading & Writing
                  </p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {Object.entries(SAT_DOMAINS).map(([domain, skills]) => (
                      <div key={domain} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{domain}</span>
                        <Badge variant="outline" className="text-xs font-bold">
                          {getDomainTotal(satCounts, domain)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-end text-sm font-bold text-blue-brand group-hover:translate-x-1 transition-transform">
                    Open <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* IELTS Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.3 }}
            >
              <Card
                className={cn(
                  "overflow-hidden cursor-pointer group",
                  "hover:shadow-brutal hover:-translate-y-1",
                  "transition-all duration-200 border-2 border-foreground"
                )}
                onClick={() => setView("ielts")}
              >
                <div className="h-3 bg-green-brand" />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-black uppercase tracking-tight">
                      IELTS
                    </CardTitle>
                    <Badge className="bg-yellow-brand text-foreground font-black text-sm border-0 px-3 py-1">
                      {totalIelts.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">
                    IELTS Academic — Reading, Writing, Listening
                  </p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {Object.keys(IELTS_DOMAINS).map((section) => {
                      const sectionCount = ieltsCounts?.filter((q) => {
                        const ep = q.exam_passages as any;
                        return ep?.section === section;
                      }).length || 0;
                      return (
                        <div key={section} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            {section === "Reading" && <BookOpen className="h-3 w-3" />}
                            {section === "Writing" && <PenTool className="h-3 w-3" />}
                            {section === "Listening" && <Headphones className="h-3 w-3" />}
                            {section}
                          </div>
                          <Badge variant="outline" className="text-xs font-bold">
                            {sectionCount}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-end text-sm font-bold text-green-brand group-hover:translate-x-1 transition-transform">
                    Open <ChevronRight className="h-4 w-4 ml-1" />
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
