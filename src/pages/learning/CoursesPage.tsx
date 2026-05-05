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
  Headphones,
  Film,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PodcastPlayer } from "@/components/learning/PodcastPlayer";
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

interface Podcast {
  id: string;
  title: string;
  description: string | null;
  audio_url: string | null;
  subtitle_text: string | null;
  category: string | null;
  thumbnail_url: string | null;
  duration: string | null;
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

const PODCAST_KEY = "__podcast";
const CINEMA_KEY = "__cinema";

const categories = [
  { key: "all", label: "Barchasi" },
  { key: "IELTS Prep", label: "IELTS" },
  { key: "SAT Prep", label: "SAT" },
  { key: "AP Prep", label: "AP" },
  { key: "Math", label: "Matematika" },
  { key: PODCAST_KEY, label: "Podkastlar", tone: "podcast" as const },
  { key: CINEMA_KEY, label: "Kino", tone: "cinema" as const },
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
  const [selectedPodcastId, setSelectedPodcastId] = useState<string | null>(null);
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

  const { data: podcasts } = useQuery({
    queryKey: ["podcasts_published"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("podcasts")
        .select("id,title,description,audio_url,subtitle_text,category,thumbnail_url,duration")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Podcast[];
    },
    enabled: activeCategory === PODCAST_KEY,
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
    enabled: activeCategory === CINEMA_KEY,
  });

  const selectedPodcast = podcasts?.find((p) => p.id === selectedPodcastId);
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
            <div className="absolute -top-32 -right-20 w-[500px] h-[500px] rounded-full bg-accent/10 blur-[120px] pointer-events-none" />
            <div className="absolute -top-20 -left-32 w-[400px] h-[400px] rounded-full bg-primary/5 blur-[100px] pointer-events-none" />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-10 pb-6">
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
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/70 backdrop-blur-xl border border-border/40 mb-3">
                    <GraduationCap className="h-3 w-3 text-accent" strokeWidth={2.4} />
                    <span className="text-[10px] font-medium tracking-tight text-muted-foreground">
                      {selectedCourse.category}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl lg:text-[2.25rem] font-semibold tracking-tight text-foreground leading-[1.1]">
                    {selectedCourse.title}
                  </h1>
                  {selectedCourse.description && (
                    <p className="text-sm sm:text-base text-muted-foreground mt-3 leading-relaxed line-clamp-2">
                      {selectedCourse.description}
                    </p>
                  )}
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
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-gradient-to-r from-primary to-violet-500 text-white text-sm font-medium tracking-tight transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_8px_24px_-8px_hsl(var(--primary)/0.5)]"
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
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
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
                    {activeVideo.description && (
                      <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                        {activeVideo.description}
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
          <div className="absolute -top-40 -right-32 w-[600px] h-[600px] rounded-full bg-accent/10 blur-[140px] pointer-events-none" />
          <div className="absolute -top-20 -left-32 w-[400px] h-[400px] rounded-full bg-primary/5 blur-[100px] pointer-events-none" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 pb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground leading-[1.05]">
                Kurslar
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-3 max-w-2xl leading-relaxed">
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
                  cat.key === PODCAST_KEY
                    ? podcasts?.length ?? 0
                    : cat.key === CINEMA_KEY
                    ? cinemaClips?.length ?? 0
                    : categoryCount(cat.key);
                const isPodcast = cat.key === PODCAST_KEY;
                const isCinema = cat.key === CINEMA_KEY;
                const Icon = isPodcast ? Headphones : isCinema ? Film : null;
                return (
                  <button
                    key={cat.key}
                    onClick={() => {
                      setActiveCategory(cat.key);
                      setSelectedPodcastId(null);
                      setSelectedCinemaId(null);
                    }}
                    className={cn(
                      "relative inline-flex items-center gap-2 h-9 px-4 rounded-full text-xs font-medium tracking-tight transition-colors",
                      isActive
                        ? isPodcast
                          ? "text-white bg-violet-600 border border-violet-600"
                          : isCinema
                          ? "text-white bg-rose-600 border border-rose-600"
                          : "text-background"
                        : isPodcast
                        ? "text-violet-700 dark:text-violet-300 bg-violet-500/10 hover:bg-violet-500/15 border border-violet-500/30"
                        : isCinema
                        ? "text-rose-700 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/30"
                        : "text-foreground/70 hover:text-foreground bg-card/60 backdrop-blur-sm border border-border/50"
                    )}
                  >
                    {isActive && !isPodcast && !isCinema && (
                      <motion.div
                        layoutId="coursesCatPill"
                        className="absolute inset-0 rounded-full bg-foreground"
                        transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      />
                    )}
                    {Icon && <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={2.4} />}
                    <span className="relative z-10">{cat.label}</span>
                    <span
                      className={cn(
                        "relative z-10 tabular-nums text-[10px] font-semibold",
                        isActive
                          ? isPodcast || isCinema
                            ? "text-white/80"
                            : "text-background/70"
                          : "text-muted-foreground"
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-14">
          {/* PODCASTS */}
          {activeCategory === PODCAST_KEY && (
            <div className="space-y-6">
              {selectedPodcast ? (
                <div className="space-y-4">
                  <button
                    onClick={() => setSelectedPodcastId(null)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" strokeWidth={2.4} />
                    Barcha podkastlar
                  </button>
                  <PodcastPlayer
                    podcastId={selectedPodcast.id}
                    title={selectedPodcast.title}
                    description={selectedPodcast.description}
                    subtitleText={selectedPodcast.subtitle_text}
                    audioUrl={selectedPodcast.audio_url}
                  />
                </div>
              ) : !podcasts?.length ? (
                <div className="text-center py-16 text-sm text-muted-foreground">
                  Hozircha podkastlar yo'q. Tez orada qo'shiladi.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {podcasts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPodcastId(p.id)}
                      className="group text-left rounded-3xl overflow-hidden bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-fuchsia-500/10 backdrop-blur-sm border border-violet-500/20 hover:border-violet-500/40 hover:shadow-[0_16px_40px_-16px_hsl(270_70%_50%/0.3)] hover:-translate-y-1 transition-all duration-300"
                    >
                      <div className="relative aspect-video overflow-hidden bg-violet-500/10">
                        {p.thumbnail_url ? (
                          <img src={p.thumbnail_url} alt={p.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Headphones className="h-10 w-10 text-violet-500/60" strokeWidth={1.6} />
                          </div>
                        )}
                      </div>
                      <div className="p-4 sm:p-5">
                        {p.category && (
                          <span className="text-[10px] font-semibold tracking-wider text-violet-700 dark:text-violet-300 uppercase">
                            {p.category}
                          </span>
                        )}
                        <h3 className="text-sm sm:text-base font-semibold tracking-tight text-foreground mt-1.5 line-clamp-2 leading-snug">
                          {p.title}
                        </h3>
                        {p.duration && (
                          <p className="text-[11px] text-muted-foreground mt-2 inline-flex items-center gap-1 font-medium">
                            <Clock className="h-3 w-3" strokeWidth={2.4} />
                            {p.duration}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CINEMA */}
          {activeCategory === CINEMA_KEY && (
            <div className="space-y-6">
              {selectedCinema ? (
                <div className="space-y-4">
                  <button
                    onClick={() => setSelectedCinemaId(null)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" strokeWidth={2.4} />
                    Barcha kinolar
                  </button>
                  <CinemaPlayer
                    cinemaId={selectedCinema.id}
                    title={selectedCinema.title}
                    description={selectedCinema.description}
                    subtitleText={selectedCinema.subtitle_text}
                    fallbackVideoId={selectedCinema.youtube_video_id}
                  />
                </div>
              ) : !cinemaClips?.length ? (
                <div className="text-center py-16 text-sm text-muted-foreground">
                  Hozircha kino kliplari yo'q. Tez orada qo'shiladi.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {cinemaClips.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCinemaId(c.id)}
                      className="group text-left rounded-3xl overflow-hidden bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-amber-500/10 backdrop-blur-sm border border-rose-500/20 hover:border-rose-500/40 hover:shadow-[0_16px_40px_-16px_hsl(350_70%_50%/0.3)] hover:-translate-y-1 transition-all duration-300"
                    >
                      <div className="relative aspect-video overflow-hidden bg-rose-500/10">
                        {c.thumbnail_url ? (
                          <img src={c.thumbnail_url} alt={c.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <img
                            src={`https://img.youtube.com/vi/${c.youtube_video_id}/hqdefault.jpg`}
                            alt={c.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/15 transition-colors duration-300 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-rose-500/95 flex items-center justify-center scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-300 shadow-[0_8px_24px_-4px_hsl(350_70%_50%/0.5)]">
                            <Play className="h-5 w-5 text-white fill-current ml-0.5" />
                          </div>
                        </div>
                      </div>
                      <div className="p-4 sm:p-5">
                        {c.category && (
                          <span className="text-[10px] font-semibold tracking-wider text-rose-700 dark:text-rose-300 uppercase">
                            {c.category}
                          </span>
                        )}
                        <h3 className="text-sm sm:text-base font-semibold tracking-tight text-foreground mt-1.5 line-clamp-2 leading-snug">
                          {c.title}
                        </h3>
                        {c.duration && (
                          <p className="text-[11px] text-muted-foreground mt-2 inline-flex items-center gap-1 font-medium">
                            <Clock className="h-3 w-3" strokeWidth={2.4} />
                            {c.duration}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* COURSES (default) */}
          {activeCategory !== PODCAST_KEY && activeCategory !== CINEMA_KEY && <>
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
                    <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase mb-2">
                      {featuredCourse.category}
                    </span>
                    <h2 className="text-xl sm:text-2xl lg:text-[1.75rem] font-semibold tracking-tight text-foreground leading-tight">
                      {featuredCourse.title}
                    </h2>
                    {featuredCourse.description && (
                      <p className="text-sm text-muted-foreground mt-3 leading-relaxed line-clamp-3">
                        {featuredCourse.description}
                      </p>
                    )}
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
                        {/* Level badge */}
                        {course.level && (
                          <div className="absolute top-3 right-3 inline-flex items-center px-2 py-0.5 rounded-full bg-background/85 backdrop-blur-xl border border-border/40 text-[10px] font-semibold tracking-tight text-foreground capitalize">
                            {course.level}
                          </div>
                        )}
                      </div>

                      {/* Body */}
                      <div className="p-4 sm:p-5">
                        <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                          {course.category}
                        </span>
                        <h3 className="text-sm sm:text-base font-semibold tracking-tight text-foreground mt-1.5 line-clamp-2 leading-snug group-hover:text-foreground transition-colors">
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
