
-- Reels: short podcast/video clips with synced subtitles
CREATE TABLE public.reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  youtube_video_id text NOT NULL,
  thumbnail_url text,
  duration_seconds integer,
  theme text NOT NULL DEFAULT 'general',
  level text NOT NULL DEFAULT 'medium',
  language text NOT NULL DEFAULT 'en',
  captions jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_url text,
  view_count integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published reels" ON public.reels
  FOR SELECT USING (is_published = true OR is_admin());
CREATE POLICY "Admins manage reels" ON public.reels
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

CREATE TRIGGER reels_updated_at BEFORE UPDATE ON public.reels
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_reels_published ON public.reels(is_published, created_at DESC);

CREATE OR REPLACE FUNCTION public.increment_reel_view(target_reel_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.reels SET view_count = view_count + 1 WHERE id = target_reel_id AND is_published = true;
$$;

-- Wiki articles: admin-curated long-form
CREATE TABLE public.wiki_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  summary text,
  body text NOT NULL,
  image_url text,
  source_url text,
  language text NOT NULL DEFAULT 'en',
  hashtags text[] NOT NULL DEFAULT '{}',
  view_count integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wiki_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published wiki articles" ON public.wiki_articles
  FOR SELECT USING (is_published = true OR is_admin());
CREATE POLICY "Admins manage wiki articles" ON public.wiki_articles
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

CREATE TRIGGER wiki_articles_updated_at BEFORE UPDATE ON public.wiki_articles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_wiki_articles_published ON public.wiki_articles(is_published, created_at DESC);

CREATE OR REPLACE FUNCTION public.increment_wiki_article_view(target_article_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.wiki_articles SET view_count = view_count + 1 WHERE id = target_article_id AND is_published = true;
$$;
