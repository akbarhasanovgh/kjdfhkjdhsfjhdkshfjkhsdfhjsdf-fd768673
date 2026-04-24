import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Trophy, Calendar, Clock, Target, BookOpenCheck, CheckCircle2 } from "lucide-react";
import { useMockTestResults } from "@/hooks/useMockTests";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface MockTestResultsProps {
  onBack: () => void;
}

export function MockTestResults({ onBack }: MockTestResultsProps) {
  const { data: results, isLoading } = useMockTestResults();

  const getTestTone = (type: string) => {
    switch (type) {
      case "sat":
        return { bg: "bg-sky-500/15", ring: "ring-sky-500/30", text: "text-sky-500" };
      case "toefl":
        return { bg: "bg-amber-500/15", ring: "ring-amber-500/30", text: "text-amber-500" };
      case "ielts":
        return { bg: "bg-emerald-500/15", ring: "ring-emerald-500/30", text: "text-emerald-500" };
      default:
        return { bg: "bg-secondary/70", ring: "ring-border/60", text: "text-muted-foreground" };
    }
  };

  const getGrade = (percentage: number) => {
    if (percentage >= 90) return { grade: "A+", tint: "text-emerald-500", bg: "bg-emerald-500/15", ring: "ring-emerald-500/30" };
    if (percentage >= 80) return { grade: "A", tint: "text-emerald-500", bg: "bg-emerald-500/15", ring: "ring-emerald-500/30" };
    if (percentage >= 70) return { grade: "B", tint: "text-sky-500", bg: "bg-sky-500/15", ring: "ring-sky-500/30" };
    if (percentage >= 60) return { grade: "C", tint: "text-amber-500", bg: "bg-amber-500/15", ring: "ring-amber-500/30" };
    if (percentage >= 50) return { grade: "D", tint: "text-orange-500", bg: "bg-orange-500/15", ring: "ring-orange-500/30" };
    return { grade: "F", tint: "text-rose-500", bg: "bg-rose-500/15", ring: "ring-rose-500/30" };
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const stats = results?.reduce(
    (acc, r) => {
      const percentage = Math.round((r.correct_answers / r.total_questions) * 100);
      return {
        totalTests: acc.totalTests + 1,
        totalQuestions: acc.totalQuestions + r.total_questions,
        totalCorrect: acc.totalCorrect + r.correct_answers,
        avgScore: acc.avgScore + percentage,
      };
    },
    { totalTests: 0, totalQuestions: 0, totalCorrect: 0, avgScore: 0 }
  );

  const averageScore = stats && stats.totalTests > 0 ? Math.round(stats.avgScore / stats.totalTests) : 0;

  const overviewTiles = [
    { Icon: Trophy, value: stats?.totalTests ?? 0, label: "Testlar", bg: "bg-violet-500/10", ring: "ring-violet-500/20", text: "text-violet-500" },
    { Icon: Target, value: `${averageScore}%`, label: "O'rtacha ball", bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", text: "text-emerald-500" },
    { Icon: BookOpenCheck, value: stats?.totalQuestions ?? 0, label: "Savollar", bg: "bg-sky-500/10", ring: "ring-sky-500/20", text: "text-sky-500" },
    { Icon: CheckCircle2, value: stats?.totalCorrect ?? 0, label: "To'g'ri", bg: "bg-amber-500/10", ring: "ring-amber-500/20", text: "text-amber-500" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="rounded-full h-10 w-10 bg-card/70 border border-border/60 hover:bg-card backdrop-blur-sm"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground mb-0.5">
            Sizning tarixingiz
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Test natijalari</h1>
        </div>
      </div>

      {/* Stats Overview */}
      {stats && stats.totalTests > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {overviewTiles.map((t) => (
            <div
              key={t.label}
              className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 text-center"
            >
              <div
                className={cn(
                  "mx-auto w-11 h-11 rounded-2xl flex items-center justify-center ring-1 mb-3",
                  t.bg,
                  t.ring
                )}
              >
                <t.Icon className={cn("h-5 w-5", t.text)} strokeWidth={2.2} />
              </div>
              <p className="text-2xl font-semibold tabular-nums tracking-tight">{t.value}</p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mt-0.5">
                {t.label}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* History */}
      <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">Test tarixi</h2>
          {results && results.length > 0 && (
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {results.length} natija
            </span>
          )}
        </div>
        <div className="p-3">
          {isLoading ? (
            <div className="text-center py-12 text-sm text-muted-foreground">Yuklanmoqda…</div>
          ) : !results || results.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-secondary/60 flex items-center justify-center mb-4">
                <Trophy className="h-6 w-6 text-muted-foreground/60" />
              </div>
              <p className="text-sm font-semibold mb-1">Hali natijalar yo'q</p>
              <p className="text-xs text-muted-foreground">
                Birinchi testingizni topshiring va natijangizni shu yerda kuzating
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {results.map((result, index) => {
                const percentage = Math.round((result.correct_answers / result.total_questions) * 100);
                const g = getGrade(percentage);
                const tone = getTestTone(result.test_type);

                return (
                  <motion.div
                    key={result.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl hover:bg-secondary/40 transition-colors"
                  >
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center font-semibold uppercase text-xs ring-1 shrink-0",
                        tone.bg,
                        tone.ring,
                        tone.text
                      )}
                    >
                      {result.test_type.slice(0, 3)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">
                          {result.test_type.toUpperCase()} Practice Test
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center h-5 px-2 rounded-full text-[10px] font-semibold uppercase tracking-wider ring-1",
                            g.bg,
                            g.ring,
                            g.tint
                          )}
                        >
                          {g.grade}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(result.created_at), "MMM d, yyyy")}
                        </span>
                        {result.time_taken_seconds && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(result.time_taken_seconds)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-semibold tabular-nums tracking-tight">
                        {percentage}%
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {result.correct_answers}/{result.total_questions}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
