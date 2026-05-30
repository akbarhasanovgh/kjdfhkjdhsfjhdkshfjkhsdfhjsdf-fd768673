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
import { CourseProgramView } from "@/components/learning/CourseProgramView";
import { Focus } from "lucide-react";
import { useAuth } from "@/lib/auth";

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

  const { user } = useAuth();

  // Per-course progress: total videos & completed videos for current user.
  const { data: courseProgress } = useQuery({
    queryKey: ["learning_course_progress", user?.id],
    staleTime: 60 * 1000,
    enabled: !!courses?.length,
    queryFn: async () => {
      const courseIds = courses!.map((c) => c.id);
      const { data: vids } = await supabase
        .from("learning_videos")
        .select("id, course_id")
        .in("course_id", courseIds);
      const totals = new Map<string, number>();
      const idToCourse = new Map<string, string>();
      (vids ?? []).forEach((v: any) => {
        totals.set(v.course_id, (totals.get(v.course_id) ?? 0) + 1);
        idToCourse.set(v.id, v.course_id);
      });

      const done = new Map<string, number>();
      if (user?.id && vids?.length) {
        const { data: prog } = await supabase
          .from("learning_progress")
          .select("video_id, is_completed")
          .eq("user_id", user.id)
          .eq("is_completed", true)
          .in("video_id", vids.map((v: any) => v.id));
        (prog ?? []).forEach((p: any) => {
          const cid = idToCourse.get(p.video_id);
          if (cid) done.set(cid, (done.get(cid) ?? 0) + 1);
        });
      }
      const out = new Map<string, { done: number; total: number; pct: number }>();
      courseIds.forEach((cid) => {
        const t = totals.get(cid) ?? 0;
        const d = done.get(cid) ?? 0;
        out.set(cid, { done: d, total: t, pct: t ? Math.round((d / t) * 100) : 0 });
      });
      return out;
    },
  });

  // Per-original progress: aggregate over all child courses (originals_courses → learning_videos).
  const { data: originalProgress } = useQuery({
    queryKey: ["originals_progress", user?.id, originals?.map((o) => o.id).join(",")],
    staleTime: 60 * 1000,
    enabled: !!originals?.length,
    queryFn: async () => {
      const origIds = originals!.map((o) => o.id);
      const { data: links } = await supabase
        .from("originals_courses")
        .select("original_id, course_id")
        .in("original_id", origIds);
      const courseToOrig = new Map<string, string>();
      (links ?? []).forEach((l: any) => courseToOrig.set(l.course_id, l.original_id));
      const courseIds = Array.from(courseToOrig.keys());
      const out = new Map<string, { done: number; total: number; pct: number }>();
      origIds.forEach((id) => out.set(id, { done: 0, total: 0, pct: 0 }));
      if (!courseIds.length) return out;

      const { data: vids } = await supabase
        .from("learning_videos")
        .select("id, course_id")
        .in("course_id", courseIds);
      const vidToOrig = new Map<string, string>();
      (vids ?? []).forEach((v: any) => {
        const oid = courseToOrig.get(v.course_id);
        if (oid) {
          vidToOrig.set(v.id, oid);
          const cur = out.get(oid)!;
          cur.total += 1;
        }
      });
      if (user?.id && vids?.length) {
        const { data: prog } = await supabase
          .from("learning_progress")
          .select("video_id")
          .eq("user_id", user.id)
          .eq("is_completed", true)
          .in("video_id", vids.map((v: any) => v.id));
        (prog ?? []).forEach((p: any) => {
          const oid = vidToOrig.get(p.video_id);
          if (oid) out.get(oid)!.done += 1;
        });
      }
      out.forEach((v) => {
        v.pct = v.total ? Math.round((v.done / v.total) * 100) : 0;
      });
      return out;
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
     COURSE DETAIL — directly opens CourseFocusMode (full program interface).
     ───────────────────────────────────── */
  if (selectedCourse) {
    const close = () => {
      setSelectedCourse(null);
      setActiveVideoId(null);
    };
    if (!videos) {
      return (
        <SidebarLayout>
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <PlayCircle className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">Yuklanmoqda…</p>
            </div>
          </div>
        </SidebarLayout>
      );
    }
    if (videos.length === 0) {
      return (
        <SidebarLayout>
          <div className="min-h-screen flex flex-col items-center justify-center gap-4">
            <p className="text-sm text-muted-foreground">Bu kursda hali darslar yo'q.</p>
            <button
              onClick={close}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} /> Barcha kurslar
            </button>
          </div>
        </SidebarLayout>
      );
    }
    return (
      <CourseProgramView
        course={selectedCourse}
        videos={videos}
        initialVideoId={activeVideoId}
        onClose={close}
      />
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
                    <div className="relative block w-full">
                      <CourseCover title={o.title} category={o.category} />
                      {(() => {
                        const p = originalProgress?.get(o.id);
                        if (!p || p.total === 0 || p.pct === 0) return null;
                        return (
                          <div
                            aria-hidden
                            className="absolute left-0 bottom-0 h-[2px] bg-primary"
                            style={{ width: `${p.pct}%` }}
                            title={`${p.done}/${p.total} dars tugatildi`}
                          />
                        );
                      })()}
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
                    {(() => {
                      const p = courseProgress?.get(featuredCourse.id);
                      if (!p || p.total === 0 || p.pct === 0) return null;
                      return (
                        <div
                          aria-hidden
                          className="absolute left-0 bottom-0 h-[2px] bg-primary"
                          style={{ width: `${p.pct}%` }}
                          title={`${p.done}/${p.total} dars tugatildi`}
                        />
                      );
                    })()}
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
                        {/* Jobs-style hairline progress */}
                        {(() => {
                          const p = courseProgress?.get(course.id);
                          if (!p || p.total === 0 || p.pct === 0) return null;
                          return (
                            <div
                              aria-hidden
                              className="absolute left-0 bottom-0 h-[2px] bg-primary"
                              style={{ width: `${p.pct}%` }}
                              title={`${p.done}/${p.total} dars tugatildi`}
                            />
                          );
                        })()}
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
   Quiet cover for Originals (no image).
   Jony Ive / Dieter Rams sensibility: paper-neutral surface,
   a single thin-stroke geometric mark, no text, no badges.
   The category and title live below the cover, so the art
   stays silent and lets the typography lead.
   ───────────────────────────────────── */
function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const COVER_MARKS = ["circle", "ring", "arc", "cross", "square", "triangle"] as const;

function OriginalCoverArt({
  title,
  seed,
}: {
  title: string;
  seed: string;
  category?: string | null;
}) {
  const h = hashStr(seed || title);
  const mark = COVER_MARKS[h % COVER_MARKS.length];
  // Subtle drift so each cover sits slightly differently — hand-placed feel
  const dx = ((h >> 3) % 40) - 20;
  const dy = ((h >> 7) % 24) - 12;
  const rot = ((h >> 11) % 30) - 15;

  return (
    <div className="relative w-full h-full overflow-hidden bg-secondary">
      {/* Hairline inset frame — the only "decoration" */}
      <div className="absolute inset-3 sm:inset-4 border border-border/60 rounded-xl pointer-events-none" />

      {/* Single quiet mark, ink-on-paper */}
      <svg
        className="absolute inset-0 w-full h-full text-foreground/[0.13]"
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <g
          transform={`translate(${200 + dx} ${112 + dy}) rotate(${rot})`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        >
          {mark === "circle" && <circle r="58" />}
          {mark === "ring" && (
            <>
              <circle r="58" />
              <circle r="38" />
            </>
          )}
          {mark === "arc" && <path d="M -64 0 A 64 64 0 0 1 64 0" />}
          {mark === "cross" && (
            <>
              <line x1="-72" y1="0" x2="72" y2="0" />
              <line x1="0" y1="-44" x2="0" y2="44" />
            </>
          )}
          {mark === "square" && <rect x="-52" y="-52" width="104" height="104" />}
          {mark === "triangle" && (
            <path d="M 0 -56 L 56 40 L -56 40 Z" strokeLinejoin="round" />
          )}
        </g>
      </svg>
    </div>
  );
}

/* ─────────────────────────────────────
   Colorful course cover with centered title.
   Deterministic palette per course (orange/red/green/purple),
   balanced — not childish, not corporate.
   ───────────────────────────────────── */
const COURSE_PALETTES = [
  // orange
  { from: "#FF8A3D", to: "#F25C2C", ink: "#2A1206" },
  // red
  { from: "#FF6B6B", to: "#D63848", ink: "#2A0A0F" },
  // green
  { from: "#5BC98E", to: "#1F9D62", ink: "#06251A" },
  // purple
  { from: "#A78BFA", to: "#6D45E0", ink: "#160C2E" },
] as const;

function CourseCover({ title, category }: { title: string; category?: string | null }) {
  const seed = hashStr(`${title}|${category ?? ""}`);
  const p = COURSE_PALETTES[seed % COURSE_PALETTES.length];
  const len = title.length;
  // Responsive type sizing inside the cover
  const sizeClass =
    len <= 18
      ? "text-[clamp(1.25rem,3.6vw,2.25rem)]"
      : len <= 36
      ? "text-[clamp(1rem,2.8vw,1.75rem)]"
      : "text-[clamp(0.9rem,2.2vw,1.35rem)]";

  return (
    <div
      className="relative block w-full aspect-video overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${p.from} 0%, ${p.to} 100%)` }}
    >

      {/* soft animated geometric texture — slow breathing/drifting circles */}
      <svg
        viewBox="0 0 400 225"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-[0.20] mix-blend-overlay"
        aria-hidden
      >
        <motion.circle
          cx={(seed % 300) + 50}
          cy={((seed >> 3) % 120) + 40}
          r="120"
          fill="white"
          animate={{
            cx: [(seed % 300) + 50, (seed % 300) + 70, (seed % 300) + 50],
            cy: [((seed >> 3) % 120) + 40, ((seed >> 3) % 120) + 55, ((seed >> 3) % 120) + 40],
            opacity: [0.9, 1, 0.9],
          }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.circle
          cx={((seed >> 5) % 380) + 10}
          cy={((seed >> 7) % 200) + 20}
          r="60"
          fill="white"
          animate={{
            cx: [((seed >> 5) % 380) + 10, ((seed >> 5) % 380) - 10, ((seed >> 5) % 380) + 10],
            cy: [((seed >> 7) % 200) + 20, ((seed >> 7) % 200) + 35, ((seed >> 7) % 200) + 20],
            opacity: [0.8, 1, 0.8],
          }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        />
      </svg>

      {/* category chip */}
      {category && (
        <span
          className="absolute top-3 left-3 text-[10px] font-semibold uppercase tracking-[0.12em] px-2.5 py-1 rounded-full backdrop-blur-md z-10"
          style={{ background: "rgba(255,255,255,0.22)", color: "white" }}
        >
          {category}
        </span>
      )}

      {/* centered title with subtle breathing */}
      <div className="absolute inset-0 flex items-center justify-center px-5 sm:px-7 text-center z-10">
        <motion.h3
          className={cn(
            sizeClass,
            "font-semibold tracking-[-0.025em] leading-[1.1] line-clamp-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.25)]"
          )}
          style={{ color: "white" }}
          animate={{ y: [0, -2, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          {title}
        </motion.h3>
      </div>

      {/* hover play overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-300 flex items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-white/95 backdrop-blur-xl flex items-center justify-center scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-300 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.35)]">
          <Play className="h-5 w-5 fill-current ml-0.5" style={{ color: p.ink }} />
        </div>
      </div>
    </div>
  );
}
