import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, Award, Lightbulb, Compass } from "lucide-react";
import { cn } from "@/lib/utils";

// Lazy-load tab content to keep bundle efficient
import { Suspense, lazy } from "react";
const UniversitiesTab = lazy(() => import("@/components/explore/UniversitiesTab"));
const ScholarshipsTab = lazy(() => import("@/components/explore/ScholarshipsTab"));
const ExtracurricularsTab = lazy(() => import("@/components/explore/ExtracurricularsTab"));

type ExploreTab = "universities" | "scholarships" | "extracurriculars";

const tabConfig = [
  { id: "universities" as const, label: "Universitetlar", icon: Building2, bg: "bg-blue-brand", text: "text-blue-brand", hsl: "hsl(210, 85%, 55%)" },
  { id: "scholarships" as const, label: "Grantlar", icon: Award, bg: "bg-coral", text: "text-coral", hsl: "hsl(25, 95%, 53%)" },
  { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb, bg: "bg-green-brand", text: "text-green-brand", hsl: "hsl(160, 70%, 42%)" },
];

export default function ExplorePage() {
  const { t } = useTranslation();
  const pt = usePT("explore");
  const [activeTab, setActiveTab] = useState<ExploreTab>("universities");

  const activeConfig = tabConfig.find(t => t.id === activeTab)!;

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header with smooth color transition */}
        <motion.div
          className="border-b-2 border-foreground text-white"
          animate={{ backgroundColor: activeConfig.hsl }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Compass className={cn("w-5 h-5 sm:w-7 sm:h-7", activeConfig.text)} />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2 sm:mb-3">
                {pt("title", "Tadqiqot")}
              </h1>
              <p className="text-white/80 max-w-xl text-sm sm:text-base lg:text-lg">
                {pt("subtitle", "Universitetlar, grantlar va faoliyatlarni kashf eting")}
              </p>
            </motion.div>
          </div>
        </motion.div>

        {/* Tab Navigation */}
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
                      "gap-1.5 sm:gap-2 font-bold uppercase tracking-tight shrink-0 h-10 sm:h-11 relative",
                      isActive && "shadow-brutal-sm"
                    )}
                  >
                    <div className={cn(
                      "w-5 h-5 flex items-center justify-center shrink-0 transition-colors duration-300",
                      !isActive && tab.bg
                    )}>
                      <tab.icon className={cn(
                        "h-3.5 w-3.5 sm:h-4 sm:w-4",
                        !isActive ? "text-white" : ""
                      )} />
                    </div>
                    <span className="text-xs sm:text-sm">{tab.label}</span>
                    {/* Active underline indicator */}
                    {isActive && (
                      <motion.div
                        layoutId="exploreTabIndicator"
                        className={cn("absolute -bottom-[3px] left-0 right-0 h-[3px]", tab.bg)}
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
                <div className="w-16 h-16 bg-secondary flex items-center justify-center animate-pulse">
                  <Compass className="h-8 w-8 opacity-50" />
                </div>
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
