import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo } from "@/hooks/useTodos";
import {
  useHabits, useHabitLogs, useCreateHabit, useToggleHabitLog, useDeleteHabit,
} from "@/hooks/useHabits";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, ListTodo, Target, Flame, X, Check, Sparkles, Timer,
} from "lucide-react";
import { format, startOfWeek, addDays, isToday } from "date-fns";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/* ───────────────────── Glass shell ───────────────────── */

function Shell({ children, glow = "primary" }: { children: React.ReactNode; glow?: "primary" | "rose" | "amber" }) {
  const glowMap = {
    primary: "hsl(var(--primary) / 0.10)",
    rose: "hsl(350 85% 60% / 0.10)",
    amber: "hsl(40 90% 55% / 0.10)",
  } as const;
  return (
    <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_10px_40px_-20px_hsl(var(--foreground)/0.12)] overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: `radial-gradient(ellipse 70% 60% at 0% 0%, ${glowMap[glow]}, transparent 70%)` }}
      />
      <div className="relative p-6 sm:p-7">{children}</div>
    </div>
  );
}

/* ───────────────────── Todo list ───────────────────── */

const PRIORITY_TONE: Record<string, string> = {
  high: "bg-rose-500/10 text-rose-500 ring-rose-500/20",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
  low: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
};

function TodoList({ t }: { t: (key: string) => string }) {
  const { data: todos } = useTodos();
  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();
  const [newTodo, setNewTodo] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");

  const handleAdd = () => {
    if (!newTodo.trim()) return;
    createTodo.mutate({ title: newTodo, priority });
    setNewTodo("");
  };

  const completed = todos?.filter((t) => t.is_completed).length ?? 0;
  const total = todos?.length ?? 0;

  return (
    <Shell glow="primary">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-primary/20 to-sky-500/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
            <ListTodo className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{t("productivity.tasks")}</h2>
            <p className="text-xs text-muted-foreground">
              {total > 0 ? `${completed} / ${total} bajarildi` : t("productivity.noTasks")}
            </p>
          </div>
        </div>
        {total > 0 && (
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-sky-500 transition-all"
                style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }}
              />
            </div>
            <span>{Math.round((completed / total) * 100)}%</span>
          </div>
        )}
      </div>

      {/* Add new */}
      <div className="flex flex-col sm:flex-row gap-2.5 mb-5">
        <Input
          placeholder={t("productivity.addTask")}
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          className="flex-1 h-11 rounded-2xl bg-muted/40 border-border/60"
        />
        <Select value={priority} onValueChange={(v) => setPriority(v as any)}>
          <SelectTrigger className="sm:w-32 h-11 rounded-2xl bg-muted/40 border-border/60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">{t("productivity.low")}</SelectItem>
            <SelectItem value="medium">{t("productivity.medium")}</SelectItem>
            <SelectItem value="high">{t("productivity.high")}</SelectItem>
          </SelectContent>
        </Select>
        <Button
          onClick={handleAdd}
          disabled={createTodo.isPending || !newTodo.trim()}
          className="h-11 rounded-2xl px-5 gap-1.5 bg-foreground text-background hover:bg-foreground/90 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="h-4 w-4" /> Qo'shish
        </Button>
      </div>

      {/* List */}
      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {todos?.map((todo) => (
            <motion.div
              key={todo.id}
              initial={{ opacity: 0, y: 6, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.18 }}
              className={cn(
                "group flex items-center gap-3 rounded-2xl px-4 py-3 ring-1 ring-inset transition-all",
                todo.is_completed
                  ? "bg-muted/30 ring-border/40 opacity-70"
                  : "bg-muted/40 ring-border/50 hover:ring-primary/30"
              )}
            >
              <Checkbox
                checked={todo.is_completed}
                onCheckedChange={(checked) =>
                  updateTodo.mutate({ id: todo.id, is_completed: !!checked })
                }
                className="h-5 w-5 rounded-full data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <span
                className={cn(
                  "flex-1 text-sm transition-colors",
                  todo.is_completed && "line-through text-muted-foreground"
                )}
              >
                {todo.title}
              </span>
              {todo.priority && (
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset capitalize",
                    PRIORITY_TONE[todo.priority] || ""
                  )}
                >
                  {todo.priority}
                </span>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all"
                onClick={() => deleteTodo.mutate(todo.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </motion.div>
          ))}
        </AnimatePresence>

        {(!todos || todos.length === 0) && (
          <div className="text-center py-10 rounded-2xl bg-muted/30 ring-1 ring-inset ring-border/40">
            <div className="h-12 w-12 mx-auto mb-3 rounded-2xl bg-muted ring-1 ring-inset ring-border/50 flex items-center justify-center">
              <ListTodo className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground/80">{t("productivity.noTasks")}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Birinchi vazifangizni qo'shing va boshlang
            </p>
          </div>
        )}
      </div>
    </Shell>
  );
}

