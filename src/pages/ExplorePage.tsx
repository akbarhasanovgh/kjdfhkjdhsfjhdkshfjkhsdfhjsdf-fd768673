import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Building2, Award, Lightbulb, Compass } from "lucide-react";
import { cn } from "@/lib/utils";
import { Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";

const UniversitiesTab = lazy(() => import("@/components/explore/UniversitiesTab"));
const ScholarshipsTab = lazy(() => import("@/components/explore/ScholarshipsTab"));
const ExtracurricularsTab = lazy(() => import("@/components/explore/ExtracurricularsTab"));

type ExploreTab = "universities" | "scholarships" | "extracurriculars";

export default function ExplorePage() {
  const { t } = useTranslation();
  const pt = usePT("explore");
  const [activeTab, setActiveTab] = useState<ExploreTab>("universities");

  const tabs = [
    { id: "universities" as const, label: "Universitetlar", icon: Building2, accent: "hsl(215, 100%, 50%)" },
    { id: "scholarships" as const, label: "Grantlar", icon: Award, accent: "hsl(45, 100%, 45%)" },
    { id: "extracurriculars" as const, label: "Faoliyatlar", icon: Lightbulb, accent: "hsl(var(--accent))" },
  ];

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-background">
        {/* Header — clean, minimal */}
        <div className="border-b border-border/50 bg-background">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-5">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-2xl bg-[hsl(215,100%,96%)] flex items-center justify-center">
                  <Compass className="w-5 h-5 text-[hsl(215,100%,50%)]" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                    {pt("title", "Tadqiqot")}
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {pt("subtitle", "Universitetlar, grantlar va faoliyatlarni kashf eting")}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Tab Pills */}
            <div className="flex gap-1.5 mt-5 overflow-x-auto scrollbar-hide -mx-1 px-1">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <Button
                    key={tab.id}
                    variant="ghost"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "gap-2 rounded-full h-9 px-4 text-[13px] font-semibold shrink-0 transition-all duration-200",
                      active
                        ? "bg-foreground text-background hover:bg-foreground/90"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <tab.icon className="h-3.5 w-3.5" />
                    {tab.label}
                    {active && (
                      <div className="w-1.5 h-1.5 rounded-full ml-1" style={{ backgroundColor: tab.accent }} />
                    )}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        <Suspense fallback={
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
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
