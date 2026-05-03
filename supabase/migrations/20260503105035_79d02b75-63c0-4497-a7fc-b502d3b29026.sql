INSERT INTO storage.buckets (id, name, public)
VALUES ('question-report-shots', 'question-report-shots', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload report shots to their folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'question-report-shots'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can read their own report shots"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'question-report-shots'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can read all report shots"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'question-report-shots' AND public.is_admin()
);

CREATE POLICY "Admins can delete report shots"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'question-report-shots' AND public.is_admin()
);

ALTER TABLE public.question_reports
  ADD COLUMN IF NOT EXISTS screenshot_path TEXT,
  ADD COLUMN IF NOT EXISTS rendered_html TEXT;