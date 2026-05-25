import { SidebarLayout } from "@/components/SidebarLayout";
import { PortfolioEditor } from "@/components/portfolio/PortfolioEditor";
import { useSEO } from "@/hooks/useSEO";
import { useSubscription } from "@/hooks/useSubscription";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdaptiveVideo } from "@/components/landing/AdaptiveVideo";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Lock, PlayCircle, Sparkles } from "lucide-react";

interface PreviewRow {
  title: string;
  description: string | null;
  video_url: string | null;
  hls_url: string | null;
  poster_url: string | null;
  max_width_px: number | null;
}

function PortfolioLockedView() {
  const [preview, setPreview] = useState<PreviewRow | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await (supabase as any)
        .from("page_previews")
        .select("title,description,video_url,hls_url,poster_url,max_width_px")
        .eq("page_key", "/portfolio")
        .eq("is_active", true)
        .maybeSingle();
      if (!alive) return;
      setPreview((data as PreviewRow | null) ?? null);
      setLoaded(true);
    })();
    return () => { alive = false; };
  }, []);

  const hasVideo = !!(preview?.hls_url || preview?.video_url);

  return (
    <SidebarLayout>
      <div className="min-h-[calc(100dvh-3.5rem)] bg-background">
        <div className="max-w-[62rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 lg:py-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Video */}
            <div
              className="rounded-xl sm:rounded-2xl border border-border bg-card p-1.5 sm:p-2 shadow-md mx-auto"
              style={{ maxWidth: `min(100%, ${preview?.max_width_px ?? 992}px)` }}
            >
              <div className="relative w-full aspect-video rounded-lg sm:rounded-xl overflow-hidden bg-black">
                {hasVideo ? (
                  <AdaptiveVideo
                    hlsUrl={preview?.hls_url ?? null}
                    mp4Url={preview?.video_url ?? null}
                    posterUrl={preview?.poster_url ?? null}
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

            <div className="text-center mt-6 sm:mt-10">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary mb-4">
                <Lock className="w-3 h-3" /> Faqat Scholar & Ivy
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.04em] mb-2 sm:mb-3 px-2">
                {preview?.title || "Portfolio"}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto px-2">
                {preview?.description ||
                  "Universitetlarga ko'rsatish uchun chiroyli onlayn portfolio yarating. Loyihalar, yutuqlar, ta'lim va mahoratlaringizni bir joyda — Scholar yoki Ivy obunasi bilan ochiladi."}
              </p>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center items-stretch sm:items-center mt-6 sm:mt-7 px-2">
                <Link to="/pricing" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full sm:w-auto h-11 px-6 rounded-full text-[14px] font-semibold gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Obuna olish
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
                <Link to="/explore" className="w-full sm:w-auto">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto h-11 px-6 rounded-full text-[14px] font-semibold">
                    Boshqa imkoniyatlar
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

export default function PortfolioBuilderPage() {
  const { isPremium, isLoading } = useSubscription();

  useSEO({
    title: "Portfolio Builder - EduPath",
    description: "Universitetlarga ko'rsatish uchun chiroyli onlayn portfolio yarating va ulashing.",
  });

  if (isLoading) {
    return (
      <SidebarLayout>
        <div className="min-h-[60vh]" />
      </SidebarLayout>
    );
  }

  if (!isPremium) {
    return <PortfolioLockedView />;
  }

  return (
    <SidebarLayout>
      <PortfolioEditor />
    </SidebarLayout>
  );
}
