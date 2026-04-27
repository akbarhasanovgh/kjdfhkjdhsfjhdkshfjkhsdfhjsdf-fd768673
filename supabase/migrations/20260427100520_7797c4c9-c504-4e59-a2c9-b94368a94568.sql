-- Add logo_url to scholarships and create dedicated public bucket for grant/scholarship logos
ALTER TABLE public.scholarships ADD COLUMN IF NOT EXISTS logo_url text;

INSERT INTO storage.buckets (id, name, public)
VALUES ('scholarship-logos', 'scholarship-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Public read for the bucket
DROP POLICY IF EXISTS "Public read access for scholarship logos" ON storage.objects;
CREATE POLICY "Public read access for scholarship logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'scholarship-logos');

-- Admins can upload/update/delete
DROP POLICY IF EXISTS "Admins can upload scholarship logos" ON storage.objects;
CREATE POLICY "Admins can upload scholarship logos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'scholarship-logos' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update scholarship logos" ON storage.objects;
CREATE POLICY "Admins can update scholarship logos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'scholarship-logos' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete scholarship logos" ON storage.objects;
CREATE POLICY "Admins can delete scholarship logos"
ON storage.objects FOR DELETE
USING (bucket_id = 'scholarship-logos' AND public.is_admin());