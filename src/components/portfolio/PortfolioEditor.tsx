import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Plus, Trash2, Eye, Copy, Upload, Loader2, Image as ImageIcon,
  User, Briefcase, Award, GraduationCap, Code2, Check, Globe, Share2, ExternalLink,
} from "lucide-react";
import {
  Portfolio, PortfolioProject,
  useMyPortfolio, useUpsertPortfolio,
  usePortfolioProjects, usePortfolioAchievements, usePortfolioEducation, usePortfolioSkills,
  Projects, Achievements, Education, Skills,
  uploadPortfolioImage,
} from "@/hooks/usePortfolio";
import { useAuth } from "@/lib/auth";
import { useSubscription } from "@/hooks/useSubscription";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { getPublicUrl } from "@/lib/publicUrl";
import {
  sanitizeSatInput, normalizeSatScore,
  sanitizeIeltsInput, normalizeIeltsScore,
  sanitizeToeflInput, normalizeToeflScore,
} from "@/lib/testScoreFormat";

const FREE_UPLOAD_LIMIT = 3;

const TABS = [
  { id: "basics", label: "Profile", icon: User },
  { id: "projects", label: "Projects", icon: Briefcase },
  { id: "achievements", label: "Awards", icon: Award },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "skills", label: "Skills", icon: Code2 },
] as const;

type TabId = typeof TABS[number]["id"];

const FONT_STACK = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', system-ui, sans-serif";

