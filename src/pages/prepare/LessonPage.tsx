import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMarkLessonComplete, useUserPrepProgress, type PrepLesson } from "@/hooks/usePrep";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import ReactMarkdown from "react-markdown";
import { useMemo } from "react";
import { ArrowLeft, CaretLeft, CaretRight, CheckCircle, Clock, FileText, Layout, Play } from "@phosphor-icons/react";

export default function LessonPage() {
  const { examType, lessonId } = useParams<{ examType: string; lessonId: string }>();
  const markComplete = useMarkLessonComplete();
  const { data: progress } = useUserPrepProgress();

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

  // Get sibling lessons for prev/next navigation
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
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-48 mb-4" />
          <Skeleton className="h-64 w-full" />
        </div>
      </Layout>
    );
  }

  if (!lesson) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-16 text-center">
          <p className="text-muted-foreground">Dars topilmadi</p>
          <Link to={`/prepare/${examType}`}>
            <Button variant="outline" className="mt-4">Orqaga</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-foreground text-background border-b-2 border-foreground">
          <div className="container mx-auto px-4 py-5">
            <Link
              to={`/prepare/${examType}`}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide opacity-70 hover:opacity-100 mb-3 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" />
              {examType?.toUpperCase()} bo'limlari
            </Link>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
              {lesson.title}
            </h1>
            <div className="flex items-center gap-3 mt-2 text-xs opacity-70">
              {lesson.duration_minutes && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {lesson.duration_minutes} daqiqa
                </span>
              )}
              {lesson.difficulty && (
                <span className="uppercase tracking-wider font-bold">
                  {lesson.difficulty === "beginner"
                    ? "Boshlang'ich"
                    : lesson.difficulty === "intermediate"
                    ? "O'rta"
                    : "Yuqori"}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6 max-w-4xl">
          {/* Video */}
          {lesson.video_id && (
            <div className="border-2 border-foreground mb-6 aspect-video">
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
            <div className="border-2 border-foreground/10 p-6 sm:p-8 mb-6">
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{lesson.content_text}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* No content placeholder */}
          {!lesson.video_id && !lesson.content_text && (
            <div className="border-2 border-dashed border-foreground/20 p-12 text-center mb-6">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p className="text-sm text-muted-foreground">
                Material tez kunda qo'shiladi
              </p>
            </div>
          )}

          {/* Mark Complete */}
          <div className="flex items-center justify-between border-2 border-foreground p-4 mb-6">
            <span className="text-sm font-bold">
              {isCompleted ? "✅ Dars tugatilgan" : "Darsni tugatdingizmi?"}
            </span>
            {!isCompleted && (
              <Button
                onClick={() => lessonId && markComplete.mutate(lessonId)}
                disabled={markComplete.isPending}
                className="rounded-none bg-accent text-accent-foreground font-bold uppercase text-xs"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Tugatdim
              </Button>
            )}
          </div>

          {/* Prev/Next Navigation */}
          <div className="flex items-center justify-between gap-4">
            {prevLesson ? (
              <Link
                to={`/prepare/${examType}/lesson/${prevLesson.id}`}
                className="flex items-center gap-2 text-sm font-bold hover:text-accent transition-colors"
              >
                <CaretLeft className="w-4 h-4" />
                <span className="truncate max-w-[200px]">{prevLesson.title}</span>
              </Link>
            ) : (
              <div />
            )}
            {nextLesson ? (
              <Link
                to={`/prepare/${examType}/lesson/${nextLesson.id}`}
                className="flex items-center gap-2 text-sm font-bold hover:text-accent transition-colors"
              >
                <span className="truncate max-w-[200px]">{nextLesson.title}</span>
                <CaretRight className="w-4 h-4" />
              </Link>
            ) : (
              <div />
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
