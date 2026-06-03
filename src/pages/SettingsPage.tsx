import { SidebarLayout } from "@/components/SidebarLayout";

import { useTheme } from "@/hooks/useTheme";
import { useSEO } from "@/hooks/useSEO";
import { useSeasonalAnimations } from "@/hooks/useSeasonalAnimations";
import { useProfile } from "@/hooks/useProfile";
import { useAvatarOptions } from "@/hooks/useAvatarOptions";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { cn } from "@/lib/utils";
import { Sun, Moon, Sparkles, Settings as SettingsIcon, Check, Snowflake, Stars, CircleOff, User as UserIcon, Gamepad2, Flame, Plus, Minus, Orbit, Waves, Cloud, Sunset as SunsetIcon, Palette, Anchor } from "lucide-react";
import { motion } from "framer-motion";
import { useSidebarWidgets, type SidebarWidgetId } from "@/hooks/useSidebarWidgets";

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
  const { mode: ambientMode, setMode: setAmbientMode } = useSeasonalAnimations();
  const { profile, updateProfile } = useProfile();
  const { data: avatars } = useAvatarOptions();
  const currentAvatar = avatars?.find((a) => a.image_url === profile?.avatar_url);
  const { isInstalled, toggle } = useSidebarWidgets();

  const SIDEBAR_WIDGETS: {
    id: SidebarWidgetId;
    label: string;
    description: string;
    icon: typeof Sun;
    iconClass: string;
  }[] = [
    {
      id: "stories",
      label: "Hikoyalar",
      description: "AI ingliz tilidagi qisqa hikoyalar va lug'at amaliyoti",
      icon: Sparkles,
      iconClass: "text-violet-500",
    },
    {
      id: "games",
      label: "O'yinlar",
      description: "O'rganishni qiziqarli qiladigan mini o'yinlar",
      icon: Gamepad2,
      iconClass: "text-violet-500",
    },
    {
      id: "scroll",
      label: "Scroll",
      description: "Qisqa kontent va qiziqarli faktlar lentasi",
      icon: Flame,
      iconClass: "text-orange-500",
    },
  ];

  const AMBIENT_OPTIONS: {
    id: "off" | "seasonal" | "space" | "blackhole" | "aurora" | "nebula" | "sunset" | "mesh" | "ocean";
    label: string;
    description: string;
    icon: typeof Sun;
    swatch: string;
    iconClass: string;
  }[] = [
    {
      id: "off",
      label: "O'chiq",
      description: "Sokin va sof, hech qanday animatsiyasiz",
      icon: CircleOff,
      swatch: "bg-gradient-to-br from-muted to-secondary border-border",
      iconClass: "text-muted-foreground",
    },
    {
      id: "seasonal",
      label: "Mavsumiy",
      description: "Yil fasliga mos zarrachalar (qor, barg, gulbarg)",
      icon: Snowflake,
      swatch: "bg-gradient-to-br from-primary/15 to-primary/5 border-primary/20",
      iconClass: "text-primary",
    },
    {
      id: "space",
      label: "Kosmos",
      description: "Tinch yulduzli fon, diqqatni chalg'itmaydi",
      icon: Stars,
      swatch: "bg-gradient-to-br from-slate-900 to-indigo-950 border-slate-700",
      iconClass: "text-white",
    },
    {
      id: "blackhole",
      label: "Gargantua",
      description: "Interstellar uslubidagi qora tuynuk va Einstein halqasi",
      icon: Orbit,
      swatch: "bg-[radial-gradient(circle_at_62%_50%,#fbbf24_0%,#7c2d12_18%,#000_28%,#000_55%,#1c1917_100%)] border-slate-800",
      iconClass: "text-amber-300",
    },
    {
      id: "aurora",
      label: "Aurora",
      description: "Shimoliy chiroqlar — yashil va siyohrang lentalar",
      icon: Waves,
      swatch: "bg-[linear-gradient(135deg,#064e3b_0%,#0d9488_40%,#6366f1_75%,#1e1b4b_100%)] border-emerald-800",
      iconClass: "text-emerald-300",
    },
    {
      id: "nebula",
      label: "Nebula",
      description: "Yumshoq nafas oluvchi kosmik bulutlar",
      icon: Cloud,
      swatch: "bg-[radial-gradient(circle_at_30%_30%,#a855f7_0%,transparent_50%),radial-gradient(circle_at_70%_70%,#06b6d4_0%,transparent_50%),#1e1b4b] border-violet-800",
      iconClass: "text-fuchsia-300",
    },
    {
      id: "sunset",
      label: "Quyosh botishi",
      description: "Iliq ufq, sokin gradient harakati",
      icon: SunsetIcon,
      swatch: "bg-[linear-gradient(to_bottom,#312e81_0%,#ea580c_55%,#7c2d12_100%)] border-orange-800",
      iconClass: "text-orange-300",
    },
    {
      id: "mesh",
      label: "Mesh gradient",
      description: "Sekin oqib turuvchi rangli xira shakllar",
      icon: Palette,
      swatch: "bg-[radial-gradient(circle_at_25%_30%,#3b82f6_0%,transparent_50%),radial-gradient(circle_at_75%_70%,#ec4899_0%,transparent_50%),radial-gradient(circle_at_50%_50%,#10b981_0%,transparent_40%),#0f172a] border-slate-700",
      iconClass: "text-sky-300",
    },
    {
      id: "ocean",
      label: "Okean",
      description: "Sekin to'lqinlar — chuqur ko'k va turkuaz",
      icon: Anchor,
      swatch: "bg-[linear-gradient(to_bottom,#082f49_0%,#0c4a6e_50%,#1e3a8a_100%)] border-blue-900",
      iconClass: "text-cyan-300",
    },
  ];
  useSEO({ title: "Sozlamalar — EduPath", description: "Hisob va interfeys sozlamalari" });

  const handleSelect = (id: "light" | "dark") => {
    if (id !== theme) toggleTheme();
  };

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">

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
          {/* Profile picture */}
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/80 mb-3 px-1">
              Profil rasmi
            </h2>
            <div className="rounded-3xl border border-border/60 bg-card/50 backdrop-blur-xl p-5 sm:p-6">
              <div className="flex items-center gap-4 mb-5">
                <div className="h-16 w-16 rounded-full overflow-hidden border border-border bg-muted flex items-center justify-center shrink-0">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                      style={{ objectPosition: currentAvatar?.object_position || "center" }}
                    />
                  ) : (
                    <UserIcon className="h-7 w-7 text-muted-foreground" strokeWidth={1.8} />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold tracking-tight">Avatar tanlang</h3>
                  <p className="text-[13px] text-muted-foreground mt-0.5">
                    Profilingiz uchun rasm
                  </p>
                </div>
              </div>
              <AvatarPicker
                value={profile?.avatar_url}
                onChange={(url) => updateProfile.mutate({ avatar_url: url })}
                initialCount={8}
              />
            </div>
          </div>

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

              </div>
            </div>
          </div>

          {/* Ambient background section */}
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/80 mb-3 px-1">
              Fon
            </h2>
            <div className="rounded-3xl border border-border/60 bg-card/50 backdrop-blur-xl p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="text-base font-semibold tracking-tight">Atmosfera</h3>
                <p className="text-[13px] text-muted-foreground mt-0.5">
                  Sahifalar fonidagi sokin animatsiyani tanlang
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {AMBIENT_OPTIONS.map((opt) => {
                  const active = ambientMode === opt.id;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setAmbientMode(opt.id)}
                      className={cn(
                        "group relative text-left rounded-2xl p-4 border-2 transition-all duration-200",
                        active
                          ? "border-foreground bg-foreground/[0.04]"
                          : "border-border/60 hover:border-foreground/40 hover:bg-foreground/[0.02]"
                      )}
                    >
                      <div
                        className={cn(
                          "h-20 w-full rounded-xl border mb-3 flex items-center justify-center",
                          opt.swatch,
                        )}
                      >
                        <Icon className={cn("h-6 w-6", opt.iconClass)} strokeWidth={2.2} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="min-w-0 pr-3">
                          <div className="text-[14px] font-semibold tracking-tight">{opt.label}</div>
                          <div className="text-[12px] text-muted-foreground">{opt.description}</div>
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

          {/* Sidebar widgets — installable shortcuts */}
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/80 mb-3 px-1">
              Sidebar vidjetlari
            </h2>
            <div className="rounded-3xl border border-border/60 bg-card/50 backdrop-blur-xl p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="text-base font-semibold tracking-tight">
                  Yorliqlarni o'rnating
                </h3>
                <p className="text-[13px] text-muted-foreground mt-0.5">
                  Bir bosishda sidebarga qo'shing yoki olib tashlang. Standart holatda hech qaysi yoqilmagan.
                </p>
              </div>
              <div className="space-y-2">
                {SIDEBAR_WIDGETS.map((w) => {
                  const installed = isInstalled(w.id);
                  const Icon = w.icon;
                  return (
                    <div
                      key={w.id}
                      className="flex items-center gap-3 rounded-2xl border border-border/50 p-3 sm:p-4"
                    >
                      <div className="h-10 w-10 rounded-xl bg-foreground/[0.04] flex items-center justify-center shrink-0">
                        <Icon className={cn("h-5 w-5", w.iconClass)} strokeWidth={2.2} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] font-semibold tracking-tight">{w.label}</div>
                        <div className="text-[12px] text-muted-foreground truncate">
                          {w.description}
                        </div>
                      </div>
                      <button
                        onClick={() => toggle(w.id)}
                        aria-pressed={installed}
                        className={cn(
                          "shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[12.5px] font-semibold tracking-tight transition-colors",
                          installed
                            ? "bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]"
                            : "bg-foreground text-background hover:bg-foreground/90"
                        )}
                      >
                        {installed ? (
                          <>
                            <Minus className="h-3.5 w-3.5" strokeWidth={2.6} />
                            O'chirish
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                            O'rnatish
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
        </div>
      </div>
    </SidebarLayout>
  );
}
