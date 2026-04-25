import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import {
  usePortfolioByUsername, usePortfolioProjects, usePortfolioAchievements,
  usePortfolioEducation, usePortfolioSkills, trackPortfolioView,
} from "@/hooks/usePortfolio";
import { Button } from "@/components/ui/button";
import {
  ExternalLink, Github, Linkedin, Send, Globe, Mail, MapPin,
  Loader2, ArrowUpRight, Copy, Check, Eye,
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
      } catch { /* fall through */ }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success("Havola nusxalandi");
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight mb-2">Portfolio topilmadi</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Bu username mavjud emas yoki nashr qilinmagan.
          </p>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/">Bosh sahifa</Link>
          </Button>
        </div>
      </div>
    );
  }

  const initials = portfolio.display_name?.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase() || "?";
  const hasContact = portfolio.email_public || portfolio.linkedin_url || portfolio.github_url || portfolio.telegram_url || portfolio.website_url;
  const skillsByCat = {
    technical: skills.filter(s => s.category === "technical"),
    language: skills.filter(s => s.category === "language"),
    soft: skills.filter(s => s.category === "soft"),
    certificate: skills.filter(s => s.category === "certificate"),
  };

  return (
    <div
      className="min-h-screen bg-background text-foreground antialiased"
      style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', system-ui, sans-serif" }}
    >
      {/* TOP BAR */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto max-w-3xl px-6 h-12 flex items-center justify-between">
          <Link
            to="/"
            className="text-[13px] font-semibold tracking-tight text-foreground/80 hover:text-foreground transition-colors"
          >
            EduPath
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
              <Eye className="w-3 h-3" />
              {portfolio.view_count.toLocaleString()}
            </span>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 h-7 rounded-full bg-foreground text-background text-[12px] font-medium hover:bg-foreground/85 transition-colors"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? "Nusxalandi" : "Ulashish"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 pb-32">
        {/* HERO */}
        <section className="pt-20 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-5 mb-10">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-secondary flex items-center justify-center shrink-0 ring-1 ring-border/60">
                {portfolio.avatar_url ? (
                  <img src={portfolio.avatar_url} alt={portfolio.display_name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-lg font-semibold text-muted-foreground">{initials}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] uppercase tracking-[0.14em] text-muted-foreground font-medium">
                  @{portfolio.username}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[13px] text-muted-foreground">
                  {portfolio.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {portfolio.location}
                    </span>
                  )}
                  {portfolio.graduation_year && <span>Class of {portfolio.graduation_year}</span>}
                </div>
              </div>
            </div>

            <h1 className="text-5xl md:text-6xl font-semibold tracking-[-0.03em] leading-[1.05] text-foreground">
              {portfolio.display_name}
            </h1>
            {portfolio.headline && (
              <p className="text-xl md:text-2xl text-muted-foreground mt-5 leading-snug tracking-[-0.01em] max-w-2xl">
                {portfolio.headline}
              </p>
            )}
            {portfolio.intended_major && (
              <p className="mt-6 text-[13px] text-muted-foreground">
                Intended major · <span className="text-foreground font-medium">{portfolio.intended_major}</span>
              </p>
            )}

            {/* Contact links */}
            {hasContact && (
              <div className="flex flex-wrap gap-2 mt-10">
                {portfolio.email_public && <ContactLink href={`mailto:${portfolio.email_public}`} icon={Mail} label="Email" />}
                {portfolio.linkedin_url && <ContactLink href={portfolio.linkedin_url} icon={Linkedin} label="LinkedIn" />}
                {portfolio.github_url && <ContactLink href={portfolio.github_url} icon={Github} label="GitHub" />}
                {portfolio.telegram_url && <ContactLink href={portfolio.telegram_url} icon={Send} label="Telegram" />}
                {portfolio.website_url && <ContactLink href={portfolio.website_url} icon={Globe} label="Website" />}
              </div>
            )}
          </motion.div>
        </section>

        {/* BIO */}
        {portfolio.bio && (
          <Section label="About">
            <p className="text-[16px] md:text-[17px] leading-[1.6] text-foreground/85 max-w-prose">
              {portfolio.bio}
            </p>
          </Section>
        )}

        {/* TEST SCORES */}
        {(portfolio.sat_score || portfolio.ielts_score || portfolio.toefl_score) && (
          <Section label="Test scores">
            <div className="grid grid-cols-3 divide-x divide-border/60 border border-border/60 rounded-2xl overflow-hidden">
              {portfolio.sat_score && <ScoreCell label="SAT" value={portfolio.sat_score.toString()} max="1600" />}
              {portfolio.ielts_score && <ScoreCell label="IELTS" value={portfolio.ielts_score.toString()} max="9.0" />}
              {portfolio.toefl_score && <ScoreCell label="TOEFL" value={portfolio.toefl_score.toString()} max="120" />}
            </div>
          </Section>
        )}

        {/* PROJECTS */}
        {projects.length > 0 && (
          <Section label="Projects" count={projects.length}>
            <div className="space-y-px bg-border/60 rounded-2xl overflow-hidden border border-border/60">
              {projects.map((p) => (
                <article
                  key={p.id}
                  className="group bg-background hover:bg-muted/30 transition-colors p-6"
                >
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[17px] font-semibold tracking-tight text-foreground leading-tight">
                        {p.title}
                      </h3>
                      {p.role && (
                        <p className="text-[12px] text-muted-foreground mt-1">{p.role}</p>
                      )}
                    </div>
                    {p.project_url && (
                      <a
                        href={p.project_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                        aria-label="Open"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {p.image_url && (
                    <div className="my-4 aspect-[16/9] overflow-hidden rounded-xl bg-secondary border border-border/60">
                      <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />
                    </div>
                  )}

                  {p.description && (
                    <p className="text-[14px] text-muted-foreground leading-relaxed mt-3">
                      {p.description}
                    </p>
                  )}

                  {p.impact_metrics && (
                    <p className="text-[13px] text-foreground/85 mt-3">
                      <span className="text-muted-foreground">Impact ·</span>{" "}
                      <span className="font-medium">{p.impact_metrics}</span>
                    </p>
                  )}

                  {(p.tags.length > 0 || p.github_url) && (
                    <div className="flex flex-wrap items-center gap-2 mt-4">
                      {p.tags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center px-2.5 h-6 rounded-full bg-secondary text-secondary-foreground/80 text-[11px] font-medium"
                        >
                          {t}
                        </span>
                      ))}
                      {p.github_url && (
                        <a
                          href={p.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors ml-auto"
                        >
                          <Github className="w-3 h-3" /> Code
                        </a>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </Section>
        )}

        {/* ACHIEVEMENTS */}
        {achievements.length > 0 && (
          <Section label="Honors & awards" count={achievements.length}>
            <ul className="border-t border-border/60">
              {achievements.map((a) => (
                <li key={a.id} className="border-b border-border/60 py-5 group">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-medium tracking-tight text-foreground leading-snug">
                        {a.title}
                      </h3>
                      {a.organization && (
                        <p className="text-[13px] text-muted-foreground mt-0.5">{a.organization}</p>
                      )}
                    </div>
                    {a.date_received && (
                      <span className="text-[12px] text-muted-foreground tabular-nums shrink-0">
                        {new Date(a.date_received).toLocaleDateString("en", { month: "short", year: "numeric" })}
                      </span>
                    )}
                  </div>
                  {a.description && (
                    <p className="text-[13px] text-muted-foreground mt-2 leading-relaxed">
                      {a.description}
                    </p>
                  )}
                  {a.certificate_url && (
                    <a
                      href={a.certificate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] text-foreground hover:underline underline-offset-2 mt-2"
                    >
                      View certificate <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* EDUCATION */}
        {education.length > 0 && (
          <Section label="Education">
            <ul className="border-t border-border/60">
              {education.map((e) => (
                <li key={e.id} className="border-b border-border/60 py-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-medium tracking-tight text-foreground leading-snug">
                        {e.school_name}
                      </h3>
                      {(e.degree || e.field) && (
                        <p className="text-[13px] text-muted-foreground mt-0.5">
                          {[e.degree, e.field].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                    {(e.start_year || e.end_year) && (
                      <span className="text-[12px] text-muted-foreground tabular-nums shrink-0">
                        {e.start_year}{e.end_year ? `–${e.end_year}` : e.is_current ? "–Present" : ""}
                      </span>
                    )}
                  </div>
                  {e.gpa && (
                    <p className="text-[12px] text-muted-foreground mt-2">
                      GPA <span className="text-foreground font-medium tabular-nums">{e.gpa}</span>
                    </p>
                  )}
                  {e.achievements && (
                    <p className="text-[13px] text-muted-foreground mt-2 leading-relaxed">
                      {e.achievements}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* SKILLS */}
        {skills.length > 0 && (
          <Section label="Skills">
            <div className="space-y-6">
              {Object.entries(skillsByCat).map(([cat, list]) =>
                list.length > 0 ? (
                  <div key={cat}>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-medium mb-3">
                      {categoryLabel(cat)}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {list.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center px-3 h-7 rounded-full border border-border/70 bg-background text-[12.5px] text-foreground/90 font-medium"
                        >
                          {s.name}
                          {s.proficiency && (
                            <span className="ml-1.5 text-muted-foreground/80 font-normal">· {s.proficiency}</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null
              )}
            </div>
          </Section>
        )}

        {/* FOOTER */}
        <footer className="mt-24 pt-8 border-t border-border/60 flex items-center justify-between">
          <Link
            to="/"
            className="text-[12px] text-muted-foreground hover:text-foreground transition-colors"
          >
            Made with <span className="font-semibold text-foreground">EduPath</span>
          </Link>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            edupath.uz/p/{portfolio.username}
          </span>
        </footer>
      </main>
    </div>
  );
}

/* ─────────── primitives ─────────── */

function Section({ label, count, children }: { label: string; count?: number; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="mt-16 first:mt-0"
    >
      <div className="flex items-baseline justify-between mb-6">
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
          {label}
        </h2>
        {count !== undefined && (
          <span className="text-[11px] text-muted-foreground tabular-nums">{count}</span>
        )}
      </div>
      {children}
    </motion.section>
  );
}

function ContactLink({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-border/70 bg-background text-[12.5px] text-foreground/90 font-medium hover:border-foreground/40 hover:bg-secondary/50 transition-all"
    >
      <Icon className="w-3.5 h-3.5" /> {label}
    </a>
  );
}

function ScoreCell({ label, value, max }: { label: string; value: string; max: string }) {
  return (
    <div className="px-5 py-6 text-center">
      <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">{label}</p>
      <p className="text-3xl md:text-4xl font-semibold tracking-tight tabular-nums mt-2 text-foreground">
        {value}
      </p>
      <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">/ {max}</p>
    </div>
  );
}

function categoryLabel(cat: string) {
  return ({ technical: "Technical", language: "Languages", soft: "Soft skills", certificate: "Certificates" } as const)[cat as "technical"] || cat;
}
