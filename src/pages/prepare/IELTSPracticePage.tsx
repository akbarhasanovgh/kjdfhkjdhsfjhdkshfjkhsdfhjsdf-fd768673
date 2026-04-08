import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useIELTSTests, useGenerateIELTSTest } from "@/hooks/useIELTSTests";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, BookOpen, Headphones, PenLine, Mic,
  Sparkles, Loader2, ChevronRight, Clock, Target,
  FileText, Plus, Monitor
} from "lucide-react";

const sectionIcons: Record<string, React.ElementType> = {
  reading: BookOpen,
  listening: Headphones,
  writing: PenLine,
  speaking: Mic,
};

const sectionColors: Record<string, string> = {
  reading: "text-blue-500 bg-blue-500/10 border-blue-500/30",
  listening: "text-purple-500 bg-purple-500/10 border-purple-500/30",
  writing: "text-emerald-500 bg-emerald-500/10 border-emerald-500/30",
  speaking: "text-orange-500 bg-orange-500/10 border-orange-500/30",
};

export default function IELTSPracticePage() {
  const { data: tests, isLoading } = useIELTSTests();
  const generateTest = useGenerateIELTSTest();
  const navigate = useNavigate();
  const [generatingSection, setGeneratingSection] = useState<string | null>(null);

  const handleGenerate = async (section: string) => {
    setGeneratingSection(section);
    try {
      const result = await generateTest.mutateAsync({ section, test_type: "academic" });
      if (result?.test_id) {
        navigate(`/prepare/ielts/test/${result.test_id}?section=${section}`);
      }
    } finally {
      setGeneratingSection(null);
    }
  };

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
                  IELTS Practice Tests
                </h1>
                <p className="text-sm opacity-70">
                  Computer-Delivered IELTS simulyatsiyasi — real exam muhiti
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

        <div className="container mx-auto px-4 py-8">
          {/* Generate New Test */}
          <div className="mb-8">
            <h2 className="text-lg font-black uppercase tracking-wide mb-4">Yangi Test Yaratish</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {["reading", "listening", "writing", "speaking"].map((sec) => {
                const Icon = sectionIcons[sec];
                const isGen = generatingSection === sec;
                return (
                  <button
                    key={sec}
                    onClick={() => handleGenerate(sec)}
                    disabled={!!generatingSection}
                    className={cn(
                      "border-2 border-foreground/10 p-4 flex flex-col items-center gap-2",
                      "hover:border-foreground hover:bg-secondary/50 transition-all",
                      "disabled:opacity-40 disabled:cursor-not-allowed"
                    )}
                  >
                    {isGen ? (
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    ) : (
                      <div className={cn("w-10 h-10 flex items-center justify-center border rounded-sm", sectionColors[sec])}>
                        <Icon className="w-5 h-5" />
                      </div>
                    )}
                    <span className="text-xs font-bold uppercase">{sec}</span>
                    {isGen && <span className="text-[10px] text-muted-foreground">Yaratilmoqda...</span>}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => handleGenerate("full")}
              disabled={!!generatingSection}
              className={cn(
                "w-full mt-3 border-2 border-foreground p-4 flex items-center justify-center gap-3",
                "hover:bg-foreground hover:text-background transition-all font-bold uppercase text-sm",
                "disabled:opacity-40 disabled:cursor-not-allowed"
              )}
            >
              {generatingSection === "full" ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> To'liq test yaratilmoqda...</>
              ) : (
                <><Plus className="w-4 h-4" /> To'liq IELTS Test Yaratish (4 seksiya)</>
              )}
            </button>
          </div>

          {/* Existing Tests */}
          <div>
            <h2 className="text-lg font-black uppercase tracking-wide mb-4">Mavjud Testlar</h2>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-none" />)}
              </div>
            ) : !tests?.length ? (
              <div className="border-2 border-dashed border-foreground/20 p-12 text-center">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <h3 className="text-lg font-black uppercase mb-2">Hali testlar yo'q</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Yuqoridagi tugmalardan yangi test yarating
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {tests.map((test: any, i: number) => (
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
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                            {test.test_type === "academic" ? "Academic" : "General"}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                            {test.difficulty_level}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">
                            Band {test.target_band}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
