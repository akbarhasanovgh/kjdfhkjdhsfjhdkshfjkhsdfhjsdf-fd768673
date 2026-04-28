CREATE TABLE public.books (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  author text,
  description text,
  cover_image_url text,
  pdf_url text NOT NULL,
  storage_path text,
  category text NOT NULL DEFAULT 'general',
  difficulty text NOT NULL DEFAULT 'medium',
  page_count integer,
  file_size_bytes bigint,
  is_published boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  order_index integer NOT NULL DEFAULT 0,
  created_by uuid,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published books"
  ON public.books FOR SELECT
  USING (is_published = true OR is_admin());

CREATE POLICY "Admins manage books"
  ON public.books FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE TRIGGER books_set_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE public.book_progress (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  last_page integer NOT NULL DEFAULT 1,
  highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id)
);

ALTER TABLE public.book_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own book progress"
  ON public.book_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own book progress"
  ON public.book_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own book progress"
  ON public.book_progress FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own book progress"
  ON public.book_progress FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER book_progress_set_updated_at
  BEFORE UPDATE ON public.book_progress
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_book_progress_user ON public.book_progress(user_id);
CREATE INDEX idx_books_published ON public.books(is_published, order_index);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('books', 'books', true, 52428800, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET 
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

CREATE POLICY "Public can read book files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'books');

CREATE POLICY "Admins can upload book files"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'books' AND is_admin());

CREATE POLICY "Admins can update book files"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'books' AND is_admin());

CREATE POLICY "Admins can delete book files"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'books' AND is_admin());