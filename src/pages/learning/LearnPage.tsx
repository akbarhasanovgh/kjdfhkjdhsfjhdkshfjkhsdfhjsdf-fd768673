import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { motion } from "framer-motion";
import { ClipboardCheck, Notebook, ArrowUpRight, Presentation, Play, Flame } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

export default function LearnPage() {
  const { t } = useTranslation();
  const pt = usePT("learn");
  const isMobile = useIsMobile();

  useSEO({
    title: "O'rganish – SAT, IELTS tayyorgarlik va kurslar",
    description: "EduPath orqali SAT, IELTS, TOEFL testlariga tayyorlaning. Mock testlar, video kurslar va insho tahlili.",
    keywords: "SAT tayyorgarlik, IELTS tayyorgarlik, mock test, online kurslar, test prep, insho yozish",
  });

  const sections = [
    {
      title: pt("courses", "Kurslar"),
      description: "YouTube playlistlardan tuzilgan video darslar — SAT, IELTS, AP va boshqalar uchun bosqichma-bosqich.",
      icon: Play,
      to: "/learning/courses",
      tone: { bg: "bg-sky-500/10", ring: "ring-sky-500/20", text: "text-sky-500", glow: "bg-sky-500/30" },
    },
    {
      title: pt("tests", "Testlar"),
      description: "Real SAT va IELTS mock testlari. Har bir savolga batafsil tushuntirish va tahlil.",
      icon: ClipboardCheck,
      to: "/learning/mock-tests",
      tone: { bg: "bg-orange-500/10", ring: "ring-orange-500/20", text: "text-orange-500", glow: "bg-orange-500/30" },
    },
    {
      title: "Insho",
      description: "AI yordamida insho yozish — IELTS Writing va Common App esselari uchun tahlil va baho.",
      icon: Notebook,
      to: "/learning/notebook",
      tone: { bg: "bg-violet-500/10", ring: "ring-violet-500/20", text: "text-violet-500", glow: "bg-violet-500/30" },
    },
    // Doska is desktop-only — phones don't get a useful whiteboard experience
    ...(!isMobile
      ? [{
          title: "Doska",
          description: "Cheksiz interaktiv doska — chizing, formulalarni yeching, PDF va veb-saytlarni qo'shing.",
          icon: Presentation,
          to: "/learning/board",
          tone: { bg: "bg-amber-500/10", ring: "ring-amber-500/20", text: "text-amber-500", glow: "bg-amber-500/30" },
        }]
      : []),
    {
      title: "Tayyorgarlik",
      description: "IELTS, SAT, DTM va AP imtihonlari uchun tematik darslar, mashqlar va tushuntirishlar.",
      icon: Flame,
      to: "/prepare",
      tone: { bg: "bg-rose-500/10", ring: "ring-rose-500/20", text: "text-rose-500", glow: "bg-rose-500/30" },
    },
  ];

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        <SeasonalBackdrop />

        {/* Hero — Apple/OnePrep style, no rectangle card */}
        <div className="relative overflow-hidden">
          <div className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-sky-500/20 blur-3xl opacity-40 pointer-events-none" />
          <div className="absolute -top-24 right-12 w-[360px] h-[360px] rounded-full bg-orange-500/20 blur-3xl opacity-40 pointer-events-none" />
          <div className="absolute top-10 left-1/3 w-[280px] h-[280px] rounded-full bg-violet-500/15 blur-3xl opacity-40 pointer-events-none" />

          <div className="container-app relative max-w-6xl py-[clamp(2rem,5vw,4rem)]">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl"
            >
              <h1 className="text-display mb-3">
                {pt("title", t("nav.learning"))}
              </h1>
              <p className="text-body-lg text-muted-foreground max-w-xl">
                {pt("subtitle", "Test tayyorgarligi va o'quv vositalaringiz bir joyda.")}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Section grid */}
        <div className="container-app relative max-w-6xl pb-[clamp(3rem,6vw,4rem)]">
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
            {sections.map((section, i) => {
              const { Icon } = { Icon: section.icon };
              return (
                <motion.div
                  key={section.to}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.06, duration: 0.35 }}
                >
                  <Link
                    to={section.to}
                    className={cn(
                      "group relative block text-left rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden p-6 h-full",
                      "transition-all duration-300",
                      "hover:-translate-y-1 hover:border-border hover:shadow-[0_20px_60px_-20px_hsl(var(--foreground)/0.15)]"
                    )}
                  >
                    {/* ambient glow */}
                    <div
                      className={cn(
                        "absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-40 transition-opacity group-hover:opacity-70",
                        section.tone.glow
                      )}
                    />

                    <div className="relative flex flex-col h-full">
                      <div className="flex items-start justify-between mb-5">
                        <div
                          className={cn(
                            "w-12 h-12 rounded-2xl flex items-center justify-center ring-1",
                            section.tone.bg,
                            section.tone.ring
                          )}
                        >
                          <Icon className={cn("h-6 w-6", section.tone.text)} strokeWidth={2.2} />
                        </div>
                        <ArrowUpRight
                          className="h-5 w-5 text-muted-foreground/60 transition-all duration-200 group-hover:text-foreground group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          strokeWidth={2.2}
                        />
                      </div>

                      <h3 className="text-2xl font-semibold tracking-tight mb-1.5">
                        {section.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {section.description}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
