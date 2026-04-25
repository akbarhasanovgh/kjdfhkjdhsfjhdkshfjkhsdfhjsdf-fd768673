INSERT INTO storage.buckets (id, name, public)
VALUES ('flashcard-images', 'flashcard-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view flashcard images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'flashcard-images');