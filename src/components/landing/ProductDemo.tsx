import { motion, AnimatePresence } from "framer-motion";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  Check, ArrowRight, ArrowLeft, Sparkles, GraduationCap,
  Target, Calendar, BookOpen, Brain, Trophy, RotateCcw,
  User, ChevronRight,
} from "lucide-react";

/* ─────────────  DATA  ───────────── */

const TESTS = [
  { id: "sat",    label: "SAT",    desc: "AQSh universitetlari uchun",       icon: "📘", tone: "from-sky-500/15 to-sky-500/5", ring: "ring-sky-500/30" },
  { id: "ielts",  label: "IELTS",  desc: "Ingliz tili sertifikati",          icon: "🌍", tone: "from-violet-500/15 to-violet-500/5", ring: "ring-violet-500/30" },
  { id: "ap",     label: "AP",     desc: "Advanced Placement fanlari",       icon: "🎓", tone: "from-amber-500/15 to-amber-500/5", ring: "ring-amber-500/30" },
  { id: "dtm",    label: "DTM",    desc: "O'zbekiston davlat imtihoni",      icon: "🏛️", tone: "from-emerald-500/15 to-emerald-500/5", ring: "ring-emerald-500/30" },
] as const;

const GRADES = ["9-sinf", "10-sinf", "11-sinf", "Bitiruvchi"] as const;
const GOALS  = ["AQSh", "Yevropa", "Osiyo", "O'zbekiston"] as const;

type TestId = typeof TESTS[number]["id"];

/* ─────────────  COMPONENT  ───────────── */

