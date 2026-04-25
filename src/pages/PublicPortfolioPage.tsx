import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import {
  usePortfolioByUsername, usePortfolioProjects, usePortfolioAchievements,
  usePortfolioEducation, usePortfolioSkills, trackPortfolioView,
} from "@/hooks/usePortfolio";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ExternalLink, Github, Linkedin, Send, Globe, Mail, MapPin, GraduationCap,
  Award, Briefcase, Sparkles, Loader2, ArrowLeft, Copy, Check, Share2, Eye,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { getPublicUrl } from "@/lib/publicUrl";

export default function PublicPortfolioPage() {
  const { username } = useParams<{ username: string }>();
  const { data: portfolio, isLoading } = usePortfolioByUsername(username);
  const { data: projects = [] } = usePortfolioProjects(portfolio?.id);
  const { data: achievements = [] } = usePortfolioAchievements(portfolio?.id);
  const { data: education = [] } = usePortfolioEducation(portfolio?.id);
  const { data: skills = [] } = usePortfolioSkills(portfolio?.id);
  const [copied, setCopied] = useState(false);

  const shareUrl = portfolio ? getPublicUrl(`/p/${portfolio.username}`) : "";

  // SEO must be called unconditionally — Rules of Hooks
  useSEO({
    title: portfolio ? `${portfolio.display_name} — Portfolio | EduPath` : "Portfolio | EduPath",
    description: portfolio?.headline || portfolio?.bio?.slice(0, 160) || "EduPath portfolio",
    canonical: shareUrl || undefined,
  });

  useEffect(() => {
    if (username) trackPortfolioView(username);
  }, [username]);

  const handleShare = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${portfolio?.display_name} — Portfolio`,
          text: portfolio?.headline || `${portfolio?.display_name} portfolio — EduPath`,
          url: shareUrl,
        });
        return;
      } catch {
        /* fall through */
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success("Havola nusxalandi");
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center relative overflow-hidden">
        <AmbientGlows />
        <Loader2 className="w-8 h-8 animate-spin text-primary relative z-10" />
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
        <AmbientGlows />
        <div className="relative z-10 max-w-md">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-violet-500/10 ring-1 ring-primary/20 mb-6">
            <Sparkles className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-3xl font-black mb-2 tracking-tight" style={{ fontFamily: "Space Grotesk" }}>
            Portfolio topilmadi
          </h1>
          <p className="text-muted-foreground mb-6">
            Bu username mavjud emas yoki nashr qilinmagan.
          </p>
          <Button asChild className="rounded-full">
            <Link to="/">Bosh sahifaga qaytish</Link>
          </Button>
        </div>
      </div>
    );
  }

  const initials = portfolio.display_name?.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase() || "?";
  const skillsByCat = {
    technical: skills.filter(s => s.category === "technical"),
    language: skills.filter(s => s.category === "language"),
    soft: skills.filter(s => s.category === "soft"),
    certificate: skills.filter(s => s.category === "certificate"),
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden" style={{ fontFamily: "DM Sans, sans-serif" }}>
      <AmbientGlows />

      {/* Top nav */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/70 backdrop-blur-xl">
        <div className="container max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="text-sm font-bold flex items-center gap-2 hover:text-primary transition-colors"
            style={{ fontFamily: "Space Grotesk" }}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="bg-gradient-to-r from-primary via-violet-500 to-rose-500 bg-clip-text text-transparent">
              EduPath
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground px-3 py-1.5 rounded-full ring-1 ring-border/60 bg-background/60 backdrop-blur">
              <Eye className="w-3.5 h-3.5" />
              {portfolio.view_count.toLocaleString()} ko'rishlar
            </div>
            <Button
              size="sm"
              onClick={handleShare}
              className="gap-1.5 rounded-full bg-gradient-to-r from-primary to-violet-500 text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-shadow"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              Ulashish
            </Button>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative">
        {/* Cover */}
        <div className="h-56 md:h-72 relative overflow-hidden">
          {portfolio.cover_image_url ? (
            <>
              <img src={portfolio.cover_image_url} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/40 to-background" />
            </>
          ) : (
            <div className="absolute inset-0">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-violet-500/10 to-rose-500/10" />
              <div className="absolute inset-0 [background-image:radial-gradient(circle,hsl(var(--foreground)/0.08)_1px,transparent_1px)] [background-size:24px_24px] opacity-60" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" />
            </div>
          )}
        </div>

        {/* Hero content */}
        <div className="container max-w-6xl mx-auto px-4 -mt-24 md:-mt-28 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.175, 0.885, 0.32, 1.1] }}
            className="rounded-[2rem] border border-border/60 bg-background/70 backdrop-blur-xl p-6 md:p-8 shadow-2xl shadow-black/5"
          >
            <div className="flex flex-col md:flex-row md:items-end gap-5 md:gap-7">
              <div className="relative shrink-0">
                <div className="absolute -inset-1 rounded-[1.75rem] bg-gradient-to-br from-primary via-violet-500 to-rose-500 blur opacity-40" />
                <div className="relative w-28 h-28 md:w-36 md:h-36 rounded-[1.5rem] overflow-hidden border-4 border-background bg-secondary flex items-center justify-center">
                  {portfolio.avatar_url ? (
                    <img src={portfolio.avatar_url} alt={portfolio.display_name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-4xl font-black text-muted-foreground" style={{ fontFamily: "Space Grotesk" }}>
                      {initials}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-primary/10 text-primary ring-1 ring-primary/20 mb-3">
                  <Sparkles className="w-3 h-3" /> Portfolio
                </div>
                <h1
                  className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05]"
                  style={{ fontFamily: "Space Grotesk" }}
                >
                  {portfolio.display_name}
                </h1>
                {portfolio.headline && (
                  <p className="text-base md:text-lg text-muted-foreground mt-3 leading-relaxed max-w-2xl">
                    {portfolio.headline}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 text-sm text-muted-foreground">
                  {portfolio.location && (
                    <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {portfolio.location}</span>
                  )}
                  {portfolio.intended_major && (
                    <span className="flex items-center gap-1.5"><GraduationCap className="w-3.5 h-3.5" /> {portfolio.intended_major}</span>
                  )}
                  {portfolio.graduation_year && (
                    <span className="px-2 py-0.5 rounded-full bg-secondary/60 text-foreground/80 text-xs font-semibold">
                      Class of {portfolio.graduation_year}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Social links */}
            {(portfolio.email_public || portfolio.linkedin_url || portfolio.github_url || portfolio.telegram_url || portfolio.website_url) && (
              <div className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-border/50">
                {portfolio.email_public && <SocialBtn href={`mailto:${portfolio.email_public}`} icon={Mail} label="Email" />}
                {portfolio.linkedin_url && <SocialBtn href={portfolio.linkedin_url} icon={Linkedin} label="LinkedIn" />}
                {portfolio.github_url && <SocialBtn href={portfolio.github_url} icon={Github} label="GitHub" />}
                {portfolio.telegram_url && <SocialBtn href={portfolio.telegram_url} icon={Send} label="Telegram" />}
                {portfolio.website_url && <SocialBtn href={portfolio.website_url} icon={Globe} label="Website" />}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* CONTENT */}
      <main className="container max-w-6xl mx-auto px-4 mt-12 md:mt-16 space-y-14 md:space-y-20 relative">
        {/* Bio */}
        {portfolio.bio && (
          <FadeSection delay={0.05}>
            <div className="max-w-3xl">
              <p className="text-lg md:text-xl leading-relaxed text-foreground/90 font-light">
                {portfolio.bio}
              </p>
            </div>
          </FadeSection>
        )}

        {/* Test scores */}
        {(portfolio.sat_score || portfolio.ielts_score || portfolio.toefl_score) && (
          <FadeSection delay={0.1}>
            <SectionHeader icon={Sparkles} title="Test natijalari" subtitle="Standartlashtirilgan baholar" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
              {portfolio.sat_score && <ScoreCard label="SAT" value={portfolio.sat_score.toString()} max="1600" tone="primary" />}
              {portfolio.ielts_score && <ScoreCard label="IELTS" value={portfolio.ielts_score.toString()} max="9.0" tone="violet" />}
              {portfolio.toefl_score && <ScoreCard label="TOEFL" value={portfolio.toefl_score.toString()} max="120" tone="rose" />}
            </div>
          </FadeSection>
        )}

        {/* Projects */}
        {projects.length > 0 && (
          <FadeSection delay={0.15}>
            <SectionHeader icon={Briefcase} title="Loyihalar" subtitle={`${projects.length} ta loyiha`} />
            <div className="grid md:grid-cols-2 gap-4 md:gap-5">
              {projects.map((p, i) => (
                <motion.article
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                  className="group relative overflow-hidden rounded-2xl border border-border/60 bg-background/60 backdrop-blur-md hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300"
                >
                  {p.image_url && (
                    <div className="aspect-video overflow-hidden bg-secondary">
                      <img src={p.image_url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  )}
                  <div className="p-5 md:p-6 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xl font-bold leading-tight tracking-tight" style={{ fontFamily: "Space Grotesk" }}>
                        {p.title}
                      </h3>
                      {p.project_url && (
                        <a
                          href={p.project_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 w-8 h-8 inline-flex items-center justify-center rounded-full bg-secondary/60 hover:bg-primary hover:text-primary-foreground text-muted-foreground transition-colors"
                          aria-label="Loyihani ochish"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                    {p.role && (
                      <p className="text-[11px] uppercase tracking-[0.18em] text-primary font-bold">{p.role}</p>
                    )}
                    {p.description && (
                      <p className="text-sm text-muted-foreground leading-relaxed">{p.description}</p>
                    )}
                    {p.impact_metrics && (
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 ring-1 ring-emerald-500/20 text-emerald-600 text-xs font-semibold">
                        📊 {p.impact_metrics}
                      </div>
                    )}
                    {p.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {p.tags.map((t) => (
                          <Badge key={t} variant="secondary" className="text-xs rounded-full font-medium">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {p.github_url && (
                      <a
                        href={p.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-primary inline-flex items-center gap-1 pt-1"
                      >
                        <Github className="w-3 h-3" /> Manba kodi
                      </a>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          </FadeSection>
        )}

        {/* Achievements */}
        {achievements.length > 0 && (
          <FadeSection delay={0.2}>
            <SectionHeader icon={Award} title="Yutuqlar" subtitle={`${achievements.length} ta sertifikat va mukofot`} />
            <div className="space-y-3">
              {achievements.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.04 }}
                  className="group relative overflow-hidden rounded-2xl border border-border/60 bg-background/60 backdrop-blur-md p-5 hover:border-amber-400/50 transition-all"
                >
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 to-rose-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-500 shrink-0" />
                        <h3 className="font-bold text-lg tracking-tight" style={{ fontFamily: "Space Grotesk" }}>
                          {a.title}
                        </h3>
                      </div>
                      {a.organization && <p className="text-sm text-muted-foreground mt-1 ml-6">{a.organization}</p>}
                      {a.description && <p className="text-sm mt-2 ml-6 text-foreground/80 leading-relaxed">{a.description}</p>}
                    </div>
                    {a.date_received && (
                      <span className="text-[11px] uppercase tracking-wider text-muted-foreground shrink-0 px-2.5 py-1 rounded-full bg-secondary/60">
                        {new Date(a.date_received).toLocaleDateString("en", { month: "short", year: "numeric" })}
                      </span>
                    )}
                  </div>
                  {a.certificate_url && (
                    <a
                      href={a.certificate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-3 ml-6"
                    >
                      <ExternalLink className="w-3 h-3" /> Sertifikatni ko'rish
                    </a>
                  )}
                </motion.div>
              ))}
            </div>
          </FadeSection>
        )}

        {/* Education */}
        {education.length > 0 && (
          <FadeSection delay={0.25}>
            <SectionHeader icon={GraduationCap} title="Ta'lim" subtitle="Akademik fon" />
            <div className="space-y-3">
              {education.map((e, i) => (
                <motion.div
                  key={e.id}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.04 }}
                  className="rounded-2xl border border-border/60 bg-background/60 backdrop-blur-md p-5 hover:border-primary/40 transition-all"
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg tracking-tight" style={{ fontFamily: "Space Grotesk" }}>
                        {e.school_name}
                      </h3>
                      {(e.degree || e.field) && (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {[e.degree, e.field].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {e.gpa && (
                        <p className="text-xs mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary font-semibold">
                          GPA <span className="font-black">{e.gpa}</span>
                        </p>
                      )}
                      {e.achievements && (
                        <p className="text-sm mt-3 text-foreground/80 leading-relaxed">{e.achievements}</p>
                      )}
                    </div>
                    {(e.start_year || e.end_year) && (
                      <span className="text-[11px] uppercase tracking-wider text-muted-foreground shrink-0 px-2.5 py-1 rounded-full bg-secondary/60 font-semibold">
                        {e.start_year} {e.end_year ? `— ${e.end_year}` : e.is_current ? "— Hozir" : ""}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </FadeSection>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <FadeSection delay={0.3}>
            <SectionHeader icon={Sparkles} title="Ko'nikmalar va tillar" subtitle="Kompetensiyalar" />
            <div className="grid md:grid-cols-2 gap-4">
              {Object.entries(skillsByCat).map(([cat, list]) =>
                list.length > 0 ? (
                  <div
                    key={cat}
                    className="rounded-2xl border border-border/60 bg-background/60 backdrop-blur-md p-5"
                  >
                    <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-bold mb-4">
                      {categoryLabel(cat)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {list.map((s) => (
                        <Badge
                          key={s.id}
                          variant="secondary"
                          className="px-3 py-1.5 text-sm rounded-full font-medium hover:bg-primary/10 hover:text-primary transition-colors"
                        >
                          {s.name}
                          {s.proficiency && <span className="ml-1.5 text-muted-foreground/80 text-xs">· {s.proficiency}</span>}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null
              )}
            </div>
          </FadeSection>
        )}

        {/* CTA — Build your own */}
        <FadeSection delay={0.35}>
          <div className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-gradient-to-br from-primary/10 via-violet-500/5 to-rose-500/10 p-8 md:p-12 text-center">
            <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="relative z-10 max-w-xl mx-auto">
              <p className="text-xs uppercase tracking-[0.2em] text-primary font-bold mb-3">EduPath Portfolio</p>
              <h3 className="text-2xl md:text-3xl font-black tracking-tight" style={{ fontFamily: "Space Grotesk" }}>
                O'zingizning portfoliongizni yarating
              </h3>
              <p className="text-muted-foreground mt-3 mb-6">
                Universitetlarga ko'rsatish uchun professional portfolio bir necha daqiqada.
              </p>
              <Button asChild size="lg" className="rounded-full bg-gradient-to-r from-primary to-violet-500 text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40">
                <Link to="/">Boshlash</Link>
              </Button>
            </div>
          </div>
        </FadeSection>

        {/* Footer */}
        <footer className="mt-12 mb-10 pt-8 border-t border-border/50 text-center text-xs text-muted-foreground">
          <p>
            Powered by{" "}
            <Link to="/" className="font-bold text-foreground hover:text-primary transition-colors">
              EduPath
            </Link>
          </p>
        </footer>
      </main>
    </div>
  );
}

/* ─────────────────────── primitives ─────────────────────── */

function AmbientGlows() {
  return (
    <>
      <div className="pointer-events-none absolute -top-40 -left-40 w-[480px] h-[480px] rounded-full bg-primary/10 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 -right-40 w-[420px] h-[420px] rounded-full bg-violet-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 w-[380px] h-[380px] rounded-full bg-rose-500/5 blur-[120px]" />
      <div className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle,hsl(var(--foreground)/0.06)_1px,transparent_1px)] [background-size:28px_28px] opacity-30" />
    </>
  );
}

function FadeSection({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay, ease: [0.175, 0.885, 0.32, 1.1] }}
    >
      {children}
    </motion.section>
  );
}

function SocialBtn({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-border/60 bg-background/60 backdrop-blur hover:border-primary hover:bg-primary/5 hover:text-primary transition-all text-sm font-medium"
    >
      <Icon className="w-3.5 h-3.5" /> {label}
    </a>
  );
}

function SectionHeader({ icon: Icon, title, subtitle }: { icon: any; title: string; subtitle?: string }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div className="flex items-center gap-3 min-w-0">
        <div className="inline-flex w-10 h-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/10 ring-1 ring-primary/20 shrink-0">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <div className="min-w-0">
          <h2
            className="text-2xl md:text-3xl font-black tracking-tight leading-none"
            style={{ fontFamily: "Space Grotesk" }}
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider font-medium">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="flex-1 h-px bg-gradient-to-r from-border via-border/50 to-transparent" />
    </div>
  );
}

function ScoreCard({ label, value, max, tone }: { label: string; value: string; max: string; tone: "primary" | "violet" | "rose" }) {
  const tones = {
    primary: "from-primary/15 to-primary/5 ring-primary/20 text-primary",
    violet: "from-violet-500/15 to-violet-500/5 ring-violet-500/20 text-violet-500",
    rose: "from-rose-500/15 to-rose-500/5 ring-rose-500/20 text-rose-500",
  } as const;
  return (
    <div className={`relative overflow-hidden rounded-2xl ring-1 bg-gradient-to-br ${tones[tone]} p-5 backdrop-blur-md`}>
      <p className="text-[11px] uppercase tracking-[0.2em] font-bold opacity-80">{label}</p>
      <p className="text-4xl md:text-5xl font-black mt-2 tracking-tight text-foreground" style={{ fontFamily: "Space Grotesk" }}>
        {value}
      </p>
      <p className="text-xs text-muted-foreground mt-1">/ {max}</p>
    </div>
  );
}

function categoryLabel(cat: string) {
  return ({ technical: "Texnik", language: "Tillar", soft: "Soft skill", certificate: "Sertifikatlar" } as const)[cat as "technical"] || cat;
}
