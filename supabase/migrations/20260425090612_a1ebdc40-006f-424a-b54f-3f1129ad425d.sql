CREATE TABLE public.vocabulary_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  word TEXT NOT NULL,
  definition_fingerprint TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  source TEXT NOT NULL DEFAULT 'none',
  attempts INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX vocabulary_images_word_def_uniq
  ON public.vocabulary_images (lower(word), definition_fingerprint);

CREATE INDEX vocabulary_images_word_idx
  ON public.vocabulary_images (lower(word));

ALTER TABLE public.vocabulary_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read flashcard images"
  ON public.vocabulary_images
  FOR SELECT
  USING (true);

CREATE OR REPLACE FUNCTION public.vocabulary_images_touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER vocabulary_images_set_updated_at
  BEFORE UPDATE ON public.vocabulary_images
  FOR EACH ROW
  EXECUTE FUNCTION public.vocabulary_images_touch_updated_at();