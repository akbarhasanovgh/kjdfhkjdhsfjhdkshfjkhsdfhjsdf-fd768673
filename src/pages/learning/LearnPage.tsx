import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { motion } from "framer-motion";
import {
  ClipboardCheck,
  ArrowUpRight,
  Presentation,
  Play,
  BookOpen,
  BookText,
  Languages,
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

type Section = {
  title: string;
  description: string;
  icon: typeof Play;
  to: string;
};

export default function LearnPage() {
  const { t } = useTranslation();
  const pt = usePT("learn");
  const isMobile = useIsMobile();

  useSEO({
    title: "O'rganish – SAT, IELTS tayyorgarlik va kurslar",
    description:
      "EduPath orqali SAT, IELTS, TOEFL testlariga tayyorlaning. Mock testlar, video kurslar, kitoblar, hikoyalar va lug'at.",
    keywords:
      "SAT tayyorgarlik, IELTS tayyorgarlik, mock test, online kurslar, kitoblar, hikoyalar, lug'at",
  });

  const sections: Section[] = [
    {
      title: pt("courses", "Kurslar"),
      description:
        "YouTube playlistlardan tuzilgan video darslar — SAT, IELTS, AP va boshqalar uchun bosqichma-bosqich.",
      icon: Play,
      to: "/learning/courses",
    },
    // Testlar — hidden on mobile (already in bottom navbar)
    ...(!isMobile
      ? [
          {
            title: pt("tests", "Testlar"),
            description:
              "Real SAT va IELTS mock testlari. Har bir savolga batafsil tushuntirish va tahlil.",
            icon: ClipboardCheck,
            to: "/learning/mock-tests",
          } as Section,
        ]
      : []),
    // Doska — desktop only
    ...(!isMobile
      ? [
          {
            title: "Doska",
            description:
              "Cheksiz interaktiv doska — chizing, formulalarni yeching, PDF va veb-saytlarni qo'shing.",
            icon: Presentation,
            to: "/learning/board",
          } as Section,
        ]
      : []),
    {
      title: "Kitoblar",
      description:
        "Tanlangan ingliz tilidagi kitoblar — har sahifada lug'at va talaffuz yordami bilan o'qing.",
      icon: BookOpen,
      to: "/learning/books",
    },
    {
      title: "Hikoyalar",
      description:
        "Qisqa hikoyalar — daraja bo'yicha tanlang va o'qib, so'z boyligini oshiring.",
      icon: BookText,
      to: "/learning/stories",
    },
    {
      title: "Lug'at",
      description:
        "Shaxsiy lug'atingiz — yangi so'zlarni saqlang, takrorlang va SRS tizimi orqali yodlang.",
      icon: Languages,
      to: "/learning/vocabulary",
    },
  ];

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] bg-background">
        {/* Hero — V4 mono: no gradient blobs, just type */}
        <div className="container-app max-w-6xl pt-[clamp(2rem,5vw,4rem)] pb-[clamp(1.5rem,3vw,2.5rem)]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <h1 className="font-semibold tracking-[-0.04em] text-foreground text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] mb-3">
              {pt("title", t("nav.learning"))}
            </h1>
            <p className="text-muted-foreground text-[clamp(0.95rem,1.4vw,1.05rem)] max-w-xl">
              {pt("subtitle", "Test tayyorgarligi va o'quv vositalaringiz bir joyda.")}
            </p>
          </motion.div>
        </div>

        {/* Section grid — borderless tiles separated by hairlines */}
        <div className="container-app max-w-6xl pb-[clamp(3rem,6vw,4rem)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border rounded-2xl overflow-hidden border border-border">
            {sections.map((section, i) => {
              const Icon = section.icon;
              return (
                <motion.div
                  key={section.to}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.05, duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="bg-background"
                >
                  <Link
                    to={section.to}
                    className={cn(
                      "group relative flex flex-col h-full p-6 sm:p-7 min-h-[180px]",
                      "transition-colors duration-200",
                      "hover:bg-secondary/60 focus-visible:bg-secondary/60",
                      "focus:outline-none"
                    )}
                  >
                    <div className="flex items-start justify-between mb-6">
                      <Icon
                        className="h-6 w-6 text-foreground"
                        strokeWidth={1.75}
                      />
                      <ArrowUpRight
                        className="h-4 w-4 text-muted-foreground transition-all duration-200 group-hover:text-primary group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        strokeWidth={2}
                      />
                    </div>

                    <h3 className="text-xl sm:text-[1.35rem] font-semibold tracking-[-0.02em] text-foreground mb-1.5">
                      {section.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {section.description}
                    </p>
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
