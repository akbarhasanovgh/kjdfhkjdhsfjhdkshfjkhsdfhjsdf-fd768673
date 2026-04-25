-- Drop the expression-based unique index (lower(word), definition_fingerprint)
-- and replace it with a plain unique constraint that matches the
-- ON CONFLICT (word, definition_fingerprint) clause used by the
-- flashcard-image edge function. The function already lowercases `word`
-- before insert, so the lower(...) wrapper is redundant.
DROP INDEX IF EXISTS public.vocabulary_images_word_def_uniq;

ALTER TABLE public.vocabulary_images
  ADD CONSTRAINT vocabulary_images_word_def_uniq
  UNIQUE (word, definition_fingerprint);
