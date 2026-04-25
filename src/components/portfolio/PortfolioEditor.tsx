import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Plus, Trash2, Eye, Copy, Upload, Loader2, Image as ImageIcon, Sparkles,
  User, Briefcase, Award, GraduationCap, Code2, Check, Globe, Share2,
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

const FREE_UPLOAD_LIMIT = 3;

const TABS = [
  { id: "basics", label: "Asosiy", icon: User },
  { id: "projects", label: "Loyihalar", icon: Briefcase },
  { id: "achievements", label: "Yutuqlar", icon: Award },
  { id: "education", label: "Ta'lim", icon: GraduationCap },
  { id: "skills", label: "Ko'nikmalar", icon: Code2 },
] as const;

type TabId = typeof TABS[number]["id"];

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
      <div className="relative min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Ambient background */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[480px] h-[480px] rounded-full bg-primary/10 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 -right-40 w-[420px] h-[420px] rounded-full bg-violet-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/4 w-[380px] h-[380px] rounded-full bg-rose-500/5 blur-[120px]" />
      <div className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle,hsl(var(--foreground)/0.05)_1px,transparent_1px)] [background-size:28px_28px] opacity-40" />

      <div className="container max-w-5xl mx-auto py-8 px-4 space-y-6 relative">
        {/* HERO HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-background/70 backdrop-blur-xl p-6 md:p-8"
        >
          <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="inline-flex w-12 h-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-violet-500/10 ring-1 ring-primary/20 shrink-0">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-primary font-bold">EduPath Portfolio</p>
                <h1
                  className="text-3xl md:text-4xl font-black tracking-tight mt-1 leading-none"
                  style={{ fontFamily: "Space Grotesk, sans-serif" }}
                >
                  Portfolio Builder
                </h1>
                <p className="text-sm text-muted-foreground mt-2 max-w-md">
                  Universitetlarga ko'rsatish uchun chiroyli portfolio yarating va dunyo bilan ulashing.
                </p>
              </div>
            </div>
            {portfolio?.id && publishedUrl && (
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={handleCopy} className="rounded-full gap-1.5 backdrop-blur">
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Link
                </Button>
                <Button asChild variant="outline" size="sm" className="rounded-full gap-1.5 backdrop-blur">
                  <a href={publishedUrl} target="_blank" rel="noopener noreferrer">
                    <Eye className="w-3.5 h-3.5" /> Ko'rish
                  </a>
                </Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    if (navigator.share) {
                      try { await navigator.share({ url: publishedUrl, title: "Mening portfoliom" }); return; } catch {}
                    }
                    handleCopy();
                  }}
                  className="rounded-full gap-1.5 bg-gradient-to-r from-primary to-violet-500 text-primary-foreground shadow-lg shadow-primary/25"
                >
                  <Share2 className="w-3.5 h-3.5" /> Ulashish
                </Button>
              </div>
            )}
          </div>
        </motion.div>

        {/* PUBLISH STATUS */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className={`relative overflow-hidden rounded-2xl border backdrop-blur-md p-5 transition-all ${
            form.is_published
              ? "border-emerald-500/30 bg-emerald-500/5"
              : "border-border/60 bg-background/60"
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className={`inline-flex w-10 h-10 items-center justify-center rounded-xl ring-1 shrink-0 ${
                form.is_published
                  ? "bg-emerald-500/15 ring-emerald-500/30 text-emerald-600"
                  : "bg-muted/60 ring-border text-muted-foreground"
              }`}>
                <Globe className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm tracking-tight">
                  {form.is_published ? "Portfolio nashr qilingan" : "Portfolio yashirin"}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {form.is_published
                    ? `Hamma ko'ra oladi · edupath.uz/p/${portfolio?.username}`
                    : "Faqat siz ko'rasiz. Yoqing va ulashing."}
                </p>
              </div>
            </div>
            <Switch
              checked={!!form.is_published}
              onCheckedChange={(v) => { handleField("is_published", v); save({ is_published: v }); }}
              disabled={!portfolio?.id}
            />
          </div>
        </motion.div>

        {/* SEGMENTED TABS */}
        <div className="flex gap-1.5 p-1.5 rounded-2xl border border-border/60 bg-background/60 backdrop-blur-md overflow-x-auto">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = tab === t.id;
            const isDisabled = t.id !== "basics" && !portfolio?.id;
            return (
              <button
                key={t.id}
                onClick={() => !isDisabled && setTab(t.id)}
                disabled={isDisabled}
                className={`relative flex items-center gap-2 px-3.5 md:px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                  isActive ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                } ${isDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="portfolio-tab-active"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary to-violet-500 shadow-md shadow-primary/25"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* CONTENT */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="space-y-4"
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
  );
}

/* ─────────── Glass Section primitive ─────────── */
function GlassSection({ title, icon: Icon, children, accent = "primary" }: {
  title: string; icon: any; children: React.ReactNode; accent?: "primary" | "violet" | "rose" | "amber";
}) {
  const tones = {
    primary: "from-primary/15 to-primary/5 ring-primary/20 text-primary",
    violet: "from-violet-500/15 to-violet-500/5 ring-violet-500/20 text-violet-500",
    rose: "from-rose-500/15 to-rose-500/5 ring-rose-500/20 text-rose-500",
    amber: "from-amber-500/15 to-amber-500/5 ring-amber-500/20 text-amber-600",
  };
  return (
    <section className="rounded-2xl border border-border/60 bg-background/60 backdrop-blur-md overflow-hidden">
      <header className="flex items-center gap-3 px-5 md:px-6 py-4 border-b border-border/50">
        <div className={`inline-flex w-9 h-9 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ${tones[accent]}`}>
          <Icon className="w-4.5 h-4.5" />
        </div>
        <h2 className="font-black tracking-tight text-base uppercase" style={{ fontFamily: "Space Grotesk" }}>
          {title}
        </h2>
      </header>
      <div className="p-5 md:p-6 space-y-4">{children}</div>
    </section>
  );
}

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <Label className="text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
      {children}{required && <span className="text-rose-500 ml-0.5">*</span>}
    </Label>
  );
}

/* ─────────── BASICS TAB ─────────── */
function BasicsTab({ form, handleField, save, isPending, isPremium }: {
  form: Partial<Portfolio>;
  handleField: (k: keyof Portfolio, v: any) => void;
  save: () => void;
  isPending: boolean;
  isPremium: boolean;
}) {
  return (
    <div className="space-y-4">
      <GlassSection title="Identifikatsiya" icon={User} accent="primary">
        <div>
          <FieldLabel required>Username</FieldLabel>
          <div className="flex items-center gap-2 mt-1.5 rounded-xl border border-border/60 bg-background/60 backdrop-blur focus-within:border-primary/50 transition-colors">
            <span className="text-sm text-muted-foreground pl-3 select-none">edupath.uz/p/</span>
            <Input
              value={form.username || ""}
              onChange={(e) => handleField("username", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="aziz-karimov"
              maxLength={30}
              className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-0"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1.5">3-30 belgi: kichik harf, raqam, dash</p>
        </div>
        <div>
          <FieldLabel required>To'liq ism</FieldLabel>
          <Input className="mt-1.5 rounded-xl bg-background/60 backdrop-blur" value={form.display_name || ""} onChange={(e) => handleField("display_name", e.target.value)} placeholder="Aziz Karimov" maxLength={100} />
        </div>
        <div>
          <FieldLabel>Headline (kasbiy mavqe)</FieldLabel>
          <Input className="mt-1.5 rounded-xl bg-background/60 backdrop-blur" value={form.headline || ""} onChange={(e) => handleField("headline", e.target.value)} placeholder="Future Computer Scientist · SAT 1480" maxLength={120} />
        </div>
        <div>
          <FieldLabel>Bio</FieldLabel>
          <Textarea className="mt-1.5 rounded-xl bg-background/60 backdrop-blur resize-none" value={form.bio || ""} onChange={(e) => handleField("bio", e.target.value)} placeholder="O'zingiz haqida qisqacha..." rows={4} maxLength={500} />
          <p className="text-xs text-muted-foreground mt-1 text-right">{(form.bio || "").length}/500</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel>Joylashuv</FieldLabel>
            <Input className="mt-1.5 rounded-xl bg-background/60 backdrop-blur" value={form.location || ""} onChange={(e) => handleField("location", e.target.value)} placeholder="Toshkent, O'zbekiston" />
          </div>
          <div>
            <FieldLabel>Bitirish yili</FieldLabel>
            <Input className="mt-1.5 rounded-xl bg-background/60 backdrop-blur" type="number" value={form.graduation_year || ""} onChange={(e) => handleField("graduation_year", parseInt(e.target.value) || null)} placeholder="2026" />
          </div>
        </div>
        <div>
          <FieldLabel>Maqsad mutaxassislik</FieldLabel>
          <Input className="mt-1.5 rounded-xl bg-background/60 backdrop-blur" value={form.intended_major || ""} onChange={(e) => handleField("intended_major", e.target.value)} placeholder="Computer Science" />
        </div>
      </GlassSection>

      <GlassSection title="Test natijalari" icon={Sparkles} accent="violet">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ScoreInput label="SAT" value={form.sat_score} onChange={(v) => handleField("sat_score", v)} placeholder="1480" />
          <ScoreInput label="IELTS" value={form.ielts_score} onChange={(v) => handleField("ielts_score", v)} placeholder="7.5" step="0.5" parser={parseFloat} />
          <ScoreInput label="TOEFL" value={form.toefl_score} onChange={(v) => handleField("toefl_score", v)} placeholder="105" />
        </div>
      </GlassSection>

      <GlassSection title="Aloqa va linklar" icon={Globe} accent="rose">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LinkField label="Email (ochiq)" value={form.email_public || ""} onChange={(v) => handleField("email_public", v)} placeholder="aziz@example.com" />
          <LinkField label="LinkedIn" value={form.linkedin_url || ""} onChange={(v) => handleField("linkedin_url", v)} placeholder="https://linkedin.com/in/..." />
          <LinkField label="GitHub" value={form.github_url || ""} onChange={(v) => handleField("github_url", v)} placeholder="https://github.com/..." />
          <LinkField label="Telegram" value={form.telegram_url || ""} onChange={(v) => handleField("telegram_url", v)} placeholder="https://t.me/..." />
          <div className="sm:col-span-2">
            <LinkField label="Veb-sayt" value={form.website_url || ""} onChange={(v) => handleField("website_url", v)} placeholder="https://yoursite.com" />
          </div>
        </div>
      </GlassSection>

      <GlassSection title="Rasmlar" icon={ImageIcon} accent="amber">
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
      </GlassSection>

      <Button
        onClick={save}
        disabled={isPending}
        size="lg"
        className="w-full rounded-2xl bg-gradient-to-r from-primary to-violet-500 text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-shadow"
      >
        {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
        Saqlash
      </Button>
    </div>
  );
}

function ScoreInput({ label, value, onChange, placeholder, step, parser = parseInt }: {
  label: string; value: any; onChange: (v: number | null) => void; placeholder: string; step?: string; parser?: (s: string) => number;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/60 backdrop-blur p-3">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-bold mb-1.5">{label}</p>
      <Input
        type="number"
        step={step}
        value={value || ""}
        onChange={(e) => onChange(parser(e.target.value) || null)}
        placeholder={placeholder}
        className="border-0 bg-transparent text-2xl font-black p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0"
        style={{ fontFamily: "Space Grotesk" }}
      />
    </div>
  );
}

function LinkField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <Input className="mt-1.5 rounded-xl bg-background/60 backdrop-blur" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function EmptyHint() {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-background/40 backdrop-blur-md p-10 text-center">
      <div className="inline-flex w-12 h-12 items-center justify-center rounded-2xl bg-muted/60 mb-4">
        <Sparkles className="w-5 h-5 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">
        Avval <span className="font-bold text-foreground">"Asosiy"</span> bo'limini to'ldiring va saqlang. Shundan keyin bu bo'lim ochiladi.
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
      toast.error(`Free rejimda maks. ${FREE_UPLOAD_LIMIT} ta yuklash. Premium oling.`);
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
    <div className="rounded-xl border border-border/60 bg-background/60 backdrop-blur p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <FieldLabel>{label}</FieldLabel>
        {!isPremium && (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 py-0.5 rounded-full bg-muted/60">
            {currentUploads}/{FREE_UPLOAD_LIMIT}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://... yoki yuklang" className="rounded-lg bg-background/80" />
        <Button asChild variant="outline" disabled={uploading} className="shrink-0 rounded-lg">
          <label className="cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </Button>
      </div>
      {value && (
        <img src={value} alt={label} className="w-full max-h-48 object-cover rounded-lg border border-border/60" />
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
    <GlassSection title="Loyihalar" icon={Briefcase} accent="primary">
      <Button onClick={add} className="w-full rounded-xl bg-gradient-to-r from-primary to-violet-500 text-primary-foreground shadow-lg shadow-primary/20">
        <Plus className="w-4 h-4 mr-2" /> Loyiha qo'shish
      </Button>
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
        {items.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-6">Hali loyiha yo'q</p>
        )}
      </div>
    </GlassSection>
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
    <div className="rounded-xl border border-border/60 bg-background/80 backdrop-blur p-4 space-y-3 hover:border-primary/40 transition-colors">
      <div className="flex justify-between items-start gap-2">
        <Input value={local.title} onChange={(e) => setLocal({ ...local, title: e.target.value })} onBlur={() => onUpdate({ title: local.title })} placeholder="Loyiha nomi" className="font-bold rounded-lg" />
        <Button variant="ghost" size="icon" onClick={onDelete} className="shrink-0 hover:bg-rose-500/10 hover:text-rose-500">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
      <Textarea value={local.description} onChange={(e) => setLocal({ ...local, description: e.target.value })} onBlur={() => onUpdate({ description: local.description })} placeholder="Loyiha tavsifi..." rows={3} maxLength={1000} className="rounded-lg resize-none" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Input value={local.role} onChange={(e) => setLocal({ ...local, role: e.target.value })} onBlur={() => onUpdate({ role: local.role })} placeholder="Rol (Founder, Lead, ...)" className="rounded-lg" />
        <Input value={local.impact_metrics} onChange={(e) => setLocal({ ...local, impact_metrics: e.target.value })} onBlur={() => onUpdate({ impact_metrics: local.impact_metrics })} placeholder="Natija (500+ users, $10K)" className="rounded-lg" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Input value={local.project_url || ""} onChange={(e) => setLocal({ ...local, project_url: e.target.value })} onBlur={() => onUpdate({ project_url: local.project_url })} placeholder="Sayt URL" className="rounded-lg" />
        <Input value={local.github_url || ""} onChange={(e) => setLocal({ ...local, github_url: e.target.value })} onBlur={() => onUpdate({ github_url: local.github_url })} placeholder="GitHub URL" className="rounded-lg" />
      </div>
      <Input value={local.tags.join(", ")} onChange={(e) => setLocal({ ...local, tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) })} onBlur={() => onUpdate({ tags: local.tags })} placeholder="Teglar (React, AI, Mobile)" className="rounded-lg" />
      <div className="flex gap-2">
        <Input value={local.image_url || ""} onChange={(e) => setLocal({ ...local, image_url: e.target.value })} onBlur={() => onUpdate({ image_url: local.image_url })} placeholder="Rasm URL yoki yuklang" className="rounded-lg" />
        <Button asChild variant="outline" disabled={uploading} className="shrink-0 rounded-lg">
          <label className="cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </Button>
      </div>
      {local.image_url && (
        <img src={local.image_url} alt={local.title} className="w-full max-h-40 object-cover rounded-lg border border-border/60" />
      )}
      {local.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {local.tags.map((t) => <Badge key={t} variant="secondary" className="rounded-full text-xs">{t}</Badge>)}
        </div>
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
    <GlassSection title="Yutuqlar" icon={Award} accent="amber">
      <Button onClick={add} className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-lg shadow-amber-500/20">
        <Plus className="w-4 h-4 mr-2" /> Yutuq qo'shish
      </Button>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-border/60 bg-background/80 backdrop-blur p-4 space-y-2 hover:border-amber-400/40 transition-colors">
            <div className="flex gap-2">
              <Input defaultValue={item.title} onBlur={(e) => update.mutate({ id: item.id, title: e.target.value } as any)} placeholder="Yutuq nomi" className="font-bold rounded-lg" />
              <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })} className="hover:bg-rose-500/10 hover:text-rose-500">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input defaultValue={item.organization} onBlur={(e) => update.mutate({ id: item.id, organization: e.target.value } as any)} placeholder="Tashkilot" className="rounded-lg" />
              <Input type="date" defaultValue={item.date_received || ""} onBlur={(e) => update.mutate({ id: item.id, date_received: e.target.value || null } as any)} className="rounded-lg" />
            </div>
            <Textarea defaultValue={item.description} onBlur={(e) => update.mutate({ id: item.id, description: e.target.value } as any)} placeholder="Tavsif" rows={2} className="rounded-lg resize-none" />
            <Input defaultValue={item.certificate_url || ""} onBlur={(e) => update.mutate({ id: item.id, certificate_url: e.target.value || null } as any)} placeholder="Sertifikat URL (ixtiyoriy)" className="rounded-lg" />
          </div>
        ))}
        {items.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">Hali yutuq yo'q</p>}
      </div>
    </GlassSection>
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
    <GlassSection title="Ta'lim" icon={GraduationCap} accent="violet">
      <Button onClick={add} className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-primary text-primary-foreground shadow-lg shadow-violet-500/20">
        <Plus className="w-4 h-4 mr-2" /> Ta'lim qo'shish
      </Button>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-border/60 bg-background/80 backdrop-blur p-4 space-y-2 hover:border-violet-500/40 transition-colors">
            <div className="flex gap-2">
              <Input defaultValue={item.school_name} onBlur={(e) => update.mutate({ id: item.id, school_name: e.target.value } as any)} placeholder="Maktab/universitet" className="font-bold rounded-lg" />
              <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })} className="hover:bg-rose-500/10 hover:text-rose-500">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input defaultValue={item.degree} onBlur={(e) => update.mutate({ id: item.id, degree: e.target.value } as any)} placeholder="Diplom (High School Diploma)" className="rounded-lg" />
              <Input defaultValue={item.field} onBlur={(e) => update.mutate({ id: item.id, field: e.target.value } as any)} placeholder="Yo'nalish" className="rounded-lg" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input type="number" defaultValue={item.start_year || ""} onBlur={(e) => update.mutate({ id: item.id, start_year: parseInt(e.target.value) || null } as any)} placeholder="Boshlangan" className="rounded-lg" />
              <Input type="number" defaultValue={item.end_year || ""} onBlur={(e) => update.mutate({ id: item.id, end_year: parseInt(e.target.value) || null } as any)} placeholder="Tugagan" className="rounded-lg" />
              <Input defaultValue={item.gpa} onBlur={(e) => update.mutate({ id: item.id, gpa: e.target.value } as any)} placeholder="GPA (4.0)" className="rounded-lg" />
            </div>
            <Textarea defaultValue={item.achievements} onBlur={(e) => update.mutate({ id: item.id, achievements: e.target.value } as any)} placeholder="Yutuqlar, faoliyatlar..." rows={2} className="rounded-lg resize-none" />
          </div>
        ))}
        {items.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">Hali ta'lim ma'lumoti yo'q</p>}
      </div>
    </GlassSection>
  );
}

/* ─────────── SKILLS ─────────── */
function SkillsSection({ portfolioId }: { portfolioId: string }) {
  const { data: items = [] } = usePortfolioSkills(portfolioId);
  const create = Skills.useCreate();
  const update = Skills.useUpdate();
  const del = Skills.useDelete();

  const categories: Array<{ value: string; label: string; accent: "primary" | "violet" | "rose" | "amber" }> = [
    { value: "technical", label: "Texnik", accent: "primary" },
    { value: "language", label: "Til", accent: "violet" },
    { value: "soft", label: "Soft skill", accent: "rose" },
    { value: "certificate", label: "Sertifikat", accent: "amber" },
  ];

  const add = (category: string) => create.mutate({ portfolio_id: portfolioId, name: "Yangi", category, proficiency: "", order_index: items.length } as any);

  return (
    <div className="space-y-4">
      {categories.map((cat) => {
        const filtered = items.filter((i) => i.category === cat.value);
        return (
          <GlassSection key={cat.value} title={cat.label} icon={Code2} accent={cat.accent}>
            <Button onClick={() => add(cat.value)} variant="outline" size="sm" className="w-full rounded-lg backdrop-blur">
              <Plus className="w-4 h-4 mr-2" /> Qo'shish
            </Button>
            <div className="space-y-2">
              {filtered.map((item) => (
                <div key={item.id} className="flex gap-2">
                  <Input defaultValue={item.name} onBlur={(e) => update.mutate({ id: item.id, name: e.target.value } as any)} placeholder="Nomi" className="rounded-lg" />
                  <Input defaultValue={item.proficiency} onBlur={(e) => update.mutate({ id: item.id, proficiency: e.target.value } as any)} placeholder="Daraja (Native, Advanced)" className="rounded-lg" />
                  <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })} className="shrink-0 hover:bg-rose-500/10 hover:text-rose-500">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {filtered.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">Bo'sh</p>}
            </div>
          </GlassSection>
        );
      })}
    </div>
  );
}
