// /stats — full learning analytics dashboard.
// ─────────────────────────────────────────────────────────────────────────────
// Designed in the OnePrep / Apple register: glassmorphic cards, generous
// whitespace, no decorative chrome. Three jobs in priority order:
//   1. Show the user how consistent they've been (heatmap + streak)
//   2. Show where they're strong / weak (per-domain accuracy bars)
//   3. Get them into the Error Log so they fix mistakes (filters + retry CTA)
// All data comes from `useStats` (one hook, three SELECTs, 5-min stale).
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { useAuth } from "@/lib/auth";
import { useStats } from "@/hooks/useStats";
import { ActivityHeatmap } from "@/components/stats/ActivityHeatmap";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Flame, Target, AlertCircle, BookMarked, TrendingUp, Calendar,
  CheckCircle2, XCircle, ArrowUpRight, Sparkles, BarChart3, Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

/* ────────────────────────────────────────────────────────────────────────── */
/* KPI tile                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */
function StatTile({
  icon: Icon, label, value, hint, tone = "primary",
}: {
  icon: typeof Flame;
  label: string;
  value: string;
  hint?: string;
  tone?: "primary" | "amber" | "rose" | "violet" | "emerald";
}) {
  const toneCls = {
    primary: "bg-primary/10    text-primary",
    amber:   "bg-amber-500/10  text-amber-600   dark:text-amber-400",
    rose:    "bg-rose-500/10   text-rose-600    dark:text-rose-400",
    violet:  "bg-violet-500/10 text-violet-600  dark:text-violet-400",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  }[tone];
  return (
    <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </div>
        <div className={cn("w-8 h-8 rounded-2xl flex items-center justify-center", toneCls)}>
          <Icon className="w-4 h-4" strokeWidth={2.2} />
        </div>
      </div>
      <div className="text-3xl font-semibold tracking-tight">{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Domain accuracy bar                                                        */
/* ────────────────────────────────────────────────────────────────────────── */
function DomainBar({ domain, total, correct, accuracy }: { domain: string; total: number; correct: number; accuracy: number }) {
  const pct = Math.round(accuracy * 100);
  const tone =
    accuracy >= 0.8 ? "bg-emerald-500" :
    accuracy >= 0.6 ? "bg-primary" :
    accuracy >= 0.4 ? "bg-amber-500" :
                      "bg-rose-500";
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium tracking-tight truncate pr-2">{domain}</span>
        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
          {correct}/{total} · <span className="font-semibold text-foreground">{pct}%</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-foreground/[0.06] dark:bg-foreground/10 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", tone)}
          style={{ width: `${Math.max(pct, 3)}%` }}
        />
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Page                                                                       */
/* ────────────────────────────────────────────────────────────────────────── */
type ErrorFilter = "never_corrected" | "all";
type DomainFilter = string;     // "all" or a specific domain
type TimeFilter = "7d" | "30d" | "all";

export default function StatsPage() {
  useSEO({
    title: "Statistika – o'rganish progressi",
    description: "SAT savollari, xatolar tahlili va kunlik faollik xaritasi.",
  });
  const { user } = useAuth();
  const { stats, isLoading } = useStats();

  const [errFilter, setErrFilter] = useState<ErrorFilter>("never_corrected");
  const [domainFilter, setDomainFilter] = useState<DomainFilter>("all");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  /* Filtered error list */
  const filteredErrors = useMemo(() => {
    const base = errFilter === "never_corrected" ? stats.neverCorrected : stats.wrongQuestions;
    const cutoff = (() => {
      if (timeFilter === "all") return 0;
      const d = new Date();
      d.setDate(d.getDate() - (timeFilter === "7d" ? 7 : 30));
      return d.getTime();
    })();
    return base.filter((e) => {
      if (domainFilter !== "all" && (e.domain || "Boshqa") !== domainFilter) return false;
      if (cutoff && new Date(e.updated_at).getTime() < cutoff) return false;
      return true;
    });
  }, [errFilter, domainFilter, timeFilter, stats.neverCorrected, stats.wrongQuestions]);

  if (!user) {
    return (
      <SidebarLayout>
        <div className="min-h-[calc(100dvh-3.5rem)] flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">Statistikani ko'rish uchun kiring</h1>
            <p className="text-sm text-muted-foreground mb-5">
              Tizimga kiring va birinchi savolingizdan boshlang — har bir urinish bu yerda saqlanadi.
            </p>
            <Link to="/auth">
              <Button className="rounded-full px-6 h-11">Kirish</Button>
            </Link>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  const accuracyPct = Math.round(stats.accuracy * 100);

  return (
    <SidebarLayout>
      <div className="min-h-[calc(100dvh-3.5rem)] bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-fade-in">

          {/* Header */}
          <header className="mb-8">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Sizning progressingiz
            </div>
            <h1 className="text-[34px] sm:text-[44px] font-bold tracking-[-0.03em] leading-tight mt-1">
              Statistika
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-2 max-w-2xl">
              Har bir urinish, har bir to'g'ri javob va har bir xato — hammasi shu yerda. Zaif sohalaringizni toping va ustida ishlang.
            </p>
          </header>

          {/* KPI grid */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
            <StatTile
              icon={Target} tone="primary"
              label="Savollar yechildi"
              value={String(stats.totalQuestions)}
              hint={`Bugun: ${stats.questionsToday}`}
            />
            <StatTile
              icon={TrendingUp} tone="emerald"
              label="Aniqlik"
              value={`${accuracyPct}%`}
              hint={stats.totalQuestions ? `${Math.round(stats.accuracy * stats.totalQuestions)} ta to'g'ri` : "boshlang"}
            />
            <StatTile
              icon={Flame} tone="amber"
              label="Streak"
              value={`${stats.currentStreak}`}
              hint={`Eng uzun: ${stats.longestStreak} kun`}
            />
            <StatTile
              icon={AlertCircle} tone="rose"
              label="Tuzatilmagan xatolar"
              value={String(stats.neverCorrected.length)}
              hint={stats.markedCount ? `${stats.markedCount} ta belgilangan` : "—"}
            />
          </section>

          {/* Activity heatmap */}
          <section className="mb-8 rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-5 sm:p-6">
            <div className="flex items-start justify-between mb-5">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Faollik
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <div className="text-3xl font-semibold tracking-tight">{stats.totalActiveDays}</div>
                  <div className="text-sm text-muted-foreground">faol kun (so'nggi yil)</div>
                </div>
              </div>
              <Calendar className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="overflow-x-auto -mx-1 px-1 scrollbar-thin">
              <ActivityHeatmap daily={stats.daily} weeks={53} cellSize={11} />
            </div>
          </section>

          {/* Two-column: Domain bars + Vocabulary/Mocks */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-8">
            {/* SAT domain breakdown */}
            <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-5">
                <BarChart3 className="w-4 h-4 text-primary" />
                <div className="text-sm font-semibold tracking-tight">Domen bo'yicha aniqlik</div>
              </div>
              {stats.domains.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4">
                  Hali SAT savollarini yechmagansiz.{" "}
                  <Link to="/prepare/sat" className="text-foreground font-medium hover:underline">
                    Boshlash →
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {stats.domains.slice(0, 8).map((d) => <DomainBar key={d.domain} {...d} />)}
                </div>
              )}
            </div>

            {/* Vocabulary + Mocks */}
            <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-5">
                <BookMarked className="w-4 h-4 text-violet-500" />
                <div className="text-sm font-semibold tracking-tight">Lug'at va imtihonlar</div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="rounded-2xl bg-violet-500/5 border border-violet-500/15 p-4">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Saqlangan so'zlar
                  </div>
                  <div className="text-2xl font-semibold tracking-tight mt-1">{stats.vocabSaved}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {stats.vocabSavedToday ? `Bugun: +${stats.vocabSavedToday}` : `${stats.vocabLearned} o'rganilgan`}
                  </div>
                </div>
                <div className="rounded-2xl bg-primary/5 border border-primary/15 p-4">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Flashcard takrorlash
                  </div>
                  <div className="text-2xl font-semibold tracking-tight mt-1">{stats.vocabReviewed}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {stats.vocabReviewed ? `${Math.round(stats.vocabAccuracy * 100)}% to'g'ri` : "boshlash uchun bosing"}
                  </div>
                </div>
                <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/15 p-4 col-span-2">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Mock testlar
                  </div>
                  <div className="text-2xl font-semibold tracking-tight mt-1">{stats.mockCount}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {stats.mockCount ? "Tugatilgan" : "hali yo'q"}
                  </div>
                </div>
              </div>

              {stats.recentMocks.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground mb-1">
                    So'nggi natijalar
                  </div>
                  {stats.recentMocks.map((m) => (
                    <div key={m.id} className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-secondary/40 transition-colors">
                      <div className="min-w-0">
                        <div className="text-sm font-medium tracking-tight truncate">
                          {m.test_type.toUpperCase()}{m.section ? ` · ${m.section}` : ""}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {format(new Date(m.created_at), "d MMM, HH:mm")}
                        </div>
                      </div>
                      <div className="text-sm font-semibold tabular-nums shrink-0">
                        {m.score}/{m.max_score}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Link
                  to="/learning/mock-tests"
                  className="block text-center rounded-2xl border border-dashed border-border/60 hover:border-foreground/30 hover:bg-secondary/30 py-4 text-xs text-muted-foreground transition-colors"
                >
                  Mock test boshlash
                </Link>
              )}
            </div>
          </section>

          {/* Error Log */}
          <section className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-base sm:text-lg font-semibold tracking-tight">Xatoliklar jurnali</div>
                  <div className="text-xs text-muted-foreground">
                    {filteredErrors.length} ta savol — har birini tahlil qilib qayta yeching
                  </div>
                </div>
              </div>
              {filteredErrors.length > 0 && (
                <Link to="/prepare/sat">
                  <Button className="rounded-full bg-foreground text-background hover:bg-foreground/90 h-10 px-5 gap-2 text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" /> Mashq qilish
                  </Button>
                </Link>
              )}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2 mb-5">
              <Select value={errFilter} onValueChange={(v) => setErrFilter(v as ErrorFilter)}>
                <SelectTrigger className="rounded-full h-9 w-auto px-4 text-xs font-medium border-border/60 bg-secondary/30">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="never_corrected">Tuzatilmagan</SelectItem>
                  <SelectItem value="all">Hammasi</SelectItem>
                </SelectContent>
              </Select>

              <Select value={domainFilter} onValueChange={setDomainFilter}>
                <SelectTrigger className="rounded-full h-9 w-auto px-4 text-xs font-medium border-border/60 bg-secondary/30">
                  <SelectValue placeholder="Domen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Barcha domenlar</SelectItem>
                  {stats.domains.map((d) => (
                    <SelectItem key={d.domain} value={d.domain}>{d.domain}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={timeFilter} onValueChange={(v) => setTimeFilter(v as TimeFilter)}>
                <SelectTrigger className="rounded-full h-9 w-auto px-4 text-xs font-medium border-border/60 bg-secondary/30">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Butun vaqt</SelectItem>
                  <SelectItem value="30d">So'nggi 30 kun</SelectItem>
                  <SelectItem value="7d">So'nggi 7 kun</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Error list */}
            {isLoading ? (
              <div className="text-center py-10 text-sm text-muted-foreground">Yuklanmoqda…</div>
            ) : filteredErrors.length === 0 ? (
              <div className="text-center py-10">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="text-sm font-semibold tracking-tight">
                  {stats.neverCorrected.length === 0 && stats.wrongQuestions.length === 0
                    ? "Hali xatoliklar yo'q"
                    : "Bu filtr bo'yicha xato yo'q"}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {stats.totalQuestions === 0 ? "SAT savollarini yechishni boshlang" : "Boshqa filtrni sinab ko'ring"}
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {filteredErrors.slice(0, 50).map((e) => (
                  <li
                    key={e.id}
                    className="flex items-start gap-3 rounded-2xl border border-border/50 hover:border-border bg-background/40 p-4 transition-colors"
                  >
                    <div className="shrink-0 w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mt-0.5">
                      <XCircle className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                          {e.exam_type.replace(/_/g, " ")}
                        </span>
                        {e.domain && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-foreground/70 font-medium">
                            {e.domain}
                          </span>
                        )}
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium">
                          {e.attempts_count} ta noto'g'ri urinish
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        Savol ID: <span className="font-mono">{e.question_id.slice(0, 24)}{e.question_id.length > 24 ? "…" : ""}</span>
                        {" · "}
                        {format(new Date(e.updated_at), "d MMM, HH:mm")}
                      </div>
                    </div>
                    <Link
                      to="/prepare/sat"
                      className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-foreground/70 hover:text-foreground"
                    >
                      Mashq <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  </li>
                ))}
                {filteredErrors.length > 50 && (
                  <li className="text-center text-xs text-muted-foreground pt-2">
                    Yana {filteredErrors.length - 50} ta xato — filtrni toraytiring
                  </li>
                )}
              </ul>
            )}
          </section>

          {/* Footer */}
          <div className="mt-8 text-center text-[11px] text-muted-foreground">
            Ma'lumotlar har 5 daqiqada yangilanadi · So'nggi 365 kun
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
