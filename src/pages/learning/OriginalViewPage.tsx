import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  Clock,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightOpen,
  Play,
  PlayCircle,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { useSEO } from "@/hooks/useSEO";

import { LogoLoader } from "@/components/LoadingSpinner";
import { BookDrawingPane } from "@/components/learning/BookDrawingPane";
import { useAuth } from "@/lib/auth";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import { CompletionCertificate } from "@/components/learning/CompletionCertificate";

interface Original {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  category: string | null;
}

interface Unit {
  id: string;
  course_id: string;
  unit_label: string | null;
  unit_title: string | null;
  order_index: number;
  course: {
    id: string;
    title: string;
    instructor: string | null;
  } | null;
}

interface Video {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
}

export default function OriginalViewPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id;
  const { isPremium, isAdmin } = useSubscription();
  const { profile } = useProfile();
  const lockBoard = !isPremium && !isAdmin;

  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [openUnits, setOpenUnits] = useState<Set<string>>(new Set());
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [topicsOpen, setTopicsOpen] = useState(true);
  const [notesOpen, setNotesOpen] = useState(true);
  const [certOpen, setCertOpen] = useState(false);
  const cloudHydratedRef = useRef<{ completed: boolean; lastVideo: boolean }>({ completed: false, lastVideo: false });

  const { data: original, isLoading } = useQuery({
    queryKey: ["original", slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("originals")
        .select("id,title,slug,description,cover_image_url,category")
        .eq("slug", slug!)
        .maybeSingle();
      if (error) throw error;
      return data as Original | null;
    },
  });

  const { data: units } = useQuery({
    queryKey: ["original_units", original?.id],
    enabled: !!original?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("originals_courses")
        .select("id,course_id,unit_label,unit_title,order_index,course:learning_courses(id,title,instructor)")
        .eq("original_id", original!.id)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as unknown as Unit[];
    },
  });

  const courseIds = useMemo(() => units?.map((u) => u.course_id) ?? [], [units]);

  const { data: videos } = useQuery({
    queryKey: ["original_videos", original?.id, courseIds.join(",")],
    enabled: courseIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_videos")
        .select("id,course_id,title,description,youtube_video_id,duration,order_index")
        .in("course_id", courseIds)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as Video[];
    },
  });

  const videosByCourse = useMemo(() => {
    const map = new Map<string, Video[]>();
    (videos ?? []).forEach((v) => {
      const arr = map.get(v.course_id) ?? [];
      arr.push(v);
      map.set(v.course_id, arr);
    });
    return map;
  }, [videos]);

  // ── Hydrate "last active video" from cloud (user_kv), fall back to localStorage ──
  useEffect(() => {
    if (activeVideoId || !original?.id || !units || !videos?.length) return;

    const pickFirst = () => {
      for (const u of units) {
        const list = videosByCourse.get(u.course_id);
        if (list?.length) return list[0].id;
      }
      return null;
    };

    let cancelled = false;
    (async () => {
      let restored: string | null = null;
      // localStorage first (instant)
      try {
        const last = localStorage.getItem(`original-last-video:${original.id}`);
        if (last && videos.some((v) => v.id === last)) restored = last;
      } catch {}

      // Cloud override (more authoritative — user might have used another device)
      if (userId) {
        const { data } = await supabase
          .from("user_kv")
          .select("value")
          .eq("user_id", userId)
          .eq("key", `original-last-video:${original.id}`)
          .maybeSingle();
        const cloudId = (data?.value as { video_id?: string } | null)?.video_id ?? null;
        if (cloudId && videos.some((v) => v.id === cloudId)) restored = cloudId;
        cloudHydratedRef.current.lastVideo = true;
      } else {
        cloudHydratedRef.current.lastVideo = true;
      }

      if (cancelled) return;
      const targetId = restored ?? pickFirst();
      if (targetId) {
        setActiveVideoId(targetId);
        const target = videos.find((v) => v.id === targetId);
        const u = units.find((x) => x.course_id === target?.course_id);
        if (u) setOpenUnits(new Set([u.id]));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [original?.id, units, videos, videosByCourse, activeVideoId, userId]);

  // Persist last active video — local immediately, cloud debounced
  useEffect(() => {
    if (!original?.id || !activeVideoId) return;
    try {
      localStorage.setItem(`original-last-video:${original.id}`, activeVideoId);
    } catch {}
    if (!userId || !cloudHydratedRef.current.lastVideo) return;
    const handle = setTimeout(() => {
      supabase.from("user_kv").upsert(
        {
          user_id: userId,
          key: `original-last-video:${original.id}`,
          value: { video_id: activeVideoId } as any,
        },
        { onConflict: "user_id,key" }
      ).then(() => {});
    }, 1500);
    return () => clearTimeout(handle);
  }, [activeVideoId, original?.id, userId]);

  // ── Hydrate completed set: cloud (learning_progress) merged with localStorage ──
  useEffect(() => {
    if (!original?.id) return;
    // localStorage first (instant offline)
    try {
      const raw = localStorage.getItem(`original-completed:${original.id}`);
      if (raw) setCompleted(new Set(JSON.parse(raw)));
    } catch {}

    if (!userId || !videos?.length) {
      cloudHydratedRef.current.completed = !!videos;
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("learning_progress")
        .select("video_id, is_completed")
        .eq("user_id", userId)
        .in("video_id", videos.map((v) => v.id));
      if (cancelled) return;
      if (data) {
        const cloudCompleted = new Set(
          data.filter((r) => r.is_completed).map((r) => r.video_id as string)
        );
        setCompleted(cloudCompleted);
      }
      cloudHydratedRef.current.completed = true;
    })();
    return () => {
      cancelled = true;
    };
  }, [original?.id, userId, videos]);

  // Persist completed → localStorage instant
  useEffect(() => {
    if (!original?.id) return;
    try {
      localStorage.setItem(
        `original-completed:${original.id}`,
        JSON.stringify(Array.from(completed))
      );
    } catch {}
  }, [completed, original?.id]);

  useSEO({
    title: original ? `${original.title} – To'liq kurs` : "To'liq kurs",
    description:
      original?.description ?? "EduPath — bir joyga jamlangan to'liq o'quv dasturi.",
  });

  const activeVideo = videos?.find((v) => v.id === activeVideoId) ?? null;
  const activeUnit = units?.find((u) => u.course_id === activeVideo?.course_id) ?? null;
  const totalVideos = videos?.length ?? 0;
  const progress = totalVideos ? Math.round((completed.size / totalVideos) * 100) : 0;

  const toggleUnit = (id: string) => {
    setOpenUnits((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const toggleComplete = (vid: string) => {
    const video = videos?.find((v) => v.id === vid);
    if (!video) return;
    // Derive nowDone from current state — avoids StrictMode double-invoke bug.
    const nowDone = !completed.has(vid);
    setCompleted((prev) => {
      const n = new Set(prev);
      if (nowDone) n.add(vid);
      else n.delete(vid);
      return n;
    });
    if (userId) {
      supabase.from("learning_progress").upsert(
        {
          user_id: userId,
          course_id: video.course_id,
          video_id: vid,
          is_completed: nowDone,
          last_watched_at: new Date().toISOString(),
        },
        { onConflict: "user_id,video_id" }
      ).then(({ error }) => {
        if (error) console.error("[original] save progress failed", error);
      });
    }
  };

  // Flat ordering used by next + last-video detection.
  const flatVideos: Video[] = (() => {
    if (!videos || !units) return [];
    const out: Video[] = [];
    units.forEach((u) => {
      const list = videosByCourse.get(u.course_id) ?? [];
      out.push(...list);
    });
    return out;
  })();
  const activeFlatIdx = activeVideoId
    ? flatVideos.findIndex((v) => v.id === activeVideoId)
    : -1;
  const isLastVideo =
    activeFlatIdx >= 0 && activeFlatIdx === flatVideos.length - 1;

  const goNext = () => {
    if (!activeVideoId) return;
    if (isLastVideo) {
      if (!completed.has(activeVideoId)) toggleComplete(activeVideoId);
      setCertOpen(true);
      return;
    }
    if (activeFlatIdx >= 0 && activeFlatIdx < flatVideos.length - 1) {
      const next = flatVideos[activeFlatIdx + 1];
      setActiveVideoId(next.id);
      const u = units?.find((x) => x.course_id === next.course_id);
      if (u) setOpenUnits((prev) => new Set([...prev, u.id]));
    }
  };




  if (isLoading) return <LogoLoader />;

  if (!original) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
        <p className="text-base font-semibold tracking-tight text-foreground">To'liq kurs topilmadi</p>
        <button
          onClick={() => navigate("/learning/courses")}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kurslar
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Top bar */}
      <div className="relative h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between border-b border-border/40 bg-background/85 backdrop-blur-xl shrink-0">
        {/* Jobs-style hairline progress */}
        <motion.div
          aria-hidden
          className="absolute left-0 bottom-0 h-[2px] bg-primary"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setTopicsOpen((s) => !s)}
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary/60 transition-colors"
            aria-label="Mavzular"
          >
            {topicsOpen ? (
              <PanelLeftClose className="h-4 w-4" strokeWidth={2.2} />
            ) : (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={2.2} />
            )}
          </button>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase truncate">
              To'liq kurs · {original.category ?? "Program"}
            </p>
            <h2 className="text-sm sm:text-base font-semibold tracking-tight text-foreground truncate leading-tight">
              {original.title}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 h-9 rounded-full bg-secondary/50 border border-border/40">
            <span className="text-xs font-semibold tabular-nums text-foreground">{progress}%</span>
            <span className="text-[11px] text-muted-foreground">
              · {completed.size}/{totalVideos}
            </span>
          </div>
          {!notesOpen && activeVideo && (
            <button
              onClick={() => setNotesOpen(true)}
              className="hidden xl:inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary/60 transition-colors"
              aria-label="Daftar / Doska"
              title="Daftar / Doska"
            >
              <PanelRightOpen className="h-4 w-4" strokeWidth={2.2} />
            </button>
          )}
          <button
            onClick={() => navigate("/learning/courses")}
            className="inline-flex h-9 px-3 sm:px-4 items-center gap-1.5 rounded-full bg-foreground text-background text-xs font-medium hover:scale-[1.02] active:scale-[0.98] transition-transform"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span className="hidden sm:inline">Yopish</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar — units list */}
        <AnimatePresence initial={false}>
          {topicsOpen && (
            <motion.aside
              initial={{ x: -320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -320, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="hidden md:flex flex-col w-[clamp(260px,28vw,340px)] shrink-0 border-r border-border/40 bg-card/40 backdrop-blur-xl"
            >
              <div className="px-5 py-4 border-b border-border/40">
                <h3 className="text-sm font-semibold tracking-tight">Dastur tarkibi</h3>
                <div className="mt-2.5 h-1.5 rounded-full bg-secondary/60 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {units?.length ?? 0} ta unit · {totalVideos} ta dars
                </p>
              </div>

              <div className="flex-1 overflow-y-auto py-2">
                {units?.map((u, ui) => {
                  const list = videosByCourse.get(u.course_id) ?? [];
                  const unitDone = list.length > 0 && list.every((v) => completed.has(v.id));
                  const isOpen = openUnits.has(u.id);
                  return (
                    <div key={u.id} className="border-b border-border/20 last:border-0">
                      <button
                        onClick={() => toggleUnit(u.id)}
                        className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-secondary/50 transition-colors"
                      >
                        <span
                          className={cn(
                            "w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums transition-all",
                            unitDone ? "bg-emerald-500 text-white" : "bg-secondary text-muted-foreground"
                          )}
                        >
                          {unitDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : ui + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                            {u.unit_label ?? `Unit ${ui + 1}`}
                          </p>
                          <p className="text-[13px] font-medium leading-snug line-clamp-2 tracking-tight text-foreground/90">
                            {u.unit_title ?? u.course?.title ?? "—"}
                          </p>
                        </div>
                        <ChevronDown
                          className={cn("h-4 w-4 text-muted-foreground transition-transform shrink-0", isOpen && "rotate-180")}
                          strokeWidth={2.2}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden bg-secondary/20"
                          >
                            {list.length === 0 && (
                              <p className="px-12 py-2 text-[11px] text-muted-foreground">Darslar yo'q</p>
                            )}
                            {list.map((v, vi) => {
                              const isActive = v.id === activeVideoId;
                              const isDone = completed.has(v.id);
                              return (
                                <button
                                  key={v.id}
                                  onClick={() => setActiveVideoId(v.id)}
                                  className={cn(
                                    "w-full text-left pl-12 pr-4 py-2.5 flex items-start gap-2.5 transition-colors",
                                    isActive ? "bg-primary/8" : "hover:bg-secondary/40"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[10px] font-semibold tabular-nums mt-0.5",
                                      isDone
                                        ? "bg-emerald-500 text-white"
                                        : isActive
                                        ? "bg-foreground text-background"
                                        : "bg-secondary text-muted-foreground"
                                    )}
                                  >
                                    {isDone ? (
                                      <Check className="h-3 w-3" strokeWidth={3} />
                                    ) : isActive ? (
                                      <Play className="h-2.5 w-2.5 fill-current" />
                                    ) : (
                                      vi + 1
                                    )}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p
                                      className={cn(
                                        "text-[12px] font-medium leading-snug line-clamp-2 tracking-tight",
                                        isActive
                                          ? "text-foreground"
                                          : isDone
                                          ? "text-muted-foreground line-through decoration-1"
                                          : "text-foreground/85"
                                      )}
                                    >
                                      {v.title}
                                    </p>
                                    {v.duration && (
                                      <p className="text-[10px] text-muted-foreground inline-flex items-center gap-1 mt-0.5 font-medium">
                                        <Clock className="h-2.5 w-2.5" strokeWidth={2.4} />
                                        {v.duration}
                                      </p>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
                {units && units.length === 0 && (
                  <p className="px-5 py-6 text-xs text-muted-foreground text-center">
                    Bu dasturga hali kurslar qo'shilmagan
                  </p>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main video area */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-6">
            <motion.div
              key={activeVideo?.id ?? "empty"}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="aspect-video rounded-3xl overflow-hidden bg-foreground shadow-[0_24px_70px_-24px_hsl(var(--foreground)/0.35)] border border-border/40"
            >
              {activeVideo ? (
                <iframe
                  key={activeVideo.id}
                  src={`https://www.youtube.com/embed/${activeVideo.youtube_video_id}?rel=0&modestbranding=1`}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-background/60">
                  <PlayCircle className="h-12 w-12 opacity-50" strokeWidth={1.5} />
                </div>
              )}
            </motion.div>

            {activeVideo && (
              <div className="space-y-4">
                {activeUnit && (
                  <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {activeUnit.unit_label ?? "Unit"} · {activeUnit.unit_title ?? activeUnit.course?.title}
                  </p>
                )}
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground leading-snug">
                      {activeVideo.title}
                    </h1>
                    {activeVideo.duration && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground mt-2">
                        <Clock className="h-3 w-3" strokeWidth={2.4} />
                        {activeVideo.duration}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleComplete(activeVideo.id)}
                      className={cn(
                        "inline-flex h-9 px-4 items-center gap-1.5 rounded-full text-xs font-medium transition-all",
                        completed.has(activeVideo.id)
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30"
                          : "bg-secondary/70 text-foreground hover:bg-secondary border border-border/40"
                      )}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                      {completed.has(activeVideo.id) ? "Tugatildi" : "Tugatdim"}
                    </button>
                    {isLastVideo ? (
                      <button
                        onClick={() => {
                          if (!completed.has(activeVideo.id))
                            toggleComplete(activeVideo.id);
                          setCertOpen(true);
                        }}
                        className="inline-flex h-9 px-4 items-center gap-1.5 rounded-full bg-primary text-primary-foreground text-xs font-medium hover:scale-[1.02] transition-transform"
                      >
                        Tugatish
                        <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                      </button>
                    ) : (
                      <button
                        onClick={goNext}
                        className="inline-flex h-9 px-4 items-center gap-1.5 rounded-full bg-foreground text-background text-xs font-medium hover:scale-[1.02] transition-transform"
                      >
                        Keyingi
                        <ChevronLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={2.4} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right: Daftar / Doska pane */}
        {notesOpen && activeVideo && (
          <aside className="hidden xl:flex flex-col w-[clamp(320px,30vw,480px)] shrink-0 border-l border-border/40">
            <BookDrawingPane
              storageKey={`original-video:${activeVideo.id}`}
              defaultMode="notebook"
              onClose={() => setNotesOpen(false)}
              className="h-full"
              lockBoard={lockBoard}
              maxChars={6000}
              onFirstUse={async () => {
                if (!userId) return true;
                const { data: canCreate } = await supabase.rpc("check_usage_limit", {
                  target_user_id: userId,
                  limit_type: "notes_created",
                });
                if (!canCreate) return false;
                await supabase.rpc("increment_usage", {
                  target_user_id: userId,
                  limit_type: "notes_created",
                });
                return true;
              }}
            />
          </aside>
        )}
      </div>
      <CompletionCertificate
        open={certOpen}
        onClose={() => setCertOpen(false)}
        courseName={original.title}
        userName={profile?.full_name ?? user?.email?.split("@")[0] ?? "O'quvchi"}
      />
    </div>
  );
}
