// HomePage — `/home` ("Uy")
// ─────────────────────────────────────────────────────────────────────────────
// Personal command center for the student. Sits above "Kashf etish" in the
// sidebar and brings together the four highest-leverage things they need
// every time they open the app:
//
//   1. A goal-university hero  → pick 1–3 target schools; we pull a real
//      campus photo from the existing `university-images` edge function so
//      the page feels personal and motivating.
//   2. Quick stats             → SAT, AI quota, todo progress at a glance.
//   3. Productivity widget     → today's todos + habit streak (compact view
//      of the existing /learning/productivity page so users don't have to
//      navigate away just to check off a task).
//   4. Quick links             → tiles to the four most-visited learning hubs.
//
// Design: matches the Bauhaus-Brutalist + Grok-dark identity used elsewhere —
// soft tinted tiles, generous spacing, thin borders, no decorative motion
// beyond a single fade-in.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";

import { useUniversities, type University } from "@/hooks/useUniversities";
import { useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo, type Recurrence } from "@/hooks/useTodos";
import { useHabits, useHabitLogs, useToggleHabitLog, useCreateHabit } from "@/hooks/useHabits";
import { useProductivityLimits } from "@/hooks/useProductivityLimits";
import { supabase } from "@/integrations/supabase/client";
import { CountdownCard } from "@/components/home/CountdownCard";
import { cn } from "@/lib/utils";
import {
  Target, Plus, X, Flame, Sparkles, ArrowUpRight, Loader2,
  Check, Search, MapPin, ListTodo, CheckCircle2, TrendingUp,
  Repeat, Crown, Trash2, Calendar as CalendarIcon,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { format, isToday, startOfWeek, addDays, parseISO } from "date-fns";
import { toast } from "sonner";

const MAX_GOALS = 3;

// ─── Goal University Hero ────────────────────────────────────────────────────
// Renders up to 3 picked universities as a single hero (1 large + up to 2
// small) with a Wikipedia-sourced campus image. Falls back to a clean
// gradient + initial when an image isn't available.
function GoalHero({
  goals,
  onPick,
  onRemove,
}: {
  goals: University[];
  onPick: () => void;
  onRemove: (id: string) => void;
}) {
  // images keyed by university id
  const [images, setImages] = useState<Record<string, string | null>>({});

  useEffect(() => {
    let cancelled = false;
    goals.forEach(async (u) => {
      if (images[u.id] !== undefined) return;
      try {
        const { data } = await supabase.functions.invoke("university-images", {
          body: { topicName: u.name, topicType: "university" },
        });
        if (!cancelled) {
          setImages((prev) => ({ ...prev, [u.id]: data?.images?.[0] ?? null }));
        }
      } catch {
        if (!cancelled) setImages((prev) => ({ ...prev, [u.id]: null }));
      }
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals.map((g) => g.id).join(",")]);

  if (goals.length === 0) {
    return (
      <button
        type="button"
        onClick={onPick}
        className={cn(
          "group relative w-full h-56 sm:h-64 rounded-3xl overflow-hidden",
          "border-2 border-dashed border-border/60 hover:border-foreground/40",
          "bg-gradient-to-br from-secondary/40 via-card to-secondary/30",
          "flex flex-col items-center justify-center gap-3 transition-colors"
        )}
      >
        <div className="w-14 h-14 rounded-2xl bg-foreground/5 group-hover:bg-foreground/10 flex items-center justify-center transition-colors">
          <Target className="w-6 h-6 text-foreground/70" strokeWidth={2} />
        </div>
        <div className="text-center px-6">
          <div className="text-base font-semibold tracking-tight text-foreground">
            Maqsadli universitetingizni tanlang
          </div>
          <div className="text-xs text-muted-foreground mt-1 max-w-sm">
            1–{MAX_GOALS} ta orzudagi universitetni qadang — biz ularning rasmlarini va minimal SAT/IELTS ballarini ko'rsatamiz.
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 mt-1 text-xs font-medium text-foreground">
          <Plus className="w-3.5 h-3.5" /> Universitet qo'shish
        </div>
      </button>
    );
  }

  // Render 1 hero + up to 2 sidekicks
  const [primary, ...rest] = goals;
  const Tile = ({ u, large }: { u: University; large: boolean }) => {
    const img = images[u.id];
    return (
      <div
        className={cn(
          "group relative overflow-hidden rounded-3xl bg-secondary/50 border border-border/60",
          large ? "h-56 sm:h-64" : "h-[7.25rem] sm:h-[7.75rem]"
        )}
      >
        {img ? (
          <img
            src={img}
            alt={`${u.name} kampus`}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-violet-500/10 to-rose-500/15 flex items-center justify-center">
            <span className="text-4xl font-bold tracking-tight text-foreground/60">
              {u.name.charAt(0)}
            </span>
          </div>
        )}
        {/* dark scrim for legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        {/* remove button */}
        <button
          type="button"
          onClick={() => onRemove(u.id)}
          aria-label="Olib tashlash"
          className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur text-white flex items-center justify-center transition-colors"
        >
          <X className="w-3.5 h-3.5" strokeWidth={2.4} />
        </button>
        {/* meta */}
        <div className={cn("absolute inset-x-0 bottom-0 p-3", large && "p-5")}>
          <div className={cn("font-bold tracking-tight text-white drop-shadow", large ? "text-xl sm:text-2xl" : "text-sm")}>
            {u.name}
          </div>
          {large && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/85">
              {u.country && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {u.country}
                </span>
              )}
              {u.ranking && <span>#{u.ranking} reyting</span>}
              {u.sat_min && <span>SAT {u.sat_min}+</span>}
              {u.ielts_min && <span>IELTS {u.ielts_min}+</span>}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className={cn(rest.length > 0 ? "sm:col-span-2" : "sm:col-span-3")}>
        <Tile u={primary} large />
      </div>
      {rest.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-1 gap-3 sm:col-span-1">
          {rest.map((u) => (
            <Tile key={u.id} u={u} large={false} />
          ))}
          {goals.length < MAX_GOALS && (
            <button
              type="button"
              onClick={onPick}
              className="h-[7.25rem] sm:h-[7.75rem] rounded-3xl border-2 border-dashed border-border/60 hover:border-foreground/40 hover:bg-secondary/30 flex flex-col items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4 text-foreground/70" />
              <span className="text-[11px] font-medium text-muted-foreground">Yana qo'shish</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── University picker dialog ────────────────────────────────────────────────
function UniversityPickerDialog({
  open,
  onOpenChange,
  selectedIds,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selectedIds: string[];
  onConfirm: (ids: string[]) => void;
}) {
  const { data: universities, isLoading } = useUniversities();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>(selectedIds);
  useEffect(() => { setPicked(selectedIds); }, [selectedIds, open]);

  const filtered = useMemo(() => {
    const list = universities ?? [];
    if (!q.trim()) return list.slice(0, 60);
    const needle = q.toLowerCase();
    return list.filter(
      (u) => u.name.toLowerCase().includes(needle) || u.country?.toLowerCase().includes(needle),
    ).slice(0, 60);
  }, [universities, q]);

  const toggle = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_GOALS) {
        toast.error(`Eng ko'pi bilan ${MAX_GOALS} ta universitet tanlash mumkin.`);
        return prev;
      }
      return [...prev, id];
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-3 border-b border-border/60">
          <DialogTitle className="tracking-tight">Maqsadli universitetlar</DialogTitle>
          <p className="text-xs text-muted-foreground mt-1">
            {picked.length} / {MAX_GOALS} tanlandi — uy sahifangizda hero rasmi sifatida ko'rinadi
          </p>
        </DialogHeader>
        <div className="px-4 py-3 border-b border-border/60">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Universitet yoki davlat bo'yicha qidirish…"
              className="pl-9 h-10"
            />
          </div>
        </div>
        <div className="max-h-[55vh] overflow-y-auto scrollbar-thin">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              Hech narsa topilmadi
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {filtered.map((u) => {
                const isPicked = picked.includes(u.id);
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => toggle(u.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-secondary/50 transition-colors",
                        isPicked && "bg-secondary/40"
                      )}
                    >
                      <div className={cn(
                        "shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold",
                        isPicked
                          ? "bg-foreground text-background"
                          : "bg-secondary text-muted-foreground"
                      )}>
                        {isPicked ? <Check className="w-4 h-4" strokeWidth={2.6} /> : u.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium tracking-tight truncate">{u.name}</div>
                        <div className="text-[11px] text-muted-foreground tracking-tight">
                          {[u.country, u.ranking ? `#${u.ranking}` : null, u.sat_min ? `SAT ${u.sat_min}+` : null].filter(Boolean).join(" · ")}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="px-5 py-3 border-t border-border/60 flex items-center justify-between bg-card">
          <span className="text-xs text-muted-foreground">{picked.length} tanlandi</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Bekor qilish</Button>
            <Button size="sm" onClick={() => { onConfirm(picked); onOpenChange(false); }}>
              Saqlash
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


// ─── Productivity panel — redesigned ─────────────────────────────────────────
// Premium 2-column layout. Left: hero "today" focus card with circular progress
// ring + completion stats. Right: split between today's open todos and a 7-day
// habit grid. Quick-add inline. Empty states are encouraging, not apologetic.
function ProductivityPanel() {
  const { data: todos = [] } = useTodos();
  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const { data: habits = [] } = useHabits();
  const { data: logs = [] } = useHabitLogs();
  const toggleLog = useToggleHabitLog();

  const [newTodo, setNewTodo] = useState("");

  // Today's todos only
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todayTodos = todos.filter((t) => {
    if (!t.due_date) return true; // no date → counts as today
    return t.due_date.startsWith(todayStr);
  });
  const completed = todayTodos.filter((t) => t.is_completed).length;
  const total = todayTodos.length;
  const open = todayTodos.filter((t) => !t.is_completed).slice(0, 5);
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Habits — week
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayLabels = ["D", "S", "Ch", "P", "J", "Sh", "Y"];

  // Streak: longest consecutive days in last 30 with at least one habit done
  const streak = useMemo(() => {
    if (habits.length === 0) return 0;
    let s = 0;
    for (let i = 0; i < 30; i++) {
      const d = format(addDays(new Date(), -i), "yyyy-MM-dd");
      const any = logs.some((l) => l.completed_at === d);
      if (any) s++;
      else if (i > 0) break;
    }
    return s;
  }, [habits, logs]);

  const handleAdd = () => {
    if (!newTodo.trim()) return;
    createTodo.mutate({ title: newTodo.trim(), priority: "medium" });
    setNewTodo("");
  };

  // Circular progress geometry
  const ringSize = 92;
  const ringStroke = 8;
  const ringRadius = (ringSize - ringStroke) / 2;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - pct / 100);

  return (
    <section
      aria-label="Mahsuldorlik"
      className="rounded-3xl bg-card border border-border/60 overflow-hidden"
    >
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border/50">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Bugungi fokus
          </div>
          <h2 className="text-lg font-bold tracking-tight mt-0.5">Mahsuldorlik</h2>
        </div>
        <Link
          to="/learning/productivity"
          className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 group"
        >
          To'liq panel
          <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr]">
        {/* ── Hero stats column ───────────────────────────── */}
        <div className="relative p-5 sm:p-6 lg:border-r border-b lg:border-b-0 border-border/50 bg-gradient-to-br from-secondary/40 via-card to-card">
          <div className="flex lg:flex-col items-center lg:items-start gap-5">
            {/* Progress ring */}
            <div className="relative shrink-0" style={{ width: ringSize, height: ringSize }}>
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringRadius}
                  fill="none"
                  className="stroke-muted/40"
                  strokeWidth={ringStroke}
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringRadius}
                  fill="none"
                  className="stroke-foreground transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]"
                  strokeWidth={ringStroke}
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black tabular-nums tracking-tight leading-none">
                  {pct}<span className="text-base text-muted-foreground">%</span>
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mt-0.5">
                  bajarildi
                </span>
              </div>
            </div>

            {/* Mini stats */}
            <div className="flex-1 lg:w-full grid grid-cols-2 lg:grid-cols-1 gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-foreground/5 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-foreground/80" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold tabular-nums leading-none">{completed}/{total}</div>
                  <div className="text-[10px] text-muted-foreground tracking-tight mt-0.5">vazifalar</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <Flame className="w-4 h-4 text-amber-500" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold tabular-nums leading-none">{streak} kun</div>
                  <div className="text-[10px] text-muted-foreground tracking-tight mt-0.5">odat seriyasi</div>
                </div>
              </div>
            </div>
          </div>

          {/* Encouragement line */}
          <p className="mt-5 text-[11px] leading-relaxed text-muted-foreground tracking-tight hidden lg:block">
            {pct === 100 && total > 0
              ? "Ajoyib — bugungi maqsadlar yopildi 🎯"
              : total === 0
                ? "Birinchi vazifani qo'shib, bugunni rejalashtiring."
                : `Yana ${total - completed} ta vazifa qoldi. Davom et!`}
          </p>
        </div>

        {/* ── Right column: tasks + habits ─────────────────── */}
        <div className="flex flex-col">
          {/* Quick add */}
          <div className="p-4 sm:p-5 border-b border-border/50">
            <div className="flex items-center gap-2 mb-2">
              <ListTodo className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Vazifalar
              </span>
            </div>
            <div className="flex gap-2">
              <Input
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                placeholder="Bugun nima qilmoqchisiz?"
                className="h-10 rounded-xl bg-secondary/50 border-border/50 focus-visible:ring-1"
              />
              <Button
                onClick={handleAdd}
                size="sm"
                disabled={!newTodo.trim()}
                className="h-10 rounded-xl px-3.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {/* Todo list */}
            <ul className="mt-3 space-y-0.5 min-h-[6rem]">
              {open.length === 0 ? (
                <li className="flex flex-col items-center justify-center py-6 text-center">
                  <Sparkles className="w-5 h-5 text-foreground/30 mb-1.5" />
                  <span className="text-xs text-muted-foreground tracking-tight">
                    {total > 0 ? "Hammasi bajarildi 🎉" : "Hozircha vazifalar yo'q"}
                  </span>
                </li>
              ) : open.map((t) => (
                <li
                  key={t.id}
                  className="group flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-secondary/40 transition-colors"
                >
                  <Checkbox
                    checked={false}
                    onCheckedChange={() => updateTodo.mutate({ id: t.id, is_completed: true })}
                    className="rounded-md shrink-0"
                  />
                  <span className="flex-1 text-sm text-foreground tracking-tight truncate">
                    {t.title}
                  </span>
                  {t.priority === "high" && (
                    <span className="shrink-0 text-[9px] font-bold uppercase tracking-[0.1em] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500">
                      Muhim
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Habits */}
          <div className="p-4 sm:p-5 bg-secondary/15 flex-1">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Odatlar
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground tabular-nums">
                {format(weekStart, "d MMM")} – {format(addDays(weekStart, 6), "d MMM")}
              </span>
            </div>

            {habits.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-5 text-center">
                <Flame className="w-5 h-5 text-foreground/30 mb-1.5" />
                <span className="text-xs text-muted-foreground tracking-tight">
                  Odatlar hali qo'shilmagan
                </span>
                <Link
                  to="/learning/productivity"
                  className="text-[11px] font-medium text-foreground hover:underline mt-1.5"
                >
                  Birinchi odatni qo'shish →
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Day labels */}
                <div className="flex items-center gap-2">
                  <div className="flex-1" />
                  <div className="flex gap-1 shrink-0">
                    {dayLabels.map((d, i) => (
                      <div
                        key={i}
                        className={cn(
                          "w-6 text-center text-[9px] font-semibold tracking-wider",
                          isToday(days[i]) ? "text-foreground" : "text-muted-foreground/60",
                        )}
                      >
                        {d}
                      </div>
                    ))}
                  </div>
                </div>

                {habits.slice(0, 3).map((h) => (
                  <div key={h.id} className="flex items-center gap-2">
                    <span className="text-xs text-foreground tracking-tight truncate flex-1 min-w-0">
                      {h.name}
                    </span>
                    <div className="flex gap-1 shrink-0">
                      {days.map((d) => {
                        const dStr = format(d, "yyyy-MM-dd");
                        const isDone = logs.some(
                          (l) => l.habit_id === h.id && l.completed_at === dStr,
                        );
                        const today = isToday(d);
                        return (
                          <button
                            key={dStr}
                            type="button"
                            onClick={() => today && toggleLog.mutate({ habitId: h.id, date: d })}
                            disabled={!today}
                            title={format(d, "EEE d MMM")}
                            className={cn(
                              "w-6 h-6 rounded-md border transition-all",
                              isDone
                                ? "bg-amber-500 border-amber-500 shadow-[0_0_0_2px_hsl(var(--background)),0_0_0_3px_hsl(var(--amber-500))]"
                                : today
                                  ? "border-foreground/40 hover:bg-secondary hover:scale-110 cursor-pointer"
                                  : "border-border/60 bg-transparent",
                            )}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
                {habits.length > 3 && (
                  <Link
                    to="/learning/productivity"
                    className="block text-[11px] text-muted-foreground hover:text-foreground mt-2 text-center"
                  >
                    + yana {habits.length - 3} ta odat
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function HomePage() {
  useSEO({
    title: "Uy – shaxsiy boshqaruv paneli",
    description: "Maqsadli universitetlar, mahsuldorlik va o'rganish progressini bir joyda boshqaring.",
    keywords: "uy, dashboard, productivity, goal university, edupath",
  });
  const { user } = useAuth();
  const { profile, updateProfile } = useProfile();
  const { data: allUniversities = [] } = useUniversities();
  const navigate = useNavigate();

  const [pickerOpen, setPickerOpen] = useState(false);

  const goalIds: string[] = (profile as any)?.goal_university_ids ?? [];
  const goals = useMemo(() => {
    const map = new Map(allUniversities.map((u) => [u.id, u]));
    return goalIds.map((id) => map.get(id)).filter(Boolean) as University[];
  }, [allUniversities, goalIds]);

  const saveGoals = (ids: string[]) => {
    updateProfile.mutate(
      { goal_university_ids: ids } as any,
      {
        onSuccess: () => toast.success("Maqsadlaringiz saqlandi"),
        onError: () => toast.error("Saqlashda xatolik. Qayta urinib ko'ring."),
      }
    );
  };

  const removeGoal = (id: string) => saveGoals(goalIds.filter((x) => x !== id));

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Hayrli tong";
    if (h < 17) return "Hayrli kun";
    return "Hayrli kech";
  })();
  const firstName = profile?.full_name?.split(" ")[0] ?? user?.email?.split("@")[0] ?? "";

  return (
    <SidebarLayout>
      <div className="min-h-[calc(100dvh-3.5rem)] bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-fade-in">

          {/* Greeting */}
          <header className="mb-6">
            <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] text-foreground leading-tight">
              {greeting}{firstName ? `, ${firstName}` : ""} 👋
            </h1>
            <p className="text-sm text-muted-foreground mt-1 tracking-tight">
              Bugun maqsadingiz tomon yana bir qadam tashlaymiz.
            </p>
          </header>

          {/* Goal hero */}
          <section className="mb-6">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Maqsadli universitet{goals.length > 1 ? "lar" : ""}
              </div>
              {goals.length > 0 && (
                <button
                  onClick={() => setPickerOpen(true)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                >
                  Tahrirlash <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
            <GoalHero
              goals={goals}
              onPick={() => setPickerOpen(true)}
              onRemove={removeGoal}
            />
          </section>

          {/* Countdown to next deadline */}
          <section className="mb-6">
            <CountdownCard />
          </section>

          {/* Productivity */}
          <div>
            <ProductivityPanel />
            {!profile?.onboarding_completed && (
              <button
                onClick={() => navigate("/profile")}
                className="mt-5 w-full text-left rounded-2xl border border-dashed border-border/60 bg-secondary/30 hover:bg-secondary/50 p-4 transition-colors"
              >
                <div className="text-sm font-semibold tracking-tight">Profilingizni to'ldiring</div>
                <div className="text-[11px] text-muted-foreground mt-1">Maqsadlaringiz va ma'lumotlaringizni qo'shing — uy sahifangiz yanada shaxsiyroq bo'ladi.</div>
              </button>
            )}
          </div>
        </div>
      </div>

      <UniversityPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        selectedIds={goalIds}
        onConfirm={saveGoals}
      />
    </SidebarLayout>
  );
}
