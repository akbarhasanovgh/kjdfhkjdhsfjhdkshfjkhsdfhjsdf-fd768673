// WelcomePage — `/`
// ─────────────────────────────────────────────────────────────────────────────
// First page anyone lands on. Calm, Apple-restraint welcome. Sidebar is fully
// visible so users can navigate freely. Each section is described authentically
// so visitors know exactly what to expect — no marketing fluff, no fake stats.
// ─────────────────────────────────────────────────────────────────────────────

import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowUpRight, Compass, BookOpen, Flame, GraduationCap,
  Sparkles, ScrollText, Layout, MessageSquare,
} from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

type Section = {
  title: string;
  to: string;
  icon: React.ElementType;
  blurb: string;
  bullets: string[];
};

const sections: Section[] = [
  {
    title: "Uy",
    to: "/home",
    icon: Layout,
    blurb: "Shaxsiy boshqaruv markazingiz — maqsadli universitetlar, vazifalar va odatlar.",
    bullets: ["Maqsad universitetlar", "Bugungi vazifalar", "Odatlar va seriya"],
  },
  {
    title: "Kashf etish",
    to: "/explore",
    icon: Compass,
    blurb: "Universitetlar, stipendiyalar va faollik g'oyalarining yagona katalogi.",
    bullets: ["1000+ universitet", "Stipendiyalar", "Extracurricular g'oyalar"],
  },
  {
    title: "O'rganish",
    to: "/learning",
    icon: BookOpen,
    blurb: "Video kurslar, lug'at, hikoyalar va doska — o'qishning barcha asboblari.",
    bullets: ["YouTube asosidagi kurslar", "SRS lug'at", "Interaktiv doska"],
  },
  {
    title: "Tayyorgarlik",
    to: "/prepare",
    icon: Flame,
    blurb: "IELTS, SAT, DTM va AP imtihonlariga noldan to professional darajagacha.",
    bullets: ["Cambridge IELTS 10–19", "Real SAT testlari", "Tushuntirish bilan javoblar"],
  },
  {
    title: "Kitoblar",
    to: "/learning/books",
    icon: ScrollText,
    blurb: "Saralangan kitoblar — o'qing, belgilang, so'zlarni lug'atingizga saqlang.",
    bullets: ["PDF o'qish", "So'z saqlash", "Highlight va eslatmalar"],
  },
  {
    title: "Bot",
    to: "/advisor",
    icon: MessageSquare,
    blurb: "Shaxsiy AI maslahatchi — universitet tanlash, insho va savollarga javob.",
    bullets: ["Universitet tavsiyalari", "Insho tahlili", "24/7 javob"],
  },
];

export default function WelcomePage() {
  const { user } = useAuth();
  const { profile } = useProfile();

  useSEO({
    title: "EduPath — Universitetga tayyorgarlik platformasi",
    description:
      "SAT, IELTS, DTM va AP imtihonlariga tayyorgarlik. Universitet kashfi, lug'at, kurslar va AI maslahatchi — bir joyda.",
    keywords: "EduPath, SAT, IELTS, DTM, AP, universitet, tayyorgarlik",
  });

  const greetingName = profile?.full_name?.split(" ")[0];
  const heading = user
    ? `Xush kelibsiz${greetingName ? `, ${greetingName}` : ""}`
    : "Xush kelibsiz";

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        <SeasonalBackdrop />

        {/* ambient washes */}
        <div className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-primary/15 blur-3xl opacity-60" />
        <div className="pointer-events-none absolute top-20 right-10 w-[360px] h-[360px] rounded-full bg-violet-500/10 blur-3xl opacity-50" />

        <div className="relative container-app max-w-6xl py-[clamp(2.5rem,6vw,4.5rem)]">
          {/* Hero */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-1.5 mb-5 px-3 py-1 rounded-full bg-primary/10 ring-1 ring-primary/20 text-primary text-xs font-medium">
              <Sparkles className="w-3 h-3" /> EduPath
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.04em] text-foreground mb-4">
              {heading}
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
              Universitetga kirish yo'lingizdagi barcha asboblar bir joyda.
              Chap menyu orqali har qanday bo'limga o'ting — har birida nima
              borligini quyida ko'rishingiz mumkin.
            </p>

            {!user && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-colors"
                >
                  Bepul ro'yxatdan o'tish
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/learning"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-border text-sm font-medium text-foreground hover:bg-secondary/60 transition-colors"
                >
                  Avval ko'rib chiqish
                </Link>
              </div>
            )}
          </motion.div>

          {/* Section grid */}
          <div className="mt-12 sm:mt-16">
            <div className="mb-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Platformada nima bor
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sections.map((s, i) => {
                const Icon = s.icon;
                return (
                  <motion.div
                    key={s.to}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 + i * 0.05, duration: 0.4 }}
                  >
                    <Link
                      to={s.to}
                      className={cn(
                        "group relative block h-full p-6 rounded-3xl border border-border bg-card",
                        "transition-all duration-300 hover:-translate-y-[2px]",
                        "hover:border-foreground/20 hover:shadow-[0_20px_60px_-20px_hsl(var(--foreground)/0.15)]"
                      )}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-11 h-11 rounded-2xl bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center">
                          <Icon className="w-5 h-5 text-primary" strokeWidth={2.2} />
                        </div>
                        <ArrowUpRight
                          className="h-4 w-4 text-muted-foreground/50 transition-all duration-200 group-hover:text-foreground group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          strokeWidth={2.2}
                        />
                      </div>
                      <h3 className="text-xl font-semibold tracking-tight text-foreground mb-1.5">
                        {s.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                        {s.blurb}
                      </p>
                      <ul className="space-y-1.5">
                        {s.bullets.map((b) => (
                          <li
                            key={b}
                            className="flex items-center gap-2 text-[13px] text-foreground/80"
                          >
                            <span className="w-1 h-1 rounded-full bg-foreground/40" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
