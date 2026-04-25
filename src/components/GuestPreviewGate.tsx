// GuestPreviewGate — shown to unauthenticated visitors when they navigate to
// a feature that requires an account. Replaces the old hard redirect to /auth
// so guests can freely explore the sidebar and get a real feel for the
// platform's surface area before signing up.
//
// Design: matches the Bauhaus-Brutalist + Grok-dark identity. Soft tinted
// hero card, single accent gradient, no decorative motion beyond a single
// fade-in. Lives inside SidebarLayout so the sidebar stays visible — that's
// the whole point of the preview experience.

import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { SidebarLayout } from "@/components/SidebarLayout";
import { cn } from "@/lib/utils";
import {
  Lock, Sparkles, ArrowRight, Check, Eye,
} from "lucide-react";

// Friendly feature labels per route segment so the gate feels contextual
// instead of generic. Falls back to a neutral copy when unknown.
const ROUTE_COPY: Record<string, { title: string; tagline: string; perks: string[] }> = {
  "/learning": {
    title: "O'rganish hududi",
    tagline: "Kurslar, mock testlar, lug'at va doska — barchasi bir joyda.",
    perks: [
      "Cambridge IELTS va College Board SAT amaliyoti",
      "AI yordamida tushuntirish va tahlil",
      "Shaxsiy lug'at va jildlar tizimi",
    ],
  },
  "/explore": {
    title: "Kashf etish",
    tagline: "Universitetlar, tanlovlar va faoliyat g'oyalari katalogini ochib oling.",
    perks: ["1000+ universitetlar", "Tanlovlar va grantlar", "AI tavsiyalar"],
  },
  "/advisor": {
    title: "AI Maslahatchi",
    tagline: "Shaxsiy yo'l xaritasi, grantlar va faoliyat tavsiyalari.",
    perks: ["AI Ustoz suhbati", "Roadmap olish", "Profilga moslashgan javoblar"],
  },
  "/profile": {
    title: "Profil",
    tagline: "Akademik ma'lumotlar, obuna va yutuqlarni boshqaring.",
    perks: ["Yutuqlar paneli", "Obuna boshqaruvi", "Portfolio yaratish"],
  },
  "/pricing": {
    title: "Obuna rejalari",
    tagline: "Premium va Elite imkoniyatlarini ko'ring.",
    perks: ["Cheksiz AI so'rovlar", "Premium kurslar", "Promo kodlar"],
  },
};

function getCopy(pathname: string) {
  // Try the deepest match first: /learning/board → /learning
  const segments = pathname.split("/").filter(Boolean);
  for (let i = segments.length; i > 0; i--) {
    const key = "/" + segments.slice(0, i).join("/");
    if (ROUTE_COPY[key]) return ROUTE_COPY[key];
  }
  return {
    title: "Bu bo'lim a'zolar uchun",
    tagline: "Hisob ochib, EduPath'ning to'liq imkoniyatlaridan foydalaning.",
    perks: [
      "Shaxsiy o'quv dashboard",
      "AI yordami va tahlillar",
      "Progress va yutuqlar tizimi",
    ],
  };
}

export function GuestPreviewGate() {
  const { pathname } = useLocation();
  const copy = getCopy(pathname);
  const redirect = encodeURIComponent(pathname);

  return (
    <SidebarLayout>
      <div className="min-h-[calc(100dvh-3.5rem)] bg-background relative overflow-hidden">
        {/* Soft ambient gradient backdrop */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            background:
              "radial-gradient(60% 50% at 50% 0%, hsl(var(--primary) / 0.10), transparent 70%)",
          }}
        />

        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            {/* Preview chip */}
            <div className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-6">
              <Eye className="w-3 h-3" />
              Ko'rib chiqish rejimi
            </div>

            {/* Lock badge */}
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6">
              <Lock className="w-7 h-7 text-primary" />
            </div>

            {/* Title + tagline */}
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              {copy.title}
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto mb-8">
              {copy.tagline}
            </p>

            {/* Perks card */}
            <div
              className={cn(
                "max-w-md mx-auto rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl",
                "p-5 sm:p-6 text-left mb-8 shadow-lg shadow-primary/5",
              )}
            >
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold">
                  Hisob ochib qo'lga kiritasiz
                </span>
              </div>
              <ul className="space-y-2.5">
                {copy.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-sm">
                    <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-foreground/90">{perk}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Link to={`/auth?mode=signup&redirect=${redirect}`}>
                <Button
                  size="lg"
                  className="h-12 px-7 rounded-full text-[15px] font-semibold shadow-lg shadow-primary/20 w-full sm:w-auto"
                >
                  Bepul ro'yxatdan o'tish
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
              <Link to={`/auth?redirect=${redirect}`}>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 px-7 rounded-full text-[15px] font-semibold w-full sm:w-auto"
                >
                  Kirish
                </Button>
              </Link>
            </div>

            <p className="mt-5 text-xs text-muted-foreground">
              Yoki yon paneldan{" "}
              <Link to="/explore" className="underline hover:text-foreground">
                Kashf etish
              </Link>{" "}
              va{" "}
              <Link to="/home" className="underline hover:text-foreground">
                Uy
              </Link>{" "}
              sahifalarini erkin ko'ring.
            </p>
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
