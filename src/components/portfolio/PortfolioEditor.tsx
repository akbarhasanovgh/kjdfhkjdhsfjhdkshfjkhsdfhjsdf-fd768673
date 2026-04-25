import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, ExternalLink, Eye, Copy, Upload, Loader2, Image as ImageIcon } from "lucide-react";
import {
  Portfolio, PortfolioProject, PortfolioAchievement, PortfolioEducation, PortfolioSkill,
  useMyPortfolio, useUpsertPortfolio,
  usePortfolioProjects, usePortfolioAchievements, usePortfolioEducation, usePortfolioSkills,
  Projects, Achievements, Education, Skills,
  uploadPortfolioImage,
} from "@/hooks/usePortfolio";
import { useAuth } from "@/lib/auth";
import { useSubscription } from "@/hooks/useSubscription";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { getPublicUrl } from "@/lib/publicUrl";

const FREE_UPLOAD_LIMIT = 3;

export function PortfolioEditor() {
  const { user } = useAuth();
  const { data: portfolio, isLoading } = useMyPortfolio();
  const upsert = useUpsertPortfolio();
  const { isPremium } = useSubscription();

  const [form, setForm] = useState<Partial<Portfolio>>({});
  const [tab, setTab] = useState("basics");

  useEffect(() => {
    if (portfolio) setForm(portfolio);
  }, [portfolio]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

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

  const publishedUrl = portfolio?.is_published ? `${window.location.origin}/p/${portfolio.username}` : null;

  return (
    <div className="container max-w-5xl py-6 px-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b-2 border-foreground">
        <div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight" style={{ fontFamily: "Space Grotesk, sans-serif" }}>
            Portfolio Builder
          </h1>
          <p className="text-muted-foreground mt-1">Universitetlarga ko'rsatish uchun chiroyli portfolio yarating</p>
        </div>
        {portfolio?.id && (
          <div className="flex gap-2">
            {publishedUrl && (
              <>
                <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(publishedUrl); toast.success("Link nusxalandi"); }}>
                  <Copy className="w-4 h-4 mr-2" /> Link
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={publishedUrl} target="_blank" rel="noopener noreferrer">
                    <Eye className="w-4 h-4 mr-2" /> Ko'rish
                  </a>
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Publish toggle */}
      <Card className="border-2 border-foreground">
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <div className="font-black uppercase tracking-wide text-sm">Portfolio holati</div>
            <p className="text-xs text-muted-foreground mt-1">
              {form.is_published ? "Hamma ko'ra oladi" : "Faqat siz ko'rasiz"}
            </p>
          </div>
          <Switch
            checked={!!form.is_published}
            onCheckedChange={(v) => { handleField("is_published", v); save({ is_published: v }); }}
            disabled={!portfolio?.id}
          />
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="w-full justify-start overflow-x-auto h-auto flex-wrap">
          <TabsTrigger value="basics">Asosiy</TabsTrigger>
          <TabsTrigger value="projects" disabled={!portfolio?.id}>Loyihalar</TabsTrigger>
          <TabsTrigger value="achievements" disabled={!portfolio?.id}>Yutuqlar</TabsTrigger>
          <TabsTrigger value="education" disabled={!portfolio?.id}>Ta'lim</TabsTrigger>
          <TabsTrigger value="skills" disabled={!portfolio?.id}>Ko'nikmalar</TabsTrigger>
        </TabsList>

        {/* BASICS */}
        <TabsContent value="basics" className="space-y-4 mt-6">
          <Card className="border-2 border-foreground">
            <CardHeader><CardTitle className="text-lg font-black uppercase">Identifikatsiya</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Username *</Label>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-sm text-muted-foreground">edupath.uz/p/</span>
                  <Input
                    value={form.username || ""}
                    onChange={(e) => handleField("username", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                    placeholder="aziz-karimov"
                    maxLength={30}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">3-30 ta belgi: kichik harf, raqam, dash</p>
              </div>
              <div>
                <Label>To'liq ism *</Label>
                <Input value={form.display_name || ""} onChange={(e) => handleField("display_name", e.target.value)} placeholder="Aziz Karimov" maxLength={100} />
              </div>
              <div>
                <Label>Headline (kasbiy mavqe)</Label>
                <Input value={form.headline || ""} onChange={(e) => handleField("headline", e.target.value)} placeholder="Future Computer Scientist • SAT 1480" maxLength={120} />
              </div>
              <div>
                <Label>Bio</Label>
                <Textarea value={form.bio || ""} onChange={(e) => handleField("bio", e.target.value)} placeholder="O'zingiz haqida qisqacha..." rows={4} maxLength={500} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Joylashuv</Label>
                  <Input value={form.location || ""} onChange={(e) => handleField("location", e.target.value)} placeholder="Toshkent, O'zbekiston" />
                </div>
                <div>
                  <Label>Bitirish yili</Label>
                  <Input type="number" value={form.graduation_year || ""} onChange={(e) => handleField("graduation_year", parseInt(e.target.value) || null)} placeholder="2026" />
                </div>
              </div>
              <div>
                <Label>Maqsad mutaxassislik</Label>
                <Input value={form.intended_major || ""} onChange={(e) => handleField("intended_major", e.target.value)} placeholder="Computer Science" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-foreground">
            <CardHeader><CardTitle className="text-lg font-black uppercase">Test natijalari</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-3 gap-4">
              <div>
                <Label>SAT</Label>
                <Input type="number" value={form.sat_score || ""} onChange={(e) => handleField("sat_score", parseInt(e.target.value) || null)} placeholder="1480" />
              </div>
              <div>
                <Label>IELTS</Label>
                <Input type="number" step="0.5" value={form.ielts_score || ""} onChange={(e) => handleField("ielts_score", parseFloat(e.target.value) || null)} placeholder="7.5" />
              </div>
              <div>
                <Label>TOEFL</Label>
                <Input type="number" value={form.toefl_score || ""} onChange={(e) => handleField("toefl_score", parseInt(e.target.value) || null)} placeholder="105" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-foreground">
            <CardHeader><CardTitle className="text-lg font-black uppercase">Aloqa va linklar</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div><Label>Email (ochiq)</Label><Input value={form.email_public || ""} onChange={(e) => handleField("email_public", e.target.value)} placeholder="aziz@example.com" /></div>
              <div><Label>LinkedIn</Label><Input value={form.linkedin_url || ""} onChange={(e) => handleField("linkedin_url", e.target.value)} placeholder="https://linkedin.com/in/..." /></div>
              <div><Label>GitHub</Label><Input value={form.github_url || ""} onChange={(e) => handleField("github_url", e.target.value)} placeholder="https://github.com/..." /></div>
              <div><Label>Telegram</Label><Input value={form.telegram_url || ""} onChange={(e) => handleField("telegram_url", e.target.value)} placeholder="https://t.me/..." /></div>
              <div><Label>Veb-sayt</Label><Input value={form.website_url || ""} onChange={(e) => handleField("website_url", e.target.value)} placeholder="https://yoursite.com" /></div>
            </CardContent>
          </Card>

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

          <Button onClick={() => save()} disabled={upsert.isPending} size="lg" className="w-full">
            {upsert.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Saqlash
          </Button>
        </TabsContent>

        {/* PROJECTS */}
        <TabsContent value="projects" className="mt-6">
          {portfolio?.id ? <ProjectsSection portfolioId={portfolio.id} isPremium={isPremium} /> : <EmptyHint />}
        </TabsContent>

        {/* ACHIEVEMENTS */}
        <TabsContent value="achievements" className="mt-6">
          {portfolio?.id ? <AchievementsSection portfolioId={portfolio.id} /> : <EmptyHint />}
        </TabsContent>

        {/* EDUCATION */}
        <TabsContent value="education" className="mt-6">
          {portfolio?.id ? <EducationSection portfolioId={portfolio.id} /> : <EmptyHint />}
        </TabsContent>

        {/* SKILLS */}
        <TabsContent value="skills" className="mt-6">
          {portfolio?.id ? <SkillsSection portfolioId={portfolio.id} /> : <EmptyHint />}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyHint() {
  return (
    <Card className="border-2 border-dashed border-foreground/40">
      <CardContent className="p-8 text-center text-sm text-muted-foreground">
        Avval "Asosiy" bo'limini to'ldiring va saqlang. Shundan keyin bu bo'lim ochiladi.
      </CardContent>
    </Card>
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
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Maks. 5 MB");
      return;
    }
    if (!isPremium && currentUploads >= FREE_UPLOAD_LIMIT) {
      toast.error(`Free rejimda maks. ${FREE_UPLOAD_LIMIT} ta yuklash. Premium oling.`);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadPortfolioImage(user.id, file);
      onChange(url);
      toast.success("Yuklandi");
    } catch (e: any) {
      toast.error(e?.message || "Yuklashda xato");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="border-2 border-foreground">
      <CardContent className="p-4 space-y-3">
        <Label className="font-black uppercase text-sm">{label}</Label>
        <div className="flex gap-2">
          <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://... (rasm linki) yoki yuklang" />
          <Button asChild variant="outline" disabled={uploading} className="shrink-0">
            <label className="cursor-pointer">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </Button>
        </div>
        {value && <img src={value} alt={label} className="w-full max-h-48 object-cover rounded border-2 border-foreground" />}
        {!isPremium && (
          <p className="text-xs text-muted-foreground">Free: {currentUploads}/{FREE_UPLOAD_LIMIT} yuklash. Yoki Imgur/Drive link yopishtiring.</p>
        )}
      </CardContent>
    </Card>
  );
}

// ============ PROJECTS ============
function ProjectsSection({ portfolioId, isPremium }: { portfolioId: string; isPremium: boolean }) {
  const { data: items = [] } = usePortfolioProjects(portfolioId);
  const create = Projects.useCreate();
  const update = Projects.useUpdate();
  const del = Projects.useDelete();
  const { user } = useAuth();

  const add = () => {
    create.mutate({
      portfolio_id: portfolioId,
      title: "Yangi loyiha",
      description: "",
      role: "",
      impact_metrics: "",
      image_url: null,
      project_url: null,
      github_url: null,
      tags: [],
      start_date: null,
      end_date: null,
      is_ongoing: false,
      order_index: items.length,
    } as any);
  };

  return (
    <div className="space-y-4">
      <Button onClick={add} className="w-full"><Plus className="w-4 h-4 mr-2" /> Loyiha qo'shish</Button>
      {items.map((item) => (
        <ProjectCard key={item.id} item={item} onUpdate={(p) => update.mutate({ id: item.id, ...p } as any)} onDelete={() => del.mutate({ id: item.id, portfolio_id: portfolioId })} userId={user!.id} isPremium={isPremium} uploadCount={items.filter(i => i.image_url?.includes("portfolio-media")).length} />
      ))}
      {items.length === 0 && <p className="text-center text-muted-foreground py-8">Hali loyiha yo'q</p>}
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
    } catch (e: any) { toast.error(e?.message || "Xato"); }
    finally { setUploading(false); }
  };

  return (
    <Card className="border-2 border-foreground">
      <CardContent className="p-4 space-y-3">
        <div className="flex justify-between items-start gap-2">
          <Input value={local.title} onChange={(e) => setLocal({ ...local, title: e.target.value })} onBlur={() => onUpdate({ title: local.title })} placeholder="Loyiha nomi" className="font-bold" />
          <Button variant="ghost" size="icon" onClick={onDelete}><Trash2 className="w-4 h-4 text-destructive" /></Button>
        </div>
        <Textarea value={local.description} onChange={(e) => setLocal({ ...local, description: e.target.value })} onBlur={() => onUpdate({ description: local.description })} placeholder="Loyiha tavsifi..." rows={3} maxLength={1000} />
        <div className="grid grid-cols-2 gap-2">
          <Input value={local.role} onChange={(e) => setLocal({ ...local, role: e.target.value })} onBlur={() => onUpdate({ role: local.role })} placeholder="Rolingiz (Founder, Lead, ...)" />
          <Input value={local.impact_metrics} onChange={(e) => setLocal({ ...local, impact_metrics: e.target.value })} onBlur={() => onUpdate({ impact_metrics: local.impact_metrics })} placeholder="Natija (500+ users, $10K raised)" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input value={local.project_url || ""} onChange={(e) => setLocal({ ...local, project_url: e.target.value })} onBlur={() => onUpdate({ project_url: local.project_url })} placeholder="Sayt URL" />
          <Input value={local.github_url || ""} onChange={(e) => setLocal({ ...local, github_url: e.target.value })} onBlur={() => onUpdate({ github_url: local.github_url })} placeholder="GitHub URL" />
        </div>
        <Input value={local.tags.join(", ")} onChange={(e) => setLocal({ ...local, tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) })} onBlur={() => onUpdate({ tags: local.tags })} placeholder="Teglar (React, AI, Mobile)" />
        <div className="flex gap-2">
          <Input value={local.image_url || ""} onChange={(e) => setLocal({ ...local, image_url: e.target.value })} onBlur={() => onUpdate({ image_url: local.image_url })} placeholder="Rasm URL yoki yuklang" />
          <Button asChild variant="outline" disabled={uploading} className="shrink-0">
            <label className="cursor-pointer">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </Button>
        </div>
        {local.image_url && <img src={local.image_url} alt={local.title} className="w-full max-h-40 object-cover rounded border" />}
      </CardContent>
    </Card>
  );
}

// ============ ACHIEVEMENTS ============
function AchievementsSection({ portfolioId }: { portfolioId: string }) {
  const { data: items = [] } = usePortfolioAchievements(portfolioId);
  const create = Achievements.useCreate();
  const update = Achievements.useUpdate();
  const del = Achievements.useDelete();

  const add = () => create.mutate({ portfolio_id: portfolioId, title: "Yangi yutuq", organization: "", date_received: null, description: "", certificate_url: null, order_index: items.length } as any);

  return (
    <div className="space-y-4">
      <Button onClick={add} className="w-full"><Plus className="w-4 h-4 mr-2" /> Yutuq qo'shish</Button>
      {items.map((item) => (
        <Card key={item.id} className="border-2 border-foreground">
          <CardContent className="p-4 space-y-2">
            <div className="flex gap-2">
              <Input defaultValue={item.title} onBlur={(e) => update.mutate({ id: item.id, title: e.target.value } as any)} placeholder="Yutuq nomi" className="font-bold" />
              <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })}><Trash2 className="w-4 h-4 text-destructive" /></Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input defaultValue={item.organization} onBlur={(e) => update.mutate({ id: item.id, organization: e.target.value } as any)} placeholder="Tashkilot" />
              <Input type="date" defaultValue={item.date_received || ""} onBlur={(e) => update.mutate({ id: item.id, date_received: e.target.value || null } as any)} />
            </div>
            <Textarea defaultValue={item.description} onBlur={(e) => update.mutate({ id: item.id, description: e.target.value } as any)} placeholder="Tavsif" rows={2} />
            <Input defaultValue={item.certificate_url || ""} onBlur={(e) => update.mutate({ id: item.id, certificate_url: e.target.value || null } as any)} placeholder="Sertifikat URL (ixtiyoriy)" />
          </CardContent>
        </Card>
      ))}
      {items.length === 0 && <p className="text-center text-muted-foreground py-8">Hali yutuq yo'q</p>}
    </div>
  );
}

// ============ EDUCATION ============
function EducationSection({ portfolioId }: { portfolioId: string }) {
  const { data: items = [] } = usePortfolioEducation(portfolioId);
  const create = Education.useCreate();
  const update = Education.useUpdate();
  const del = Education.useDelete();

  const add = () => create.mutate({ portfolio_id: portfolioId, school_name: "Maktab nomi", degree: "", field: "", start_year: null, end_year: null, is_current: false, gpa: "", achievements: "", order_index: items.length } as any);

  return (
    <div className="space-y-4">
      <Button onClick={add} className="w-full"><Plus className="w-4 h-4 mr-2" /> Ta'lim qo'shish</Button>
      {items.map((item) => (
        <Card key={item.id} className="border-2 border-foreground">
          <CardContent className="p-4 space-y-2">
            <div className="flex gap-2">
              <Input defaultValue={item.school_name} onBlur={(e) => update.mutate({ id: item.id, school_name: e.target.value } as any)} placeholder="Maktab/universitet" className="font-bold" />
              <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })}><Trash2 className="w-4 h-4 text-destructive" /></Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input defaultValue={item.degree} onBlur={(e) => update.mutate({ id: item.id, degree: e.target.value } as any)} placeholder="Diplom (High School Diploma)" />
              <Input defaultValue={item.field} onBlur={(e) => update.mutate({ id: item.id, field: e.target.value } as any)} placeholder="Yo'nalish" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input type="number" defaultValue={item.start_year || ""} onBlur={(e) => update.mutate({ id: item.id, start_year: parseInt(e.target.value) || null } as any)} placeholder="Boshlangan yil" />
              <Input type="number" defaultValue={item.end_year || ""} onBlur={(e) => update.mutate({ id: item.id, end_year: parseInt(e.target.value) || null } as any)} placeholder="Tugagan yil" />
              <Input defaultValue={item.gpa} onBlur={(e) => update.mutate({ id: item.id, gpa: e.target.value } as any)} placeholder="GPA (4.0)" />
            </div>
            <Textarea defaultValue={item.achievements} onBlur={(e) => update.mutate({ id: item.id, achievements: e.target.value } as any)} placeholder="Yutuqlar, faoliyatlar..." rows={2} />
          </CardContent>
        </Card>
      ))}
      {items.length === 0 && <p className="text-center text-muted-foreground py-8">Hali ta'lim ma'lumoti yo'q</p>}
    </div>
  );
}

// ============ SKILLS ============
function SkillsSection({ portfolioId }: { portfolioId: string }) {
  const { data: items = [] } = usePortfolioSkills(portfolioId);
  const create = Skills.useCreate();
  const update = Skills.useUpdate();
  const del = Skills.useDelete();

  const categories = [
    { value: "technical", label: "Texnik" },
    { value: "language", label: "Til" },
    { value: "soft", label: "Soft skill" },
    { value: "certificate", label: "Sertifikat" },
  ];

  const add = (category: string) => create.mutate({ portfolio_id: portfolioId, name: "Yangi", category, proficiency: "", order_index: items.length } as any);

  return (
    <div className="space-y-6">
      {categories.map((cat) => {
        const filtered = items.filter((i) => i.category === cat.value);
        return (
          <Card key={cat.value} className="border-2 border-foreground">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-black uppercase">{cat.label}</CardTitle>
              <Button size="sm" variant="outline" onClick={() => add(cat.value)}><Plus className="w-4 h-4" /></Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {filtered.map((item) => (
                <div key={item.id} className="flex gap-2">
                  <Input defaultValue={item.name} onBlur={(e) => update.mutate({ id: item.id, name: e.target.value } as any)} placeholder="Nomi" />
                  <Input defaultValue={item.proficiency} onBlur={(e) => update.mutate({ id: item.id, proficiency: e.target.value } as any)} placeholder="Daraja (Native, Advanced, ...)" />
                  <Button variant="ghost" size="icon" onClick={() => del.mutate({ id: item.id, portfolio_id: portfolioId })}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                </div>
              ))}
              {filtered.length === 0 && <p className="text-xs text-muted-foreground">Bo'sh</p>}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
