import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useIELTSTests, useIELTSTestAttempts } from "@/hooks/useIELTSTests";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { useBoardStore } from "@/stores/boardStore";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BookOpen, CaretRight, Clock, FileText, GraduationCap, Headphones, Layout, List, Microphone, Monitor, PenNib, Play, Sparkle, SquaresFour, Target, Trophy } from "@phosphor-icons/react";

type TabMode = "practice" | "learn";

const practiceSections = [
  {
    key: "reading",
    title: "Reading",
    icon: BookOpen,
    description: "Academic passage o'qish va savollarni yechish",
  },
  {
    key: "listening",
    title: "Listening",
    icon: Headphones,
    description: "Audio tinglash va savollarni yechish",
  },
  {
    key: "writing",
    title: "Writing",
    icon: PenNib,
    description: "Task 1 va Task 2 yozish mashqlari",
  },
  {
    key: "speaking",
    title: "Speaking",
    icon: Microphone,
    description: "Part 1-3 gaplashish mashqlari",
  },
];

const learnSections = [
  {
    key: "reading",
    title: "Reading Strategies",
    icon: BookOpen,
    description: "O'qish strategiyalari va texnikalari",
    keywords: ["reading"],
  },
  {
    key: "listening",
    title: "Listening Skills",
    icon: Headphones,
    description: "Tinglash ko'nikmalari va usullari",
    keywords: ["listening"],
  },
  {
    key: "writing",
    title: "Writing Mastery",
    icon: PenNib,
    description: "Yozish mahoratini oshirish",
    keywords: ["writing", "task 1", "task 2"],
  },
  {
    key: "speaking",
    title: "Speaking Confidence",
    icon: Microphone,
    description: "Og'zaki nutqni rivojlantirish",
    keywords: ["speaking"],
  },
  {
    key: "general",
    title: "Umumiy tayyorgarlik",
    icon: GraduationCap,
    description: "IELTS uchun umumiy kurslar va qo'llanmalar",
    keywords: [],
  },
];