export function PortfolioEditor() {
  const { user } = useAuth();
  const { data: portfolio, isLoading } = useMyPortfolio();
  const upsert = useUpsertPortfolio();
  const { isPremium } = useSubscription();

  const [form, setForm] = useState<Partial<Portfolio>>({});
  const [tab, setTab] = useState<TabId>("basics");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (portfolio) setForm(portfolio);
  }, [portfolio]);

  const handleField = (k: keyof Portfolio, v: any) => setForm((s) => ({ ...s, [k]: v }));

  const save = (next?: Partial<Portfolio>) => {
    const payload = { ...form, ...next };
    if (!payload.username || payload.username.length < 3) {
      toast.error("Username kamida 3 ta belgi bo'lishi kerak");
      return;
    }
    if (!payload.display_name) {
      toast.error("Ismingizni kiriting");
      return;
    }
    upsert.mutate(payload as any);
  };

  const publishedUrl = portfolio?.is_published ? getPublicUrl(`/p/${portfolio.username}`) : null;

  const handleCopy = async () => {
    if (!publishedUrl) return;
    await navigator.clipboard.writeText(publishedUrl);
    setCopied(true);
    toast.success("Havola nusxalandi");
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-background text-foreground antialiased"
      style={{ fontFamily: FONT_STACK }}
    >
      <div className="mx-auto max-w-3xl px-6 py-12 md:py-16">
        {/* HEADER */}
        <motion.header
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-10 border-b border-border/60"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
              EduPath
            </p>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-[-0.025em] mt-1.5">
              Portfolio
            </h1>
            <p className="text-[14px] text-muted-foreground mt-2 max-w-md">
              Universitetlarga ko'rsatish uchun professional sahifa.
            </p>
          </div>
          {portfolio?.id && publishedUrl && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-border/70 bg-background text-[12.5px] font-medium text-foreground/90 hover:border-foreground/40 hover:bg-secondary/50 transition-all"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Nusxalandi" : "Link"}
              </button>
              <a
                href={publishedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-border/70 bg-background text-[12.5px] font-medium text-foreground/90 hover:border-foreground/40 hover:bg-secondary/50 transition-all"
              >
                <Eye className="w-3.5 h-3.5" /> Ko'rish
              </a>
              <button
                onClick={async () => {
                  if (navigator.share) {
                    try { await navigator.share({ url: publishedUrl, title: "Mening portfoliom" }); return; } catch {}
                  }
                  handleCopy();
                }}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-foreground text-background text-[12.5px] font-medium hover:bg-foreground/85 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" /> Ulashish
              </button>
            </div>
          )}
        </motion.header>

        {/* PUBLISH STATUS */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 flex items-center justify-between gap-4 px-5 py-4 rounded-2xl border border-border/60 bg-background"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className={`relative flex w-2 h-2 shrink-0 ${form.is_published ? "" : ""}`}>
              {form.is_published && (
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-50 animate-ping" />
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${form.is_published ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-medium tracking-tight">
                {form.is_published ? "Nashr qilingan" : "Yashirin"}
              </p>
              <p className="text-[12px] text-muted-foreground truncate">
                {form.is_published && portfolio?.username
                  ? `edupath.uz/p/${portfolio.username}`
                  : "Faqat siz ko'rasiz"}
              </p>
            </div>
          </div>
          <Switch
            checked={!!form.is_published}
            onCheckedChange={(v) => { handleField("is_published", v); save({ is_published: v }); }}
            disabled={!portfolio?.id}
          />
        </motion.div>

        {/* TABS */}
        <div className="mt-10 -mx-1 px-1 overflow-x-auto">
          <div className="inline-flex items-center gap-1 p-1 rounded-full border border-border/60 bg-secondary/40 backdrop-blur">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = tab === t.id;
              const isDisabled = t.id !== "basics" && !portfolio?.id;
              return (
                <button
                  key={t.id}
                  onClick={() => !isDisabled && setTab(t.id)}
                  disabled={isDisabled}
                  className={`relative inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                    isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"
                  } ${isDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="portfolio-tab-pill"
                      className="absolute inset-0 rounded-full bg-background shadow-sm border border-border/70"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CONTENT */}
        <div className="mt-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {tab === "basics" && (
                <BasicsTab
                  form={form}
                  handleField={handleField}
                  save={save}
                  isPending={upsert.isPending}
                  isPremium={isPremium}
                />
              )}
              {tab === "projects" && (portfolio?.id ? <ProjectsSection portfolioId={portfolio.id} isPremium={isPremium} /> : <EmptyHint />)}
              {tab === "achievements" && (portfolio?.id ? <AchievementsSection portfolioId={portfolio.id} /> : <EmptyHint />)}
              {tab === "education" && (portfolio?.id ? <EducationSection portfolioId={portfolio.id} /> : <EmptyHint />)}
              {tab === "skills" && (portfolio?.id ? <SkillsSection portfolioId={portfolio.id} /> : <EmptyHint />)}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ─────────── primitives ─────────── */

function Group({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="py-8 first:pt-0 border-b border-border/60 last:border-b-0">
      <div className="grid md:grid-cols-[200px_1fr] gap-6 md:gap-10">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{title}</h2>
          {description && (
            <p className="text-[12.5px] text-muted-foreground mt-1 leading-relaxed">{description}</p>
          )}
        </div>
        <div className="space-y-4">{children}</div>
      </div>
    </section>
  );
}

function Field({ label, hint, children, optional }: { label: string; hint?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <div>
      <Label className="text-[12px] font-medium text-foreground/80 flex items-baseline gap-2">
        {label}
        {optional && <span className="text-[10.5px] text-muted-foreground font-normal">Ixtiyoriy</span>}
      </Label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="text-[11.5px] text-muted-foreground mt-1.5">{hint}</p>}
    </div>
  );
}

const inputClasses = "h-10 rounded-xl border-border/70 bg-background text-[14px] focus-visible:ring-1 focus-visible:ring-foreground/30 focus-visible:ring-offset-0 focus-visible:border-foreground/40";
const textareaClasses = "rounded-xl border-border/70 bg-background text-[14px] resize-none focus-visible:ring-1 focus-visible:ring-foreground/30 focus-visible:ring-offset-0 focus-visible:border-foreground/40";

/* ─────────── BASICS ─────────── */

function BasicsTab({ form, handleField, save, isPending, isPremium }: {
  form: Partial<Portfolio>;
  handleField: (k: keyof Portfolio, v: any) => void;
  save: () => void;
  isPending: boolean;
  isPremium: boolean;
}) {
  return (
    <div className="rounded-3xl border border-border/60 bg-background px-6 md:px-10 divide-y divide-border/60">
      <Group title="Identity" description="Ommaviy username va asosiy ismingiz.">
        <Field label="Username" hint="3-30 belgi: kichik harf, raqam, dash">
          <div className={`flex items-center ${inputClasses} px-3 focus-within:border-foreground/40 focus-within:ring-1 focus-within:ring-foreground/30`}>
            <span className="text-[13px] text-muted-foreground select-none">edupath.uz/p/</span>
            <Input
              value={form.username || ""}
              onChange={(e) => handleField("username", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="aziz-karimov"
              maxLength={30}
              className="border-0 bg-transparent h-9 px-1 focus-visible:ring-0 focus-visible:ring-offset-0 text-[14px]"
            />
          </div>
        </Field>
        <Field label="Full name">
          <Input className={inputClasses} value={form.display_name || ""} onChange={(e) => handleField("display_name", e.target.value)} placeholder="Aziz Karimov" maxLength={100} />
        </Field>
        <Field label="Headline" optional hint="Bir qatorda kim ekanligingiz">
          <Input className={inputClasses} value={form.headline || ""} onChange={(e) => handleField("headline", e.target.value)} placeholder="Future Computer Scientist · SAT 1480" maxLength={120} />
        </Field>
        <Field label="Bio" optional>
          <Textarea className={textareaClasses} value={form.bio || ""} onChange={(e) => handleField("bio", e.target.value)} placeholder="O'zingiz haqida..." rows={4} maxLength={500} />
          <p className="text-[11px] text-muted-foreground mt-1 text-right tabular-nums">{(form.bio || "").length}/500</p>
        </Field>
      </Group>

      <Group title="Details" description="Joylashuv, bitirish yili va yo'nalish.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Location" optional>
            <Input className={inputClasses} value={form.location || ""} onChange={(e) => handleField("location", e.target.value)} placeholder="Toshkent, O'zbekiston" />
          </Field>
          <Field label="Class of" optional>
            <Input className={inputClasses} type="number" value={form.graduation_year || ""} onChange={(e) => handleField("graduation_year", parseInt(e.target.value) || null)} placeholder="2026" />
          </Field>
        </div>
        <Field label="Intended major" optional>
          <Input className={inputClasses} value={form.intended_major || ""} onChange={(e) => handleField("intended_major", e.target.value)} placeholder="Computer Science" />
        </Field>
      </Group>

      <Group title="Test scores" description="SAT, IELTS, TOEFL natijalari.">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ScoreInput kind="sat" label="SAT" value={form.sat_score} onChange={(v) => handleField("sat_score", v)} placeholder="1480" />
          <ScoreInput kind="ielts" label="IELTS" value={form.ielts_score} onChange={(v) => handleField("ielts_score", v)} placeholder="7.5" />
          <ScoreInput kind="toefl" label="TOEFL" value={form.toefl_score} onChange={(v) => handleField("toefl_score", v)} placeholder="105" />
        </div>
      </Group>

      <Group title="Contact" description="Aloqa kanallari va ijtimoiy linklar.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email" optional>
            <Input className={inputClasses} value={form.email_public || ""} onChange={(e) => handleField("email_public", e.target.value)} placeholder="aziz@example.com" />
          </Field>
          <Field label="LinkedIn" optional>
            <Input className={inputClasses} value={form.linkedin_url || ""} onChange={(e) => handleField("linkedin_url", e.target.value)} placeholder="https://linkedin.com/in/..." />
          </Field>
          <Field label="GitHub" optional>
            <Input className={inputClasses} value={form.github_url || ""} onChange={(e) => handleField("github_url", e.target.value)} placeholder="https://github.com/..." />
          </Field>
          <Field label="Telegram" optional>
            <Input className={inputClasses} value={form.telegram_url || ""} onChange={(e) => handleField("telegram_url", e.target.value)} placeholder="https://t.me/..." />
          </Field>
        </div>
        <Field label="Website" optional>
          <Input className={inputClasses} value={form.website_url || ""} onChange={(e) => handleField("website_url", e.target.value)} placeholder="https://yoursite.com" />
        </Field>
      </Group>

      <Group title="Photos" description="Avatar va cover image.">
        <ImageUploadField
          label="Avatar"
          value={form.avatar_url || ""}
          onChange={(v) => handleField("avatar_url", v)}
          currentUploads={countOwnUploads(form)}
          isPremium={isPremium}
        />
        <ImageUploadField
          label="Cover image"
          value={form.cover_image_url || ""}
          onChange={(v) => handleField("cover_image_url", v)}
          currentUploads={countOwnUploads(form)}
          isPremium={isPremium}
        />
      </Group>

      <div className="py-8 flex items-center justify-end gap-3">
        <p className="text-[12px] text-muted-foreground mr-auto">O'zgarishlar saqlanmaguncha amalga oshmaydi.</p>
        <Button
          onClick={save}
          disabled={isPending}
          className="rounded-full bg-foreground text-background hover:bg-foreground/85 px-5 h-9 text-[13px] font-medium"
        >
          {isPending ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : null}
          Saqlash
        </Button>
      </div>
    </div>
  );
}

function ScoreInput({ kind, label, value, onChange, placeholder }: {
  kind: "sat" | "ielts" | "toefl";
  label: string;
  value: any;
  onChange: (v: number | null) => void;
  placeholder: string;
}) {
  const sanitize = kind === "sat" ? sanitizeSatInput : kind === "ielts" ? sanitizeIeltsInput : sanitizeToeflInput;
  const normalize = kind === "sat" ? normalizeSatScore : kind === "ielts" ? normalizeIeltsScore : normalizeToeflScore;
  const max = kind === "sat" ? "1600" : kind === "ielts" ? "9.0" : "120";
  // Local string state lets users type intermediate values like "7." without losing focus.
  const [text, setText] = useState<string>(value !== null && value !== undefined && value !== "" ? String(value) : "");
  useEffect(() => {
    setText(value !== null && value !== undefined && value !== "" ? String(value) : "");
  }, [value]);
  return (
    <div className="rounded-2xl border border-border/60 bg-background px-4 py-3.5">
      <div className="flex items-baseline justify-between mb-1.5">
        <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">{label}</p>
        <p className="text-[10.5px] text-muted-foreground tabular-nums">/ {max}</p>
      </div>
      <Input
        type="text"
        inputMode={kind === "ielts" ? "decimal" : "numeric"}
        value={text}
        onChange={(e) => {
          const cleaned = sanitize(e.target.value);
          setText(cleaned);
          // Live update parent only with valid numbers; empty -> null
          if (cleaned === "" || cleaned.endsWith(".")) return;
          const n = normalize(cleaned);
          onChange(n);
        }}
        onBlur={() => {
          const n = normalize(text);
          setText(n === null ? "" : String(n));
          onChange(n);
        }}
        placeholder={placeholder}
        className="border-0 bg-transparent text-2xl font-semibold tracking-tight tabular-nums p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0"
      />
    </div>
  );
}

function EmptyHint() {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-background p-12 text-center">
      <p className="text-[13px] text-muted-foreground">
        Avval <span className="font-medium text-foreground">Profile</span> bo'limini to'ldiring va saqlang.
      </p>
    </div>
  );
}

function countOwnUploads(form: Partial<Portfolio>): number {
  let n = 0;
  if (form.avatar_url?.includes("portfolio-media")) n++;
  if (form.cover_image_url?.includes("portfolio-media")) n++;
  return n;
}

function ImageUploadField({ label, value, onChange, currentUploads, isPremium }: {
  label: string; value: string; onChange: (v: string) => void; currentUploads: number; isPremium: boolean;
}) {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Maks. 5 MB"); return; }
    if (!isPremium && currentUploads >= FREE_UPLOAD_LIMIT) {
      toast.error(`Free rejimda maks. ${FREE_UPLOAD_LIMIT} ta yuklash. Scholar oling.`);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadPortfolioImage(user.id, file);
      onChange(url);
      toast.success("Yuklandi");
    } catch (err: any) {
      toast.error(err?.message || "Yuklashda xato");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <Label className="text-[12px] font-medium text-foreground/80">{label}</Label>
        {!isPremium && (
          <span className="text-[10.5px] text-muted-foreground tabular-nums">{currentUploads}/{FREE_UPLOAD_LIMIT}</span>
        )}
      </div>
      <div className="flex gap-2">
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… yoki yuklang" className={inputClasses} />
        <Button asChild variant="outline" disabled={uploading} className="shrink-0 h-10 rounded-xl border-border/70">
          <label className="cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </Button>
      </div>
      {value && (
        <img src={value} alt={label} className="w-full max-h-44 object-cover rounded-xl border border-border/60 mt-3" />
      )}
    </div>
  );
}

/* ─────────── PROJECTS ─────────── */

function ProjectsSection({ portfolioId, isPremium }: { portfolioId: string; isPremium: boolean }) {
  const { data: items = [] } = usePortfolioProjects(portfolioId);
  const create = Projects.useCreate();
  const update = Projects.useUpdate();
  const del = Projects.useDelete();
  const { user } = useAuth();

  const add = () => {
    create.mutate({
      portfolio_id: portfolioId,
      title: "Yangi loyiha", description: "", role: "", impact_metrics: "",
      image_url: null, project_url: null, github_url: null, tags: [],
      start_date: null, end_date: null, is_ongoing: false, order_index: items.length,
    } as any);
  };

  return (
    <div className="space-y-4">
      <ListHeader title="Projects" count={items.length} onAdd={add} addLabel="Loyiha qo'shish" />
      <div className="space-y-3">
        {items.map((item) => (
          <ProjectCard
            key={item.id}
            item={item}
            onUpdate={(p) => update.mutate({ id: item.id, ...p } as any)}
            onDelete={() => del.mutate({ id: item.id, portfolio_id: portfolioId })}
            userId={user!.id}
            isPremium={isPremium}
            uploadCount={items.filter(i => i.image_url?.includes("portfolio-media")).length}
          />
        ))}
        {items.length === 0 && <EmptyState text="Hali loyiha yo'q" />}
      </div>
    </div>
  );
}

function ProjectCard({ item, onUpdate, onDelete, userId, isPremium, uploadCount }: {
  item: PortfolioProject; onUpdate: (p: Partial<PortfolioProject>) => void; onDelete: () => void; userId: string; isPremium: boolean; uploadCount: number;
}) {
  const [local, setLocal] = useState(item);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Maks. 5 MB"); return; }
    if (!isPremium && uploadCount >= FREE_UPLOAD_LIMIT) { toast.error(`Free: maks. ${FREE_UPLOAD_LIMIT} rasm`); return; }
    setUploading(true);
    try {
      const url = await uploadPortfolioImage(userId, file);
      setLocal({ ...local, image_url: url });
      onUpdate({ image_url: url });
    } catch (err: any) { toast.error(err?.message || "Xato"); }
    finally { setUploading(false); }
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-background p-5 space-y-3">
      <div className="flex justify-between items-start gap-2">
        <Input value={local.title} onChange={(e) => setLocal({ ...local, title: e.target.value })} onBlur={() => onUpdate({ title: local.title })} placeholder="Loyiha nomi" className={`${inputClasses} font-semibold`} />
        <Button variant="ghost" size="icon" onClick={onDelete} className="shrink-0 h-9 w-9 rounded-full hover:bg-rose-500/10 hover:text-rose-500">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
      <Textarea value={local.description} onChange={(e) => setLocal({ ...local, description: e.target.value })} onBlur={() => onUpdate({ description: local.description })} placeholder="Loyiha tavsifi…" rows={3} maxLength={1000} className={textareaClasses} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Input value={local.role} onChange={(e) => setLocal({ ...local, role: e.target.value })} onBlur={() => onUpdate({ role: local.role })} placeholder="Rol (Founder, Lead…)" className={inputClasses} />
        <Input value={local.impact_metrics} onChange={(e) => setLocal({ ...local, impact_metrics: e.target.value })} onBlur={() => onUpdate({ impact_metrics: local.impact_metrics })} placeholder="Natija (500+ users, $10K)" className={inputClasses} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Input value={local.project_url || ""} onChange={(e) => setLocal({ ...local, project_url: e.target.value })} onBlur={() => onUpdate({ project_url: local.project_url })} placeholder="Sayt URL" className={inputClasses} />
        <Input value={local.github_url || ""} onChange={(e) => setLocal({ ...local, github_url: e.target.value })} onBlur={() => onUpdate({ github_url: local.github_url })} placeholder="GitHub URL" className={inputClasses} />
      </div>
      <Input value={local.tags.join(", ")} onChange={(e) => setLocal({ ...local, tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) })} onBlur={() => onUpdate({ tags: local.tags })} placeholder="Teglar (React, AI, Mobile)" className={inputClasses} />
      <div className="flex gap-2">
        <Input value={local.image_url || ""} onChange={(e) => setLocal({ ...local, image_url: e.target.value })} onBlur={() => onUpdate({ image_url: local.image_url })} placeholder="Rasm URL yoki yuklang" className={inputClasses} />
        <Button asChild variant="outline" disabled={uploading} className="shrink-0 h-10 rounded-xl border-border/70">
          <label className="cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </Button>
      </div>
      {local.image_url && (
        <img src={local.image_url} alt={local.title} className="w-full max-h-40 object-cover rounded-xl border border-border/60" />
      )}
    </div>
  );
}

/* ─────────── ACHIEVEMENTS ─────────── */

function AchievementsSection({ portfolioId }: { portfolioId: string }) {
  const { data: items = [] } = usePortfolioAchievements(portfolioId);
  const create = Achievements.useCreate();
  const update = Achievements.useUpdate();
  const del = Achievements.useDelete();

  const add = () => create.mutate({ portfolio_id: portfolioId, title: "Yangi yutuq", organization: "", date_received: null, description: "", certificate_url: null, order_index: items.length } as any);

  return (
    <div className="space-y-4">
      <ListHeader title="Awards" count={items.length} onAdd={add} addLabel="Yutuq qo'shish" />
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-border/60 bg-background p-5 space-y-2">
            <div className="flex gap-2">
              <Input defaultValue={item.title} onBlur={(e) => update.mutate({ id: item.id, title: e.target.value } as any)} placeholder="Yutuq nomi" className={`${inputClasses} font-semibold`} />
              <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })} className="shrink-0 h-9 w-9 rounded-full hover:bg-rose-500/10 hover:text-rose-500">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input defaultValue={item.organization} onBlur={(e) => update.mutate({ id: item.id, organization: e.target.value } as any)} placeholder="Tashkilot" className={inputClasses} />
              <Input type="date" defaultValue={item.date_received || ""} onBlur={(e) => update.mutate({ id: item.id, date_received: e.target.value || null } as any)} className={inputClasses} />
            </div>
            <Textarea defaultValue={item.description} onBlur={(e) => update.mutate({ id: item.id, description: e.target.value } as any)} placeholder="Tavsif" rows={2} className={textareaClasses} />
            <Input defaultValue={item.certificate_url || ""} onBlur={(e) => update.mutate({ id: item.id, certificate_url: e.target.value || null } as any)} placeholder="Sertifikat URL (ixtiyoriy)" className={inputClasses} />
          </div>
        ))}
        {items.length === 0 && <EmptyState text="Hali yutuq yo'q" />}
      </div>
    </div>
  );
}

/* ─────────── EDUCATION ─────────── */

function EducationSection({ portfolioId }: { portfolioId: string }) {
  const { data: items = [] } = usePortfolioEducation(portfolioId);
  const create = Education.useCreate();
  const update = Education.useUpdate();
  const del = Education.useDelete();

  const add = () => create.mutate({ portfolio_id: portfolioId, school_name: "Maktab nomi", degree: "", field: "", start_year: null, end_year: null, is_current: false, gpa: "", achievements: "", order_index: items.length } as any);

  return (
    <div className="space-y-4">
      <ListHeader title="Education" count={items.length} onAdd={add} addLabel="Ta'lim qo'shish" />
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-border/60 bg-background p-5 space-y-2">
            <div className="flex gap-2">
              <Input defaultValue={item.school_name} onBlur={(e) => update.mutate({ id: item.id, school_name: e.target.value } as any)} placeholder="Maktab/universitet" className={`${inputClasses} font-semibold`} />
              <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })} className="shrink-0 h-9 w-9 rounded-full hover:bg-rose-500/10 hover:text-rose-500">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input defaultValue={item.degree} onBlur={(e) => update.mutate({ id: item.id, degree: e.target.value } as any)} placeholder="Diplom (High School Diploma)" className={inputClasses} />
              <Input defaultValue={item.field} onBlur={(e) => update.mutate({ id: item.id, field: e.target.value } as any)} placeholder="Yo'nalish" className={inputClasses} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input type="number" defaultValue={item.start_year || ""} onBlur={(e) => update.mutate({ id: item.id, start_year: parseInt(e.target.value) || null } as any)} placeholder="Boshlangan" className={inputClasses} />
              <Input type="number" defaultValue={item.end_year || ""} onBlur={(e) => update.mutate({ id: item.id, end_year: parseInt(e.target.value) || null } as any)} placeholder="Tugagan" className={inputClasses} />
              <Input defaultValue={item.gpa} onBlur={(e) => update.mutate({ id: item.id, gpa: e.target.value } as any)} placeholder="GPA (4.0)" className={inputClasses} />
            </div>
            <Textarea defaultValue={item.achievements} onBlur={(e) => update.mutate({ id: item.id, achievements: e.target.value } as any)} placeholder="Yutuqlar, faoliyatlar…" rows={2} className={textareaClasses} />
          </div>
        ))}
        {items.length === 0 && <EmptyState text="Hali ta'lim ma'lumoti yo'q" />}
      </div>
    </div>
  );
}

/* ─────────── SKILLS ─────────── */

function SkillsSection({ portfolioId }: { portfolioId: string }) {
  const { data: items = [] } = usePortfolioSkills(portfolioId);
  const create = Skills.useCreate();
  const update = Skills.useUpdate();
  const del = Skills.useDelete();

  const categories = [
    { value: "technical", label: "Technical" },
    { value: "language", label: "Languages" },
    { value: "soft", label: "Soft skills" },
    { value: "certificate", label: "Certificates" },
  ];

  const add = (category: string) => create.mutate({ portfolio_id: portfolioId, name: "Yangi", category, proficiency: "", order_index: items.length } as any);

  return (
    <div className="rounded-3xl border border-border/60 bg-background px-6 md:px-10 divide-y divide-border/60">
      {categories.map((cat) => {
        const filtered = items.filter((i) => i.category === cat.value);
        return (
          <Group key={cat.value} title={cat.label} description={`${filtered.length} ta`}>
            <button
              onClick={() => add(cat.value)}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-border/70 bg-background text-[12.5px] font-medium text-foreground/90 hover:border-foreground/40 hover:bg-secondary/50 transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Qo'shish
            </button>
            <div className="space-y-2">
              {filtered.map((item) => (
                <div key={item.id} className="flex gap-2">
                  <Input defaultValue={item.name} onBlur={(e) => update.mutate({ id: item.id, name: e.target.value } as any)} placeholder="Nomi" className={inputClasses} />
                  <Input defaultValue={item.proficiency} onBlur={(e) => update.mutate({ id: item.id, proficiency: e.target.value } as any)} placeholder="Daraja" className={inputClasses} />
                  <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })} className="shrink-0 h-9 w-9 rounded-full hover:bg-rose-500/10 hover:text-rose-500">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="text-[12px] text-muted-foreground">Bo'sh</p>
              )}
            </div>
          </Group>
        );
      })}
    </div>
  );
}

/* ─────────── shared list bits ─────────── */

function ListHeader({ title, count, onAdd, addLabel }: { title: string; count: number; onAdd: () => void; addLabel: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <div className="flex items-baseline gap-2">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        <span className="text-[12px] text-muted-foreground tabular-nums">{count}</span>
      </div>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-foreground text-background text-[12.5px] font-medium hover:bg-foreground/85 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> {addLabel}
      </button>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-background p-10 text-center">
      <p className="text-[13px] text-muted-foreground">{text}</p>
    </div>
  );
}
