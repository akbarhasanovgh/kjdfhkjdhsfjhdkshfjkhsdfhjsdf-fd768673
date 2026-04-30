// HomeStatsSummary — compact stats strip embedded in /home.
// 4 KPIs + tiny 12-week heatmap + "Batafsil" CTA → /stats. Zero new queries:
// reuses the same `useStats` hook the full /stats page uses, so React Query
// dedupes the round-trip across both surfaces.

import { Link } from "react-router-dom";
import { ArrowUpRight, Flame, Target, AlertCircle, BookMarked } from "lucide-react";
import { useStats } from "@/hooks/useStats";
import { ActivityHeatmap } from "@/components/stats/ActivityHeatmap";
import { cn } from "@/lib/utils";

function KPI({
  icon: Icon, label, value, hint, tone,
}: {
  icon: typeof Flame;
  label: string;
  value: string;
  hint?: string;
  tone: "amber" | "primary" | "rose" | "violet";
}) {
  const toneCls = {
    amber:   "bg-amber-500/10  text-amber-600  dark:text-amber-400",
    primary: "bg-primary/10    text-primary",
    rose:    "bg-rose-500/10   text-rose-600   dark:text-rose-400",
    violet:  "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  }[tone];
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className={cn("shrink-0 w-9 h-9 rounded-2xl flex items-center justify-center", toneCls)}>
        <Icon className="w-4 h-4" strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground truncate">{label}</div>
        <div className="text-lg font-semibold tracking-tight leading-none mt-0.5 truncate">
          {value}
        </div>
        {hint && <div className="text-[10px] text-muted-foreground mt-0.5 truncate">{hint}</div>}
      </div>
    </div>
  );
}

export function HomeStatsSummary() {
  const { stats, isLoading } = useStats();

  const empty = !isLoading && stats.totalQuestions === 0 && stats.vocabReviewed === 0;

  return (
    <Link
      to="/stats"
      className={cn(
        "group block rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60",
        "hover:border-foreground/20 hover:shadow-lg transition-all p-5 sm:p-6"
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Statistika
          </div>
          <div className="text-base sm:text-lg font-semibold tracking-tight mt-0.5">
            {empty
              ? "Birinchi savolingizdan boshlang"
              : "Sizning o'sishingiz"}
          </div>
        </div>
        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground group-hover:text-foreground transition-colors shrink-0">
          Batafsil <ArrowUpRight className="w-3 h-3" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <KPI
          icon={Target}
          tone="primary"
          label="Savollar"
          value={String(stats.totalQuestions)}
          hint={`Bugun: ${stats.questionsToday}`}
        />
        <KPI
          icon={Flame}
          tone="amber"
          label="Streak"
          value={`${stats.currentStreak} kun`}
          hint={stats.longestStreak ? `eng uzun: ${stats.longestStreak}` : "boshlash vaqti"}
        />
        <KPI
          icon={AlertCircle}
          tone="rose"
          label="Xatolar"
          value={String(stats.neverCorrected.length)}
          hint={stats.neverCorrected.length ? "tahlil qiling" : "toza"}
        />
        <KPI
          icon={BookMarked}
          tone="violet"
          label="So'zlar"
          value={String(stats.vocabReviewed)}
          hint={stats.vocabReviewed ? `${Math.round(stats.vocabAccuracy * 100)}% to'g'ri` : "—"}
        />
      </div>

      {/* Mini heatmap (last ~12 weeks) — gives instant "am I consistent?" signal */}
      <div className="overflow-x-auto -mx-1 px-1 scrollbar-thin">
        <ActivityHeatmap daily={stats.daily} weeks={13} cellSize={10} showMonths={false} />
      </div>
    </Link>
  );
}
