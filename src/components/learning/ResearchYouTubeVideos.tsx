import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Play, ExternalLink, Youtube } from "lucide-react";

interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
}

interface Props {
  articleTitle: string;
}

const RESEARCH_AI_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/research-ai`;

export default function ResearchYouTubeVideos({ articleTitle }: Props) {
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchVideos() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(RESEARCH_AI_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            action: "youtube-search",
            searchQuery: articleTitle,
          }),
        });

        const data = await response.json();
        if (!cancelled) {
          setVideos(data.videos || []);
          if (data.error) setError(data.error);
        }
      } catch {
        if (!cancelled) setError("Failed to load videos");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchVideos();
    return () => { cancelled = true; };
  }, [articleTitle]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-muted-foreground" />
          <p className="text-xs text-muted-foreground font-bold uppercase">
            Finding related videos...
          </p>
        </div>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="text-center py-12">
        <Youtube className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-50" />
        <p className="text-sm text-muted-foreground">
          {error || "No related videos found for this topic."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground font-bold uppercase tracking-wide">
        {videos.length} related videos
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {videos.map((video) => (
          <a
            key={video.videoId}
            href={`https://www.youtube.com/watch?v=${video.videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block group"
          >
            <Card className="overflow-hidden border-2 border-foreground/10 hover:border-foreground transition-all group-hover:shadow-brutal">
              <div className="relative">
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="w-full h-36 object-cover"
                />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center">
                    <Play className="h-6 w-6 text-white fill-white" />
                  </div>
                </div>
              </div>
              <CardContent className="p-3">
                <h4 className="font-bold text-xs line-clamp-2 mb-1 group-hover:text-blue-brand transition-colors">
                  {video.title.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"')}
                </h4>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] gap-1">
                    <Youtube className="h-2.5 w-2.5" />
                    {video.channelTitle}
                  </Badge>
                  <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}
