// CountdownCard — prominent days-until display on /home.
// Shows the nearest upcoming deadline as a hero card with a giant number;
// supporting deadlines are listed beneath. Empty state invites the user to
// add their first deadline.
import { useState } from "react";
import { useDeadlines, useCreateDeadline, useDeleteDeadline, daysUntil, useDailyTick, type DeadlineKind } from "@/hooks/useDeadlines";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { CalendarClock, Plus, Trash2, GraduationCap, Award, FileEdit, Pin, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  sanitizeSatInput, normalizeSatScore,
  sanitizeIeltsInput, normalizeIeltsScore,
} from "@/lib/testScoreFormat";

const KIND_META: Record<DeadlineKind, { label: string; icon: typeof Pin; tone: string; bg: string; ring: string }> = {
  sat:        { label: "SAT",        icon: Award,         tone: "text-rose-500",    bg: "bg-rose-500/10",    ring: "ring-rose-500/30" },
  ielts:      { label: "IELTS",      icon: GraduationCap, tone: "text-emerald-500", bg: "bg-emerald-500/10", ring: "ring-emerald-500/30" },
  university: { label: "Universitet",icon: Pin,           tone: "text-violet-500",  bg: "bg-violet-500/10",  ring: "ring-violet-500/30" },
  custom:     { label: "Boshqa",     icon: FileEdit,      tone: "text-amber-500",   bg: "bg-amber-500/10",   ring: "ring-amber-500/30" },
};

