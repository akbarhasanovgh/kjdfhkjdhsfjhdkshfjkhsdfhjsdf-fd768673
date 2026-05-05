import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ChevronLeft,
  PlayCircle,
  Clock,
  Check,
  NotebookPen,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Maximize2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

interface Video {
  id: string;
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

const NOTE_MAX_WORDS = 1000;
const NOTE_MAX_CHARS = 6000;

export function CourseFocusMode({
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
  const [activeId, setActiveId] = useState<string>(
    initialVideoId || videos[0]?.id || ""
  );
  const [topicsOpen, setTopicsOpen] = useState(true);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [noteValue, setNoteValue] = useState("");
  const [noteSavedAt, setNoteSavedAt] = useState<number | null>(null);
  const [noteSyncing, setNoteSyncing] = useState(false);
  const hydratedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const active = videos.find((v) => v.id === activeId) || videos[0];
  const itemId = active ? `course-video:${active.id}` : "";
  const storageKey = active ? `course-notes:${active.id}` : "";

  // Lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Hydrate completed list from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`course-completed:${course.id}`);
      if (raw) setCompleted(new Set(JSON.parse(raw)));
    } catch {}
  }, [course.id]);

  // Persist completed
  useEffect(() => {
    try {
      localStorage.setItem(
        `course-completed:${course.id}`,
        JSON.stringify(Array.from(completed))
      );
    } catch {}
  }, [completed, course.id]);

  // ESC to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // Hydrate note for active video
  useEffect(() => {
    if (!active) return;
    hydratedRef.current = false;
    let cancelled = false;
    const local = (() => {
      try {
        return localStorage.getItem(storageKey) ?? "";
      } catch {
        return "";
      }
    })();
    setNoteValue(local);
    setNoteSavedAt(null);

    if (user) {
      supabase
        .from("video_notes")
        .select("content")
        .eq("user_id", user.id)
        .eq("item_id", itemId)
        .maybeSingle()
        .then(({ data }) => {
          if (cancelled) return;
          if (data?.content && data.content !== local) {
            setNoteValue(data.content);
            try {
              localStorage.setItem(storageKey, data.content);
            } catch {}
          }
          hydratedRef.current = true;
        });
    } else {
      hydratedRef.current = true;
    }
    return () => {
      cancelled = true;
    };
  }, [itemId, storageKey, user, active]);

  // Debounced save
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => {
      try {
        if (noteValue) localStorage.setItem(storageKey, noteValue);
        else localStorage.removeItem(storageKey);
      } catch {}

      if (!user || !hydratedRef.current) {
        setNoteSavedAt(Date.now());
        return;
      }
      setNoteSyncing(true);
      supabase
        .from("video_notes")
        .upsert(
          {
            user_id: user.id,
            item_id: itemId,
            content: noteValue.slice(0, NOTE_MAX_CHARS),
          },
          { onConflict: "user_id,item_id" }
        )
        .then(({ error }) => {
          setNoteSyncing(false);
          if (!error) setNoteSavedAt(Date.now());
        });
    }, 800);
    return () => clearTimeout(t);
  }, [noteValue, storageKey, itemId, user, active]);

  const handleNoteChange = (next: string) => {
    const words = next.trim() ? next.trim().split(/\s+/) : [];
    let v = next.slice(0, NOTE_MAX_CHARS);
    if (words.length > NOTE_MAX_WORDS) {
      v = words.slice(0, NOTE_MAX_WORDS).join(" ");
    }
    setNoteValue(v);
  };

  const wordCount = noteValue.trim() ? noteValue.trim().split(/\s+/).length : 0;

  const progress = videos.length
    ? Math.round((completed.size / videos.length) * 100)
    : 0;

  const toggleComplete = (id: string) => {
    setCompleted((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const goNext = () => {
    if (!active) return;
    const idx = videos.findIndex((v) => v.id === active.id);
    const next = videos[idx + 1];
    if (next) setActiveId(next.id);
  };

  const node = (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[100] bg-background"
    >
      {/* Top bar */}
      <div className="absolute top-0 inset-x-0 h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between border-b border-border/40 bg-background/85 backdrop-blur-xl z-10">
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
              {course.category}
            </p>
            <h2 className="text-sm sm:text-base font-semibold tracking-tight text-foreground truncate leading-tight">
              {course.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 h-9 rounded-full bg-secondary/50 border border-border/40">
            <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={2.4} />
            <span className="text-xs font-semibold tabular-nums text-foreground">
              {progress}%
            </span>
            <span className="text-[11px] text-muted-foreground">
              · {completed.size}/{videos.length}
            </span>
          </div>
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
      <div className="absolute inset-0 pt-14 sm:pt-16 flex">
        {/* Left: Topics */}
        <AnimatePresence initial={false}>
          {topicsOpen && (
            <motion.aside
              initial={{ x: -320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -320, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="hidden sm:flex flex-col w-[clamp(240px,28vw,320px)] shrink-0 border-r border-border/40 bg-card/40 backdrop-blur-xl"
            >
              <div className="px-5 py-4 border-b border-border/40">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-sm font-semibold tracking-tight">Mavzular</h3>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {completed.size}/{videos.length}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-secondary/60 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-violet-500"
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {videos.length - completed.size > 0
                    ? `${videos.length - completed.size} ta mavzu qoldi`
                    : "Hammasi tugatildi 🎉"}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto py-2">
                {videos.map((v, i) => {
                  const isActive = active?.id === v.id;
                  const isDone = completed.has(v.id);
                  return (
                    <button
                      key={v.id}
                      onClick={() => setActiveId(v.id)}
                      className={cn(
                        "w-full text-left px-4 py-3 flex items-start gap-3 transition-colors group",
                        isActive
                          ? "bg-primary/8"
                          : "hover:bg-secondary/50"
                      )}
                    >
                      <span
                        className={cn(
                          "w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums transition-all",
                          isDone
                            ? "bg-emerald-500 text-white"
                            : isActive
                            ? "bg-foreground text-background scale-105"
                            : "bg-secondary text-muted-foreground"
                        )}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "text-[13px] font-medium leading-snug line-clamp-2 tracking-tight",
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
                          <p className="text-[10.5px] text-muted-foreground inline-flex items-center gap-1 mt-1 font-medium">
                            <Clock className="h-2.5 w-2.5" strokeWidth={2.4} />
                            {v.duration}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Center: Video */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-6">
            <motion.div
              key={active?.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="aspect-video rounded-3xl overflow-hidden bg-foreground shadow-[0_24px_70px_-24px_hsl(var(--foreground)/0.35)] border border-border/40"
            >
              {active ? (
                <iframe
                  key={active.id}
                  src={`https://www.youtube.com/embed/${active.youtube_video_id}?rel=0&modestbranding=1`}
                  title={active.title}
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

            {active && (
              <motion.div
                key={`meta-${active.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.05 }}
                className="space-y-4"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground leading-snug">
                      {active.title}
                    </h1>
                    {active.duration && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground mt-2">
                        <Clock className="h-3 w-3" strokeWidth={2.4} />
                        {active.duration}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleComplete(active.id)}
                      className={cn(
                        "inline-flex h-9 px-4 items-center gap-1.5 rounded-full text-xs font-medium transition-all",
                        completed.has(active.id)
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30"
                          : "bg-secondary/70 text-foreground hover:bg-secondary border border-border/40"
                      )}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                      {completed.has(active.id) ? "Tugatildi" : "Tugatdim"}
                    </button>
                    {videos.findIndex((v) => v.id === active.id) <
                      videos.length - 1 && (
                      <button
                        onClick={() => {
                          if (!completed.has(active.id))
                            toggleComplete(active.id);
                          goNext();
                        }}
                        className="inline-flex h-9 px-4 items-center gap-1.5 rounded-full bg-foreground text-background text-xs font-medium hover:scale-[1.02] transition-transform"
                      >
                        Keyingi
                        <ChevronLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={2.4} />
                      </button>
                    )}
                  </div>
                </div>

                {active.description && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {active.description}
                  </p>
                )}
              </motion.div>
            )}
          </div>
        </main>

        {/* Right: Notes */}
        <aside className="hidden xl:flex flex-col w-[clamp(280px,24vw,360px)] shrink-0 border-l border-border/40 bg-card/40 backdrop-blur-xl">
          <div className="px-5 py-4 border-b border-border/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <NotebookPen className="h-4 w-4 text-primary" strokeWidth={2.2} />
                <h3 className="text-sm font-semibold tracking-tight">
                  Daftarcha
                </h3>
              </div>
              <div className="flex items-center gap-1.5 text-[11px]">
                {noteSyncing ? (
                  <span className="text-muted-foreground">Saqlanmoqda…</span>
                ) : noteSavedAt ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" strokeWidth={2.6} /> Saqlandi
                  </span>
                ) : null}
              </div>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
              {wordCount}/{NOTE_MAX_WORDS} so'z
            </p>
          </div>
          <textarea
            value={noteValue}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder={
              active
                ? `"${active.title}" — asosiy g'oyalar, savollar, misollar...`
                : "Eslatmalaringiz..."
            }
            className="flex-1 w-full p-5 bg-transparent text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none resize-none"
          />
          <div className="px-5 py-3 border-t border-border/40 text-[11px] text-muted-foreground">
            {user
              ? "Hisobingizga sinxronlanadi"
              : "Tizimga kiring — barcha qurilmalarga sinxronlanadi"}
          </div>
        </aside>
      </div>
    </motion.div>
  );

  return createPortal(<AnimatePresence>{node}</AnimatePresence>, document.body);
}
