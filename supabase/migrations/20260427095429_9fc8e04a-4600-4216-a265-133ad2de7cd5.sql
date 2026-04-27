-- Public bucket for university logos. Logos are public by nature
-- (they appear on the universities' own websites), so anyone can read.
-- Uploads are restricted to the service role (used by the backfill edge function).

INSERT INTO storage.buckets (id, name, public)
VALUES ('university-logos', 'university-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Anyone can read logos (public bucket, but RLS still applies on objects)
CREATE POLICY "University logos are publicly readable"
ON storage.objects FOR SELECT
USING (bucket_id = 'university-logos');

-- Only admins (and the service role, which bypasses RLS) can upload/update/delete
CREATE POLICY "Admins can upload university logos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'university-logos' AND public.is_admin());

CREATE POLICY "Admins can update university logos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'university-logos' AND public.is_admin());

CREATE POLICY "Admins can delete university logos"
ON storage.objects FOR DELETE
USING (bucket_id = 'university-logos' AND public.is_admin());