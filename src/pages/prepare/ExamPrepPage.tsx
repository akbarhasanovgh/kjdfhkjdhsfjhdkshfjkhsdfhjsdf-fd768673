import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useExamCategories, usePrepLessons, useUserPrepProgress } from "@/hooks/usePrep";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Languages, GraduationCap, School, Award,
  BookOpen, ArrowLeft, ChevronRight, Lock,
  CheckCircle2, Circle, Play, FileText, Clock,
  Target, Pencil
} from "lucide-react";
import { useState, useMemo } from "react";

const examNames: Record<string, string> = {
  ielts: "IELTS",
  sat: "SAT",
  dtm: "DTM",
  ap: "AP",
};

const examIcons: Record<string, React.ElementType> = {
  ielts: Languages,
  sat: GraduationCap,
  dtm: School,
  ap: Award,
};

export default function ExamPrepPage() {
  const { examType } = useParams<{ examType: string }>();
  const { data: categories, isLoading } = useExamCategories(examType);
  const { data: progress } = useUserPrepProgress();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const rootCategory = categories?.find((c) => !c.parent_id);
  const subCategories = categories?.filter((c) => c.parent_id === rootCategory?.id) || [];

  const selectedCategory = selectedCategoryId
    ? categories?.find((c) => c.id === selectedCategoryId)
    : subCategories[0];

  const Icon = examIcons[examType || ""] || BookOpen;
  const examName = examNames[examType || ""] || examType?.toUpperCase();

  const completedLessonIds = useMemo(
    () => new Set(progress?.filter((p) => p.is_completed).map((p) => p.lesson_id)),
    [progress]
  );

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-foreground text-background border-b-2 border-foreground">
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
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                  {examName} Tayyorgarlik
                </h1>
                <p className="text-sm opacity-70">
                  {rootCategory?.description}
                </p>
              </div>
            </div>

            {/* Practice Button for SAT */}
            {examType === "sat" && (
              <Link to="/learning/mock-tests" className="mt-4 inline-block">
                <Button className="bg-background text-foreground hover:bg-background/90 font-black uppercase text-xs tracking-wide gap-2">
                  <Pencil className="w-4 h-4" />
                  Practice — Testlar yechish
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div className="container mx-auto px-4 py-6">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-none" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Sidebar - Topic List */}
              <div className="lg:w-72 shrink-0">
                <div className="border-2 border-foreground sticky top-20">
                  <div className="bg-foreground text-background px-4 py-3">
                    <h3 className="text-xs font-black uppercase tracking-[0.15em]">
                      Bo'limlar
                    </h3>
                  </div>
                  <div className="divide-y-2 divide-foreground/10">
                    {subCategories.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => setSelectedCategoryId(sub.id)}
                        className={cn(
                          "w-full text-left px-4 py-3 flex items-center gap-3",
                          "transition-colors duration-200",
                          selectedCategory?.id === sub.id
                            ? "bg-foreground text-background font-black"
                            : "hover:bg-secondary"
                        )}
                      >
                        <span className="text-sm font-bold">{sub.name}</span>
                        <ChevronRight className="w-4 h-4 ml-auto opacity-50" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Content - Lessons */}
              <div className="flex-1 min-w-0">
                {selectedCategory ? (
                  <LessonsList
                    categoryId={selectedCategory.id}
                    categoryName={selectedCategory.name}
                    completedLessonIds={completedLessonIds}
                    examType={examType || ""}
                  />
                ) : (
                  <div className="border-2 border-dashed border-foreground/20 p-12 text-center">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-30" />
                    <p className="text-sm text-muted-foreground">
                      Bo'limni tanlang
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function LessonsList({
  categoryId,
  categoryName,
  completedLessonIds,
  examType,
}: {
  categoryId: string;
  categoryName: string;
  completedLessonIds: Set<string>;
  examType: string;
}) {
  const { data: lessons, isLoading } = usePrepLessons(categoryId);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-none" />
        ))}
      </div>
    );
  }

  if (!lessons?.length) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="border-2 border-dashed border-foreground/20 p-12 text-center"
      >
        <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <h3 className="text-lg font-black uppercase mb-2">Darslar tez kunda</h3>
        <p className="text-sm text-muted-foreground">
          {categoryName} uchun materiallar tayyorlanmoqda
        </p>
      </motion.div>
    );
  }

  const completedCount = lessons.filter((l) => completedLessonIds.has(l.id)).length;
  const progressPercent = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  return (
    <div>
      {/* Progress bar */}
      <div className="mb-6 border-2 border-foreground p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-black uppercase tracking-wide">{categoryName}</h3>
          <span className="text-xs font-bold text-muted-foreground">
            {completedCount}/{lessons.length} dars
          </span>
        </div>
        <div className="h-2 bg-secondary border border-foreground/10">
          <div
            className="h-full bg-accent transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Lessons list */}
      <div className="space-y-2">
        {lessons.map((lesson, i) => {
          const isCompleted = completedLessonIds.has(lesson.id);
          return (
            <motion.div
              key={lesson.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link
                to={`/prepare/${examType}/lesson/${lesson.id}`}
                className={cn(
                  "flex items-center gap-4 p-4 border-2",
                  "transition-all duration-200 group",
                  isCompleted
                    ? "border-accent/50 bg-accent/5"
                    : "border-foreground/10 hover:border-foreground hover:bg-secondary/50",
                  !lesson.is_free && "opacity-70"
                )}
              >
                {/* Status icon */}
                <div className="shrink-0">
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 text-accent" />
                  ) : !lesson.is_free ? (
                    <Lock className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <Circle className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>

                {/* Lesson info */}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold truncate group-hover:text-accent transition-colors">
                    {lesson.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    {lesson.content_type === "video" || lesson.content_type === "mixed" ? (
                      <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                        <Play className="w-3 h-3 mr-1" />
                        Video
                      </Badge>
                    ) : null}
                    {lesson.content_type === "text" || lesson.content_type === "mixed" ? (
                      <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                        <FileText className="w-3 h-3 mr-1" />
                        Matn
                      </Badge>
                    ) : null}
                    {lesson.difficulty && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] rounded-none px-1.5 py-0",
                          lesson.difficulty === "beginner" && "border-green-500/50 text-green-600",
                          lesson.difficulty === "intermediate" && "border-yellow-500/50 text-yellow-600",
                          lesson.difficulty === "advanced" && "border-red-500/50 text-red-600"
                        )}
                      >
                        {lesson.difficulty === "beginner"
                          ? "Boshlang'ich"
                          : lesson.difficulty === "intermediate"
                          ? "O'rta"
                          : "Yuqori"}
                      </Badge>
                    )}
                    {lesson.duration_minutes && (
                      <span className="text-[10px] text-muted-foreground">
                        {lesson.duration_minutes} daq
                      </span>
                    )}
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity" />
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
