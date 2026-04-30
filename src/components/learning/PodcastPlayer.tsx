import { useRef, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Headphones, Play, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { WordSavePopup } from "./WordSavePopup";
import { cn } from "@/lib/utils";

interface PodcastEpisode {
  id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  thumbnail_url: string | null;
  duration: string | null;
  order_index: number;
}

interface PodcastPlayerProps {
  podcastId: string;
  title: string;
  description?: string | null;
  subtitleText?: string | null;
  audioUrl?: string | null;
}

/**
 * YouTube playlist-style podcast player. Fetches episodes; lets user pick & play.
 * Falls back to a single audio file if no episodes exist (legacy support).
 * Selecting any word in the description/transcript opens WordSavePopup.
 */
export function PodcastPlayer({ podcastId, title, description, subtitleText, audioUrl }: PodcastPlayerProps) {
  const transcriptRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const { data: episodes } = useQuery({
    queryKey: ["podcast_episodes", podcastId],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("podcast_episodes")
        .select("id,title,description,youtube_video_id,thumbnail_url,duration,order_index")
        .eq("podcast_id", podcastId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as PodcastEpisode[];
    },
  });

  useEffect(() => {
    if (episodes?.length && !activeId) setActiveId(episodes[0].id);
  }, [episodes, activeId]);

  const active = episodes?.find((e) => e.id === activeId) ?? episodes?.[0];

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-violet-500/15 via-purple-500/10 to-fuchsia-500/15 border border-violet-500/20 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-violet-500/20 flex items-center justify-center">
            <Headphones className="h-5 w-5 text-violet-600 dark:text-violet-400" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground leading-snug truncate">{title}</h2>
            {description && <p className="text-xs text-muted-foreground line-clamp-1">{description}</p>}
          </div>
        </div>

        {active ? (
          <div className="aspect-video rounded-2xl overflow-hidden bg-foreground shadow-[0_10px_30px_-10px_hsl(270_70%_50%/0.4)]">
            <iframe
              key={active.id}
              src={`https://www.youtube.com/embed/${active.youtube_video_id}?rel=0`}
              title={active.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        ) : audioUrl ? (
          <audio controls src={audioUrl} className="w-full" preload="metadata" />
        ) : (
          <p className="text-sm text-muted-foreground">Hozircha epizodlar yo'q.</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Episode info + transcript */}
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
                <div ref={transcriptRef} className="relative mt-4 text-[14px] leading-[1.7] text-foreground/85 selection:bg-violet-500/20 whitespace-pre-wrap">
                  {active.description}
                  <WordSavePopup containerRef={transcriptRef} source="podcast" sourceContext={title} examType="general" />
                </div>
              )}
            </div>
          )}
          {subtitleText && (
            <SubtitlePane text={subtitleText} title={title} accent="violet" source="podcast" />
          )}
        </div>

        {/* Playlist */}
        {episodes && episodes.length > 0 && (
          <div className="lg:col-span-1">
            <div className="rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 overflow-hidden lg:sticky lg:top-4">
              <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
                <h3 className="text-sm font-semibold tracking-tight text-foreground">Epizodlar</h3>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">{episodes.length} ta</span>
              </div>
              <div className="max-h-[60vh] lg:max-h-[calc(100vh-220px)] overflow-y-auto">
                {episodes.map((ep, i) => {
                  const isActive = active?.id === ep.id;
                  return (
                    <button
                      key={ep.id}
                      onClick={() => setActiveId(ep.id)}
                      className={cn(
                        "w-full text-left p-3.5 flex items-start gap-3 transition-all duration-200 border-b border-border/30 last:border-b-0",
                        isActive ? "bg-violet-500/10" : "hover:bg-secondary/40"
                      )}
                    >
                      <span className={cn(
                        "w-8 h-8 flex items-center justify-center text-xs font-semibold shrink-0 rounded-xl tabular-nums",
                        isActive ? "bg-violet-600 text-white" : "bg-secondary/70 text-muted-foreground"
                      )}>
                        {isActive ? <Play className="h-3.5 w-3.5 fill-current" /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className={cn("text-sm font-medium leading-snug line-clamp-2 tracking-tight", isActive ? "text-foreground" : "text-foreground/85")}>
                          {ep.title}
                        </p>
                        {ep.duration && (
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1 font-medium">
                            <Clock className="h-2.5 w-2.5" strokeWidth={2.4} /> {ep.duration}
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

function SubtitlePane({ text, title, accent, source }: { text: string; title: string; accent: "violet" | "rose"; source: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="relative rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 p-5 sm:p-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold tracking-tight text-foreground">Transkript</h3>
        <span className="text-[11px] font-medium text-muted-foreground">So'zni belgilab — Lug'atga qo'shing</span>
      </div>
      <div
        ref={ref}
        className={cn(
          "text-[15px] leading-[1.75] text-foreground/85 whitespace-pre-wrap",
          accent === "violet" ? "selection:bg-violet-500/20" : "selection:bg-rose-500/20"
        )}
      >
        {text}
      </div>
      <WordSavePopup containerRef={ref} source={source} sourceContext={title} examType="general" />
    </div>
  );
}
