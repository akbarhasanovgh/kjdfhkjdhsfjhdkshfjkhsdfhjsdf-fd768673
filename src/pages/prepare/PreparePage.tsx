import { Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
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

// What each exam track actually offers — shown on the hub card so users
// know exactly what to expect before clicking in.
const examBlurb: Record<string, string> = {
  ielts: "Cambridge IELTS 10–19 testlari. Reading, Listening, Writing va Speaking — to'liq simulyatsiya.",
  sat: "Real Digital SAT savollari. Math va English bo'limlari, har bir javobga tushuntirish.",
  dtm: "DTM blok va fan testlari, o'zbek tilida tushuntirishlar bilan.",
  ap: "AP fanlari uchun nazariy darslar va mashq savollari.",
};

// Per-exam tonal palette aligned with OnePrep aesthetic
const examTone: Record<string, {
  bg: string; ring: string; icon: string; glow: string; text: string; chip: string;
}> = {
  ielts: {
    bg: "bg-primary/10", ring: "ring-primary/20", icon: "text-primary",
    glow: "from-primary/30 via-primary/20 to-transparent",
    text: "text-primary", chip: "bg-primary/10 text-primary dark:text-primary ring-primary/20",
  },
  sat: {
    bg: "bg-primary/10", ring: "ring-primary/20", icon: "text-primary",
    glow: "from-primary/30 via-primary/20 to-transparent",
    text: "text-primary", chip: "bg-primary/10 text-primary dark:text-primary ring-primary/20",
  },
  dtm: {
    bg: "bg-primary/10", ring: "ring-primary/20", icon: "text-primary",
    glow: "from-primary/30 via-primary/20 to-transparent",
    text: "text-primary", chip: "bg-primary/10 text-primary ring-primary/20",
  },
  ap: {
    bg: "bg-primary/10", ring: "ring-primary/20", icon: "text-primary",
    glow: "from-primary/30 via-primary/20 to-transparent",
    text: "text-primary", chip: "bg-primary/10 text-primary dark:text-primary ring-primary/20",
  },
};

const fallbackTone = examTone.sat;

export default function PreparePage() {
  const { data: categories, isLoading } = useRootCategories();

  return (
    <SidebarLayout>
      <div className="relative min-h-screen overflow-hidden">
        <div className="relative">
          <div className="relative container mx-auto px-4 pt-10 pb-8 sm:pt-14 sm:pb-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-3xl"
            >
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground mb-3">
                Tayyorgarlik
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                IELTS, SAT, DTM va AP imtihonlariga noldan boshlab professional darajagacha — bir joyda tayyorlaning.
              </p>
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
                    <Link to={`/prepare/${cat.exam_type}`} className="block group h-full">
                      <div className="relative overflow-hidden rounded-3xl bg-card border border-border p-7 sm:p-9 h-full min-h-[260px] flex flex-col transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-foreground/5">
                        <div className="flex items-center gap-3 mb-4">
                          <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center ring-1", tone.bg, tone.ring)}>
                            <Icon className={cn("h-5 w-5", tone.icon)} strokeWidth={2.2} />
                          </div>
                        </div>

                        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                          {cat.name}
                        </h2>
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-3">
                          {examBlurb[cat.exam_type] ?? "Tematik darslar va mashqlar."}
                        </p>

                        <div className="mt-auto pt-6">
                          <div className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition-all group-hover:border-primary group-hover:text-primary">
                            <span>Boshlash</span>
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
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
    </SidebarLayout>
  );
}
