import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, PlayCircle } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Index() {
  const { user, loading } = useAuth();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);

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
      if (cancelled) return;
      if (data) {
        setVideoUrl((data as any).video_url);
        setPosterUrl((data as any).poster_url ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/home" replace />;

  return (
    <Layout>
      <section className="relative min-h-[100svh] flex flex-col items-center justify-center overflow-hidden bg-background px-4 sm:px-6 pt-24 pb-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(ellipse 70% 55% at 50% 25%, hsl(var(--primary) / 0.08), transparent 70%)",
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative z-10 flex flex-col items-center text-center max-w-4xl w-full"
        >
          <h1 className="text-5xl xs:text-6xl sm:text-7xl md:text-[88px] leading-[0.95] tracking-[-0.04em] font-semibold text-foreground">
            Xush kelibsiz
          </h1>

          <div className="mt-10 flex flex-col sm:flex-row items-center gap-3">
            <Link to={user ? "/home" : "/auth?mode=signup"}>
              <Button
                size="lg"
                className="h-12 px-7 rounded-full text-[15px] font-medium bg-foreground text-background hover:bg-foreground/90 shadow-none"
              >
                {user ? "Ilovaga o'tish" : "Boshlash"}
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.15 }}
          className="relative z-10 mt-14 w-full max-w-5xl"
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
      </section>
    </Layout>
  );
}
