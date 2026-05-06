import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { useTheme } from "@/hooks/useTheme";
import { useSEO } from "@/hooks/useSEO";
import { useSeasonalAnimations } from "@/hooks/useSeasonalAnimations";
import { cn } from "@/lib/utils";
import { Sun, Moon, Sparkles, Settings as SettingsIcon, Check, Snowflake } from "lucide-react";
import { motion } from "framer-motion";

type ThemeOption = {
  id: "light" | "dark";
  label: string;
  description: string;
  icon: typeof Sun;
  preview: string; // tailwind classes for the swatch
};

const THEMES: ThemeOption[] = [
  {
    id: "light",
    label: "Yorug'",
    description: "Yorqin va toza interfeys",
    icon: Sun,
    preview: "bg-gradient-to-br from-white to-slate-100 border-slate-200",
  },
  {
    id: "dark",
    label: "Qorong'u",
    description: "Ko'zga qulay tungi rejim",
    icon: Moon,
    preview: "bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700",
  },
];

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { enabled: seasonalEnabled, setEnabled: setSeasonalEnabled } = useSeasonalAnimations();
  useSEO({ title: "Sozlamalar — EduPath", description: "Hisob va interfeys sozlamalari" });

  const handleSelect = (id: "light" | "dark") => {
    if (id !== theme) toggleTheme();
  };

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        <SeasonalBackdrop />
        <div className="container-app relative z-10 max-w-3xl py-[clamp(1.5rem,4vw,2.5rem)]">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-2xl bg-foreground/[0.06] flex items-center justify-center">
              <SettingsIcon className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <h1 className="text-headline">
              Sozlamalar
            </h1>
          </div>
          <p className="text-sm text-muted-foreground ml-13">
            Interfeys va hisobingizni sozlang
          </p>
        </motion.div>

        {/* Preferences section */}
        <section className="space-y-6">
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/80 mb-3 px-1">
              Afzalliklar
            </h2>
            <div className="rounded-3xl border border-border/60 bg-card/50 backdrop-blur-xl p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="text-base font-semibold tracking-tight">
                  Mavzu rejimi
                </h3>
                <p className="text-[13px] text-muted-foreground mt-0.5">
                  Interfeys rangini tanlang
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {THEMES.map((opt) => {
                  const active = theme === opt.id;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleSelect(opt.id)}
                      className={cn(
                        "group relative text-left rounded-2xl p-4 border-2 transition-all duration-200",
                        active
                          ? "border-foreground bg-foreground/[0.04]"
                          : "border-border/60 hover:border-foreground/40 hover:bg-foreground/[0.02]"
                      )}
                    >
                      {/* Preview swatch */}
                      <div
                        className={cn(
                          "h-20 w-full rounded-xl border mb-3 flex items-center justify-center",
                          opt.preview
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-6 w-6",
                            opt.id === "dark" ? "text-amber-300" : "text-amber-500"
                          )}
                          strokeWidth={2.2}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[14px] font-semibold tracking-tight">
                            {opt.label}
                          </div>
                          <div className="text-[12px] text-muted-foreground">
                            {opt.description}
                          </div>
                        </div>
                        {active && (
                          <div className="h-5 w-5 rounded-full bg-foreground text-background flex items-center justify-center shrink-0">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}

                {/* Coming-soon placeholder slot */}
                <div
                  className={cn(
                    "relative text-left rounded-2xl p-4 border-2 border-dashed border-border/60 bg-muted/20",
                    "flex flex-col items-center justify-center min-h-[140px] sm:col-span-2"
                  )}
                >
                  <Sparkles className="h-5 w-5 text-muted-foreground mb-1.5" />
                  <div className="text-[13px] font-medium text-muted-foreground">
                    Yangi rejimlar tez orada
                  </div>
                  <div className="text-[11.5px] text-muted-foreground/70 mt-0.5">
                    Sepia, Solarized, va boshqalar
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Seasonal animations toggle */}
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/80 mb-3 px-1">
              Animatsiyalar
            </h2>
            <div className="rounded-2xl border border-border bg-card shadow-xs p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Snowflake className="h-5 w-5 text-primary" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold tracking-tight">
                      Mavsumiy fon animatsiyalari
                    </h3>
                    <p className="text-[13px] text-muted-foreground mt-0.5 leading-relaxed">
                      Yil fasliga mos zarrachalar (qor, barg, gulbarg) sahifa fonida sokin harakatlanadi. Sukut bo'yicha o'chiq.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSeasonalEnabled(!seasonalEnabled)}
                  role="switch"
                  aria-checked={seasonalEnabled}
                  className={cn(
                    "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200",
                    seasonalEnabled ? "bg-primary" : "bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 h-6 w-6 rounded-full bg-background shadow-sm transition-transform duration-200",
                      seasonalEnabled ? "translate-x-[22px]" : "translate-x-0.5",
                    )}
                  />
                </button>
              </div>
            </div>
          </div>
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/80 mb-3 px-1">
              Hisob
            </h2>
            <div className="rounded-3xl border border-border/60 bg-card/50 backdrop-blur-xl p-5 sm:p-6">
              <p className="text-[13px] text-muted-foreground">
                Profil ma'lumotlarini tahrirlash uchun{" "}
                <a
                  href="/profile"
                  className="font-semibold text-foreground underline-offset-4 hover:underline"
                >
                  Profil
                </a>{" "}
                sahifasiga o'ting.
              </p>
            </div>
          </div>
        </section>
        </div>
      </div>
    </SidebarLayout>
  );
}
