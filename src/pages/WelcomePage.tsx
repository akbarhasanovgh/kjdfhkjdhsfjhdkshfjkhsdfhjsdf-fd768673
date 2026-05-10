// WelcomePage — `/`
// Minimal welcome: greeting + demo video (admin-uploaded).

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, PlayCircle } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { useSEO } from "@/hooks/useSEO";
import { supabase } from "@/integrations/supabase/client";

export default function WelcomePage() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);

  useSEO({
    title: "EduPath — Universitetga tayyorgarlik platformasi",
    description:
      "SAT, IELTS, DTM va AP imtihonlariga tayyorgarlik. Universitet kashfi, lug'at, kurslar va AI maslahatchi — bir joyda.",
    keywords: "EduPath, SAT, IELTS, DTM, AP, universitet, tayyorgarlik",
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("landing_video")
        .select("video_url, poster_url")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cancelled || !data) return;
      setVideoUrl((data as any).video_url);
      setPosterUrl((data as any).poster_url ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const greetingName = profile?.full_name?.split(" ")[0];
  const heading = user
    ? `Xush kelibsiz${greetingName ? `, ${greetingName}` : ""}`
    : "Xush kelibsiz";

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        <SeasonalBackdrop />

        <div className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-primary/15 blur-3xl opacity-60" />
        <div className="pointer-events-none absolute top-20 right-10 w-[360px] h-[360px] rounded-full bg-violet-500/10 blur-3xl opacity-50" />

        <div className="relative container-app max-w-5xl py-[clamp(2.5rem,6vw,4.5rem)]">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.04em] text-foreground">
              {heading}
            </h1>

            {!user && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-colors"
                >
                  Bepul ro'yxatdan o'tish
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/learning"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-border text-sm font-medium text-foreground hover:bg-secondary/60 transition-colors"
                >
                  Avval ko'rib chiqish
                </Link>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mt-12 sm:mt-16"
          >
            <div className="rounded-2xl border border-border bg-card p-2 sm:p-3 shadow-md overflow-hidden">
              <div className="overflow-hidden rounded-xl bg-black aspect-video">
                {videoUrl ? (
                  <video
                    src={videoUrl}
                    poster={posterUrl || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-2">
                    <PlayCircle className="w-12 h-12 opacity-40" />
                    <p className="text-sm">Demo video tez orada</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
