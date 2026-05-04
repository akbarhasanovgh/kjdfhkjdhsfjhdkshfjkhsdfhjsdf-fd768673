// StoriesPage — dedicated "Hikoyalar" hub. AI-generated short stories that
// teach SAT/IELTS vocabulary in context. Apple/OnePrep visual language:
// glassmorphic cards, pill chips, soft springs, single ambient wash.

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen,
  Clock,
  Sparkles,
  Search,
  ArrowRight,
  Headphones,
  Flame,
} from "lucide-react";

import { SidebarLayout } from "@/components/SidebarLayout";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useAiStories, type AiStory } from "@/hooks/useAiStories";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

type ExamFilter = "all" | "sat" | "ielts" | "general";

const EXAM_TABS: { value: ExamFilter; label: string }[] = [
  { value: "all", label: "Hammasi" },
  { value: "sat", label: "SAT" },
  { value: "ielts", label: "IELTS" },
  { value: "general", label: "Umumiy" },
];

const DIFFICULTY_LABEL: Record<AiStory["difficulty"], string> = {
  easy: "Oson",
  medium: "O'rtacha",
  hard: "Qiyin",
};

const DIFFICULTY_TONE: Record<AiStory["difficulty"], string> = {
  easy: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  hard: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

export default function StoriesPage() {
  const [exam, setExam] = useState<ExamFilter>("all");
  const [query, setQuery] = useState("");

  useSEO({
    title: "Hikoyalar — So'zlarni kontekstda o'rganish | EduPath",
    description:
      "AI yordamida yaratilgan qisqa hikoyalar orqali SAT va IELTS so'zlarini tabiiy kontekstda o'rganing.",
  });

  const { data: stories, isLoading } = useAiStories({ examType: exam });

  const filtered = useMemo(() => {
    if (!stories) return [];
    const q = query.trim().toLowerCase();
    if (!q) return stories;
    return stories.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.vibe?.toLowerCase().includes(q),
    );
  }, [stories, query]);

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <SidebarLayout>
      {/* Ambient wash — single subtle radial. Apple restraint. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 opacity-60"
        style={{
          background:
            "radial-gradient(60% 40% at 50% 0%, hsl(var(--primary) / 0.08), transparent 70%)",
        }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 sm:mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            AI hikoyalar
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.04em] mb-2">
            Hikoyalar
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl">
            So'zlarni quruq ro'yxatdan emas — qiziqarli hikoyalar kontekstida o'rganing.
            Har bir so'zni bosib, ma'nosini va misolni ko'ring.
          </p>
        </motion.header>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col sm:flex-row gap-3 mb-6 sm:mb-8"
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Hikoya nomi yoki mavzusi..."
              className="pl-11 h-11 rounded-full bg-card/60 backdrop-blur-xl border-border/60"
            />
          </div>
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 overflow-x-auto">
            {EXAM_TABS.map((tab) => {
              const active = exam === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setExam(tab.value)}
                  className={cn(
                    "px-4 h-9 rounded-full text-sm font-medium whitespace-nowrap",
                    "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    active
                      ? "bg-foreground text-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Loading */}
        {isLoading && (
          <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/5] rounded-3xl" />
            ))}
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-1">Hikoyalar topilmadi</h3>
            <p className="text-muted-foreground text-sm">
              Boshqa filtr yoki qidiruvni sinab ko'ring.
            </p>
          </div>
        )}

        {/* Featured (first story, big) */}
        {!isLoading && featured && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8"
          >
            <FeaturedStoryCard story={featured} />
          </motion.div>
        )}

        {/* Grid */}
        {!isLoading && rest.length > 0 && (
          <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((story, idx) => (
              <motion.div
                key={story.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.05 + idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <StoryCard story={story} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}

/* ----------------------------- Cards ----------------------------- */

function StoryCard({ story }: { story: AiStory }) {
  const minutes = Math.max(1, Math.round(story.reading_time_seconds / 60));

  return (
    <Link
      to={`/learning/vocabulary/story/${story.id}`}
      className={cn(
        "group block h-full overflow-hidden rounded-3xl",
        "bg-card/60 backdrop-blur-xl border border-border/60",
        "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "hover:-translate-y-1 hover:shadow-[0_20px_60px_-20px_hsl(var(--foreground)/0.18)]",
        "hover:border-border",
      )}
    >
      {/* Cover */}
      <div className="relative aspect-[16/10] overflow-hidden bg-muted/40">
        {story.cover_image_url ? (
          <img
            src={story.cover_image_url}
            alt={story.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/15 via-violet-500/10 to-transparent">
            <BookOpen className="w-10 h-10 text-primary/60" />
          </div>
        )}
        {/* Top badges */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-background/90 backdrop-blur-md text-foreground">
            {story.exam_type}
          </span>
          <span
            className={cn(
              "px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md",
              DIFFICULTY_TONE[story.difficulty],
            )}
          >
            {DIFFICULTY_LABEL[story.difficulty]}
          </span>
        </div>
        {/* Audio indicator */}
        {story.audio_url && (
          <div
            className="absolute top-3 right-3 h-8 w-8 rounded-full bg-foreground/85 backdrop-blur-md text-background flex items-center justify-center shadow-md"
            title="Audio versiyasi mavjud"
          >
            <Headphones className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-5">
        <h3 className="font-semibold text-[17px] tracking-tight leading-snug line-clamp-2 mb-2 group-hover:text-primary transition-colors">
          {story.title}
        </h3>
        {story.vibe && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {story.vibe}
          </p>
        )}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {minutes} daq
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            {story.word_count} so'z
          </span>
        </div>
      </div>
    </Link>
  );
}

function FeaturedStoryCard({ story }: { story: AiStory }) {
  const minutes = Math.max(1, Math.round(story.reading_time_seconds / 60));

  return (
    <Link
      to={`/learning/vocabulary/story/${story.id}`}
      className={cn(
        "group relative block overflow-hidden rounded-[28px]",
        "bg-card/60 backdrop-blur-xl border border-border/60",
        "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "hover:-translate-y-1 hover:shadow-[0_30px_80px_-20px_hsl(var(--foreground)/0.22)]",
      )}
    >
      <div className="grid md:grid-cols-2">
        {/* Cover */}
        <div className="relative aspect-[16/10] md:aspect-auto md:min-h-[320px] overflow-hidden bg-muted/40">
          {story.cover_image_url ? (
            <img
              src={story.cover_image_url}
              alt={story.title}
              loading="eager"
              className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 via-violet-500/15 to-transparent">
              <BookOpen className="w-14 h-14 text-primary/60" />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold uppercase tracking-wider w-fit mb-4">
            <Flame className="w-3.5 h-3.5" />
            Tavsiya etiladi
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-tight mb-3">
            {story.title}
          </h2>
          {story.vibe && (
            <p className="text-muted-foreground mb-6 line-clamp-3">
              {story.vibe}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 mb-6">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-foreground text-background">
              {story.exam_type}
            </span>
            <span
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-semibold",
                DIFFICULTY_TONE[story.difficulty],
              )}
            >
              {DIFFICULTY_LABEL[story.difficulty]}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">
              <Clock className="w-3 h-3" />
              {minutes} daq
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">
              <Sparkles className="w-3 h-3" />
              {story.word_count} so'z
            </span>
            {story.audio_url && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                <Headphones className="w-3 h-3" />
                Audio
              </span>
            )}
          </div>
          <Button
            className="rounded-full h-11 px-6 w-fit group/btn"
            size="lg"
          >
            O'qishni boshlash
            <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover/btn:translate-x-0.5" />
          </Button>
        </div>
      </div>
    </Link>
  );
}
