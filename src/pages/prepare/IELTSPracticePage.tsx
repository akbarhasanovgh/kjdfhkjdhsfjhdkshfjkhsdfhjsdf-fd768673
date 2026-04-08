import { useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useIELTSTests, useIELTSTestAttempts } from "@/hooks/useIELTSTests";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, BookOpen, Headphones, PenLine, Mic,
  ChevronRight, Monitor, FileText, GraduationCap,
  Play, Target, Sparkles, Clock, Trophy
} from "lucide-react";

type TabMode = "practice" | "learn";

const practiceSections = [
  {
    key: "reading",
    title: "Reading",
    icon: BookOpen,
    description: "Academic passage o'qish va savollarni yechish",
  },
  {
    key: "listening",
    title: "Listening",
    icon: Headphones,
    description: "Audio tinglash va savollarni yechish",
  },
  {
    key: "writing",
    title: "Writing",
    icon: PenLine,
    description: "Task 1 va Task 2 yozish mashqlari",
  },
  {
    key: "speaking",
    title: "Speaking",
    icon: Mic,
    description: "Part 1-3 gaplashish mashqlari",
  },
];

const learnSections = [
  {
    key: "reading",
    title: "Reading Strategies",
    icon: BookOpen,
    description: "O'qish strategiyalari va texnikalari",
    keywords: ["reading"],
  },
  {
    key: "listening",
    title: "Listening Skills",
    icon: Headphones,
    description: "Tinglash ko'nikmalari va usullari",
    keywords: ["listening"],
  },
  {
    key: "writing",
    title: "Writing Mastery",
    icon: PenLine,
    description: "Yozish mahoratini oshirish",
    keywords: ["writing", "task 1", "task 2"],
  },
  {
    key: "speaking",
    title: "Speaking Confidence",
    icon: Mic,
    description: "Og'zaki nutqni rivojlantirish",
    keywords: ["speaking"],
  },
  {
    key: "general",
    title: "Umumiy tayyorgarlik",
    icon: GraduationCap,
    description: "IELTS uchun umumiy kurslar va qo'llanmalar",
    keywords: [],
  },
];

