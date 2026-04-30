-- PODCASTS
CREATE TABLE public.podcasts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  audio_url TEXT NOT NULL,
  subtitle_text TEXT,
  category TEXT,
  thumbnail_url TEXT,
  duration TEXT,
  language TEXT DEFAULT 'en',
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.podcasts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published podcasts"
  ON public.podcasts FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins can insert podcasts"
  ON public.podcasts FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update podcasts"
  ON public.podcasts FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Admins can delete podcasts"
  ON public.podcasts FOR DELETE
  USING (public.is_admin());

CREATE TRIGGER podcasts_set_updated_at
  BEFORE UPDATE ON public.podcasts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- CINEMA CLIPS
CREATE TABLE public.cinema_clips (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  youtube_video_id TEXT NOT NULL,
  subtitle_text TEXT,
  category TEXT,
  thumbnail_url TEXT,
  duration TEXT,
  level TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.cinema_clips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published cinema clips"
  ON public.cinema_clips FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins can insert cinema clips"
  ON public.cinema_clips FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update cinema clips"
  ON public.cinema_clips FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Admins can delete cinema clips"
  ON public.cinema_clips FOR DELETE
  USING (public.is_admin());

CREATE TRIGGER cinema_clips_set_updated_at
  BEFORE UPDATE ON public.cinema_clips
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();