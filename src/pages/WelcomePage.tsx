// WelcomePage — `/`
// Video-first layout: demo video on top, heading + CTAs below.

import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, PlayCircle } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { AdaptiveVideo } from "@/components/landing/AdaptiveVideo";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { useSEO } from "@/hooks/useSEO";
import { supabase } from "@/integrations/supabase/client";

export default function WelcomePage() {
  const { user, loading } = useAuth();
  const { profile } = useProfile();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [hlsUrl, setHlsUrl] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [maxWidth, setMaxWidth] = useState<number>(992);

  useSEO({
    title: "EduPath — Universitetga tayyorgarlik platformasi",
    description:
      "SAT, IELTS, DTM va AP imtihonlariga tayyorgarlik. Universitet kashfi, lug'at, kurslar va AI maslahatchi — bir joyda.",
    keywords: "EduPath, SAT, IELTS, DTM, AP, universitet, tayyorgarlik",
  });

  useEffect(() => {
    if (loading || user) return;

    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("landing_video")
        .select("video_url, hls_url, poster_url, max_width_px")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cancelled || !data) return;
      const url = (data as any).video_url as string;
      const hls = ((data as any).hls_url as string | null) ?? null;
      const poster = ((data as any).poster_url as string | null) ?? null;
      const mw = ((data as any).max_width_px as number | null) ?? 992;
      setVideoUrl(url);
      setHlsUrl(hls);
      setPosterUrl(poster);
      setMaxWidth(mw);
      // Preload poster + first source for fastest first-paint
      if (typeof document !== "undefined") {
        const addPreload = (href: string, as: "video" | "image" | "fetch", type?: string) => {
          if (!href) return;
          if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return;
          const link = document.createElement("link");
          link.rel = "preload";
          link.as = as;
          link.href = href;
          if (type) link.type = type;
          link.crossOrigin = "anonymous";
          document.head.appendChild(link);
        };
        if (poster) addPreload(poster, "image");
        if (hls) {
          // Warm the manifest fetch
          addPreload(hls, "fetch", "application/vnd.apple.mpegurl");
        } else if (url) {
          addPreload(url, "video", "video/mp4");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, user]);

  const greetingName = profile?.full_name?.split(" ")[0];
  const heading = user
    ? `Xush kelibsiz${greetingName ? `, ${greetingName}` : ""}`
    : "Xush kelibsiz";

  if (loading) return null;
  if (user) return <Navigate to="/home" replace />;

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        <SeasonalBackdrop />

        <div className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-primary/15 blur-3xl opacity-60" />
        <div className="pointer-events-none absolute top-20 right-10 w-[360px] h-[360px] rounded-full bg-violet-500/10 blur-3xl opacity-50" />

        <div className="relative container-app max-w-[62rem] py-[clamp(1.75rem,4vw,3rem)]">
          {/* Video first */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto"
            style={{ maxWidth: `min(100%, ${maxWidth}px)` }}
          >
            <div className="rounded-2xl border border-border bg-card p-2 shadow-md overflow-hidden">
              <div className="overflow-hidden rounded-xl bg-black aspect-video">
                {videoUrl || hlsUrl ? (
                  <AdaptiveVideo
                    hlsUrl={hlsUrl}
                    mp4Url={videoUrl}
                    posterUrl={posterUrl}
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

          {/* Heading + CTAs below */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="text-center max-w-2xl mx-auto mt-8 sm:mt-10"
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-[-0.04em] text-foreground">
              {heading}
            </h1>

            {!user && (
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-colors"
                >
                  Ro'yxatdan o'tish
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/auth?mode=signin"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-border text-sm font-medium text-foreground hover:bg-secondary/60 transition-colors"
                >
                  Kirish
                </Link>
                <Link
                  to="/home"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-border text-sm font-medium text-foreground hover:bg-secondary/60 transition-colors"
                >
                  Avval ko'rib chiqish
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
