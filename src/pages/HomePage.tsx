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

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { useSEO } from "@/hooks/useSEO";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";

import { useUniversities, type University } from "@/hooks/useUniversities";
import { useUniversityImage } from "@/hooks/useUniversityImage";
import { useQueryClient } from "@tanstack/react-query";
import { useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo, type Recurrence } from "@/hooks/useTodos";
import { useHabits, useHabitLogs, useToggleHabitLog, useCreateHabit } from "@/hooks/useHabits";
import { useProductivityLimits } from "@/hooks/useProductivityLimits";
import { supabase } from "@/integrations/supabase/client";
import { CountdownCard } from "@/components/home/CountdownCard";

import { HomeStatsSummary } from "@/components/stats/HomeStatsSummary";
import { EntityLogo } from "@/components/explore/EntityLogo";
import { cn } from "@/lib/utils";
import {
  Target, Plus, X, Flame, Sparkles, ArrowUpRight, Loader2,
  Check, Search, MapPin, ListTodo, CheckCircle2, TrendingUp,
  Repeat, Crown, Trash2, Calendar as CalendarIcon, ChevronUp, ChevronDown,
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
import { format, isToday, startOfWeek, addDays } from "date-fns";
import { toast } from "sonner";

const MAX_GOALS = 3;

// ─── Goal University Hero ────────────────────────────────────────────────────
// Renders up to 3 picked universities as a single hero (1 large + up to 2
// small) with a Wikipedia-sourced campus image. Falls back to a clean
// gradient + initial when an image isn't available.
function GoalTile({
  u,
  large,
  onRemove,
}: {
  u: University;
  large: boolean;
  onRemove: (id: string) => void;
}) {
  // Cached at the React Query level → survives navigation and never refetches
  // for the lifetime of the session. Edge function is hit at most once per uni.
  const { data: img } = useUniversityImage(u.id, u.name);

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-3xl bg-secondary/50 border border-border/60",
        large ? "h-44 sm:h-64" : "h-24 sm:h-[7.75rem]"
      )}
    >
      {img ? (
        <img
          src={img}
          alt={`${u.name} kampus`}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-muted flex items-center justify-center">
          <span className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground/60">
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
      <div className={cn("absolute inset-x-0 bottom-0 p-3", large && "p-4 sm:p-5")}>
        <div className={cn("font-bold tracking-tight text-white drop-shadow line-clamp-2", large ? "text-lg sm:text-2xl leading-tight" : "text-[13px] leading-tight")}>
          {u.name}
        </div>
        {large && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-[12px] text-white/85">
            {u.country && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {u.country}
              </span>
            )}
            {u.ranking && <span>#{u.ranking}</span>}
            {u.sat_min && <span>SAT {u.sat_min}+</span>}
            {u.ielts_min && <span>IELTS {u.ielts_min}+</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function GoalHero({
  goals,
  onPick,
  onRemove,
}: {
  goals: University[];
  onPick: () => void;
  onRemove: (id: string) => void;
}) {
  if (goals.length === 0) {
    return (
      <button
        type="button"
        onClick={onPick}
        className={cn(
          "group relative w-full h-56 sm:h-64 rounded-3xl overflow-hidden",
          "border border-dashed border-border/60 hover:border-foreground/40",
          "bg-gradient-to-br from-secondary/40 via-card to-secondary/30",
          "flex flex-col items-center justify-center gap-3 transition-colors"
        )}
      >
        <div className="w-14 h-14 rounded-2xl bg-foreground/5 group-hover:bg-foreground/10 flex items-center justify-center transition-colors">
          <Target className="w-6 h-6 text-foreground/70" strokeWidth={2} />
        </div>
        <div className="text-center px-6">
          <div className="text-base font-semibold tracking-tight text-foreground">
            Maqsadingizdagi universitetni tanlang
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

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 gap-3">
      <div className={cn(
        rest.length > 0
          ? "sm:col-span-2 md:col-span-3 lg:col-span-2"
          : "sm:col-span-3 md:col-span-4 lg:col-span-3"
      )}>
        <GoalTile u={primary} large onRemove={onRemove} />
      </div>
      {rest.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-1 gap-3 sm:col-span-1 md:col-span-1 lg:col-span-1">
          {rest.map((u) => (
            <GoalTile key={u.id} u={u} large={false} onRemove={onRemove} />
          ))}
          {goals.length < MAX_GOALS && (
            <button
              type="button"
              onClick={onPick}
              className="h-24 sm:h-[7.75rem] rounded-3xl border border-dashed border-border/60 hover:border-foreground/40 hover:bg-secondary/30 flex flex-col items-center justify-center gap-1.5 transition-colors"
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
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>(selectedIds);
  useEffect(() => { setPicked(selectedIds); }, [selectedIds, open]);

  const filtered = useMemo(() => {
    const list = universities ?? [];
    if (!q.trim()) return list;
    const needle = q.toLowerCase();
    return list.filter(
      (u) => u.name.toLowerCase().includes(needle) || u.country?.toLowerCase().includes(needle),
    );
  }, [universities, q]);

  const toggle = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_GOALS) {
        toast.error(`Eng ko'pi bilan ${MAX_GOALS} ta universitet tanlash mumkin.`);
        return prev;
      }
      // Warm the image cache the moment the user picks — by the time the
      // dialog closes the hero image is already there, no flash.
      const uni = universities?.find((x) => x.id === id);
      if (uni) {
        queryClient.prefetchQuery({
          queryKey: ["university-image", id],
          staleTime: Infinity,
          queryFn: async (): Promise<string | null> => {
            const { data } = await supabase.functions.invoke("university-images", {
              body: { topicName: uni.name, topicType: "university" },
            });
            return data?.images?.[0] ?? null;
          },
        });
      }
      return [...prev, id];
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden rounded-3xl border border-border/60">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60">
          <DialogTitle className="tracking-tight text-lg font-semibold">Maqsadimdagi universitetlar</DialogTitle>
          <p className="text-xs text-muted-foreground mt-1">
            {picked.length} / {MAX_GOALS} tanlandi — uy sahifangizda hero rasmi sifatida ko'rinadi
          </p>
        </DialogHeader>
        <div className="px-4 py-3 border-b border-border/60">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Universitet yoki davlat bo'yicha qidirish…"
              className="pl-11 h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
            />
          </div>
        </div>
        <div className="max-h-[55vh] overflow-y-auto scrollbar-thin p-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              Hech narsa topilmadi
            </div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((u) => {
                const isPicked = picked.includes(u.id);
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => toggle(u.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-2xl transition-all",
                        isPicked
                          ? "bg-foreground/5 ring-1 ring-inset ring-foreground/15"
                          : "hover:bg-secondary/60"
                      )}
                    >
                      <div className="relative shrink-0">
                        <EntityLogo
                          logoUrl={u.logo_url}
                          name={u.name}
                          variant="university"
                          className="w-10 h-10"
                        />
                        {isPicked && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-foreground text-background flex items-center justify-center ring-2 ring-background">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </div>
                        )}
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
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => { onConfirm(picked); onOpenChange(false); }}
              className="h-9 px-5 rounded-full text-sm font-semibold bg-foreground text-background hover:bg-foreground/90 transition-colors"
            >
              Saqlash
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


// ─── Add Task dialog ─────────────────────────────────────────────────────────
// Full-featured add task: title, due date, priority, recurrence (none / daily /
// every other day / weekly). Recurring picks materialize a 14-occurrence series
// stored in DB so the user sees the full schedule and it persists across years.
function AddTaskDialog({
  open, onOpenChange, defaultDate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultDate?: string;
}) {
  const create = useCreateTodo();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate ?? format(new Date(), "yyyy-MM-dd"));
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [recurrence, setRecurrence] = useState<Recurrence>("none");

  useEffect(() => {
    if (open) {
      setTitle("");
      setDate(defaultDate ?? format(new Date(), "yyyy-MM-dd"));
      setPriority("medium");
      setRecurrence("none");
    }
  }, [open, defaultDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    create.mutate(
      { title: title.trim(), priority, due_date: date, recurrence, occurrences: 14 },
      { onSuccess: () => onOpenChange(false) }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border border-border/60">
        <DialogHeader>
          <DialogTitle className="tracking-tight text-lg font-semibold">Yangi vazifa</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="t-title" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Vazifa
            </Label>
            <Input
              id="t-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Misol: SAT Math 1-bo'limni o'rganish"
              maxLength={140}
              autoFocus
              required
              className="h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-date" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sana
              </Label>
              <Input
                id="t-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Muhimlik
              </Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as any)}>
                <SelectTrigger className="h-11 rounded-2xl border border-border/60 bg-secondary/30 hover:border-border"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="low">Past</SelectItem>
                  <SelectItem value="medium">O'rta</SelectItem>
                  <SelectItem value="high">Yuqori</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground inline-flex items-center gap-1.5">
              <Repeat className="w-3 h-3" /> Takrorlash
            </Label>
            <Select value={recurrence} onValueChange={(v) => setRecurrence(v as Recurrence)}>
              <SelectTrigger className="h-11 rounded-2xl border border-border/60 bg-secondary/30 hover:border-border"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="none">Bir martalik</SelectItem>
                <SelectItem value="daily">Har kuni</SelectItem>
                <SelectItem value="every_other_day">Kun ora</SelectItem>
                <SelectItem value="weekly">Har hafta</SelectItem>
              </SelectContent>
            </Select>
            {recurrence !== "none" && (
              <p className="text-[11px] text-muted-foreground tracking-tight pt-0.5">
                14 ta keyingi sanaga avtomatik qo'shiladi.
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-10 px-4 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={create.isPending || !title.trim()}
              className="h-10 px-5 rounded-full text-sm font-semibold bg-foreground text-background hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {create.isPending ? "Saqlanmoqda…" : "Qo'shish"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Add Habit dialog ────────────────────────────────────────────────────────
function AddHabitDialog({
  open, onOpenChange,
}: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const create = useCreateHabit();
  const [name, setName] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");

  useEffect(() => {
    if (open) { setName(""); setFrequency("daily"); }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    create.mutate(
      { name: name.trim(), frequency },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err: any) => {
          if (err?.message?.includes("limiti tugadi")) toast.error(err.message);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border border-border/60">
        <DialogHeader>
          <DialogTitle className="tracking-tight text-lg font-semibold">Yangi odat</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="h-name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Nomi
            </Label>
            <Input
              id="h-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misol: 30 daqiqa kitob o'qish"
              maxLength={80}
              autoFocus
              required
              className="h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Davriylik
            </Label>
            <Select value={frequency} onValueChange={(v) => setFrequency(v as any)}>
              <SelectTrigger className="h-11 rounded-2xl border border-border/60 bg-secondary/30 hover:border-border"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="daily">Har kuni</SelectItem>
                <SelectItem value="weekly">Har hafta</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-10 px-4 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={create.isPending || !name.trim()}
              className="h-10 px-5 rounded-full text-sm font-semibold bg-foreground text-background hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {create.isPending ? "Saqlanmoqda…" : "Qo'shish"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Productivity panel — Notion-inspired ───────────────────────────────────
// Calm, document-like surface. Generous whitespace, one quiet divider between
// regions, no nested boxes. Numbers speak louder than chrome.
function ProductivityPanel() {
  const { data: todos = [] } = useTodos();
  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();
  const { data: habits = [] } = useHabits();
  const { data: logs = [] } = useHabitLogs();
  const toggleLog = useToggleHabitLog();
  const limits = useProductivityLimits();

  const [quickAdd, setQuickAdd] = useState("");
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [habitDialogOpen, setHabitDialogOpen] = useState(false);

  // Today's todos
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todayTodos = todos.filter((t) => {
    if (t.due_date) return t.due_date === todayStr;
    return t.created_at.startsWith(todayStr);
  });
  const completed = todayTodos.filter((t) => t.is_completed).length;
  const total = todayTodos.length;
  const open = todayTodos.filter((t) => !t.is_completed).slice(0, 5);
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Week
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayLabels = ["D", "S", "Ch", "P", "J", "Sh", "Y"];

  // Streak
  const streak = useMemo(() => {
    if (habits.length === 0) return 0;
    let s = 0;
    for (let i = 0; i < 60; i++) {
      const d = format(addDays(new Date(), -i), "yyyy-MM-dd");
      const any = logs.some((l) => l.completed_at === d);
      if (any) s++;
      else if (i > 0) break;
    }
    return s;
  }, [habits, logs]);

  const handleQuickAdd = () => {
    if (!quickAdd.trim()) return;
    createTodo.mutate(
      { title: quickAdd.trim(), priority: "medium", due_date: todayStr, recurrence: "none" },
      { onSuccess: () => setQuickAdd("") }
    );
  };

  const tasksAtLimit = total >= limits.maxTasksPerDay;
  const habitsAtLimit = habits.length >= limits.maxHabits;

  // Today's date formatted nicely
  const todayLabel = format(new Date(), "EEEE, d MMMM");

  return (
    <>
      <section
        aria-label="Mahsuldorlik"
        className="rounded-2xl bg-card border border-border/60"
      >
        {/* ── Header — minimal, document-style ──────────────────────────── */}
        <header className="flex items-start justify-between px-4 sm:px-8 pt-5 sm:pt-7 pb-4 sm:pb-5">
          <div>
            <div className="text-[11px] font-medium text-muted-foreground/80 tracking-tight capitalize">
              {todayLabel}
            </div>
            <h2 className="text-[19px] sm:text-[26px] font-semibold tracking-[-0.02em] text-foreground mt-1 leading-none">
              Mahsuldorlik
            </h2>
          </div>

          <Link
            to="/learning/productivity"
            className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 group transition-colors mt-1.5"
          >
            Ochish
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </header>

        {/* ── Inline stats — bordered top, no boxes ─────────────────────── */}
        <div className="grid grid-cols-3 px-4 sm:px-8 py-4 sm:py-5 border-y border-border/50 bg-secondary/20">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">
              Bajarildi
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground leading-none">
                {pct}<span className="text-base text-muted-foreground/60 font-normal">%</span>
              </span>
            </div>
          </div>
          <div className="border-l border-border/50 pl-5">
            <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">
              Vazifalar
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground leading-none">
                {completed}
                <span className="text-base text-muted-foreground/60 font-normal">/{total || 0}</span>
              </span>
            </div>
          </div>
          <div className="border-l border-border/50 pl-5">
            <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/70">
              Seriya
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground leading-none inline-flex items-center gap-1.5">
                {streak}
                {streak > 0 && <Flame className="w-4 h-4 text-amber-500" strokeWidth={2.4} />}
              </span>
              <span className="text-[11px] text-muted-foreground/70">kun</span>
            </div>
          </div>
        </div>

        {/* ── Tasks block ─────────────────────────────────────────────── */}
        <div className="px-4 sm:px-8 pt-5 sm:pt-6 pb-4 sm:pb-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13px] font-semibold tracking-tight text-foreground">
              Bugungi vazifalar
            </h3>
            <button
              type="button"
              onClick={() => setTaskDialogOpen(true)}
              disabled={tasksAtLimit}
              className={cn(
                "text-[11px] font-medium inline-flex items-center gap-1 transition-colors",
                tasksAtLimit
                  ? "text-muted-foreground/40 cursor-not-allowed"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title={tasksAtLimit ? `Kunlik limit (${limits.maxTasksPerDay}) tugadi` : undefined}
            >
              <CalendarIcon className="w-3 h-3" /> Reja qilish
            </button>
          </div>

          {/* Quick-add — Notion inline, no chunky button */}
          <div className="group flex items-center gap-2 -mx-2 px-2 py-1.5 rounded-md hover:bg-secondary/40 transition-colors">
            <Plus className="w-4 h-4 text-muted-foreground/50 shrink-0" strokeWidth={2} />
            <input
              type="text"
              value={quickAdd}
              onChange={(e) => setQuickAdd(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleQuickAdd()}
              placeholder={tasksAtLimit ? "Kunlik limit tugadi" : "Yangi vazifa qo'shish"}
              disabled={tasksAtLimit}
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 outline-none border-0 disabled:opacity-50"
            />
            {quickAdd.trim() && (
              <button
                type="button"
                onClick={handleQuickAdd}
                className="text-[10px] font-semibold tracking-wider text-muted-foreground hover:text-foreground border border-border/60 rounded px-1.5 py-0.5"
              >
                ↵
              </button>
            )}
          </div>

          {tasksAtLimit && (
            <Link
              to="/pricing"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline"
            >
              <Crown className="w-3 h-3" /> Ko'proq vazifa uchun yangilang
            </Link>
          )}

          {/* List — Notion check-list */}
          <ul className="mt-1">
            {open.length === 0 ? (
              <li className="py-5 text-[12px] text-muted-foreground/60 tracking-tight">
                {total > 0 ? "Hammasi bajarildi" : "Hozircha bo'sh — yuqorida qo'shing"}
              </li>
            ) : open.map((t) => (
              <li
                key={t.id}
                className="group flex items-center gap-2.5 -mx-2 px-2 py-1.5 rounded-md hover:bg-secondary/40 transition-colors"
              >
                <Checkbox
                  checked={false}
                  onCheckedChange={() => updateTodo.mutate({ id: t.id, is_completed: true })}
                  className="rounded-[4px] shrink-0 h-4 w-4"
                />
                <span className="flex-1 text-sm text-foreground tracking-tight truncate">
                  {t.title}
                </span>
                {t.recurrence && t.recurrence !== "none" && (
                  <Repeat
                    className="w-3 h-3 text-muted-foreground/50 shrink-0"
                    aria-label="Takrorlanadi"
                  />
                )}
                {t.priority === "high" && (
                  <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-rose-500" aria-label="Muhim" />
                )}
                <button
                  type="button"
                  onClick={() => deleteTodo.mutate(t.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-muted-foreground/60 hover:text-rose-500 transition-all shrink-0"
                  aria-label="O'chirish"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* ── Habits block — separated by hairline ───────────────────── */}
        <div className="border-t border-border/50 px-4 sm:px-8 py-4 sm:py-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13px] font-semibold tracking-tight text-foreground">
              Odatlar
            </h3>
            <button
              type="button"
              onClick={() => setHabitDialogOpen(true)}
              disabled={habitsAtLimit}
              className={cn(
                "text-[11px] font-medium inline-flex items-center gap-1 transition-colors",
                habitsAtLimit
                  ? "text-muted-foreground/40 cursor-not-allowed"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title={habitsAtLimit ? `Limit (${limits.maxHabits}) tugadi` : undefined}
            >
              <Plus className="w-3 h-3" /> Qo'shish
            </button>
          </div>

          {habits.length === 0 ? (
            <button
              type="button"
              onClick={() => setHabitDialogOpen(true)}
              className="w-full text-left py-3 text-[12px] text-muted-foreground/70 hover:text-foreground tracking-tight transition-colors"
            >
              Birinchi odatingizni qo'shing —{" "}
              <span className="text-foreground font-medium">boshlash uchun bosing</span>
            </button>
          ) : (
            <div>
              {/* Day legend */}
              <div className="flex items-center gap-2 mb-1.5">
                <div className="flex-1" />
                <div className="flex gap-1 shrink-0">
                  {dayLabels.map((d, i) => (
                    <div
                      key={i}
                      className={cn(
                        "w-6 text-center text-[9px] font-medium tracking-wider",
                        isToday(days[i])
                          ? "text-foreground"
                          : "text-muted-foreground/50",
                      )}
                    >
                      {d}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-0.5">
                {habits.slice(0, 4).map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center gap-2 -mx-2 px-2 py-1.5 rounded-md hover:bg-secondary/40 transition-colors"
                  >
                    <span className="text-sm text-foreground tracking-tight truncate flex-1 min-w-0">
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
                              "w-6 h-6 rounded-[5px] transition-all",
                              isDone
                                ? "bg-foreground"
                                : today
                                  ? "border border-foreground/30 hover:border-foreground/60 hover:bg-secondary cursor-pointer"
                                  : "border border-border/50 bg-transparent",
                            )}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {habits.length > 4 && (
                <Link
                  to="/learning/productivity"
                  className="block mt-2 text-[11px] text-muted-foreground/70 hover:text-foreground transition-colors"
                >
                  + yana {habits.length - 4} ta odat
                </Link>
              )}
            </div>
          )}
        </div>
      </section>

      <AddTaskDialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen} />
      <AddHabitDialog open={habitDialogOpen} onOpenChange={setHabitDialogOpen} />
    </>
  );
}


// ─── SnapStage: Apple-style stacked card deck ────────────────────────────────
// One panel is "main" (full, sharp shadow); the next one peeks below it like a
// card waiting underneath. Clicking ↓ promotes the next panel to main; the
// previous one slides up and out. Mouse wheel / swipe also work.
function SnapStage({
  panels,
}: {
  panels: { key: string; label: string; content: React.ReactNode }[];
}) {
  const [active, setActive] = useState(0);
  const lastWheelRef = useRef(0);

  const goTo = (idx: number) => {
    const clamped = Math.max(0, Math.min(panels.length - 1, idx));
    setActive(clamped);
  };

  // Wheel + touch swipe navigation
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 20) return;
      const now = Date.now();
      if (now - lastWheelRef.current < 550) return;
      lastWheelRef.current = now;
      goTo(active + (e.deltaY > 0 ? 1 : -1));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); goTo(active + 1); }
      else if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); goTo(active - 1); }
    };
    const el = containerRef.current;
    el?.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      el?.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [active, panels.length]);

  // Touch swipe
  const touchStart = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touchStart.current = e.touches[0].clientY; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current == null) return;
    const dy = e.changedTouches[0].clientY - touchStart.current;
    if (Math.abs(dy) > 40) goTo(active + (dy < 0 ? 1 : -1));
    touchStart.current = null;
  };

  const containerRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="relative h-full" ref={containerRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {/* Card stack — each panel positioned by its delta from active */}
      <div className="relative h-full" style={{ perspective: "1400px" }}>
        {panels.map((p, i) => {
          const delta = i - active;
          // Layered transforms:
          //  delta <  0 → already-seen, slides up and out
          //  delta == 0 → main card, full size, sharp shadow
          //  delta == 1 → peeking next card (top edge visible below main)
          //  delta >  1 → further below, hidden behind the peek
          let transform = "";
          let opacity = 1;
          let zIndex = 100 - Math.abs(delta);
          let pointerEvents: "auto" | "none" = "auto";
          let shadow = "0 30px 60px -20px hsl(0 0% 0% / 0.55), 0 12px 24px -12px hsl(0 0% 0% / 0.4)";

          if (delta < 0) {
            transform = `translateY(-110%) scale(0.94)`;
            opacity = 0;
            pointerEvents = "none";
          } else if (delta === 0) {
            transform = `translateY(0) scale(1)`;
          } else if (delta === 1) {
            // Peek ~72px from the bottom of the stage
            transform = `translateY(calc(100% - 72px)) scale(0.95)`;
            opacity = 0.92;
            pointerEvents = "none";
            shadow = "0 -10px 30px -10px hsl(0 0% 0% / 0.35)";
          } else {
            transform = `translateY(calc(100% - 72px + ${(delta - 1) * 14}px)) scale(${0.95 - (delta - 1) * 0.02})`;
            opacity = 0;
            pointerEvents = "none";
          }

          return (
            <div
              key={p.key}
              className="absolute inset-0 will-change-transform"
              style={{
                transform,
                opacity,
                zIndex,
                pointerEvents,
                transition:
                  "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 450ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <div
                role={delta === 1 ? "button" : undefined}
                tabIndex={delta === 1 ? 0 : -1}
                onClick={delta === 1 ? () => goTo(active + 1) : undefined}
                onKeyDown={delta === 1 ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goTo(active + 1); } } : undefined}
                aria-label={delta === 1 ? `${p.label} ga o'tish` : undefined}
                className={cn(
                  "w-full h-full rounded-3xl bg-background border border-border/60",
                  "px-4 sm:px-6 py-5 sm:py-7 overflow-hidden",
                  delta === 1 && "cursor-pointer hover:-translate-y-0.5 transition-transform"
                )}
                style={{ boxShadow: shadow }}
              >
                <div className="h-full flex items-center justify-center">
                  <div className="w-full max-w-3xl">{p.content}</div>
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Dot indicator — sits inside the bottom edge of the main card */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-4 sm:bottom-5 flex items-center gap-1.5 z-[200]">
        {panels.map((p, i) => (
          <span
            key={p.key}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              i === active ? "w-5 bg-foreground" : "w-1.5 bg-foreground/25"
            )}
          />
        ))}
      </div>


      {/* Up / Down nav */}
      <div className="absolute right-1 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-[200]">
        <button
          type="button"
          onClick={() => goTo(active - 1)}
          disabled={active === 0}
          aria-label="Yuqoriga"
          className={cn(
            "h-10 w-10 rounded-full bg-card/80 backdrop-blur border border-border/60 flex items-center justify-center transition-all",
            "hover:bg-card hover:border-foreground/30 active:scale-95",
            "disabled:opacity-30 disabled:cursor-not-allowed"
          )}
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => goTo(active + 1)}
          disabled={active === panels.length - 1}
          aria-label="Pastga"
          className={cn(
            "h-10 w-10 rounded-full bg-card/80 backdrop-blur border border-border/60 flex items-center justify-center transition-all",
            "hover:bg-card hover:border-foreground/30 active:scale-95",
            "disabled:opacity-30 disabled:cursor-not-allowed"
          )}
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}



// ─── Page ────────────────────────────────────────────────────────────────────

export default function HomePage() {
  useSEO({
    title: "Uy – shaxsiy boshqaruv paneli",
    description: "Maqsadimdagi universitetlar, mahsuldorlik va o'rganish progressini bir joyda boshqaring.",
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

  if (!user) {
    return (
      <SidebarLayout>
        <div className="min-h-[calc(100dvh-3.5rem)] bg-background flex items-center justify-center px-4">
          <div className="max-w-md w-full text-center animate-fade-in">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-5">
              <Sparkles className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Uyga xush kelibsiz
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mb-6">
              Maqsadimdagi universitetlar, kunlik vazifalar va o'rganish progressini
              bir joyda boshqarish uchun tizimga kiring.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button
                onClick={() => navigate("/auth")}
                className="h-11 px-6 rounded-full font-semibold shadow-lg shadow-primary/20"
              >
                Kirish
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/auth?mode=signup")}
                className="h-11 px-6 rounded-full font-semibold"
              >
                Ro'yxatdan o'tish
              </Button>
            </div>
            <button
              onClick={() => navigate("/explore")}
              className="mt-5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              yoki kashf etishga o'ting →
            </button>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="relative h-[calc(100dvh-3.5rem)] bg-background overflow-hidden flex flex-col">
        {/* Ambient backdrop — user-selectable (off / seasonal / space) */}
        <SeasonalBackdrop intensity="subtle" />
        <div className="container-app relative z-10 max-w-5xl flex-1 min-h-0 flex flex-col py-[clamp(1rem,2vw,1.75rem)] animate-fade-in">


          {/* Greeting — fluid type scales smoothly across viewports */}
          <header className="mb-[clamp(0.75rem,1.5vw,1.25rem)] shrink-0">
            <h1 className="text-headline text-foreground inline-flex items-baseline gap-2 flex-wrap">
              <span>{greeting}{firstName ? `, ${firstName}` : ""}</span>
              <span
                aria-hidden="true"
                className="inline-block origin-[70%_70%] animate-wave text-primary"
                style={{ filter: "none" }}
              >

                <svg viewBox="0 0 24 24" fill="none" className="inline h-[0.9em] w-[0.9em]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 11V6.5a1.5 1.5 0 0 0-3 0" />
                  <path d="M15 6.5V4a1.5 1.5 0 0 0-3 0v2.5" />
                  <path d="M12 6.5V3a1.5 1.5 0 0 0-3 0v8" />
                  <path d="M9 11V7.5a1.5 1.5 0 0 0-3 0V16a6 6 0 0 0 12 0v-4a1.5 1.5 0 0 0-3 0" />
                </svg>
              </span>
            </h1>

            <p className="text-body-lg text-muted-foreground mt-1.5 tracking-tight">
              Bugun maqsadingiz tomon yana bir qadam tashlaymiz.
            </p>
          </header>

          {/* Apple-style snap stage — one focused panel at a time, up/down nav */}
          <div className="flex-1 min-h-0">
            <SnapStage
              panels={[
                {
                  key: "goals",
                  label: "Maqsadimdagi universitetlar",
                  content: (
                    <section>
                      <div className="flex items-center justify-between mb-3 px-1">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                          Maqsadimdagi universitetlar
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
                  ),
                },
                { key: "deadlines", label: "Yaqinlashayotgan muddatlar", content: <CountdownCard /> },
                { key: "stats", label: "Statistika", content: <HomeStatsSummary /> },
                {
                  key: "productivity",
                  label: "Mahsuldorlik",
                  content: (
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
                  ),
                },
              ]}
            />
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
