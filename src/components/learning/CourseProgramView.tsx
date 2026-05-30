import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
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
import { BookDrawingPane } from "@/components/learning/BookDrawingPane";
import { useAuth } from "@/lib/auth";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import { CompletionCertificate } from "@/components/learning/CompletionCertificate";

interface Video {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
}

interface Course {
  id: string;
  title: string;
  category: string;
  instructor: string | null;
}

/**
 * Full-program viewer for regular courses — mirrors the OriginalViewPage
 * interface (top bar, left playlist, player + Tugatdim/Keyingi, right
 * Daftar/Doska pane). Uses a flat playlist (no units).
 */
export function CourseProgramView({
  course,
  videos,
  initialVideoId,
  onClose,
}: {
  course: Course;
  videos: Video[];
  initialVideoId?: string | null;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const { isPremium, isAdmin } = useSubscription();
  const { profile } = useProfile();
  const lockBoard = !isPremium && !isAdmin;

  const [activeVideoId, setActiveVideoId] = useState<string | null>(
    initialVideoId ?? videos[0]?.id ?? null
  );
  const [topicsOpen, setTopicsOpen] = useState(true);
  const [notesOpen, setNotesOpen] = useState(true);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [certOpen, setCertOpen] = useState(false);
  const cloudHydratedRef = useRef<{ completed: boolean; lastVideo: boolean }>({
    completed: false,
    lastVideo: false,
  });

  // Hydrate last active video
  useEffect(() => {
    if (initialVideoId || !course.id || !videos.length) return;
    let cancelled = false;
    (async () => {
      let restored: string | null = null;
      try {
        const last = localStorage.getItem(`course-last-video:${course.id}`);
        if (last && videos.some((v) => v.id === last)) restored = last;
      } catch {}
      if (userId) {
        const { data } = await supabase
          .from("user_kv")
          .select("value")
          .eq("user_id", userId)
          .eq("key", `course-last-video:${course.id}`)
          .maybeSingle();
        const cloudId =
          (data?.value as { video_id?: string } | null)?.video_id ?? null;
        if (cloudId && videos.some((v) => v.id === cloudId)) restored = cloudId;
        cloudHydratedRef.current.lastVideo = true;
      } else {
        cloudHydratedRef.current.lastVideo = true;
      }
      if (cancelled) return;
      if (restored) setActiveVideoId(restored);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id, videos, userId]);

  // Persist last active video
  useEffect(() => {
    if (!course.id || !activeVideoId) return;
    try {
      localStorage.setItem(`course-last-video:${course.id}`, activeVideoId);
    } catch {}
    if (!userId || !cloudHydratedRef.current.lastVideo) return;
    const handle = setTimeout(() => {
      supabase
        .from("user_kv")
        .upsert(
          {
            user_id: userId,
            key: `course-last-video:${course.id}`,
            value: { video_id: activeVideoId } as any,
          },
          { onConflict: "user_id,key" }
        )
        .then(() => {});
    }, 1500);
    return () => clearTimeout(handle);
  }, [activeVideoId, course.id, userId]);

  // Hydrate completed set
  useEffect(() => {
    if (!course.id) return;
    try {
      const raw = localStorage.getItem(`course-completed:${course.id}`);
      if (raw) setCompleted(new Set(JSON.parse(raw)));
    } catch {}
    if (!userId || !videos.length) {
      cloudHydratedRef.current.completed = true;
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("learning_progress")
        .select("video_id, is_completed")
        .eq("user_id", userId)
        .in(
          "video_id",
          videos.map((v) => v.id)
        );
      if (cancelled) return;
      if (data) {
        setCompleted(
          new Set(
            data.filter((r) => r.is_completed).map((r) => r.video_id as string)
          )
        );
      }
      cloudHydratedRef.current.completed = true;
    })();
    return () => {
      cancelled = true;
    };
  }, [course.id, userId, videos]);

  // Persist completed → localStorage
  useEffect(() => {
    if (!course.id) return;
    try {
      localStorage.setItem(
        `course-completed:${course.id}`,
        JSON.stringify(Array.from(completed))
      );
    } catch {}
  }, [completed, course.id]);

  const activeVideo = videos.find((v) => v.id === activeVideoId) ?? null;
  const totalVideos = videos.length;
  const progress = totalVideos
    ? Math.round((completed.size / totalVideos) * 100)
    : 0;

  const toggleComplete = (vid: string) => {
    const video = videos.find((v) => v.id === vid);
    if (!video) return;
    // Derive next state from CURRENT state (avoid StrictMode double-invoke
    // side-effect bug where a flag set inside the updater becomes inverted).
    const nowDone = !completed.has(vid);
    setCompleted((prev) => {
      const n = new Set(prev);
      if (nowDone) n.add(vid);
      else n.delete(vid);
      return n;
    });
    if (userId) {
      supabase
        .from("learning_progress")
        .upsert(
          {
            user_id: userId,
            course_id: video.course_id,
            video_id: vid,
            is_completed: nowDone,
            last_watched_at: new Date().toISOString(),
          },
          { onConflict: "user_id,video_id" }
        )
        .then(({ error }) => {
          if (error) console.error("[course] save progress failed", error);
        });
    }
  };

  const activeIdx = activeVideoId
    ? videos.findIndex((v) => v.id === activeVideoId)
    : -1;
  const isLastVideo = activeIdx >= 0 && activeIdx === videos.length - 1;
  const allDone = videos.length > 0 && videos.every((v) => completed.has(v.id));


  const goNext = () => {
    if (!activeVideoId) return;
    if (isLastVideo) {
      if (allDone) setCertOpen(true);
      return;
    }
    if (activeIdx >= 0 && activeIdx < videos.length - 1) {
      setActiveVideoId(videos[activeIdx + 1].id);
    }
  };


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
              Kurs · {course.category}
            </p>
            <h2 className="text-sm sm:text-base font-semibold tracking-tight text-foreground truncate leading-tight">
              {course.title}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 h-9 rounded-full bg-secondary/50 border border-border/40">
            <span className="text-xs font-semibold tabular-nums text-foreground">
              {progress}%
            </span>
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
            onClick={onClose}
            className="inline-flex h-9 px-3 sm:px-4 items-center gap-1.5 rounded-full bg-foreground text-background text-xs font-medium hover:scale-[1.02] active:scale-[0.98] transition-transform"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span className="hidden sm:inline">Yopish</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar — flat playlist */}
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
                <h3 className="text-sm font-semibold tracking-tight">
                  Dastur tarkibi
                </h3>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {totalVideos} ta dars · {completed.size} tugatildi
                </p>
              </div>

              <div className="flex-1 overflow-y-auto py-2">
                {videos.map((v, vi) => {
                  const isActive = v.id === activeVideoId;
                  const isDone = completed.has(v.id);
                  return (
                    <button
                      key={v.id}
                      onClick={() => setActiveVideoId(v.id)}
                      className={cn(
                        "w-full text-left px-4 py-2.5 flex items-start gap-2.5 transition-colors border-b border-border/20 last:border-0",
                        isActive ? "bg-primary/8" : "hover:bg-secondary/40"
                      )}
                    >
                      <span
                        className={cn(
                          "w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[10px] font-semibold tabular-nums mt-0.5",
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
                {videos.length === 0 && (
                  <p className="px-5 py-6 text-xs text-muted-foreground text-center">
                    Bu kursda hali darslar yo'q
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
                          if (!allDone) return;
                          setCertOpen(true);
                        }}
                        disabled={!allDone}
                        title={!allDone ? "Avval barcha darslarni tugating" : "Tugatish"}
                        className={cn(
                          "inline-flex h-9 px-4 items-center gap-1.5 rounded-full text-xs font-medium transition-transform",
                          allDone
                            ? "bg-primary text-primary-foreground hover:scale-[1.02]"
                            : "bg-secondary text-muted-foreground cursor-not-allowed opacity-60"
                        )}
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
              storageKey={`course-video:${activeVideo.id}`}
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
        courseName={course.title}
        userName={profile?.full_name ?? user?.email?.split("@")[0] ?? "O'quvchi"}
      />
    </div>
  );
}
