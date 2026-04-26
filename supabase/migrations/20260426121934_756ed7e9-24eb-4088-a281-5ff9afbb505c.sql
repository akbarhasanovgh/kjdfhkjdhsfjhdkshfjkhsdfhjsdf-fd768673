CREATE TABLE IF NOT EXISTS public.vocabulary_image_locks (
  word text NOT NULL,
  definition_fingerprint text NOT NULL,
  locked_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (word, definition_fingerprint)
);

ALTER TABLE public.vocabulary_image_locks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No client access to image locks"
  ON public.vocabulary_image_locks
  FOR ALL
  USING (false)
  WITH CHECK (false);

CREATE INDEX IF NOT EXISTS idx_vocab_img_locks_locked_at
  ON public.vocabulary_image_locks (locked_at);