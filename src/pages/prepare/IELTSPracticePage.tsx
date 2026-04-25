import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useIELTSTests, useIELTSTestAttempts } from "@/hooks/useIELTSTests";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, BookOpen, Headphones, PenLine, Mic,
  ChevronRight, FileText, GraduationCap,
  Play, Target, Sparkles, Clock, Trophy, LayoutDashboard
} from "lucide-react";
import { useBoardStore } from "@/stores/boardStore";
import { Button } from "@/components/ui/button";

type TabMode = "practice" | "learn";

const ROSE = {
  bg: "bg-rose-500/10",
  ring: "ring-rose-500/20",
  icon: "text-rose-500",
  accent: "text-rose-500",
  bar: "bg-rose-500",
  glow: "from-rose-500/30 via-orange-500/20 to-transparent",
};

const practiceSections = [
  { key: "reading", title: "Reading", icon: BookOpen, description: "Academic passage o'qish va savollarni yechish" },
  { key: "listening", title: "Listening", icon: Headphones, description: "Audio tinglash va savollarni yechish" },
  { key: "writing", title: "Writing", icon: PenLine, description: "Task 1 va Task 2 yozish mashqlari" },
  { key: "speaking", title: "Speaking", icon: Mic, description: "Part 1-3 gaplashish mashqlari" },
];

