import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Target,
  GraduationCap,
  Award,
  Trophy,
  Lightbulb,
  CalendarDays,
  AlertTriangle,
  ArrowUpRight,
  Loader2,
  Zap,
  RefreshCw,
  Clock,
  Plus,
  ExternalLink,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useProfile } from "@/hooks/useProfile";
import {
  useGenerateRecommendation,
  useRecommendationReport,
  useRecommendationReports,
  useDeleteRecommendation,
  type RecommendationReport,
} from "@/hooks/useRecommendations";

// ---------- Intake form ----------

interface IntakeData {
  goal: string;
  target_majors: string;
  dream_universities: string;
  current_gpa: string;
  current_activities: string;
  awards: string;
  budget_usd_per_year: string;
  preferred_countries: string;
  interests: string;
  languages: string;
  graduation_year: string;
  time_per_week_hours: string;
  constraints: string;
}

const EMPTY_INTAKE: IntakeData = {
  goal: "",
  target_majors: "",
  dream_universities: "",
  current_gpa: "",
  current_activities: "",
  awards: "",
  budget_usd_per_year: "",
  preferred_countries: "",
  interests: "",
  languages: "",
  graduation_year: "",
  time_per_week_hours: "",
  constraints: "",
};

function IntakeForm({
  onSubmit,
  isSubmitting,
  initialData,
  onReset,
  prefillSource,
}: {
  onSubmit: (data: IntakeData) => void;
  isSubmitting: boolean;
  initialData?: IntakeData;
  onReset?: () => void;
  prefillSource?: string | null;
}) {
  const [data, setData] = useState<IntakeData>(initialData ?? EMPTY_INTAKE);
  // Sync if parent swaps the prefill (e.g. user clicked "use previous answers" after mount)
  useEffect(() => {
    if (initialData) setData(initialData);
  }, [initialData]);
  const required: (keyof IntakeData)[] = ["goal", "target_majors", "graduation_year"];
  const filledCount = Object.values(data).filter((v) => v.trim().length > 0).length;
  const totalFields = Object.keys(EMPTY_INTAKE).length;
  const completion = Math.round((filledCount / totalFields) * 100);
  const canSubmit = required.every((k) => data[k].trim().length > 0) && !isSubmitting;

  const set = (k: keyof IntakeData, v: string) => setData((d) => ({ ...d, [k]: v }));

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-border/40 bg-card/60 backdrop-blur-xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm font-medium text-muted-foreground">Forma to'liqligi</div>
          <div className="text-sm font-semibold tabular-nums">{completion}%</div>
      </div>

      {prefillSource && onReset && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 backdrop-blur-sm p-4 flex items-start gap-3">
          <RefreshCw className="h-4 w-4 text-primary mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium">Avvalgi javoblar yuklandi</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {prefillSource} tahlilidagi ma'lumotlar to'ldirildi. Kerakli joylarini o'zgartiring.
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="rounded-full text-xs h-8 shrink-0"
          >
            Tozalash
          </Button>
        </div>
      )}
        <Progress value={completion} className="h-1.5" />
        <p className="text-xs text-muted-foreground mt-3">
          Qancha ko'p ma'lumot bersangiz, tavsiyalar shuncha aniq bo'ladi. Maydonlarning ko'pi ixtiyoriy.
        </p>
      </div>

      <Field
        label="Asosiy maqsad *"
        placeholder="Masalan: 2027-yilda AQSH yoki Yevropa top-30 universitetiga to'liq stipendiya bilan kirish"
        value={data.goal}
        onChange={(v) => set("goal", v)}
        required
        long
      />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Yo'nalish / mutaxassislik *"
          placeholder="Computer Science, Economics, Pre-med…"
          value={data.target_majors}
          onChange={(v) => set("target_majors", v)}
          required
        />
        <Field
          label="Maktabni bitirish yili *"
          placeholder="2027"
          value={data.graduation_year}
          onChange={(v) => set("graduation_year", v)}
          required
        />
      </div>
      <Field
        label="Orzudagi universitetlar"
        placeholder="MIT, Stanford, ETH Zurich, NUS…"
        value={data.dream_universities}
        onChange={(v) => set("dream_universities", v)}
      />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Hozirgi GPA / o'rtacha baho"
          placeholder="3.85 / 4.0 yoki 5.0 / 5.0"
          value={data.current_gpa}
          onChange={(v) => set("current_gpa", v)}
        />
        <Field
          label="Bir haftadagi bo'sh vaqt (soat)"
          placeholder="15"
          value={data.time_per_week_hours}
          onChange={(v) => set("time_per_week_hours", v)}
        />
      </div>
      <Field
        long
        label="Hozirgi extracurriculars / faoliyatlar"
        placeholder="Maktab debate clubi prezidenti, IT olimpiada g'olibi, volontyorlik, startup…"
        value={data.current_activities}
        onChange={(v) => set("current_activities", v)}
      />
      <Field
        long
        label="Yutuqlar, mukofotlar, sertifikatlar"
        placeholder="Olimpiada medallari, hackathon, nashr etilgan ish, kurslar…"
        value={data.awards}
        onChange={(v) => set("awards", v)}
      />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Yillik byudjet (USD)"
          placeholder="0 (faqat full ride) / 10000 / cheklov yo'q"
          value={data.budget_usd_per_year}
          onChange={(v) => set("budget_usd_per_year", v)}
        />
        <Field
          label="Afzal davlatlar"
          placeholder="USA, Germany, Singapore…"
          value={data.preferred_countries}
          onChange={(v) => set("preferred_countries", v)}
        />
      </div>
      <Field
        long
        label="Qiziqishlar va ehtiroslar"
        placeholder="AI, climate, music, neurology, social impact…"
        value={data.interests}
        onChange={(v) => set("interests", v)}
      />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Tillar"
          placeholder="O'zbek, Rus, Ingliz (B2)…"
          value={data.languages}
          onChange={(v) => set("languages", v)}
        />
        <Field
          label="Cheklovlar / e'tiborga olinishi kerak"
          placeholder="Visa, oilaviy holat, sog'liq…"
          value={data.constraints}
          onChange={(v) => set("constraints", v)}
        />
      </div>

      <div className="sticky bottom-4 z-10">
        <Button
          size="lg"
          onClick={() => onSubmit(data)}
          disabled={!canSubmit}
          className={cn(
            "w-full h-14 rounded-full text-base font-semibold shadow-md",
            "bg-foreground text-background hover:opacity-90 transition-opacity"
          )}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Tahlil boshlanmoqda…
            </>
          ) : (
            <>
              Mening shaxsiy planimni yarating
            </>
          )}
        </Button>
        {!canSubmit && !isSubmitting && (
          <p className="text-xs text-muted-foreground text-center mt-2">
            * belgili maydonlarni to'ldiring
          </p>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  long,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  long?: boolean;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {long ? (
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="rounded-2xl bg-card/50 backdrop-blur-sm border-border/40 min-h-[88px]"
        />
      ) : (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="rounded-2xl bg-card/50 backdrop-blur-sm border-border/40 h-11"
        />
      )}
    </div>
  );
}

