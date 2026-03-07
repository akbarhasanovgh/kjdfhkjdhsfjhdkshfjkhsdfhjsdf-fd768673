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
  { id: "universities" as const, label: "Universitetlar", icon: Building2 },
  { id: "scholarships" as const, label: "Grantlar", icon: Award },
  { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb },
];

export default function ExplorePage() {
  const { t } = useTranslation();
  const pt = usePT("explore");
  const [activeTab, setActiveTab] = useState<ExploreTab>("universities");

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Minimal page header */}
        <div className="border-b border-border bg-background">
          <div className="p-4 sm:px-6 lg:px-10 max-w-7xl mx-auto py-5 sm:py-6">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              {pt("title", "Tadqiqot")}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {pt("subtitle", "Universitetlar, grantlar va faoliyatlarni kashf eting")}
            </p>
          </div>
        </div>

        {/* Unified tab navigation — consistent style for all tabs */}
        <div className="border-b border-border bg-background">
          <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto">
            <div className="flex gap-1 overflow-x-auto scrollbar-hide -mb-px">
              {tabConfig.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors shrink-0",
                      isActive
                        ? "border-foreground text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                    )}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </button>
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
