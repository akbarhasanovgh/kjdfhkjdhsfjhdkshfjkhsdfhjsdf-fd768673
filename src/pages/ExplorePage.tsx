import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Building2, Award, Lightbulb, Compass } from "lucide-react";
import { cn } from "@/lib/utils";

// Lazy-load tab content to keep bundle efficient
import { Suspense, lazy } from "react";
const UniversitiesTab = lazy(() => import("@/components/explore/UniversitiesTab"));
const ScholarshipsTab = lazy(() => import("@/components/explore/ScholarshipsTab"));
const ExtracurricularsTab = lazy(() => import("@/components/explore/ExtracurricularsTab"));

type ExploreTab = "universities" | "scholarships" | "extracurriculars";

export default function ExplorePage() {
  const { t } = useTranslation();
  const pt = usePT("explore");
  const [activeTab, setActiveTab] = useState<ExploreTab>("universities");

  const tabs = [
    { id: "universities" as const, label: "Universitetlar", icon: Building2, color: "bg-blue-brand" },
    { id: "scholarships" as const, label: "Grantlar", icon: Award, color: "bg-yellow-brand" },
    { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb, color: "bg-coral" },
  ];

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b-2 border-foreground bg-blue-brand text-white">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 sm:w-7 sm:h-7 text-blue-brand" />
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
        </div>

        {/* Tab Navigation */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="p-3 sm:p-4 lg:p-6 max-w-7xl mx-auto">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1">
              {tabs.map((tab) => (
                <Button
                  key={tab.id}
                  variant={activeTab === tab.id ? "default" : "outline"}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "gap-1.5 sm:gap-2 font-bold uppercase tracking-tight shrink-0 h-10 sm:h-11",
                    activeTab === tab.id && "shadow-brutal-sm"
                  )}
                >
                  <div className={cn(
                    "w-5 h-5 flex items-center justify-center shrink-0",
                    activeTab !== tab.id && tab.color
                  )}>
                    <tab.icon className={cn(
                      "h-3.5 w-3.5 sm:h-4 sm:w-4",
                      activeTab !== tab.id ? "text-white" : ""
                    )} />
                  </div>
                  <span className="text-xs sm:text-sm">{tab.label}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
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
      </div>
    </SidebarLayout>
  );
}
