import { useRef, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Film, Play, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { WordSavePopup } from "./WordSavePopup";
import { cn } from "@/lib/utils";

interface CinemaVideo {
  id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  thumbnail_url: string | null;
  duration: string | null;
  order_index: number;
}

interface CinemaPlayerProps {
  cinemaId: string;
  title: string;
  description?: string | null;
  subtitleText?: string | null;
  /** legacy single-video fallback */
  fallbackVideoId?: string | null;
}

export function CinemaPlayer({ cinemaId, title, description, subtitleText, fallbackVideoId }: CinemaPlayerProps) {
  const transcriptRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const { data: videos } = useQuery({
    queryKey: ["cinema_videos", cinemaId],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cinema_videos")
        .select("id,title,description,youtube_video_id,thumbnail_url,duration,order_index")
        .eq("cinema_id", cinemaId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as CinemaVideo[];
    },
  });

  useEffect(() => {
    if (videos?.length && !activeId) setActiveId(videos[0].id);
  }, [videos, activeId]);

  const active = videos?.find((v) => v.id === activeId) ?? videos?.[0];
  const playingVideoId = active?.youtube_video_id ?? fallbackVideoId ?? null;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-rose-500/15 via-orange-500/10 to-amber-500/15 border border-rose-500/20 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/20 flex items-center justify-center">
            <Film className="h-5 w-5 text-rose-600 dark:text-rose-400" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground leading-snug truncate">{title}</h2>
            {description && <p className="text-xs text-muted-foreground line-clamp-1">{description}</p>}
          </div>
        </div>
        {playingVideoId ? (
          <div className="aspect-video rounded-2xl overflow-hidden bg-foreground shadow-[0_10px_30px_-10px_hsl(350_70%_50%/0.4)]">
            <iframe
              key={playingVideoId}
              src={`https://www.youtube.com/embed/${playingVideoId}?rel=0`}
              title={active?.title || title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Hozircha videolar yo'q.</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {active && (
            <div className="rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 p-5 sm:p-6">
              <h3 className="text-base font-semibold tracking-tight text-foreground leading-snug">{active.title}</h3>
              {active.duration && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground mt-2">
                  <Clock className="h-3 w-3" strokeWidth={2.4} /> {active.duration}
                </p>
              )}
              {active.description && (
                <div ref={transcriptRef} className="relative mt-4 text-[14px] leading-[1.7] text-foreground/85 selection:bg-rose-500/20 whitespace-pre-wrap">
                  {active.description}
                  <WordSavePopup containerRef={transcriptRef} source="cinema" sourceContext={title} examType="general" />
                </div>
              )}
            </div>
          )}
          {subtitleText && (
            <div className="relative rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 p-5 sm:p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">Subtitr</h3>
                <span className="text-[11px] font-medium text-muted-foreground">So'zni belgilab — Lug'atga qo'shing</span>
              </div>
              <div ref={subtitleRef} className="text-[15px] leading-[1.75] text-foreground/85 selection:bg-rose-500/20 whitespace-pre-wrap">
                {subtitleText}
              </div>
              <WordSavePopup containerRef={subtitleRef} source="cinema" sourceContext={title} examType="general" />
            </div>
          )}
        </div>

        {videos && videos.length > 0 && (
          <div className="lg:col-span-1">
            <div className="rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 overflow-hidden lg:sticky lg:top-4">
              <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">Videolar</h3>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">{videos.length} ta</span>
              </div>
              <div className="max-h-[60vh] lg:max-h-[calc(100vh-220px)] overflow-y-auto">
                {videos.map((v, i) => {
                  const isActive = active?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setActiveId(v.id)}
                      className={cn(
                        "w-full text-left p-3.5 flex items-start gap-3 transition-all duration-200 border-b border-border/30 last:border-b-0",
                        isActive ? "bg-rose-500/10" : "hover:bg-secondary/40"
                      )}
                    >
                      <span className={cn(
                        "w-8 h-8 flex items-center justify-center text-xs font-semibold shrink-0 rounded-xl tabular-nums",
                        isActive ? "bg-rose-600 text-white" : "bg-secondary/70 text-muted-foreground"
                      )}>
                        {isActive ? <Play className="h-3.5 w-3.5 fill-current" /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className={cn("text-sm font-medium leading-snug line-clamp-2 tracking-tight", isActive ? "text-foreground" : "text-foreground/85")}>
                          {v.title}
                        </p>
                        {v.duration && (
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1 font-medium">
                            <Clock className="h-2.5 w-2.5" strokeWidth={2.4} /> {v.duration}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
