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
import { Badge } from "@/components/ui/badge";
import {
  Languages, GraduationCap, School, Award,
  BookOpen, ArrowLeft, ChevronRight, Lock,
  CheckCircle2, Circle, Play, FileText, Clock,
  Target, Pencil, LayoutDashboard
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
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const navigate = useNavigate();
  const createBoard = useBoardStore(s => s.createBoard);
  const addWidget = useBoardStore(s => s.addWidget);

  const openInDoska = (course: any) => {
    const boardId = createBoard(course.title || "Yangi doska");
    // Need to set active board first, then add widget
    useBoardStore.getState().setActiveBoard(boardId);
    useBoardStore.getState().addWidget('course', { courseId: course.id });
    navigate(`/learning/board/${boardId}`);
  };

  // Fetch courses for this section (SAT or AP)
  const courseCategory = examType === "sat" ? "SAT Prep" : examType === "ap" ? "AP Prep" : null;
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

  // AP section keywords mapping
  const apSectionKeywords: Record<string, string[]> = {
    "AP Human Geography": ["human geography"],
    "AP World History": ["world history"],
    "AP Chemistry": ["chemistry"],
    "AP Macroeconomics": ["macroeconomics", "macro unit", "crash course economics"],
    "AP Microeconomics": ["microeconomics", "micro unit"],
    "AP Statistics": ["statistics"],
  };

  // SAT section keywords mapping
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

    // SAT logic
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
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Orqaga
          </button>
          <Button
            size="sm"
            onClick={() => openInDoska(selectedCourse)}
            className="gap-2 text-xs font-bold uppercase tracking-wide"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Doskada ochish
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            {activeVideo && (
              <div className="space-y-3">
                <div className="aspect-video bg-foreground border-2 border-foreground overflow-hidden">
                  <iframe
                    src={`https://www.youtube.com/embed/${activeVideo.youtube_video_id}`}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
                <h3 className="text-sm font-black uppercase tracking-tight">{activeVideo.title}</h3>
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="border-2 border-foreground bg-card">
              <div className="p-3 border-b-2 border-foreground bg-secondary">
                <h3 className="text-xs font-black uppercase tracking-tight">
                  Darslar ({courseVideos.length})
                </h3>
              </div>
              <div className="max-h-[50vh] overflow-y-auto divide-y divide-border">
                {courseVideos.map((video, i) => (
                  <button
                    key={video.id}
                    onClick={() => setActiveVideoId(video.id)}
                    className={cn(
                      "w-full text-left p-3 flex items-start gap-3 transition-colors hover:bg-secondary",
                      activeVideo?.id === video.id && "bg-accent/10 border-l-4 border-accent"
                    )}
                  >
                    <span className={cn(
                      "w-6 h-6 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5",
                      activeVideo?.id === video.id ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"
                    )}>
                      {activeVideo?.id === video.id ? <Play className="h-3 w-3" /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-xs font-bold truncate", activeVideo?.id === video.id && "text-accent")}>
                        {video.title}
                      </p>
                      {video.duration && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />{video.duration}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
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
          <Skeleton key={i} className="h-20 rounded-none" />
        ))}
      </div>
    );
  }

  const completedCount = lessons?.filter((l) => completedLessonIds.has(l.id)).length || 0;
  const progressPercent = lessons?.length ? Math.round((completedCount / lessons.length) * 100) : 0;

  return (
    <div>
      {/* Progress bar */}
      {lessons && lessons.length > 0 && (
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
      )}

      {/* Lessons list */}
      {lessons && lessons.length > 0 && (
        <div className="space-y-2 mb-8">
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
                  <div className="shrink-0">
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-accent" />
                    ) : !lesson.is_free ? (
                      <Lock className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold truncate group-hover:text-accent transition-colors">
                      {lesson.title}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      {lesson.content_type === "video" || lesson.content_type === "mixed" ? (
                        <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                          <Play className="w-3 h-3 mr-1" />Video
                        </Badge>
                      ) : null}
                      {lesson.content_type === "text" || lesson.content_type === "mixed" ? (
                        <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                          <FileText className="w-3 h-3 mr-1" />Matn
                        </Badge>
                      ) : null}
                      {lesson.difficulty && (
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] rounded-none px-1.5 py-0",
                            lesson.difficulty === "beginner" && "border-accent/50 text-accent",
                            lesson.difficulty === "intermediate" && "border-primary/50 text-primary",
                            lesson.difficulty === "advanced" && "border-destructive/50 text-destructive"
                          )}
                        >
                          {lesson.difficulty === "beginner" ? "Boshlang'ich" : lesson.difficulty === "intermediate" ? "O'rta" : "Yuqori"}
                        </Badge>
                      )}
                      {lesson.duration_minutes && (
                        <span className="text-[10px] text-muted-foreground">{lesson.duration_minutes} daq</span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* SAT Courses for this section */}
      {(examType === "sat" || examType === "ap") && filteredCourses && filteredCourses.length > 0 && (
        <div>
          <div className="border-2 border-foreground p-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-foreground text-background flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black uppercase tracking-wide">Video kurslar</h3>
                <p className="text-[10px] text-muted-foreground">{categoryName} bo'yicha YouTube kurslar</p>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            {filteredCourses.map((course, i) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <div
                  className={cn(
                    "w-full text-left flex items-center gap-4 p-4 border-2 border-foreground/10",
                    "hover:border-foreground hover:bg-secondary/50 transition-all group"
                  )}
                >
                  <button
                    onClick={() => { setSelectedCourse(course); setActiveVideoId(null); }}
                    className="flex items-center gap-4 flex-1 min-w-0 text-left"
                  >
                    {course.thumbnail_url ? (
                      <div className="w-16 h-12 shrink-0 overflow-hidden border border-foreground/10">
                        <img src={course.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-16 h-12 shrink-0 bg-secondary flex items-center justify-center border border-foreground/10">
                        <Play className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold truncate group-hover:text-primary transition-colors">
                        {course.title}
                      </h4>
                      {course.description && (
                        <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{course.description}</p>
                      )}
                    </div>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); openInDoska(course); }}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide border-2 border-foreground/20 hover:border-accent hover:text-accent transition-colors"
                    title="Doskada ochish"
                  >
                    <LayoutDashboard className="w-3 h-3" />
                    <span className="hidden sm:inline">Doskada ochish</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state when no lessons and no courses */}
      {(!lessons || lessons.length === 0) && (!filteredCourses || filteredCourses.length === 0) && (
        <div className="border-2 border-dashed border-foreground/20 p-12 text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <h3 className="text-lg font-black uppercase mb-2">Darslar tez kunda</h3>
          <p className="text-sm text-muted-foreground">
            {categoryName} uchun materiallar tayyorlanmoqda
          </p>
        </div>
      )}
    </div>
  );
}
