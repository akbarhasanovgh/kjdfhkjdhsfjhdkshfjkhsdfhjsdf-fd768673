import { motion, AnimatePresence } from "framer-motion";
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Check, ArrowRight, ArrowLeft, Sparkles, GraduationCap,
  Target, Calendar, BookOpen, Brain, Trophy, RotateCcw,
  User, ChevronRight, Globe, Award, X,
} from "lucide-react";
import { savePendingOnboarding } from "@/lib/pendingOnboarding";
import {
  sanitizeSatInput, normalizeSatScore,
  sanitizeIeltsInput, normalizeIeltsScore,
  sanitizeToeflInput, normalizeToeflScore,
} from "@/lib/testScoreFormat";

/* ─────────────  DATA  ───────────── */

const TESTS = [
  { id: "sat",    label: "SAT",    desc: "AQSh universitetlari uchun",       icon: "📘", tone: "from-sky-500/15 to-sky-500/5", ring: "ring-sky-500/30" },
  { id: "ielts",  label: "IELTS",  desc: "Ingliz tili sertifikati",          icon: "🌍", tone: "from-violet-500/15 to-violet-500/5", ring: "ring-violet-500/30" },
  { id: "ap",     label: "AP",     desc: "Advanced Placement fanlari",       icon: "🎓", tone: "from-amber-500/15 to-amber-500/5", ring: "ring-amber-500/30" },
  { id: "dtm",    label: "DTM",    desc: "O'zbekiston davlat imtihoni",      icon: "🏛️", tone: "from-emerald-500/15 to-emerald-500/5", ring: "ring-emerald-500/30" },
] as const;

const GRADES = ["9-sinf", "10-sinf", "11-sinf", "Bitiruvchi"] as const;

const TARGET_COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Germany", "Australia",
  "Netherlands", "Singapore", "South Korea", "Japan", "France",
  "United Arab Emirates", "Italy", "Switzerland", "Sweden", "Hong Kong",
] as const;

const FIELDS = [
  "Computer Science", "Engineering", "Business", "Economics",
  "Medicine", "Mathematics", "Data Science", "Architecture",
  "Psychology", "International Relations", "Design", "Law",
] as const;

const EC_SUGGESTIONS = [
  "Volontyorlik", "Sport", "Musiqa", "Olimpiada",
  "Debate klubi", "Tadbirkorlik", "Jurnalistika", "Kodlash",
  "Robototexnika", "San'at",
] as const;

type TestId = typeof TESTS[number]["id"];

/* ─────────────  COMPONENT  ───────────── */

