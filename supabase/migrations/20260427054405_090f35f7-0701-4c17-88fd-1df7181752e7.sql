CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  image_url TEXT,
  link_url TEXT,
  blog_post_id UUID REFERENCES public.blog_posts(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active announcements"
ON public.announcements FOR SELECT
USING (is_active = true OR is_admin());

CREATE POLICY "Admins can insert announcements"
ON public.announcements FOR INSERT
WITH CHECK (is_admin());

CREATE POLICY "Admins can update announcements"
ON public.announcements FOR UPDATE
USING (is_admin());

CREATE POLICY "Admins can delete announcements"
ON public.announcements FOR DELETE
USING (is_admin());

CREATE TRIGGER announcements_updated_at
BEFORE UPDATE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_announcements_active_created ON public.announcements(is_active, created_at DESC);