/* ───────────────────── Habit tracker ───────────────────── */

function HabitTracker({ t }: { t: (key: string) => string }) {
  const { data: habits } = useHabits();
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = [...Array(7)].map((_, i) => addDays(weekStart, i));
  const { data: logs } = useHabitLogs(weekStart, addDays(weekStart, 6));
  const createHabit = useCreateHabit();
  const toggleLog = useToggleHabitLog();
  const deleteHabit = useDeleteHabit();
  const [newHabit, setNewHabit] = useState("");

  const handleAdd = () => {
    if (!newHabit.trim()) return;
    createHabit.mutate({ name: newHabit, frequency: "daily" });
    setNewHabit("");
  };

  const isCompleted = (habitId: string, date: Date) =>
    logs?.some(
      (log) =>
        log.habit_id === habitId &&
        log.completed_at === format(date, "yyyy-MM-dd")
    ) ?? false;

  const habitStreak = (habitId: string) => {
    let streak = 0;
    for (let i = 6; i >= 0; i--) {
      if (isCompleted(habitId, weekDays[i])) streak++;
    }
    return streak;
  };

  return (
    <Shell glow="amber">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-rose-400/10 ring-1 ring-inset ring-amber-500/20 flex items-center justify-center">
            <Flame className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              {t("productivity.weeklyHabits")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {format(weekStart, "MMM d")} — {format(addDays(weekStart, 6), "MMM d")}
            </p>
          </div>
        </div>
      </div>

      {/* Add new */}
      <div className="flex gap-2.5 mb-5">
        <Input
          placeholder={t("productivity.addHabit")}
          value={newHabit}
          onChange={(e) => setNewHabit(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          className="flex-1 h-11 rounded-2xl bg-muted/40 border-border/60"
        />
        <Button
          onClick={handleAdd}
          disabled={createHabit.isPending || !newHabit.trim()}
          className="h-11 rounded-2xl px-5 gap-1.5 bg-foreground text-background hover:bg-foreground/90 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="h-4 w-4" /> Qo'shish
        </Button>
      </div>

      {habits && habits.length > 0 ? (
        <div className="overflow-x-auto -mx-1 px-1">
          <div className="min-w-[560px]">
            {/* Day header */}
            <div className="grid grid-cols-[1fr,repeat(7,44px),36px] gap-2 mb-3 px-3">
              <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground self-end">
                Odat
              </div>
              {weekDays.map((day) => {
                const today = isToday(day);
                return (
                  <div
                    key={day.toISOString()}
                    className="text-center"
                  >
                    <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {format(day, "EEE")}
                    </div>
                    <div
                      className={cn(
                        "mt-1 mx-auto h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all",
                        today
                          ? "bg-primary text-primary-foreground shadow-[0_0_18px_-4px_hsl(var(--primary)/0.5)]"
                          : "text-foreground/70"
                      )}
                    >
                      {format(day, "d")}
                    </div>
                  </div>
                );
              })}
              <div />
            </div>

            {/* Habit rows */}
            <div className="space-y-1.5">
              {habits.map((habit) => {
                const streak = habitStreak(habit.id);
                return (
                  <div
                    key={habit.id}
                    className="grid grid-cols-[1fr,repeat(7,44px),36px] gap-2 items-center rounded-2xl bg-muted/40 ring-1 ring-inset ring-border/50 px-3 py-2.5 hover:ring-amber-500/30 transition-all group"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{habit.name}</span>
                      {streak > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400 ring-1 ring-inset ring-amber-500/20 shrink-0">
                          🔥 {streak}
                        </span>
                      )}
                    </div>
                    {weekDays.map((day) => {
                      const completed = isCompleted(habit.id, day);
                      const today = isToday(day);
                      return (
                        <button
                          key={day.toISOString()}
                          onClick={() => toggleLog.mutate({ habitId: habit.id, date: day })}
                          className={cn(
                            "mx-auto h-8 w-8 rounded-xl flex items-center justify-center transition-all ring-1 ring-inset",
                            completed
                              ? "bg-gradient-to-br from-amber-500 to-rose-500 text-white ring-transparent shadow-[0_4px_14px_-4px_hsl(40_90%_55%/0.5)]"
                              : today
                                ? "bg-card ring-amber-500/30 hover:ring-amber-500/60 text-muted-foreground"
                                : "bg-card/40 ring-border/40 hover:ring-border text-muted-foreground/50"
                          )}
                          aria-label={`${habit.name} – ${format(day, "MMM d")}`}
                        >
                          {completed && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                        </button>
                      );
                    })}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-full text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all"
                      onClick={() => deleteHabit.mutate(habit.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-10 rounded-2xl bg-muted/30 ring-1 ring-inset ring-border/40">
          <div className="h-12 w-12 mx-auto mb-3 rounded-2xl bg-muted ring-1 ring-inset ring-border/50 flex items-center justify-center">
            <Target className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground/80">
            {t("productivity.noHabits")}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Bir nechta odat qo'shing va doimiyligingizni kuzating
          </p>
        </div>
      )}
    </Shell>
  );
}

/* ───────────────────── Page ───────────────────── */

export default function ProductivityPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState<"todos" | "habits">("todos");

  if (!user) {
    return (
      <SidebarLayout>
        <div className="relative min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[400px] w-[600px] rounded-full bg-gradient-to-br from-primary/20 to-transparent blur-3xl" />
          </div>
          <div className="relative max-w-md w-full text-center rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_20px_70px_-20px_hsl(var(--foreground)/0.18)] p-8">
            <div className="h-14 w-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary/20 to-sky-500/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
              <Timer className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight mb-2">
              {t("productivity.signInRequired")}
            </h2>
            <p className="text-sm text-muted-foreground mb-5">
              {t("productivity.subtitle")}
            </p>
            <Button asChild className="rounded-full h-11 px-6 bg-foreground text-background hover:bg-foreground/90">
              <Link to="/auth">{t("auth.signIn")}</Link>
            </Button>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Ambient background glows */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[680px] rounded-full bg-gradient-to-br from-primary/20 via-sky-500/10 to-transparent blur-3xl" />
          <div className="absolute top-60 -right-32 h-[320px] w-[320px] rounded-full bg-gradient-to-br from-amber-500/15 to-transparent blur-3xl" />
          <div className="absolute top-[480px] -left-24 h-[280px] w-[280px] rounded-full bg-gradient-to-br from-violet-500/10 to-transparent blur-3xl" />
        </div>

        {/* Subtle dot grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: "radial-gradient(circle, hsl(var(--foreground)) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="relative mx-auto w-full max-w-3xl px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 text-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3 py-1 mb-4">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">
                Mahsuldorlik
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-2">
              {t("productivity.title")}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {t("productivity.subtitle")}
            </p>
          </motion.div>

          {/* Segmented tabs */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-6 flex justify-center"
          >
            <div className="inline-flex items-center gap-1 rounded-full bg-card/70 backdrop-blur-xl border border-border/60 p-1">
              {([
                { key: "todos" as const, label: t("productivity.todoList"), icon: ListTodo },
                { key: "habits" as const, label: t("productivity.habitTracker"), icon: Flame },
              ]).map((opt) => {
                const active = tab === opt.key;
                return (
                  <button
                    key={opt.key}
                    onClick={() => setTab(opt.key)}
                    className={cn(
                      "relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                      active
                        ? "text-background"
                        : "text-foreground/70 hover:text-foreground"
                    )}
                  >
                    {active && (
                      <motion.div
                        layoutId="prod-tab-pill"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-foreground"
                      />
                    )}
                    <span className="relative inline-flex items-center gap-1.5">
                      <opt.icon className="h-3.5 w-3.5" /> {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Content */}
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {tab === "todos" ? <TodoList t={t} /> : <HabitTracker t={t} />}
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