export const ProductDemo = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);

  const [grade, setGrade] = useState<string | null>(null);
  const [field, setField] = useState<string | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [tests, setTests] = useState<TestId[]>([]);
  const [scores, setScores] = useState<{ sat: string; ielts: string; toefl: string }>({ sat: "", ielts: "", toefl: "" });
  const [ecs, setEcs] = useState<string[]>([]);
  const [ecInput, setEcInput] = useState("");

  const canNext = useMemo(() => {
    if (step === 0) return !!grade && !!field;
    if (step === 1) return countries.length > 0;
    if (step === 2) return tests.length > 0;
    if (step === 3) return true;            // scores optional
    if (step === 4) return true;            // ecs optional
    return true;
  }, [step, grade, field, countries, tests]);

  const reset = () => {
    setStep(0); setGrade(null); setField(null); setCountries([]);
    setTests([]); setScores({ sat: "", ielts: "", toefl: "" }); setEcs([]); setEcInput("");
  };

  const toggleTest = (id: TestId) =>
    setTests(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);

  const toggleCountry = (c: string) =>
    setCountries(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);

  const addEc = (val: string) => {
    const v = val.trim();
    if (!v || ecs.includes(v) || ecs.length >= 10) return;
    setEcs(prev => [...prev, v]);
    setEcInput("");
  };

  const goToSignup = () => {
    const sat = parseInt(scores.sat, 10);
    const ielts = parseFloat(scores.ielts);
    const toefl = parseInt(scores.toefl, 10);
    savePendingOnboarding({
      grade,
      field_of_study: field,
      target_countries: countries,
      sat_score: Number.isFinite(sat) && sat >= 400 && sat <= 1600 ? sat : null,
      ielts_score: Number.isFinite(ielts) && ielts >= 0 && ielts <= 9 ? ielts : null,
      toefl_score: Number.isFinite(toefl) && toefl >= 0 && toefl <= 120 ? toefl : null,
      extracurriculars: ecs,
    });
    navigate("/auth?mode=signup");
  };

  const handleNext = () => {
    if (!canNext) return;
    if (step === 4) {
      // run loading then result
      setStep(5);
      return;
    }
    setStep((step + 1) as typeof step);
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto">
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
        <div className="relative min-h-[460px] sm:min-h-[500px] p-6 sm:p-10">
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
                  <SelectGroup label="Qiziqish sohasi" options={FIELDS as readonly string[]} value={field} onChange={setField} />
                </div>
              </StepFrame>
            )}

            {step === 1 && (
              <StepFrame key="countries" title="Maqsadli mamlakatlar" subtitle="Qaysi mamlakatlardagi universitetlarni ko'zlayapsiz?">
                <div className="flex flex-wrap gap-2">
                  {TARGET_COUNTRIES.map(c => {
                    const active = countries.includes(c);
                    return (
                      <button
                        key={c}
                        onClick={() => toggleCountry(c)}
                        className={cn(
                          "rounded-full px-4 py-2 text-sm font-medium transition-all border inline-flex items-center gap-1.5",
                          active
                            ? "bg-foreground text-background border-foreground shadow-md"
                            : "bg-background/50 text-foreground border-border/60 hover:border-foreground/30"
                        )}
                      >
                        {active && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                        {c}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-4">{countries.length} ta tanlandi</p>
              </StepFrame>
            )}

            {step === 2 && (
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

            {step === 3 && (
              <StepFrame key="scores" title="Test natijalari" subtitle="Mavjud bo'lsa kiriting — bo'sh qoldirsangiz ham bo'ladi.">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
                  <ScoreInput kind="sat" label="SAT" placeholder="1450" value={scores.sat}
                    onChange={v => setScores(s => ({ ...s, sat: v }))} />
                  <ScoreInput kind="ielts" label="IELTS" placeholder="7.0" value={scores.ielts}
                    onChange={v => setScores(s => ({ ...s, ielts: v }))} />
                  <ScoreInput kind="toefl" label="TOEFL" placeholder="100" value={scores.toefl}
                    onChange={v => setScores(s => ({ ...s, toefl: v }))} />
                </div>
                <p className="text-xs text-muted-foreground mt-5 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-primary" />
                  Natijalaringiz reja va universitet tavsiyalarini aniqroq qiladi.
                </p>
              </StepFrame>
            )}

            {step === 4 && (
              <StepFrame key="ecs" title="Qo'shimcha faoliyat" subtitle="Akademik yutuqlardan tashqari nima bilan shug'ullanasiz?">
                <div className="space-y-4 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <input
                      value={ecInput}
                      onChange={e => setEcInput(e.target.value.slice(0, 200))}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addEc(ecInput); } }}
                      placeholder="Masalan: Robototexnika klubi prezidenti"
                      className="flex-1 rounded-full bg-background/60 border border-border/60 px-4 py-2.5 text-sm focus:outline-none focus:border-foreground/40 transition-colors"
                    />
                    <button
                      onClick={() => addEc(ecInput)}
                      disabled={!ecInput.trim() || ecs.length >= 10}
                      className="rounded-full bg-foreground text-background px-4 py-2.5 text-sm font-medium hover:opacity-90 transition disabled:opacity-30"
                    >
                      Qo'shish
                    </button>
                  </div>

                  {ecs.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {ecs.map(e => (
                        <span key={e} className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 ring-1 ring-border/60 px-3 py-1.5 text-sm">
                          {e}
                          <button onClick={() => setEcs(prev => prev.filter(x => x !== e))} className="text-muted-foreground hover:text-foreground">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Tezkor tanlov</div>
                    <div className="flex flex-wrap gap-1.5">
                      {EC_SUGGESTIONS.filter(s => !ecs.includes(s)).map(s => (
                        <button key={s} onClick={() => addEc(s)}
                          className="rounded-full text-xs px-3 py-1.5 bg-background/40 border border-border/60 hover:border-foreground/30 text-muted-foreground hover:text-foreground transition">
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </StepFrame>
            )}

            {step === 5 && (
              <StepFrame key="result" title="Sizga mos reja tayyor" subtitle={`${grade} · ${field} · ${tests.length} ta imtihon · ${countries.length} ta mamlakat`}>
                <ResultPanel tests={tests} countries={countries} field={field} ecs={ecs} onSignup={goToSignup} />
              </StepFrame>
            )}
          </AnimatePresence>
        </div>

        {/* Footer / nav */}
        <div className="flex items-center justify-between gap-3 px-6 sm:px-10 py-5 border-t border-border/50 bg-background/40">
          <button
            onClick={() => setStep(s => (s > 0 ? ((s - 1) as typeof s) : s))}
            disabled={step === 0 || step === 5}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:hover:text-muted-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Orqaga
          </button>

          {step < 4 && (
            <button
              onClick={handleNext}
              disabled={!canNext}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all",
                canNext
                  ? "bg-foreground text-background hover:opacity-90 shadow-md"
                  : "bg-foreground/10 text-muted-foreground cursor-not-allowed"
              )}
            >
              Davom etish
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {step === 4 && (
            <button
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium bg-foreground text-background hover:opacity-90 shadow-md transition-all"
            >
              <Sparkles className="w-4 h-4" />
              Tavsiyalarni olish
            </button>
          )}

          {step === 5 && (
            <button
              onClick={goToSignup}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium bg-foreground text-background hover:opacity-90 shadow-md transition-all"
            >
              Ro'yxatdan o'tish
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDemo;

/* ─────────────  SUBCOMPONENTS  ───────────── */

function Stepper({ step }: { step: number }) {
  const labels = ["Profil", "Mamlakat", "Imtihon", "Natija", "Faoliyat", "Reja"];
  return (
    <div className="hidden md:flex items-center gap-1.5">
      {labels.map((l, i) => (
        <div key={l} className="flex items-center gap-1.5">
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
              i === step
                ? "bg-foreground text-background"
                : i < step
                ? "bg-foreground/10 text-foreground"
                : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[9px]",
                i < step ? "bg-foreground/20" : i === step ? "bg-background/20" : "bg-foreground/5"
              )}
            >
              {i < step ? <Check className="w-2 h-2" strokeWidth={3} /> : i + 1}
            </span>
            {l}
          </div>
          {i < labels.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground/40" />}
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

function ScoreInput({
  kind, label, value, onChange, placeholder,
}: { kind: "sat" | "ielts" | "toefl"; label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  const sanitize = kind === "sat" ? sanitizeSatInput : kind === "ielts" ? sanitizeIeltsInput : sanitizeToeflInput;
  const normalize = kind === "sat" ? normalizeSatScore : kind === "ielts" ? normalizeIeltsScore : normalizeToeflScore;
  const hint = kind === "sat" ? "400–1600" : kind === "ielts" ? "0–9" : "0–120";
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-baseline justify-between">
        <span>{label}</span>
        <span className="text-[10px] text-muted-foreground/70 normal-case tracking-normal">{hint}</span>
      </div>
      <input
        type="text"
        inputMode={kind === "ielts" ? "decimal" : "numeric"}
        value={value}
        onChange={e => onChange(sanitize(e.target.value))}
        onBlur={() => {
          const n = normalize(value);
          onChange(n === null ? "" : String(n));
        }}
        placeholder={placeholder}
        className="w-full rounded-2xl bg-background/60 border border-border/60 px-4 py-3 text-base font-medium focus:outline-none focus:border-foreground/40 transition-colors"
      />
    </div>
  );
}

function ResultPanel({
  tests, countries, field, ecs, onSignup,
}: { tests: TestId[]; countries: string[]; field: string | null; ecs: string[]; onSignup: () => void }) {
  const recs = useMemo(() => {
    const map: Record<TestId, { title: string; items: string[]; icon: any; tone: string; iconColor: string }> = {
      sat:   { title: "SAT tayyorgarlik",   items: ["Math: Algebra & Functions", "Reading: Evidence-based", "Haftada 2 ta mock test"], icon: Target, tone: "bg-sky-500/10 ring-sky-500/20", iconColor: "text-sky-500" },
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
          transition={{ delay: i * 0.06 }}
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

      {(countries.length > 0 || field || ecs.length > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl border border-border/60 bg-background/50 backdrop-blur p-4 sm:p-5 flex items-start gap-4"
        >
          <div className="w-11 h-11 rounded-xl flex items-center justify-center ring-1 ring-inset shrink-0 bg-rose-500/10 ring-rose-500/20">
            <Globe className="w-5 h-5 text-rose-500" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-foreground">Universitet va profil tavsiyalari</h4>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-primary bg-primary/10 ring-1 ring-primary/20 rounded-full px-2 py-0.5">
                <Sparkles className="w-2.5 h-2.5" /> AI
              </span>
            </div>
            {field && (
              <div className="text-sm text-muted-foreground">
                <span className="text-foreground font-medium">{field}</span> sohasidagi top dasturlar
              </div>
            )}
            {countries.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {countries.slice(0, 6).map(c => (
                  <span key={c} className="text-xs rounded-full bg-foreground/5 ring-1 ring-border/60 px-2.5 py-1">{c}</span>
                ))}
                {countries.length > 6 && <span className="text-xs text-muted-foreground">+{countries.length - 6}</span>}
              </div>
            )}
            {ecs.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                {ecs.length} ta faoliyat profilingizga qo'shildi
              </div>
            )}
          </div>
        </motion.div>
      )}

      <motion.button
        onClick={onSignup}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="w-full mt-2 rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground p-5 flex items-center justify-between shadow-lg hover:shadow-xl transition-all group"
      >
        <div className="text-left">
          <div className="font-semibold text-base">Rejani saqlash uchun ro'yxatdan o'ting</div>
          <div className="text-xs text-primary-foreground/80 mt-0.5">Javoblaringiz profilingizga avtomatik ko'chiriladi</div>
        </div>
        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
      </motion.button>
    </div>
  );
}
