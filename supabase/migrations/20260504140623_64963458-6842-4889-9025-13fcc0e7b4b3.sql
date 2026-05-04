-- Add audio_url column to ai_stories for ElevenLabs audio narration
ALTER TABLE public.ai_stories ADD COLUMN IF NOT EXISTS audio_url text;

-- Public bucket for story audio (admin uploads, everyone can listen)
INSERT INTO storage.buckets (id, name, public)
VALUES ('story-audio', 'story-audio', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Public read for everyone
DROP POLICY IF EXISTS "Story audio is publicly readable" ON storage.objects;
CREATE POLICY "Story audio is publicly readable"
ON storage.objects FOR SELECT
USING (bucket_id = 'story-audio');

-- Only admins can upload / replace / delete
DROP POLICY IF EXISTS "Admins can upload story audio" ON storage.objects;
CREATE POLICY "Admins can upload story audio"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'story-audio' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update story audio" ON storage.objects;
CREATE POLICY "Admins can update story audio"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'story-audio' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete story audio" ON storage.objects;
CREATE POLICY "Admins can delete story audio"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'story-audio' AND public.is_admin());