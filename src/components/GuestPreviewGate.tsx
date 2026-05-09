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
  // ── Learning sub-pages (protected) ──────────────────────────────────────
  "/learning/stories": {
    title: "Hikoyalar",
    tagline: "Ingliz tilidagi qisqa hikoyalar — har bir so'zni bosib tarjima qiling va lug'atingizga saqlang.",
    perks: [
      "AI yaratgan darajaga moslashgan hikoyalar",
      "So'zni bosib tarjima va lug'atga qo'shish",
      "Audio o'qish va talaffuz",
    ],
  },
  "/learning/vocabulary": {
    title: "Lug'at",
    tagline: "Spaced Repetition (SRS) tizimida ingliz so'zlarini eslab qoling — ilmiy isbotlangan usul.",
    perks: [
      "Shaxsiy so'zlar va jildlar",
      "SM-2 takrorlash algoritmi",
      "Avto-tarjima va misollar",
    ],
  },
  "/learning/scroll": {
    title: "Skroll",
    tagline: "Reels, qiziqarli faktlar va Wikipedia maqolalari — TikTok kabi, lekin foydali.",
    perks: [
      "Ta'limiy reels va qisqa videolar",
      "Kunlik qiziqarli faktlar",
      "Saqlash va keyin o'qish",
    ],
  },
  "/learning/notebook": {
    title: "Insho",
    tagline: "IELTS Writing va Common App esselarini AI bilan yozing va baholang.",
    perks: [
      "AI bilan insho tahlili va baho",
      "IELTS Task 1 & 2 mashqlari",
      "Bir nechta daftar va versiya",
    ],
  },
  "/learning/mock-tests": {
    title: "Mock testlar",
    tagline: "Real Digital SAT va IELTS testlari — to'liq simulyatsiya bilan.",
    perks: [
      "College Board uslubidagi SAT testlari",
      "Cambridge IELTS 10–19",
      "Har bir javobga batafsil tushuntirish",
    ],
  },
  "/learning/board": {
    title: "O'quv doskasi",
    tagline: "Cheksiz interaktiv doska — chizing, formulalar yeching, PDF va veb-saytlar qo'shing.",
    perks: [
      "Stylus va sichqoncha bilan chizish",
      "PDF, video, kalkulyator widgetlari",
      "Bir nechta sahifa va bulutga saqlash",
    ],
  },
  "/learning/productivity": {
    title: "Mahsuldorlik",
    tagline: "Vazifalar, odatlar va Pomodoro taymeri — bir joyda diqqat bilan ishlang.",
    perks: [
      "To-do va takrorlanuvchi vazifalar",
      "Odatlar trekeri va seriya",
      "Pomodoro fokus rejimi",
    ],
  },
  "/learning": {
    title: "O'rganish hududi",
    tagline: "Kurslar, mock testlar, lug'at va doska — barchasi bir joyda.",
    perks: [
      "Cambridge IELTS va College Board SAT amaliyoti",
      "AI yordamida tushuntirish va tahlil",
      "Shaxsiy lug'at va jildlar tizimi",
    ],
  },

  // ── Other protected sections ────────────────────────────────────────────
  "/portfolio": {
    title: "Portfolio",
    tagline: "Universitet hujjatlari uchun chiroyli onlayn portfolio yarating.",
    perks: ["Shaxsiy URL (edupath.uz/p/siz)", "Loyihalar va sertifikatlar", "PDF eksport"],
  },
  "/interactive": {
    title: "Interaktiv hub",
    tagline: "Ta'limiy o'yinlar va simulyatorlar bilan o'rganing.",
    perks: ["Fizika va kimyo simulyatorlari", "Geografiya o'yinlari", "Bilim sinovlari"],
  },
  "/stats": {
    title: "Statistika",
    tagline: "O'qish vaqtingiz, taraqqiyot va seriyalaringizni kuzating.",
    perks: ["Faollik kalendari", "SAT/IELTS ball dinamikasi", "Haftalik hisobotlar"],
  },
  "/explore": {
    title: "Kashf etish",
    tagline: "Universitetlar, tanlovlar va faoliyat g'oyalari katalogini ochib oling.",
    perks: ["1000+ universitetlar", "Tanlovlar va grantlar", "AI tavsiyalar"],
  },
  "/advisor": {
    title: "Bot",
    tagline: "Shaxsiy AI maslahatchi — universitet tanlash, insho va savollarga javob.",
    perks: ["Universitet tavsiyalari", "Insho tahlili", "24/7 javob"],
  },
  "/profile": {
    title: "Profil",
    tagline: "Akademik ma'lumotlar, obuna va yutuqlarni boshqaring.",
    perks: ["Yutuqlar paneli", "Obuna boshqaruvi", "Portfolio yaratish"],
  },
  "/pricing": {
    title: "Obuna rejalari",
    tagline: "Scholar va Ivy imkoniyatlarini ko'ring.",
    perks: ["Cheksiz AI so'rovlar", "Scholar kurslar", "Promo kodlar"],
  },

  // ── Books (hub is public; reader requires account) ──────────────────────
  "/learning/books": {
    title: "Kitob o'quvchi",
    tagline: "PDF kitoblarni brauzerda o'qing — so'zlarni belgilang va lug'atingizga saqlang.",
    perks: [
      "Bir bosishda so'z tarjimasi",
      "Highlight va eslatmalar",
      "O'qish progressi avto-saqlanadi",
    ],
  },

  // ── Prepare (hub is public; lessons & IELTS test runner are gated) ──────
  "/prepare/ielts": {
    title: "IELTS test simulyatsiyasi",
    tagline: "Cambridge IELTS testini real shartlarda yeching — vaqt, audio va to'liq ball.",
    perks: [
      "Reading, Listening, Writing, Speaking",
      "Avto-baholash va band ball",
      "Natijalar tarixi",
    ],
  },
  "/prepare": {
    title: "Imtihon darslari",
    tagline: "IELTS, SAT, DTM va AP tematik darslari — har biri mashq va tushuntirish bilan.",
    perks: [
      "Tematik bo'limlarga ajratilgan darslar",
      "Mashq savollari va javoblar",
      "Progress kuzatuvi",
    ],
  },

  // ── Games (hub is public; some games require account for progress) ──────
  "/games/sat-battle": {
    title: "SAT Battle",
    tagline: "Real SAT savollari bilan vaqtga qarshi raqobatlashing.",
    perks: ["Tezlik va aniqlik raqobati", "Reyting va seriya", "Real College Board savollari"],
  },
  "/games/memory-match": {
    title: "Xotira o'yini",
    tagline: "Ingliz so'zlarini juftlashtirib lug'atingizni mustahkamlang.",
    perks: ["Lug'atingiz asosida juftlar", "Daraja va vaqt rejimi", "Eslab qolish progressi"],
  },
  "/games/crossword": {
    title: "Krossvord",
    tagline: "AI yaratgan ingliz tilidagi krossvordlar bilan so'z boyligini sinab ko'ring.",
    perks: ["Har kuni yangi krossvord", "Mavzu bo'yicha tanlov", "Maslahatlar va tekshirish"],
  },
  "/games": {
    title: "O'yinlar",
    tagline: "Ta'limiy o'yinlar — o'rganishni qiziqarli qiling.",
    perks: ["SAT Battle, Krossvord, Xotira", "Bayroqlar va Shaxmat", "Progress va reyting"],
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
