import { useState, useEffect } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { motion, AnimatePresence } from "framer-motion";
import {
  useApprovedTarmoqProfiles,
  useApprovedTarmoqProjects,
  useMyTarmoqProfile,
  useMyTarmoqProjects,
  useSubmitTarmoqProfile,
  useSubmitTarmoqProject,
  useTarmoqConsent,
  type TarmoqProfile,
  type TarmoqProject,
} from "@/hooks/useTarmoq";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Users, Rocket, Shield, Send, CheckCircle2, Clock, XCircle, Plus, ShieldCheck } from "lucide-react";

type Tab = "people" | "projects";

/* ============================ Clean form primitives ============================
   Quiet inputs — no brutalist border, no bouncy ease. Aligned with Lug'at.    */
const fieldInput =
  "flex h-11 w-full rounded-2xl border border-border bg-card px-4 py-2 text-[14px] text-foreground " +
  "placeholder:text-muted-foreground/70 " +
  "focus-visible:outline-none focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/20 " +
  "hover:border-border/80 disabled:cursor-not-allowed disabled:opacity-50 " +
  "transition-colors duration-150";

const fieldTextarea =
  "flex min-h-[88px] w-full rounded-2xl border border-border bg-card px-4 py-3 text-[14px] text-foreground " +
  "placeholder:text-muted-foreground/70 " +
  "focus-visible:outline-none focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/20 " +
  "hover:border-border/80 disabled:cursor-not-allowed disabled:opacity-50 " +
  "transition-colors duration-150 resize-y";

