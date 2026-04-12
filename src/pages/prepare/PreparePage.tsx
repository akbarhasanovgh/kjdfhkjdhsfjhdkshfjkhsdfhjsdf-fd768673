import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useRootCategories } from "@/hooks/usePrep";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, BookOpen, CaretRight, GraduationCap, Layout, Student, Translate, Trophy } from "@phosphor-icons/react";

const examIcons: Record<string, React.ElementType> = {
  ielts: Translate,
  sat: GraduationCap,
  dtm: Student,
  ap: Trophy,
};

const examColors: Record<string, string> = {
  ielts: "from-red-500 to-orange-500",
  sat: "from-blue-500 to-indigo-500",
  dtm: "from-green-500 to-emerald-500",
  ap: "from-purple-500 to-violet-500",
};

const examBg: Record<string, string> = {
  ielts: "bg-red-500/10 border-red-500/30",
  sat: "bg-blue-500/10 border-blue-500/30",
  dtm: "bg-green-500/10 border-green-500/30",
  ap: "bg-purple-500/10 border-purple-500/30",
};

export default function PreparePage() {
  const { data: categories, isLoading } = useRootCategories();

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-foreground text-background border-b-2 border-foreground">
          <div className="container mx-auto px-4 py-8 sm:py-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 mb-3">
                <BookOpen className="w-6 h-6" />
                <span className="text-xs font-black uppercase tracking-[0.2em] opacity-70">
                  Tayyorgarlik
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-2">
                Imtihonga Tayyorlanish
              </h1>
              <p className="text-sm sm:text-base opacity-80 max-w-xl">
                IELTS, SAT, DTM va AP imtihonlariga noldan boshlab professional darajagacha tayyorlaning
              </p>
            </motion.div>
          </div>
        </div>

        {/* Exam Cards */}
        <div className="container mx-auto px-4 py-8">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-48 rounded-none" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {categories?.map((cat, i) => {
                const Icon = examicons[cat.exam_type] || BookOpen;
                return (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                  >
                    <Link to={`/prepare/${cat.exam_type}`}>
                      <div
                        className={cn(
                          "group relative border-2 border-foreground p-6 sm:p-8",
                          "hover:bg-foreground hover:text-background",
                          "transition-all duration-300 cursor-pointer",
                          "overflow-hidden"
                        )}
                      >
                        {/* Background gradient accent */}
                        <div
                          className={cn(
                            "absolute top-0 right-0 w-32 h-32 opacity-10 rounded-full -translate-y-8 translate-x-8",
                            "bg-gradient-to-br",
                            examColors[cat.exam_type]
                          )}
                        />

                        <div className="relative z-10">
                          <div className={cn(
                            "w-14 h-14 flex items-center justify-center mb-4 border-2",
                            examBg[cat.exam_type],
                            "group-hover:bg-background/20 group-hover:border-background/30",
                            "transition-colors duration-300"
                          )}>
                            <Icon className="w-7 h-7" />
                          </div>

                          <h2 className="text-2xl font-black uppercase tracking-tight mb-2">
                            {cat.name}
                          </h2>
                          <p className="text-sm opacity-70 mb-6 line-clamp-2">
                            {cat.description}
                          </p>

                          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide">
                            <span>Boshlash</span>
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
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