export default function IELTSPracticePage() {
  const [activeTab, setActiveTab] = useState<TabMode>("practice");
  const [selectedSection, setSelectedSection] = useState<string>("reading");
  const { data: tests, isLoading: testsLoading } = useIELTSTests();
  const { data: attempts } = useIELTSTestAttempts();

  const sections = activeTab === "practice" ? practiceSections : learnSections;
  const currentSection = sections.find((s) => s.key === selectedSection) || sections[0];

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-foreground text-background">
          <div className="container mx-auto px-4 py-6 sm:py-8">
            <Link
              to="/prepare"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide opacity-70 hover:opacity-100 mb-4 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" />
              Barcha imtihonlar
            </Link>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-background/20 border border-background/30 flex items-center justify-center">
                <Monitor className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                  IELTS Tayyorgarlik
                </h1>
                <p className="text-sm opacity-70">
                  Cambridge uslubida mashq qiling va strategiyalarni o'rganing
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 mt-5 text-xs font-bold opacity-60">
              <div className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                <span>Cambridge uslubida</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Real vaqt limiti</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI baholash</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="border-b-2 border-foreground/10">
          <div className="container mx-auto px-4 flex gap-0">
            {[
              { key: "practice" as const, label: "Practice", icon: FileText },
              { key: "learn" as const, label: "O'rganish", icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSelectedSection("reading");
                  }}
                  className={cn(
                    "px-5 py-3.5 text-xs font-bold uppercase tracking-wide flex items-center gap-2 border-b-2 -mb-[2px] transition-colors",
                    activeTab === tab.key
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Sidebar */}
            <div className="lg:w-72 shrink-0">
              <div className="border-2 border-foreground sticky top-20">
                <div className="bg-foreground text-background px-4 py-3">
                  <h3 className="text-xs font-black uppercase tracking-[0.15em]">
                    Bo'limlar
                  </h3>
                </div>
                <div className="divide-y-2 divide-foreground/10">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    return (
                      <button
                        key={section.key}
                        onClick={() => setSelectedSection(section.key)}
                        className={cn(
                          "w-full text-left px-4 py-3 flex items-center gap-3 transition-colors duration-200",
                          currentSection?.key === section.key
                            ? "bg-foreground text-background font-black"
                            : "hover:bg-secondary"
                        )}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-sm font-bold">{section.title}</span>
                        <ChevronRight className="w-4 h-4 ml-auto opacity-50" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {activeTab === "practice" ? (
                <PracticeContent
                  section={currentSection}
                  tests={tests}
                  isLoading={testsLoading}
                  attempts={attempts}
                />
              ) : (
                <LearnContent section={currentSection as typeof learnSections[0]} />
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function PracticeContent({
  section,
  tests,
  isLoading,
  attempts,
}: {
  section: typeof practiceSections[0];
  tests: any[] | undefined;
  isLoading: boolean;
  attempts: any[] | undefined;
}) {
  const Icon = section.icon;
  const attemptedTestIds = new Set(attempts?.map((a) => a.test_id) || []);

  return (
    <motion.div
      key={section.key}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Section Header */}
      <div className="border-2 border-foreground p-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wide">{section.title}</h2>
            <p className="text-[11px] text-muted-foreground">{section.description}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      {attempts && attempts.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Trophy className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-lg font-black">{attempts.length}</p>
            <p className="text-[10px] text-muted-foreground uppercase">Urinishlar</p>
          </div>
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Target className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-lg font-black">
              {attempts[0]?.reading_score || attempts[0]?.listening_score || "—"}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase">Oxirgi Band</p>
          </div>
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Clock className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-lg font-black">
              {attempts[0]?.time_taken_seconds
                ? `${Math.round(attempts[0].time_taken_seconds / 60)}m`
                : "—"}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase">Oxirgi vaqt</p>
          </div>
        </div>
      )}

      {/* Tests List - filtered by section */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-none" />)}
        </div>
      ) : (() => {
        const filteredTests = (tests || []).filter((t: any) => t.sections?.includes(section.key));
        return !filteredTests.length ? (
          <div className="border-2 border-dashed border-foreground/20 p-12 text-center">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <h3 className="text-lg font-black uppercase mb-2">Hali testlar yo'q</h3>
            <p className="text-sm text-muted-foreground">
              {section.title} uchun testlar admin tomonidan yaratiladi va tez orada qo'shiladi
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTests.map((test: any, i: number) => {
              const hasAttempted = attemptedTestIds.has(test.id);
              return (
                <motion.div
                  key={test.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Link
                    to={`/prepare/ielts/test/${test.id}`}
                    className={cn(
                      "flex items-center gap-4 p-4 border-2 border-foreground/10",
                      "hover:border-foreground hover:bg-secondary/50 transition-all group"
                    )}
                  >
                    <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center font-black text-lg shrink-0">
                      {test.test_number}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold truncate group-hover:text-primary transition-colors">
                        {test.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                          {test.test_type === "academic" ? "Academic" : "General"}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                          {test.difficulty_level}
                        </Badge>
                        {hasAttempted && (
                          <Badge className="text-[10px] rounded-none px-1.5 py-0 bg-accent/10 text-accent border-accent/30">
                            ✓ Yechilgan
                          </Badge>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        );
      })()}
    </motion.div>
  );
}

function LearnContent({ section }: { section: typeof learnSections[0] }) {
  const Icon = section.icon;

  return (
    <motion.div
      key={section.key}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Section Header */}
      <div className="border-2 border-foreground p-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wide">{section.title}</h2>
            <p className="text-[11px] text-muted-foreground">{section.description}</p>
          </div>
        </div>
      </div>

      {/* Resources */}
      {section.resources.length > 0 ? (
        <div className="space-y-2">
          {section.resources.map((res, i) => (
            <motion.div
              key={res.title}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <div
                className={cn(
                  "flex items-center gap-4 p-4 border-2 border-foreground/10",
                  "hover:border-foreground hover:bg-secondary/50 transition-all group cursor-pointer"
                )}
              >
                <div className="w-8 h-8 bg-secondary flex items-center justify-center text-xs font-black shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold group-hover:text-primary transition-colors">
                    {res.title}
                  </h4>
                </div>
                <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0 shrink-0">
                  {res.type === "video" ? (
                    <><Play className="w-3 h-3 mr-1" />Video</>
                  ) : (
                    "Dars"
                  )}
                </Badge>
                <ChevronRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="border-2 border-dashed border-foreground/20 p-8 text-center">
          <GraduationCap className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <h3 className="text-sm font-black uppercase mb-1">Materiallar tez kunda</h3>
          <p className="text-[11px] text-muted-foreground">
            Video darslar, YouTube kurslar va interaktiv mashqlar qo'shilmoqda
          </p>
        </div>
      )}
    </motion.div>
  );
}