export const ProductDemo = () => {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [grade, setGrade] = useState<string | null>(null);
  const [goal, setGoal]   = useState<string | null>(null);
  const [tests, setTests] = useState<TestId[]>([]);

  const canNext = useMemo(() => {
    if (step === 0) return !!grade && !!goal;
    if (step === 1) return tests.length > 0;
    return true;
  }, [step, grade, goal, tests]);

  const reset = () => {
    setStep(0); setGrade(null); setGoal(null); setTests([]);
  };

  const toggleTest = (id: TestId) =>
    setTests(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);

  return (
    <div className="relative w-full max-w-5xl mx-auto">
      {/* Glass shell */}
      <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_20px_70px_-20px_hsl(var(--foreground)/0.15)] overflow-hidden">
        {/* Top chrome */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-border/50 bg-background/40">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/70" />
            </div>
            <span className="ml-3 text-xs text-muted-foreground font-medium tracking-wide">edupath.uz / onboarding</span>
          </div>

          <Stepper step={step} />

          <button
            onClick={reset}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Boshidan
          </button>
        </div>

        {/* Body */}
        <div className="relative min-h-[440px] sm:min-h-[480px] p-6 sm:p-10">
          {/* ambient orb */}
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background: "radial-gradient(ellipse 60% 50% at 50% 0%, hsl(var(--primary) / 0.10), transparent 70%)",
            }}
          />

          <AnimatePresence mode="wait">
            {step === 0 && (
              <StepFrame key="profile" title="Profilingizni tanlang" subtitle="Sizga moslashtirilgan reja yaratish uchun.">
                <div className="grid sm:grid-cols-2 gap-6">
                  <SelectGroup label="Sinf" options={GRADES as readonly string[]} value={grade} onChange={setGrade} />
                  <SelectGroup label="Maqsadli mintaqa" options={GOALS as readonly string[]} value={goal} onChange={setGoal} />
                </div>
              </StepFrame>
            )}

            {step === 1 && (
              <StepFrame key="tests" title="Qaysi imtihonlarga tayyorlanasiz?" subtitle="Bittadan ko'pini tanlashingiz mumkin.">
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {TESTS.map(t => {
                    const active = tests.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        onClick={() => toggleTest(t.id)}
                        className={cn(
                          "group relative text-left rounded-2xl border p-4 sm:p-5 transition-all bg-gradient-to-br",
                          t.tone,
                          active
                            ? `border-transparent ring-2 ${t.ring} shadow-lg`
                            : "border-border/60 hover:border-foreground/20"
                        )}
                      >
                        <div className="flex items-start justify-between">
                          <span className="text-2xl">{t.icon}</span>
                          <span
                            className={cn(
                              "w-5 h-5 rounded-full flex items-center justify-center transition-all",
                              active ? "bg-foreground text-background scale-100" : "bg-foreground/5 scale-90"
                            )}
                          >
                            {active && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                        </div>
                        <div className="mt-3 font-semibold text-foreground">{t.label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{t.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </StepFrame>
            )}

            {step === 2 && (
              <StepFrame key="loading" title="Tahlil qilinmoqda" subtitle="AI sizga mos kontentni tanlab bermoqda...">
                <LoadingPanel />
              </StepFrame>
            )}

            {step === 3 && (
              <StepFrame key="result" title="Sizga mos reja tayyor" subtitle={`${grade} · ${goal} · ${tests.length} ta imtihon`}>
                <ResultPanel tests={tests} />
              </StepFrame>
            )}
          </AnimatePresence>
        </div>

        {/* Footer / nav */}
        {step !== 2 && (
          <div className="flex items-center justify-between gap-3 px-6 sm:px-10 py-5 border-t border-border/50 bg-background/40">
            <button
              onClick={() => setStep(s => (s > 0 ? ((s - 1) as 0 | 1 | 2 | 3) : s))}
              disabled={step === 0}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:hover:text-muted-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Orqaga
            </button>

            {step < 2 ? (
              <button
                onClick={() => {
                  if (!canNext) return;
                  if (step === 1) {
                    setStep(2);
                    setTimeout(() => setStep(3), 1800);
                  } else {
                    setStep((step + 1) as 0 | 1 | 2 | 3);
                  }
                }}
                disabled={!canNext}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all",
                  canNext
                    ? "bg-foreground text-background hover:opacity-90 shadow-md"
                    : "bg-foreground/10 text-muted-foreground cursor-not-allowed"
                )}
              >
                {step === 1 ? "Tavsiyalarni olish" : "Davom etish"}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium bg-foreground text-background hover:opacity-90 shadow-md transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                Qayta sinash
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDemo;

/* ─────────────  SUBCOMPONENTS  ───────────── */

function Stepper({ step }: { step: number }) {
  const labels = ["Profil", "Imtihonlar", "Reja"];
  const current = step === 3 ? 2 : step;
  return (
    <div className="hidden sm:flex items-center gap-2">
      {labels.map((l, i) => (
        <div key={l} className="flex items-center gap-2">
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
              i === current
                ? "bg-foreground text-background"
                : i < current
                ? "bg-foreground/10 text-foreground"
                : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px]",
                i < current ? "bg-foreground/20" : i === current ? "bg-background/20" : "bg-foreground/5"
              )}
            >
              {i < current ? <Check className="w-2.5 h-2.5" strokeWidth={3} /> : i + 1}
            </span>
            {l}
          </div>
          {i < labels.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground/50" />}
        </div>
      ))}
    </div>
  );
}

function StepFrame({
  title, subtitle, children,
}: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
    >
      <div className="mb-6 sm:mb-8">
        <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">{title}</h3>
        <p className="mt-1.5 text-sm sm:text-base text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </motion.div>
  );
}

function SelectGroup({
  label, options, value, onChange,
}: { label: string; options: readonly string[]; value: string | null; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2.5">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map(opt => {
          const active = value === opt;
          return (
            <button
              key={opt}
              onClick={() => onChange(opt)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition-all border",
                active
                  ? "bg-foreground text-background border-foreground shadow-md"
                  : "bg-background/50 text-foreground border-border/60 hover:border-foreground/30"
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LoadingPanel() {
  const tasks = [
    { icon: User,  label: "Profil tahlil qilinmoqda" },
    { icon: Brain, label: "AI tavsiyalar tayyorlanmoqda" },
    { icon: Calendar, label: "Reja tuzilmoqda" },
  ];
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-6">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        className="w-14 h-14 rounded-full border-2 border-border border-t-foreground"
      />
      <div className="space-y-2.5 w-full max-w-sm">
        {tasks.map((t, i) => (
          <motion.div
            key={t.label}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.4 }}
            className="flex items-center gap-3 rounded-xl bg-background/60 border border-border/50 px-4 py-2.5"
          >
            <t.icon className="w-4 h-4 text-primary" />
            <span className="text-sm text-foreground">{t.label}</span>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.4 + 0.5 }}
              className="ml-auto"
            >
              <Check className="w-4 h-4 text-emerald-500" strokeWidth={3} />
            </motion.div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function ResultPanel({ tests }: { tests: TestId[] }) {
  const recs = useMemo(() => {
    const map: Record<TestId, { title: string; items: string[]; icon: any; tone: string; iconColor: string }> = {
      sat:   { title: "SAT tayyorgarlik",   items: ["Math: Algebra & Functions", "Reading: Evidence-based", "2 ta mock test/hafta"], icon: Target, tone: "bg-sky-500/10 ring-sky-500/20", iconColor: "text-sky-500" },
      ielts: { title: "IELTS tayyorgarlik", items: ["Speaking partner sessiyalari", "Writing Task 1 & 2 mashqlari", "Cambridge 14–18 testlari"], icon: BookOpen, tone: "bg-violet-500/10 ring-violet-500/20", iconColor: "text-violet-500" },
      ap:    { title: "AP fanlari",         items: ["Tanlangan fanlar bo'yicha rejasi", "AP Classroom integratsiya", "FRQ va MCQ amaliyot"], icon: GraduationCap, tone: "bg-amber-500/10 ring-amber-500/20", iconColor: "text-amber-500" },
      dtm:   { title: "DTM tayyorgarlik",   items: ["Blok testlari va variantlar", "Fanlar bo'yicha tahlil", "Vaqt boshqaruvi mashqlari"], icon: Trophy, tone: "bg-emerald-500/10 ring-emerald-500/20", iconColor: "text-emerald-500" },
    };
    return tests.map(t => map[t]);
  }, [tests]);

  return (
    <div className="space-y-3">
      {recs.map((r, i) => (
        <motion.div
          key={r.title}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
          className="rounded-2xl border border-border/60 bg-background/50 backdrop-blur p-4 sm:p-5 flex items-start gap-4"
        >
          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center ring-1 ring-inset shrink-0", r.tone)}>
            <r.icon className={cn("w-5 h-5", r.iconColor)} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-foreground">{r.title}</h4>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-primary bg-primary/10 ring-1 ring-primary/20 rounded-full px-2 py-0.5">
                <Sparkles className="w-2.5 h-2.5" /> AI
              </span>
            </div>
            <ul className="mt-2 space-y-1">
              {r.items.map(it => (
                <li key={it} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" strokeWidth={3} />
                  {it}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