// ---------- Loading / progress view ----------

const RESEARCH_STAGES = [
  "Profilingizni chuqur tahlil qilmoqdaman…",
  "Sizga mos universitetlarni tanlamoqdaman…",
  "Stipendiyalar bazasini ko'zdan kechiryapman…",
  "Halqaro musobaqa va dasturlarni qidirmoqdaman…",
  "Sizga xos extracurricular strategiya tuzmoqdaman…",
  "12 oylik shaxsiy yo'l xaritasini yaratayapman…",
  "Manbalar va havolalarni tekshirayapman…",
];

function ResearchProgress({ status, error }: { status: string; error: string | null }) {
  const [stageIdx, setStageIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStageIdx((i) => (i + 1) % RESEARCH_STAGES.length), 3500);
    return () => clearInterval(t);
  }, []);

  if (status === "failed") {
    return (
      <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-8 text-center">
        <XCircle className="h-12 w-12 text-destructive mx-auto mb-3" />
        <h3 className="text-lg font-semibold mb-2">Tahlil yakunlanmadi</h3>
        <p className="text-sm text-muted-foreground">{error || "Texnik xatolik. Iltimos, qayta urinib ko'ring."}</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 text-center overflow-hidden relative">
      <div className="relative">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 ring-1 ring-primary/20 mb-6"
        >
          <Loader2 className="h-7 w-7 text-primary" />
        </motion.div>
        <h3 className="text-xl sm:text-2xl font-semibold tracking-tight mb-2">
          Chuqur tadqiqot davom etmoqda
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          Bu jarayon 1-3 daqiqa davom etishi mumkin. Sahifani ochiq qoldiring.
        </p>
        <AnimatePresence mode="wait">
          <motion.div
            key={stageIdx}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
            className="text-sm font-medium text-foreground/80"
          >
            {RESEARCH_STAGES[stageIdx]}
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex items-center justify-center gap-1.5">
          {RESEARCH_STAGES.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                i === stageIdx ? "w-8 bg-primary" : "w-1.5 bg-border"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Report view ----------

function ScoreRing({ value, label }: { value: number; label: string }) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const dash = (value / 100) * c;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-16 h-16">
        <svg className="w-full h-full -rotate-90">
          <circle cx="32" cy="32" r={r} stroke="currentColor" strokeWidth="4" fill="none" className="text-border/40" />
          <circle
            cx="32"
            cy="32"
            r={r}
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
            strokeDasharray={`${dash} ${c}`}
            strokeLinecap="round"
            className="text-primary transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums">
          {Math.round(value)}
        </div>
      </div>
      <div className="text-xs text-muted-foreground text-center">{label}</div>
    </div>
  );
}

function categoryColor(cat: string) {
  if (cat === "reach") return "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30";
  if (cat === "target") return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30";
  return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
}

function priorityDotColor(p: string) {
  const k = (p || "").toLowerCase();
  if (k === "critical") return "bg-rose-500";
  if (k === "high") return "bg-amber-500";
  return "bg-muted-foreground/40";
}
function priorityLabel(p: string) {
  const k = (p || "").toLowerCase();
  if (k === "critical") return "Muhim";
  if (k === "high") return "Yuqori";
  if (k === "medium") return "O'rta";
  if (k === "low") return "Past";
  return p;
}

function ReportView({ report }: { report: any }) {
  if (!report) return null;
  const score = report.profile_score ?? {};
  const universities = report.universities ?? [];
  const scholarships = report.scholarships ?? [];
  const competitions = report.competitions ?? [];
  const ecs = report.extracurricular_strategy ?? [];
  const roadmap = report.roadmap ?? [];
  const gaps = report.critical_gaps ?? [];
  const next7 = report.next_7_days ?? [];

  return (
    <div className="space-y-10">
      {/* Hero summary */}
      <Section icon={Target} title="Sizning shaxsiy tahlilingiz">
        <div className="rounded-3xl border border-border/40 bg-card/60 backdrop-blur-xl p-6 sm:p-8">
          <p className="text-base sm:text-lg leading-relaxed text-foreground/90 whitespace-pre-line">
            {report.student_summary}
          </p>
          {score.verdict && (
            <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-foreground/5 text-sm">
              <span className="font-medium">{score.verdict}</span>
            </div>
          )}
          <div className="mt-6 grid grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4">
            {[
              ["Akademik", score.academic],
              ["Faoliyat", score.extracurricular],
              ["Testlar", score.tests],
              ["Insholar", score.essays_readiness],
              ["Umumiy", score.overall],
            ].map(([label, value]) => (
              <ScoreRing key={label as string} label={label as string} value={Number(value) || 0} />
            ))}
          </div>
        </div>
      </Section>

      {/* Critical gaps + next 7 days */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Section icon={AlertTriangle} title="Eng muhim bo'shliqlar">
          <div className="space-y-3">
            {gaps.map((g: any, i: number) => (
              <div
                key={i}
                className="rounded-2xl border border-border/40 bg-card/50 backdrop-blur-sm p-4"
              >
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <div className="font-semibold text-sm">{g.gap}</div>
                  {g.fix_in_days && (
                    <Badge variant="secondary" className="rounded-full text-xs whitespace-nowrap">
                      ~{g.fix_in_days} kun
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{g.why_it_matters}</p>
              </div>
            ))}
          </div>
        </Section>
        <Section icon={Zap} title="Keyingi 7 kun">
          <div className="rounded-3xl border border-border bg-card p-5">
            <ol className="space-y-2.5">
              {next7.map((task: string, i: number) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <span className="leading-relaxed">{task}</span>
                </li>
              ))}
            </ol>
          </div>
        </Section>
      </div>

      {/* Universities */}
      <Section icon={GraduationCap} title={`Sizga mos universitetlar (${universities.length})`}>
        <div className="grid md:grid-cols-2 gap-4">
          {universities.map((u: any, i: number) => (
            <a
              key={i}
              href={u.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-3xl border border-border/40 bg-card/60 backdrop-blur-xl p-5 hover:border-foreground/30 hover:shadow-lg transition-all"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="font-semibold text-base leading-tight">{u.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{u.country}</div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
              </div>
              <div className="flex items-center gap-2 mb-3">
                <Badge className={cn("rounded-full text-xs border", categoryColor(u.category))} variant="outline">
                  {u.category}
                </Badge>
                <Badge variant="secondary" className="rounded-full text-xs tabular-nums">
                  ~{Math.round(u.chance_percent)}% kirish ehtimoli
                </Badge>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed mb-3">{u.why_match}</p>
              {u.key_programs?.length > 0 && (
                <div className="text-xs text-muted-foreground mb-2">
                  <span className="font-medium text-foreground/70">Dasturlar: </span>
                  {u.key_programs.join(", ")}
                </div>
              )}
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                {u.estimated_cost_usd && <span>💰 {u.estimated_cost_usd}</span>}
                {u.deadline && <span>📅 {u.deadline}</span>}
              </div>
              {u.financial_aid_notes && (
                <p className="mt-2 text-xs text-muted-foreground italic">{u.financial_aid_notes}</p>
              )}
            </a>
          ))}
        </div>
      </Section>

      {/* Scholarships */}
      <Section icon={Award} title={`Stipendiyalar (${scholarships.length})`}>
        <div className="grid md:grid-cols-2 gap-4">
          {scholarships.map((s: any, i: number) => (
            <a
              key={i}
              href={s.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-3xl border border-border/40 bg-card/60 backdrop-blur-xl p-5 hover:border-foreground/30 hover:shadow-lg transition-all"
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="font-semibold text-base leading-tight">{s.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.provider}</div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
              </div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {s.amount_usd && (
                  <Badge variant="secondary" className="rounded-full text-xs">
                    {s.amount_usd}
                  </Badge>
                )}
                {s.deadline && (
                  <Badge variant="outline" className="rounded-full text-xs">
                    📅 {s.deadline}
                  </Badge>
                )}
                <Badge className="rounded-full text-xs bg-primary/10 text-primary border-primary/20" variant="outline">
                  Mos: {Math.round(s.fit_score)}/100
                </Badge>
              </div>
              {s.eligibility && (
                <p className="text-sm text-foreground/80 leading-relaxed mb-2">{s.eligibility}</p>
              )}
              {s.tip && (
                <p className="text-xs text-muted-foreground italic border-l-2 border-primary/30 pl-3">
                  💡 {s.tip}
                </p>
              )}
            </a>
          ))}
        </div>
      </Section>

      {/* Competitions */}
      <Section icon={Trophy} title={`Musobaqa va dasturlar (${competitions.length})`}>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {competitions.map((c: any, i: number) => (
            <a
              key={i}
              href={c.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border border-border/40 bg-card/60 backdrop-blur-xl p-4 hover:border-foreground/30 hover:shadow-lg transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="font-semibold text-sm leading-tight">{c.name}</div>
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                <Badge variant="outline" className="rounded-full text-[10px] py-0">
                  {c.field}
                </Badge>
                {c.level && (
                  <Badge variant="secondary" className="rounded-full text-[10px] py-0">
                    {c.level}
                  </Badge>
                )}
                <Badge variant="outline" className="rounded-full text-[10px] py-0 bg-primary/5">
                  ⭐ {Math.round(c.prestige)}
                </Badge>
              </div>
              {c.deadline && (
                <div className="text-xs text-muted-foreground mb-1.5">📅 {c.deadline}</div>
              )}
              {c.why_for_you && (
                <p className="text-xs text-foreground/70 leading-relaxed">{c.why_for_you}</p>
              )}
            </a>
          ))}
        </div>
      </Section>

      {/* Extracurricular strategy */}
      <Section icon={Lightbulb} title="Sizning extracurricular strategiyangiz">
        <div className="space-y-4">
          {ecs.map((e: any, i: number) => (
            <div
              key={i}
              className="rounded-3xl border border-border/40 bg-card/60 backdrop-blur-xl p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="font-semibold text-base">{e.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{e.category}</div>
                </div>
                {e.time_per_week_hours && (
                  <Badge variant="secondary" className="rounded-full text-xs whitespace-nowrap">
                    ⏱ {e.time_per_week_hours}h/hafta
                  </Badge>
                )}
              </div>
              <p className="text-sm text-foreground/80 mb-3 leading-relaxed">
                <span className="font-medium text-foreground">Ta'sir: </span>
                {e.impact}
              </p>
              <div className="space-y-1.5">
                {(e.first_steps ?? []).map((step: string, j: number) => (
                  <div key={j} className="flex items-start gap-2 text-sm">
                    <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    <span className="leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>
              {e.resources?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {e.resources.map((r: any, k: number) => (
                    <a
                      key={k}
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-foreground/5 hover:bg-foreground/10 transition-colors"
                    >
                      {r.label}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Section>

      {/* Roadmap */}
      <Section icon={CalendarDays} title="Oy-oylik yo'l xaritasi">
        <div className="relative">
          <div className="absolute left-4 sm:left-5 top-2 bottom-2 w-px bg-gradient-to-b from-primary/40 via-border to-transparent" />
          <div className="space-y-4">
            {roadmap.map((m: any, i: number) => (
              <div key={i} className="relative pl-12 sm:pl-14">
                <div className="absolute left-0 top-2 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shadow-lg">
                  {i + 1}
                </div>
                <div className="rounded-2xl border border-border/40 bg-card/60 backdrop-blur-xl p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div>
                      <div className="font-semibold text-sm">{m.month_label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{m.focus}</div>
                    </div>
                    <Badge variant="secondary" className="rounded-full text-xs">
                      {(m.tasks ?? []).length} vazifa
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {(m.tasks ?? []).map((t: any, j: number) => (
                      <div key={j} className="flex items-start gap-3 text-sm group/task">
                        <span
                          className={cn(
                            "mt-1.5 h-1.5 w-1.5 rounded-full shrink-0",
                            priorityDotColor(t.priority)
                          )}
                          aria-hidden
                        />
                        <div className="flex-1 min-w-0">
                          <span className="leading-relaxed">{t.title}</span>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="uppercase tracking-wider">{priorityLabel(t.priority)}</span>
                            {t.estimated_hours && (
                              <>
                                <span aria-hidden>·</span>
                                <span>~{t.estimated_hours}h</span>
                              </>
                            )}
                            {t.related_link && (
                              <>
                                <span aria-hidden>·</span>
                                <a
                                  href={t.related_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-primary hover:underline"
                                >
                                  havola <ExternalLink className="h-3 w-3" />
                                </a>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Sources */}
      {report.sources?.length > 0 && (
        <Section icon={ExternalLink} title="Manbalar">
          <div className="rounded-3xl border border-border/40 bg-card/40 backdrop-blur-sm p-5">
            <div className="flex flex-wrap gap-2">
              {report.sources.map((s: any, i: number) => (
                <a
                  key={i}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-foreground/5 hover:bg-foreground/10 transition-colors"
                >
                  {s.label}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: any;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center gap-2.5 mb-4">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-foreground/5">
          <Icon className="h-4 w-4 text-foreground/70" />
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">{title}</h2>
      </div>
      {children}
    </motion.section>
  );
}

// ---------- Main tab ----------

const heroStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.08 } },
};

const heroRise = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
};

const HERO_FEATURES = [
  { icon: GraduationCap, label: "Universitetlar" },
  { icon: Award, label: "Stipendiyalar" },
  { icon: Trophy, label: "Musobaqalar" },
  { icon: CalendarDays, label: "12 oylik plan" },
];

export default function RecommendationsTab() {
  const { profile } = useProfile();
  const { data: reports, isLoading: reportsLoading } = useRecommendationReports();
  const generate = useGenerateRecommendation();
  const del = useDeleteRecommendation();
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "form" | "report">("list");
  const [prefill, setPrefill] = useState<{ data: IntakeData; sourceLabel: string } | null>(null);

  const { data: activeReport } = useRecommendationReport(activeReportId);

  // When generation just kicked off, jump to the new report
  useEffect(() => {
    if (generate.data?.id) {
      setActiveReportId(generate.data.id);
      setView("report");
    }
  }, [generate.data?.id]);

  const completedReports = useMemo(
    () => (reports ?? []).filter((r) => r.status === "completed"),
    [reports]
  );
  const pendingReports = useMemo(
    () => (reports ?? []).filter((r) => r.status !== "completed" && r.status !== "failed"),
    [reports]
  );

  const intakeToFormData = (intake: Record<string, unknown> | null | undefined): IntakeData => {
    const out = { ...EMPTY_INTAKE };
    if (!intake) return out;
    for (const key of Object.keys(EMPTY_INTAKE) as (keyof IntakeData)[]) {
      const v = (intake as any)[key];
      if (typeof v === "string") out[key] = v;
      else if (typeof v === "number") out[key] = String(v);
    }
    return out;
  };

  const openFormWithPrevious = (report: RecommendationReport) => {
    const formData = intakeToFormData(report.intake as Record<string, unknown>);
    const label =
      (report.intake as any)?.goal?.toString().slice(0, 40) ||
      new Date(report.created_at).toLocaleDateString("uz-UZ", { day: "numeric", month: "short" });
    setPrefill({ data: formData, sourceLabel: label });
    setActiveReportId(null);
    setView("form");
  };

  const openFreshForm = () => {
    setPrefill(null);
    setActiveReportId(null);
    setView("form");
  };

  const latestCompleted = completedReports[0];

  return (
    <div className="container-app max-w-7xl pb-20">

      {/* Top bar */}
      {view !== "list" && (
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setView("list");
              setActiveReportId(null);
            }}
            className="rounded-full"
          >
            ← Orqaga
          </Button>
          {activeReport?.status === "completed" && (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openFormWithPrevious(activeReport)}
                className="rounded-full"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Shu javoblar bilan qayta
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={openFreshForm}
                className="rounded-full"
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Yangi tahlil
              </Button>
            </div>
          )}
        </div>
      )}

      {/* List view */}
      {view === "list" && (
        <div className="space-y-8">
          {/* Hero */}
          <motion.div
            variants={heroStagger}
            initial="hidden"
            animate="show"
            className="group/hero rounded-3xl border border-border bg-card p-6 sm:p-10 relative overflow-hidden"
          >
            {/* Faded dotted grid — quiet editorial texture, not an AI glow */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-dots opacity-50 dark:opacity-[0.18] [mask-image:radial-gradient(130%_120%_at_88%_0%,black,transparent_68%)]"
            />
            {/* Single monochrome wash anchored to a corner (no rainbow mesh) */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-28 -top-28 h-72 w-72 rounded-full bg-foreground/[0.04] blur-3xl"
            />
            {/* Hairline that draws across the top edge on mount */}
            <motion.span
              aria-hidden
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
              className="pointer-events-none absolute inset-x-6 sm:inset-x-10 top-0 h-px origin-left bg-gradient-to-r from-transparent via-foreground/25 to-transparent"
            />

            <div className="relative grid gap-8 xl:grid-cols-[1.4fr,1fr] items-center">
              <div className="min-w-0">

                <motion.div
                  variants={heroRise}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-foreground/5 border border-border text-xs font-medium mb-4"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-primary motion-safe:animate-pulse-subtle" />
                  Chuqur tahlil
                </motion.div>
                <motion.h1
                  variants={heroRise}
                  className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3"
                >
                  Sizga moslashtirilgan tavsiyalar
                </motion.h1>
                <motion.p
                  variants={heroRise}
                  className="text-base text-muted-foreground leading-relaxed mb-6"
                >
                  Sizning to'liq profilingiz o'rganiladi va eng mos universitetlar, stipendiyalar,
                  musobaqalar va 12 oylik shaxsiy yo'l xaritasi tayyorlanadi. Bir necha daqiqa, lekin natijasi yillab xizmat qiladi.
                </motion.p>
                <motion.div variants={heroRise} className="flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    onClick={openFreshForm}
                    className="group/cta rounded-full bg-foreground text-background hover:bg-foreground/90"
                    disabled={generate.isPending}
                  >
                    <Plus className="h-4 w-4 mr-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:rotate-90" />
                    Yangi shaxsiy plan yarating
                  </Button>
                  {latestCompleted && (
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={() => openFormWithPrevious(latestCompleted)}
                      className="group/reuse rounded-full"
                      disabled={generate.isPending}
                    >
                      <RefreshCw className="h-4 w-4 mr-2 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/reuse:-rotate-180" />
                      Avvalgi javoblar bilan
                    </Button>
                  )}
                </motion.div>
              </div>
              <div className="hidden xl:grid grid-cols-2 gap-3">
                {HERO_FEATURES.map(({ icon: Icon, label }, i) => (
                  <motion.div
                    key={label}
                    variants={heroRise}
                    whileHover={{ y: -4 }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                    className="group/tile relative overflow-hidden rounded-2xl border border-border/60 bg-background/60 p-4 flex items-center gap-3 hover:border-foreground/25 hover:bg-background/80 transition-colors"
                  >
                    <span className="absolute right-3 top-2.5 font-mono text-[10px] tabular-nums text-muted-foreground/40 transition-colors group-hover/tile:text-muted-foreground/70">
                      0{i + 1}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/tile:scale-110 group-hover/tile:-rotate-3">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="text-sm font-medium leading-tight">{label}</div>
                  </motion.div>
                ))}
              </div>
            </div>

          </motion.div>

          {/* Pending */}
          {pendingReports.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-3">Davom etayotgan</h2>
              <div className="space-y-2">
                {pendingReports.map((r) => (
                  <ReportListItem
                    key={r.id}
                    report={r}
                    onOpen={() => {
                      setActiveReportId(r.id);
                      setView("report");
                    }}
                    onDelete={() => del.mutate(r.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Completed history */}
          {completedReports.length > 0 ? (
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-3">
                Avvalgi tahlillar ({completedReports.length})
              </h2>
              <div className="space-y-2">
                {completedReports.map((r) => (
                  <ReportListItem
                    key={r.id}
                    report={r}
                    onOpen={() => {
                      setActiveReportId(r.id);
                      setView("report");
                    }}
                    onDelete={() => del.mutate(r.id)}
                    onReuse={() => openFormWithPrevious(r)}
                  />
                ))}
              </div>
            </div>
          ) : (
            !reportsLoading &&
            pendingReports.length === 0 && (
              <div className="text-center py-12 text-sm text-muted-foreground">
                Hali tahlilingiz yo'q. Yuqoridagi tugma orqali boshlang.
              </div>
            )
          )}
        </div>
      )}

      {/* Form view */}
      {view === "form" && (
        <div className="max-w-3xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-2">
              O'zingiz haqingizda ayting
            </h1>
            <p className="text-muted-foreground">
              Bu ma'lumotlar AI'ga sizga aniq mos tavsiyalar berish uchun kerak. Hech kim ko'rmaydi.
            </p>
          </div>
          <IntakeForm
            isSubmitting={generate.isPending}
            initialData={prefill?.data}
            prefillSource={prefill?.sourceLabel ?? null}
            onReset={prefill ? () => setPrefill(null) : undefined}
            onSubmit={(data) => {
              const intake: Record<string, unknown> = {};
              for (const [k, v] of Object.entries(data)) {
                if (typeof v === "string" && v.trim()) intake[k] = v.trim();
              }
              generate.mutate(intake);
            }}
          />
        </div>
      )}

      {/* Report view */}
      {view === "report" && activeReport && (
        <div>
          {activeReport.status === "completed" && activeReport.report ? (
            <ReportView report={activeReport.report} />
          ) : (
            <ResearchProgress status={activeReport.status} error={activeReport.error_message} />
          )}
        </div>
      )}

      {view === "report" && !activeReport && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
    </div>
  );
}

function ReportListItem({
  report,
  onOpen,
  onDelete,
  onReuse,
}: {
  report: RecommendationReport;
  onOpen: () => void;
  onDelete: () => void;
  onReuse?: () => void;
}) {
  const date = new Date(report.created_at).toLocaleDateString("uz-UZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <div className="group flex items-center justify-between gap-3 rounded-2xl border border-border/40 bg-card/50 backdrop-blur-sm p-4 hover:border-foreground/30 transition-colors">
      <button onClick={onOpen} className="flex items-start gap-3 text-left flex-1 min-w-0">
        <div
          className={cn(
            "shrink-0 w-9 h-9 rounded-full flex items-center justify-center",
            report.status === "completed" && "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
            report.status === "failed" && "bg-rose-500/15 text-rose-600 dark:text-rose-400",
            (report.status === "researching" || report.status === "generating" || report.status === "pending") &&
              "bg-primary/15 text-primary"
          )}
        >
          {report.status === "completed" && <CheckCircle2 className="h-4 w-4" />}
          {report.status === "failed" && <XCircle className="h-4 w-4" />}
          {(report.status === "researching" ||
            report.status === "generating" ||
            report.status === "pending") && <Loader2 className="h-4 w-4 animate-spin" />}
        </div>
        <div className="min-w-0">
          <div className="font-medium text-sm truncate">
            {report.summary?.slice(0, 80) ||
              (report.intake as any)?.goal?.toString().slice(0, 80) ||
              "Shaxsiy tavsiyalar"}
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
            <Clock className="h-3 w-3" />
            {date}
            <span>·</span>
            <span className="capitalize">{report.status}</span>
          </div>
        </div>
      </button>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {onReuse && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onReuse();
            }}
            className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded-full hover:bg-foreground/5 inline-flex items-center gap-1"
            title="Shu javoblar bilan yangi tahlil"
          >
            <RefreshCw className="h-3 w-3" />
            Qayta ishlatish
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="text-xs text-muted-foreground hover:text-destructive px-2"
        >
          O'chirish
        </button>
      </div>
    </div>
  );
}
