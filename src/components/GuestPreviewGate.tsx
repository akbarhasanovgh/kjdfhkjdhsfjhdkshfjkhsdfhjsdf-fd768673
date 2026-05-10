// GuestPreviewGate — minimalist per-page preview shown to guests.
// Layout: page name + tiny description + a demo video on top, CTAs below.
// Admins manage the video per route key in /admin/page-previews. Falls back
// to a sensible static copy when no row exists for the current path.

import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { SidebarLayout } from "@/components/SidebarLayout";
import { AdaptiveVideo } from "@/components/landing/AdaptiveVideo";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, PlayCircle, Eye } from "lucide-react";

// Fallback labels per route segment when admin hasn't uploaded a preview yet.
const ROUTE_FALLBACK: Record<string, { title: string; description: string }> = {
  "/learning/stories": { title: "Hikoyalar", description: "Daraja bo'yicha qisqa hikoyalar — har bir so'zni bosib tarjima qiling." },
  "/learning/vocabulary": { title: "Lug'at", description: "SRS tizimida ingliz so'zlarini yodlang." },
  "/learning/scroll": { title: "Skroll", description: "Ta'limiy reels va qiziqarli faktlar feed-i." },
  "/learning/notebook": { title: "Insho", description: "IELTS va Common App esselarini AI bilan yozing." },
  "/learning/mock-tests": { title: "Mock testlar", description: "Real Digital SAT va IELTS testlari." },
  "/learning/board": { title: "O'quv doskasi", description: "Cheksiz interaktiv doska." },
  "/learning/productivity": { title: "Mahsuldorlik", description: "Vazifalar, odatlar va Pomodoro." },
  "/learning/courses": { title: "Kurslar", description: "AP, IELTS va SAT bo'yicha tematik kurslar." },
  "/learning/books": { title: "Kitoblar", description: "PDF kitoblarni o'qing va so'zlarni saqlang." },
  "/learning": { title: "O'rganish hududi", description: "Kurslar, testlar, lug'at va doska." },
  "/portfolio": { title: "Portfolio", description: "Universitetga arziydigan onlayn portfolio." },
  "/interactive": { title: "Interaktiv hub", description: "Ta'limiy o'yinlar va simulyatorlar." },
  "/stats": { title: "Statistika", description: "Faollik va taraqqiyotni kuzatish." },
  "/explore": { title: "Kashf etish", description: "Universitetlar va tanlovlar katalogi." },
  "/advisor": { title: "Bot", description: "Shaxsiy AI maslahatchi." },
  "/profile": { title: "Profil", description: "Akademik ma'lumotlar va yutuqlar." },
  "/pricing": { title: "Obuna rejalari", description: "Scholar va Ivy imkoniyatlari." },
  "/prepare/ielts": { title: "IELTS test", description: "Cambridge IELTS to'liq simulyatsiyasi." },
  "/prepare": { title: "Imtihon darslari", description: "IELTS, SAT, DTM va AP darslari." },
  "/games/sat-battle": { title: "SAT Battle", description: "Real SAT savollari bilan raqobat." },
  "/games/memory-match": { title: "Xotira", description: "So'zlarni juftlashtirish o'yini." },
  "/games/crossword": { title: "Krossvord", description: "AI yaratgan krossvordlar." },
  "/games": { title: "O'yinlar", description: "Ta'limiy o'yinlar to'plami." },
};

function getFallback(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);
  for (let i = segments.length; i > 0; i--) {
    const key = "/" + segments.slice(0, i).join("/");
    if (ROUTE_FALLBACK[key]) return { key, ...ROUTE_FALLBACK[key] };
  }
  return { key: pathname, title: "Bu bo'lim a'zolar uchun", description: "Hisob ochib to'liq imkoniyatlardan foydalaning." };
}

interface PreviewRow {
  page_key: string;
  title: string;
  description: string | null;
  video_url: string | null;
  hls_url: string | null;
  poster_url: string | null;
}

export function GuestPreviewGate() {
  const { pathname } = useLocation();
  const fallback = useMemo(() => getFallback(pathname), [pathname]);
  const redirect = encodeURIComponent(pathname);

  const [preview, setPreview] = useState<PreviewRow | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      // Try deepest match first, then shallower segments.
      const segments = pathname.split("/").filter(Boolean);
      const keys: string[] = [];
      for (let i = segments.length; i > 0; i--) {
        keys.push("/" + segments.slice(0, i).join("/"));
      }
      if (keys.length === 0) keys.push("/");

      const { data } = await (supabase as any)
        .from("page_previews")
        .select("page_key,title,description,video_url,hls_url,poster_url")
        .in("page_key", keys)
        .eq("is_active", true);

      if (!alive) return;
      const rows = (data || []) as PreviewRow[];
      // Pick the deepest matching key
      const best = keys.map((k) => rows.find((r) => r.page_key === k)).find(Boolean) || null;
      setPreview(best || null);
      setLoaded(true);
    })();
    return () => { alive = false; };
  }, [pathname]);

  const title = preview?.title || fallback.title;
  const description = preview?.description || fallback.description;
  const hasVideo = !!(preview?.hls_url || preview?.video_url);

  return (
    <SidebarLayout>
      <div className="min-h-[calc(100dvh-3.5rem)] bg-background">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Tiny preview chip */}
            <div className="flex justify-center mb-5">
              <div className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-card border border-border text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                <Eye className="w-3 h-3" />
                Ko'rib chiqish
              </div>
            </div>

            {/* Video on top */}
            <div
              className="rounded-2xl border border-border bg-card p-2 shadow-md mx-auto"
              style={{ maxWidth: "min(100%, 640px)" }}
            >
              <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                {hasVideo ? (
                  <AdaptiveVideo
                    hlsUrl={preview?.hls_url}
                    mp4Url={preview?.video_url}
                    posterUrl={preview?.poster_url}
                    autoPlay
                    muted
                    controls
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                    <PlayCircle className="w-10 h-10 mb-2 opacity-50" />
                    <p className="text-xs">{loaded ? "Demo video tez orada" : "Yuklanmoqda..."}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Title + description below */}
            <div className="text-center mt-8 sm:mt-10">
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] mb-3">
                {title}
              </h1>
              <p className="text-base text-muted-foreground max-w-xl mx-auto">
                {description}
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap gap-2 justify-center mt-7">
                <Link to={`/auth?mode=signup&redirect=${redirect}`}>
                  <Button size="lg" className="h-11 px-6 rounded-full text-[14px] font-semibold">
                    Ro'yxatdan o'tish
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </Link>
                <Link to={`/auth?redirect=${redirect}`}>
                  <Button size="lg" variant="outline" className="h-11 px-6 rounded-full text-[14px] font-semibold">
                    Kirish
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
