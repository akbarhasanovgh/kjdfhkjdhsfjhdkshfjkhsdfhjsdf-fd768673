
-- Create storage bucket for board documents (PDF, PPTX, DOCX)
INSERT INTO storage.buckets (id, name, public)
VALUES ('board-documents', 'board-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload board documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'board-documents');

-- Allow anyone to read (public bucket)
CREATE POLICY "Anyone can read board documents"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'board-documents');

-- Allow users to delete their own uploads
CREATE POLICY "Users can delete own board documents"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'board-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
