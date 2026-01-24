-- Create storage bucket for books (PDFs)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('books', 'books', true, 52428800, ARRAY['application/pdf']);

-- Create storage bucket for podcasts (MP3s)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('podcasts', 'podcasts', true, 104857600, ARRAY['audio/mpeg', 'audio/mp3']);

-- RLS policies for books bucket
CREATE POLICY "Anyone can view books" ON storage.objects
FOR SELECT USING (bucket_id = 'books');

CREATE POLICY "Admins can upload books" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'books' AND is_admin());

CREATE POLICY "Admins can update books" ON storage.objects
FOR UPDATE USING (bucket_id = 'books' AND is_admin());

CREATE POLICY "Admins can delete books" ON storage.objects
FOR DELETE USING (bucket_id = 'books' AND is_admin());

-- RLS policies for podcasts bucket
CREATE POLICY "Anyone can view podcasts" ON storage.objects
FOR SELECT USING (bucket_id = 'podcasts');

CREATE POLICY "Admins can upload podcasts" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'podcasts' AND is_admin());

CREATE POLICY "Admins can update podcasts" ON storage.objects
FOR UPDATE USING (bucket_id = 'podcasts' AND is_admin());

CREATE POLICY "Admins can delete podcasts" ON storage.objects
FOR DELETE USING (bucket_id = 'podcasts' AND is_admin());