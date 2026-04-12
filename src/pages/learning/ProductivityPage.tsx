import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo } from "@/hooks/useTodos";
import { useHabits, useHabitLogs, useCreateHabit, useToggleHabitLog, useDeleteHabit } from "@/hooks/useHabits";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";

import { format, startOfWeek, addDays, isToday } from "date-fns";
import { Link } from "react-router-dom";
import { CheckCircle, Circle, Fire, ListChecks, Plus, Target, Trash, X } from "@phosphor-icons/react";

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

  const getPriorityColor = (p: string | null) => {
    switch (p) {
      case "high": return "bg-red-500/10 text-red-600 border-red-500/30";
      case "medium": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/30";
      case "low": return "bg-green-500/10 text-green-600 border-green-500/30";
      default: return "";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          placeholder={t("productivity.addTask")}
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          className="flex-1"
        />
        <Select value={priority} onValueChange={(v) => setPriority(v as any)}>
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">{t("productivity.low")}</SelectItem>
            <SelectItem value="medium">{t("productivity.medium")}</SelectItem>
            <SelectItem value="high">{t("productivity.high")}</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={handleAdd} disabled={createTodo.isPending}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <AnimatePresence>
          {todos?.map((todo) => (
            <motion.div
              key={todo.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-3 p-3 rounded-lg border bg-card"
            >
              <Checkbox
                checked={todo.is_completed}
                onCheckedChange={(checked) =>
                  updateTodo.mutate({ id: todo.id, is_completed: !!checked })
                }
              />
              <span className={`flex-1 ${todo.is_completed ? "line-through text-muted-foreground" : ""}`}>
                {todo.title}
              </span>
              {todo.priority && (
                <Badge variant="outline" className={getPriorityColor(todo.priority)}>
                  {todo.priority}
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                onClick={() => deleteTodo.mutate(todo.id)}
              >
                <Trash className="h-4 w-4" />
              </Button>
            </motion.div>
          ))}
        </AnimatePresence>

        {(!todos || todos.length === 0) && (
          <div className="text-center py-8 text-muted-foreground">
            <ListChecks className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <p>{t("productivity.noTasks")}</p>
          </div>
        )}
      </div>
    </div>
  );
}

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

  const isCompleted = (habitId: string, date: Date) => {
    return logs?.some(
      (log) => log.habit_id === habitId && log.completed_at === format(date, "yyyy-MM-dd")
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          placeholder={t("productivity.addHabit")}
          value={newHabit}
          onChange={(e) => setNewHabit(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          className="flex-1"
        />
        <Button onClick={handleAdd} disabled={createHabit.isPending}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {habits && habits.length > 0 ? (
        <div className="overflow-x-auto">
          <div className="min-w-[500px]">
            {/* Header */}
            <div className="grid grid-cols-[1fr,repeat(7,40px),40px] gap-2 mb-2">
              <div />
              {weekDays.map((day) => (
                <div
                  key={day.toISOString()}
                  className={`text-center text-xs font-medium ${isToday(day) ? "text-primary" : "text-muted-foreground"}`}
                >
                  {format(day, "EEE")}
                  <br />
                  <span className={isToday(day) ? "bg-primary text-primary-foreground rounded-full px-1.5 py-0.5" : ""}>
                    {format(day, "d")}
                  </span>
                </div>
              ))}
              <div />
            </div>

            {/* Habits */}
            {habits.map((habit) => (
              <div key={habit.id} className="grid grid-cols-[1fr,repeat(7,40px),40px] gap-2 items-center py-2 border-b">
                <span className="text-sm font-medium truncate">{habit.name}</span>
                {weekDays.map((day) => {
                  const completed = isCompleted(habit.id, day);
                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => toggleLog.mutate({ habitId: habit.id, date: day })}
                      className="flex items-center justify-center"
                    >
                      {completed ? (
                        <CheckCircle className="h-6 w-6 text-primary" />
                      ) : (
                        <Circle className="h-6 w-6 text-muted-foreground/30 hover:text-muted-foreground" />
                      )}
                    </button>
                  );
                })}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => deleteHabit.mutate(habit.id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <Target className="h-10 w-10 mx-auto mb-2 opacity-50" />
          <p>{t("productivity.noHabits")}</p>
        </div>
      )}
    </div>
  );
}

export default function ProductivityPage() {
  const { t } = useTranslation();
  const { user } = useAuth();

  if (!user) {
    return (
      <SidebarLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
          <ListChecks className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">{t("productivity.signInRequired")}</h2>
          <p className="text-muted-foreground mb-4">{t("productivity.subtitle")}</p>
          <Button asChild>
            <Link to="/auth">{t("auth.signIn")}</Link>
          </Button>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">{t("productivity.title")}</h1>
          <p className="text-muted-foreground">{t("productivity.subtitle")}</p>
        </div>

        <Tabs defaultValue="todos" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="todos" className="gap-2">
              <ListChecks className="h-4 w-4" />
              {t("productivity.todoList")}
            </TabsTrigger>
            <TabsTrigger value="habits" className="gap-2">
              <Fire className="h-4 w-4" />
              {t("productivity.habitTracker")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="todos">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("productivity.tasks")}</CardTitle>
              </CardHeader>
              <CardContent>
                <TodoList t={t} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="habits">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("productivity.weeklyHabits")}</CardTitle>
              </CardHeader>
              <CardContent>
                <HabitTracker t={t} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}
