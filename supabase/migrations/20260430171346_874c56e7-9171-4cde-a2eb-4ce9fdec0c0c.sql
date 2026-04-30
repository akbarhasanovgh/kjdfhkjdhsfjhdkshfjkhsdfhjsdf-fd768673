-- Make audio_url optional (a podcast can now be a YouTube playlist instead)
ALTER TABLE public.podcasts ALTER COLUMN audio_url DROP NOT NULL;

-- Episodes for a podcast (YouTube videos)
CREATE TABLE public.podcast_episodes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  podcast_id UUID NOT NULL REFERENCES public.podcasts(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  youtube_video_id TEXT NOT NULL,
  thumbnail_url TEXT,
  duration TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_podcast_episodes_podcast_id ON public.podcast_episodes(podcast_id, order_index);

ALTER TABLE public.podcast_episodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view episodes of published podcasts"
  ON public.podcast_episodes FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.podcasts p WHERE p.id = podcast_id AND (p.is_published = true OR public.is_admin()))
  );

CREATE POLICY "Admins can insert podcast episodes"
  ON public.podcast_episodes FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update podcast episodes"
  ON public.podcast_episodes FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Admins can delete podcast episodes"
  ON public.podcast_episodes FOR DELETE
  USING (public.is_admin());

CREATE TRIGGER podcast_episodes_set_updated_at
  BEFORE UPDATE ON public.podcast_episodes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Videos for a cinema collection (YouTube videos)
CREATE TABLE public.cinema_videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cinema_id UUID NOT NULL REFERENCES public.cinema_clips(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  youtube_video_id TEXT NOT NULL,
  thumbnail_url TEXT,
  duration TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_cinema_videos_cinema_id ON public.cinema_videos(cinema_id, order_index);

ALTER TABLE public.cinema_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view videos of published cinema collections"
  ON public.cinema_videos FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.cinema_clips c WHERE c.id = cinema_id AND (c.is_published = true OR public.is_admin()))
  );

CREATE POLICY "Admins can insert cinema videos"
  ON public.cinema_videos FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update cinema videos"
  ON public.cinema_videos FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Admins can delete cinema videos"
  ON public.cinema_videos FOR DELETE
  USING (public.is_admin());

CREATE TRIGGER cinema_videos_set_updated_at
  BEFORE UPDATE ON public.cinema_videos
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();