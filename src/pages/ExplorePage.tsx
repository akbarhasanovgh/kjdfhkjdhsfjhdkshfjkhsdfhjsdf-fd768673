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
  { id: "universities" as const, label: "Universitetlar", icon: Building2 },
  { id: "scholarships" as const, label: "Grantlar", icon: Award },
  { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb },
  { id: "recommendations" as const, label: "AI Tavsiyalar", icon: Sparkles },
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
      <div className="relative min-h-screen overflow-hidden">
        <SeasonalBackdrop />
        {/* Hero header — soft, layered, Apple-style */}
        <div className="relative">
          {/* Soft ambient glows only — no opaque wash, so the seasonal backdrop bleeds through */}
          <div className="absolute -top-32 -right-20 w-[500px] h-[500px] rounded-full bg-accent/10 blur-3xl pointer-events-none" />
          <div className="absolute -top-20 -left-32 w-[400px] h-[400px] rounded-full bg-primary/5 blur-3xl pointer-events-none" />

          <div className="container-app relative max-w-7xl pt-[clamp(2rem,5vw,3.5rem)] pb-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-3xl"
            >
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.04em] text-foreground mb-4">
                {pt("title", "Kashf etish")}
              </h1>
              <p className="text-muted-foreground text-base sm:text-lg leading-relaxed">
                {pt("subtitle", "Universitetlar, grantlar va darsdan tashqari faoliyatlarni bir joyda toping.")}
              </p>
            </motion.div>

            {/* Pill tab navigation — aligned to content, glassmorphic */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 overflow-x-auto scrollbar-hide -mx-4 sm:mx-0 px-4 sm:px-0"
            >
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-muted/60 backdrop-blur-xl border border-border/60">
                {tabConfig.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "relative inline-flex items-center justify-center gap-2 h-9 px-4 rounded-full text-sm font-medium tracking-tight transition-colors duration-200 shrink-0",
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
                      <tab.icon className="relative h-4 w-4" strokeWidth={2} />
                      <span className="relative whitespace-nowrap leading-none">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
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
