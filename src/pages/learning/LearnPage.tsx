import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { GraduationCap, CaretRight, Sparkle, BookOpen, ProjectorScreen, PlayCircle, Fire } from "@phosphor-icons/react";
import { ClipboardCheck, Notebook } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export default function LearnPage() {
  const { t } = useTranslation();
  const pt = usePT("learn");

  useSEO({
    title: "O'rganish – SAT, IELTS tayyorgarlik va kurslar",
    description: "EduPath orqali SAT, IELTS, TOEFL testlariga tayyorlaning. Mock testlar, video kurslar va insho tahlili.",
    keywords: "SAT tayyorgarlik, IELTS tayyorgarlik, mock test, online kurslar, test prep, insho yozish",
  });

  const sections = [
    {
      title: pt("courses", "Kurslar"),
      description: "YouTube playlistlardan tuzilgan video darslar",
      icon: PlayCircle,
      to: "/learning/courses",
      color: "bg-blue-brand",
      accent: "border-blue-brand",
    },
    {
      title: pt("tests", "Testlar"),
      description: "SAT, IELTS va boshqa testlarga tayyorlaning",
      icon: ClipboardCheck,
      to: "/learning/mock-tests",
      color: "bg-coral",
      accent: "border-coral",
    },
    {
      title: "Insho",
      description: "Yozuvlar, eslatmalar va o'quv materiallari",
      icon: Notebook,
      to: "/learning/notebook",
      color: "bg-accent",
      accent: "border-accent",
    },
    {
      title: "Doska",
      description: "Interaktiv o'quv doskangizni yarating",
      icon: ProjectorScreen,
      to: "/learning/board",
      color: "bg-yellow-brand",
      accent: "border-yellow-brand",
    },
    {
      title: "Tayyorgarlik",
      description: "IELTS, SAT, DTM, AP darslari va mashqlar",
      icon: Fire,
      to: "/prepare",
      color: "bg-pink-brand",
      accent: "border-pink-brand",
    },
  ];

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b-2 border-foreground bg-accent text-white">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5 sm:w-7 sm:h-7 text-accent" />
                </div>
              </div>
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2 sm:mb-3">
                {pt("title", t("nav.learning"))}
              </h1>
              <p className="text-white/80 max-w-xl text-sm sm:text-base lg:text-lg">
                {pt("subtitle", "Test tayyorgarligi va o'quv vositalaringiz")}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-10 max-w-5xl mx-auto">
          <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-yellow-brand flex items-center justify-center shrink-0">
              <Sparkle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-foreground" weight="bold" />
            </div>
            <h2 className="text-base sm:text-xl font-black uppercase tracking-tight">
              O'quv vositalari
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {sections.map((section, i) => (
              <motion.div
                key={section.to}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -6 }}
              >
                <Link to={section.to}>
                  <Card className={cn(
                    "overflow-hidden hover:shadow-brutal transition-all duration-300 group cursor-pointer h-full",
                    "border-2 border-foreground"
                  )}>
                    <CardContent className="p-6 sm:p-8">
                      <div className={cn(
                        "w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center mb-4 sm:mb-6",
                        section.color
                      )}>
                        <section.icon className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                      </div>
                      <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight mb-2 group-hover:text-blue-brand transition-colors">
                        {section.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {section.description}
                      </p>
                      <div className="flex items-center text-sm font-bold uppercase tracking-wide text-muted-foreground group-hover:text-foreground transition-colors">
                        Boshlash
                        <CaretRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" weight="bold" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
