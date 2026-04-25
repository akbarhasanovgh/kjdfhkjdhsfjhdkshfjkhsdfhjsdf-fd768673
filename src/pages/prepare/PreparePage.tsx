import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useRootCategories } from "@/hooks/usePrep";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  Languages, GraduationCap, School, Award,
  BookOpen, ArrowRight, Sparkles, Target, Clock
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const examIcons: Record<string, React.ElementType> = {
  ielts: Languages,
  sat: GraduationCap,
  dtm: School,
  ap: Award,
};

// Per-exam tonal palette aligned with OnePrep aesthetic
const examTone: Record<string, {
  bg: string; ring: string; icon: string; glow: string; text: string; chip: string;
}> = {
  ielts: {
    bg: "bg-rose-500/10", ring: "ring-rose-500/20", icon: "text-rose-500",
    glow: "from-rose-500/30 via-orange-500/20 to-transparent",
    text: "text-rose-500", chip: "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20",
  },
  sat: {
    bg: "bg-sky-500/10", ring: "ring-sky-500/20", icon: "text-sky-500",
    glow: "from-sky-500/30 via-indigo-500/20 to-transparent",
    text: "text-sky-500", chip: "bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-sky-500/20",
  },
  dtm: {
    bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", icon: "text-emerald-500",
    glow: "from-emerald-500/30 via-teal-500/20 to-transparent",
    text: "text-emerald-500", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
  },
  ap: {
    bg: "bg-violet-500/10", ring: "ring-violet-500/20", icon: "text-violet-500",
    glow: "from-violet-500/30 via-fuchsia-500/20 to-transparent",
    text: "text-violet-500", chip: "bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20",
  },
};

const fallbackTone = examTone.sat;

export default function PreparePage() {
  const { data: categories, isLoading } = useRootCategories();

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Hero with ambient glow */}
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[500px] w-[900px] rounded-full blur-3xl opacity-60 bg-gradient-to-br from-indigo-500/30 via-sky-500/20 to-transparent" />
          <div className="pointer-events-none absolute -top-10 right-0 h-72 w-72 rounded-full blur-3xl opacity-40 bg-gradient-to-br from-rose-500/30 to-transparent" />

          <div className="relative container mx-auto px-4 pt-10 pb-8 sm:pt-14 sm:pb-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-3xl"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3 py-1.5 mb-5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                <span className="text-[11px] font-semibold tracking-wide text-foreground/80">
                  Imtihon tayyorgarlik markazi
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground mb-3">
                Tayyorgarlik
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                IELTS, SAT, DTM va AP imtihonlariga noldan boshlab professional darajagacha — bir joyda tayyorlaning.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  { icon: Target, label: "Real test formati" },
                  { icon: Clock, label: "Vaqt limiti" },
                  { icon: Sparkles, label: "AI baholash" },
                ].map((item) => (
                  <div key={item.label} className="inline-flex items-center gap-1.5 rounded-full bg-card/50 backdrop-blur-xl border border-border/50 px-2.5 py-1">
                    <item.icon className="h-3 w-3 text-indigo-500" />
                    <span className="text-[11px] font-medium text-foreground/75">{item.label}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Exam Cards */}
        <div className="container mx-auto px-4 pb-12">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-44 rounded-3xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories?.map((cat, i) => {
                const Icon = examIcons[cat.exam_type] || BookOpen;
                const tone = examTone[cat.exam_type] || fallbackTone;
                return (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.07 }}
                  >
                    <Link to={`/prepare/${cat.exam_type}`} className="block group">
                      <div className="relative overflow-hidden rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-6 sm:p-7 transition-all duration-300 hover:border-border hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-foreground/5">
                        {/* Ambient glow */}
                        <div className={cn(
                          "pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full blur-3xl opacity-40 group-hover:opacity-70 transition-opacity bg-gradient-to-br",
                          tone.glow
                        )} />

                        <div className="relative">
                          <div className="flex items-start justify-between mb-5">
                            <div className={cn(
                              "h-12 w-12 rounded-2xl flex items-center justify-center ring-1 ring-inset",
                              tone.bg, tone.ring
                            )}>
                              <Icon className={cn("h-5 w-5", tone.icon)} strokeWidth={2.2} />
                            </div>
                            <div className={cn(
                              "rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset",
                              tone.chip
                            )}>
                              {cat.exam_type}
                            </div>
                          </div>

                          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-1.5">
                            {cat.name}
                          </h2>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-6 leading-relaxed">
                            {cat.description}
                          </p>

                          <div className={cn(
                            "inline-flex items-center gap-1.5 text-sm font-semibold transition-transform group-hover:translate-x-0.5",
                            tone.text
                          )}>
                            <span>Boshlash</span>
                            <ArrowRight className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