function urgencyTone(days: number) {
  if (days < 0)  return { label: "O'tgan", text: "text-muted-foreground", chip: "bg-muted text-muted-foreground" };
  if (days === 0) return { label: "Bugun!", text: "text-rose-500", chip: "bg-rose-500/15 text-rose-600 dark:text-rose-400" };
  if (days <= 7)  return { label: "Bu hafta", text: "text-rose-500", chip: "bg-rose-500/15 text-rose-600 dark:text-rose-400" };
  if (days <= 30) return { label: "Bu oy",   text: "text-amber-500", chip: "bg-amber-500/15 text-amber-600 dark:text-amber-400" };
  return { label: "Yaqinlashmoqda", text: "text-emerald-500", chip: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" };
}

function AddDeadlineDialog({
  open, onOpenChange,
}: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const create = useCreateDeadline();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [kind, setKind] = useState<DeadlineKind>("university");
  const [note, setNote] = useState("");
  const [expected, setExpected] = useState("");

  const reset = () => { setTitle(""); setDate(""); setKind("university"); setNote(""); setExpected(""); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    // Normalize expected score per kind. We store as string to preserve
    // the displayed format (e.g. "7.5" for IELTS, "1520" for SAT).
    let expectedFinal: string | undefined = undefined;
    if (kind === "sat" && expected.trim()) {
      const n = normalizeSatScore(expected);
      expectedFinal = n === null ? undefined : String(n);
    } else if (kind === "ielts" && expected.trim()) {
      const n = normalizeIeltsScore(expected);
      expectedFinal = n === null ? undefined : String(n);
    }

    create.mutate(
      { title: title.trim(), deadline_date: date, kind, note: note.trim() || undefined, expected_score: expectedFinal },
      { onSuccess: () => { reset(); onOpenChange(false); } }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-md rounded-3xl border border-border/60">
        <DialogHeader>
          <DialogTitle className="tracking-tight text-lg font-semibold">Yangi muddat qo'shish</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="dl-kind" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tur</Label>
            <Select value={kind} onValueChange={(v) => { setKind(v as DeadlineKind); setExpected(""); }}>
              <SelectTrigger id="dl-kind" className="h-11 rounded-2xl border border-border/60 bg-secondary/30 hover:border-border"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="university">Universitet ariza muddati</SelectItem>
                <SelectItem value="sat">SAT imtihon sanasi</SelectItem>
                <SelectItem value="ielts">IELTS imtihon sanasi</SelectItem>
                <SelectItem value="custom">Boshqa</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dl-title" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sarlavha</Label>
            <Input
              id="dl-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={kind === "university" ? "MIT Early Action" : kind === "sat" ? "SAT Iyun 2026" : "Sarlavha"}
              maxLength={100}
              required
              className="h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dl-date" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sana</Label>
            <Input
              id="dl-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min={format(new Date(), "yyyy-MM-dd")}
              required
              className="h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
            />
          </div>
          {(kind === "sat" || kind === "ielts") && (
            <div className="space-y-1.5">
              <Label htmlFor="dl-expected" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Kutilayotgan natija (ixtiyoriy)
              </Label>
              <Input
                id="dl-expected"
                value={expected}
                onChange={(e) => {
                  const v = kind === "sat" ? sanitizeSatInput(e.target.value) : sanitizeIeltsInput(e.target.value);
                  setExpected(v);
                }}
                onBlur={() => {
                  if (!expected.trim()) return;
                  const n = kind === "sat" ? normalizeSatScore(expected) : normalizeIeltsScore(expected);
                  setExpected(n === null ? "" : String(n));
                }}
                inputMode={kind === "sat" ? "numeric" : "decimal"}
                placeholder={kind === "sat" ? "1520" : "7.5"}
                className="h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="dl-note" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Qo'shimcha (ixtiyoriy)</Label>
            <Input
              id="dl-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              className="h-11 rounded-2xl border border-border/60 bg-secondary/30 focus-visible:border-foreground/40 focus-visible:shadow-none hover:border-border text-sm"
            />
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
              disabled={create.isPending}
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

export function CountdownCard() {
  const { data: deadlines = [], isLoading } = useDeadlines();
  const del = useDeleteDeadline();
  const [open, setOpen] = useState(false);
  // Re-renders at every local midnight so the countdown ticks down
  // automatically (e.g. "5 kun" -> "4 kun" without a refresh).
  const now = useDailyTick();

  const upcoming = deadlines
    .map((d) => ({ ...d, days: daysUntil(d.deadline_date, now) }))
    .filter((d) => d.days >= 0)
    .sort((a, b) => a.days - b.days);

  const primary = upcoming[0];
  const rest = upcoming.slice(1);

  return (
    <>
      <section className="rounded-3xl bg-card border border-border/60 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 flex items-center justify-center">
              <CalendarClock className="w-[18px] h-[18px] text-rose-500" strokeWidth={2.2} />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">Yaqinlashayotgan muddatlar</div>
              <div className="text-[11px] text-muted-foreground">SAT, IELTS, universitet arizalari</div>
            </div>
          </div>
          <Button size="sm" variant="ghost" className="h-8" onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Qo'shish
          </Button>
        </div>

        {isLoading ? (
          <div className="px-5 py-10 text-center text-muted-foreground text-sm">Yuklanmoqda…</div>
        ) : !primary ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="w-full px-5 py-10 text-center hover:bg-secondary/30 transition-colors group"
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-secondary/50 group-hover:bg-secondary flex items-center justify-center mb-3 transition-colors">
              <CalendarClock className="w-5 h-5 text-foreground/60" strokeWidth={2} />
            </div>
            <div className="text-sm font-semibold tracking-tight text-foreground">Birinchi muddatingizni qo'shing</div>
            <div className="text-[11px] text-muted-foreground mt-1 max-w-xs mx-auto">
              SAT imtihon sanasi, IELTS sanasi yoki universitetga ariza topshirish muddatini kiriting.
            </div>
            <span className="inline-flex items-center gap-1 mt-3 text-[11px] font-medium text-foreground">
              <Plus className="w-3 h-3" /> Yangi muddat
            </span>
          </button>
        ) : (() => {
          const meta = KIND_META[primary.kind];
          const urg = urgencyTone(primary.days);
          const Icon = meta.icon;
          return (
            <div className={cn("relative px-5 sm:px-6 py-6 sm:py-7", meta.bg)}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className={cn("inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full", urg.chip)}>
                    <Icon className={cn("w-3 h-3", meta.tone)} strokeWidth={2.6} />
                    {meta.label} · {urg.label}
                  </div>
                  <h3 className="mt-2 text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
                    {primary.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {format(new Date(primary.deadline_date + "T00:00:00"), "d MMMM yyyy")}
                    {primary.note ? ` · ${primary.note}` : ""}
                  </p>
                </div>
                <button
                  onClick={() => del.mutate(primary.id)}
                  className="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:bg-foreground/10 hover:text-foreground transition-colors"
                  aria-label="O'chirish"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-3 flex items-baseline gap-3">
                <div className={cn("text-[64px] sm:text-[80px] font-bold tracking-[-0.04em] leading-none", urg.text)}>
                  {primary.days}
                </div>
                <div className="text-sm sm:text-base font-medium text-foreground/70 tracking-tight">
                  {primary.days === 0 ? "kun — bugun!" : primary.days === 1 ? "kun qoldi" : "kun qoldi"}
                </div>
              </div>

              {primary.expected_score && (primary.kind === "sat" || primary.kind === "ielts") && (
                <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-foreground/10 text-foreground">
                  <Target className={cn("w-3 h-3", meta.tone)} strokeWidth={2.6} />
                  <span className="text-[11px] font-semibold tracking-wide">
                    Maqsad: <span className="tabular-nums">{primary.expected_score}</span>
                    <span className="text-muted-foreground font-normal ml-1">
                      {primary.kind === "sat" ? "/ 1600" : "/ 9.0"}
                    </span>
                  </span>
                </div>
              )}
            </div>
          );
        })()}

        {rest.length > 0 && (
          <ul className="divide-y divide-border/50">
            {rest.map((d) => {
              const meta = KIND_META[d.kind];
              const urg = urgencyTone(d.days);
              const Icon = meta.icon;
              return (
                <li key={d.id} className="flex items-center gap-3 px-5 py-3 group">
                  <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", meta.bg)}>
                    <Icon className={cn("w-4 h-4", meta.tone)} strokeWidth={2.2} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium tracking-tight text-foreground truncate">{d.title}</div>
                    <div className="text-[11px] text-muted-foreground tracking-tight flex items-center gap-1.5 flex-wrap">
                      <span>{format(new Date(d.deadline_date + "T00:00:00"), "d MMM yyyy")} · {meta.label}</span>
                      {d.expected_score && (d.kind === "sat" || d.kind === "ielts") && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-secondary text-foreground/80">
                          <Target className={cn("w-2.5 h-2.5", meta.tone)} strokeWidth={2.6} />
                          <span className="text-[10px] font-semibold tabular-nums">{d.expected_score}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={cn("text-base font-bold tracking-tight tabular-nums shrink-0", urg.text)}>
                    {d.days}<span className="text-[11px] font-medium text-muted-foreground ml-1">kun</span>
                  </div>
                  <button
                    onClick={() => del.mutate(d.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
                    aria-label="O'chirish"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* Past deadlines are auto-purged from the DB once their day passes. */}
      </section>

      <AddDeadlineDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
