
CREATE TABLE public.custom_icons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  icon_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_icons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Custom icons readable by everyone"
  ON public.custom_icons FOR SELECT USING (true);
CREATE POLICY "Admins insert custom icons"
  ON public.custom_icons FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins update custom icons"
  ON public.custom_icons FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins delete custom icons"
  ON public.custom_icons FOR DELETE USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.touch_custom_icons_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER trg_touch_custom_icons
  BEFORE UPDATE ON public.custom_icons
  FOR EACH ROW EXECUTE FUNCTION public.touch_custom_icons_updated_at();

INSERT INTO storage.buckets (id, name, public)
VALUES ('icons', 'icons', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Icon files publicly readable"
  ON storage.objects FOR SELECT USING (bucket_id = 'icons');
CREATE POLICY "Admins upload icon files"
  ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'icons' AND public.is_admin());
CREATE POLICY "Admins update icon files"
  ON storage.objects FOR UPDATE USING (bucket_id = 'icons' AND public.is_admin());
CREATE POLICY "Admins delete icon files"
  ON storage.objects FOR DELETE USING (bucket_id = 'icons' AND public.is_admin());
