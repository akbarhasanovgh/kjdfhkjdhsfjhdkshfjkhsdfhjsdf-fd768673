CREATE TABLE public.page_previews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT,
  hls_url TEXT,
  poster_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_page_previews_key_active ON public.page_previews(page_key) WHERE is_active = true;

ALTER TABLE public.page_previews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active page previews are viewable by everyone"
ON public.page_previews FOR SELECT
USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins can insert page previews"
ON public.page_previews FOR INSERT
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update page previews"
ON public.page_previews FOR UPDATE
USING (public.is_admin());

CREATE POLICY "Admins can delete page previews"
ON public.page_previews FOR DELETE
USING (public.is_admin());

CREATE TRIGGER update_page_previews_updated_at
BEFORE UPDATE ON public.page_previews
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();