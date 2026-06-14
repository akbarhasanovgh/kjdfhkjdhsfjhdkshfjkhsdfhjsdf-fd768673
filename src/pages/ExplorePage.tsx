import { useState, Suspense, lazy } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, Award, Lightbulb, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const UniversitiesTab = lazy(() => import("@/components/explore/UniversitiesTab"));
const ScholarshipsTab = lazy(() => import("@/components/explore/ScholarshipsTab"));
const ExtracurricularsTab = lazy(() => import("@/components/explore/ExtracurricularsTab"));
const RecommendationsTab = lazy(() => import("@/components/explore/RecommendationsTab"));

type ExploreTab = "universities" | "scholarships" | "extracurriculars" | "recommendations";

const tabConfig = [
  { id: "recommendations" as const, label: "AI Tavsiyalar", icon: Sparkles },
  { id: "universities" as const, label: "Universitetlar", icon: Building2 },
  { id: "scholarships" as const, label: "Grantlar", icon: Award },
  { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb },
];

export default function ExplorePage() {
  const { t } = useTranslation();
  const pt = usePT("explore");
  const [activeTab, setActiveTab] = useState<ExploreTab>("recommendations");

  useSEO({
    title: "Universitetlar, grantlar va faoliyatlar",
    description: "Xorijiy universitetlar, stipendiyalar va darsdan tashqari faoliyatlarni kashf eting.",
    keywords: "universitetlar, stipendiya, grant, scholarship, xorijda o'qish, extracurricular",
  });

  return (
    <SidebarLayout>
      <div className="relative min-h-screen overflow-hidden">
        <SeasonalBackdrop />
        {/* Hero header removed per request */}

        {/* Pill tab navigation — large, centered, prominent */}
        <div className="sticky top-0 z-30 container-app max-w-7xl pt-4 pb-4">
          <div className="overflow-x-auto scrollbar-hide -mx-4 sm:mx-0 px-4 sm:px-0 flex sm:justify-center">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-full bg-background/70 backdrop-blur-2xl border border-border/60 shadow-sm mx-auto sm:mx-0">
              {tabConfig.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative inline-flex items-center justify-center gap-2 sm:gap-2.5 h-11 sm:h-12 px-4 sm:px-6 rounded-full text-[13px] sm:text-[14px] font-semibold tracking-tight transition-colors duration-200 shrink-0",
                      isActive ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="exploreTabPill"
                        className="absolute inset-0 rounded-full bg-primary shadow-sm"
                        transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      />
                    )}
                    <tab.icon className="relative h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={2.2} />
                    <span className="relative whitespace-nowrap leading-none">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-24">
                  <div className="w-6 h-6 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
                </div>
              }
            >
              {activeTab === "universities" && <UniversitiesTab />}
              {activeTab === "scholarships" && <ScholarshipsTab />}
              {activeTab === "extracurriculars" && <ExtracurricularsTab />}
              {activeTab === "recommendations" && <RecommendationsTab />}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </SidebarLayout>
  );
}
