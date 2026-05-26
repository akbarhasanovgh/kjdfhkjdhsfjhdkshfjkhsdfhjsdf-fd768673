import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSEO } from "@/hooks/useSEO";
import { useBoardStore } from "@/stores/boardStore";
import { SidebarLayout } from "@/components/SidebarLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Play,
  ArrowLeft,
  Search,
  Clock,
  User,
  Sparkles,
  Layout,
  GraduationCap,
  PlayCircle,
  Users,
  Film,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CinemaPlayer } from "@/components/learning/CinemaPlayer";
import { CourseFocusMode } from "@/components/learning/CourseFocusMode";
import { Focus } from "lucide-react";

interface LearningCourse {
  id: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  instructor: string | null;
  thumbnail_url: string | null;
  total_duration: string | null;
  is_featured: boolean | null;
}

interface LearningVideo {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
}

interface CinemaClip {
  id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  subtitle_text: string | null;
  category: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  level: string | null;
}

const OTHER_KEY = "__other";

const categories = [
  { key: "all", label: "Barchasi" },
  { key: "IELTS Prep", label: "IELTS" },
  { key: "SAT Prep", label: "SAT" },
  { key: "AP Prep", label: "AP" },
  { key: "Math", label: "Matematika" },
  { key: OTHER_KEY, label: "Boshqalar" },
];

