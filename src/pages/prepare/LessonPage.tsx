import { useParams, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMarkLessonComplete, useUserPrepProgress, type PrepLesson } from "@/hooks/usePrep";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, CheckCircle2, FileText, Clock, ChevronLeft, ChevronRight, Sparkles
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useMemo } from "react";

const examTone: Record<string, { bg: string; ring: string; icon: string; accent: string; bar: string; glow: string }> = {
  ielts: { bg: "bg-rose-500/10", ring: "ring-rose-500/20", icon: "text-rose-500", accent: "text-rose-500", bar: "bg-rose-500", glow: "from-rose-500/30 via-orange-500/20 to-transparent" },
  sat: { bg: "bg-sky-500/10", ring: "ring-sky-500/20", icon: "text-sky-500", accent: "text-sky-500", bar: "bg-sky-500", glow: "from-sky-500/30 via-indigo-500/20 to-transparent" },
  dtm: { bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", icon: "text-emerald-500", accent: "text-emerald-500", bar: "bg-emerald-500", glow: "from-emerald-500/30 via-teal-500/20 to-transparent" },
  ap: { bg: "bg-violet-500/10", ring: "ring-violet-500/20", icon: "text-violet-500", accent: "text-violet-500", bar: "bg-violet-500", glow: "from-violet-500/30 via-fuchsia-500/20 to-transparent" },
};

export default function LessonPage() {
  const { examType, lessonId } = useParams<{ examType: string; lessonId: string }>();
  const markComplete = useMarkLessonComplete();
  const { data: progress } = useUserPrepProgress();
  const tone = examTone[examType || ""] || examTone.sat;

  const { data: lesson, isLoading } = useQuery({
    queryKey: ["prep-lesson", lessonId],
    queryFn: async () => {
      if (!lessonId) return null;
      const { data, error } = await supabase
        .from("prep_lessons")
        .select("*")
        .eq("id", lessonId)
        .single();
      if (error) throw error;
      return data as PrepLesson;
    },
    enabled: !!lessonId,
  });

  const { data: siblings } = useQuery({
    queryKey: ["prep-lesson-siblings", lesson?.category_id],
    queryFn: async () => {
      if (!lesson?.category_id) return [];
      const { data, error } = await supabase
        .from("prep_lessons")
        .select("id, title, order_index")
        .eq("category_id", lesson.category_id)
        .order("order_index");
      if (error) throw error;
      return data;
    },
    enabled: !!lesson?.category_id,
  });

  const isCompleted = useMemo(
    () => progress?.some((p) => p.lesson_id === lessonId && p.is_completed),
    [progress, lessonId]
  );

  const currentIndex = siblings?.findIndex((s) => s.id === lessonId) ?? -1;
  const prevLesson = currentIndex > 0 ? siblings?.[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && siblings && currentIndex < siblings.length - 1
    ? siblings[currentIndex + 1]
    : null;

  if (isLoading) {
    return (
      <SidebarLayout>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <Skeleton className="h-8 w-48 mb-4 rounded-xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </SidebarLayout>
    );
  }

  if (!lesson) {
    return (
      <SidebarLayout>
        <div className="container mx-auto px-4 py-16 text-center">
          <p className="text-muted-foreground">Dars topilmadi</p>
          <Link to={`/prepare/${examType}`}>
            <Button variant="outline" className="mt-4 rounded-full">Orqaga</Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-background">
        {/* Hero */}
        <div className="relative overflow-hidden">
          <div className={cn("pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-[700px] rounded-full blur-3xl opacity-40 bg-gradient-to-br", tone.glow)} />

          <div className="relative container mx-auto px-4 py-6 max-w-4xl">
            <Link
              to={`/prepare/${examType}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-4 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {examType?.toUpperCase()} bo'limlari
            </Link>
            <div className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset mb-3",
              tone.bg, tone.ring, tone.accent
            )}>
              <Sparkles className="h-3 w-3" />
              Dars
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              {lesson.title}
            </h1>
            <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
              {lesson.duration_minutes && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {lesson.duration_minutes} daqiqa
                </span>
              )}
              {lesson.difficulty && (
                <span className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                  lesson.difficulty === "beginner" && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
                  lesson.difficulty === "intermediate" && "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
                  lesson.difficulty === "advanced" && "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20"
                )}>
                  {lesson.difficulty === "beginner" ? "Boshlang'ich" : lesson.difficulty === "intermediate" ? "O'rta" : "Yuqori"}
                </span>
              )}
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="container mx-auto px-4 pb-10 max-w-4xl"
        >
          {/* Video */}
          {lesson.video_id && (
            <div className="rounded-2xl overflow-hidden border border-border/60 bg-foreground mb-5 aspect-video">
              <iframe
                src={`https://www.youtube.com/embed/${lesson.video_id}`}
                title={lesson.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {/* Text Content */}
          {lesson.content_text && (
            <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 p-6 sm:p-8 mb-5">
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{lesson.content_text}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* No content */}
          {!lesson.video_id && !lesson.content_text && (
            <div className="rounded-3xl bg-card/40 backdrop-blur-xl border border-dashed border-border/60 p-12 text-center mb-5">
              <FileText className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Material tez kunda qo'shiladi</p>
            </div>
          )}

          {/* Mark Complete */}
          <div className={cn(
            "flex items-center justify-between rounded-2xl bg-card/60 backdrop-blur-xl border p-4 mb-5",
            isCompleted ? cn("ring-1 ring-inset", tone.ring, "border-transparent") : "border-border/60"
          )}>
            <div className="flex items-center gap-3">
              <div className={cn(
                "h-9 w-9 rounded-xl flex items-center justify-center ring-1 ring-inset",
                isCompleted ? cn(tone.bg, tone.ring) : "bg-foreground/5 ring-border"
              )}>
                <CheckCircle2 className={cn("h-4 w-4", isCompleted ? tone.icon : "text-muted-foreground")} />
              </div>
              <span className="text-sm font-semibold">
                {isCompleted ? "Dars tugatilgan" : "Darsni tugatdingizmi?"}
              </span>
            </div>
            {!isCompleted && (
              <Button
                onClick={() => lessonId && markComplete.mutate(lessonId)}
                disabled={markComplete.isPending}
                className={cn("rounded-full text-white font-semibold text-xs", tone.bar)}
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                Tugatdim
              </Button>
            )}
          </div>

          {/* Prev/Next */}
          <div className="grid grid-cols-2 gap-3">
            {prevLesson ? (
              <Link
                to={`/prepare/${examType}/lesson/${prevLesson.id}`}
                className="group rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border p-3.5 transition-all hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  <ChevronLeft className="h-3 w-3" />
                  Oldingi
                </div>
                <p className={cn("text-xs font-semibold truncate transition-colors", `group-hover:${tone.accent}`)}>
                  {prevLesson.title}
                </p>
              </Link>
            ) : <div />}
            {nextLesson ? (
              <Link
                to={`/prepare/${examType}/lesson/${nextLesson.id}`}
                className="group rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border p-3.5 transition-all hover:-translate-y-0.5 text-right"
              >
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 justify-end">
                  Keyingi
                  <ChevronRight className="h-3 w-3" />
                </div>
                <p className={cn("text-xs font-semibold truncate transition-colors", `group-hover:${tone.accent}`)}>
                  {nextLesson.title}
                </p>
              </Link>
            ) : <div />}
          </div>
        </motion.div>
      </div>
    </SidebarLayout>
  );
}