const learnSections = [
  { key: "reading", title: "Reading Strategies", icon: BookOpen, description: "O'qish strategiyalari va texnikalari", keywords: ["reading"] },
  { key: "listening", title: "Listening Skills", icon: Headphones, description: "Tinglash ko'nikmalari va usullari", keywords: ["listening"] },
  { key: "writing", title: "Writing Mastery", icon: PenLine, description: "Yozish mahoratini oshirish", keywords: ["writing", "task 1", "task 2"] },
  { key: "speaking", title: "Speaking Confidence", icon: Mic, description: "Og'zaki nutqni rivojlantirish", keywords: ["speaking"] },
  { key: "general", title: "Umumiy tayyorgarlik", icon: GraduationCap, description: "IELTS uchun umumiy kurslar va qo'llanmalar", keywords: [] },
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
        {/* Hero */}
        <div className="relative overflow-hidden">
          <div className={cn("pointer-events-none absolute -top-32 left-1/4 h-[480px] w-[800px] rounded-full blur-3xl opacity-50 bg-gradient-to-br", ROSE.glow)} />

          <div className="relative container mx-auto px-4 pt-8 pb-6 sm:pt-10 sm:pb-8">
            <Link
              to="/prepare"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-5 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Barcha imtihonlar
            </Link>

            <div className="flex items-start gap-4 sm:gap-5 max-w-3xl">
              <div className={cn("shrink-0 h-14 w-14 sm:h-16 sm:w-16 rounded-2xl flex items-center justify-center ring-1 ring-inset", ROSE.bg, ROSE.ring)}>
                <BookOpen className={cn("h-6 w-6 sm:h-7 sm:w-7", ROSE.icon)} strokeWidth={2.2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset mb-2", ROSE.bg, ROSE.ring, ROSE.accent)}>
                  <Sparkles className="h-3 w-3" />
                  Tayyorgarlik
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-2">
                  IELTS
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
                  Cambridge uslubida mashq qiling va strategiyalarni o'rganing
                </p>

                <div className="flex flex-wrap gap-2 mt-4">
                  {[
                    { icon: Target, label: "Cambridge uslubida" },
                    { icon: Clock, label: "Real vaqt limiti" },
                    { icon: Sparkles, label: "AI baholash" },
                  ].map((item) => (
                    <div key={item.label} className="inline-flex items-center gap-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-2.5 py-1">
                      <item.icon className={cn("h-3 w-3", ROSE.icon)} />
                      <span className="text-[11px] font-medium text-foreground/75">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="container mx-auto px-4">
          <div className="inline-flex rounded-full bg-card/60 backdrop-blur-xl border border-border/60 p-1">
            {[
              { key: "practice" as const, label: "Practice", icon: FileText },
              { key: "learn" as const, label: "O'rganish", icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => { setActiveTab(tab.key); setSelectedSection("reading"); }}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all",
                    active ? cn("bg-foreground text-background") : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-5 pb-12">
          <div className="flex flex-col lg:flex-row gap-5">
            {/* Sidebar */}
            <div className="lg:w-72 shrink-0">
              <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 sticky top-20 overflow-hidden">
                <div className="px-4 py-3 border-b border-border/60">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Bo'limlar
                  </h3>
                </div>
                <div className="p-1.5">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    const active = currentSection?.key === section.key;
                    return (
                      <button
                        key={section.key}
                        onClick={() => setSelectedSection(section.key)}
                        className={cn(
                          "w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition-colors",
                          active ? cn("bg-foreground/5", ROSE.accent, "font-semibold") : "text-foreground/80 hover:bg-foreground/5"
                        )}
                      >
                        <Icon className={cn("h-4 w-4 shrink-0", active ? ROSE.icon : "text-muted-foreground")} />
                        <span className="text-sm">{section.title}</span>
                        <ChevronRight className={cn("h-3.5 w-3.5 ml-auto transition-opacity", active ? "opacity-100" : "opacity-30")} />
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

function SectionHeader({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 p-4 mb-5">
      <div className="flex items-center gap-3">
        <div className={cn("h-11 w-11 rounded-xl flex items-center justify-center ring-1 ring-inset shrink-0", ROSE.bg, ROSE.ring)}>
          <Icon className={cn("h-5 w-5", ROSE.icon)} strokeWidth={2.2} />
        </div>
        <div>
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          <p className="text-[11px] text-muted-foreground">{description}</p>
        </div>
      </div>
    </div>
  );
}

function StatTile({ icon: Icon, value, label }: { icon: any; value: string | number; label: string }) {
  return (
    <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 p-3 text-center">
      <div className={cn("h-8 w-8 rounded-xl flex items-center justify-center ring-1 ring-inset mx-auto mb-1.5", ROSE.bg, ROSE.ring)}>
        <Icon className={cn("h-4 w-4", ROSE.icon)} />
      </div>
      <p className="text-base font-bold tracking-tight">{value}</p>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
    </div>
  );
}

function PracticeContent({
  section, tests, isLoading, attempts,
}: {
  section: typeof practiceSections[0];
  tests: any[] | undefined;
  isLoading: boolean;
  attempts: any[] | undefined;
}) {
  const Icon = section.icon;
  const attemptedTestIds = new Set(attempts?.map((a) => a.test_id) || []);

  return (
    <motion.div key={section.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <SectionHeader icon={Icon} title={section.title} description={section.description} />

      {/* Stats */}
      {attempts && attempts.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <StatTile icon={Trophy} value={attempts.length} label="Urinishlar" />
          <StatTile icon={Target} value={attempts[0]?.reading_score || attempts[0]?.listening_score || "—"} label="Oxirgi Band" />
          <StatTile icon={Clock} value={attempts[0]?.time_taken_seconds ? `${Math.round(attempts[0].time_taken_seconds / 60)}m` : "—"} label="Oxirgi vaqt" />
        </div>
      )}

      {/* Tests List */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : (() => {
        const filteredTests = (tests || []).filter((t: any) => t.sections?.includes(section.key));
        return !filteredTests.length ? (
          <div className="rounded-3xl bg-card/40 backdrop-blur-xl border border-dashed border-border/60 p-12 text-center">
            <FileText className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
            <h3 className="text-base font-semibold tracking-tight mb-1">Hali testlar yo'q</h3>
            <p className="text-sm text-muted-foreground">{section.title} uchun testlar tez orada qo'shiladi</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTests.map((test: any, i: number) => {
              const hasAttempted = attemptedTestIds.has(test.id);
              return (
                <motion.div key={test.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link
                    to={`/prepare/ielts/test/${test.id}`}
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border hover:-translate-y-0.5 transition-all group"
                  >
                    <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center font-bold text-base ring-1 ring-inset shrink-0", ROSE.bg, ROSE.ring, ROSE.accent)}>
                      {test.test_number}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className={cn("text-sm font-semibold truncate transition-colors group-hover:text-rose-500")}>
                        {test.title}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="inline-flex items-center rounded-full bg-foreground/5 px-2 py-0.5 text-[10px] font-medium text-foreground/70">
                          {test.test_type === "academic" ? "Academic" : "General"}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-foreground/5 px-2 py-0.5 text-[10px] font-medium text-foreground/70">
                          {test.difficulty_level}
                        </span>
                        {hasAttempted && (
                          <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
                            ✓ Yechilgan
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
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

  const filteredCourses = courses?.filter((c) => {
    const title = c.title.toLowerCase();
    if (section.key === "general") {
      const specificKeywords = ["reading", "listening", "writing", "task 1", "task 2", "speaking"];
      return !specificKeywords.some((kw) => title.includes(kw));
    }
    return section.keywords.some((kw) => title.includes(kw));
  });

  const activeVideo = videos?.find((v) => v.id === activeVideoId) || videos?.[0];

  if (selectedCourse && videos) {
    return (
      <motion.div key={`player-${selectedCourse.id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => { setSelectedCourse(null); setActiveVideoId(null); }}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Orqaga
          </button>
          <Button size="sm" onClick={() => openInDoska(selectedCourse)} className="gap-2 rounded-full text-xs font-semibold">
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
                  Darslar ({videos.length})
                </h3>
              </div>
              <div className="max-h-[50vh] overflow-y-auto p-1.5">
                {videos.map((video, i) => {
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
                        active ? cn(ROSE.bg, ROSE.ring, ROSE.icon) : "bg-foreground/5 ring-border text-muted-foreground"
                      )}>
                        {active ? <Play className="h-3 w-3" /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={cn("text-xs font-semibold truncate", active && ROSE.accent)}>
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

  return (
    <motion.div key={section.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <SectionHeader icon={Icon} title={section.title} description={section.description} />

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : !filteredCourses?.length ? (
        <div className="rounded-3xl bg-card/40 backdrop-blur-xl border border-dashed border-border/60 p-10 text-center">
          <GraduationCap className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
          <h3 className="text-base font-semibold tracking-tight mb-1">Kurslar tez kunda</h3>
          <p className="text-sm text-muted-foreground">Bu bo'lim uchun video kurslar qo'shilmoqda</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredCourses.map((course, i) => (
            <motion.div key={course.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <button
                onClick={() => { setSelectedCourse(course); setActiveVideoId(null); }}
                className="w-full text-left flex items-center gap-3.5 p-3 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border hover:-translate-y-0.5 transition-all group"
              >
                {course.thumbnail_url ? (
                  <div className="w-20 h-14 shrink-0 overflow-hidden rounded-xl border border-border/60">
                    <img src={course.thumbnail_url} alt="" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className={cn("w-20 h-14 shrink-0 rounded-xl flex items-center justify-center ring-1 ring-inset", ROSE.bg, ROSE.ring)}>
                    <Play className={cn("h-5 w-5", ROSE.icon)} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold truncate transition-colors group-hover:text-rose-500">
                    {course.title}
                  </h4>
                  {course.description && (
                    <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{course.description}</p>
                  )}
                  {course.instructor && (
                    <p className="text-[10px] text-muted-foreground mt-1">{course.instructor}</p>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