export default function CoursesPage() {
  const navigate = useNavigate();
  const createBoard = useBoardStore((s) => s.createBoard);
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard);
  const addWidget = useBoardStore((s) => s.addWidget);
  const [selectedCourse, setSelectedCourse] = useState<LearningCourse | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [selectedCinemaId, setSelectedCinemaId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);

  useSEO({
    title: "Video kurslar – bepul online ta'lim",
    description:
      "Bepul video kurslar orqali o'rganing. IELTS, SAT, AP va matematika fanlari bo'yicha kurslar.",
    keywords: "bepul kurslar, online ta'lim, video darslar, ielts kursi, sat kursi",
  });

  const { data: courses, isLoading } = useQuery({
    queryKey: ["learning_courses"],
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_courses")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as LearningCourse[];
    },
  });

  const { data: videos } = useQuery({
    queryKey: ["learning_videos", selectedCourse?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_videos")
        .select("*")
        .eq("course_id", selectedCourse!.id)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as LearningVideo[];
    },
    enabled: !!selectedCourse,
  });

  const { data: cinemaClips } = useQuery({
    queryKey: ["cinema_clips_published"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cinema_clips")
        .select("id,title,description,youtube_video_id,subtitle_text,category,thumbnail_url,duration,level")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as CinemaClip[];
    },
    enabled: activeCategory === OTHER_KEY,
  });

  const { data: originals } = useQuery({
    queryKey: ["originals_published"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("originals")
        .select("id,title,slug,description,cover_image_url,category")
        .eq("is_published", true)
        .order("order_index")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Array<{ id: string; title: string; slug: string; description: string | null; cover_image_url: string | null; category: string | null }>;
    },
  });

  const selectedCinema = cinemaClips?.find((c) => c.id === selectedCinemaId);

  const handleOpenInDoska = (course: LearningCourse) => {
    const boardId = createBoard(course.title);
    setActiveBoard(boardId);
    addWidget("course", { courseId: course.id });
    navigate(`/learning/board/${boardId}`);
  };

  const filteredCourses = useMemo(() => {
    return courses?.filter((c) => {
      const matchesSearch =
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === "all" || c.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [courses, searchQuery, activeCategory]);

  const featuredCourse = courses?.find((c) => c.is_featured);

  const activeVideo = videos?.find((v) => v.id === activeVideoId) || videos?.[0];

  const categoryCount = (key: string) => {
    if (!courses) return 0;
    if (key === "all") return courses.length;
    return courses.filter((c) => c.category === key).length;
  };

  /* ─────────────────────────────────────
     COURSE DETAIL VIEW
     ───────────────────────────────────── */
  if (selectedCourse) {
    return (
      <SidebarLayout>
        <div className="relative min-h-screen overflow-hidden">
          {/* Header */}
          <div className="relative">
           {/* No ambient gradients */}


            <div className="container-app relative max-w-7xl pt-[clamp(1.5rem,3vw,2.5rem)] pb-[clamp(1rem,2vw,1.5rem)]">
              <button
                onClick={() => {
                  setSelectedCourse(null);
                  setActiveVideoId(null);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-5 group"
              >
                <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" strokeWidth={2.4} />
                Barcha kurslar
              </button>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-end justify-between gap-4 flex-wrap"
              >
                <div className="min-w-0 max-w-3xl">
                  <h1 className="text-headline text-foreground">
                    {selectedCourse.title}
                  </h1>
                  <div className="flex items-center gap-4 mt-4 text-xs font-medium text-muted-foreground">
                    {selectedCourse.instructor && (
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" strokeWidth={2.2} />
                        {selectedCourse.instructor}
                      </span>
                    )}
                    {videos && (
                      <span className="inline-flex items-center gap-1.5">
                        <PlayCircle className="h-3.5 w-3.5" strokeWidth={2.2} />
                        {videos.length} ta dars
                      </span>
                    )}
                    {selectedCourse.total_duration && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
                        {selectedCourse.total_duration}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFocusMode(true)}
                    disabled={!videos?.length}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-primary text-primary-foreground text-sm font-medium tracking-tight transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_8px_24px_-8px_hsl(var(--primary)/0.5)]"
                  >
                    <Focus className="h-4 w-4" strokeWidth={2.2} />
                    Diqqat rejimi
                  </button>
                  <button
                    onClick={() => handleOpenInDoska(selectedCourse)}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-foreground text-background text-sm font-medium tracking-tight transition-all hover:scale-[1.02] active:scale-[0.98] shadow-[0_8px_24px_-8px_hsl(var(--foreground)/0.4)]"
                  >
                    <Layout className="h-4 w-4" strokeWidth={2.2} />
                    Doskada ochish
                  </button>
                </div>
              </motion.div>
            </div>
          </div>

          {focusMode && videos && videos.length > 0 && (
            <CourseFocusMode
              course={selectedCourse}
              videos={videos}
              initialVideoId={activeVideoId}
              onClose={() => setFocusMode(false)}
            />
          )}

          {/* Video Player + Playlist */}
          <div className="container-app max-w-7xl py-[clamp(1.5rem,3vw,2.5rem)]">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Player */}
              <div className="lg:col-span-2 space-y-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className="aspect-video rounded-3xl overflow-hidden bg-foreground shadow-[0_20px_60px_-20px_hsl(var(--foreground)/0.3)] border border-border/40"
                >
                  {activeVideo ? (
                    <iframe
                      key={activeVideo.id}
                      src={`https://www.youtube.com/embed/${activeVideo.youtube_video_id}?rel=0`}
                      title={activeVideo.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-background/60">
                      <div className="text-center">
                        <PlayCircle className="h-12 w-12 mx-auto mb-2 opacity-50" strokeWidth={1.5} />
                        <p className="text-sm">Videolar yuklanmoqda...</p>
                      </div>
                    </div>
                  )}
                </motion.div>

                {activeVideo && (
                  <motion.div
                    key={activeVideo.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 p-5 sm:p-6"
                  >
                    <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground leading-snug">
                      {activeVideo.title}
                    </h2>
                    {activeVideo.duration && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground mt-2">
                        <Clock className="h-3 w-3" strokeWidth={2.4} />
                        {activeVideo.duration}
                      </p>
                    )}
                  </motion.div>
                )}
              </div>

              {/* Playlist */}
              <div className="lg:col-span-1">
                <div className="rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 overflow-hidden lg:sticky lg:top-4">
                  <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
                    <h3 className="text-sm font-semibold tracking-tight text-foreground">Darslar</h3>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {videos?.length || 0} ta
                    </span>
                  </div>
                  <div className="max-h-[60vh] lg:max-h-[calc(100vh-220px)] overflow-y-auto">
                    {videos?.map((video, i) => {
                      const isActive = activeVideo?.id === video.id;
                      return (
                        <button
                          key={video.id}
                          onClick={() => setActiveVideoId(video.id)}
                          className={cn(
                            "w-full text-left p-3.5 flex items-start gap-3 transition-all duration-200 border-b border-border/30 last:border-b-0",
                            isActive ? "bg-accent/8" : "hover:bg-secondary/40"
                          )}
                        >
                          <span
                            className={cn(
                              "w-8 h-8 flex items-center justify-center text-xs font-semibold shrink-0 rounded-xl transition-all tabular-nums",
                              isActive
                                ? "bg-foreground text-background scale-105"
                                : "bg-secondary/70 text-muted-foreground"
                            )}
                          >
                            {isActive ? (
                              <Play className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              i + 1
                            )}
                          </span>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <p
                              className={cn(
                                "text-sm font-medium leading-snug line-clamp-2 tracking-tight transition-colors",
                                isActive ? "text-foreground" : "text-foreground/85"
                              )}
                            >
                              {video.title}
                            </p>
                            {video.duration && (
                              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1 font-medium">
                                <Clock className="h-2.5 w-2.5" strokeWidth={2.4} />
                                {video.duration}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                    {!videos?.length && (
                      <div className="p-8 text-center">
                        <div className="inline-flex w-10 h-10 rounded-2xl bg-secondary/60 items-center justify-center mb-3">
                          <PlayCircle className="h-5 w-5 text-muted-foreground" strokeWidth={1.8} />
                        </div>
                        <p className="text-xs text-muted-foreground">Darslar yuklanmoqda...</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  /* ─────────────────────────────────────
     COURSES LIST VIEW
     ───────────────────────────────────── */
  return (
    <SidebarLayout>
      <div className="relative min-h-screen overflow-hidden">
        {/* Hero */}
        <div className="relative">
          {/* No ambient gradients */}


          <div className="container-app relative max-w-7xl pt-[clamp(2rem,4vw,3.5rem)] pb-[clamp(1.5rem,3vw,2rem)]">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="text-display text-foreground">
                Kurslar
              </h1>
              <p className="text-body-lg text-muted-foreground mt-3 max-w-2xl">
                IELTS, SAT, AP va matematika bo'yicha eng yaxshi YouTube playlistlardan tuzilgan tizimli darslar.
              </p>
            </motion.div>

            {/* Search */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-6 max-w-xl"
            >
              <div className="relative">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                  strokeWidth={2.4}
                />
                <input
                  type="text"
                  placeholder="Kurs qidirish..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-12 pl-11 pr-4 rounded-full bg-card/80 backdrop-blur-2xl border border-border/50 text-sm font-medium text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 focus:shadow-[0_8px_30px_-10px_hsl(var(--foreground)/0.15)] transition-all"
                />
              </div>
            </motion.div>

            {/* Category pills */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-5 flex flex-wrap gap-2"
            >
              {categories.map((cat) => {
                const isActive = activeCategory === cat.key;
                const count =
                  cat.key === OTHER_KEY
                    ? cinemaClips?.length ?? 0
                    : categoryCount(cat.key);
                return (
                  <button
                    key={cat.key}
                    onClick={() => {
                      setActiveCategory(cat.key);
                      setSelectedCinemaId(null);
                    }}
                    className={cn(
                      "relative inline-flex items-center gap-2 h-9 px-4 rounded-full text-xs font-medium tracking-tight transition-colors",
                      isActive
                        ? "text-primary-foreground"
                        : "text-foreground/70 hover:text-foreground bg-card border border-border",
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="coursesCatPill"
                        className="absolute inset-0 rounded-full bg-primary"
                        transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      />
                    )}
                    <span className="relative z-10">{cat.label}</span>
                    <span
                      className={cn(
                        "relative z-10 tabular-nums text-[10px] font-semibold",
                        isActive ? "text-primary-foreground/80" : "text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <div className="container-app max-w-7xl pb-[clamp(3rem,5vw,3.5rem)]">
          {/* OTHERS (Boshqalar) — Learn English with Movies */}
          {activeCategory === OTHER_KEY && (
            <div className="space-y-6">
              {selectedCinema ? (
                <div className="space-y-4">
                  <button
                    onClick={() => setSelectedCinemaId(null)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" strokeWidth={2.4} />
                    Orqaga
                  </button>
                  <CinemaPlayer
                    cinemaId={selectedCinema.id}
                    title={selectedCinema.title}
                    description={selectedCinema.description}
                    subtitleText={selectedCinema.subtitle_text}
                    fallbackVideoId={selectedCinema.youtube_video_id}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {cinemaClips?.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCinemaId(c.id)}
                      className="group text-left rounded-2xl overflow-hidden bg-card border border-border shadow-xs hover:shadow-md hover:-translate-y-[1px] transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                    >
                      <div className="relative aspect-video overflow-hidden bg-secondary">
                        {c.thumbnail_url ? (
                          <img src={c.thumbnail_url} alt={c.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                        ) : (
                          <img
                            src={`https://img.youtube.com/vi/${c.youtube_video_id}/hqdefault.jpg`}
                            alt={c.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                          />
                        )}
                      </div>
                      <div className="p-4 sm:p-5">
                        <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                          Boshqalar
                        </span>
                        <h3 className="text-sm sm:text-base font-semibold tracking-tight text-foreground mt-1.5 line-clamp-2 leading-snug">
                          {c.title}
                        </h3>
                        {c.duration && (
                          <div className="flex items-center justify-end mt-3.5 pt-3.5 border-t border-border/40">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground shrink-0">
                              <Clock className="h-3 w-3" strokeWidth={2.4} />
                              {c.duration}
                            </span>
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* COURSES (default) */}
          {activeCategory !== OTHER_KEY && <>
          {/* Originals (curated programs) */}
          {originals && originals.length > 0 && activeCategory === "all" && !searchQuery && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mb-10"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
                  To'liq kurslar
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {originals.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => navigate(`/learning/originals/${o.slug}`)}
                    className="group text-left rounded-3xl overflow-hidden bg-card/70 backdrop-blur-sm border border-border/50 hover:border-foreground/20 hover:shadow-[0_16px_40px_-16px_hsl(var(--foreground)/0.18)] hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="relative aspect-video overflow-hidden bg-secondary block">
                      {o.cover_image_url ? (
                        <img
                          src={o.cover_image_url}
                          alt={o.title}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <OriginalCoverArt title={o.title} seed={o.id} category={o.category} />
                      )}
                    </div>
                    <div className="p-4 sm:p-5">
                      {o.category && (
                        <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                          {o.category}
                        </span>
                      )}
                      <h3 className="text-sm sm:text-base font-semibold tracking-tight text-foreground mt-1 line-clamp-2 leading-snug">
                        {o.title}
                      </h3>
                      {o.description && (
                        <p className="text-xs text-muted-foreground mt-2 line-clamp-2 leading-relaxed">
                          {o.description}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Featured card */}
          {featuredCourse && activeCategory === "all" && !searchQuery && (
            <motion.button
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              onClick={() => setSelectedCourse(featuredCourse)}
              className="w-full text-left mb-8 group"
            >
              <div className="relative overflow-hidden rounded-[2rem] border border-border/50 bg-gradient-to-br from-card via-card to-secondary/30 hover:border-foreground/20 transition-all duration-500 hover:shadow-[0_20px_60px_-20px_hsl(var(--foreground)/0.18)]">
                <div className="grid md:grid-cols-2 gap-0">
                  <div className="relative aspect-video md:aspect-auto md:min-h-[280px] overflow-hidden">
                    {featuredCourse.thumbnail_url ? (
                      <img
                        src={featuredCourse.thumbnail_url}
                        alt={featuredCourse.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full bg-secondary flex items-center justify-center">
                        <BookOpen className="h-16 w-16 text-muted-foreground/40" strokeWidth={1.5} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-tr from-foreground/30 via-transparent to-transparent" />
                    <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/85 backdrop-blur-xl border border-border/40">
                      <Sparkles className="h-3 w-3 text-accent" strokeWidth={2.4} />
                      <span className="text-[10px] font-semibold tracking-tight text-foreground">Tavsiya</span>
                    </div>
                  </div>
                  <div className="p-6 sm:p-8 flex flex-col justify-center">
                    <h2 className="text-xl sm:text-2xl lg:text-[1.75rem] font-semibold tracking-tight text-foreground leading-tight">
                      {featuredCourse.title}
                    </h2>
                    <div className="flex items-center gap-4 mt-5 text-xs font-medium text-muted-foreground">
                      {featuredCourse.instructor && (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5" strokeWidth={2.2} />
                          {featuredCourse.instructor}
                        </span>
                      )}
                      {featuredCourse.level && (
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" strokeWidth={2.2} />
                          {featuredCourse.level}
                        </span>
                      )}
                    </div>
                    <div className="mt-6 inline-flex items-center gap-2 h-10 px-5 self-start rounded-full bg-foreground text-background text-sm font-medium tracking-tight transition-all group-hover:scale-[1.03] group-hover:shadow-[0_8px_24px_-8px_hsl(var(--foreground)/0.4)]">
                      <Play className="h-3.5 w-3.5 fill-current" strokeWidth={2.2} />
                      Boshlash
                    </div>
                  </div>
                </div>
              </div>
            </motion.button>
          )}

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="rounded-3xl bg-card/60 border border-border/50 overflow-hidden"
                >
                  <div className="aspect-video bg-secondary/40 animate-pulse" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 w-16 bg-secondary/60 rounded-full animate-pulse" />
                    <div className="h-4 w-full bg-secondary/60 rounded animate-pulse" />
                    <div className="h-3 w-2/3 bg-secondary/40 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : !filteredCourses?.length ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <div className="relative w-20 h-20 mx-auto mb-5">
                <div className="absolute inset-0 rounded-3xl bg-accent/10 blur-2xl" />
                <div className="relative w-full h-full rounded-3xl bg-card border border-border/50 flex items-center justify-center">
                  <BookOpen className="h-9 w-9 text-foreground/60" strokeWidth={1.7} />
                </div>
              </div>
              <p className="text-base font-semibold tracking-tight text-foreground">
                Kurs topilmadi
              </p>
              <p className="text-sm text-muted-foreground mt-1.5">
                Boshqa kategoriya yoki kalit so'z bilan urinib ko'ring
              </p>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              <motion.div
                layout
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
              >
                {filteredCourses
                  .filter((c) => !(featuredCourse && c.id === featuredCourse.id && activeCategory === "all" && !searchQuery))
                  .map((course, i) => (
                    <motion.button
                      key={course.id}
                      layout
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.4, delay: Math.min(i * 0.04, 0.25), ease: [0.22, 1, 0.36, 1] }}
                      onClick={() => setSelectedCourse(course)}
                      className="group text-left rounded-3xl overflow-hidden bg-card/70 backdrop-blur-sm border border-border/50 hover:border-foreground/20 hover:shadow-[0_16px_40px_-16px_hsl(var(--foreground)/0.18)] hover:-translate-y-1 transition-all duration-300"
                    >
                      {/* Thumbnail */}
                      <div className="relative aspect-video overflow-hidden bg-secondary/40">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="h-10 w-10 text-muted-foreground/40" strokeWidth={1.5} />
                          </div>
                        )}
                        {/* Hover play overlay */}
                        <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/15 transition-colors duration-300 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-background/90 backdrop-blur-xl flex items-center justify-center scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-300 shadow-[0_8px_24px_-4px_hsl(var(--foreground)/0.3)]">
                            <Play className="h-5 w-5 text-foreground fill-current ml-0.5" />
                          </div>
                        </div>
                      </div>

                      {/* Body */}
                      <div className="p-4 sm:p-5">
                        <h3 className="text-sm sm:text-base font-semibold tracking-tight text-foreground line-clamp-2 leading-snug group-hover:text-foreground transition-colors">
                          {course.title}
                        </h3>
                        <div className="flex items-center justify-between mt-3.5 pt-3.5 border-t border-border/40">
                          {course.instructor ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground truncate">
                              <User className="h-3 w-3 shrink-0" strokeWidth={2.4} />
                              <span className="truncate">{course.instructor}</span>
                            </span>
                          ) : (
                            <span />
                          )}
                          {course.total_duration && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground shrink-0">
                              <Clock className="h-3 w-3" strokeWidth={2.4} />
                              {course.total_duration}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  ))}
              </motion.div>
            </AnimatePresence>
          )}
          </>}
        </div>
      </div>
    </SidebarLayout>
  );
}

/* ─────────────────────────────────────
   Generative cover art for Originals (no image)
   Each course gets a deterministic, unique colorful cover.
   ───────────────────────────────────── */
function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const COVER_PALETTES: Array<[string, string, string]> = [
  ["#FF5E5B", "#FFB400", "#FFD166"], // warm
  ["#5B8CFF", "#A78BFA", "#F472B6"], // cool berry
  ["#10B981", "#06B6D4", "#3B82F6"], // ocean teal
  ["#F97316", "#EF4444", "#7C3AED"], // sunset
  ["#22C55E", "#84CC16", "#EAB308"], // garden
  ["#0EA5E9", "#22D3EE", "#A7F3D0"], // sky lagoon
  ["#EC4899", "#F43F5E", "#FB923C"], // hibiscus
  ["#6366F1", "#8B5CF6", "#EC4899"], // electric
  ["#14B8A6", "#0EA5E9", "#6366F1"], // deep sea
  ["#F59E0B", "#D946EF", "#8B5CF6"], // dusk
];

const COVER_PATTERNS = ["dots", "rings", "stripes", "bursts", "grid", "blob"] as const;

function OriginalCoverArt({
  title,
  seed,
  category,
}: {
  title: string;
  seed: string;
  category: string | null;
}) {
  const h = hashStr(seed || title);
  const palette = COVER_PALETTES[h % COVER_PALETTES.length];
  const pattern = COVER_PATTERNS[(h >> 4) % COVER_PATTERNS.length];
  const angle = (h >> 8) % 360;
  const initial = (title || "?").trim().charAt(0).toUpperCase();

  const [c1, c2, c3] = palette;

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{
        background: `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 55%, ${c3} 100%)`,
      }}
    >
      {/* Pattern layer */}
      <svg
        className="absolute inset-0 w-full h-full opacity-50 mix-blend-screen"
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {pattern === "dots" && (
          <g fill="white">
            {Array.from({ length: 40 }).map((_, i) => {
              const x = ((h >> i) % 400);
              const y = ((h >> (i + 3)) % 225);
              const r = 2 + ((h >> (i + 5)) % 6);
              return <circle key={i} cx={x} cy={y} r={r} opacity={0.35} />;
            })}
          </g>
        )}
        {pattern === "rings" && (
          <g fill="none" stroke="white" strokeWidth="1.5">
            {Array.from({ length: 7 }).map((_, i) => (
              <circle
                key={i}
                cx={60 + ((h >> i) % 280)}
                cy={40 + ((h >> (i + 2)) % 150)}
                r={20 + i * 14}
                opacity={0.35}
              />
            ))}
          </g>
        )}
        {pattern === "stripes" && (
          <g stroke="white" strokeWidth="6" opacity={0.25}>
            {Array.from({ length: 14 }).map((_, i) => (
              <line key={i} x1={-50 + i * 40} y1="0" x2={50 + i * 40} y2="225" />
            ))}
          </g>
        )}
        {pattern === "bursts" && (
          <g stroke="white" strokeWidth="2" opacity={0.4}>
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i / 24) * Math.PI * 2;
              const cx = 200, cy = 110;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(a) * 30}
                  y1={cy + Math.sin(a) * 30}
                  x2={cx + Math.cos(a) * 140}
                  y2={cy + Math.sin(a) * 140}
                />
              );
            })}
          </g>
        )}
        {pattern === "grid" && (
          <g stroke="white" strokeWidth="1" opacity={0.3}>
            {Array.from({ length: 12 }).map((_, i) => (
              <line key={`v${i}`} x1={i * 35} y1="0" x2={i * 35} y2="225" />
            ))}
            {Array.from({ length: 7 }).map((_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 35} x2="400" y2={i * 35} />
            ))}
          </g>
        )}
        {pattern === "blob" && (
          <g fill="white" opacity={0.3}>
            <circle cx={80 + (h % 120)} cy={60} r="80" />
            <circle cx={320 - (h % 100)} cy={170} r="100" />
          </g>
        )}
      </svg>

      {/* Big initial monogram */}
      <div className="absolute left-5 top-5">
        <div className="h-12 w-12 rounded-2xl bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg">
          <span
            className="text-xl font-bold tracking-tight"
            style={{ color: c1 }}
          >
            {initial}
          </span>
        </div>
      </div>

      {/* Title */}
      <div className="absolute inset-x-5 bottom-5">
        {category && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-black/30 backdrop-blur-sm text-[10px] font-semibold uppercase tracking-wider text-white mb-2">
            {category}
          </span>
        )}
        <h4 className="text-white text-base sm:text-lg font-semibold tracking-tight leading-snug line-clamp-2 drop-shadow-md">
          {title}
        </h4>
      </div>

      {/* Subtle vignette */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
    </div>
  );
}
