CREATE TABLE public.memes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'life',
  level TEXT NOT NULL DEFAULT 'medium',
  image_url TEXT,
  caption TEXT NOT NULL,
  explanation TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  glosses JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT false,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT memes_level_check CHECK (level IN ('easy','medium','hard')),
  CONSTRAINT memes_source_check CHECK (source IN ('ai','manual'))
);

CREATE INDEX idx_memes_published ON public.memes (is_published, published_at DESC NULLS LAST) WHERE is_published = true;
CREATE INDEX idx_memes_theme ON public.memes (theme, published_at DESC NULLS LAST) WHERE is_published = true;

ALTER TABLE public.memes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published memes"
  ON public.memes FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins manage memes"
  ON public.memes FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE TRIGGER memes_set_updated_at
  BEFORE UPDATE ON public.memes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.increment_meme_view(target_meme_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.memes SET view_count = view_count + 1 WHERE id = target_meme_id AND is_published = true;
$$;

REVOKE ALL ON FUNCTION public.increment_meme_view(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_meme_view(UUID) TO authenticated, anon;