export default function IELTSPracticePage() {
  const [activeTab, setActiveTab] = useState<TabMode>("practice");
  const [selectedSection, setSelectedSection] = useState<string>("reading");
  const { data: tests, isLoading: testsLoading } = useIELTSTests();
  const { data: attempts } = useIELTSTestAttempts();

  const sections = activeTab === "practice" ? practiceSections : learnSections;
  const currentSection = sections.find((s) => s.key === selectedSection) || sections[0];

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-foreground text-background">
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
                <Monitor className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                  IELTS Tayyorgarlik
                </h1>
                <p className="text-sm opacity-70">
                  Cambridge uslubida mashq qiling va strategiyalarni o'rganing
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 mt-5 text-xs font-bold opacity-60">
              <div className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                <span>Cambridge uslubida</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Real vaqt limiti</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkle className="w-3.5 h-3.5" />
                <span>AI baholash</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="border-b-2 border-foreground/10">
          <div className="container mx-auto px-4 flex gap-0">
            {[
              { key: "practice" as const, label: "Practice", icon: FileText },
              { key: "learn" as const, label: "O'rganish", icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSelectedSection("reading");
                  }}
                  className={cn(
                    "px-5 py-3.5 text-xs font-bold uppercase tracking-wide flex items-center gap-2 border-b-2 -mb-[2px] transition-colors",
                    activeTab === tab.key
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Sidebar */}
            <div className="lg:w-72 shrink-0">
              <div className="border-2 border-foreground sticky top-20">
                <div className="bg-foreground text-background px-4 py-3">
                  <h3 className="text-xs font-black uppercase tracking-[0.15em]">
                    Bo'limlar
                  </h3>
                </div>
                <div className="divide-y-2 divide-foreground/10">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    return (
                      <button
                        key={section.key}
                        onClick={() => setSelectedSection(section.key)}
                        className={cn(
                          "w-full text-left px-4 py-3 flex items-center gap-3 transition-colors duration-200",
                          currentSection?.key === section.key
                            ? "bg-foreground text-background font-black"
                            : "hover:bg-secondary"
                        )}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-sm font-bold">{section.title}</span>
                        <CaretRight className="w-4 h-4 ml-auto opacity-50" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {activeTab === "practice" ? (
                <PracticeContent
                  section={currentSection}
                  tests={tests}
                  isLoading={testsLoading}
                  attempts={attempts}
                />
              ) : (
                <LearnContent section={currentSection as typeof learnSections[0]} />
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function PracticeContent({
  section,
  tests,
  isLoading,
  attempts,
}: {
  section: typeof practiceSections[0];
  tests: any[] | undefined;
  isLoading: boolean;
  attempts: any[] | undefined;
}) {
  const Icon = section.icon;
  const attemptedTestIds = new Set(attempts?.map((a) => a.test_id) || []);

  return (
    <motion.div
      key={section.key}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Section Header */}
      <div className="border-2 border-foreground p-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wide">{section.title}</h2>
            <p className="text-[11px] text-muted-foreground">{section.description}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      {attempts && attempts.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Trophy className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-lg font-black">{attempts.length}</p>
            <p className="text-[10px] text-muted-foreground uppercase">Urinishlar</p>
          </div>
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Target className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-lg font-black">
              {attempts[0]?.reading_score || attempts[0]?.listening_score || "—"}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase">Oxirgi Band</p>
          </div>
          <div className="border-2 border-foreground/10 p-3 text-center">
            <Clock className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-lg font-black">
              {attempts[0]?.time_taken_seconds
                ? `${Math.round(attempts[0].time_taken_seconds / 60)}m`
                : "—"}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase">Oxirgi vaqt</p>
          </div>
        </div>
      )}

      {/* Tests List - filtered by section */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-none" />)}
        </div>
      ) : (() => {
        const filteredTests = (tests || []).filter((t: any) => t.sections?.includes(section.key));
        return !filteredTests.length ? (
          <div className="border-2 border-dashed border-foreground/20 p-12 text-center">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <h3 className="text-lg font-black uppercase mb-2">Hali testlar yo'q</h3>
            <p className="text-sm text-muted-foreground">
              {section.title} uchun testlar admin tomonidan yaratiladi va tez orada qo'shiladi
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTests.map((test: any, i: number) => {
              const hasAttempted = attemptedTestIds.has(test.id);
              return (
                <motion.div
                  key={test.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Link
                    to={`/prepare/ielts/test/${test.id}`}
                    className={cn(
                      "flex items-center gap-4 p-4 border-2 border-foreground/10",
                      "hover:border-foreground hover:bg-secondary/50 transition-all group"
                    )}
                  >
                    <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center font-black text-lg shrink-0">
                      {test.test_number}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold truncate group-hover:text-primary transition-colors">
                        {test.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                          {test.test_type === "academic" ? "Academic" : "General"}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0">
                          {test.difficulty_level}
                        </Badge>
                        {hasAttempted && (
                          <Badge className="text-[10px] rounded-none px-1.5 py-0 bg-accent/10 text-accent border-accent/30">
                            ✓ Yechilgan
                          </Badge>
                        )}
                      </div>
                    </div>
                    <CaretRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        );
      })()}
    </motion.div>
  );
}

function LearnContent({ section }: { section: typeof learnSections[0] }) {
  const Icon = section.icon;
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

  const { data: courses, isLoading } = useQuery({
    queryKey: ["ielts-courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_courses")
        .select("*")
        .eq("category", "IELTS Prep")
        .order("title");
      if (error) throw error;
      return data;
    },
  });

  const { data: videos } = useQuery({
    queryKey: ["ielts-course-videos", selectedCourse?.id],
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

  // Filter courses by section keywords
  const filteredCourses = courses?.filter((c) => {
    const title = c.title.toLowerCase();
    if (section.key === "general") {
      // General = courses that don't match any specific section
      const specificKeywords = ["reading", "listening", "writing", "task 1", "task 2", "speaking"];
      return !specificKeywords.some((kw) => title.includes(kw));
    }
    return section.keywords.some((kw) => title.includes(kw));
  });

  const activeVideo = videos?.find((v) => v.id === activeVideoId) || videos?.[0];

  // Course player view
  if (selectedCourse && videos) {
    return (
      <motion.div
        key={`player-${selectedCourse.id}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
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
            <SquaresFour className="w-3.5 h-3.5" />
            Doskada ochish
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Video Player */}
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

          {/* Playlist */}
          <div className="lg:col-span-1">
            <div className="border-2 border-foreground bg-card">
              <div className="p-3 border-b-2 border-foreground bg-secondary">
                <h3 className="text-xs font-black uppercase tracking-tight">
                  Darslar ({videos.length})
                </h3>
              </div>
              <div className="max-h-[50vh] overflow-y-auto divide-y divide-border">
                {videos.map((video, i) => (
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

  return (
    <motion.div
      key={section.key}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Section Header */}
      <div className="border-2 border-foreground p-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wide">{section.title}</h2>
            <p className="text-[11px] text-muted-foreground">{section.description}</p>
          </div>
        </div>
      </div>

      {/* Courses */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-none" />)}
        </div>
      ) : !filteredCourses?.length ? (
        <div className="border-2 border-dashed border-foreground/20 p-8 text-center">
          <GraduationCap className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <h3 className="text-sm font-black uppercase mb-1">Kurslar tez kunda</h3>
          <p className="text-[11px] text-muted-foreground">
            Bu bo'lim uchun video kurslar qo'shilmoqda
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredCourses.map((course, i) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <button
                onClick={() => { setSelectedCourse(course); setActiveVideoId(null); }}
                className={cn(
                  "w-full text-left flex items-center gap-4 p-4 border-2 border-foreground/10",
                  "hover:border-foreground hover:bg-secondary/50 transition-all group"
                )}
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
                    <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                      {course.description}
                    </p>
                  )}
                  {course.instructor && (
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {course.instructor}
                    </p>
                  )}
                </div>
                <CaretRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
