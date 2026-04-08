import { useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useIELTSTests, useIELTSTestAttempts } from "@/hooks/useIELTSTests";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, BookOpen, Headphones, PenLine, Mic,
  ChevronRight, Clock, Target, Sparkles, Monitor,
  FileText, GraduationCap, Play, Trophy
} from "lucide-react";

type TabMode = "practice" | "learn";

export default function IELTSPracticePage() {
  const [activeTab, setActiveTab] = useState<TabMode>("practice");
  const { data: tests, isLoading } = useIELTSTests();
  const { data: attempts } = useIELTSTestAttempts();

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Hero Header */}
        <div className="bg-foreground text-background">
          <div className="container mx-auto px-4 py-8 sm:py-12">
            <Link
              to="/prepare/ielts"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide opacity-70 hover:opacity-100 mb-4 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" />
              IELTS Tayyorgarlik
            </Link>

            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-background/10 border border-background/20 flex items-center justify-center">
                <Monitor className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                  IELTS Practice & Learn
                </h1>
                <p className="text-sm opacity-70">
                  Real imtihon muhitida mashq qiling va darslar bilan tayyorlaning
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 mt-6 text-xs font-bold opacity-70">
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
        <div className="border-b-2 border-foreground/10 bg-secondary/30">
          <div className="container mx-auto px-4 flex gap-0">
            {[
              { key: "practice" as const, label: "Practice Tests", icon: FileText },
              { key: "learn" as const, label: "O'rganish", icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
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

        <div className="container mx-auto px-4 py-8">
          {activeTab === "practice" ? (
            <PracticeTab tests={tests} isLoading={isLoading} attempts={attempts} />
          ) : (
            <LearnTab />
          )}
        </div>
      </div>
    </Layout>
  );
}

/* ========== PRACTICE TAB ========== */
function PracticeTab({
  tests,
  isLoading,
  attempts,
}: {
  tests: any[] | undefined;
  isLoading: boolean;
  attempts: any[] | undefined;
}) {
  const attemptedTestIds = new Set(attempts?.map((a) => a.test_id) || []);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-black uppercase tracking-wide mb-1">Mavjud Practice Testlar</h2>
        <p className="text-sm text-muted-foreground">
          Real Computer-Delivered IELTS imtihon simulyatsiyasi — to'g'ri javoblar bilan
        </p>
      </div>

      {/* Stats */}
      {attempts && attempts.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Trophy className="w-5 h-5 mx-auto mb-1 text-yellow-500" />
            <p className="text-lg font-black">{attempts.length}</p>
            <p className="text-[10px] text-muted-foreground uppercase">Urinishlar</p>
          </div>
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Target className="w-5 h-5 mx-auto mb-1 text-blue-500" />
            <p className="text-lg font-black">
              {attempts[0]?.reading_score || attempts[0]?.listening_score || "—"}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase">Oxirgi Band</p>
          </div>
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Clock className="w-5 h-5 mx-auto mb-1 text-green-500" />
            <p className="text-lg font-black">
              {attempts[0]?.time_taken_seconds
                ? `${Math.round(attempts[0].time_taken_seconds / 60)}m`
                : "—"}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase">Oxirgi vaqt</p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-none" />)}
        </div>
      ) : !tests?.length ? (
        <div className="border-2 border-dashed border-foreground/20 p-12 text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <h3 className="text-lg font-black uppercase mb-2">Hali testlar yo'q</h3>
          <p className="text-sm text-muted-foreground">
            Testlar admin tomonidan yaratiladi va tez orada qo'shiladi
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tests.map((test: any, i: number) => {
            const hasAttempted = attemptedTestIds.has(test.id);
            return (
              <motion.div
                key={test.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to={`/prepare/ielts/test/${test.id}`}
                  className={cn(
                    "flex items-center gap-4 p-4 border-2 border-foreground/10",
                    "hover:border-foreground hover:bg-secondary/50 transition-all group"
                  )}
                >
                  <div className="w-12 h-12 bg-foreground text-background flex items-center justify-center font-black text-lg shrink-0">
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
                      <span className="text-[10px] text-muted-foreground">
                        Band {test.target_band}
                      </span>
                      {hasAttempted && (
                        <Badge className="text-[10px] rounded-none px-1.5 py-0 bg-green-500/10 text-green-600 border-green-500/30">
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
      )}
    </div>
  );
}

/* ========== LEARN TAB ========== */
function LearnTab() {
  const sections = [
    {
      title: "Reading",
      icon: BookOpen,
      color: "text-blue-500 bg-blue-500/10 border-blue-500/30",
      description: "Passage o'qish strategiyalari, savol turlari, vaqt boshqaruvi",
      resources: [
        { title: "IELTS Reading — Savol turlari va strategiyalar", type: "lesson" },
        { title: "True/False/Not Given yechish usuli", type: "lesson" },
        { title: "Matching Headings texnikasi", type: "lesson" },
      ],
    },
    {
      title: "Listening",
      icon: Headphones,
      color: "text-purple-500 bg-purple-500/10 border-purple-500/30",
      description: "Tinglash strategiyalari, eslatma olish, spelling e'tibor",
      resources: [
        { title: "IELTS Listening — Section turlari va qiyinchiliklari", type: "lesson" },
        { title: "Note/Form Completion strategiyasi", type: "lesson" },
        { title: "Multiple Choice tinglashda", type: "lesson" },
      ],
    },
    {
      title: "Writing",
      icon: PenLine,
      color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/30",
      description: "Task 1 & 2 yozish, band descriptors, namuna javoblar",
      resources: [
        { title: "Task 1 — Graph va Chart tavsifi", type: "lesson" },
        { title: "Task 2 — Essay yozish strukturasi", type: "lesson" },
        { title: "Band 7+ uchun vocabulary va grammar", type: "lesson" },
      ],
    },
    {
      title: "Speaking",
      icon: Mic,
      color: "text-orange-500 bg-orange-500/10 border-orange-500/30",
      description: "Part 1-3 tayyorgarlik, fluency va pronunciation",
      resources: [
        { title: "Speaking Part 1 — Tez-tez beriladigan savollar", type: "lesson" },
        { title: "Speaking Part 2 — Cue card strategiyasi", type: "lesson" },
        { title: "Speaking Part 3 — Abstract discussion tips", type: "lesson" },
      ],
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-black uppercase tracking-wide mb-1">IELTS O'rganish</h2>
        <p className="text-sm text-muted-foreground">
          Har bir seksiya uchun strategiyalar, darslar va materiallar
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((section, i) => {
          const Icon = section.icon;
          return (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="border-2 border-foreground/10"
            >
              <div className="p-4 flex items-center gap-3 border-b border-foreground/5">
                <div className={cn("w-10 h-10 flex items-center justify-center border rounded-sm", section.color)}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase">{section.title}</h3>
                  <p className="text-[11px] text-muted-foreground">{section.description}</p>
                </div>
              </div>
              <div className="divide-y divide-foreground/5">
                {section.resources.map((res, j) => (
                  <Link
                    key={j}
                    to={`/prepare/ielts`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="w-6 h-6 bg-secondary flex items-center justify-center text-[10px] font-bold shrink-0">
                      {j + 1}
                    </div>
                    <span className="text-xs font-medium group-hover:text-primary transition-colors flex-1">
                      {res.title}
                    </span>
                    <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                      {res.type === "video" ? <><Play className="w-3 h-3 mr-1" />Video</> : "Dars"}
                    </Badge>
                    <ChevronRight className="w-3.5 h-3.5 opacity-30 group-hover:opacity-100" />
                  </Link>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-8 border-2 border-dashed border-foreground/20 p-8 text-center">
        <GraduationCap className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <h3 className="text-sm font-black uppercase mb-1">Ko'proq materiallar tez kunda</h3>
        <p className="text-[11px] text-muted-foreground">
          Video darslar, YouTube kurslar va interaktiv mashqlar qo'shilmoqda
        </p>
      </div>
    </div>
  );
}
