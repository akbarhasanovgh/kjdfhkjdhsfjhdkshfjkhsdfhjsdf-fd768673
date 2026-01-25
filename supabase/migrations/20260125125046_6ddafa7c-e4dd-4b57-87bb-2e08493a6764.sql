-- Create podcast_series table for YouTube-based podcast playlists
CREATE TABLE public.podcast_series (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  channel_title TEXT,
  category TEXT NOT NULL DEFAULT 'Other',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create podcast_episodes table for individual YouTube videos in a series
CREATE TABLE public.podcast_episodes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  series_id UUID NOT NULL REFERENCES public.podcast_series(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  youtube_video_id TEXT NOT NULL,
  duration TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create podcast_notes table for user notes on podcast episodes
CREATE TABLE public.podcast_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  series_id UUID NOT NULL REFERENCES public.podcast_series(id) ON DELETE CASCADE,
  episode_id UUID REFERENCES public.podcast_episodes(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  timestamp_seconds INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.podcast_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.podcast_episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.podcast_notes ENABLE ROW LEVEL SECURITY;

-- RLS policies for podcast_series (public read, admin write)
CREATE POLICY "Anyone can view podcast series"
ON public.podcast_series FOR SELECT
USING (true);

CREATE POLICY "Admins can manage podcast series"
ON public.podcast_series FOR ALL
USING (public.is_admin());

-- RLS policies for podcast_episodes (public read, admin write)
CREATE POLICY "Anyone can view podcast episodes"
ON public.podcast_episodes FOR SELECT
USING (true);

CREATE POLICY "Admins can manage podcast episodes"
ON public.podcast_episodes FOR ALL
USING (public.is_admin());

-- RLS policies for podcast_notes (user owns their notes)
CREATE POLICY "Users can view their own podcast notes"
ON public.podcast_notes FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own podcast notes"
ON public.podcast_notes FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own podcast notes"
ON public.podcast_notes FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own podcast notes"
ON public.podcast_notes FOR DELETE
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_podcast_series_updated_at
BEFORE UPDATE ON public.podcast_series
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_podcast_notes_updated_at
BEFORE UPDATE ON public.podcast_notes
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Create index for faster queries
CREATE INDEX idx_podcast_episodes_series_id ON public.podcast_episodes(series_id);
CREATE INDEX idx_podcast_notes_user_series ON public.podcast_notes(user_id, series_id);