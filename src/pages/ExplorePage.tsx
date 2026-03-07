import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { SidebarLayout } from "@/components/SidebarLayout";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, Award, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

import { Suspense, lazy } from "react";
const UniversitiesTab = lazy(() => import("@/components/explore/UniversitiesTab"));
const ScholarshipsTab = lazy(() => import("@/components/explore/ScholarshipsTab"));
const ExtracurricularsTab = lazy(() => import("@/components/explore/ExtracurricularsTab"));

type ExploreTab = "universities" | "scholarships" | "extracurriculars";

const tabConfig = [
  { id: "universities" as const, label: "Universitetlar", icon: Building2, shape: "circle", color: "bg-coral" },
  { id: "scholarships" as const, label: "Grantlar", icon: Award, shape: "square", color: "bg-blue-brand" },
  { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb, shape: "triangle", color: "bg-yellow-brand" },
];

// Bauhaus geometric shape component
function BauhausShape({ shape, className }: { shape: string; className?: string }) {
  if (shape === "circle") return <div className={cn("rounded-full", className)} />;
  if (shape === "triangle") return (
    <div className={cn("w-0 h-0", className)} style={{
      borderLeft: "6px solid transparent",
      borderRight: "6px solid transparent",
      borderBottom: "10px solid currentColor",
    }} />
  );
  return <div className={className} />;
}

export default function ExplorePage() {
  const { t } = useTranslation();
  const pt = usePT("explore");
  const [activeTab, setActiveTab] = useState<ExploreTab>("universities");

  const activeConfig = tabConfig.find(t => t.id === activeTab)!;

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-background">
        {/* Bauhaus header — geometric, bold, purposeful */}
        <div className="border-b border-border relative overflow-hidden">
          {/* Floating geometric accents */}
          <motion.div
            className="absolute top-3 right-8 w-6 h-6 rounded-full bg-coral/15"
            animate={{ y: [0, -8, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute top-8 right-24 w-4 h-4 bg-blue-brand/10"
            animate={{ rotate: [0, 90, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute bottom-4 right-16 w-3 h-3 bg-yellow-brand/15 rounded-full"
            animate={{ x: [0, 6, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          />

          <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto py-6 sm:py-8">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="flex items-center gap-4"
            >
              {/* Bauhaus geometric accent */}
              <motion.div
                className={cn("w-10 h-10 sm:w-12 sm:h-12 shrink-0", activeConfig.color)}
                animate={{ rotate: activeTab === "extracurriculars" ? 45 : 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                style={{ borderRadius: activeTab === "universities" ? "50%" : activeTab === "scholarships" ? "0%" : "4px" }}
              />
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {pt("title", "Tadqiqot")}
                </h1>
                <motion.p
                  key={activeTab}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-muted-foreground text-sm mt-0.5"
                >
                  {activeTab === "universities" && "Dunyoning eng yaxshi universitetlarini kashf eting"}
                  {activeTab === "scholarships" && "Grant va stipendiyalarni toping"}
                  {activeTab === "extracurriculars" && "Faoliyat g'oyalari va AI tahlil"}
                </motion.p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Bauhaus tab navigation */}
        <div className="border-b border-border bg-background sticky top-0 z-30">
          <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto">
            <div className="flex gap-0 overflow-x-auto scrollbar-hide">
              {tabConfig.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex items-center gap-2.5 px-5 py-3.5 text-sm font-bold relative transition-colors shrink-0",
                      isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    whileTap={{ scale: 0.97 }}
                  >
                    {/* Geometric shape indicator */}
                    <motion.div
                      className={cn(
                        "w-2.5 h-2.5 transition-colors duration-300",
                        isActive ? tab.color : "bg-border",
                        tab.shape === "circle" && "rounded-full",
                      )}
                      animate={isActive ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                      transition={{ duration: 0.4 }}
                      style={tab.shape === "triangle" ? { transform: "rotate(45deg)" } : undefined}
                    />
                    {tab.label}

                    {/* Active underline with spring */}
                    {isActive && (
                      <motion.div
                        layoutId="bauhaus-tab-indicator"
                        className={cn("absolute bottom-0 left-0 right-0 h-[3px]", tab.color)}
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content with smooth transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <Suspense fallback={
              <div className="flex items-center justify-center py-20">
                <motion.div
                  className="flex gap-2"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      className={cn("w-3 h-3", tabConfig[i].color, tabConfig[i].shape === "circle" ? "rounded-full" : "")}
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
                    />
                  ))}
                </motion.div>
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
