import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Buildings, Trophy, Lightbulb, Compass } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

// Lazy-load tab content to keep bundle efficient
import { Suspense, lazy } from "react";
const UniversitiesTab = lazy(() => import("@/components/explore/UniversitiesTab"));
const ScholarshipsTab = lazy(() => import("@/components/explore/ScholarshipsTab"));
const ExtracurricularsTab = lazy(() => import("@/components/explore/ExtracurricularsTab"));

type ExploreTab = "universities" | "scholarships" | "extracurriculars";

const tabConfig = [
  { id: "universities" as const, label: "Universitetlar", icon: Buildings },
  { id: "scholarships" as const, label: "Grantlar", icon: Trophy },
  { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb },
];

export default function ExplorePage() {
  const { t } = useTranslation();
  const pt = usePT("explore");
  const [activeTab, setActiveTab] = useState<ExploreTab>("universities");

  useSEO({
    title: "Universitetlar, grantlar va faoliyatlar",
    description: "Xorijiy universitetlar, stipendiyalar va darsdan tashqari faoliyatlarni kashf eting. O'zingizga mos universitetni toping.",
    keywords: "universitetlar, stipendiya, grant, scholarship, xorijda o'qish, extracurricular, faoliyat",
  });

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Consistent orange header — same as all other pages */}
        <div className="bg-accent border-b-2 border-foreground text-accent-foreground">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 sm:w-7 sm:h-7 text-accent" />
                </div>
              </div>
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2 sm:mb-3">
                {pt("title", "Kashf etish")}
              </h1>
              <p className="text-white/80 max-w-xl text-sm sm:text-base lg:text-lg">
                {pt("subtitle", "Universitetlar, grantlar va faoliyatlarni kashf eting")}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Unified tab navigation — consistent style for all tabs */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="p-3 sm:p-4 lg:p-6 max-w-7xl mx-auto">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1">
              {tabConfig.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <Button
                    key={tab.id}
                    variant={isActive ? "default" : "outline"}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "gap-1 sm:gap-2 font-bold uppercase tracking-tight shrink-0 h-9 sm:h-11 px-2.5 sm:px-4 relative",
                      isActive && "shadow-brutal-sm"
                    )}
                  >
                    <tab.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="text-[11px] sm:text-sm">{tab.label}</span>
                    {/* Active underline indicator */}
                    {isActive && (
                      <motion.div
                        layoutId="exploreTabIndicator"
                        className="absolute -bottom-[3px] left-0 right-0 h-[3px] bg-accent"
                        transition={{ type: "spring", stiffness: 500, damping: 35 }}
                      />
                    )}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content with fade transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <Suspense fallback={
              <div className="flex items-center justify-center py-20">
                <div className="w-6 h-6 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
              </div>
            }>
              {activeTab === "universities" && <UniversitiesTab />}
              {activeTab === "scholarships" && <ScholarshipsTab />}
              {activeTab === "extracurriculars" && <ExtracurricularsTab />}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </SidebarLayout>
  );
}
