// ExperimentsPage — the user-facing "Eksperimentlar" hub. For now it
// surfaces the AI Stories collection (admin-curated, free for everyone).
// Future experiments (Bus Mode, Pronunciation Coach, etc.) will mount as
// additional tabs here without a sidebar reshuffle.

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Clock, Sparkles, FlaskConical, ArrowRight } from "lucide-react";

import { SidebarLayout } from "@/components/SidebarLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAiStories, type AiStory } from "@/hooks/useAiStories";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

type ExamFilter = "all" | "sat" | "ielts" | "general";

const FILTERS: { key: ExamFilter; label: string }[] = [
  { key: "all", label: "Hammasi" },
  { key: "sat", label: "SAT" },
  { key: "ielts", label: "IELTS" },
  { key: "general", label: "Umumiy" },
];

export default function ExperimentsPage() {
  useSEO({
    title: "Eksperimentlar — AI Hikoyalar | EduPath",
    description:
      "SAT va IELTS so'zlarini AI yaratgan qiziqarli hikoyalar orqali o'rganing. So'zlar tagiga chiziq, hover'da ta'rif, talaffuz va tarjima.",
  });

  const [filter, setFilter] = useState<ExamFilter>("all");
  const { data: stories, isLoading } = useAiStories({ examType: filter });

  const total = stories?.length ?? 0;

  return (
    <SidebarLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Hero */}
        <div className="mb-10 sm:mb-14">
          <div className="flex items-center gap-2 mb-3">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FlaskConical className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Eksperimentlar
            </span>
            <Badge
              variant="secondary"
              className="rounded-full text-[10px] font-semibold tracking-wider uppercase"
            >
              Beta
            </Badge>
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.04em] leading-[1.05]">
            AI{" "}
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              Hikoyalar
            </span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-muted-foreground max-w-2xl">
            SAT va IELTS so'zlari ichidagi qiziqarli qisqa hikoyalar. So'zlarning
            tagida chiziq bor — ustiga sichqoncha olib boring va darhol
            ta'rifini, talaffuzini va tarjimasini ko'ring.
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex items-center gap-2 overflow-x-auto sm:flex-wrap pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 h-9 text-sm font-medium",
                "border transition-all duration-200",
                filter === f.key
                  ? "bg-foreground text-background border-foreground shadow-sm"
                  : "bg-card/60 border-border/60 text-foreground/70 hover:text-foreground hover:border-foreground/30",
              )}
            >
              {f.label}
            </button>
          ))}
          {!isLoading && (
            <span className="ml-auto text-xs text-muted-foreground hidden sm:inline">
              {total} ta hikoya
            </span>
          )}
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-3xl" />
            ))}
          </div>
        ) : total === 0 ? (
          <EmptyState />
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            <AnimatePresence mode="popLayout">
              {stories!.map((story, i) => (
                <StoryCard key={story.id} story={story} index={i} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </SidebarLayout>
  );
}

function StoryCard({ story, index }: { story: AiStory; index: number }) {
  const minutes = Math.max(1, Math.round(story.reading_time_seconds / 60));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index * 0.06, 0.4),
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <Link
        to={`/learning/experiments/story/${story.id}`}
        className="group block"
      >
        <Card
          className={cn(
            "overflow-hidden h-full rounded-3xl border-border/60",
            "bg-card/60 backdrop-blur-xl shadow-sm",
            "transition-all duration-300 ease-out",
            "hover:shadow-xl hover:-translate-y-1 hover:border-primary/30",
          )}
        >
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            {story.cover_image_url ? (
              <img
                src={story.cover_image_url}
                alt={story.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/20 via-violet-500/15 to-pink-500/15 flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-foreground/30" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <Badge className="rounded-full text-[10px] font-semibold tracking-wider uppercase bg-background/90 text-foreground border-0 backdrop-blur">
                {story.exam_type === "sat"
                  ? "SAT"
                  : story.exam_type === "ielts"
                  ? "IELTS"
                  : "Umumiy"}
              </Badge>
              <Badge
                variant="outline"
                className="rounded-full text-[10px] font-medium tracking-wider uppercase bg-background/80 border-0 backdrop-blur"
              >
                {story.difficulty}
              </Badge>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <h3 className="text-base sm:text-lg font-semibold tracking-tight line-clamp-2 leading-snug group-hover:text-primary transition-colors">
              {story.title}
            </h3>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {minutes} daqiqa
              </span>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                {(story.glosses ?? []).length} so'z
              </span>
              <span className="ml-auto inline-flex items-center gap-1 text-foreground/70 group-hover:text-primary transition-colors">
                O'qish
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}

function EmptyState() {
  return (
    <Card className="rounded-3xl border-dashed border-border/60 bg-card/40 p-10 sm:p-16 text-center">
      <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
        <BookOpen className="h-5 w-5" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight mb-2">
        Hozircha hikoyalar yo'q
      </h2>
      <p className="text-sm text-muted-foreground max-w-md mx-auto">
        Adminlar tez orada yangi hikoyalar yaratadi. Tekshirib turing!
      </p>
    </Card>
  );
}
