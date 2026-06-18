ALTER TABLE public.user_vocab_words
  ADD COLUMN IF NOT EXISTS vocab_word_id UUID REFERENCES public.vocab_words(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_user_vocab_words_vocab_word_id
  ON public.user_vocab_words(vocab_word_id);

UPDATE public.user_vocab_words uw
SET vocab_word_id = vw.id,
    source_context = COALESCE(uw.source_context, vw.id::text)
FROM public.vocab_words vw
JOIN public.vocab_sets vs ON vs.id = vw.set_id AND vs.is_active = true
WHERE uw.vocab_word_id IS NULL
  AND lower(trim(uw.word)) = lower(trim(vw.word))
  AND (
    lower(regexp_replace(coalesce(uw.definition, ''), '\s+', ' ', 'g')) = lower(regexp_replace(coalesce(vw.definition, ''), '\s+', ' ', 'g'))
    OR NOT EXISTS (
      SELECT 1
      FROM public.vocab_words vw2
      JOIN public.vocab_sets vs2 ON vs2.id = vw2.set_id AND vs2.is_active = true
      WHERE lower(trim(vw2.word)) = lower(trim(uw.word))
        AND vw2.id <> vw.id
    )
  );

CREATE OR REPLACE FUNCTION public.link_user_vocab_word_to_curated()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  matched_id uuid;
BEGIN
  IF NEW.vocab_word_id IS NOT NULL THEN
    NEW.source_context := COALESCE(NEW.source_context, NEW.vocab_word_id::text);
    RETURN NEW;
  END IF;

  IF NEW.source_context ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT vw.id INTO matched_id
    FROM public.vocab_words vw
    JOIN public.vocab_sets vs ON vs.id = vw.set_id AND vs.is_active = true
    WHERE vw.id = NEW.source_context::uuid
      AND lower(trim(vw.word)) = lower(trim(NEW.word))
    LIMIT 1;

    IF matched_id IS NOT NULL THEN
      NEW.vocab_word_id := matched_id;
      RETURN NEW;
    END IF;
  END IF;

  SELECT vw.id INTO matched_id
  FROM public.vocab_words vw
  JOIN public.vocab_sets vs ON vs.id = vw.set_id AND vs.is_active = true
  WHERE lower(trim(vw.word)) = lower(trim(NEW.word))
  ORDER BY
    CASE
      WHEN lower(regexp_replace(coalesce(vw.definition, ''), '\s+', ' ', 'g')) = lower(regexp_replace(coalesce(NEW.definition, ''), '\s+', ' ', 'g')) THEN 0
      ELSE 1
    END,
    vw.created_at ASC
  LIMIT 1;

  IF matched_id IS NOT NULL THEN
    NEW.vocab_word_id := matched_id;
    NEW.source_context := COALESCE(NEW.source_context, matched_id::text);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS link_user_vocab_word_to_curated_before_write ON public.user_vocab_words;
CREATE TRIGGER link_user_vocab_word_to_curated_before_write
  BEFORE INSERT OR UPDATE OF word, definition, source_context, vocab_word_id
  ON public.user_vocab_words
  FOR EACH ROW
  EXECUTE FUNCTION public.link_user_vocab_word_to_curated();