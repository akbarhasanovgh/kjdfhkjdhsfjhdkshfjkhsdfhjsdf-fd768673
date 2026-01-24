import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { usePodcasts, Podcast } from "@/hooks/usePodcasts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { Headphones, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, X, Clock } from "lucide-react";

interface PlayerState {
  podcast: Podcast | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
}

export default function PodcastsPage() {
  const { t } = useTranslation();
  const [language, setLanguage] = useState<string | undefined>();
  const { data: podcasts, isLoading } = usePodcasts(language);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [player, setPlayer] = useState<PlayerState>({
    podcast: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
    isMuted: false,
  });

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setPlayer((p) => ({ ...p, currentTime: audio.currentTime }));
    const updateDuration = () => setPlayer((p) => ({ ...p, duration: audio.duration }));
    const handleEnded = () => setPlayer((p) => ({ ...p, isPlaying: false }));

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [player.podcast]);

  const playPodcast = (podcast: Podcast) => {
    if (player.podcast?.id === podcast.id) {
      togglePlay();
    } else {
      setPlayer((p) => ({ ...p, podcast, isPlaying: true, currentTime: 0 }));
      setTimeout(() => audioRef.current?.play(), 100);
    }
  };

  const togglePlay = () => {
    if (player.isPlaying) {
      audioRef.current?.pause();
    } else {
      audioRef.current?.play();
    }
    setPlayer((p) => ({ ...p, isPlaying: !p.isPlaying }));
  };

  const seek = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value[0];
      setPlayer((p) => ({ ...p, currentTime: value[0] }));
    }
  };

  const setVolume = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.volume = value[0];
      setPlayer((p) => ({ ...p, volume: value[0], isMuted: value[0] === 0 }));
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !player.isMuted;
      setPlayer((p) => ({ ...p, isMuted: !p.isMuted }));
    }
  };

  const skipTime = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime += seconds;
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getLanguageLabel = (lang: string) => {
    const labels: Record<string, string> = {
      english: `🇬🇧 ${t("languages.en")}`,
      russian: `🇷🇺 ${t("languages.ru")}`,
      uzbek: `🇺🇿 ${t("languages.uz")}`,
      french: `🇫🇷 ${t("languages.fr")}`,
    };
    return labels[lang] || lang;
  };

  return (
    <SidebarLayout>
      <div className={`p-6 max-w-5xl mx-auto ${player.podcast ? "pb-32" : ""}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Headphones className="h-8 w-8" />
              {t("podcasts.title")}
            </h1>
            <p className="text-muted-foreground mt-1">
              {t("podcasts.subtitle")}
            </p>
          </div>
          <Select value={language || "all"} onValueChange={(v) => setLanguage(v === "all" ? undefined : v)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder={t("podcasts.allLanguages")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("podcasts.allLanguages")}</SelectItem>
              <SelectItem value="english">🇬🇧 {t("languages.en")}</SelectItem>
              <SelectItem value="russian">🇷🇺 {t("languages.ru")}</SelectItem>
              <SelectItem value="uzbek">🇺🇿 {t("languages.uz")}</SelectItem>
              <SelectItem value="french">🇫🇷 {t("languages.fr")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="h-48 animate-pulse bg-muted" />
            ))}
          </div>
        ) : podcasts && podcasts.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {podcasts.map((podcast, i) => (
              <motion.div
                key={podcast.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Card 
                  className={`cursor-pointer hover:border-primary/50 transition-colors ${
                    player.podcast?.id === podcast.id ? "border-primary" : ""
                  }`}
                  onClick={() => playPodcast(podcast)}
                >
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="w-20 h-20 rounded-lg bg-muted shrink-0 overflow-hidden">
                        {podcast.cover_image ? (
                          <img 
                            src={podcast.cover_image} 
                            alt={podcast.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Headphones className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold line-clamp-2 mb-1">{podcast.title}</h3>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-xs">
                            {getLanguageLabel(podcast.language)}
                          </Badge>
                          {podcast.duration && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {podcast.duration}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          playPodcast(podcast);
                        }}
                      >
                        {player.podcast?.id === podcast.id && player.isPlaying ? (
                          <Pause className="h-5 w-5" />
                        ) : (
                          <Play className="h-5 w-5" />
                        )}
                      </Button>
                    </div>
                    {podcast.description && (
                      <p className="text-sm text-muted-foreground mt-3 line-clamp-2">
                        {podcast.description}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Headphones className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t("podcasts.noPodcasts")}</p>
          </div>
        )}
      </div>

      {/* Audio Element */}
      <audio ref={audioRef} src={player.podcast?.audio_url} />

      {/* Player Bar */}
      <AnimatePresence>
        {player.podcast && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-0 left-0 right-0 bg-background border-t shadow-lg z-50"
          >
            <div className="max-w-5xl mx-auto px-4 py-3">
              {/* Progress Bar */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs text-muted-foreground w-10">
                  {formatTime(player.currentTime)}
                </span>
                <Slider
                  value={[player.currentTime]}
                  max={player.duration || 100}
                  step={1}
                  onValueChange={seek}
                  className="flex-1"
                />
                <span className="text-xs text-muted-foreground w-10">
                  {formatTime(player.duration)}
                </span>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-12 h-12 rounded bg-muted shrink-0 overflow-hidden">
                    {player.podcast.cover_image ? (
                      <img 
                        src={player.podcast.cover_image} 
                        alt={player.podcast.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Headphones className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{player.podcast.title}</p>
                    <Badge variant="outline" className="text-xs">
                      {getLanguageLabel(player.podcast.language)}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => skipTime(-15)}>
                    <SkipBack className="h-5 w-5" />
                  </Button>
                  <Button variant="default" size="icon" onClick={togglePlay}>
                    {player.isPlaying ? (
                      <Pause className="h-5 w-5" />
                    ) : (
                      <Play className="h-5 w-5" />
                    )}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => skipTime(30)}>
                    <SkipForward className="h-5 w-5" />
                  </Button>
                </div>

                <div className="flex items-center gap-2 flex-1 justify-end">
                  <Button variant="ghost" size="icon" onClick={toggleMute}>
                    {player.isMuted ? (
                      <VolumeX className="h-5 w-5" />
                    ) : (
                      <Volume2 className="h-5 w-5" />
                    )}
                  </Button>
                  <Slider
                    value={[player.isMuted ? 0 : player.volume]}
                    max={1}
                    step={0.01}
                    onValueChange={setVolume}
                    className="w-24"
                  />
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => setPlayer((p) => ({ ...p, podcast: null, isPlaying: false }))}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SidebarLayout>
  );
}
