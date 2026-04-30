import { useRef } from "react";
import { Headphones } from "lucide-react";
import { WordSavePopup } from "./WordSavePopup";

interface PodcastPlayerProps {
  audioUrl: string;
  title: string;
  description?: string | null;
  subtitleText?: string | null;
}

/**
 * Audio player + transcript pane. Selecting any word in the transcript opens
 * the WordSavePopup (Lug'atga qo'shish).
 */
export function PodcastPlayer({ audioUrl, title, description, subtitleText }: PodcastPlayerProps) {
  const transcriptRef = useRef<HTMLDivElement>(null);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-violet-500/15 via-purple-500/10 to-fuchsia-500/15 border border-violet-500/20 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-violet-500/20 flex items-center justify-center">
            <Headphones className="h-5 w-5 text-violet-600 dark:text-violet-400" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground leading-snug truncate">
              {title}
            </h2>
            {description && (
              <p className="text-xs text-muted-foreground line-clamp-1">{description}</p>
            )}
          </div>
        </div>
        <audio
          controls
          src={audioUrl}
          className="w-full"
          preload="metadata"
        />
      </div>

      {subtitleText && (
        <div className="relative rounded-3xl bg-card/60 backdrop-blur-sm border border-border/50 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">Transkript</h3>
            <span className="text-[11px] font-medium text-muted-foreground">
              So'zni belgilab — Lug'atga qo'shing
            </span>
          </div>
          <div
            ref={transcriptRef}
            className="text-[15px] leading-[1.75] text-foreground/85 selection:bg-violet-500/20 selection:text-foreground whitespace-pre-wrap"
          >
            {subtitleText}
          </div>
          <WordSavePopup
            containerRef={transcriptRef}
            source="podcast"
            sourceContext={title}
            examType="general"
          />
        </div>
      )}
    </div>
  );
}