export default function TarmoqPage() {
  useSEO({
    title: "Tarmoq — EduPath",
    description: "EduPath talabalar tarmog'i: hamfikrlar va loyihalar bilan tanishing",
  });

  const { hasConsented, isReady, accept } = useTarmoqConsent();
  const [tab, setTab] = useState<Tab>("people");
  const [submitOpen, setSubmitOpen] = useState(false);

  // Avoid flashing the consent gate while the initial query is still loading.
  if (!isReady) {
    return (
      <SidebarLayout>
        <div className="container-app max-w-6xl py-[clamp(1.5rem,4vw,2.5rem)]">
          <div className="h-8 w-40 rounded-lg bg-muted/60 animate-pulse mb-3" />
          <div className="h-4 w-72 rounded bg-muted/40 animate-pulse" />
        </div>
      </SidebarLayout>
    );
  }

  if (!hasConsented) {
    return (
      <SidebarLayout>
        <ConsentGate onAccept={() => accept.mutate()} loading={accept.isPending} />
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="container-app max-w-6xl py-[clamp(1.5rem,4vw,2.5rem)]">
        {/* Header — title hidden on mobile, button centered */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
        >
          <div className="hidden sm:block">
            <h1 className="text-headline mb-1.5">Tarmoq</h1>
            <p className="text-sm text-muted-foreground">
              Hamfikr talabalar va loyihalar bilan tanishing
            </p>
          </div>
          <Button
            onClick={() => setSubmitOpen(true)}
            className="h-10 rounded-full font-semibold gap-1.5 mx-auto sm:mx-0"
          >
            <Plus className="h-4 w-4" strokeWidth={2.6} />
            {tab === "people" ? "Profilingizni yuboring" : "Loyiha yuborish"}
          </Button>
        </motion.div>

        {/* Tabs — centered on mobile */}
        <div className="mb-6 flex sm:block justify-center">
          <div className="inline-flex h-10 items-center rounded-full border border-border/60 bg-card/50 p-1">
            <TabBtn active={tab === "people"} onClick={() => setTab("people")} icon={Users}>
              Odamlar
            </TabBtn>
            <TabBtn active={tab === "projects"} onClick={() => setTab("projects")} icon={Rocket}>
              Loyihalar
            </TabBtn>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {tab === "people" ? (
            <motion.div key="people" {...fadeIn}>
              <PeopleTab />
            </motion.div>
          ) : (
            <motion.div key="projects" {...fadeIn}>
              <ProjectsTab />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <SubmitDialog open={submitOpen} onOpenChange={setSubmitOpen} initialTab={tab} />
    </SidebarLayout>
  );
}

const fadeIn = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.2 },
};

function TabBtn({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Users;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 h-8 px-4 rounded-full text-[13px] font-semibold tracking-tight transition-colors",
        active
          ? "bg-primary text-primary-foreground shadow-xs"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
      {children}
    </button>
  );
}

/* ============================= CONSENT GATE ============================= */
function ConsentGate({ onAccept, loading }: { onAccept: () => void; loading: boolean }) {
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="container-app max-w-2xl py-[clamp(1.5rem,4vw,3rem)] px-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-3xl border border-border/60 bg-card p-6 sm:p-8"
      >
        <div className="flex items-center gap-3 sm:gap-4 mb-5">
          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Shield className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-tight">
              Tarmoqqa qo'shilish
            </h1>
            <p className="text-[13px] sm:text-sm text-muted-foreground leading-snug mt-0.5">
              Davom etishdan oldin shartlarga rozilik bering
            </p>
          </div>
        </div>

        <ul className="grid gap-2.5 sm:gap-3 mb-5">
          <Bullet>Ma'lumotlaringiz tasdiqlangach <b>ommaviy</b> ko'rinadi.</Bullet>
          <Bullet>Faqat <b>haqiqiy</b> ma'lumot yuboring — spam rad etiladi.</Bullet>
          <Bullet>Tanishuv natijasidagi oqibatlar uchun <b>EduPath javobgar emas</b>.</Bullet>
          <Bullet>Tahrir yoki o'chirish uchun <b>@edupath_support</b>'ga yozing.</Bullet>
        </ul>

        <label className="flex items-start gap-3 rounded-2xl border border-border/60 p-3.5 sm:p-4 cursor-pointer hover:bg-foreground/[0.02] transition-colors">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-primary shrink-0"
          />
          <span className="text-[13.5px] sm:text-sm leading-snug">
            O'qib chiqdim va shartlarga roziman.
          </span>
        </label>

        <Button
          onClick={onAccept}
          disabled={!agreed || loading}
          className="w-full mt-4 h-12 rounded-full font-semibold text-[14px]"
        >
          {loading ? "Yuklanmoqda..." : "Roziman va davom etaman"}
        </Button>
      </motion.div>
    </div>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5 text-[13.5px] sm:text-sm leading-relaxed">
      <CheckCircle2 className="h-4 w-4 sm:h-[18px] sm:w-[18px] text-primary mt-0.5 shrink-0" strokeWidth={2.4} />
      <span className="text-foreground/85">{children}</span>
    </li>
  );
}

/* ============================= PEOPLE TAB ============================= */
function PeopleTab() {
  const { data: profiles, isLoading } = useApprovedTarmoqProfiles();
  const { data: myProfile } = useMyTarmoqProfile();

  return (
    <div className="space-y-5">
      {myProfile && myProfile.status !== "approved" && (
        <MyStatusCard kind="profile" status={myProfile.status} notes={myProfile.admin_notes} />
      )}

      {isLoading ? (
        <SkeletonGrid />
      ) : !profiles?.length ? (
        <EmptyState kind="people" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profiles.map((p) => (
            <PersonCard key={p.id} profile={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function PersonCard({ profile }: { profile: TarmoqProfile }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      whileHover={{ y: -2 }}
      className="group rounded-2xl border border-border/60 bg-card p-5 hover:border-primary/60 transition-colors"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="h-12 w-12 rounded-full bg-secondary border border-border/60 flex items-center justify-center overflow-hidden shrink-0">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.display_name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-base font-semibold text-muted-foreground">
              {profile.display_name.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold tracking-tight truncate">{profile.display_name}</h3>
            <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" strokeWidth={2.6} />
          </div>
          {profile.grade && (
            <div className="text-[11.5px] text-muted-foreground">{profile.grade}</div>
          )}
        </div>
      </div>

      {profile.interests.length > 0 && <Chips items={profile.interests} tone="muted" />}
      {profile.skills.length > 0 && (
        <div className="mt-2">
          <Chips items={profile.skills} tone="accent" />
        </div>
      )}

      {profile.experience && (
        <p className="mt-3 text-[12.5px] text-muted-foreground line-clamp-3 leading-relaxed">
          <span className="font-semibold text-foreground">Tajriba: </span>
          {profile.experience}
        </p>
      )}
      {profile.goals && (
        <p className="mt-2 text-[12.5px] text-muted-foreground line-clamp-2 leading-relaxed">
          <span className="font-semibold text-foreground">Maqsad: </span>
          {profile.goals}
        </p>
      )}

      <a
        href={`https://t.me/${profile.telegram_username}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-foreground/[0.04] hover:bg-primary hover:text-primary-foreground text-[12px] font-semibold transition-colors"
      >
        <Send className="h-3 w-3" strokeWidth={2.6} />
        @{profile.telegram_username}
      </a>
    </motion.div>
  );
}

/* ============================= PROJECTS TAB ============================= */
function ProjectsTab() {
  const { data: projects, isLoading } = useApprovedTarmoqProjects();
  const { data: myProjects } = useMyTarmoqProjects();
  const pending = myProjects?.filter((p) => p.status !== "approved") ?? [];

  return (
    <div className="space-y-5">
      {pending.map((p) => (
        <MyStatusCard key={p.id} kind="project" status={p.status} notes={p.admin_notes} title={p.title} />
      ))}

      {isLoading ? (
        <SkeletonGrid />
      ) : !projects?.length ? (
        <EmptyState kind="projects" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project }: { project: TarmoqProject }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      whileHover={{ y: -2 }}
      className="group rounded-2xl border border-border/60 bg-card p-5 hover:border-primary/60 transition-colors"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="h-11 w-11 rounded-2xl bg-primary/[0.08] flex items-center justify-center shrink-0 text-xl">
          {project.cover_emoji || "🚀"}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold tracking-tight leading-snug">{project.title}</h3>
          {project.category && (
            <div className="text-[11.5px] text-muted-foreground mt-0.5">{project.category}</div>
          )}
        </div>
      </div>

      <p className="text-[13px] text-muted-foreground line-clamp-4 leading-relaxed mb-3">
        {project.description}
      </p>

      {project.needed_roles.length > 0 && (
        <div className="mb-3">
          <div className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-muted-foreground mb-1.5">
            Kerakli rollar
          </div>
          <Chips items={project.needed_roles} tone="accent" />
        </div>
      )}

      <a
        href={`https://t.me/${project.contact_telegram}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-[12px] font-semibold transition-colors"
      >
        <Send className="h-3 w-3" strokeWidth={2.6} />
        Qo'shilish — @{project.contact_telegram}
      </a>
    </motion.div>
  );
}

/* ============================= SHARED ============================= */
function Chips({ items, tone }: { items: string[]; tone: "muted" | "accent" }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.slice(0, 8).map((t) => (
        <span
          key={t}
          className={cn(
            "inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-medium",
            tone === "accent"
              ? "bg-primary/[0.08] text-primary"
              : "bg-foreground/[0.05] text-muted-foreground"
          )}
        >
          {t}
        </span>
      ))}
    </div>
  );
}

function MyStatusCard({
  kind,
  status,
  notes,
  title,
}: {
  kind: "profile" | "project";
  status: "pending" | "approved" | "rejected";
  notes?: string | null;
  title?: string;
}) {
  const cfg = {
    pending: { Icon: Clock, label: "Ko'rib chiqilmoqda", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30" },
    approved: { Icon: CheckCircle2, label: "Tasdiqlangan", tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" },
    rejected: { Icon: XCircle, label: "Rad etilgan", tone: "bg-destructive/10 text-destructive border-destructive/30" },
  }[status];
  const Icon = cfg.Icon;
  return (
    <div className={cn("rounded-2xl border p-4 flex items-start gap-3", cfg.tone)}>
      <Icon className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={2.2} />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold">
          {kind === "profile" ? "Profilingiz" : `Loyiha: ${title}`} — {cfg.label}
        </div>
        {notes && <div className="text-[12px] mt-1 opacity-90">{notes}</div>}
        {status === "rejected" && (
          <div className="text-[11.5px] mt-1 opacity-80">
            O'zgartirish va qayta yuborish uchun @edupath_support'ga yozing.
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ kind }: { kind: "people" | "projects" }) {
  return (
    <div className="rounded-3xl border border-dashed border-border/60 bg-card/30 p-10 text-center">
      <div className="text-base font-semibold tracking-tight mb-1">
        {kind === "people" ? "Hozircha hech kim yo'q" : "Hozircha loyiha yo'q"}
      </div>
      <div className="text-sm text-muted-foreground">
        Birinchi bo'ling — yuqoridagi tugma orqali yuboring.
      </div>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="rounded-2xl border border-border/60 bg-card/30 p-5 h-48 animate-pulse" />
      ))}
    </div>
  );
}

/* ============================= SUBMIT DIALOG ============================= */
function SubmitDialog({
  open,
  onOpenChange,
  initialTab,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialTab: Tab;
}) {
  const [kind, setKind] = useState<Tab>(initialTab);

  // Sync with the tab the user opened from each time the dialog opens.
  useEffect(() => {
    if (open) setKind(initialTab);
  }, [open, initialTab]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border-border/60 bg-card p-6 shadow-xl sm:rounded-3xl gap-3"
      >
        <DialogHeader className="text-left space-y-1">
          <DialogTitle className="text-lg font-semibold tracking-[-0.02em]">
            {kind === "people" ? "Profilingizni yuboring" : "Loyiha yuboring"}
          </DialogTitle>
          <DialogDescription className="text-[12.5px] text-muted-foreground leading-snug">
            Admin ko'rib chiqqach tasdiqlanadi. Tahrirlash uchun @edupath_support'ga yozing.
          </DialogDescription>
        </DialogHeader>

        <div className="inline-flex h-9 items-center rounded-full border border-border/60 bg-secondary/40 p-1 self-start">
          <TabBtn active={kind === "people"} onClick={() => setKind("people")} icon={Users}>
            Odam
          </TabBtn>
          <TabBtn active={kind === "projects"} onClick={() => setKind("projects")} icon={Rocket}>
            Loyiha
          </TabBtn>
        </div>

        {kind === "people" ? (
          <ProfileForm onDone={() => onOpenChange(false)} />
        ) : (
          <ProjectForm onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProfileForm({ onDone }: { onDone: () => void }) {
  const { data: existing } = useMyTarmoqProfile();
  const submit = useSubmitTarmoqProfile();
  const [form, setForm] = useState({
    display_name: "",
    telegram_username: "",
    grade: "",
    interests: "",
    skills: "",
    experience: "",
    goals: "",
  });

  if (existing) {
    return (
      <div className="text-sm text-muted-foreground py-4">
        Sizning profilingiz allaqachon yuborilgan ({existing.status}). O'zgartirish uchun @edupath_support'ga yozing.
        <DialogFooter className="mt-4">
          <Button onClick={onDone} variant="outline" className="rounded-full">Yopish</Button>
        </DialogFooter>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit.mutate(
      {
        display_name: form.display_name.trim(),
        telegram_username: form.telegram_username.trim(),
        grade: form.grade.trim() || undefined,
        interests: form.interests.split(",").map((s) => s.trim()).filter(Boolean),
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        experience: form.experience.trim() || undefined,
        goals: form.goals.trim() || undefined,
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="Ism *" required>
        <input className={fieldInput} value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={60} required />
      </Field>
      <Field label="Telegram username * (@ yo'q)" required>
        <input
          className={fieldInput}
          value={form.telegram_username}
          onChange={(e) => setForm({ ...form, telegram_username: e.target.value.replace(/^@/, "") })}
          placeholder="masalan: alimov_ali"
          pattern="[A-Za-z0-9_]{4,32}"
          required
        />
      </Field>
      <Field label="Sinf / kurs">
        <input className={fieldInput} value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="masalan: 11-sinf yoki 2-kurs" />
      </Field>
      <Field label="Qiziqishlar (vergul bilan)">
        <input className={fieldInput} value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} placeholder="dasturlash, dizayn, sport" />
      </Field>
      <Field label="Ko'nikmalar (vergul bilan)">
        <input className={fieldInput} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Python, Figma, ingliz tili" />
      </Field>
      <Field label="Tajriba">
        <textarea className={fieldTextarea} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} maxLength={1000} rows={3} />
      </Field>
      <Field label="Maqsadlar">
        <textarea className={fieldTextarea} value={form.goals} onChange={(e) => setForm({ ...form, goals: e.target.value })} maxLength={1000} rows={3} />
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} className="rounded-full">Bekor</Button>
        <Button type="submit" disabled={submit.isPending} className="rounded-full">
          {submit.isPending ? "Yuborilmoqda..." : "Yuborish"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ProjectForm({ onDone }: { onDone: () => void }) {
  const submit = useSubmitTarmoqProject();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    needed_roles: "",
    contact_telegram: "",
    cover_emoji: "🚀",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit.mutate(
      {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category.trim() || undefined,
        needed_roles: form.needed_roles.split(",").map((s) => s.trim()).filter(Boolean),
        contact_telegram: form.contact_telegram.trim(),
        cover_emoji: form.cover_emoji || "🚀",
      },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="Loyiha nomi *" required>
        <input className={fieldInput} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={120} required />
      </Field>
      <Field label="Tavsif * (kamida 20 belgi)" required>
        <textarea
          className={fieldTextarea}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          minLength={20}
          maxLength={2000}
          rows={5}
          required
        />
      </Field>
      <Field label="Kategoriya">
        <input className={fieldInput} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="ta'lim, startap, ijtimoiy..." />
      </Field>
      <Field label="Kerakli rollar (vergul bilan)">
        <input className={fieldInput} value={form.needed_roles} onChange={(e) => setForm({ ...form, needed_roles: e.target.value })} placeholder="dasturchi, dizayner, mentor" />
      </Field>
      <Field label="Telegram aloqa * (@ yo'q)" required>
        <input
          className={fieldInput}
          value={form.contact_telegram}
          onChange={(e) => setForm({ ...form, contact_telegram: e.target.value.replace(/^@/, "") })}
          pattern="[A-Za-z0-9_]{4,32}"
          required
        />
      </Field>
      <Field label="Emoji">
        <input className={fieldInput} value={form.cover_emoji} onChange={(e) => setForm({ ...form, cover_emoji: e.target.value })} maxLength={4} />
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} className="rounded-full">Bekor</Button>
        <Button type="submit" disabled={submit.isPending} className="rounded-full">
          {submit.isPending ? "Yuborilmoqda..." : "Yuborish"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Field({ label, required: _required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[12px] font-semibold tracking-tight">{label}</Label>
      {children}
    </div>
  );
}
