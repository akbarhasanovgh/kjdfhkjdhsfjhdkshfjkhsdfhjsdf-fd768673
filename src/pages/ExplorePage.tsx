import { useState, Suspense, lazy } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { SidebarLayout } from "@/components/SidebarLayout";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, Award, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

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

  useSEO({
    title: "Universitetlar, grantlar va faoliyatlar",
    description: "Xorijiy universitetlar, stipendiyalar va darsdan tashqari faoliyatlarni kashf eting.",
    keywords: "universitetlar, stipendiya, grant, scholarship, xorijda o'qish, extracurricular",
  });

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-background">
        {/* Hero header — soft, layered, Apple-style */}
        <div className="relative overflow-hidden">
          {/* Ambient background */}
          <div className="absolute inset-0 bg-gradient-to-b from-secondary/40 via-background to-background" />
          <div className="absolute -top-32 -right-20 w-[500px] h-[500px] rounded-full bg-accent/10 blur-3xl pointer-events-none" />
          <div className="absolute -top-20 -left-32 w-[400px] h-[400px] rounded-full bg-primary/5 blur-3xl pointer-events-none" />

          <div className="relative px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 pb-6 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-foreground/5 backdrop-blur-xl border border-border/40 mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                <span className="text-xs font-medium tracking-tight text-muted-foreground">Kashf etish markazi</span>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight mb-3 text-foreground">
                {pt("title", "Kashf etish")}
              </h1>
              <p className="text-muted-foreground max-w-xl text-base sm:text-lg leading-relaxed">
                {pt("subtitle", "Universitetlar, grantlar va darsdan tashqari faoliyatlarni bir joyda toping.")}
              </p>
            </motion.div>
          </div>

          {/* Pill tab navigation — sticky, glassmorphic */}
          <div className="sticky top-0 z-30 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto pb-4">
            <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-background/70 backdrop-blur-2xl border border-border/40 shadow-sm">
              {tabConfig.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-sm font-medium tracking-tight transition-colors duration-200",
                      isActive ? "text-background" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="exploreTabPill"
                        className="absolute inset-0 rounded-full bg-foreground"
                        transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      />
                    )}
                    <tab.icon className="relative h-4 w-4" strokeWidth={2.2} />
                    <span className="relative">{tab.label}</span>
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
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </SidebarLayout>
  );
}
