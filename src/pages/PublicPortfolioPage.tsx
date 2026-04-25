import { useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import {
  usePortfolioByUsername, usePortfolioProjects, usePortfolioAchievements,
  usePortfolioEducation, usePortfolioSkills, trackPortfolioView,
} from "@/hooks/usePortfolio";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ExternalLink, Github, Linkedin, Send, Globe, Mail, MapPin, GraduationCap, Award, Briefcase, Sparkles, Loader2, ArrowLeft, Copy, Check } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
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

  useEffect(() => {
    if (username) trackPortfolioView(username);
  }, [username]);

  const shareUrl = portfolio ? getPublicUrl(`/p/${portfolio.username}`) : "";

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
        // user cancelled or unsupported — fall through to copy
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success("Havola nusxalandi");
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-3xl font-black mb-2" style={{ fontFamily: "Space Grotesk" }}>Portfolio topilmadi</h1>
        <p className="text-muted-foreground mb-6">Bu username mavjud emas yoki nashr qilinmagan.</p>
        <Button asChild><Link to="/">Bosh sahifa</Link></Button>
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

  useSEO({
    title: `${portfolio.display_name} — Portfolio`,
    description: portfolio.headline || portfolio.bio?.slice(0, 160) || `${portfolio.display_name} portfolio`,
    canonical: `${window.location.origin}/p/${portfolio.username}`,
  });

  return (
    <div className="min-h-screen bg-background" style={{ fontFamily: "DM Sans, sans-serif" }}>

      {/* Top nav */}
      <div className="border-b border-border/50 sticky top-0 z-50 bg-background/80 backdrop-blur-xl">
        <div className="container max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="text-sm font-bold flex items-center gap-2 hover:text-primary transition-colors" style={{ fontFamily: "Space Grotesk" }}>
            <ArrowLeft className="w-4 h-4" /> EduPath
          </Link>
          <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(window.location.href); }}>
            <ExternalLink className="w-3.5 h-3.5 mr-2" /> Ulashish
          </Button>
        </div>
      </div>

      {/* Cover */}
      {portfolio.cover_image_url ? (
        <div className="h-48 md:h-64 relative overflow-hidden">
          <img src={portfolio.cover_image_url} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" />
        </div>
      ) : (
        <div className="h-32 md:h-40 bg-gradient-to-br from-primary/10 via-accent/5 to-background" />
      )}

      {/* Hero */}
      <div className="container max-w-5xl mx-auto px-4 -mt-16 md:-mt-20 relative">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6">
            <div className="w-28 h-28 md:w-36 md:h-36 rounded-2xl overflow-hidden border-4 border-background shadow-2xl bg-secondary flex items-center justify-center shrink-0">
              {portfolio.avatar_url ? (
                <img src={portfolio.avatar_url} alt={portfolio.display_name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-black text-muted-foreground" style={{ fontFamily: "Space Grotesk" }}>{initials}</span>
              )}
            </div>
            <div className="flex-1 pb-2">
              <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-none" style={{ fontFamily: "Space Grotesk" }}>
                {portfolio.display_name}
              </h1>
              {portfolio.headline && <p className="text-lg md:text-xl text-muted-foreground mt-2">{portfolio.headline}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-sm text-muted-foreground">
                {portfolio.location && <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {portfolio.location}</span>}
                {portfolio.intended_major && <span className="flex items-center gap-1.5"><GraduationCap className="w-3.5 h-3.5" /> {portfolio.intended_major}</span>}
                {portfolio.graduation_year && <span>Class of {portfolio.graduation_year}</span>}
              </div>
            </div>
          </div>

          {/* Social links */}
          <div className="flex flex-wrap gap-2 mt-6">
            {portfolio.email_public && <SocialBtn href={`mailto:${portfolio.email_public}`} icon={Mail} label="Email" />}
            {portfolio.linkedin_url && <SocialBtn href={portfolio.linkedin_url} icon={Linkedin} label="LinkedIn" />}
            {portfolio.github_url && <SocialBtn href={portfolio.github_url} icon={Github} label="GitHub" />}
            {portfolio.telegram_url && <SocialBtn href={portfolio.telegram_url} icon={Send} label="Telegram" />}
            {portfolio.website_url && <SocialBtn href={portfolio.website_url} icon={Globe} label="Website" />}
          </div>
        </motion.div>

        {/* Bio */}
        {portfolio.bio && (
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-12">
            <p className="text-lg leading-relaxed text-foreground/90 max-w-3xl">{portfolio.bio}</p>
          </motion.section>
        )}

        {/* Test scores */}
        {(portfolio.sat_score || portfolio.ielts_score || portfolio.toefl_score) && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-10">
            <SectionHeader icon={Sparkles} title="Test scores" />
            <div className="grid grid-cols-3 gap-3 md:gap-4">
              {portfolio.sat_score && <ScoreCard label="SAT" value={portfolio.sat_score.toString()} max="1600" />}
              {portfolio.ielts_score && <ScoreCard label="IELTS" value={portfolio.ielts_score.toString()} max="9.0" />}
              {portfolio.toefl_score && <ScoreCard label="TOEFL" value={portfolio.toefl_score.toString()} max="120" />}
            </div>
          </motion.section>
        )}

        {/* Projects */}
        {projects.length > 0 && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-12">
            <SectionHeader icon={Briefcase} title="Projects" />
            <div className="grid md:grid-cols-2 gap-4">
              {projects.map((p) => (
                <Card key={p.id} className="overflow-hidden group hover:border-primary/50 transition-all">
                  {p.image_url && (
                    <div className="aspect-video overflow-hidden bg-secondary">
                      <img src={p.image_url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  )}
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xl font-bold leading-tight" style={{ fontFamily: "Space Grotesk" }}>{p.title}</h3>
                      {p.project_url && (
                        <a href={p.project_url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-muted-foreground hover:text-primary">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                    {p.role && <p className="text-xs uppercase tracking-wider text-primary font-bold">{p.role}</p>}
                    {p.description && <p className="text-sm text-muted-foreground leading-relaxed">{p.description}</p>}
                    {p.impact_metrics && <p className="text-sm font-semibold">📊 {p.impact_metrics}</p>}
                    {p.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {p.tags.map((t) => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
                      </div>
                    )}
                    {p.github_url && (
                      <a href={p.github_url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1">
                        <Github className="w-3 h-3" /> Code
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </motion.section>
        )}

        {/* Achievements */}
        {achievements.length > 0 && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="mt-12">
            <SectionHeader icon={Award} title="Achievements" />
            <div className="space-y-3">
              {achievements.map((a) => (
                <Card key={a.id} className="p-5 hover:border-primary/50 transition-all">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg" style={{ fontFamily: "Space Grotesk" }}>{a.title}</h3>
                      {a.organization && <p className="text-sm text-muted-foreground">{a.organization}</p>}
                      {a.description && <p className="text-sm mt-2">{a.description}</p>}
                    </div>
                    {a.date_received && (
                      <span className="text-xs uppercase tracking-wider text-muted-foreground shrink-0">
                        {new Date(a.date_received).toLocaleDateString("en", { month: "short", year: "numeric" })}
                      </span>
                    )}
                  </div>
                  {a.certificate_url && (
                    <a href={a.certificate_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1 mt-2">
                      <ExternalLink className="w-3 h-3" /> Sertifikat
                    </a>
                  )}
                </Card>
              ))}
            </div>
          </motion.section>
        )}

        {/* Education */}
        {education.length > 0 && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-12">
            <SectionHeader icon={GraduationCap} title="Education" />
            <div className="space-y-3">
              {education.map((e) => (
                <Card key={e.id} className="p-5">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-lg" style={{ fontFamily: "Space Grotesk" }}>{e.school_name}</h3>
                      {(e.degree || e.field) && <p className="text-sm text-muted-foreground">{[e.degree, e.field].filter(Boolean).join(" · ")}</p>}
                      {e.gpa && <p className="text-xs mt-1">GPA: <span className="font-semibold">{e.gpa}</span></p>}
                      {e.achievements && <p className="text-sm mt-2">{e.achievements}</p>}
                    </div>
                    {(e.start_year || e.end_year) && (
                      <span className="text-xs uppercase tracking-wider text-muted-foreground shrink-0">
                        {e.start_year} {e.end_year ? `— ${e.end_year}` : e.is_current ? "— Hozir" : ""}
                      </span>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </motion.section>
        )}

        {/* Skills */}
        {skills.length > 0 && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-12">
            <SectionHeader icon={Sparkles} title="Skills & Languages" />
            <div className="grid md:grid-cols-2 gap-4">
              {Object.entries(skillsByCat).map(([cat, list]) =>
                list.length > 0 ? (
                  <Card key={cat} className="p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold mb-3">{categoryLabel(cat)}</p>
                    <div className="flex flex-wrap gap-2">
                      {list.map((s) => (
                        <Badge key={s.id} variant="secondary" className="px-3 py-1.5 text-sm">
                          {s.name}{s.proficiency && <span className="ml-1.5 text-muted-foreground text-xs">· {s.proficiency}</span>}
                        </Badge>
                      ))}
                    </div>
                  </Card>
                ) : null
              )}
            </div>
          </motion.section>
        )}

        {/* Footer */}
        <footer className="mt-20 mb-10 pt-8 border-t border-border/50 text-center text-xs text-muted-foreground">
          <p>Powered by <Link to="/" className="font-bold text-foreground hover:text-primary">EduPath</Link></p>
        </footer>
      </div>
    </div>
  );
}

function SocialBtn({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-all text-sm">
      <Icon className="w-4 h-4" /> {label}
    </a>
  );
}

function SectionHeader({ icon: Icon, title }: { icon: any; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <Icon className="w-5 h-5 text-primary" />
      <h2 className="text-2xl md:text-3xl font-black tracking-tight" style={{ fontFamily: "Space Grotesk" }}>{title}</h2>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function ScoreCard({ label, value, max }: { label: string; value: string; max: string }) {
  return (
    <Card className="p-4 text-center">
      <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">{label}</p>
      <p className="text-3xl md:text-4xl font-black mt-1" style={{ fontFamily: "Space Grotesk" }}>{value}</p>
      <p className="text-xs text-muted-foreground">/ {max}</p>
    </Card>
  );
}

function categoryLabel(cat: string) {
  return { technical: "Technical", language: "Languages", soft: "Soft Skills", certificate: "Certificates" }[cat] || cat;
}
