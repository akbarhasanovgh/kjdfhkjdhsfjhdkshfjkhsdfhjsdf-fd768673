
-- Table for the landing demo video (single active row)
CREATE TABLE public.landing_video (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_url text NOT NULL,
  poster_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.landing_video ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active landing video"
  ON public.landing_video FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage landing video"
  ON public.landing_video FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE TRIGGER trg_landing_video_updated_at
  BEFORE UPDATE ON public.landing_video
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Public storage bucket (1 GB max per file)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'landing-videos',
  'landing-videos',
  true,
  1073741824,
  ARRAY['video/mp4','video/webm','video/quicktime']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Public can read landing videos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'landing-videos');

CREATE POLICY "Admins can upload landing videos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'landing-videos' AND public.is_admin());

CREATE POLICY "Admins can update landing videos"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'landing-videos' AND public.is_admin());

CREATE POLICY "Admins can delete landing videos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'landing-videos' AND public.is_admin());
