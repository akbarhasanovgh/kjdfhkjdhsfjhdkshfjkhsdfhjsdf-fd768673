import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { GraduationCap, ClipboardCheck, Notebook, ChevronRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export default function LearnPage() {
  const { t } = useTranslation();
  const pt = usePT("learn");

  const sections = [
    {
      title: pt("tests", "Mock Testlar"),
      description: "SAT, IELTS va boshqa testlarga tayyorlaning",
      icon: ClipboardCheck,
      to: "/learning/mock-tests",
      color: "bg-coral",
      accent: "border-coral",
    },
    {
      title: pt("notebook", "Notebook"),
      description: "Yozuvlar, eslatmalar va o'quv materiallari",
      icon: Notebook,
      to: "/learning/notebook",
      color: "bg-blue-brand",
      accent: "border-blue-brand",
    },
  ];

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Minimal header */}
        <div className="border-b border-border bg-background">
          <div className="p-4 sm:px-6 lg:px-10 max-w-7xl mx-auto py-5 sm:py-6">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              {pt("title", t("nav.learning"))}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {pt("subtitle", "Test tayyorgarligi va o'quv vositalaringiz")}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-10 max-w-5xl mx-auto">
          <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-yellow-brand flex items-center justify-center shrink-0">
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-foreground" />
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
                        <ChevronRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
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
