import { useParams, Link, useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useBoardStore } from "@/stores/boardStore";
import { useExamCategories, usePrepLessons, useUserPrepProgress } from "@/hooks/usePrep";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Languages, GraduationCap, School, Award,
  BookOpen, ArrowLeft, ChevronRight, Lock,
  CheckCircle2, Circle, Play, FileText, Clock,
  Pencil, LayoutDashboard, Sparkles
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

const examTone: Record<string, {
  bg: string; ring: string; icon: string; glow: string; accent: string;
  bar: string; chip: string;
}> = {
  ielts: {
    bg: "bg-rose-500/10", ring: "ring-rose-500/20", icon: "text-rose-500",
    glow: "from-rose-500/30 via-orange-500/20 to-transparent",
    accent: "text-rose-500", bar: "bg-rose-500",
    chip: "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20",
  },
  sat: {
    bg: "bg-sky-500/10", ring: "ring-sky-500/20", icon: "text-sky-500",
    glow: "from-sky-500/30 via-indigo-500/20 to-transparent",
    accent: "text-sky-500", bar: "bg-sky-500",
    chip: "bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-sky-500/20",
  },
  dtm: {
    bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", icon: "text-emerald-500",
    glow: "from-emerald-500/30 via-teal-500/20 to-transparent",
    accent: "text-emerald-500", bar: "bg-emerald-500",
    chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
  },
  ap: {
    bg: "bg-violet-500/10", ring: "ring-violet-500/20", icon: "text-violet-500",
    glow: "from-violet-500/30 via-fuchsia-500/20 to-transparent",
    accent: "text-violet-500", bar: "bg-violet-500",
    chip: "bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20",
  },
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
  const tone = examTone[examType || ""] || examTone.sat;

  const completedLessonIds = useMemo(
    () => new Set(progress?.filter((p) => p.is_completed).map((p) => p.lesson_id)),
    [progress]
  );

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Hero */}
        <div className="relative overflow-hidden">
          <div className={cn(
            "pointer-events-none absolute -top-32 left-1/4 h-[480px] w-[800px] rounded-full blur-3xl opacity-50 bg-gradient-to-br",
            tone.glow
          )} />

          <div className="relative container mx-auto px-4 pt-8 pb-6 sm:pt-10 sm:pb-8">
            <Link
              to="/prepare"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-5 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Barcha imtihonlar
            </Link>

            <div className="flex items-start gap-4 sm:gap-5 max-w-3xl">
              <div className={cn(
                "shrink-0 h-14 w-14 sm:h-16 sm:w-16 rounded-2xl flex items-center justify-center ring-1 ring-inset",
                tone.bg, tone.ring
              )}>
                <Icon className={cn("h-6 w-6 sm:h-7 sm:w-7", tone.icon)} strokeWidth={2.2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset mb-2",
                  tone.chip
                )}>
                  <Sparkles className="h-3 w-3" />
                  Tayyorgarlik
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-2">
                  {examName}
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
                  {rootCategory?.description}
                </p>

                {examType === "sat" && (
                  <Link to="/learning/mock-tests" className="mt-4 inline-block">
                    <Button className="rounded-full bg-sky-500 hover:bg-sky-500/90 text-white font-semibold text-xs gap-2">
                      <Pencil className="h-3.5 w-3.5" />
                      Practice — Testlar yechish
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 pb-10">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-5">
              {/* Sidebar - Topic List */}
              <div className="lg:w-72 shrink-0">
                <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 sticky top-20 overflow-hidden">
                  <div className="px-4 py-3 border-b border-border/60">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Bo'limlar
                    </h3>
                  </div>
                  <div className="p-1.5">
                    {subCategories.map((sub) => {
                      const active = selectedCategory?.id === sub.id;
                      return (
                        <button
                          key={sub.id}
                          onClick={() => setSelectedCategoryId(sub.id)}
                          className={cn(
                            "w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition-colors",
                            active
                              ? cn("bg-foreground/5", tone.accent, "font-semibold")
                              : "text-foreground/80 hover:bg-foreground/5"
                          )}
                        >
                          <span className={cn(
                            "h-1.5 w-1.5 rounded-full transition-colors",
                            active ? tone.bar : "bg-border"
                          )} />
                          <span className="text-sm">{sub.name}</span>
                          <ChevronRight className={cn(
                            "h-3.5 w-3.5 ml-auto transition-opacity",
                            active ? "opacity-100" : "opacity-30"
                          )} />
                        </button>
                      );
                    })}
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
                    tone={tone}
                  />
                ) : (
                  <div className="rounded-3xl bg-card/40 backdrop-blur-xl border border-dashed border-border/60 p-12 text-center">
                    <BookOpen className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">Bo'limni tanlang</p>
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

type Tone = (typeof examTone)[keyof typeof examTone];

function LessonsList({
  categoryId,
  categoryName,
  completedLessonIds,
  examType,
  tone,
}: {
  categoryId: string;
  categoryName: string;
  completedLessonIds: Set<string>;
  examType: string;
  tone: Tone;
}) {
  const { data: lessons, isLoading } = usePrepLessons(categoryId);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const navigate = useNavigate();
  const createBoard = useBoardStore(s => s.createBoard);

  const openInDoska = (course: any) => {
    const boardId = createBoard(course.title || "Yangi doska");
    useBoardStore.getState().setActiveBoard(boardId);
    useBoardStore.getState().addWidget('course', { courseId: course.id });
    navigate(`/learning/board/${boardId}`);
  };

  const courseCategory = examType === "sat" ? "SAT Prep" : examType === "ap" ? "AP Prep" : examType === "ielts" ? "IELTS Prep" : null;
  const { data: courses } = useQuery({
    queryKey: ["prep-section-courses", courseCategory, categoryName],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_courses")
        .select("*")
        .eq("category", courseCategory!)
        .order("title");
      if (error) throw error;
      return data;
    },
    enabled: !!courseCategory,
  });

  const { data: courseVideos } = useQuery({
    queryKey: ["sat-course-videos", selectedCourse?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_videos")
        .select("*")
        .eq("course_id", selectedCourse!.id)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!selectedCourse,
  });

  const apSectionKeywords: Record<string, string[]> = {
    "AP Human Geography": ["human geography"],
    "AP World History": ["world history"],
    "AP Chemistry": ["chemistry"],
    "AP Macroeconomics": ["macroeconomics", "macro unit", "crash course economics"],
    "AP Microeconomics": ["microeconomics", "micro unit"],
    "AP Statistics": ["statistics"],
  };

  const sectionKeywords: Record<string, string[]> = {
    "Reading & Writing": ["reading", "writing"],
    "Algebra": ["algebra", "heart of algebra"],
    "Advanced Math": ["advanced math", "passport"],
    "Problem Solving & Data": ["problem solving", "data analysis"],
    "Geometry & Trigonometry": ["geometry", "trigonometry", "additional topics"],
  };

  const isMathSection = categoryName !== "Reading & Writing";

  const filteredCourses = courses?.filter((c) => {
    const title = c.title.toLowerCase();
    if (examType === "ap") {
      const keywords = apSectionKeywords[categoryName];
      if (!keywords) return false;
      return keywords.some((kw) => title.includes(kw));
    }
    if (examType === "ielts") {
      const sectionLower = categoryName.toLowerCase();
      return title.includes(sectionLower) || title.includes("ielts");
    }
    const keywords = sectionKeywords[categoryName];
    if (!keywords) return false;
    const generalSATTitles = ["sat kursi", "sat math", "digital sat math speedruns"];
    if (title === "sat math" && c.instructor === "The Organic Chemistry Tutor") {
      return isMathSection;
    }
    if (generalSATTitles.some((g) => title === g || title.includes("speedrun"))) return false;
    return keywords.some((kw) => title.includes(kw));
  })
  ?.filter((c, i, arr) => arr.findIndex((x) => x.title === c.title) === i);

  const activeVideo = courseVideos?.find((v) => v.id === activeVideoId) || courseVideos?.[0];

  // Course player view
  if (selectedCourse && courseVideos) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => { setSelectedCourse(null); setActiveVideoId(null); }}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Orqaga
          </button>
          <Button
            size="sm"
            onClick={() => openInDoska(selectedCourse)}
            className="gap-2 rounded-full text-xs font-semibold"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Doskada ochish
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            {activeVideo && (
              <div className="space-y-3">
                <div className="aspect-video rounded-2xl overflow-hidden bg-foreground border border-border/60">
                  <iframe
                    src={`https://www.youtube.com/embed/${activeVideo.youtube_video_id}`}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
                <h3 className="text-base font-semibold tracking-tight">{activeVideo.title}</h3>
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 overflow-hidden">
              <div className="px-4 py-3 border-b border-border/60">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Darslar ({courseVideos.length})
                </h3>
              </div>
              <div className="max-h-[50vh] overflow-y-auto p-1.5">
                {courseVideos.map((video, i) => {
                  const active = activeVideo?.id === video.id;
                  return (
                    <button
                      key={video.id}
                      onClick={() => setActiveVideoId(video.id)}
                      className={cn(
                        "w-full text-left p-2.5 rounded-xl flex items-start gap-3 transition-colors",
                        active ? "bg-foreground/5" : "hover:bg-foreground/5"
                      )}
                    >
                      <span className={cn(
                        "h-7 w-7 rounded-lg flex items-center justify-center text-[11px] font-semibold shrink-0 mt-0.5 ring-1 ring-inset",
                        active ? cn(tone.bg, tone.ring, tone.icon) : "bg-foreground/5 ring-border text-muted-foreground"
                      )}>
                        {active ? <Play className="h-3 w-3" /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={cn(
                          "text-xs font-semibold truncate",
                          active && tone.accent
                        )}>
                          {video.title}
                        </p>
                        {video.duration && (
                          <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Clock className="h-3 w-3" />{video.duration}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    );
  }

  const completedCount = lessons?.filter((l) => completedLessonIds.has(l.id)).length || 0;
  const progressPercent = lessons?.length ? Math.round((completedCount / lessons.length) * 100) : 0;

  return (
    <div>
      {/* Progress card */}
      {lessons && lessons.length > 0 && (
        <div className="mb-5 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-sm font-semibold tracking-tight">{categoryName}</h3>
            <span className={cn("text-xs font-semibold", tone.accent)}>
              {completedCount}/{lessons.length} dars · {progressPercent}%
            </span>
          </div>
          <div className="h-1.5 bg-foreground/5 rounded-full overflow-hidden">
            <div
              className={cn("h-full transition-all duration-500 rounded-full", tone.bar)}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Lessons list */}
      {lessons && lessons.length > 0 && (
        <div className="space-y-2 mb-8">
          {lessons.map((lesson, i) => {
            const isCompleted = completedLessonIds.has(lesson.id);
            return (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Link
                  to={`/prepare/${examType}/lesson/${lesson.id}`}
                  className={cn(
                    "flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all duration-200 group",
                    isCompleted
                      ? cn("bg-card/60 backdrop-blur-xl", tone.ring, "border-transparent ring-1 ring-inset")
                      : "bg-card/60 backdrop-blur-xl border-border/60 hover:border-border hover:-translate-y-0.5",
                    !lesson.is_free && "opacity-70"
                  )}
                >
                  <div className={cn(
                    "h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ring-1 ring-inset",
                    isCompleted ? cn(tone.bg, tone.ring) : "bg-foreground/5 ring-border"
                  )}>
                    {isCompleted ? (
                      <CheckCircle2 className={cn("h-4 w-4", tone.icon)} />
                    ) : !lesson.is_free ? (
                      <Lock className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className={cn(
                      "text-sm font-semibold truncate transition-colors",
                      `group-hover:${tone.accent}`
                    )}>
                      {lesson.title}
                    </h4>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {(lesson.content_type === "video" || lesson.content_type === "mixed") && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-foreground/5 px-2 py-0.5 text-[10px] font-medium text-foreground/70">
                          <Play className="h-2.5 w-2.5" />Video
                        </span>
                      )}
                      {(lesson.content_type === "text" || lesson.content_type === "mixed") && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-foreground/5 px-2 py-0.5 text-[10px] font-medium text-foreground/70">
                          <FileText className="h-2.5 w-2.5" />Matn
                        </span>
                      )}
                      {lesson.difficulty && (
                        <span className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                          lesson.difficulty === "beginner" && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
                          lesson.difficulty === "intermediate" && "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
                          lesson.difficulty === "advanced" && "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20"
                        )}>
                          {lesson.difficulty === "beginner" ? "Boshlang'ich" : lesson.difficulty === "intermediate" ? "O'rta" : "Yuqori"}
                        </span>
                      )}
                      {lesson.duration_minutes && (
                        <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" />{lesson.duration_minutes} daq
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Video courses */}
      {filteredCourses && filteredCourses.length > 0 && (
        <div>
          <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 p-4 mb-3">
            <div className="flex items-center gap-3">
              <div className={cn(
                "h-9 w-9 rounded-xl flex items-center justify-center ring-1 ring-inset shrink-0",
                tone.bg, tone.ring
              )}>
                <BookOpen className={cn("h-4 w-4", tone.icon)} />
              </div>
              <div>
                <h3 className="text-sm font-semibold tracking-tight">Video kurslar</h3>
                <p className="text-[11px] text-muted-foreground">{categoryName} bo'yicha YouTube kurslar</p>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            {filteredCourses.map((course, i) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <button
                  onClick={() => { setSelectedCourse(course); setActiveVideoId(null); }}
                  className="w-full text-left flex items-center gap-3.5 p-3 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border hover:-translate-y-0.5 transition-all group"
                >
                  {course.thumbnail_url ? (
                    <div className="w-20 h-14 shrink-0 overflow-hidden rounded-xl border border-border/60">
                      <img src={course.thumbnail_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className={cn(
                      "w-20 h-14 shrink-0 rounded-xl flex items-center justify-center ring-1 ring-inset",
                      tone.bg, tone.ring
                    )}>
                      <Play className={cn("h-5 w-5", tone.icon)} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className={cn("text-sm font-semibold truncate transition-colors", `group-hover:${tone.accent}`)}>
                      {course.title}
                    </h4>
                    {course.description && (
                      <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{course.description}</p>
                    )}
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Empty */}
      {(!lessons || lessons.length === 0) && (!filteredCourses || filteredCourses.length === 0) && (
        <div className="rounded-3xl bg-card/40 backdrop-blur-xl border border-dashed border-border/60 p-12 text-center">
          <FileText className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
          <h3 className="text-base font-semibold tracking-tight mb-1">Darslar tez kunda</h3>
          <p className="text-sm text-muted-foreground">{categoryName} uchun materiallar tayyorlanmoqda</p>
        </div>
      )}
    </div>
  );
}
